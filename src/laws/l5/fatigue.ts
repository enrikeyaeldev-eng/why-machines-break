/** Fatigue model shared by the Law 5 lesson parts. Stresses in MPa. */

/** Stress concentration factor of a square window (half-size A) with corner radius r. Round window: 3. */
export const ktWindow = (A: number, r: number): number => 3 + 1.1 * (Math.sqrt(A / Math.max(r, 1e-3)) - 1);

/** Ellipse-tip formula: a slit of half-length A whose tips have radius r. */
export const ktSlit = (A: number, r: number): number => 1 + 2 * Math.sqrt(A / Math.max(r, 1e-3));

/** Aluminium skin in the stress lab. */
export const PLATE = { SE: 150, SU: 480 };

/**
 * Cycles until a crack (Basquin line through 0.9·Su at 1,000 cycles and the
 * fatigue limit Se at 10 million). Below Se: Infinity.
 */
export function cyclesToCrack(peak: number, se = PLATE.SE, su = PLATE.SU): number {
  if (peak <= se) return Infinity;
  if (peak >= su) return 1;
  const m = Math.log(1e4) / Math.log((0.9 * su) / se);
  return Math.max(1, 1e7 * Math.pow(se / peak, m));
}
