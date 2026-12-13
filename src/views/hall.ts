import { h, frag } from '../core/dom';
import { tr, l } from '../core/i18n';
import { navigate } from '../core/router';
import { getState, isLawDone, markHallSeen } from '../core/store';
import { S } from '../core/strings';
import { ICON_CAR, ICON_LOCK } from '../laws/icons';
import { LAWS, law } from '../laws/registry';
import type { HallModule } from '../laws/types';
import { highlight } from '../three/kit';
import { backButton, threeLayout } from '../ui/shell';
import { slider, toggle } from '../ui/widgets';

export default async function hall(root: HTMLElement, params: Record<string, string>) {
  if (params.id) return detail(root, params.id);
  const page = h('div', { class: 'pageview' });
  root.appendChild(page);
  page.appendChild(h('div', { class: 'plain-top' }, backButton('/'), h('h1', null, tr(S.machineHall))));
  const body = h('div', { class: 'page' });
  page.appendChild(body);
  body.appendChild(h('p', { class: 'muted', style: { marginTop: '0' } }, tr(S.hallSub)));
  const grid = h('div', { class: 'hall-grid' });
  for (const lw of LAWS) {
    const open = isLawDone(lw.n) && !!lw.load;
    grid.appendChild(
      h(
        'button',
        { class: `hall-card${open ? '' : ' locked'}`, type: 'button', disabled: !open, onclick: () => open && navigate(`/hall/${lw.n}`) },
        h('div', { class: 'law-ic' }, frag(open ? lw.icon : ICON_LOCK)),
        h('b', null, tr(lw.machine)),
        h('span', null, open ? `${tr(S.law)} ${lw.n} · ${tr(lw.name)}` : `${tr(l('Finish law', 'Termina la ley'))} ${lw.n}`),
      ),
    );
  }
  const carOpen = !!getState().capstone.done;
  grid.appendChild(
    h(
      'button',
      { class: `hall-card${carOpen ? '' : ' locked'}`, type: 'button', disabled: !carOpen, onclick: () => carOpen && navigate('/hall/car') },
      h('div', { class: 'law-ic' }, frag(carOpen ? ICON_CAR : ICON_LOCK)),
      h('b', null, tr(l('The whole car', 'El auto completo'))),
      h('span', null, carOpen ? tr(l('All nine laws at once', 'Las nueve leyes a la vez')) : tr(l('Finish the capstone', 'Termina el desafío final'))),
    ),
  );
  body.appendChild(grid);
}

async function detail(root: HTMLElement, id: string) {
  let mod: HallModule;
  let title = '';
  if (id === 'car') {
    if (!getState().capstone.done) return navigate('/hall', true);
    mod = (await import('../capstone/carhall')).default;
    title = tr(mod.title);
  } else {
    const meta = law(Number(id));
    if (!meta?.load || !isLawDone(meta.n)) return navigate('/hall', true);
    mod = (await meta.load.hall()).default;
    title = tr(meta.machine);
    markHallSeen(meta.n);
  }
  const page = h('div', { class: 'lawview' });
  root.appendChild(page);
  page.appendChild(h('header', { class: 'topbar' }, h('div', { class: 'tb-row' }, backButton('/hall'), h('div', { class: 'tb-title' }, h('span', { class: 'tb-law' }, tr(S.machineHall)), h('span', { class: 'tb-name' }, title)))));
  const ui = threeLayout(page, mod.stageOpts);
  if (!ui.stage.ok) return () => ui.stage.dispose();
  const m = mod.build(ui.stage);
  let running = false;
  let restore: (() => void) | null = null;
  const card = h('div', { class: 'part-card' }, h('b', null, tr(l('Tap a part', 'Toca una pieza'))), h('p', null, tr(mod.blurb)));
  const chips = h('div', { class: 'part-list' });
  const chipEls = new Map<string, HTMLElement>();
  const select = (pid: string) => {
    restore?.();
    restore = null;
    const part = m.parts.find((p) => p.id === pid);
    const obj = m.objects.get(pid);
    if (!part) return;
    if (obj) restore = highlight(obj, 0xffb020, 0.7);
    chipEls.forEach((el, k) => el.setAttribute('aria-pressed', String(k === pid)));
    const lw = law(part.law);
    card.innerHTML = '';
    card.append(
      h('b', null, tr(part.name)),
      h('p', null, tr(part.desc)),
      ...(lw ? [h('p', { style: { color: 'var(--accent2)', fontSize: '13.5px' } }, `${tr(S.law)} ${lw.n} · ${tr(lw.name)}: “${tr(lw.mnemonic)}”`)] : []),
    );
    ui.stage.invalidate(100);
  };
  for (const p of m.parts) {
    const b = h('button', { type: 'button', 'aria-pressed': 'false', onclick: () => select(p.id) }, tr(p.name));
    chipEls.set(p.id, b);
    chips.appendChild(b);
    const obj = m.objects.get(p.id);
    if (obj) ui.stage.addPickable(obj, () => select(p.id));
  }
  const explode = slider({
    label: l('Explode', 'Despiece'),
    min: 0,
    max: 1,
    step: 0.01,
    value: 0,
    fmt: (v) => `${Math.round(v * 100)}%`,
    onInput: (v) => {
      m.setExplode(v);
      ui.stage.invalidate(60);
    },
  });
  const controls = h('div', { class: 'controls' }, explode.el);
  if (m.canRun) {
    controls.appendChild(
      toggle({
        label: l('Run it', 'Ponla en marcha'),
        value: false,
        onChange: (v) => {
          running = v;
          ui.stage.setContinuous('run', v);
        },
      }).el,
    );
  }
  ui.stage.frame((dt) => m.update?.(dt, running));
  ui.body.append(h('p', { class: 'intro' }, tr(mod.blurb)), controls, card, h('div', { class: 'sheet-h' }, tr(l('Parts', 'Piezas'))), chips);
  ui.foot.appendChild(h('button', { class: 'btn', onclick: () => navigate('/hall') }, '← ' + tr(S.machineHall)));
  ui.hint(tr(l('Slide “Explode” to take it apart. Tap any part.', 'Desliza “Despiece” para desarmarla. Toca cualquier pieza.')));
  m.setExplode(0);
  return () => {
    restore?.();
    ui.stage.dispose();
  };
}
