import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { COL, MAT, TorqueArrow, blobShadow, box, cyl, gearGeo, meshPhase, own, std, tag, unitRod, between } from '../../three/kit';
import { segmented, toggle, button } from '../../ui/widgets';
import { G, clamp } from '../common';
import type { PlayModule } from '../types';

// Motor: straight torque–speed line from stall torque to free speed.
export const T_STALL = 7; // N·m
export const W_FREE = 25; // rad/s (≈ 240 rpm)
export const ETA = 0.9; // gear mesh efficiency
const R_DRUM = 0.06; // m
const MOD = 0.012; // gear module (m per tooth of diameter)
const LOADS = [
  { kg: 5, name: l('Bucket 5 kg', 'Balde 5 kg') },
  { kg: 20, name: l('Sack 20 kg', 'Saco 20 kg') },
  { kg: 50, name: l('Crate 50 kg', 'Cajón 50 kg') },
];
const DRIVERS = [10, 12, 15, 20, 30];
const DRIVENS = [10, 15, 20, 30, 45, 60];

export function winch(kg: number, nIn: number, nOut: number) {
  const ratio = nOut / nIn;
  const tLoad = kg * G * R_DRUM; // torque on the drum
  const tMotor = tLoad / (ratio * ETA);
  const stall = tMotor >= T_STALL;
  const wMotor = stall ? 0 : W_FREE * (1 - tMotor / T_STALL);
  const wDrum = wMotor / ratio;
  const v = wDrum * R_DRUM;
  return { ratio, tLoad, tMotor, stall, wMotor, wDrum, v, power: kg * G * v };
}

const rpm = (w: number) => (w * 60) / (Math.PI * 2);

const mod: PlayModule = {
  intro: l(
    '<b>Lift the loads with a small motor.</b> The motor can only twist so hard (7 N·m). Pick the gear teeth, or drag a gear’s glowing rim to resize it, then run the motor. Too little gearing and it stalls.',
    '<b>Levanta las cargas con un motor pequeño.</b> El motor solo puede torcer hasta cierto punto (7 N·m). Elige los dientes, o arrastra el borde brillante de un engranaje para cambiar su tamaño, y enciende el motor. Con poca reducción se ahoga.',
  ),
  challenges: [
    {
      id: 'crate',
      text: l('Lift the 50 kg crate.', 'Levanta el cajón de 50 kg.'),
      win: l('Small drives big: a 10-tooth pinion on a 60-tooth gear multiplies torque by 6, so the weak motor wins, slowly.', 'Chico mueve a grande: un piñón de 10 dientes sobre uno de 60 multiplica el torque por 6, así el motor débil gana, despacio.'),
    },
    {
      id: 'fast',
      text: l('Lift the 5 kg bucket faster than 0.6 m/s.', 'Sube el balde de 5 kg a más de 0,6 m/s.'),
      win: l('Light load, little gearing: torque traded back for speed. Too much speed-up and the motor runs out of torque again.', 'Carga liviana, poca reducción: cambias torque por velocidad. Si te pasas, al motor le vuelve a faltar torque.'),
    },
    {
      id: 'stall',
      text: l('Make the motor stall.', 'Haz que el motor se ahogue.'),
      win: l('Stall = the load needs more torque than the motor can give. The cure isn’t a bigger motor: it’s a bigger gear ratio.', 'Ahogarse = la carga pide más torque del que da el motor. La cura no es un motor más grande: es más reducción.'),
    },
  ],
  stageOpts: {
    camPos: [0.85, 1.17, 3.6],
    target: [0.15, 0.82, 0],
    fov: 40,
    fit: [1.95, 1.75],
    orbit: { minAzimuth: -1.1, maxAzimuth: 1.1, minPolar: 0.5, maxPolar: 1.55 },
  },

  mount(ctx) {
    const { stage, hud, controls, challenges } = ctx;
    const scene = stage.scene;
    let loadIdx = 2;
    let nIn = 15;
    let nOut = 45;
    let running = false;
    let lift = 0; // m above the floor
    const TOP = 0.62;
    let a1 = 0; // motor angle
    let a2 = 0; // drum angle

    hud
      .add('tm', l('Motor torque', 'Torque del motor'), { color: 'var(--blue)' })
      .add('wm', l('Motor speed', 'Vel. del motor'), { color: 'var(--blue)' })
      .add('ratio', l('Gear ratio', 'Relación'), { color: 'var(--accent2)' })
      .add('td', l('Drum torque', 'Torque del tambor'), { color: 'var(--accent)' })
      .add('v', l('Lift speed', 'Vel. de subida'), { color: 'var(--accent)' })
      .add('p', l('Lift power', 'Potencia'), { color: 'var(--green)' });

    // ----- frame -----
    const C2 = new THREE.Vector3(0.3, 1.18, 0);
    const steelMat = std(0x4c5560, { metal: 0.6, rough: 0.5 });
    const post = box(0.08, C2.y + 0.05, 0.08, steelMat, 0.01);
    post.position.set(C2.x, (C2.y + 0.05) / 2, -0.14);
    const base = box(1.9, 0.05, 0.5, std(0x2b323c, { metal: 0.3, rough: 0.7 }), 0.01);
    base.position.set(-0.15, 0.025, -0.05);
    scene.add(post, base, blobShadow(2.1, 0.8, 0.4));

    // ----- gears -----
    const gearMat1 = std(COL.blue, { metal: 0.35, rough: 0.4 });
    const gearMat2 = std(0xff8a2a, { metal: 0.35, rough: 0.4 });
    const g1 = new THREE.Mesh(gearGeo(nIn, MOD, 0.035, 0.012), gearMat1);
    const g2 = new THREE.Mesh(gearGeo(nOut, MOD, 0.035, 0.012), gearMat2);
    const shaft2 = cyl(0.016, 0.016, 0.42, MAT.steel(), 12);
    shaft2.rotation.x = Math.PI / 2;
    shaft2.position.set(C2.x, C2.y, 0.02);
    const drum = cyl(R_DRUM, R_DRUM, 0.14, std(0x8c96a3, { metal: 0.7, rough: 0.35 }), 24);
    drum.rotation.x = Math.PI / 2;
    drum.position.set(C2.x, C2.y, 0.13);
    const drumMark = box(0.012, 0.02, 0.142, MAT.steelDark());
    drumMark.position.set(0, R_DRUM, 0);
    const drumPivot = new THREE.Group();
    drumPivot.position.set(C2.x, C2.y, 0.13);
    drumPivot.add(drumMark);
    g2.position.copy(C2);
    scene.add(g1, g2, shaft2, drum, drumPivot);

    // motor (sits behind the pinion)
    const motor = new THREE.Group();
    const motorMat = own(std(0x39414c, { metal: 0.5, rough: 0.45 }));
    const can = cyl(0.11, 0.11, 0.24, motorMat, 24);
    can.rotation.x = Math.PI / 2;
    can.position.z = -0.17;
    const fins = cyl(0.115, 0.115, 0.04, MAT.steelDark(), 24);
    fins.rotation.x = Math.PI / 2;
    fins.position.z = -0.27;
    const mshaft = cyl(0.012, 0.012, 0.12, MAT.steel(), 10);
    mshaft.rotation.x = Math.PI / 2;
    mshaft.position.z = -0.03;
    const mstand = box(0.18, 0.5, 0.2, steelMat, 0.01);
    motor.add(can, fins, mshaft, mstand);
    scene.add(motor);

    // rope + loads
    const rope = unitRod(0.008, MAT.rope(), 6);
    scene.add(rope);
    const loads: THREE.Object3D[] = [];
    const bucket = new THREE.Group();
    const bk = cyl(0.11, 0.085, 0.2, std(0x4f9ad8, { metal: 0.3, rough: 0.5 }), 20);
    bk.position.y = 0.1;
    bucket.add(bk);
    const sack = new THREE.Group();
    const sk = box(0.3, 0.32, 0.22, std(0xc9b48a, { rough: 0.95 }), 0.08);
    sk.position.y = 0.16;
    sack.add(sk);
    const crate = new THREE.Group();
    const cr = box(0.42, 0.38, 0.36, MAT.wood(), 0.015);
    cr.position.y = 0.19;
    const band1 = box(0.43, 0.04, 0.37, MAT.woodDark());
    band1.position.y = 0.08;
    const band2 = band1.clone();
    band2.position.y = 0.3;
    crate.add(cr, band1, band2);
    const loadH = [0.2, 0.32, 0.38];
    for (const o of [bucket, sack, crate]) {
      scene.add(o);
      loads.push(o);
    }
    const loadShadow = blobShadow(0.6, 0.45, 0.5);
    scene.add(loadShadow);
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 14), MAT.steel());
    scene.add(hook);

    const pitchR = (n: number) => (MOD * n) / 2;
    // torque arrows + labels
    const ta1 = new TorqueArrow(COL.blue, 0.2);
    const ta2 = new TorqueArrow(COL.orange, 0.2);
    ta1.position.z = 0.06;
    ta2.position.z = 0.24;
    scene.add(ta1, ta2);
    const tag1 = tag('', 'blue');
    const tag2 = tag('', '');
    const stallTag = tag(tr(l('STALL', 'AHOGADO')), 'red');
    stallTag.style.display = 'none';
    stage.addLabel(tag1, () => motor.position.clone().add(new THREE.Vector3(-pitchR(nIn) - 0.3, 0, 0.1)));
    stage.addLabel(tag2, () => new THREE.Vector3(C2.x + 0.4, 0.6, 0.1));
    stage.addLabel(stallTag, () => motor.position.clone().add(new THREE.Vector3(0, 0.3, 0)));
    const loadTag = tag('', 'red');
    stage.addLabel(loadTag, () => loads[loadIdx].position.clone().add(new THREE.Vector3(-0.36, loadH[loadIdx] + 0.1, 0)));

    // rim handles (drag to resize)
    const ringMat = own(std(COL.handle, { emissive: 0xff8a00, emissiveI: 0.5, opacity: 0.55 }));
    ringMat.transparent = true;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 6, 48), ringMat);
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.018, 6, 48), ringMat);
    ring1.position.z = 0.03;
    ring2.position.copy(C2).setZ(0.03);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const hit1 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 32), hitMat);
    const hit2 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 32), hitMat);
    ring1.add(hit1);
    ring2.add(hit2);
    scene.add(ring1, ring2);
    const dragTag = tag(tr(l('↔ DRAG RIM', '↔ ARRASTRA')), 'hint');
    stage.addLabel(dragTag, () => C2.clone().add(new THREE.Vector3(-0.05, -pitchR(nOut) - 0.1, 0.1)));

    function rebuild() {
      g1.geometry.dispose();
      g1.geometry = gearGeo(nIn, MOD, 0.035, 0.012);
      g2.geometry.dispose();
      g2.geometry = gearGeo(nOut, MOD, 0.035, 0.012);
      const c1x = C2.x - pitchR(nIn) - pitchR(nOut);
      g1.position.set(c1x, C2.y, 0);
      motor.position.set(c1x, C2.y, 0);
      mstand.position.set(0, -C2.y / 2 + 0.03, -0.17);
      mstand.scale.y = (C2.y - 0.05) / 0.5;
      ta1.position.x = c1x;
      ta1.position.y = C2.y;
      ta2.position.set(C2.x, C2.y, 0.24);
      ring1.position.set(c1x, C2.y, 0.03);
      ring1.scale.setScalar(pitchR(nIn) + MOD);
      ring2.scale.setScalar(pitchR(nOut) + MOD);
      seg1.set(nIn);
      seg2.set(nOut);
      a2 = -a1 * (nIn / nOut);
      pose();
    }

    let lastT1 = -1;
    let lastT2 = -1;
    let stalledShown = false;
    function pose(jitter = 0) {
      const w = winch(LOADS[loadIdx].kg, nIn, nOut);
      g1.rotation.z = a1;
      g2.rotation.z = a2 + meshPhase(nOut);
      drumPivot.rotation.z = a2;
      motor.position.x = C2.x - pitchR(nIn) - pitchR(nOut) + jitter;
      g1.position.x = motor.position.x;
      // rope from the drum's right side down to the load
      const lx = C2.x + R_DRUM;
      loads.forEach((o, i) => (o.visible = i === loadIdx));
      const ld = loads[loadIdx];
      ld.position.set(lx, lift, 0.13);
      loadShadow.position.set(lx, 0.052, 0.13);
      loadShadow.scale.setScalar(Math.max(0.4, 1 - lift * 0.8));
      const top = lift + loadH[loadIdx] + 0.04;
      hook.position.set(lx, top, 0.13);
      between(rope, new THREE.Vector3(lx, top + 0.03, 0.13), new THREE.Vector3(lx, C2.y, 0.13));
      // torque arrows (rebuild only when changed)
      const t1 = Math.min(1, w.tMotor / T_STALL);
      const t2 = Math.min(1, (w.stall ? T_STALL * w.ratio * ETA : w.tLoad) / (T_STALL * 6));
      if (Math.abs(t1 - lastT1) > 0.02) {
        ta1.set(-1, t1);
        lastT1 = t1;
      }
      if (Math.abs(t2 - lastT2) > 0.02) {
        ta2.set(1, t2);
        lastT2 = t2;
      }
      ta1.mat.color.setHex(w.stall ? COL.red : COL.blue);
      const shown = running && w.stall;
      if (shown !== stalledShown) {
        stalledShown = shown;
        stallTag.style.display = shown ? '' : 'none';
        motorMat.emissive.setHex(shown ? 0xff2020 : 0x000000);
        motorMat.emissiveIntensity = shown ? 0.5 : 0;
      }
      tag1.textContent = `${num(Math.min(w.tMotor, T_STALL), 1)} N·m · ${num(running ? rpm(w.wMotor) : 0)} rpm`;
      tag2.textContent = `${num(w.stall ? T_STALL * w.ratio * ETA : w.tLoad, 1)} N·m · ${num(running ? rpm(w.wDrum) : 0, 1)} rpm`;
      loadTag.textContent = `${LOADS[loadIdx].kg} kg`;
      report(w);
    }

    function report(w: ReturnType<typeof winch>) {
      const on = running;
      hud.set('tm', `${num(Math.min(w.tMotor, T_STALL), 1)} N·m`, `${Math.round(Math.min(1, w.tMotor / T_STALL) * 100)}% ${tr(l('of max', 'del máx.'))}`, w.stall ? 'bad' : w.tMotor > 0.8 * T_STALL ? 'warn' : '');
      hud.set('wm', `${num(on ? rpm(w.wMotor) : 0)} rpm`, on && w.stall ? tr(l('stalled', 'ahogado')) : '', on && w.stall ? 'bad' : '');
      hud.set('ratio', `×${num(w.ratio, 2)}`, `${nIn} → ${nOut}`);
      hud.set('td', `${num(w.stall ? T_STALL * w.ratio * ETA : w.tLoad, 1)} N·m`, `${tr(l('load needs', 'la carga pide'))} ${num(w.tLoad, 1)}`);
      hud.set('v', on ? `${num(w.v, 2)} m/s` : '—', '', on && !w.stall ? 'ok' : '');
      hud.set('p', on ? `${num(w.power)} W` : '—');
    }

    // ----- loop -----
    stage.frame((dt) => {
      if (!running) return;
      const w = winch(LOADS[loadIdx].kg, nIn, nOut);
      if (w.stall) {
        challenges.complete('stall');
        pose(Math.sin(performance.now() * 0.09) * 0.004);
        return;
      }
      a1 -= w.wMotor * dt;
      a2 = -a1 * (nIn / nOut);
      lift += w.v * dt;
      if (lift > 0.25) {
        if (LOADS[loadIdx].kg === 50) challenges.complete('crate');
        if (LOADS[loadIdx].kg === 5 && w.v > 0.6) challenges.complete('fast');
      }
      if (lift >= TOP) {
        lift = TOP;
        setRunning(false);
      }
      pose();
    });

    // ----- drag the rims to resize gears -----
    const nearest = (arr: number[], v: number) => arr.reduce((b, x) => (Math.abs(x - v) < Math.abs(b - v) ? x : b), arr[0]);
    stage.addHandle(ring2, {
      plane: () => new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.03),
      onDrag: (p) => {
        const r = Math.hypot(p.x - C2.x, p.y - C2.y);
        const n = nearest(DRIVENS, (2 * r) / MOD);
        if (n !== nOut) {
          nOut = n;
          dragTag.style.display = 'none';
          rebuild();
        }
      },
    });
    stage.addHandle(ring1, {
      plane: () => new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.03),
      onDrag: (p) => {
        // the motor slides so the gears stay meshed: centre = C2 - (r1 + r2)
        const r = Math.hypot(p.x - ring1.position.x, p.y - C2.y);
        const n = nearest(DRIVERS, (2 * r) / MOD);
        if (n !== nIn) {
          nIn = n;
          dragTag.style.display = 'none';
          rebuild();
        }
      },
    });

    // ----- controls -----
    const loadSeg = segmented({
      label: l('Load', 'Carga'),
      options: LOADS.map((x, i) => ({ value: i, label: x.name })),
      value: loadIdx,
      onChange: (v) => {
        loadIdx = v;
        lift = 0;
        setRunning(false);
        pose();
      },
    });
    const seg1 = segmented({
      label: l('Motor gear (blue) teeth', 'Dientes del piñón del motor (azul)'),
      options: DRIVERS.map((n) => ({ value: n, label: String(n) })),
      value: nIn,
      onChange: (v) => {
        nIn = v;
        rebuild();
      },
    });
    const seg2 = segmented({
      label: l('Drum gear (orange) teeth', 'Dientes del engranaje del tambor (naranja)'),
      options: DRIVENS.map((n) => ({ value: n, label: String(n) })),
      value: nOut,
      onChange: (v) => {
        nOut = v;
        rebuild();
      },
    });
    const runBtn = button(l('▶ Run motor', '▶ Encender motor'), () => setRunning(!running), 'btn btn-primary');
    const lowerBtn = button(l('Lower the load', 'Bajar la carga'), () => {
      lift = 0;
      setRunning(false);
      pose();
    }, 'btn btn-small');
    const slow = toggle({
      label: l('Slow motion', 'Cámara lenta'),
      value: false,
      onChange: (v) => {
        stage.timeScale = v ? 0.25 : 1;
      },
    });
    function setRunning(on: boolean) {
      if (on && lift >= TOP - 1e-3) lift = 0;
      running = on;
      runBtn.textContent = tr(on ? l('■ Stop motor', '■ Apagar motor') : l('▶ Run motor', '▶ Encender motor'));
      stage.setContinuous('run', on);
      pose();
    }
    const row = document.createElement('div');
    row.className = 'btn-row';
    row.append(runBtn, lowerBtn);
    controls.append(loadSeg.el, seg1.el, seg2.el, row, slow.el);

    rebuild();
    stage.invalidate(100);
    return () => {
      stage.timeScale = 1;
      stage.setContinuous('run', false);
    };
  },
};

export const clampTeeth = (n: number) => clamp(n, 10, 60);
export default mod;
