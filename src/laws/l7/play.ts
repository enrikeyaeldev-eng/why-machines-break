import * as THREE from 'three';
import { toast } from '../../core/dom';
import { l, num, tr } from '../../core/i18n';
import { buildCar } from '../../three/car';
import { Arrow, COL, MAT, basic, box, cyl, own, std, tag } from '../../three/kit';
import { button, slider, toggle } from '../../ui/widgets';
import { h } from '../../core/dom';
import { G, anim, clamp } from '../common';
import type { PlayModule } from '../types';

const W_CAR = 1000 * G; // N
const STROKE = 10; // cm of pump stroke
const AIR = 25; // cm³ bubble (at air pressure)
const P0 = 10.13; // N/cm², air pressure
const LIFT_MAX = 15; // cm
const LIFT_VIS = 0.025; // scene units per cm of lift
const STROKE_VIS = 0.3; // scene units for a full pump stroke
const Y0 = 0.06; // top of the base plate
const XP = -0.55; // pump
const XR = 0.5; // ram
const XRES = -0.95; // reservoir
const H_CYL = 0.62;
const YPIPE = Y0 + 0.035;
const P_TOP = Y0 + 0.5; // pump piston face at the top of its stroke
const R_ZERO = Y0 + 0.13; // ram face resting on its stop
const rOf = (a: number) => 0.03 * Math.sqrt(a); // drawn radius for an area in cm²

const mod: PlayModule = {
  intro: l(
    'A 1,000 kg car sits on the big piston. Pump the small one: drag the yellow handle down, or press Pump. Change the piston sizes and watch the pressure, your push and how far everything moves.',
    'Un auto de 1000 kg está sobre el pistón grande. Bombea con el chico: arrastra hacia abajo el mango amarillo o toca Bombear. Cambia el tamaño de los pistones y mira la presión, tu empuje y cuánto se mueve cada cosa.',
  ),
  challenges: [
    {
      id: 'light',
      text: l('Lift the 1,000 kg car pushing with less than 200 N.', 'Levanta el auto de 1000 kg empujando con menos de 200 N.'),
      win: l(
        'Pressure = force ÷ area. A tiny piston turns a small push into a big pressure, and the big piston turns that pressure back into a big force.',
        'Presión = fuerza ÷ área. Un pistón chico convierte un empuje pequeño en mucha presión, y el pistón grande vuelve a convertir esa presión en mucha fuerza.',
      ),
    },
    {
      id: 'lift',
      text: l('Raise the car 10 cm. Then look at how far your piston travelled in total.', 'Sube el auto 10 cm. Luego mira cuánto recorrió tu pistón en total.'),
      win: l(
        'Your piston travelled far more than the car rose: exactly the area ratio. Force was traded for distance, just like a lever (Law 1).',
        'Tu pistón recorrió mucho más de lo que subió el auto: justo la relación de áreas. Se cambió fuerza por distancia, como con una palanca (Ley 1).',
      ),
    },
    {
      id: 'air',
      text: l('Turn on the air bubble and pump three times. What happens to each stroke?', 'Activa la burbuja de aire y bombea tres veces. ¿Qué pasa con cada bombeo?'),
      win: l(
        'Most of each stroke just squashes the bubble before any oil moves. Liquid barely compresses; air does. That is a spongy brake pedal.',
        'Casi todo cada bombeo solo aplasta la burbuja antes de que se mueva el aceite. El líquido casi no se comprime; el aire sí. Eso es un pedal de freno esponjoso.',
      ),
    },
  ],
  stageOpts: {
    camPos: [0.15, 1.05, 3.7],
    target: [-0.03, 0.66, 0],
    fov: 38,
    fit: [2.15, 1.5],
    orbit: { minPolar: 0.8, maxPolar: 1.62, minAzimuth: -0.9, maxAzimuth: 0.9, minDist: 1.2, maxDist: 7 },
  },

  mount(ctx) {
    const { stage, hud, controls, challenges } = ctx;
    const scene = stage.scene;
    let A1 = 4; // cm²
    let A2 = 80; // cm²
    let air = false;
    let s = 0; // handle stroke, 0 top … 1 bottom
    let lift = 0; // cm
    let airComp = 0; // cm³ squeezed into the bubble
    let pumpP = 0; // N/cm² under the small piston
    let travel = 0; // cm of piston travel, total
    let strokes = 0;
    let airStrokes = 0;
    let deepest = 0;
    let busy = false;
    let touched = false;
    let flowing = false; // oil passing the outlet valve right now
    let oilThisStroke = 0;
    let warnedAir = false;

    hud
      .add('push', l('Your push', 'Tu empuje'), { color: 'var(--red)' })
      .add('p', l('Pressure', 'Presión'), { color: 'var(--accent2)' })
      .add('lift', l('Car lift', 'Elevación'), { color: 'var(--blue)' });

    const need = () => W_CAR / A2;
    const airBudget = () => AIR - (AIR * P0) / (P0 + need());
    const ramP = () => (lift > 1e-4 ? need() : 0);
    const airP = () => (P0 * AIR) / (AIR - airComp) - P0;

    // ---------------- base, reservoir and pipe ----------------
    const base = box(2.2, Y0, 0.6, MAT.iron(), 0.01);
    base.position.set(-0.1, Y0 / 2, 0);
    scene.add(base);
    const oilMat = std(0xd9822b, { metal: 0.1, rough: 0.3, opacity: 0.82 });
    const glassMat = std(COL.glass, { metal: 0, rough: 0.05, opacity: 0.16, side: THREE.DoubleSide });
    const res = box(0.24, 0.34, 0.26, glassMat, 0.02);
    res.position.set(XRES, Y0 + 0.17, 0);
    const resOil = box(0.21, 0.24, 0.23, oilMat);
    resOil.position.set(XRES, Y0 + 0.125, 0);
    resOil.geometry.translate(0, 0.12, 0); // scale the level from the bottom
    resOil.position.y = Y0 + 0.005;
    const resCap = cyl(0.05, 0.05, 0.03, MAT.steelDark(), 16);
    resCap.position.set(XRES, Y0 + 0.355, 0);
    scene.add(res, resOil, resCap);
    const tubeAlong = (x0: number, x1: number, r: number, mat: THREE.Material) => {
      const t = cyl(r, r, x1 - x0, mat, 14);
      t.rotation.z = Math.PI / 2;
      t.position.set((x0 + x1) / 2, YPIPE, 0);
      scene.add(t);
      return t;
    };
    tubeAlong(XRES, XR, 0.03, glassMat);
    tubeAlong(XRES, XR, 0.022, oilMat);
    // check valves: inlet (from the reservoir) and outlet (to the ram)
    const valveMat = std(0x7a8591, { metal: 0.7, rough: 0.35 });
    for (const x of [-0.76, -0.36]) {
      const vb = box(0.07, 0.07, 0.07, valveMat, 0.012);
      vb.position.set(x, YPIPE, 0);
      scene.add(vb);
    }
    const ballMat = std(0xe3e8ee, { metal: 0.9, rough: 0.1 });
    const ballOut = new THREE.Mesh(new THREE.SphereGeometry(0.018, 12, 8), ballMat);
    ballOut.position.set(-0.36, YPIPE, 0.036);
    scene.add(ballOut);
    // release valve knob
    const rel = cyl(0.025, 0.025, 0.05, std(0xc8352e, { metal: 0.3, rough: 0.5 }), 14);
    rel.position.set(-0.19, YPIPE + 0.05, 0);
    scene.add(rel);

    // ---------------- pressure gauge ----------------
    const gauge = new THREE.Group();
    gauge.position.set(-0.05, YPIPE + 0.2, 0);
    scene.add(gauge);
    const stem = cyl(0.008, 0.008, 0.18, MAT.steel(), 8);
    stem.position.y = -0.1;
    const dial = cyl(0.085, 0.085, 0.025, MAT.steelDark(), 28);
    dial.rotation.x = Math.PI / 2;
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.074, 28), std(0xf1f3f5, { rough: 0.6 }));
    face.position.z = 0.014;
    const needle = box(0.006, 0.062, 0.003, basic(0xd63a2f));
    needle.geometry.translate(0, 0.026, 0);
    needle.position.z = 0.017;
    gauge.add(stem, dial, face, needle);
    for (let i = 0; i <= 10; i++) {
      const a = (120 - i * 24) * (Math.PI / 180); // clockwise from bottom-left
      const tick = box(0.004, i % 5 === 0 ? 0.016 : 0.009, 0.002, basic(0x2a2f36));
      tick.position.set(-Math.sin(a) * 0.062, Math.cos(a) * 0.062, 0.015);
      tick.rotation.z = a;
      gauge.add(tick);
    }

    // ---------------- cylinders ----------------
    const makeCyl = (x: number) => {
      const g = new THREE.Group();
      g.position.x = x;
      scene.add(g);
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, H_CYL, 32, 1, true), glassMat);
      glass.position.y = Y0 + H_CYL / 2;
      const oil = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 28), oilMat);
      const capTop = new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 6, 32), MAT.steelDark());
      capTop.rotation.x = Math.PI / 2;
      capTop.position.y = Y0 + H_CYL;
      g.add(glass, oil, capTop);
      return { g, glass, oil, capTop };
    };
    const pump = makeCyl(XP);
    const ram = makeCyl(XR);

    // pump piston, rod and handle
    const pPiston = cyl(1, 1, 0.03, MAT.steel(), 24);
    const pRod = cyl(0.012, 0.012, 0.42, MAT.steel(), 10);
    const handle = new THREE.Group();
    const grip = cyl(0.028, 0.028, 0.24, MAT.handle(), 16);
    grip.rotation.z = Math.PI / 2;
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    handle.add(grip, new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.2, 0.25), hitMat));
    pump.g.add(pPiston, pRod, handle);

    // the ram and its platform carry the car
    const ramBody = cyl(1, 1, H_CYL, std(0xc7cfd8, { metal: 0.85, rough: 0.25 }), 28);
    ram.g.add(ramBody);
    const top = new THREE.Group();
    scene.add(top);
    const platform = box(0.94, 0.03, 0.46, MAT.iron(), 0.008);
    platform.position.y = 0.015;
    top.add(platform);
    const car = buildCar(0x2f6fb3);
    car.group.scale.setScalar(0.2);
    car.group.position.y = 0.03;
    top.add(car.group);

    // air bubble
    const bubbleMat = own(std(0xffffff, { metal: 0, rough: 0.15, emissive: 0x9fd2ff, emissiveI: 0.35 }));
    bubbleMat.depthTest = false; // seen through the oil around it
    bubbleMat.transparent = true;
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), bubbleMat);
    bubble.renderOrder = 12;
    bubble.visible = false;
    pump.g.add(bubble);

    // pressure arrows: on the walls and faces, all the same length when the pressure is the same
    const mkA = () => {
      const a = new Arrow(COL.yellow, 0.009, 0.04, 0.024);
      a.mat.depthTest = false; // drawn over the oil and glass, like an overlay
      a.mat.transparent = true;
      a.renderOrder = 14;
      scene.add(a);
      return a;
    };
    const pumpArrows = [mkA(), mkA(), mkA()];
    const ramArrows = [mkA(), mkA(), mkA()];
    const pipeArrow = mkA();
    // the same pressure draws the same arrow, whichever surface it pushes on
    const aLen = (p: number) => (p > 0.5 ? 0.03 + 0.16 * Math.sqrt(Math.min(1, p / 500)) : 0);

    // labels
    const pushTag = tag('', 'red');
    const ramTag = tag('', 'blue');
    const gaugeTag = tag('', 'yellow');
    const hint = tag('↕ ' + tr(l('PUMP ME', 'BOMBÉAME')), 'hint');
    const v = new THREE.Vector3();
    stage.addLabel(pushTag, () => handle.getWorldPosition(v.set(0, 0, 0)).clone().add(new THREE.Vector3(0.0, 0.1, 0)), { visible: () => pumpP > 0.5 });
    stage.addLabel(ramTag, () => new THREE.Vector3(XR, R_ZERO + lift * LIFT_VIS + H_CYL + 0.42, 0), { visible: () => ramP() > 0 });
    stage.addLabel(gaugeTag, () => new THREE.Vector3(-0.05, YPIPE + 0.29, 0), { dy: -16 });
    stage.addLabel(hint, () => handle.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.24, 0.02, 0)), { visible: () => !touched });

    function layout() {
      const r1 = rOf(A1);
      const r2 = rOf(A2);
      for (const c of [pump, ram]) {
        const r = c === pump ? r1 : r2;
        c.glass.scale.set(r, 1, r);
        c.capTop.scale.set(r, r, 1);
      }
      // pump
      const face = P_TOP - s * STROKE_VIS;
      pump.oil.scale.set(r1 * 0.97, face - Y0, r1 * 0.97);
      pump.oil.position.y = (face + Y0) / 2;
      pPiston.scale.set(r1 * 0.97, 1, r1 * 0.97);
      pPiston.position.y = face + 0.015;
      pRod.position.y = face + 0.03 + 0.21;
      handle.position.y = face + 0.03 + 0.42;
      if (air) {
        const vol = AIR - airComp;
        const br = Math.min(0.8 * r1, 0.05) * Math.cbrt(vol / AIR);
        bubble.scale.setScalar(br);
        bubble.position.set(0, face - br - 0.004, 0.0);
      }
      bubble.visible = air;
      // ram
      const rface = R_ZERO + lift * LIFT_VIS;
      ram.oil.scale.set(r2 * 0.97, rface - Y0, r2 * 0.97);
      ram.oil.position.y = (rface + Y0) / 2;
      ramBody.scale.set(r2 * 0.93, 1, r2 * 0.93);
      ramBody.position.y = rface + H_CYL / 2;
      top.position.set(XR, rface + H_CYL, 0);
      // arrows
      const lp = aLen(pumpP);
      const lr = aLen(ramP());
      const midP = (face + Y0) / 2;
      const midR = (rface + Y0) / 2 + 0.01;
      const out = (a: Arrow, x: number, y: number, dx: number, dy: number, len: number) => {
        a.fromTo(new THREE.Vector3(x, y, 0.02), new THREE.Vector3(x + dx * len, y + dy * len, 0.02));
        if (len <= 0) a.visible = false;
      };
      // outward on both walls and up against each piston face
      const upP = Math.min(lp, face - Y0 - 0.03);
      out(pumpArrows[0], XP - r1 * 0.9, midP, -1, 0, lp);
      out(pumpArrows[1], XP + r1 * 0.9, midP, 1, 0, lp);
      out(pumpArrows[2], XP, face - upP - 0.008, 0, 1, upP);
      const upR = Math.min(lr, rface - Y0 - 0.02);
      out(ramArrows[0], XR - r2 * 0.9, midR, -1, 0, lr);
      out(ramArrows[1], XR + r2 * 0.9, midR, 1, 0, lr);
      out(ramArrows[2], XR, rface - upR - 0.006, 0, 1, upR);
      const pp = Math.max(pumpP, ramP());
      const lpipe = Math.min(aLen(pp), 0.12);
      out(pipeArrow, -0.27, YPIPE + 0.024, 0, 1, lpipe);
      // gauge reads the ram side of the outlet valve
      const P = ramP();
      needle.rotation.z = (120 - Math.min(1, P / 500) * 240) * (Math.PI / 180);
      ballOut.position.x = -0.36 + (flowing ? 0.012 : 0);
      resOil.scale.y = 1 - 0.6 * Math.min(1, (lift * A2) / 3000);
      readout();
      stage.invalidate(40);
    }

    function readout() {
      const push = pumpP * A1;
      hud.set('push', `${num(push)} N`, `${tr(l('on', 'en'))} ${num(A1)} cm²`);
      const P = Math.max(pumpP, ramP());
      hud.set('p', `${num(P)} N/cm²`, `${num(P / 10, 1)} bar`);
      hud.set('lift', `${num(lift, 1)} cm`, `${tr(l('piston travel', 'recorrido del pistón'))} ${num(travel)} cm`, lift >= 10 ? 'ok' : '');
      pushTag.textContent = `${tr(l('you push', 'empujas'))} ${num(push)} N`;
      ramTag.textContent = `${num(ramP(), 0)} N/cm² × ${num(A2)} cm² = ${num(ramP() * A2)} N`;
      gaugeTag.textContent = `${num(ramP())} N/cm²`;
    }

    function moveHandle(sNew: number) {
      sNew = clamp(sNew, 0, 1);
      const ds = sNew - s;
      if (Math.abs(ds) < 1e-6) return;
      if (ds > 0) {
        travel += ds * STROKE;
        let vol = ds * A1 * STROKE;
        if (air) {
          const into = Math.min(Math.max(0, airBudget() - airComp), vol);
          airComp += into;
          vol -= into;
        }
        flowing = vol > 1e-9;
        oilThisStroke += vol;
        if (vol > 0) {
          const before = lift;
          lift = Math.min(LIFT_MAX, lift + vol / A2);
          if (lift > before && need() * A1 < 200) challenges.complete('light');
          if (lift >= 10) challenges.complete('lift');
        }
        pumpP = air && airComp < airBudget() - 1e-6 ? airP() : need();
        deepest = Math.max(deepest, sNew);
      } else {
        flowing = false;
        if (air) {
          airComp = Math.max(0, airComp + ds * A1 * STROKE);
          pumpP = airComp > 0 ? airP() : 0;
        } else pumpP = 0;
      }
      s = sNew;
      if (s <= 1e-3) {
        pumpP = 0;
        if (air && deepest > 0.95 && oilThisStroke < 1e-6 && !warnedAir) {
          warnedAir = true;
          toast(tr(l('That whole stroke only squashed the bubble. Not a drop reached the ram.', 'Todo ese bombeo solo aplastó la burbuja. Ni una gota llegó al pistón grande.')), 'info');
        }
        oilThisStroke = 0;
        if (deepest > 0.5) {
          strokes++;
          if (air) {
            airStrokes++;
            if (airStrokes >= 3) challenges.complete('air');
          }
        }
        deepest = 0;
      }
      layout();
    }

    let grabDy = 0;
    stage.addHandle(handle, {
      plane: () => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      onStart: (p) => {
        touched = true;
        grabDy = p.y - handle.getWorldPosition(new THREE.Vector3()).y;
      },
      onDrag: (p) => {
        const y = p.y - grabDy;
        const topY = P_TOP + 0.03 + 0.42;
        moveHandle((topY - y) / STROKE_VIS);
      },
      onEnd: () => void springBack(),
      enabled: () => !busy,
    });

    async function springBack() {
      const s0 = s;
      if (s0 <= 0 || busy) return;
      busy = true;
      await anim(stage, 0.25 * s0 + 0.05, (k) => moveHandle(s0 * (1 - k)), 'spring');
      moveHandle(0);
      busy = false;
    }

    async function pumpN(n: number) {
      if (busy) return;
      busy = true;
      touched = true;
      for (let i = 0; i < n; i++) {
        await anim(stage, 0.22, (k) => moveHandle(k), 'pump');
        await anim(stage, 0.16, (k) => moveHandle(1 - k), 'pump');
        moveHandle(0);
        if (lift >= LIFT_MAX) break;
      }
      busy = false;
      if (lift >= LIFT_MAX) toast(tr(l('The ram is at the top of its travel.', 'El pistón grande llegó al tope.')), 'info');
    }

    async function lower() {
      if (busy) return;
      busy = true;
      const l0 = lift;
      await anim(stage, 0.4 + l0 * 0.06, (k) => {
        lift = l0 * (1 - k);
        layout();
      }, 'pump');
      lift = 0;
      busy = false;
      layout();
    }

    function resetAll() {
      s = 0;
      lift = 0;
      airComp = 0;
      pumpP = 0;
      travel = 0;
      strokes = 0;
      airStrokes = 0;
      deepest = 0;
      layout();
    }

    // ---------------- controls ----------------
    const pumpBtn = button(l('Pump ×5', 'Bombear ×5'), () => void pumpN(5), 'btn btn-primary');
    const lowerBtn = button(l('Lower it', 'Bajarlo'), () => void lower());
    pumpBtn.style.flex = '1';
    const row = h('div', { class: 'btn-row' }, pumpBtn, lowerBtn);
    const a1Sl = slider({
      label: l('Small piston area', 'Área del pistón chico'),
      min: 2,
      max: 10,
      step: 1,
      value: A1,
      fmt: (x) => `${num(x)} cm²`,
      onInput: (x) => {
        if (busy) return a1Sl.set(A1);
        A1 = x;
        resetAll();
      },
    });
    const a2Sl = slider({
      label: l('Big piston area', 'Área del pistón grande'),
      min: 20,
      max: 200,
      step: 10,
      value: A2,
      fmt: (x) => `${num(x)} cm²`,
      onInput: (x) => {
        if (busy) return a2Sl.set(A2);
        A2 = x;
        resetAll();
      },
    });
    const airTg = toggle({
      label: l('Air bubble in the pump', 'Burbuja de aire en la bomba'),
      value: air,
      onChange: (on) => {
        air = on;
        airComp = 0;
        airStrokes = 0;
        warnedAir = false;
        layout();
      },
    });
    controls.append(row, a1Sl.el, a2Sl.el, airTg.el);

    layout();
    return () => {};
  },
};

export default mod;
