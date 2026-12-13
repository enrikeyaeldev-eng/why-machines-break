import * as THREE from 'three';
import { std } from '../../three/kit';

export type Shape = 'flat' | 'edge' | 'ibeam';

/** Cross-section properties (mm). y is depth (vertical), z is width. */
export const SECTIONS: Record<Shape, { I: number; c: number; area: number; d: number; w: number }> = {
  flat: { I: (200 * 50 ** 3) / 12, c: 25, area: 10000, d: 50, w: 200 },
  edge: { I: (50 * 200 ** 3) / 12, c: 100, area: 10000, d: 200, w: 50 },
  ibeam: { I: 2 * ((120 * 25 ** 3) / 12 + 120 * 25 * 112.5 ** 2) + (20 * 200 ** 3) / 12, c: 125, area: 10000, d: 250, w: 120 },
};

export const MATERIALS = {
  wood: { E: 11e9, strength: 40, color: 0xc8955a },
  aluminium: { E: 70e9, strength: 240, color: 0xc7ced6 },
  steel: { E: 200e9, strength: 355, color: 0x8d969f },
};
export type Mat = keyof typeof MATERIALS;

function sectionShape(s: Shape, scale: number): THREE.Shape {
  const sh = new THREE.Shape();
  const S = SECTIONS[s];
  const k = scale / 1000; // mm → world
  if (s === 'ibeam') {
    const bf = 120 * k / 2;
    const tw = 20 * k / 2;
    const d = 250 * k / 2;
    const tf = 25 * k;
    sh.moveTo(-bf, -d);
    sh.lineTo(bf, -d);
    sh.lineTo(bf, -d + tf);
    sh.lineTo(tw, -d + tf);
    sh.lineTo(tw, d - tf);
    sh.lineTo(bf, d - tf);
    sh.lineTo(bf, d);
    sh.lineTo(-bf, d);
    sh.lineTo(-bf, d - tf);
    sh.lineTo(-tw, d - tf);
    sh.lineTo(-tw, -d + tf);
    sh.lineTo(-bf, -d + tf);
    sh.closePath();
  } else {
    const w = (S.w * k) / 2;
    const d = (S.d * k) / 2;
    sh.moveTo(-w, -d);
    sh.lineTo(w, -d);
    sh.lineTo(w, d);
    sh.lineTo(-w, d);
    sh.closePath();
  }
  return sh;
}

/**
 * A beam along X (centred), built from a cross-section, that can bend and show
 * stress colours. `scale` multiplies the real section size for visibility.
 */
export class Beam {
  readonly mesh: THREE.Mesh;
  private orig: Float32Array;
  private colors: THREE.BufferAttribute;
  readonly length: number;
  readonly halfDepth: number;

  constructor(shape: Shape, length: number, scale = 1, segs = 64) {
    this.length = length;
    const g = new THREE.ExtrudeGeometry(sectionShape(shape, scale), { depth: length, steps: segs, bevelEnabled: false });
    g.rotateY(Math.PI / 2);
    g.translate(-length / 2, 0, 0);
    const n = g.attributes.position.count;
    this.colors = new THREE.BufferAttribute(new Float32Array(n * 3).fill(0.6), 3);
    g.setAttribute('color', this.colors);
    this.orig = (g.attributes.position.array as Float32Array).slice();
    this.halfDepth = (SECTIONS[shape].d * scale) / 2000;
    this.mesh = new THREE.Mesh(g, std(0xffffff, { vc: true, rough: 0.6, metal: 0.05 }));
  }

  /**
   * dy(x): downward deflection (world units) at x; stress(x, yFrac): signed
   * stress fraction (−1 compression … +1 tension) at x and relative height
   * (−1 bottom … +1 top). base: material colour for zero stress.
   */
  update(dy: (x: number) => number, stress: ((x: number, yFrac: number) => number) | null, base: THREE.Color): void {
    const pos = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const c = this.colors.array as Float32Array;
    const tmp = new THREE.Color();
    const cold = new THREE.Color(0x2f7bff);
    const hot = new THREE.Color(0xff3b2f);
    for (let i = 0; i < pos.count; i++) {
      const x = this.orig[i * 3];
      const y = this.orig[i * 3 + 1];
      arr[i * 3 + 1] = y - dy(x);
      if (stress) {
        const s = Math.max(-1, Math.min(1, stress(x, y / this.halfDepth)));
        tmp.copy(base).lerp(s < 0 ? cold : hot, Math.min(1, Math.abs(s) * 1.15));
      } else tmp.copy(base);
      c[i * 3] = tmp.r;
      c[i * 3 + 1] = tmp.g;
      c[i * 3 + 2] = tmp.b;
    }
    pos.needsUpdate = true;
    this.colors.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
  }

  dispose(): void {
    this.mesh.geometry.dispose();
  }
}

/** Simply supported span L (m) with point load F (N) at a from the left support. Returns deflection (m) and moment (N·m) at s. */
export function pointLoad(L: number, a: number, F: number, EI: number) {
  const b = L - a;
  return {
    v: (s: number) => {
      if (s <= 0 || s >= L) return 0;
      if (s <= a) return (F * b * s * (L * L - b * b - s * s)) / (6 * EI * L);
      const r = L - s;
      return (F * a * r * (L * L - a * a - r * r)) / (6 * EI * L);
    },
    M: (s: number) => (s <= 0 || s >= L ? 0 : s <= a ? (F * b * s) / L : (F * a * (L - s)) / L),
    Mmax: (F * a * b) / L,
  };
}
