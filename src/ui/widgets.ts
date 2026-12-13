import { h, toast, vibrate } from '../core/dom';
import { tr, type L } from '../core/i18n';
import { addChallenge, lawProg } from '../core/store';
import { S } from '../core/strings';

export function slider(o: {
  label: L;
  min: number;
  max: number;
  step: number;
  value: number;
  fmt?: (v: number) => string;
  onInput: (v: number) => void;
}): { el: HTMLElement; set: (v: number) => void; input: HTMLInputElement } {
  const out = h('output', { class: 'sl-val' });
  const input = h('input', { type: 'range', min: o.min, max: o.max, step: o.step, value: o.value, 'aria-label': tr(o.label) }) as HTMLInputElement;
  const show = (v: number) => {
    out.textContent = o.fmt ? o.fmt(v) : String(v);
    const pct = ((v - o.min) / (o.max - o.min)) * 100;
    input.style.setProperty('--pct', `${pct}%`);
  };
  input.addEventListener('input', () => {
    const v = Number(input.value);
    show(v);
    o.onInput(v);
  });
  show(o.value);
  const el = h('label', { class: 'slider' }, h('div', { class: 'sl-top' }, h('span', { class: 'sl-label' }, tr(o.label)), out), input);
  return {
    el,
    input,
    set: (v: number) => {
      input.value = String(v);
      show(v);
    },
  };
}

export function segmented<T extends string | number>(o: {
  options: { value: T; label: L | string }[];
  value: T;
  onChange: (v: T) => void;
  label?: L;
}): { el: HTMLElement; set: (v: T) => void } {
  const btns = o.options.map((opt) =>
    h(
      'button',
      {
        class: 'seg-btn',
        type: 'button',
        'aria-pressed': String(opt.value === o.value),
        onclick: () => {
          set(opt.value);
          o.onChange(opt.value);
        },
      },
      tr(opt.label),
    ),
  );
  const set = (v: T) => btns.forEach((b, i) => b.setAttribute('aria-pressed', String(o.options[i].value === v)));
  const el = h('div', { class: 'seg-wrap' }, o.label ? h('div', { class: 'seg-label' }, tr(o.label)) : null, h('div', { class: 'seg', role: 'group' }, btns));
  return { el, set };
}

export function toggle(o: { label: L; value: boolean; onChange: (v: boolean) => void }): { el: HTMLElement; set: (v: boolean) => void } {
  const input = h('input', { type: 'checkbox' }) as HTMLInputElement;
  input.checked = o.value;
  input.addEventListener('change', () => o.onChange(input.checked));
  const el = h('label', { class: 'toggle' }, input, h('span', { class: 'tg-track' }, h('span', { class: 'tg-dot' })), h('span', null, tr(o.label)));
  return { el, set: (v) => (input.checked = v) };
}

export function button(label: L | string, onClick: () => void, cls = 'btn'): HTMLButtonElement {
  return h('button', { class: cls, type: 'button', onclick: onClick }, tr(label)) as HTMLButtonElement;
}

/** Readouts overlaid on the 3D stage. */
export class Hud {
  readonly el: HTMLElement;
  private items = new Map<string, { root: HTMLElement; val: HTMLElement; sub: HTMLElement }>();
  constructor(host: HTMLElement) {
    this.el = h('div', { class: 'hud' });
    host.appendChild(this.el);
  }
  add(key: string, label: L | string, opts: { wide?: boolean; color?: string } = {}): this {
    const val = h('div', { class: 'hud-val' }, '—');
    const sub = h('div', { class: 'hud-sub' });
    const root = h('div', { class: `hud-item${opts.wide ? ' wide' : ''}`, style: opts.color ? { '--c': opts.color } : undefined }, h('div', { class: 'hud-lab' }, tr(label)), val, sub);
    this.el.appendChild(root);
    this.items.set(key, { root, val, sub });
    return this;
  }
  set(key: string, value: string, sub = '', state: '' | 'ok' | 'bad' | 'warn' = ''): void {
    const it = this.items.get(key);
    if (!it) return;
    if (it.val.textContent !== value) it.val.textContent = value;
    if (it.sub.textContent !== sub) it.sub.textContent = sub;
    it.root.dataset.state = state;
  }
  show(key: string, on: boolean): void {
    const it = this.items.get(key);
    if (it) it.root.style.display = on ? '' : 'none';
  }
  clear(): void {
    this.items.clear();
    this.el.innerHTML = '';
  }
}

export interface ChallengeDef {
  id: string;
  text: L;
  /** Insight shown when completed. */
  win: L;
}

/** Sandbox challenge checklist (persisted per law). */
export class Challenges {
  readonly el: HTMLElement;
  private rows = new Map<string, HTMLElement>();
  private done: Set<string>;
  onAll?: () => void;
  constructor(
    private law: number,
    private defs: ChallengeDef[],
  ) {
    this.done = new Set(lawProg(law).ch ?? []);
    this.el = h('div', { class: 'challenges' }, h('div', { class: 'sheet-h' }, tr(S.challenges), h('span', { class: 'ch-count' })));
    for (const d of defs) {
      const row = h(
        'div',
        { class: 'ch-row', 'data-done': String(this.done.has(d.id)) },
        h('span', { class: 'ch-box', 'aria-hidden': 'true' }),
        h('div', { class: 'ch-text' }, h('div', null, tr(d.text)), h('div', { class: 'ch-win' }, tr(d.win))),
      );
      this.rows.set(d.id, row);
      this.el.appendChild(row);
    }
    this.updateCount();
  }
  has(id: string): boolean {
    return this.done.has(id);
  }
  get allDone(): boolean {
    return this.defs.every((d) => this.done.has(d.id));
  }
  complete(id: string): void {
    if (this.done.has(id)) return;
    this.done.add(id);
    addChallenge(this.law, id);
    const row = this.rows.get(id);
    row?.setAttribute('data-done', 'true');
    row?.classList.add('just');
    const def = this.defs.find((d) => d.id === id);
    if (def) toast('✓ ' + tr(def.win), 'ok', 4200);
    vibrate(20);
    this.updateCount();
    if (this.allDone) this.onAll?.();
  }
  private updateCount(): void {
    const c = this.el.querySelector('.ch-count');
    if (c) c.textContent = `${this.defs.filter((d) => this.done.has(d.id)).length}/${this.defs.length}`;
  }
}

/** A collapsible bottom sheet header with grab handle. */
export function sheetGrip(sheet: HTMLElement): HTMLElement {
  const grip = h('button', { class: 'grip', type: 'button', 'aria-label': 'Toggle panel' }, h('span'));
  grip.addEventListener('click', () => sheet.classList.toggle('collapsed'));
  return grip;
}

export function spinner(): HTMLElement {
  return h('div', { class: 'spinner', role: 'status' }, h('span'), tr(S.loading));
}
