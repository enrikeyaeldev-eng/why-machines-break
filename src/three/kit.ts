import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const COL = {
  steel: 0xb3bcc6,
  steelDark: 0x5e6772,
  iron: 0x3b424b,
  orange: 0xff7a1a,
  yellow: 0xffc21a,
  blue: 0x3fa7ff,
  red: 0xff4d4d,
  green: 0x3ddc84,
  violet: 0xa98bff,
  cyan: 0x2ad4d4,
  wood: 0xb4844f,
  woodDark: 0x8a6238,
  rubber: 0x202429,
  paint: 0x2f6fb3,
  white: 0xe8edf2,
  rope: 0xd8c79f,
  glass: 0x9fd2ff,
  handle: 0xffb020,
};

const cache = new Map<string, THREE.Material>();

type StdOpts = { metal?: number; rough?: number; emissive?: number; emissiveI?: number; flat?: boolean; opacity?: number; side?: THREE.Side; vc?: boolean };

/** Shared (cached) standard material. Never mutate a shared material: use own(). */
export function std(color: number, o: StdOpts = {}): THREE.MeshStandardMaterial {
  const key = `std:${color}:${JSON.stringify(o)}`;
  let m = cache.get(key) as THREE.MeshStandardMaterial | undefined;
  if (!m) {
    m = new THREE.MeshStandardMaterial({
      color,
      metalness: o.metal ?? 0.1,
      roughness: o.rough ?? 0.6,
      emissive: o.emissive ?? 0x000000,
      emissiveIntensity: o.emissiveI ?? 1,
      flatShading: o.flat ?? false,
      transparent: o.opacity !== undefined && o.opacity < 1,
      opacity: o.opacity ?? 1,
      side: o.side ?? THREE.FrontSide,
      vertexColors: o.vc ?? false,
    });
    m.userData.shared = true;
    cache.set(key, m);
  }
  return m;
}

export function basic(color: number, opacity = 1, depthTest = true): THREE.MeshBasicMaterial {
  const key = `basic:${color}:${opacity}:${depthTest}`;
  let m = cache.get(key) as THREE.MeshBasicMaterial | undefined;
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1 || !depthTest, opacity, depthTest, depthWrite: opacity >= 1 });
    m.userData.shared = true;
    cache.set(key, m);
  }
  return m;
}

/** A private copy of a material that will be disposed with the scene. */
export function own<T extends THREE.Material>(m: T): T {
  const c = m.clone() as T;
  c.userData = { ...c.userData, shared: false };
  return c;
}

export const MAT = {
  steel: () => std(COL.steel, { metal: 0.8, rough: 0.32 }),
  steelDark: () => std(COL.steelDark, { metal: 0.7, rough: 0.45 }),
  iron: () => std(COL.iron, { metal: 0.5, rough: 0.6 }),
  paint: (c: number) => std(c, { metal: 0.15, rough: 0.45 }),
  wood: () => std(COL.wood, { metal: 0, rough: 0.85 }),
  woodDark: () => std(COL.woodDark, { metal: 0, rough: 0.85 }),
  rubber: () => std(COL.rubber, { metal: 0, rough: 0.9 }),
  rope: () => std(COL.rope, { metal: 0, rough: 0.9 }),
  glass: () => std(COL.glass, { metal: 0, rough: 0.1, opacity: 0.35 }),
  handle: () => std(COL.handle, { metal: 0.1, rough: 0.4, emissive: 0xff8a00, emissiveI: 0.55 }),
};

// ---------- geometry helpers ----------

export function mesh(geo: THREE.BufferGeometry, mat: THREE.Material, name = ''): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.name = name;
  return m;
}

export function box(w: number, h: number, d: number, mat: THREE.Material, r = 0): THREE.Mesh {
  const geo = r > 0 ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2, h / 2, d / 2)) : new THREE.BoxGeometry(w, h, d);
  return new THREE.Mesh(geo, mat);
}

export function cyl(rTop: number, rBot: number, h: number, mat: THREE.Material, seg = 24): THREE.Mesh {
  return new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat);
}

export function sphere(r: number, mat: THREE.Material, seg = 16): THREE.Mesh {
  return new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(8, seg * 0.6)), mat);
}

/** Unit cylinder along +Y from y=0 to y=1, for rods and ropes aligned between points. */
export function unitRod(radius: number, mat: THREE.Material, seg = 8): THREE.Mesh {
  const g = new THREE.CylinderGeometry(radius, radius, 1, seg, 1);
  g.translate(0, 0.5, 0);
  return new THREE.Mesh(g, mat);
}

const UP = new THREE.Vector3(0, 1, 0);
const tv = new THREE.Vector3();

/** Stretch a unitRod between a and b (in the rod's parent space). */
export function between(rod: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3): void {
  tv.subVectors(b, a);
  const len = tv.length();
  rod.position.copy(a);
  rod.scale.set(1, Math.max(len, 1e-4), 1);
  if (len > 1e-6) rod.quaternion.setFromUnitVectors(UP, tv.multiplyScalar(1 / len));
}

/** Triangular prism (fulcrum wedge): base width w, height h, depth d; base on y=0. */
export function wedge(w: number, h: number, d: number, mat: THREE.Material): THREE.Mesh {
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(0, h);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false });
  g.translate(0, 0, -d / 2);
  return new THREE.Mesh(g, mat);
}

/** Spur gear (simplified trapezoid teeth). Axis along Z, centred. */
export function gearGeo(teeth: number, module: number, thickness: number, bore = 0): THREE.BufferGeometry {
  const pitchR = (module * teeth) / 2;
  const outer = pitchR + module;
  const root = pitchR - 1.25 * module;
  const step = (Math.PI * 2) / teeth;
  const s = new THREE.Shape();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const pts: [number, number][] = [
      [root, a - step * 0.27],
      [outer, a - step * 0.12],
      [outer, a + step * 0.12],
      [root, a + step * 0.27],
    ];
    pts.forEach(([r, ang], j) => {
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r;
      if (i === 0 && j === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    });
  }
  s.closePath();
  if (bore > 0) {
    const hole = new THREE.Path();
    hole.absarc(0, 0, bore, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth: thickness, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -thickness / 2);
  g.computeVertexNormals();
  return g;
}

/** Phase so that gear B (teeth zb) meshes with gear A placed to its left along +X. */
export function meshPhase(zb: number): number {
  return zb % 2 === 0 ? Math.PI / zb : 0;
}

/** Helical spring along +Y from 0 to len. */
export function springGeo(R: number, wire: number, turns: number, len: number, seg = 10): THREE.BufferGeometry {
  class Helix extends THREE.Curve<THREE.Vector3> {
    constructor() {
      super();
    }
    getPoint(t: number, target = new THREE.Vector3()) {
      const a = t * turns * Math.PI * 2;
      return target.set(Math.cos(a) * R, t * len, Math.sin(a) * R);
    }
  }
  return new THREE.TubeGeometry(new Helix(), Math.max(24, Math.round(turns * seg)), wire, 6, false);
}

/** Soft round contact shadow (shared texture). */
let shadowTex: THREE.Texture | null = null;
export function blobShadow(w: number, d: number, opacity = 0.55): THREE.Mesh {
  if (!shadowTex) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 32);
    grd.addColorStop(0, 'rgba(0,0,0,1)');
    grd.addColorStop(0.55, 'rgba(0,0,0,0.5)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    shadowTex = new THREE.CanvasTexture(c);
  }
  const m = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, opacity, depthWrite: false });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
  p.rotation.x = -Math.PI / 2;
  p.position.y = 0.004;
  p.renderOrder = -1;
  return p;
}

// ---------- arrows ----------

/** Straight force arrow. Length in world units. */
export class Arrow extends THREE.Group {
  private shaft: THREE.Mesh;
  private head: THREE.Mesh;
  private headLen: number;
  readonly mat: THREE.MeshBasicMaterial;

  constructor(color: number, radius = 0.025, headLen = 0.13, headR = 0.065) {
    super();
    this.mat = own(basic(color));
    this.headLen = headLen;
    const sg = new THREE.CylinderGeometry(radius, radius, 1, 10, 1);
    sg.translate(0, 0.5, 0);
    this.shaft = new THREE.Mesh(sg, this.mat);
    const hg = new THREE.ConeGeometry(headR, headLen, 16, 1);
    hg.translate(0, headLen / 2, 0);
    this.head = new THREE.Mesh(hg, this.mat);
    this.add(this.shaft, this.head);
    this.renderOrder = 5;
  }

  setColor(c: number): void {
    this.mat.color.setHex(c);
  }

  /** Arrow from `from` to `to` (tip at `to`). */
  fromTo(from: THREE.Vector3, to: THREE.Vector3): this {
    tv.subVectors(to, from);
    const len = tv.length();
    this.position.copy(from);
    if (len > 1e-6) this.quaternion.setFromUnitVectors(UP, tv.clone().divideScalar(len));
    this.setLength(len);
    return this;
  }

  /** Arrow ending at `tip`, pointing along `dir`, total length `len`. */
  tipAt(tip: THREE.Vector3, dir: THREE.Vector3, len: number): this {
    const d = dir.clone().normalize();
    return this.fromTo(tip.clone().addScaledVector(d, -len), tip);
  }

  /** Arrow starting at `tail`, pointing along `dir`. */
  tailAt(tail: THREE.Vector3, dir: THREE.Vector3, len: number): this {
    const d = dir.clone().normalize();
    return this.fromTo(tail, tail.clone().addScaledVector(d, len));
  }

  private setLength(len: number): void {
    const hl = Math.min(this.headLen, len * 0.6);
    const s = hl / this.headLen;
    this.head.scale.set(Math.max(s, 0.35), s, Math.max(s, 0.35));
    this.head.position.y = Math.max(len - hl, 0);
    this.shaft.scale.y = Math.max(len - hl, 1e-4);
    this.visible = len > 0.004;
  }
}

/** Curved arrow showing a turning effect (torque) around local Z. */
export class TorqueArrow extends THREE.Group {
  readonly mat: THREE.MeshBasicMaterial;
  private arc: THREE.Mesh;
  private head: THREE.Mesh;
  private R: number;

  constructor(color: number, R = 0.4, tube = 0.022) {
    super();
    this.R = R;
    this.mat = own(basic(color));
    this.arc = new THREE.Mesh(new THREE.TorusGeometry(R, tube, 6, 40, Math.PI * 1.5), this.mat);
    const hg = new THREE.ConeGeometry(tube * 3, tube * 7, 12);
    this.head = new THREE.Mesh(hg, this.mat);
    this.add(this.arc, this.head);
    this.set(1, 1);
  }

  /** dir: +1 counter-clockwise, -1 clockwise. amount 0..1 scales the arc. */
  set(dir: number, amount: number): void {
    const arcLen = Math.PI * (0.35 + 1.15 * Math.min(1, Math.max(0, amount)));
    this.arc.geometry.dispose();
    this.arc.geometry = new THREE.TorusGeometry(this.R, 0.022, 6, 40, arcLen);
    this.arc.rotation.z = 0;
    // head at the end of the arc, tangent direction
    const a = arcLen;
    this.head.position.set(Math.cos(a) * this.R, Math.sin(a) * this.R, 0);
    this.head.rotation.z = a; // cone points +Y; rotate so it points along tangent (ccw)
    this.scale.set(1, dir >= 0 ? 1 : -1, 1);
    this.visible = amount > 0.001;
  }
}

// ---------- colour maps ----------

/** Google "Turbo" colormap approximation (t in 0..1). */
export function turbo(t: number, out = new THREE.Color()): THREE.Color {
  t = Math.min(1, Math.max(0, t));
  const r = 0.13572138 + t * (4.6153926 + t * (-42.66032258 + t * (132.13108234 + t * (-152.94239396 + t * 59.28637943))));
  const g = 0.09140261 + t * (2.19418839 + t * (4.84296658 + t * (-14.18503333 + t * (4.27729857 + t * 2.82956604))));
  const b = 0.1066733 + t * (12.64194608 + t * (-60.58204836 + t * (110.36276771 + t * (-89.90310912 + t * 27.34824973))));
  return out.setRGB(Math.min(1, Math.max(0, r)), Math.min(1, Math.max(0, g)), Math.min(1, Math.max(0, b)), THREE.SRGBColorSpace);
}

/** Heat colours for temperature: dark -> red -> orange -> yellow-white. */
export function heatColor(t: number, out = new THREE.Color()): THREE.Color {
  t = Math.min(1, Math.max(0, t));
  if (t < 0.33) return out.setRGB(0.15 + t * 1.8, 0.05, 0.25 - t * 0.6, THREE.SRGBColorSpace);
  if (t < 0.66) return out.setRGB(0.75 + (t - 0.33) * 0.75, (t - 0.33) * 1.5, 0.05, THREE.SRGBColorSpace);
  return out.setRGB(1, 0.5 + (t - 0.66) * 1.4, (t - 0.66) * 2.4, THREE.SRGBColorSpace);
}

// ---------- labels ----------

export function tag(text: string, cls = ''): HTMLElement {
  const el = document.createElement('div');
  el.className = `tag ${cls}`;
  el.textContent = text;
  return el;
}

// ---------- explode helper ----------

export interface ExplodePart {
  obj: THREE.Object3D;
  dir: THREE.Vector3;
  dist: number;
  base?: THREE.Vector3;
}

export class Exploder {
  private parts: ExplodePart[] = [];
  add(obj: THREE.Object3D, dir: [number, number, number] | THREE.Vector3, dist: number): void {
    const d = Array.isArray(dir) ? new THREE.Vector3(...dir) : dir.clone();
    this.parts.push({ obj, dir: d.normalize(), dist, base: obj.position.clone() });
  }
  set(t: number): void {
    const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    for (const p of this.parts) p.obj.position.copy(p.base!).addScaledVector(p.dir, p.dist * k);
  }
  rebase(): void {
    for (const p of this.parts) p.base = p.obj.position.clone();
  }
}

/** Temporarily tint a group's meshes (for highlight). Returns restore fn. */
export function highlight(root: THREE.Object3D, color = 0xffb020, intensity = 0.6): () => void {
  const saved: [THREE.Mesh, THREE.Material | THREE.Material[]][] = [];
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.material || Array.isArray(m.material)) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (!('emissive' in mat)) return;
    saved.push([m, m.material]);
    const c = own(mat);
    c.emissive = new THREE.Color(color);
    c.emissiveIntensity = intensity;
    m.material = c;
  });
  return () => {
    for (const [m, mat] of saved) {
      (m.material as THREE.Material).dispose();
      m.material = mat;
    }
  };
}
