import * as THREE from 'three';
import { h } from '../../core/dom';
import { l, num, tr } from '../../core/i18n';
import { COL, MAT, between, blobShadow, box, cyl, heatColor, own, std, tag, unitRod } from '../../three/kit';
import { button, segmented, slider, toggle } from '../../ui/widgets';
import { G, clamp } from '../common';
import type { PlayModule } from '../types';

// Track: left platform 1.8 m, valley 0.1 m at x = 0, right platform 1.1 m.
const XL = -2.6;
const XR = 2.2;
const X_END = 2.95;
const Y0 = 0.1;
const HL = 1.7; // left drop
const HR = 1.0; // right climb
const BRAKE_X = 0.7; // brake zone |x| < BRAKE_X
const MU_BRAKE = 1.2;

export function trackY(x: number): number {
  if (x <= XL) return Y0 + HL;
  if (x <= 0) return Y0 + (HL / 2) * (1 - Math.cos((Math.PI * x) / XL));
  if (x <= XR) return Y0 + (HR / 2) * (1 - Math.cos((Math.PI * x) / XR));
  return Y0 + HR;
}
function slope(x: number): number {
  if (x <= XL || x >= XR) return 0;
  if (x <= 0) return (HL / 2) * (Math.PI / XL) * Math.sin((Math.PI * x) / XL);
  return (HR / 2) * (Math.PI / XR) * Math.sin((Math.PI * x) / XR);
}
function curv(x: number): number {
  if (x <= XL || x >= XR) return 0;
  const d2 = x <= 0 ? (HL / 2) * (Math.PI / XL) ** 2 * Math.cos((Math.PI * x) / XL) : (HR / 2) * (Math.PI / XR) ** 2 * Math.cos((Math.PI * x) / XR);
  const s = slope(x);
  return d2 / Math.pow(1 + s * s, 1.5);
}
/** x on the left slope for a drop height h above the valley. */
const xForHeight = (hh: number) => (XL / Math.PI) * Math.acos(clamp(1 - (2 * hh) / HL, -1, 1));

const MASSES = [100, 300];
const CRR = { smooth: 0.006, rusty: 0.05 };

const mod: PlayModule = {
  intro: l(
    '<b>Drag the cart up the hill and let go.</b> Watch the bar: height energy turns into motion energy and back, while friction slowly turns it into heat. The total never changes.',
    '<b>Arrastra el carro cuesta arriba y suéltalo.</b> Mira la barra: la energía de altura se vuelve energía de movimiento y vuelve, mientras la fricción la convierte poco a poco en calor. El total nunca cambia.',
  ),
  challenges: [
    {
      id: 'over',
      text: l('Get the cart over the far hill onto the platform.', 'Lleva el carro por encima de la otra colina hasta la plataforma.'),
      win: l('You had to start higher than the far hill: some energy always leaks away as heat on the way.', 'Tuviste que soltarlo más alto que la otra colina: siempre se escapa algo de energía como calor por el camino.'),
    },
    {
      id: 'brake',
      text: l('Turn the brake zone on and stop the cart in a single pass.', 'Activa la zona de frenado y detén el carro en una sola pasada.'),
      win: l('All of the cart’s energy is now heat in the brake pads. Nothing vanished: it just changed form.', 'Toda la energía del carro ahora es calor en las pastillas. Nada desapareció: solo cambió de forma.'),
    },
    {
      id: 'fast',
      text: l('Reach 5 m/s at the bottom.', 'Llega a 5 m/s abajo.'),
      win: l('5 m/s needs about 1.3 m of drop; 2.5 m/s needs only 0.32 m. Twice the speed costs four times the energy.', '5 m/s necesitan unos 1,3 m de caída; 2,5 m/s solo 0,32 m. El doble de velocidad cuesta cuatro veces la energía.'),
    },
  ],
  stageOpts: {
    camPos: [0.25, 1.6, 7.6],
    target: [0.05, 0.95, 0],
    fov: 38,
    fit: [6.4, 2.3],
    orbit: { minAzimuth: -1.0, maxAzimuth: 1.0, minPolar: 0.6, maxPolar: 1.55 },
    floor: { radius: 6 },
  },

  mount(ctx) {
    const { stage, hud, controls, challenges } = ctx;
    const scene = stage.scene;
    let mass = MASSES[0];
    let crr = CRR.smooth;
    let brakeOn = false;
    let running = false;
    let dragging = false;
    let x = xForHeight(1.0);
    let v = 0;
    let heat = 0;
    let brakeHeat = 0;
    let total = 0; // J, relative to the valley
    let vBottom = 0;
    let crossedBottom = false;
    let tRun = 0;
    let enteredBrakeFast = false;

    hud
      .add('v', l('Speed', 'Velocidad'), { color: 'var(--accent)' })
      .add('h', l('Height', 'Altura'), { color: 'var(--blue)' })
      .add('tot', l('Total energy', 'Energía total'), { color: 'var(--green)' });

    // ----- track -----
    const railMat = std(0xc7ced6, { metal: 0.8, rough: 0.3 });
    const tieMat = std(0x4c5560, { metal: 0.4, rough: 0.6 });
    const pts = (z: number, lift = 0) => {
      const p: THREE.Vector3[] = [];
      for (let xx = -3.0; xx <= 3.06; xx += 0.05) {
        const s = slope(xx);
        const n = new THREE.Vector2(-s, 1).normalize();
        p.push(new THREE.Vector3(xx + n.x * lift, trackY(xx) + n.y * lift, z));
      }
      return p;
    };
    for (const z of [-0.13, 0.13]) {
      const curve = new THREE.CatmullRomCurve3(pts(z));
      scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 240, 0.02, 6, false), railMat));
    }
    for (let xx = -3.0; xx <= 3.05; xx += 0.2) {
      const t = box(0.05, 0.025, 0.34, tieMat);
      t.position.set(xx, trackY(xx) - 0.03, 0);
      t.rotation.z = Math.atan(slope(xx));
      scene.add(t);
    }
    const postMat = std(0x39414b, { metal: 0.3, rough: 0.7 });
    for (let xx = -2.9; xx <= 3.0; xx += 0.6) {
      for (const z of [-0.13, 0.13]) {
        const p = unitRod(0.022, postMat, 6);
        between(p, new THREE.Vector3(xx, 0, z), new THREE.Vector3(xx, trackY(xx) - 0.04, z));
        scene.add(p);
      }
    }
    // bumper at the far end, stops at the start
    const bumperMat = std(0xffc21a, { rough: 0.5 });
    const bumper = box(0.08, 0.2, 0.4, bumperMat, 0.02);
    bumper.position.set(X_END + 0.12, trackY(X_END) + 0.08, 0);
    const stopL = box(0.08, 0.2, 0.4, bumperMat, 0.02);
    stopL.position.set(-3.0, trackY(-3) + 0.08, 0);
    scene.add(bumper, stopL);
    // platform flag on the right
    const flagPole = cyl(0.012, 0.012, 0.5, MAT.steel(), 6);
    flagPole.position.set(2.6, trackY(2.6) + 0.25, -0.3);
    const flag = box(0.2, 0.12, 0.01, std(COL.green, { emissive: 0x0a4020 }));
    flag.position.set(2.7, trackY(2.6) + 0.44, -0.3);
    scene.add(flagPole, flag);

    // brake zone: pads beside the rails at the bottom
    const padMat = own(std(0x7a2a2a, { metal: 0.2, rough: 0.6 }));
    const pads: THREE.Mesh[] = [];
    for (const z of [-0.2, 0.2]) {
      const p = box(BRAKE_X * 2, 0.07, 0.04, padMat, 0.01);
      p.position.set(0, trackY(0) + 0.03, z);
      pads.push(p);
      scene.add(p);
    }
    const brakeTag = tag(tr(l('BRAKE ZONE', 'ZONA DE FRENADO')), 'red');
    stage.addLabel(brakeTag, () => new THREE.Vector3(0, trackY(0) - 0.25, 0.3), { visible: () => brakeOn });

    // ----- cart -----
    const cart = new THREE.Group();
    const body = box(0.44, 0.16, 0.3, MAT.handle(), 0.04);
    body.position.y = 0.1;
    const seat = box(0.16, 0.12, 0.26, std(0x2b323c, { rough: 0.7 }), 0.03);
    seat.position.set(-0.1, 0.22, 0);
    cart.add(body, seat);
    for (const sx of [-0.15, 0.15]) {
      for (const z of [-0.13, 0.13]) {
        const w = cyl(0.045, 0.045, 0.04, MAT.rubber(), 14);
        w.rotation.x = Math.PI / 2;
        w.position.set(sx, 0.045, z);
        cart.add(w);
      }
    }
    scene.add(cart);
    const shadow = blobShadow(0.6, 0.45, 0.45);
    scene.add(shadow);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.6, 0.5), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.12;
    cart.add(hit);

    const vTag = tag('', '');
    stage.addLabel(vTag, () => cart.position.clone().add(new THREE.Vector3(0, 0.55, 0)), { visible: () => running });
    let hintOn = true;
    const dragTag = tag(tr(l('↕ DRAG ME UP', '↕ SÚBEME')), 'hint');
    stage.addLabel(dragTag, () => cart.position.clone().add(new THREE.Vector3(0, 0.6, 0)), { visible: () => hintOn && !running });

    // ----- energy bar overlay -----
    const segPE = h('span', { style: { background: 'var(--blue)' } });
    const segKE = h('span', { style: { background: 'var(--accent)' } });
    const segHeat = h('span', { style: { background: 'var(--red)' } });
    const kPE = h('span');
    const kKE = h('span');
    const kHeat = h('span');
    const ebar = h(
      'div',
      { class: 'ebar' },
      h('div', { class: 'ebar-track' }, segPE, segKE, segHeat),
      h(
        'div',
        { class: 'ebar-keys' },
        h('span', null, h('b', { style: { background: 'var(--blue)' } }), kPE),
        h('span', null, h('b', { style: { background: 'var(--accent)' } }), kKE),
        h('span', null, h('b', { style: { background: 'var(--red)' } }), kHeat),
      ),
    );
    hud.el.parentElement?.appendChild(ebar);

    const pe = () => mass * G * (trackY(x) - Y0);
    const ke = () => 0.5 * mass * v * v;

    function pose() {
      const yx = trackY(x);
      const s = slope(x);
      const n = new THREE.Vector2(-s, 1).normalize();
      cart.position.set(x + n.x * 0.02, yx + n.y * 0.02, 0);
      cart.rotation.z = Math.atan(s);
      shadow.position.set(x, 0.004, 0);
      shadow.scale.setScalar(clamp(1.2 - yx * 0.35, 0.4, 1.2));
      // pads glow with the heat they absorbed (per kg of pad, roughly)
      const t = clamp(brakeHeat / 60000, 0, 1);
      if (brakeOn || t > 0) {
        heatColor(0.25 + t * 0.75, padMat.emissive);
        padMat.emissiveIntensity = brakeOn ? 0.25 + t * 1.2 : t;
      } else {
        padMat.emissive.setHex(0);
      }
      pads.forEach((p, i) => (p.position.z = (i ? 1 : -1) * (brakeOn ? 0.17 : 0.24)));
      report();
    }

    function report() {
      const P = pe();
      const K = ke();
      const T = Math.max(total, P + K + heat, 1);
      segPE.style.width = `${(P / T) * 100}%`;
      segKE.style.width = `${(K / T) * 100}%`;
      segHeat.style.width = `${(heat / T) * 100}%`;
      kPE.textContent = `${tr(l('Height', 'Altura'))} ${num(P)} J`;
      kKE.textContent = `${tr(l('Motion', 'Movimiento'))} ${num(K)} J`;
      kHeat.textContent = `${tr(l('Heat', 'Calor'))} ${num(heat)} J`;
      hud.set('v', `${num(Math.abs(v), 1)} m/s`, vBottom > 0 ? `${tr(l('bottom', 'abajo'))} ${num(vBottom, 1)}` : '', vBottom >= 5 ? 'ok' : '');
      hud.set('h', `${num(trackY(x) - Y0, 2)} m`, tr(l('above the valley', 'sobre el valle')));
      hud.set('tot', `${num(running || heat > 0 ? total : P)} J`, tr(l('never changes', 'nunca cambia')), 'ok');
      vTag.textContent = `${num(Math.abs(v), 1)} m/s`;
    }

    function release() {
      if (trackY(x) - Y0 < 0.03) return;
      heat = 0;
      brakeHeat = 0;
      v = 0;
      vBottom = 0;
      crossedBottom = false;
      enteredBrakeFast = false;
      zoneEntries = 0;
      inZonePrev = false;
      tRun = 0;
      total = pe();
      setRunning(true);
    }

    let zoneEntries = 0;
    let inZonePrev = false;
    /** One small time step. Returns true when friction holds the cart still. */
    function step(dt: number): boolean {
      const s = slope(x);
      const k = 1 / Math.sqrt(1 + s * s); // cos θ
      const sin = s * k;
      const N = Math.abs(G * k + v * v * curv(x)); // normal force per kg (up-stop wheels hold the cart on)
      const inZone = Math.abs(x) < BRAKE_X;
      const braking = brakeOn && inZone;
      if (brakeOn && inZone && !inZonePrev) zoneEntries++;
      inZonePrev = inZone;
      const fr = crr * N + (braking ? MU_BRAKE * N : 0) + 0.002 * v * v; // resisting force per kg
      const drive = -G * sin;
      if (Math.abs(v) < 0.03 && Math.abs(drive) <= fr) {
        v = 0;
        return true;
      }
      const before = v;
      const dir = Math.abs(v) < 0.03 ? Math.sign(drive) : Math.sign(v);
      v += (drive - dir * fr) * dt;
      if (before !== 0 && Math.sign(v) !== Math.sign(before)) v = 0; // friction can stop, never reverse
      const xPrev = x;
      x += v * k * dt;
      if (braking) brakeHeat += MU_BRAKE * N * Math.abs(v) * dt * mass;
      if ((xPrev < 0) !== (x < 0)) {
        vBottom = Math.max(vBottom, Math.abs(v));
        crossedBottom = true;
      }
      if (braking && Math.abs(v) > 2) enteredBrakeFast = true;
      if (x >= X_END) {
        x = X_END; // the bumper turns what's left into heat and sound
        v = 0;
      }
      if (x <= -3.0) {
        x = -3.0;
        v = 0;
      }
      return false;
    }

    stage.frame((dt) => {
      if (!running) return;
      const n = Math.ceil(dt / 0.002);
      let stuck = false;
      for (let i = 0; i < n && !stuck; i++) stuck = step(dt / n);
      tRun += dt;
      // keep the books exact: whatever left the cart is heat
      heat = Math.max(0, total - pe() - ke());
      if (x > XR + 0.1) challenges.complete('over');
      if (vBottom >= 5) challenges.complete('fast');
      if (stuck || tRun > 40 || pe() + ke() < total * 0.03) {
        if (brakeOn && Math.abs(x) < BRAKE_X && zoneEntries === 1 && enteredBrakeFast) challenges.complete('brake');
        setRunning(false);
      }
      pose();
    });

    // ----- drag the cart -----
    stage.addHandle(hit, {
      plane: () => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      onStart: () => {
        dragging = true;
        hintOn = false;
        setRunning(false);
        v = 0;
        heat = 0;
        brakeHeat = 0;
        vBottom = 0;
      },
      onDrag: (p) => {
        x = clamp(p.x, XL, -0.12);
        hSlider.set(trackY(x) - Y0);
        pose();
      },
      onEnd: () => {
        dragging = false;
        release();
      },
    });

    // ----- controls -----
    const hSlider = slider({
      label: l('Start height', 'Altura inicial'),
      min: 0.1,
      max: HL,
      step: 0.05,
      value: trackY(x) - Y0,
      fmt: (vv) => `${num(vv, 2)} m`,
      onInput: (vv) => {
        setRunning(false);
        v = 0;
        heat = 0;
        brakeHeat = 0;
        vBottom = 0;
        x = xForHeight(vv);
        pose();
      },
    });
    const goBtn = button(l('▶ Let go', '▶ Soltar'), () => {
      if (running) {
        setRunning(false);
        return;
      }
      if (x > -0.12) x = xForHeight(Number(hSlider.input.value));
      hintOn = false;
      release();
    }, 'btn btn-primary');
    const massSeg = segmented({
      label: l('Cart', 'Carro'),
      options: [
        { value: 0, label: l('Empty 100 kg', 'Vacío 100 kg') },
        { value: 1, label: l('Loaded 300 kg', 'Cargado 300 kg') },
      ],
      value: 0,
      onChange: (i) => {
        mass = MASSES[i];
        setRunning(false);
        heat = 0;
        v = 0;
        pose();
      },
    });
    const fricSeg = segmented({
      label: l('Wheel bearings', 'Rodamientos'),
      options: [
        { value: 'smooth', label: l('Smooth', 'Suaves') },
        { value: 'rusty', label: l('Rusty', 'Oxidados') },
      ],
      value: 'smooth' as 'smooth' | 'rusty',
      onChange: (k) => {
        crr = CRR[k];
      },
    });
    const brakeTg = toggle({
      label: l('Brake zone', 'Zona de frenado'),
      value: false,
      onChange: (on) => {
        brakeOn = on;
        pose();
        stage.invalidate(60);
      },
    });
    const slow = toggle({
      label: l('Slow motion', 'Cámara lenta'),
      value: false,
      onChange: (on) => {
        stage.timeScale = on ? 0.3 : 1;
      },
    });
    function setRunning(on: boolean) {
      running = on;
      goBtn.textContent = tr(on ? l('■ Stop', '■ Detener') : l('▶ Let go', '▶ Soltar'));
      stage.setContinuous('run', on);
      if (!on && !dragging) stage.invalidate(80);
    }
    controls.append(hSlider.el, h('div', { class: 'btn-row' }, goBtn), massSeg.el, fricSeg.el, brakeTg.el, slow.el);

    pose();
    stage.invalidate(100);
    return () => {
      stage.timeScale = 1;
      stage.setContinuous('run', false);
      ebar.remove();
    };
  },
};

export default mod;
