import { h, frag } from '../core/dom';
import { tr, fmt } from '../core/i18n';
import { navigate } from '../core/router';
import { stepDone } from '../core/store';
import { S, STEP_NAME } from '../core/strings';
import { STEPS, type Step } from '../core/types';
import { ICON_BACK, ICON_CHECK } from '../laws/icons';
import type { LawMeta } from '../laws/registry';
import { Stage, type StageOpts } from '../three/stage';
import { Hud, sheetGrip } from './widgets';

export function backButton(to = '/'): HTMLElement {
  const b = h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr(S.back), onclick: () => navigate(to) });
  b.appendChild(frag(ICON_BACK));
  return b;
}

/** Top bar with law title and the four step tabs. */
export function lawTopbar(meta: LawMeta, step: Step | 'warmup'): HTMLElement {
  const tabs = STEPS.map((s) => {
    const ck = h('span', { class: 'ck' });
    ck.appendChild(frag(ICON_CHECK));
    return h(
      'button',
      {
        class: `tab${stepDone(meta.n, s) ? ' done' : ''}`,
        type: 'button',
        'aria-current': s === step ? 'page' : null,
        onclick: () => navigate(`/law/${meta.n}/${s}`),
      },
      ck,
      tr(STEP_NAME[s]),
    );
  });
  return h(
    'header',
    { class: 'topbar' },
    h(
      'div',
      { class: 'tb-row' },
      backButton('/'),
      h('div', { class: 'tb-title' }, h('span', { class: 'tb-law' }, `${tr(S.law)} ${meta.n}`), h('span', { class: 'tb-name' }, tr(meta.name))),
    ),
    h('nav', { class: 'tabs', 'aria-label': 'Steps' }, tabs),
  );
}

export interface ThreeLayout {
  root: HTMLElement;
  stageWrap: HTMLElement;
  stage: Stage;
  hud: Hud;
  sheet: HTMLElement;
  body: HTMLElement;
  foot: HTMLElement;
  tools: HTMLElement;
  hint: (text: string | null) => void;
}

/** Stage on top, bottom sheet below (side panel on wide screens). */
export function threeLayout(parent: HTMLElement, opts: StageOpts): ThreeLayout {
  const stageWrap = h('div', { class: 'stage-wrap' });
  const stageEl = h('div');
  stageWrap.appendChild(stageEl);
  const tools = h('div', { class: 'stage-tools' });
  const hintEl = h('div', { class: 'stage-hint' });
  stageWrap.append(tools, hintEl);
  const body = h('div', { class: 'sheet-body' });
  const foot = h('div', { class: 'sheet-foot' });
  const sheet = h('section', { class: 'sheet' });
  sheet.append(sheetGrip(sheet), body, foot);
  const root = h('div', { class: 'split' }, stageWrap, sheet);
  parent.appendChild(root);
  const stage = new Stage(stageEl, opts);
  if (!stage.ok) stageWrap.appendChild(h('div', { class: 'no3d' }, tr(S.webglFail)));
  const hud = new Hud(stageWrap);
  // keep the 3D content centred in the part of the stage the HUD doesn't cover
  if (stage.ok && 'ResizeObserver' in window) {
    const ro = new ResizeObserver(() => {
      const hh = hud.el.offsetHeight;
      stage.setInsets(hh > 4 ? hh + 10 : 0);
    });
    ro.observe(hud.el);
    stage.onDispose(() => ro.disconnect());
  }
  let hintTimer = 0;
  const hint = (text: string | null) => {
    clearTimeout(hintTimer);
    if (!text) {
      hintEl.classList.add('gone');
      return;
    }
    hintEl.textContent = text;
    hintEl.classList.remove('gone');
    hintTimer = window.setTimeout(() => hintEl.classList.add('gone'), 7000);
  };
  stageWrap.addEventListener('pointerdown', () => hintEl.classList.add('gone'));
  const reset = h('button', { class: 'icon-btn', type: 'button', 'aria-label': tr(S.resetView), title: tr(S.resetView), onclick: () => stage.resetView() });
  reset.appendChild(frag(`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M10 24a14 14 0 1 0 4-9.9"/><path d="M10 8v8h8"/></svg>`));
  tools.appendChild(reset);
  return { root, stageWrap, stage, hud, sheet, body, foot, tools, hint };
}

export function nextStepLabel(step: Step): string {
  const i = STEPS.indexOf(step);
  if (i < STEPS.length - 1) return fmt(tr(S.nextStep), { s: tr(STEP_NAME[STEPS[i + 1]]) });
  return tr(S.finishLaw);
}
