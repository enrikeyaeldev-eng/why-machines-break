import { h, frag } from '../core/dom';
import { tr, l, fmt } from '../core/i18n';
import { navigate } from '../core/router';
import { doneCount, lawProg, markStep, save } from '../core/store';
import { S } from '../core/strings';
import type { LawMeta } from '../laws/registry';
import { available, law } from '../laws/registry';
import { runQuiz } from '../ui/quiz';
import { sourcesCard } from '../ui/sources';

export default async function lock(container: HTMLElement, meta: LawMeta) {
  const c = (await meta.load!.content()).default;
  const page = h('div', { class: 'page' });
  container.appendChild(page);
  const cleanups: (() => void)[] = [];

  // 1. Mnemonic
  page.appendChild(
    h(
      'div',
      { class: 'card mn-card' },
      h('div', { class: 'law-ic' }, frag(meta.icon)),
      h('div', null, h('div', { class: 'kicker' }, `${tr(S.law)} ${meta.n}`), h('div', { class: 'mn-law' }, tr(meta.name)), h('div', { class: 'mn-line' }, `“${tr(meta.mnemonic)}”`)),
    ),
  );

  // 2. Formula: picture first, then symbols.
  const vis = h('div', { class: 'fvis' });
  const fcard = h(
    'div',
    { class: 'card' },
    h('h3', null, tr(l('The one formula', 'La única fórmula'))),
    h('p', { class: 'muted', style: { margin: '0 0 6px', fontSize: '14.5px' } }, tr(l('Play with the picture first.', 'Primero juega con el dibujo.'))),
    vis,
  );
  page.appendChild(fcard);
  const cu = c.formula.visual(vis);
  if (cu) cleanups.push(cu);
  fcard.append(
    h('div', { class: 'fexpr', html: c.formula.expr }),
    h(
      'div',
      { class: 'legend' },
      c.formula.legend.map((g) => h('div', null, h('b', { style: { color: g.color ?? 'var(--text)' } }, g.sym), ' ', tr(g.text))),
    ),
    h('p', { class: 'freading' }, tr(c.formula.reading)),
  );

  // 3. Three quick questions.
  const qcard = h('div', { class: 'card' }, h('h3', null, tr(l('Three quick questions', 'Tres preguntas rápidas'))));
  page.appendChild(qcard);
  runQuiz(qcard, c.quiz, {
    shuffle: false,
    onDone: (correct) => {
      const p = lawProg(meta.n);
      p.quiz = Math.max(p.quiz ?? 0, correct);
      save();
      markStep(meta.n, 'lock');
      qcard.appendChild(
        h(
          'p',
          { style: { fontSize: '17px', margin: '0' } },
          fmt(tr(l('{c} of 3 right. These questions will come back in later sessions.', '{c} de 3 bien. Estas preguntas volverán en sesiones posteriores.')), { c: correct }),
        ),
      );
      showUnlock();
    },
  });

  // 4. Sources, always last on the page.
  const srcCard = sourcesCard(c.sources);
  page.appendChild(srcCard);

  function showUnlock() {
    const nextLaw = law(meta.n + 1);
    const all = doneCount() === 9;
    const box = h(
      'div',
      { class: 'card unlock' },
      h('div', { class: 'law-ic', style: { background: 'var(--accent)', color: 'var(--accent-ink)', width: '72px', height: '72px', borderRadius: '20px' } }, frag(meta.icon)),
      h('div', { class: 'kicker', style: { marginTop: '14px' } }, fmt(tr(l('Law {n} complete', 'Ley {n} completada')), { n: meta.n })),
      h('div', { class: 'big' }, tr(meta.name)),
      h('p', { class: 'muted' }, fmt(tr(l('Unlocked in the Machine Hall: {m}', 'Desbloqueado en la Sala de máquinas: {m}')), { m: tr(meta.machine) })),
      h(
        'div',
        { style: { display: 'grid', gap: '8px', marginTop: '14px' } },
        h('button', { class: 'btn btn-primary btn-block', onclick: () => navigate(`/hall/${meta.n}`) }, tr(l('Take it apart →', 'Desármalo →'))),
        all
          ? h('button', { class: 'btn btn-block', onclick: () => navigate('/capstone') }, tr(S.capstoneTitle) + ' →')
          : nextLaw && available(nextLaw.n)
            ? h('button', { class: 'btn btn-block', onclick: () => navigate(`/law/${nextLaw.n}`) }, `${tr(S.law)} ${nextLaw.n}: ${tr(nextLaw.name)} →`)
            : h('button', { class: 'btn btn-block', onclick: () => navigate('/') }, tr(S.home)),
      ),
    );
    page.insertBefore(box, srcCard);
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return () => cleanups.forEach((f) => f());
}
