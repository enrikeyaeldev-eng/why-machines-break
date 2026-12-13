import { h, frag } from '../core/dom';
import { tr, l } from '../core/i18n';
import { navigate } from '../core/router';
import { markStep } from '../core/store';
import { S } from '../core/strings';
import type { StoryBeat } from '../core/types';
import type { LawMeta } from '../laws/registry';
import { nextStepLabel } from '../ui/shell';
import { storySources } from '../ui/sources';

export default async function story(container: HTMLElement, meta: LawMeta) {
  const c = (await meta.load!.content()).default;
  const beats = c.story;
  const wrap = h('div', { class: 'story' });
  container.classList.add('storyview');
  container.appendChild(wrap);
  let i = 0;

  const go = (d: number) => {
    const j = Math.min(beats.length - 1, Math.max(0, i + d));
    if (j === i) return;
    i = j;
    render();
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === ' ') go(1);
    if (e.key === 'ArrowLeft') go(-1);
  };
  window.addEventListener('keydown', onKey);

  function beatEl(b: StoryBeat): HTMLElement {
    const el = h('div', { class: `beat${b.kind === 'law' ? ' law-beat' : ''}`, 'aria-live': 'polite' });
    if (b.kind === 'law') {
      el.append(
        h('div', { class: 'law-ic' }, frag(meta.icon)),
        h('div', { class: 'kicker' }, `${tr(S.law)} ${meta.n}`),
        h('h2', null, tr(meta.name)),
        ...(b.body ? [h('p', null, tr(b.body))] : []),
        h('p', { style: { color: 'var(--accent2)', fontWeight: '650' } }, `“${tr(meta.mnemonic)}”`),
      );
      const src = storySources(c.sources);
      if (src) el.appendChild(src);
      return el;
    }
    if (b.kicker) el.appendChild(h('div', { class: 'kicker' }, tr(b.kicker)));
    if (b.kind === 'stat' && b.stat) el.appendChild(h('div', { class: 'stat' }, b.stat, b.statUnit ? h('small', null, tr(b.statUnit)) : null));
    if (b.title) el.appendChild(h('h2', null, tr(b.title)));
    if (b.kind === 'diagram' && b.svg) el.appendChild(h('div', { class: 'diagram', html: b.svg }));
    if (b.body) el.appendChild(h('p', null, tr(b.body)));
    if (b.caption) el.appendChild(h('p', { class: 'caption' }, tr(b.caption)));
    return el;
  }

  function render() {
    wrap.innerHTML = '';
    const b = beats[i];
    const last = i === beats.length - 1;
    if (last) markStep(meta.n, 'story');
    const segs = h('div', { class: 'segs' }, beats.map((_, k) => h('span', { class: k <= i ? 'on' : '' })));
    const metaRow = h('div', { class: 'story-meta' }, h('span', null, tr(c.storyWhere)), h('span', null, `${i + 1}/${beats.length}`));
    const be = beatEl(b);
    be.addEventListener('click', (e) => {
      if ((e.target as HTMLElement).closest('button,a,details')) return;
      const r = be.getBoundingClientRect();
      go((e as MouseEvent).clientX - r.left > r.width * 0.35 ? 1 : -1);
    });
    const nav = h(
      'div',
      { class: 'story-nav' },
      h('button', { class: 'btn btn-ghost', type: 'button', disabled: i === 0, onclick: () => go(-1) }, '←'),
      last
        ? h('button', { class: 'btn btn-primary', type: 'button', style: { flex: '3' }, onclick: () => navigate(`/law/${meta.n}/play`) }, nextStepLabel('story'))
        : h('button', { class: 'btn btn-primary', type: 'button', style: { flex: '3' }, onclick: () => go(1) }, tr(l('Next', 'Siguiente')) + ' →'),
    );
    wrap.append(segs, metaRow, h('div', { class: 'kicker', style: { color: 'var(--dim)', marginBottom: '2px' } }, tr(c.storyTitle)), be, nav);
  }
  render();
  return () => window.removeEventListener('keydown', onKey);
}
