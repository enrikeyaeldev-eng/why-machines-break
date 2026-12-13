import { h } from '../core/dom';
import { getLang, l, tr, type L } from '../core/i18n';
import type { StoryBeat } from '../core/types';
import type { Stage } from '../three/stage';

export const G = 9.81;

export const isEn = (): boolean => getLang() === 'en';

export const ease = (k: number): number => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

export const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));

/** Run `fn(k, dt)` for `dur` seconds of stage time (k: 0→1). Keeps the stage rendering meanwhile. */
export function anim(stage: Stage, dur: number, fn: (k: number, dt: number) => void, key = 'test'): Promise<void> {
  return new Promise((resolve) => {
    let t = 0;
    stage.setContinuous(key, true);
    const off = stage.frame((dt) => {
      t += dt;
      const k = Math.min(1, t / dur);
      fn(k, dt);
      if (k >= 1) {
        off();
        stage.setContinuous(key, false);
        resolve();
      }
    });
  });
}

/** Story diagram whose SVG follows the current language. */
export function diagram(beat: Omit<StoryBeat, 'kind' | 'svg'>, svg: (en: boolean) => string): StoryBeat {
  const b: StoryBeat = { kind: 'diagram', ...beat };
  Object.defineProperty(b, 'svg', { get: () => svg(isEn()), enumerable: true });
  return b;
}

/** Formula picture: an SVG redrawn from a slider, with a caption underneath. */
export function sliderVisual(
  host: HTMLElement,
  o: { min: number; max: number; step: number; value: number; aria: L; viewBox?: string; draw: (v: number, en: boolean) => string; caption: (v: number) => string },
): () => void {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', o.viewBox ?? '0 0 320 200');
  host.appendChild(svg);
  const input = h('input', { type: 'range', min: o.min, max: o.max, step: o.step, value: o.value, 'aria-label': tr(o.aria) }) as HTMLInputElement;
  const label = h('div', { class: 'muted', style: { fontSize: '14px', margin: '6px 0 0' } });
  host.append(input, label);
  const draw = () => {
    const v = Number(input.value);
    input.style.setProperty('--pct', `${((v - o.min) / (o.max - o.min)) * 100}%`);
    svg.innerHTML = o.draw(v, isEn());
    label.textContent = o.caption(v);
  };
  input.addEventListener('input', draw);
  draw();
  return () => input.removeEventListener('input', draw);
}

/** Pie chart markup (inline SVG). */
export function pieSvg(slices: { v: number; color: string; label?: string }[], size = 120): string {
  const total = slices.reduce((s, x) => s + Math.max(0, x.v), 0) || 1;
  const r = size / 2 - 2;
  const c = size / 2;
  let a = -Math.PI / 2;
  const parts: string[] = [];
  for (const s of slices) {
    const frac = Math.max(0, s.v) / total;
    if (frac <= 0) continue;
    if (frac > 0.9999) {
      parts.push(`<circle cx="${c}" cy="${c}" r="${r}" fill="${s.color}"/>`);
      break;
    }
    const a2 = a + frac * Math.PI * 2;
    const large = frac > 0.5 ? 1 : 0;
    parts.push(
      `<path d="M${c} ${c} L${(c + Math.cos(a) * r).toFixed(2)} ${(c + Math.sin(a) * r).toFixed(2)} A${r} ${r} 0 ${large} 1 ${(c + Math.cos(a2) * r).toFixed(2)} ${(c + Math.sin(a2) * r).toFixed(2)} Z" fill="${s.color}"/>`,
    );
    a = a2;
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true">${parts.join('')}</svg>`;
}

/** Shared verdict words. */
export const W = {
  pass: l('PASS', 'BIEN'),
  fail: l('FAIL', 'FALLA'),
};
