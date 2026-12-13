import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { getRenderer, getEnv, currentDpr, degrade } from './renderer';

export interface HandleSpec {
  /** World-space point under the pointer (constrained to plane/axis). */
  onDrag: (p: THREE.Vector3, info: { start: THREE.Vector3; e: PointerEvent }) => void;
  onStart?: (p: THREE.Vector3) => void;
  onEnd?: () => void;
  /** World plane to drag in. Default: plane facing the camera through the grab point. */
  plane?: () => THREE.Plane;
  /** Restrict motion to this world axis (through the grab point). */
  axis?: THREE.Vector3;
  enabled?: () => boolean;
}

interface HandleRec {
  obj: THREE.Object3D;
  spec: HandleSpec;
}

export interface OrbitOpts {
  minPolar?: number;
  maxPolar?: number;
  minAzimuth?: number;
  maxAzimuth?: number;
  minDist?: number;
  maxDist?: number;
  pan?: boolean;
}

export interface StageOpts {
  camPos: [number, number, number];
  target: [number, number, number];
  fov?: number;
  orbit?: false | OrbitOpts;
  background?: number;
  floor?: false | { radius?: number; y?: number; grid?: boolean };
  /** World-space [width, height] around the target that must stay in view (any screen shape). */
  fit?: [number, number];
}

const tmpV = new THREE.Vector3();
const labelV = new THREE.Vector3();

function shownInWorld(o: THREE.Object3D | null): boolean {
  while (o) {
    if (!o.visible) return false;
    o = o.parent;
  }
  return true;
}

export class Stage {
  readonly scene = new THREE.Scene();
  readonly camera: THREE.PerspectiveCamera;
  controls: OrbitControls | null = null;
  readonly el: HTMLElement;
  readonly labelLayer: HTMLElement;
  readonly ok: boolean;
  timeScale = 1;
  private r: THREE.WebGLRenderer | null;
  private ro: ResizeObserver | null = null;
  private frameFns = new Set<(dt: number, t: number) => void>();
  private continuous = new Set<string>();
  private aliveUntil = 0;
  private raf = 0;
  private inFrame = false;
  private last = 0;
  private t = 0;
  private disposed = false;
  private handles = new Map<THREE.Object3D, HandleRec>();
  private pickables: { obj: THREE.Object3D; fn: (o: THREE.Object3D, p: THREE.Vector3) => void }[] = [];
  private labels: { el: HTMLElement; pos: () => THREE.Vector3; visible?: () => boolean; dy: number | (() => number) }[] = [];
  private ray = new THREE.Raycaster();
  private ndc = new THREE.Vector2();
  private active: { rec: HandleRec; plane: THREE.Plane; start: THREE.Vector3; id: number } | null = null;
  private downAt: { x: number; y: number; t: number; id: number } | null = null;
  private home: { pos: THREE.Vector3; target: THREE.Vector3 };
  private camAnim: { from: THREE.Vector3; to: THREE.Vector3; tf: THREE.Vector3; tt: THREE.Vector3; t: number } | null = null;
  private slow = 0;
  private orbitOn: boolean;
  private orbitOpts: OrbitOpts;
  private fit: [number, number] | null;
  private baseHome: { pos: THREE.Vector3; target: THREE.Vector3 };
  private userMoved = false;
  private insets = { top: 0, bottom: 0 };
  private shift = 0;
  private shiftTo = 0;
  onTapEmpty?: () => void;
  private disposers: (() => void)[] = [];

  constructor(container: HTMLElement, opts: StageOpts) {
    this.el = container;
    this.el.classList.add('stage');
    this.r = getRenderer();
    this.ok = !!this.r;
    this.camera = new THREE.PerspectiveCamera(opts.fov ?? 40, 1, 0.05, 200);
    this.camera.position.set(...opts.camPos);
    this.home = { pos: new THREE.Vector3(...opts.camPos), target: new THREE.Vector3(...opts.target) };
    this.baseHome = { pos: this.home.pos.clone(), target: this.home.target.clone() };
    this.fit = opts.fit ?? null;
    this.orbitOpts = opts.orbit || {};
    this.labelLayer = document.createElement('div');
    this.labelLayer.className = 'labels';
    this.orbitOn = opts.orbit !== false;

    const bg = opts.background ?? 0x0e1115;
    this.scene.background = new THREE.Color(bg);
    this.scene.fog = new THREE.Fog(bg, 9, 26);

    const hemi = new THREE.HemisphereLight(0xe4ecff, 0x1c2026, 1.25);
    const key = new THREE.DirectionalLight(0xffffff, 1.7);
    key.position.set(3, 6, 5);
    const rim = new THREE.DirectionalLight(0x9fc4ff, 0.6);
    rim.position.set(-4, 3, -4);
    this.scene.add(hemi, key, rim);

    if (!this.r) return;
    const envTex = getEnv();
    if (envTex) {
      this.scene.environment = envTex;
      this.scene.environmentIntensity = 0.55;
    }

    if (opts.floor !== false) this.addFloor(opts.floor || {});

    this.el.appendChild(this.r.domElement);
    this.el.appendChild(this.labelLayer);

    if (this.orbitOn) {
      const c = new OrbitControls(this.camera, this.r.domElement);
      const o = (opts.orbit || {}) as OrbitOpts;
      c.target.copy(this.home.target);
      c.enableDamping = true;
      c.dampingFactor = 0.12;
      c.enablePan = o.pan ?? false;
      c.minPolarAngle = o.minPolar ?? 0.2;
      c.maxPolarAngle = o.maxPolar ?? Math.PI / 2 - 0.02;
      if (o.minAzimuth !== undefined) c.minAzimuthAngle = o.minAzimuth;
      if (o.maxAzimuth !== undefined) c.maxAzimuthAngle = o.maxAzimuth;
      c.rotateSpeed = 0.7;
      c.addEventListener('change', () => this.invalidate(50));
      c.addEventListener('start', () => {
        this.userMoved = true;
        this.el.classList.add('orbiting');
      });
      c.addEventListener('end', () => this.el.classList.remove('orbiting'));
      c.update();
      this.controls = c;
    }
    this.camera.lookAt(this.home.target);

    this.el.addEventListener('pointerdown', this.onDown, { capture: true });
    this.el.addEventListener('pointermove', this.onMove);
    this.el.addEventListener('pointerup', this.onUp);
    this.el.addEventListener('pointercancel', this.onUp);

    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(this.el);
    this.resize();
  }

  private addFloor(f: { radius?: number; y?: number; grid?: boolean }): void {
    const radius = f.radius ?? 12;
    const y = f.y ?? 0;
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grd.addColorStop(0, '#232a33');
    grd.addColorStop(0.6, '#171c23');
    grd.addColorStop(1, '#0e1115');
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const floor = new THREE.Mesh(new THREE.CircleGeometry(radius, 48), new THREE.MeshBasicMaterial({ map: tex }));
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = y - 0.001;
    floor.name = 'floor';
    this.scene.add(floor);
    if (f.grid !== false) {
      const grid = new THREE.GridHelper(radius * 1.4, Math.round(radius * 1.4 * 2), 0x2a323d, 0x1d232b);
      grid.position.y = y;
      const gm = grid.material as THREE.Material;
      gm.transparent = true;
      gm.opacity = 0.55;
      gm.depthWrite = false;
      this.scene.add(grid);
    }
  }

  resize(): void {
    if (!this.r || this.disposed) return;
    const w = Math.max(1, this.el.clientWidth);
    const h = Math.max(1, this.el.clientHeight);
    this.r.setPixelRatio(currentDpr());
    this.r.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.applyOffset();
    this.refit();
    this.invalidate(30);
  }

  /** Screen pixels covered by overlays (HUD on top, hints below): the view recentres on what's left. */
  setInsets(top: number, bottom = 0): void {
    if (Math.abs(top - this.insets.top) < 1 && Math.abs(bottom - this.insets.bottom) < 1) return;
    this.insets = { top, bottom };
    this.shiftTo = (top - bottom) / 2;
    this.refit();
    this.invalidate(500);
  }

  private applyOffset(): void {
    const w = Math.max(1, this.el.clientWidth);
    const h = Math.max(1, this.el.clientHeight);
    if (Math.abs(this.shift) < 0.5) this.camera.clearViewOffset();
    else this.camera.setViewOffset(w, h, 0, -this.shift, w, h);
    this.camera.updateProjectionMatrix();
  }

  /** Camera position that keeps the `fit` box in view from the direction of `pos`. */
  private fitted(pos: THREE.Vector3, target: THREE.Vector3): THREE.Vector3 {
    const out = pos.clone();
    const w = this.el.clientWidth;
    const h = this.el.clientHeight;
    if (!this.fit || w < 2 || h < 2) return out;
    const avail = Math.max(80, h - this.insets.top - this.insets.bottom);
    const tanV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2);
    const tanH = tanV * (w / h);
    const d = 1.06 * Math.max(this.fit[0] / 2 / tanH, this.fit[1] / 2 / (tanV * (avail / h)));
    const dir = out.sub(target).normalize();
    return target.clone().addScaledVector(dir, d);
  }

  private refit(): void {
    const pos = this.fitted(this.baseHome.pos, this.baseHome.target);
    this.home = { pos, target: this.baseHome.target.clone() };
    const d = pos.distanceTo(this.home.target);
    if (this.controls) {
      const o = this.orbitOpts;
      this.controls.minDistance = Math.min(o.minDist ?? d * 0.45, d * 0.8);
      this.controls.maxDistance = Math.max(o.maxDist ?? d * 1.8, d * 1.3);
    }
    if (this.camAnim) {
      this.camAnim.to.copy(pos);
      this.camAnim.tt.copy(this.home.target);
    } else if (!this.userMoved) {
      this.camera.position.copy(pos);
      if (this.controls) this.controls.target.copy(this.home.target);
      this.camera.lookAt(this.home.target);
      this.controls?.update();
    }
  }

  /** Request rendering for at least `ms` milliseconds. */
  invalidate(ms = 0): void {
    if (this.disposed || !this.r) return;
    this.aliveUntil = Math.max(this.aliveUntil, performance.now() + ms);
    // Inside a frame the loop decides itself whether to schedule the next one;
    // scheduling here too would start a second, parallel loop.
    if (!this.raf && !this.inFrame) this.raf = requestAnimationFrame(this.loop);
  }

  /** Keep rendering every frame while any key is on. */
  setContinuous(key: string, on: boolean): void {
    if (on) this.continuous.add(key);
    else this.continuous.delete(key);
    this.invalidate(60);
  }

  isContinuous(key: string): boolean {
    return this.continuous.has(key);
  }

  frame(fn: (dt: number, t: number) => void): () => void {
    this.frameFns.add(fn);
    return () => this.frameFns.delete(fn);
  }

  private loop = (now: number) => {
    this.raf = 0;
    if (this.disposed || !this.r) return;
    const real = this.last ? Math.min((now - this.last) / 1000, 0.05) : 1 / 60;
    this.last = now;
    const dt = real * this.timeScale;
    this.t += dt;
    this.inFrame = true;
    try {
      this.frameFns.forEach((fn) => {
        try {
          fn(dt, this.t);
        } catch (e) {
          console.error(e);
        }
      });
      if (this.shift !== this.shiftTo) {
        const k = Math.min(1, real * 9);
        this.shift += (this.shiftTo - this.shift) * k;
        if (Math.abs(this.shift - this.shiftTo) < 0.5) this.shift = this.shiftTo;
        this.applyOffset();
        this.aliveUntil = Math.max(this.aliveUntil, now + 60);
      }
      if (this.camAnim) {
        const a = this.camAnim;
        a.t = Math.min(1, a.t + real / 0.45);
        const k = 1 - Math.pow(1 - a.t, 3);
        this.camera.position.lerpVectors(a.from, a.to, k);
        if (this.controls) this.controls.target.lerpVectors(a.tf, a.tt, k);
        else this.camera.lookAt(tmpV.lerpVectors(a.tf, a.tt, k));
        if (a.t >= 1) this.camAnim = null;
      }
      let moving = false;
      if (this.controls) moving = this.controls.update();
      this.r.render(this.scene, this.camera);
      this.updateLabels();
      if (real > 1 / 32) this.slow++;
      else this.slow = Math.max(0, this.slow - 2);
      if (this.slow > 50) {
        this.slow = 0;
        if (degrade()) this.resize();
      }
      if (moving || this.camAnim) this.aliveUntil = Math.max(this.aliveUntil, now + 80);
    } finally {
      this.inFrame = false;
    }
    if (this.continuous.size > 0 || now < this.aliveUntil) this.raf = requestAnimationFrame(this.loop);
    else this.last = 0;
  };

  // ---------- labels ----------
  addLabel(el: HTMLElement, pos: THREE.Object3D | (() => THREE.Vector3), opts: { dy?: number | (() => number); visible?: () => boolean } = {}): () => void {
    const getter = typeof pos === 'function' ? pos : () => pos.getWorldPosition(new THREE.Vector3());
    const rec = { el, pos: getter, visible: opts.visible, dy: opts.dy ?? 0 };
    el.classList.add('label3d');
    this.labelLayer.appendChild(el);
    this.labels.push(rec);
    this.invalidate(30);
    return () => {
      el.remove();
      this.labels = this.labels.filter((x) => x !== rec);
    };
  }

  private updateLabels(): void {
    const w = this.el.clientWidth;
    const h = this.el.clientHeight;
    for (const lb of this.labels) {
      if (lb.visible && !lb.visible()) {
        lb.el.style.visibility = 'hidden';
        continue;
      }
      // project a copy: getters may hand back a vector they keep
      const p = labelV.copy(lb.pos()).project(this.camera);
      if (p.z > 1 || p.z < -1) {
        lb.el.style.visibility = 'hidden';
        continue;
      }
      lb.el.style.visibility = '';
      const x = (p.x * 0.5 + 0.5) * w;
      const y = (-p.y * 0.5 + 0.5) * h + (typeof lb.dy === 'function' ? lb.dy() : lb.dy);
      lb.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
  }

  // ---------- interaction ----------
  addHandle(obj: THREE.Object3D, spec: HandleSpec): () => void {
    const rec = { obj, spec };
    this.handles.set(obj, rec);
    return () => this.handles.delete(obj);
  }

  addPickable(obj: THREE.Object3D, fn: (o: THREE.Object3D, p: THREE.Vector3) => void): void {
    this.pickables.push({ obj, fn });
  }

  clearPickables(): void {
    this.pickables = [];
  }

  private setRay(e: PointerEvent): void {
    const rect = this.el.getBoundingClientRect();
    this.ndc.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.ray.setFromCamera(this.ndc, this.camera);
  }

  private hitHandle(e: PointerEvent): { rec: HandleRec; point: THREE.Vector3 } | null {
    if (!this.handles.size) return null;
    this.setRay(e);
    const objs: THREE.Object3D[] = [];
    this.handles.forEach((rec) => {
      if ((!rec.spec.enabled || rec.spec.enabled()) && shownInWorld(rec.obj)) objs.push(rec.obj);
    });
    const hits = this.ray.intersectObjects(objs, true);
    for (const hit of hits) {
      if (!shownInWorld(hit.object)) continue;
      let o: THREE.Object3D | null = hit.object;
      while (o && !this.handles.has(o)) o = o.parent;
      if (o) return { rec: this.handles.get(o)!, point: hit.point.clone() };
    }
    return null;
  }

  private planePoint(e: PointerEvent, plane: THREE.Plane): THREE.Vector3 | null {
    this.setRay(e);
    const out = new THREE.Vector3();
    return this.ray.ray.intersectPlane(plane, out);
  }

  private onDown = (e: PointerEvent) => {
    if (this.active || (e.pointerType === 'mouse' && e.button !== 0)) return;
    const hit = this.hitHandle(e);
    if (hit) {
      e.stopPropagation();
      e.preventDefault();
      const n = this.camera.getWorldDirection(new THREE.Vector3()).negate();
      const plane = hit.rec.spec.plane ? hit.rec.spec.plane() : new THREE.Plane().setFromNormalAndCoplanarPoint(n, hit.point);
      this.active = { rec: hit.rec, plane, start: hit.point.clone(), id: e.pointerId };
      if (this.controls) this.controls.enabled = false;
      try {
        this.el.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      this.el.classList.add('dragging');
      hit.rec.spec.onStart?.(hit.point);
      this.invalidate(200);
      return;
    }
    this.downAt = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  };

  private onMove = (e: PointerEvent) => {
    const a = this.active;
    if (a && e.pointerId === a.id) {
      e.preventDefault();
      const p = this.planePoint(e, a.plane);
      if (!p) return;
      if (a.rec.spec.axis) {
        const ax = a.rec.spec.axis;
        const d = tmpV.subVectors(p, a.start).dot(ax);
        p.copy(a.start).addScaledVector(ax, d);
      }
      a.rec.spec.onDrag(p, { start: a.start, e });
      this.invalidate(120);
      return;
    }
    if (e.pointerType === 'mouse' && e.buttons === 0) {
      this.el.style.cursor = this.hitHandle(e) ? 'grab' : '';
    }
  };

  private onUp = (e: PointerEvent) => {
    const a = this.active;
    if (a && e.pointerId === a.id) {
      this.active = null;
      if (this.controls && this.orbitOn) this.controls.enabled = true;
      this.el.classList.remove('dragging');
      try {
        this.el.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      a.rec.spec.onEnd?.();
      this.invalidate(200);
      return;
    }
    const d = this.downAt;
    if (d && e.pointerId === d.id) {
      this.downAt = null;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (dx * dx + dy * dy < 81 && performance.now() - d.t < 600) this.tap(e);
    }
  };

  private tap(e: PointerEvent): void {
    if (!this.pickables.length) {
      this.onTapEmpty?.();
      return;
    }
    this.setRay(e);
    const objs = this.pickables.filter((p) => shownInWorld(p.obj)).map((p) => p.obj);
    const hits = this.ray.intersectObjects(objs, true);
    for (const hit of hits) {
      let o: THREE.Object3D | null = hit.object;
      if (!shownInWorld(o)) continue;
      while (o) {
        const rec = this.pickables.find((p) => p.obj === o);
        if (rec) {
          rec.fn(rec.obj, hit.point);
          this.invalidate(100);
          return;
        }
        o = o.parent;
      }
    }
    this.onTapEmpty?.();
  }

  // ---------- camera ----------
  resetView(): void {
    this.userMoved = false;
    this.flyTo(this.home.pos, this.home.target);
  }

  /** New home view; `fit` (world width, height) replaces the framing box when given. */
  setHome(pos: THREE.Vector3, target: THREE.Vector3, fly = true, fit?: [number, number]): void {
    if (fit) this.fit = fit;
    this.baseHome = { pos: pos.clone(), target: target.clone() };
    const fp = this.fitted(this.baseHome.pos, this.baseHome.target);
    this.home = { pos: fp, target: target.clone() };
    this.userMoved = false;
    if (fly) this.flyTo(fp, target);
    else this.refit();
  }

  flyTo(pos: THREE.Vector3, target: THREE.Vector3): void {
    const tf = this.controls ? this.controls.target.clone() : this.home.target.clone();
    this.camAnim = { from: this.camera.position.clone(), to: pos.clone(), tf, tt: target.clone(), t: 0 };
    this.invalidate(500);
  }

  // ---------- teardown ----------
  /** Run `fn` when the stage is disposed. */
  onDispose(fn: () => void): void {
    this.disposers.push(fn);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    for (const fn of this.disposers.splice(0)) fn();
    if (this.raf) cancelAnimationFrame(this.raf);
    this.el.removeEventListener('pointerdown', this.onDown, { capture: true });
    this.el.removeEventListener('pointermove', this.onMove);
    this.el.removeEventListener('pointerup', this.onUp);
    this.el.removeEventListener('pointercancel', this.onUp);
    this.ro?.disconnect();
    this.controls?.dispose();
    this.frameFns.clear();
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      for (const mat of mats) {
        if (mat.userData.shared) continue;
        for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
        mat.dispose();
      }
    });
    this.scene.clear();
    if (this.r) {
      this.r.domElement.remove();
      this.r.renderLists.dispose();
    }
    this.labelLayer.remove();
  }
}
