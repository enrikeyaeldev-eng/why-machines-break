import * as THREE from 'three';
import { l, num, tr } from '../core/i18n';
import { anim, clamp, ease } from '../laws/common';
import { basic, blobShadow, box, cyl, highlight, own, std, tag } from '../three/kit';
import type { Stage } from '../three/stage';
import { XF, XR, WR, buildAnatomy } from './anatomy';
import { shakeAt, type CaseDef, type CaseResult, type CaseView } from './cases';

export const OVERVIEW: CaseView = { pos: [4.6, 2.4, 5.0], target: [0, 0.55, 0], fit: [4.8, 1.8] };

export interface CapScene {
  /** Which faults are still on the car (case id → true while broken). */
  setFaults(f: Record<string, boolean>): void;
  /** Camera, x-ray and tap targets for a case (null: the whole car). */
  focus(c: CaseDef | null): void;
  play(c: CaseDef, r: CaseResult): Promise<void>;
  highlight(objId: string | null): void;
}

const SLOPE = Math.atan(0.15);
const v3 = (p: [number, number, number]) => new THREE.Vector3(...p);

export function buildScene(stage: Stage, onPick: (partId: string) => void): CapScene {
  const A = buildAnatomy(0x2f6fb3);
  const { car } = A;

  // the car sits on a rig that can tilt about the rear wheels' contact patch (for slope tests)
  const rig = new THREE.Group();
  rig.position.set(XR, 0, 0);
  stage.scene.add(rig);
  rig.add(car.group);
  car.group.position.x = -XR;
  const shadow = blobShadow(4.6, 2.2, 0.5);
  car.group.add(shadow);

  // ---------- test props ----------
  const ramp = box(7.5, 0.12, 2.4, std(0x59616b, { rough: 0.85 }), 0.03);
  ramp.position.set(-XR + 0.4, -0.061, 0);
  ramp.visible = false;
  rig.add(ramp);

  const rollers = new THREE.Group();
  const pit = box(1.1, 0.012, 2.2, std(0x15181c, { rough: 0.9 }));
  pit.position.set(XF, 0.004, 0);
  rollers.add(pit);
  const rollerMat = std(0x8a929b, { metal: 0.8, rough: 0.35 });
  const rollerMeshes: THREE.Mesh[] = [];
  for (const dx of [-0.2, 0.2]) {
    const r = cyl(0.12, 0.12, 2.0, rollerMat, 20);
    r.rotation.x = Math.PI / 2;
    r.position.set(XF + dx, -0.07, 0);
    rollers.add(r);
    rollerMeshes.push(r);
  }
  rollers.visible = false;
  stage.scene.add(rollers);

  const bagMat = std(0xc9b48a, { rough: 0.95 });
  const bags = new THREE.Group();
  for (const [x, z] of [
    [-1.5, 0.24],
    [-1.5, -0.24],
    [-1.82, 0.24],
    [-1.82, -0.24],
  ]) {
    const b = box(0.28, 0.13, 0.4, bagMat, 0.05);
    b.position.set(x, 0.43, z);
    bags.add(b);
  }
  bags.visible = false;
  car.body.add(bags);

  const bumpGeo = new THREE.CylinderGeometry(0.16, 0.16, 1.9, 18, 1, false, 0, Math.PI);
  bumpGeo.rotateX(Math.PI / 2);
  bumpGeo.rotateZ(Math.PI / 2);
  const bump = new THREE.Mesh(bumpGeo, std(0xffc21a, { rough: 0.6 }));
  bump.scale.set(1, 0.5, 1);
  bump.visible = false;
  stage.scene.add(bump);

  // steam puffs from under the bonnet: each fades as it rises
  const puffGeo = new THREE.SphereGeometry(0.09, 10, 8);
  const puffs: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>[] = [];
  for (let i = 0; i < 9; i++) {
    const mat = own(basic(0xffffff, 0.35));
    mat.depthWrite = false;
    const p = new THREE.Mesh(puffGeo, mat);
    p.visible = false;
    car.body.add(p);
    puffs.push(p);
  }
  let steamT = 0;
  function steam(dt: number, on: boolean) {
    steamT += dt;
    puffs.forEach((p, i) => {
      const u = (steamT * 0.6 + i / puffs.length) % 1;
      p.visible = on;
      p.position.set(1.55 + Math.sin(i * 2.1) * 0.25, 0.9 + u * 0.7, Math.cos(i * 1.7) * 0.4);
      p.scale.setScalar(0.5 + u * 1.1);
      p.material.opacity = 0.35 * (1 - u);
    });
  }

  // ---------- labels ----------
  type Tag = { el: HTMLElement; local: THREE.Vector3; parent: THREE.Object3D; on: boolean };
  const tags: Tag[] = [0, 1, 2].map(() => ({ el: tag('', ''), local: new THREE.Vector3(), parent: car.group, on: false }));
  const tw = new THREE.Vector3();
  for (const t of tags) {
    stage.addLabel(t.el, () => t.parent.localToWorld(tw.copy(t.local)), { visible: () => t.on });
  }
  function say(i: number, text: string, cls: string, at: [number, number, number], parent: THREE.Object3D = car.group) {
    const t = tags[i];
    if (t.el.textContent !== text) t.el.textContent = text;
    // keep 'label3d' (added by the stage, it positions the tag)
    const c = `tag label3d ${cls}`;
    if (t.el.className !== c) t.el.className = c;
    t.local.set(...at);
    t.parent = parent;
    t.on = true;
  }
  const hush = () => tags.forEach((t) => (t.on = false));

  // ---------- lights (for the night-time test) ----------
  const lights: { light: THREE.Light; base: number }[] = [];
  stage.scene.traverse((o) => {
    const li = o as THREE.Light;
    if (li.isLight) lights.push({ light: li, base: li.intensity });
  });
  const dayBg = (stage.scene.background as THREE.Color).clone();
  const nightBg = new THREE.Color(0x04060b);
  function night(k: number) {
    (stage.scene.background as THREE.Color).copy(dayBg).lerp(nightBg, k);
    stage.scene.fog?.color.copy(stage.scene.background as THREE.Color);
    for (const { light, base } of lights) light.intensity = base * (1 - 0.7 * k);
  }

  // ---------- state ----------
  let faults: Record<string, boolean> = {};
  let wheelScale = 1;
  let staticPitch = 0;
  let current: CaseDef | null = null;
  let spinA = 0;

  function applyFaults() {
    A.setBalanceWeight(!!faults.shake);
    A.setBootLight(!!faults.battery);
    A.setCableSlack(!!faults.handbrake);
    A.setSoftSprings(!!faults.sag);
    A.setBolts(!!faults.clunk);
    wheelScale = faults.tyres ? 1.12 : 1;
    A.setWheelScale(wheelScale);
    A.setHoseWet(!!faults.pedal);
    A.setCrack(faults.rattle ? 0.6 : 0);
    staticPitch = faults.sag ? 0.008 : 0;
    A.setRide(0, staticPitch);
    stage.invalidate(80);
  }

  function setView(v: CaseView) {
    stage.setHome(v3(v.pos), v3(v.target), true, v.fit);
    A.setXray(!!v.xray, v.xray === 'all');
  }

  const objsFor = (id: string): THREE.Object3D[] => (id === 'wheels' ? car.wheels : [A.obj.get(id)].filter((o): o is THREE.Object3D => !!o));

  function focus(c: CaseDef | null) {
    current = c;
    setView(c ? c.view : OVERVIEW);
    stage.clearPickables();
    if (c)
      for (const p of c.parts)
        for (const o of objsFor(p.obj)) stage.addPickable(o, () => onPick(p.id));
    stage.invalidate(120);
  }

  let restore: (() => void)[] = [];
  function setHighlight(id: string | null) {
    restore.forEach((f) => f());
    restore = [];
    if (id) for (const o of objsFor(id)) restore.push(highlight(o, 0xffb020, 0.7));
    stage.invalidate(60);
  }

  /** Put everything back after a test. */
  function settle() {
    hush();
    rig.rotation.z = 0;
    rig.position.y = 0;
    car.group.position.x = -XR;
    ramp.visible = false;
    rollers.visible = false;
    bags.visible = false;
    bump.visible = false;
    car.wheels.forEach((w) => {
      w.position.y = WR * wheelScale;
      w.rotation.x = 0;
      w.rotation.y = 0;
    });
    A.setRide(0, staticPitch);
    A.setLever(0);
    A.setPedal(0);
    A.setHeat(0, 0);
    A.setSteer(0);
    steam(0, false);
    night(0);
    car.body.rotation.x = 0;
    applyFaults();
    stage.invalidate(120);
  }

  const shake = (amp: number) => (Math.random() - 0.5) * amp;

  // ---------- the tests ----------
  async function play(c: CaseDef, r: CaseResult) {
    if (c.testView) setView(c.testView);
    const a = r.anim;
    try {
      switch (c.id) {
        case 'shake':
          await playShake(a.peak);
          break;
        case 'battery':
          await playBattery(a.left, r.pass);
          break;
        case 'handbrake':
          await playHandbrake(a.clicks, a.roll);
          break;
        case 'overheat':
          await playOverheat(a.eng, a.hose);
          break;
        case 'sag':
          await playSag(a.drop, !!a.bang);
          break;
        case 'clunk':
          await playClunk(a.clunks);
          break;
        case 'tyres':
          await playTyres(a.push, a.speedo);
          break;
        case 'pedal':
          await playPedal(a.sink);
          break;
        case 'rattle':
          await playRattle(a.at);
          break;
      }
    } finally {
      settle();
      if (current) setView(current.view);
    }
  }

  async function playShake(peak: number) {
    rollers.visible = true;
    const steerAt: [number, number, number] = [0.47, 1.5, 0.36];
    await anim(stage, 5.2, (k, dt) => {
      const v = 60 + 70 * clamp(k / 0.92, 0, 1);
      const mm = shakeAt(peak, v);
      spinA += (v / 3.6 / WR) * 0.12 * dt;
      A.spin(spinA);
      rollerMeshes.forEach((m) => (m.rotation.y -= (v / 3.6 / 0.12) * 0.12 * dt));
      const s = Math.sin(performance.now() / 18);
      A.setSteer(mm * 0.022 * s);
      car.wheels[0].rotation.x = mm * 0.006 * s;
      A.setRide(mm * 0.0012 * Math.sin(performance.now() / 23), staticPitch);
      say(0, `${num(Math.round(v))} km/h`, 'blue', [XF + 0.25, 0.02, 1.25]);
      say(1, `${tr(l('Steering shake', 'Vibración del volante'))} ${num(mm, 1)} mm`, mm > 1 ? 'red' : 'green', steerAt, car.body);
    });
  }

  async function playBattery(left: number, ok: boolean) {
    const battAt: [number, number, number] = [1.64, 0.95, -0.47];
    await anim(stage, 5, (k) => {
      const nk = Math.sin(Math.PI * clamp(k / 0.85, 0, 1));
      night(nk * 0.9);
      const charge = 100 - (100 - left) * clamp(k / 0.85, 0, 1);
      const nightN = k < 0.42 ? 1 : 2;
      say(0, `${tr(l('Night', 'Noche'))} ${nightN}`, 'violet', [-0.2, 1.75, 0]);
      say(1, `${tr(l('Battery', 'Batería'))} ${num(Math.round(charge))}%`, charge < 40 ? 'red' : 'green', battAt);
      if (!ok) say(2, tr(l('warm!', '¡tibia!')), 'orange', [-1.9, 1.08, 0.4]);
      else tags[2].on = false;
    });
    night(0);
    tags[2].on = false;
    await anim(stage, 1.4, (k) => {
      if (ok) {
        A.setRide(shake(0.006), staticPitch);
        say(0, tr(l('Starts ✓', 'Arranca ✓')), 'green', [1.2, 1.3, 0]);
      } else say(0, tr(l('click… nothing', 'clic… nada')), 'red', [1.2, 1.3, 0]);
      void k;
    });
  }

  async function playHandbrake(clicks: number, roll: number) {
    ramp.visible = true;
    await anim(stage, 1.1, (k) => (rig.rotation.z = SLOPE * ease(k)));
    const top = clicks / 11;
    await anim(stage, 1.7, (k) => {
      const kk = ease(k);
      A.setLever(top * kk);
      const n = Math.max(1, Math.round(clicks * kk));
      say(0, `${n} ${tr(l(n === 1 ? 'click' : 'clicks', n === 1 ? 'clic' : 'clics'))}${n >= 11 ? ' ⤒' : ''}`, n >= 8 ? 'red' : 'yellow', [0.2, 0.95, 0], car.body);
    });
    await anim(stage, 2.6, (k) => {
      if (roll > 0) {
        const d = roll * k * k;
        car.group.position.x = -XR - d;
        A.spin(spinA - d / (WR * wheelScale));
        say(1, `${tr(l('Rolling back', 'Se va atrás'))} ${num(Math.round(d * 100))} cm`, 'red', [-1.2, 1.75, 0]);
      } else say(1, tr(l('Holds ✓', 'Se sostiene ✓')), 'green', [-0.6, 1.6, 0]);
    });
    await anim(stage, 0.9, (k) => {
      A.setLever(top * (1 - k));
      rig.rotation.z = SLOPE * (1 - ease(k));
      car.group.position.x = -XR - roll * (1 - ease(k));
    });
  }

  async function playOverheat(engMax: number, hoseMax: number) {
    const ok = engMax < 100;
    let fanA = 0;
    await anim(stage, 5.6, (k, dt) => {
      const min = Math.round(20 * k);
      const warm = clamp(k / 0.3, 0, 1);
      const T = ok ? 20 + 70 * ease(warm) : k < 0.3 ? 20 + 70 * ease(warm) : 90 + (engMax - 90) * clamp((k - 0.3) / 0.45, 0, 1);
      const Th = ok ? (k < 0.3 ? 20 : 20 + (hoseMax - 20) * clamp((k - 0.3) / 0.12, 0, 1)) : 20 + (hoseMax - 20) * k;
      A.setHeat(clamp((T - 20) / 100, 0, 1), clamp((Th - 20) / 75, 0, 1));
      spinA += 9 * dt;
      A.spin(spinA);
      if (T > 98 || (ok && k > 0.75)) {
        fanA += 22 * dt;
        A.setFan(fanA);
      }
      steam(dt, T > 112);
      say(0, `${tr(l('Minute', 'Minuto'))} ${min} · ${tr(min < 12 ? l('motorway', 'autopista') : l('town', 'ciudad'))}`, 'violet', [1.2, 1.45, 0]);
      say(1, `${tr(l('Engine', 'Motor'))} ${Math.round(T)} °C`, T > 105 ? 'red' : T > 80 ? 'yellow' : 'blue', [1.3, 1.05, 0.06]);
      say(2, `${tr(l('Top hose', 'Manguera'))} ${Math.round(Th)} °C`, Th > 70 ? 'yellow' : 'blue', [1.75, 1.0, -0.2]);
    });
  }

  async function playSag(dropCm: number, bang: boolean) {
    const drop = dropCm / 100;
    bags.visible = true;
    const sagPitch = drop / car.wheelbase;
    await anim(stage, 1.3, (k) => {
      const kk = ease(k);
      bags.children.forEach((b, i) => (b.position.y = 0.43 + (1 - kk) * (0.9 + i * 0.12)));
      A.setRide(-drop * 0.5 * kk, staticPitch + sagPitch * kk);
      say(0, `−${num(dropCm * kk, 1)} cm`, dropCm > 7 ? 'red' : 'green', [-2.05, 0.95, 0.75]);
    });
    bump.visible = true;
    let banged = false;
    const H = 0.08;
    const lift = (x: number, xb: number) => {
      const d = (x - xb) / 0.3;
      return Math.abs(d) < 1 ? H * Math.cos((d * Math.PI) / 2) : 0;
    };
    await anim(stage, 2.6, (k) => {
      const xb = 3.2 - 6.4 * k;
      bump.position.set(xb, 0, 0);
      bump.visible = xb > -2.1; // gone before it reaches the camera
      const lf = lift(XF, xb);
      const lr = lift(XR, xb);
      car.wheels.forEach((w, i) => (w.position.y = WR * wheelScale + (i < 2 ? lf : lr)));
      const heave = (lf + lr) * 0.45;
      const pitch = staticPitch + sagPitch + ((lf - lr) * 0.8) / car.wheelbase;
      A.setRide(-drop * 0.5 + heave + (bang && lr > H * 0.8 ? shake(0.012) : 0), pitch);
      if (bang && lr > H * 0.7 && !banged) banged = true;
      if (banged) say(1, tr(l('BANG! hits the stops', '¡GOLPE! llega a los topes')), 'red', [-1.3, 1.25, 0.7]);
      else if (!bang && k > 0.75) say(1, tr(l('Smooth ✓', 'Suave ✓')), 'green', [-1.3, 1.25, 0.7]);
    });
    await anim(stage, 0.8, (k) => {
      A.setRide(-drop * 0.5 * (1 - k), staticPitch + sagPitch * (1 - k));
      bags.children.forEach((b) => (b.position.y = 0.43 + k * 1.2));
    });
  }

  async function playClunk(clunks: number) {
    const fr = car.wheels[1];
    let jolt = 0;
    let n = 0;
    const hit = () => {
      if (n >= clunks) return;
      n++;
      jolt = 1;
    };
    // hard stop
    await anim(stage, 1.8, (k, dt) => {
      const v = 1 - k;
      spinA += 14 * v * dt;
      A.spin(spinA);
      A.setRide(-0.012 * Math.sin(Math.PI * k), staticPitch - 0.02 * Math.sin(Math.PI * Math.min(1, k * 1.4)));
      if (k > 0.35 && n === 0) hit();
      jolt = Math.max(0, jolt - dt * 4);
      fr.rotation.x = jolt * 0.07 * Math.sin(performance.now() / 15);
      if (n > 0 && clunks) say(0, tr(l('clunk!', '¡clonc!')), 'red', [XF, 0.95, -1.0]);
      say(1, tr(l('Hard stop', 'Frenada fuerte')), 'violet', [0.2, 1.7, 0]);
    });
    tags[0].on = false;
    // tight turn
    await anim(stage, 2.2, (k, dt) => {
      const steerA = 0.4 * Math.sin(Math.PI * k);
      car.wheels[0].rotation.y = steerA;
      fr.rotation.y = steerA;
      spinA += 5 * dt;
      A.spin(spinA);
      car.body.rotation.x = -0.025 * Math.sin(Math.PI * k);
      if ((k > 0.3 && n === 1) || (k > 0.6 && n === 2)) hit();
      jolt = Math.max(0, jolt - dt * 4);
      fr.rotation.x = jolt * 0.07 * Math.sin(performance.now() / 15);
      if (clunks && jolt > 0.2) say(0, tr(l('clunk!', '¡clonc!')), 'red', [XF, 0.95, -1.0]);
      else tags[0].on = false;
      say(1, tr(l('Tight turn', 'Giro cerrado')), 'violet', [0.2, 1.7, 0]);
      if (!clunks && k > 0.5) say(2, tr(l('No clunk ✓', 'Sin golpes ✓')), 'green', [XF, 1.0, -1.0]);
    });
  }

  async function playTyres(push: number, speedo: number) {
    ramp.visible = true;
    await anim(stage, 1.0, (k) => (rig.rotation.z = SLOPE * ease(k)));
    const dist = 0.3 * (push - 2.0);
    let d = 0;
    await anim(stage, 2.4, (k) => {
      d = dist * k * k;
      car.group.position.x = -XR + d;
      A.spin(spinA + d / (WR * wheelScale));
      say(0, `${tr(l('Push at the road', 'Empuje en el suelo'))} ${num(push, 1)} kN`, push < 4.9 ? 'yellow' : 'green', [0.6, 1.8, 0]);
    });
    spinA += d / (WR * wheelScale);
    await anim(stage, 0.9, (k) => {
      rig.rotation.z = SLOPE * (1 - ease(k));
      car.group.position.x = -XR + d * (1 - ease(k));
    });
    ramp.visible = false;
    rollers.visible = true;
    await anim(stage, 2.4, (k, dt) => {
      const kk = ease(clamp(k / 0.6, 0, 1));
      spinA += (100 / 3.6 / (WR * wheelScale)) * 0.12 * dt * kk;
      A.spin(spinA);
      rollerMeshes.forEach((m) => (m.rotation.y -= 2.5 * dt * kk));
      say(0, `${tr(l('True speed', 'Velocidad real'))} ${Math.round(100 * kk)} km/h`, 'blue', [XF + 0.2, -0.05, 1.3]);
      say(1, `${tr(l('Speedometer shows', 'El velocímetro marca'))} ${Math.round(speedo * kk)}`, speedo < 97 ? 'red' : 'green', [0.5, 1.6, 0.36], car.body);
    });
  }

  async function playPedal(sinkCm: number) {
    const resAt: [number, number, number] = [1.08, 1.05, 0.42];
    await anim(stage, 0.8, (k) => {
      A.setPedal(0.35 * ease(k));
      say(0, `${Math.round(80 * ease(k))} bar`, 'blue', resAt, car.body);
    });
    const drip = A.obj.get('drip');
    await anim(stage, 3.4, (k) => {
      const s = sinkCm > 0 ? k : 0;
      A.setPedal(0.35 + 0.45 * s);
      const p = 80 - 35 * s;
      say(0, `${Math.round(p)} bar`, p < 70 ? 'red' : 'green', resAt, car.body);
      say(1, `${Math.round(30 * k)} s`, 'violet', [0.4, 1.7, 0.36]);
      if (sinkCm > 0) {
        say(2, tr(l('leaking', 'gotea')), 'orange', [-1.15, 0.75, 0.62], car.body);
        if (drip) drip.scale.setScalar(1 + k * 0.8);
      }
    });
    if (drip) drip.scale.setScalar(1);
    await anim(stage, 0.5, (k) => A.setPedal((0.35 + (sinkCm > 0 ? 0.45 : 0)) * (1 - k)));
  }

  async function playRattle(at: number) {
    const ex = A.groups.exhaust;
    const base = ex.position.clone();
    const cracked = at > 0 && at < 0.05;
    await anim(stage, 5.4, (k) => {
      const cyc = 2 * k;
      ex.position.set(base.x + shake(0.004), base.y + Math.sin(performance.now() / 11) * 0.005, base.z + shake(0.004));
      let crack = 0;
      if (cracked) crack = 0.6 + 0.4 * k;
      else if (at > 0 && cyc > at) crack = clamp((cyc - at) / 0.4, 0, 1);
      A.setCrack(crack);
      say(0, `${num(cyc, 1)} M ${tr(l('vibrations', 'sacudidas'))}`, 'violet', [-1.45, 0.75, -0.6], car.body);
      if (crack > 0.3) say(1, tr(l('rattle!', '¡traqueteo!')), 'red', [-1.6, 0.05, -0.75], car.body);
      else if (at === 0 && k > 0.6) say(1, tr(l('no crack ✓', 'sin grieta ✓')), 'green', [-1.6, 0.05, -0.75], car.body);
      else tags[1].on = false;
    });
    ex.position.copy(base);
  }

  applyFaults();
  focus(null);

  return {
    setFaults(f) {
      faults = { ...f };
      applyFaults();
    },
    focus,
    play,
    highlight: setHighlight,
  };
}

