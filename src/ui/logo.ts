/** Gear-with-a-crack logo, generated so favicon and in-app logo match. */
export function gearPath(cx: number, cy: number, teeth: number, rOut: number, rIn: number, hole: number): string {
  const step = (Math.PI * 2) / teeth;
  const pts: string[] = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step - Math.PI / 2;
    for (const [r, k] of [
      [rIn, -0.3],
      [rOut, -0.15],
      [rOut, 0.15],
      [rIn, 0.3],
    ] as const) {
      const x = cx + Math.cos(a + k * step) * r;
      const y = cy + Math.sin(a + k * step) * r;
      pts.push(`${x.toFixed(2)} ${y.toFixed(2)}`);
    }
  }
  const ring = `M${pts.join('L')}Z`;
  const h = `M${cx + hole} ${cy}A${hole} ${hole} 0 1 0 ${cx - hole} ${cy}A${hole} ${hole} 0 1 0 ${cx + hole} ${cy}Z`;
  return ring + h;
}

export const CRACK = 'M27.5 3.5L22.5 15.5L28.5 22L21 32.5L25 44.5';

export function logoSvg(): string {
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#ff7a1a" fill-rule="evenodd" d="${gearPath(24, 24, 10, 21, 16, 6)}"/><path d="${CRACK}" fill="none" stroke="#0e1115" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
