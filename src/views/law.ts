import { h } from '../core/dom';
import { tr, l, fmt } from '../core/i18n';
import { navigate } from '../core/router';
import { dueIds, lawOf } from '../core/review';
import { getState, save, stepDone } from '../core/store';
import { STEPS, type Question, type Step } from '../core/types';
import { law, LAWS } from '../laws/registry';
import { lawTopbar } from '../ui/shell';
import { runQuiz } from '../ui/quiz';

export default async function lawView(root: HTMLElement, params: Record<string, string>) {
  const n = Number(params.n);
  const meta = law(n);
  if (!meta || !meta.load) {
    navigate('/', true);
    return;
  }
  let step = (params.step as Step | 'warmup' | undefined) ?? STEPS.find((s) => !stepDone(n, s)) ?? 'story';

  // Spaced review warm-up before starting a fresh law.
  const st = getState();
  if (step === 'story' && !stepDone(n, 'story') && st.warmupAt !== st.session) {
    const due = dueIds(3).filter((id) => lawOf(id) !== n);
    if (due.length) step = 'warmup';
  }

  const is3d = step === 'play' || step === 'fix';
  const container = h('div', { class: is3d ? 'lawview' : 'pageview' });
  container.appendChild(lawTopbar(meta, step));
  root.appendChild(container);

  switch (step) {
    case 'warmup':
      return warmup(container, n);
    case 'story':
      return (await import('./story')).default(container, meta);
    case 'play':
      return (await import('./play')).default(container, meta);
    case 'fix':
      return (await import('./fix')).default(container, meta);
    case 'lock':
      return (await import('./lock')).default(container, meta);
  }
}

/** Load question objects by id from each law's content module. */
export async function loadQuestions(ids: string[]): Promise<Question[]> {
  const byLaw = new Map<number, string[]>();
  for (const id of ids) {
    const n = lawOf(id);
    if (!byLaw.has(n)) byLaw.set(n, []);
    byLaw.get(n)!.push(id);
  }
  const out: Question[] = [];
  for (const [n, list] of byLaw) {
    const meta = law(n);
    if (!meta?.load) continue;
    const c = (await meta.load.content()).default;
    for (const id of list) {
      const q = c.quiz.find((x) => x.id === id);
      if (q) out.push(q);
    }
  }
  return ids.map((id) => out.find((q) => q.id === id)).filter((q): q is Question => !!q);
}

async function warmup(container: HTMLElement, n: number) {
  const st = getState();
  const ids = dueIds(3).filter((id) => lawOf(id) !== n);
  const qs = await loadQuestions(ids);
  const page = h('div', { class: 'page' });
  container.appendChild(page);
  const finish = () => {
    st.warmupAt = st.session;
    save();
    navigate(`/law/${n}/story`, true);
  };
  if (!qs.length) {
    finish();
    return;
  }
  page.append(
    h('div', { class: 'kicker' }, tr(l('Warm-up', 'Calentamiento'))),
    h('h2', { class: 'display', style: { fontSize: '34px', margin: '6px 0 6px' } }, tr(l('Remember these?', '¿Te acuerdas?'))),
    h(
      'p',
      { class: 'muted', style: { marginTop: '0' } },
      fmt(tr(l('{k} quick questions from earlier laws. Spacing them out is what makes them stick.', '{k} preguntas rápidas de leyes anteriores. Espaciarlas es lo que hace que se queden.')), { k: qs.length }),
    ),
  );
  const card = h('div', { class: 'card' });
  page.appendChild(card);
  runQuiz(card, qs, {
    shuffle: true,
    lawLabel: (q) => `${tr(l('Law', 'Ley'))} ${lawOf(q.id)} · ${tr(LAWS[lawOf(q.id) - 1].name)}`,
    onDone: (c) => {
      card.append(
        h('p', { style: { fontSize: '18px', margin: '0 0 14px' } }, fmt(tr(l('{c} of {t} right. On to the story!', '{c} de {t} bien. ¡A la historia!')), { c, t: qs.length })),
        h('button', { class: 'btn btn-primary btn-block', onclick: finish }, tr(l('Start the story', 'Empezar la historia'))),
      );
    },
  });
  page.appendChild(h('button', { class: 'btn btn-ghost btn-block', style: { marginTop: '8px' }, onclick: finish }, tr(l('Skip warm-up', 'Saltar calentamiento'))));
}
