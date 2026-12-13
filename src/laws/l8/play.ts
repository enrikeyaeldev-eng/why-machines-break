import * as THREE from 'three';
import { h } from '../../core/dom';
import { l, num, tr } from '../../core/i18n';
import { COL, MAT, TorqueArrow, box, cyl, own, springGeo, std, tag } from '../../three/kit';
import { button, slider, toggle } from '../../ui/widgets';
import { clamp } from '../common';
import type { PlayModule } from '../types';

const RPM_MAX = 1200;
const F_N = 10; // Hz: the stand bounces on its springs ten times a second
const W_N = 2 * Math.PI * F_N; // rad/s (600 rpm)
const ZETA = 0.04; // light damping
const M_STAND = 20; // kg
const E = 0.2; // m, radius of the heavy spot and the counterweight
const M_SPOT = 0.05; // kg
const U_SPOT = M_SPOT * E; // kg·m
const I_DISC = 0.04; // kg·m²
const M_SLIDE = 2; // kg each
const T_MOTOR = 4; // N·m
const T_FRIC = 0.5; // N·m
const T_BRAKE = 6; // N·m
const SLOW = 8; // the spin is drawn 8× slower
const SH = 0.6; // shaft height
const ZR = 0.05; // rotor plane
const PLAT = 0.24; // platform centre at rest
const rpm = (w: number) => (w * 60) / (2 * Math.PI);
const rad = (r: number) => (r * 2 * Math.PI) / 60;

/** Steady shaking amplitude (m) of the stand for an out-of-balance U spinning at w. */
function amp(U: number, w: number) {
  const r = w / W_N;
  return ((U / M_STAND) * r * r) / Math.sqrt((1 - r * r) ** 2 + (2 * ZETA * r) ** 2);
}
const PEAK_MM = (U_SPOT / (M_STAND * 2 * ZETA)) * 1000;

const mod: PlayModule = {
  intro: l(
    'A rotor spins on a stand that sits on springs. A 50 g heavy spot on the rim tugs the stand once per turn. Speed it up and down, add a counterweight, slide the blue masses in and out. The spin is drawn 8× slower so you can follow it.',
    'Un rotor gira sobre un soporte apoyado en resortes. Un punto pesado de 50 g en el borde tira del soporte una vez por vuelta. Acelera y frena, agrega un contrapeso, desliza las masas azules hacia adentro y afuera. El giro se dibuja 8 veces más lento para que puedas seguirlo.',
  ),
  challenges: [
    {
      id: 'res',
      text: l('Find the speed where the stand shakes the most.', 'Encuentra la velocidad a la que el soporte tiembla más.'),
      win: l(
        'Resonance: around 600 rpm the heavy spot tugs exactly in time with the stand’s own bounce, so each tug adds to the last. Faster or slower, the tugs fall out of step.',
        'Resonancia: cerca de 600 rpm el punto pesado tira justo al ritmo del rebote propio del soporte, así que cada tirón se suma al anterior. Más rápido o más lento, los tirones se desacompasan.',
      ),
    },
    {
      id: 'bal',
      text: l('Balance it: place the counterweight so that even at 600 rpm the stand stays calm.', 'Equilíbralo: coloca el contrapeso para que incluso a 600 rpm el soporte quede tranquilo.'),
      win: l(
        'Opposite the heavy spot, the counterweight pulls the other way with the same force: nothing is left to shake the stand. That’s what the little weights clipped to car wheels do.',
        'Opuesto al punto pesado, el contrapeso tira hacia el otro lado con la misma fuerza: ya no queda nada que sacuda el soporte. Eso hacen los pesitos que se ponen en las ruedas de los autos.',
      ),
    },
    {
      id: 'inertia',
      text: l('Time a spin-up to 600 rpm with the blue masses near the axle, then near the rim.', 'Mide cuánto tarda en llegar a 600 rpm con las masas azules cerca del eje y luego cerca del borde.'),
      win: l(
        'Same masses, same motor, but far from the axle they take several times longer to spin up, and they coast for longer too. Where the mass sits matters: I = m × r².',
        'Mismas masas, mismo motor, pero lejos del eje tardan varias veces más en acelerar, y también siguen girando más tiempo. Dónde está la masa importa: I = m × r².',
      ),
    },
  ],
  stageOpts: {
    camPos: [0.5, 0.82, 1.6],
    target: [0, 0.46, 0],
    fov: 38,
    fit: [1.0, 0.86],
    orbit: { minPolar: 0.6, maxPolar: 1.62, minAzimuth: -1.2, maxAzimuth: 1.2, minDist: 0.6, maxDist: 4 },
  },

  mount(ctx) {
    const { stage, hud, controls, challenges } = ctx;
    const scene = stage.scene;
    let target = 0; // rpm the motor aims for
    let w = 0; // rad/s
    let braking = false;
    let spot = true;
    let cw = false;
    let cwAng = 90; // degrees from the heavy spot
    let rS = 0.06; // m, sliding masses
    let ang = 0; // drawn rotor angle
    let resHold = 0;
    let spinT = -1; // timing a spin-up 0 → 600 rpm
    let lastSpin: { t: number; r: number } | null = null;
    const spinRuns: { t: number; r: number }[] = [];

    hud
      .add('rpm', l('Speed', 'Velocidad'), { color: 'var(--blue)' })
      .add('shake', l('Shaking', 'Temblor'), { color: 'var(--red)' })
      .add('I', l('Inertia', 'Inercia'), { color: 'var(--violet)' });

    const inertia = () => I_DISC + 2 * M_SLIDE * rS * rS;
    /** Out-of-balance vector in the rotor's own frame (heavy spot at 90°, i.e. at the top when ang = 0). */
    const unb = () => {
      let x = 0;
      let y = 0;
      if (spot) y += U_SPOT;
      if (cw) {
        const a = ((90 + cwAng) * Math.PI) / 180;
        x += U_SPOT * Math.cos(a);
        y += U_SPOT * Math.sin(a);
      }
      return { U: Math.hypot(x, y), psi: Math.atan2(y, x) };
    };

    // ---------------- base, springs, stand ----------------
    const base = box(0.9, 0.05, 0.6, MAT.iron(), 0.01);
    base.position.y = 0.025;
    scene.add(base);
    const springMat = std(COL.yellow, { metal: 0.5, rough: 0.35 });
    const springs: THREE.Mesh[] = [];
    for (const [x, z] of [
      [-0.32, -0.19],
      [0.32, -0.19],
      [-0.32, 0.19],
      [0.32, 0.19],
    ]) {
      const s = new THREE.Mesh(springGeo(0.035, 0.006, 6, 0.17, 12), springMat);
      s.position.set(x, 0.05, z);
      scene.add(s);
      springs.push(s);
    }
    const stand = new THREE.Group();
    stand.position.y = PLAT;
    scene.add(stand);
    const plat = box(0.8, 0.04, 0.5, std(0x3d4652, { metal: 0.5, rough: 0.5 }), 0.008);
    const ped = box(0.12, SH - PLAT - 0.02, 0.16, std(0x2f6fb3, { metal: 0.3, rough: 0.45 }), 0.01);
    ped.position.set(0, (SH - PLAT) / 2, -0.1);
    const housing = cyl(0.045, 0.045, 0.18, MAT.steelDark(), 20);
    housing.rotation.x = Math.PI / 2;
    housing.position.set(0, SH - PLAT, -0.1);
    const motor = cyl(0.07, 0.07, 0.15, std(0x2a2e34, { metal: 0.5, rough: 0.4 }), 24);
    motor.rotation.x = Math.PI / 2;
    motor.position.set(0, SH - PLAT, -0.27);
    const motorFins = cyl(0.074, 0.074, 0.02, MAT.steelDark(), 24);
    motorFins.rotation.x = Math.PI / 2;
    motorFins.position.set(0, SH - PLAT, -0.34);
    stand.add(plat, ped, housing, motor, motorFins);

    // ---------------- rotor ----------------
    const rotor = new THREE.Group();
    rotor.position.set(0, SH - PLAT, ZR);
    stand.add(rotor);
    const disc = cyl(0.22, 0.22, 0.03, std(0xb9c2cc, { metal: 0.8, rough: 0.3 }), 48);
    disc.rotation.x = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.012, 8, 48), MAT.steelDark());
    rim.position.z = 0.012;
    const hub = cyl(0.035, 0.035, 0.07, MAT.steelDark(), 16);
    hub.rotation.x = Math.PI / 2;
    const slot = box(0.42, 0.028, 0.01, std(0x1d2127, { rough: 0.7 }));
    slot.position.z = 0.02;
    rotor.add(disc, rim, hub, slot);
    for (let i = 0; i < 4; i++) {
      const stripe = box(0.006, 0.15, 0.004, std(0x5e6772, { rough: 0.6 }));
      const a = Math.PI / 4 + (i * Math.PI) / 2;
      stripe.position.set(Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.017);
      stripe.rotation.z = a - Math.PI / 2;
      rotor.add(stripe);
    }
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    const massMat = std(COL.blue, { metal: 0.4, rough: 0.4, emissive: 0x1d5f99, emissiveI: 0.35 });
    const masses = [-1, 1].map(() => {
      const g = new THREE.Group();
      g.add(box(0.05, 0.045, 0.035, massMat, 0.008), new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.08), hitMat));
      g.position.z = 0.035;
      rotor.add(g);
      return g;
    });
    const spotMesh = box(0.04, 0.026, 0.03, std(COL.red, { metal: 0.3, rough: 0.45, emissive: 0x801010, emissiveI: 0.4 }), 0.006);
    spotMesh.position.set(0, E, 0.03);
    rotor.add(spotMesh);
    const cwG = new THREE.Group();
    const cwMesh = box(0.04, 0.026, 0.03, MAT.handle(), 0.006);
    cwG.add(cwMesh, new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.08), hitMat));
    rotor.add(cwG);
    const spinArrow = new TorqueArrow(COL.violet, 0.29, 0.012);
    spinArrow.position.set(0, SH - PLAT, ZR + 0.03);
    stand.add(spinArrow);

    // labels
    const slowTag = tag(tr(l('drawn 8× slower', 'dibujado 8× más lento')), 'hint');
    stage.addLabel(slowTag, () => new THREE.Vector3(0, SH + 0.3, ZR), { visible: () => w > 0.5 });
    const spotTag = tag(tr(l('heavy spot 50 g', 'punto pesado 50 g')), 'red');
    stage.addLabel(spotTag, () => spotMesh.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.06, 0)), { visible: () => spot && w < 1 });
    const cwTag = tag(tr(l('counterweight: drag me', 'contrapeso: arrástrame')), 'yellow');
    stage.addLabel(cwTag, () => cwMesh.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.06, 0)), { visible: () => cw && w < 1 });
    const shakeTag = tag('', 'red');
    stage.addLabel(shakeTag, () => new THREE.Vector3(0.36, PLAT + 0.08, 0.26), { visible: () => w > 1 && amp(unb().U, w) * 1000 > 0.3 });

    // ---------------- resonance chart in the sheet ----------------
    const CW = 300;
    const CH = 92;
    const chart = h('div', { class: 'res-chart' });
    chart.innerHTML = `<div class="sl-top"><span class="sl-label">${tr(l('Shaking vs speed', 'Temblor según la velocidad'))}</span><span class="sl-val"></span></div>
      <svg viewBox="0 0 ${CW} ${CH}" width="100%" style="display:block">
        <line x1="10" y1="${CH - 14}" x2="${CW - 6}" y2="${CH - 14}" stroke="#2a3038" stroke-width="1.5"/>
        <line x1="${10 + (600 / RPM_MAX) * (CW - 20)}" y1="6" x2="${10 + (600 / RPM_MAX) * (CW - 20)}" y2="${CH - 14}" stroke="#2a3038" stroke-dasharray="3 4"/>
        <text x="10" y="${CH - 2}" fill="#6f7b8a" font-size="10">0</text>
        <text x="${10 + (600 / RPM_MAX) * (CW - 20)}" y="${CH - 2}" fill="#6f7b8a" font-size="10" text-anchor="middle">600</text>
        <text x="${CW - 6}" y="${CH - 2}" fill="#6f7b8a" font-size="10" text-anchor="end">1200 rpm</text>
        <path class="curve" fill="none" stroke="#ff4d4d" stroke-width="2.2"/>
        <line class="mark" y1="6" y2="${CH - 14}" stroke="#3fa7ff" stroke-width="1.5"/>
        <circle class="dot" r="4.5" fill="#3fa7ff" stroke="#0d1116" stroke-width="1.5"/>
      </svg>`;
    const curve = chart.querySelector('.curve') as SVGPathElement;
    const mark = chart.querySelector('.mark') as SVGLineElement;
    const dot = chart.querySelector('.dot') as SVGCircleElement;
    const chartVal = chart.querySelector('.sl-val') as HTMLElement;
    const cx = (r: number) => 10 + (r / RPM_MAX) * (CW - 20);
    const cy = (mm: number) => CH - 14 - Math.min(1.08, mm / PEAK_MM) * (CH - 24);
    let curveU = -1;
    function drawCurve() {
      const U = unb().U;
      if (Math.abs(U - curveU) < 1e-9) return;
      curveU = U;
      let d = '';
      for (let i = 0; i <= 120; i++) {
        const r = (i / 120) * RPM_MAX;
        d += `${i ? 'L' : 'M'}${cx(r).toFixed(1)} ${cy(amp(U, rad(r)) * 1000).toFixed(1)}`;
      }
      curve.setAttribute('d', d);
    }

    // ---------------- layout ----------------
    let shakeY = 0;
    let arrowAmt = -1;
    function layout() {
      const { U, psi } = unb();
      const X = amp(U, w);
      const r = w / W_N;
      const lag = Math.atan2(2 * ZETA * r, 1 - r * r);
      // the stand rides up and down with the vertical pull of the out-of-balance, a little behind it
      shakeY = Math.min(0.08, X * 12) * Math.sin(ang + psi - lag);
      stand.position.y = PLAT + shakeY;
      const len = PLAT + shakeY - 0.02 - 0.05;
      springs.forEach((s) => (s.scale.y = len / 0.17));
      rotor.rotation.z = ang;
      masses[0].position.x = -rS;
      masses[1].position.x = rS;
      spotMesh.visible = spot;
      cwG.visible = cw;
      const a = ((90 + cwAng) * Math.PI) / 180;
      cwG.position.set(Math.cos(a) * E, Math.sin(a) * E, 0.03);
      cwG.rotation.z = a - Math.PI / 2;
      const amt = Math.round(Math.min(1, rpm(w) / RPM_MAX) * 25) / 25;
      if (amt !== arrowAmt) {
        arrowAmt = amt;
        spinArrow.set(1, amt); // rebuilds its arc, so only when it changes
      }
      spinArrow.visible = w > 0.5;
      // readouts
      const mm = X * 1000;
      hud.set('rpm', `${num(rpm(w))} rpm`, `${tr(l('motor set to', 'motor a'))} ${num(target)} rpm`);
      hud.set('shake', `${num(mm, mm < 10 ? 1 : 0)} mm`, U < U_SPOT * 0.15 ? tr(l('balanced', 'equilibrado')) : r > 0.9 && r < 1.1 ? tr(l('resonance!', '¡resonancia!')) : '', mm > 3 ? 'bad' : mm > 1 ? 'warn' : '');
      hud.set('I', `${num(inertia(), 3)} kg·m²`, lastSpin ? `0→600 rpm: ${num(lastSpin.t, 1)} s` : tr(l('time a spin-up', 'mide un arranque')));
      shakeTag.textContent = `${tr(l('shaking', 'tiembla'))} ${num(mm, 1)} mm`;
      drawCurve();
      const rr = rpm(w);
      mark.setAttribute('x1', String(cx(rr)));
      mark.setAttribute('x2', String(cx(rr)));
      dot.setAttribute('cx', String(cx(rr)));
      dot.setAttribute('cy', String(cy(mm)));
      chartVal.textContent = `${num(rr)} rpm · ${num(mm, 1)} mm`;
    }

    // ---------------- motion ----------------
    const off = stage.frame((dt) => {
      const I = inertia();
      const wt = rad(target);
      const before = w;
      if (braking) {
        w = Math.max(0, w - ((T_BRAKE + T_FRIC) / I) * dt);
        if (w === 0) braking = false;
      } else if (w < wt) w = Math.min(wt, w + ((T_MOTOR - T_FRIC) / I) * dt);
      else if (w > wt) w = Math.max(wt, w - (T_FRIC / I) * dt);
      ang += (w / SLOW) * dt;
      // time 0 → 600 rpm
      if (rpm(before) < 20 && rpm(w) >= 20 && target >= 600 && !braking) spinT = 0;
      if (spinT >= 0) {
        spinT += dt;
        if (rpm(w) >= 595) {
          lastSpin = { t: spinT, r: rS };
          spinRuns.push(lastSpin);
          spinT = -1;
          if (spinRuns.some((s) => s.r <= 0.065) && spinRuns.some((s) => s.r >= 0.15)) challenges.complete('inertia');
        } else if (target < 600 || braking) spinT = -1;
      }
      // challenges
      const { U } = unb();
      const rr = rpm(w);
      if (spot && U >= U_SPOT * 0.5 && rr > 560 && rr < 640 && Math.abs(w - wt) < 0.5) {
        resHold += dt;
        if (resHold > 0.8) challenges.complete('res');
      } else resHold = 0;
      if (spot && cw && U <= U_SPOT * 0.15 && rr > 520) challenges.complete('bal');
      layout();
      stage.setContinuous('rotor', w > 0 || w !== wt);
    });

    // ---------------- dragging (only when the rotor is still) ----------------
    const still = () => w < 0.3;
    const rotorPlane = () => new THREE.Plane(new THREE.Vector3(0, 0, 1), -(ZR + 0.03));
    const toLocal = (p: THREE.Vector3) => rotor.worldToLocal(p.clone());
    stage.addHandle(cwG, {
      plane: rotorPlane,
      enabled: () => cw && still(),
      onDrag: (p) => {
        const q = toLocal(p);
        const a = (Math.atan2(q.y, q.x) * 180) / Math.PI - 90;
        cwAng = ((Math.round(a / 5) * 5) % 360 + 360) % 360;
        cwSl.set(cwAng);
        layout();
        stage.invalidate(30);
      },
    });
    masses.forEach((m) =>
      stage.addHandle(m, {
        plane: rotorPlane,
        enabled: still,
        onDrag: (p) => {
          const q = toLocal(p);
          rS = clamp(Math.round(Math.abs(q.x) * 100) / 100, 0.03, 0.18);
          rSl.set(Math.round(rS * 100));
          layout();
          stage.invalidate(30);
        },
      }),
    );

    // ---------------- controls ----------------
    const speedSl = slider({
      label: l('Motor speed', 'Velocidad del motor'),
      min: 0,
      max: RPM_MAX,
      step: 10,
      value: 0,
      fmt: (x) => `${num(x)} rpm`,
      onInput: (x) => {
        target = x;
        braking = false;
        stage.setContinuous('rotor', true);
      },
    });
    const brakeBtn = button(l('Brake to a stop', 'Frenar hasta parar'), () => {
      target = 0;
      speedSl.set(0);
      braking = true;
      stage.setContinuous('rotor', true);
    });
    const res600 = button(l('600 rpm', '600 rpm'), () => {
      target = 600;
      speedSl.set(600);
      braking = false;
      stage.setContinuous('rotor', true);
    });
    const spotTg = toggle({
      label: l('Heavy spot (50 g on the rim)', 'Punto pesado (50 g en el borde)'),
      value: spot,
      onChange: (v) => {
        spot = v;
        layout();
        stage.invalidate(30);
      },
    });
    const cwSl = slider({
      label: l('Counterweight position (from the heavy spot)', 'Posición del contrapeso (desde el punto pesado)'),
      min: 0,
      max: 355,
      step: 5,
      value: cwAng,
      fmt: (x) => `${num(x)}°`,
      onInput: (x) => {
        cwAng = x;
        layout();
        stage.invalidate(30);
      },
    });
    cwSl.el.style.display = 'none';
    const cwTg = toggle({
      label: l('Add a 50 g counterweight', 'Agregar un contrapeso de 50 g'),
      value: cw,
      onChange: (v) => {
        cw = v;
        cwSl.el.style.display = v ? '' : 'none';
        layout();
        stage.invalidate(30);
      },
    });
    const rSl = slider({
      label: l('Blue masses from the axle (2 × 2 kg)', 'Masas azules desde el eje (2 × 2 kg)'),
      min: 3,
      max: 18,
      step: 1,
      value: Math.round(rS * 100),
      fmt: (x) => `${num(x)} cm`,
      onInput: (x) => {
        rS = x / 100;
        layout();
        stage.invalidate(30);
      },
    });
    controls.append(chart, speedSl.el, h('div', { class: 'btn-row' }, res600, brakeBtn), spotTg.el, cwTg.el, cwSl.el, rSl.el);

    layout();
    return () => off();
  },
};

export default mod;
