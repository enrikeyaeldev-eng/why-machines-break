import { h, frag } from '../core/dom';
import { getLang, setLang, tr, fmt } from '../core/i18n';
import { navigate } from '../core/router';
import { dueIds } from '../core/review';
import { doneCount, getState, isLawDone, lawStepsDone, stepDone } from '../core/store';
import { S, STEP_NAME, STEP_MIN } from '../core/strings';
import { STEPS, type Step } from '../core/types';
import { ICON_CAR, ICON_GEAR, ICON_HALL, ICON_LOCK, ICON_REVIEW } from '../laws/icons';
import { LAWS, available } from '../laws/registry';
import { logoSvg } from '../ui/logo';

export function nextTarget(): { n: number; step: Step } | 'capstone' | 'soon' {
  for (const lw of LAWS) {
    if (isLawDone(lw.n)) continue;
    if (!available(lw.n)) return 'soon';
    const step = STEPS.find((s) => !stepDone(lw.n, s)) ?? 'story';
    return { n: lw.n, step };
  }
  return 'capstone';
}

export function langSwitch(): HTMLElement {
  const mk = (code: 'en' | 'es', label: string) =>
    h('button', { type: 'button', 'aria-pressed': String(getLang() === code), onclick: () => setLang(code) }, label);
  return h('div', { class: 'lang', role: 'group', 'aria-label': 'Language / Idioma' }, mk('en', 'EN'), mk('es', 'ES'));
}

export default function home(root: HTMLElement) {
  const done = doneCount();
  const due = dueIds().length;
  const target = nextTarget();
  const st = getState();

  const settingsBtn = h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr(S.settings), onclick: () => navigate('/settings') });
  settingsBtn.appendChild(frag(ICON_GEAR));

  // primary call to action
  let cta: HTMLElement;
  if (target === 'capstone') {
    cta = h(
      'button',
      { class: 'btn btn-primary', onclick: () => navigate('/capstone') },
      h('span', null, tr(S.capstoneTitle)),
      h('span', { class: 'cta-sub' }, '→'),
    );
  } else if (target === 'soon') {
    cta = h('button', { class: 'btn', disabled: true }, tr(S.comingSoon));
  } else {
    const lw = LAWS[target.n - 1];
    const fresh = done === 0 && lawStepsDone(1) === 0;
    cta = h(
      'button',
      { class: 'btn btn-primary', onclick: () => navigate(`/law/${target.n}/${target.step}`) },
      h('span', null, fresh ? tr(S.start) : `${tr(S.continue)} · ${tr(S.law)} ${lw.n}`),
      h('span', { class: 'cta-sub' }, `${tr(STEP_NAME[target.step])} · ${STEP_MIN[target.step]} min →`),
    );
  }

  const meter = h(
    'div',
    { class: 'meter', 'aria-hidden': 'true' },
    LAWS.map((lw) => {
      const k = lawStepsDone(lw.n);
      if (k === 4) return h('span', { class: 'on' });
      if (k > 0) return h('span', { class: 'part', style: { '--p': `${k * 25}%` } });
      return h('span');
    }),
  );

  const list = h(
    'div',
    { class: 'law-list' },
    LAWS.map((lw) => {
      const avail = available(lw.n);
      const isDone = isLawDone(lw.n);
      const isNext = typeof target === 'object' && target.n === lw.n;
      const ic = h('div', { class: 'law-ic' }, frag(lw.icon), h('span', { class: 'law-num' }, String(lw.n)));
      const dots = h(
        'div',
        { class: 'dots', 'aria-label': `${lawStepsDone(lw.n)}/4` },
        STEPS.map((s) => h('i', { class: stepDone(lw.n, s) ? 'on' : '' })),
      );
      return h(
        'button',
        {
          class: `law-card${isDone ? ' done' : ''}${isNext ? ' next' : ''}${avail ? '' : ' soon'}`,
          type: 'button',
          disabled: !avail,
          onclick: () => {
            if (!avail) return;
            const step = STEPS.find((s) => !stepDone(lw.n, s)) ?? 'story';
            navigate(`/law/${lw.n}/${step}`);
          },
        },
        ic,
        h(
          'div',
          null,
          h('div', { class: 'law-name' }, tr(lw.name)),
          h('div', { class: 'law-sub' }, tr(lw.topics)),
          isDone ? h('div', { class: 'law-mn' }, `“${tr(lw.mnemonic)}”`) : null,
        ),
        avail ? dots : h('span', { class: 'chip' }, tr(S.comingSoon)),
      );
    }),
  );

  const hallTile = h(
    'button',
    { class: 'tile', type: 'button', onclick: () => navigate('/hall') },
    frag(ICON_HALL),
    h('b', null, tr(S.machineHall)),
    h('span', null, `${done}/9 · ${tr(S.hallSub)}`),
  );
  const capDone = st.capstone.done;
  const capTile = h(
    'button',
    { class: `tile${done < 9 ? ' locked' : ''}`, type: 'button', onclick: () => navigate('/capstone') },
    frag(done < 9 ? ICON_LOCK : ICON_CAR),
    h('b', null, tr(S.capstone)),
    h('span', null, done < 9 ? tr(S.capstoneLocked) : capDone ? '✓ ' + tr(S.capstoneTitle) : tr(S.capstoneTitle)),
  );
  const reviewTile = h(
    'button',
    { class: 'tile wide', type: 'button', onclick: () => navigate('/review'), style: { minHeight: '0', flexDirection: 'row', alignItems: 'center' } },
    frag(ICON_REVIEW),
    h('div', { style: { flex: '1' } }, h('b', null, tr(S.review)), h('div', { class: 'muted', style: { fontSize: '13px', marginTop: '4px' } }, tr(REVIEW_SUB))),
    due ? h('span', { class: 'chip hot' }, fmt(tr(S.reviewDue), { n: due })) : null,
  );

  const page = h(
    'div',
    { class: 'home' },
    h('div', { class: 'home-top' }, h('div', { class: 'brand' }, h('span', { class: 'brand-logo', html: logoSvg() })), h('div', { style: { display: 'flex', gap: '6px', alignItems: 'center' } }, langSwitch(), settingsBtn)),
    h(
      'section',
      { class: 'hero' },
      h('h1', null, ...titleWords()),
      h('p', null, tr(S.tagline)),
    ),
    h('div', { class: 'cta' }, cta),
    meter,
    h('div', { class: 'meter-row' }, h('span', null, fmt(tr(S.progress), { n: done })), h('span', null, tr(MINUTES))),
    h('div', { class: 'section-h' }, tr(LAWS_H)),
    list,
    h('div', { class: 'section-h' }, tr(MORE_H)),
    h('div', { class: 'tiles' }, hallTile, capTile, reviewTile),
    h('p', { class: 'foot' }, tr(FOOT)),
  );
  root.appendChild(page);
}

function titleWords(): (HTMLElement | string)[] {
  if (getLang() === 'es') return ['Por qué se ', h('br'), 'rompen las ', h('br'), h('span', { class: 'crack' }, 'máquinas')];
  return ['Why', h('br'), 'machines', h('br'), h('span', { class: 'crack' }, 'break')];
}

const LAWS_H = { en: 'The nine laws', es: 'Las nueve leyes' };
const MORE_H = { en: 'Beyond the laws', es: 'Más allá de las leyes' };
const MINUTES = { en: '≈ 15 min per law', es: '≈ 15 min por ley' };
const REVIEW_SUB = {
  en: 'Old questions come back, spaced out, so they stick.',
  es: 'Las preguntas vuelven, espaciadas, para que se te queden.',
};
const FOOT = {
  en: 'Teaching approach inspired by David J. Agans, “Debugging: The 9 Indispensable Rules for Finding Even the Most Elusive Software and Hardware Problems”. Works offline once loaded; progress stays on this device.',
  es: 'Enfoque inspirado en el libro de David J. Agans “Debugging: The 9 Indispensable Rules for Finding Even the Most Elusive Software and Hardware Problems”. Funciona sin conexión una vez cargado; tu progreso se guarda en este dispositivo.',
};
