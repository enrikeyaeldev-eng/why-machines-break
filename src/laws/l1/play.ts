import * as THREE from 'three';
import { l, tr, num } from '../../core/i18n';
import { Arrow, COL, MAT, between, blobShadow, box, cyl, std, tag, unitRod, wedge } from '../../three/kit';
import { button, segmented, slider } from '../../ui/widgets';
import type { PlayModule } from '../types';

const G = 9.81;
const MASS = 120;
const W = MASS * G; // load weight, N
const REF = 0.9; // arrow length (m) that represents the load's weight

export function makeEngineBlock(): THREE.Group {
  const g = new THREE.Group();
  const body = box(0.5, 0.3, 0.36, std(0x39424d, { metal: 0.6, rough: 0.5 }), 0.03);
  body.position.y = 0.15;
  const head = box(0.46, 0.08, 0.3, std(0x4b5663, { metal: 0.6, rough: 0.45 }), 0.02);
  head.position.y = 0.34;
  g.add(body, head);
  for (let i = 0; i < 4; i++) {
    const c = cyl(0.035, 0.035, 0.07, MAT.steel(), 12);
    c.position.set(-0.165 + i * 0.11, 0.41, 0);
    g.add(c);
  }
  const pul = cyl(0.08, 0.08, 0.04, std(COL.orange, { metal: 0.2, rough: 0.5 }), 20);
  pul.rotation.x = Math.PI / 2;
  pul.position.set(0.12, 0.15, 0.2);
  g.add(pul);
  return g;
}

const mod: PlayModule = {
  intro: l(
    '<b>Lift the 120 kg engine block.</b> Drag the glowing handle down. In lever mode, drag the orange fulcrum sideways first. Watch the push force, the distances, and work in vs work out.',
    '<b>Levanta el bloque de motor de 120 kg.</b> Arrastra hacia abajo el mango que brilla. En modo palanca, primero desliza el fulcro naranja. Mira la fuerza, las distancias y el trabajo que entra contra el que sale.',
  ),
  challenges: [
    {
      id: 'light',
      text: l('Lift the engine with less than 300 N of push (≈ 30 kg).', 'Levanta el motor empujando con menos de 300 N (≈ 30 kg).'),
      win: l('Small force… but look how far your hand had to travel.', 'Poca fuerza… pero mira cuánto tuvo que viajar tu mano.'),
    },
    {
      id: 'ma4',
      text: l('Get a 4× advantage and lift the engine 15 cm or more.', 'Consigue una ventaja de 4× y sube el motor 15 cm o más.'),
      win: l('4× less force means 4× more distance. Every time.', '4 veces menos fuerza significa 4 veces más distancia. Siempre.'),
    },
    {
      id: 'compare',
      text: l('Lift it with 3 different setups and compare work in vs work out.', 'Levántalo con 3 montajes distintos y compara el trabajo que entra y el que sale.'),
      win: l('Always equal. Machines trade force for distance; they never create work.', 'Siempre iguales. Las máquinas cambian fuerza por distancia; nunca crean trabajo.'),
    },
  ],
  stageOpts: {
    camPos: [0.1, 1.95, 5.9],
    target: [0, 1.15, 0],
    fov: 40,
    fit: [4.4, 2.6],
    orbit: { minAzimuth: -0.95, maxAzimuth: 0.95, minPolar: 0.55, maxPolar: 1.52 },
  },

  mount(ctx) {
    const { stage, hud, controls, challenges } = ctx;
    const scene = stage.scene;
    let mode: 'lever' | 'pulley' = 'lever';
    const tried = new Set<string>();
    let touched = false;

    // ---------------- shared readouts ----------------
    hud
      .add('F', l('Your push', 'Tu empuje'), { color: 'var(--blue)' })
      .add('MA', l('Advantage', 'Ventaja'), { color: 'var(--accent2)' })
      .add('din', l('Hand moved', 'Tu mano bajó'), { color: 'var(--blue)' })
      .add('dout', l('Load rose', 'La carga subió'), { color: 'var(--red)' })
      .add('Win', l('Work in', 'Trabajo entra'), { color: 'var(--blue)' })
      .add('Wout', l('Work out', 'Trabajo sale'), { color: 'var(--red)' });

    const effortArrow = new Arrow(COL.blue, 0.03, 0.16, 0.08);
    const weightArrow = new Arrow(COL.red, 0.03, 0.16, 0.08);
    scene.add(effortArrow, weightArrow);
    const fTag = tag('', 'blue');
    const wTag = tag(`120 kg · ${num(W)} N`, 'red');
    const handTag = tag(tr(l('PUSH ▼', 'EMPUJA ▼')), 'hint');
    const fulTag = tag(tr(l('◀ FULCRUM ▶', '◀ FULCRO ▶')), 'hint');
    // distance markers: a bar with end caps and a live label ("↓ 0.54 m")
    const makeTravel = (color: number, cls: string) => {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 });
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.045, 1, 0.045), mat);
      const capA = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.045), mat);
      const capB = capA.clone();
      g.add(bar, capA, capB);
      scene.add(g);
      const el = tag('', cls);
      const low = new THREE.Vector3();
      stage.addLabel(el, () => low, { visible: () => g.visible, dy: 17 });
      return {
        g,
        set(x: number, y0: number, y1: number, z = 0.32, arrow = '') {
          const hgt = Math.abs(y1 - y0);
          g.visible = hgt > 0.02;
          bar.position.set(x, (y0 + y1) / 2, z);
          bar.scale.y = Math.max(hgt, 0.001);
          capA.position.set(x, y0, z);
          capB.position.set(x, y1, z);
          low.set(x, Math.min(y0, y1), z);
          el.textContent = `${arrow} ${num(hgt, 2)} m`;
        },
      };
    };
    const travelIn = makeTravel(COL.blue, 'blue');
    const travelOut = makeTravel(COL.red, 'red');

    // ---------------- LEVER ----------------
    const lever = new THREE.Group();
    scene.add(lever);
    const PIVOT_Y = 0.56;
    const LOAD_X = -1.45; // load position along plank (level), world x
    const HAND_X = 1.62; // effort position along plank (level)
    const MAX_ANG = THREE.MathUtils.degToRad(27);
    let fx = 0.55; // fulcrum x
    let phi = 0; // plank angle (+ = load end down)
    const fulcrum = new THREE.Group();
    const fw = wedge(0.5, 0.5, 0.56, std(COL.orange, { metal: 0.2, rough: 0.45, emissive: 0xff5a00, emissiveI: 0.25 }));
    fulcrum.add(fw);
    const fHit = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
    fHit.position.y = 0.3;
    fulcrum.add(fHit, blobShadow(0.9, 0.8, 0.5));
    lever.add(fulcrum);
    const pivot = new THREE.Group();
    lever.add(pivot);
    const plank = box(3.5, 0.08, 0.34, MAT.wood(), 0.02);
    pivot.add(plank);
    const engine = makeEngineBlock();
    pivot.add(engine);
    const leverShadow = blobShadow(0.9, 0.6, 0.45);
    lever.add(leverShadow);
    const handle = new THREE.Group();
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.09, 20, 14), MAT.handle());
    const hHit = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    handle.add(knob, hHit);
    pivot.add(handle);

    const arms = () => ({ a: fx - LOAD_X, b: HAND_X - fx });
    const angRange = () => {
      const { a, b } = arms();
      const up = Math.min(MAX_ANG, Math.asin(Math.min(1, (PIVOT_Y - 0.05) / a)));
      const down = Math.min(MAX_ANG, Math.asin(Math.min(1, (PIVOT_Y - 0.05) / b)));
      return { max: up, min: -down };
    };
    const leverRest = () => (phi = angRange().max);

    function layoutLever() {
      const { a, b } = arms();
      fulcrum.position.set(fx, 0, 0);
      pivot.position.set(fx, PIVOT_Y, 0);
      pivot.rotation.z = phi;
      plank.position.set(-fx + (LOAD_X + HAND_X) / 2 - 0.08, 0, 0);
      engine.position.set(LOAD_X - fx, 0.04, 0);
      handle.position.set(HAND_X - fx, 0.13, 0);
      const rest = angRange().max;
      const rise = a * (Math.sin(rest) - Math.sin(phi));
      const travel = b * (Math.sin(rest) - Math.sin(phi));
      const F = (W * a) / b;
      // world positions
      const loadTop = new THREE.Vector3(0, 0.52, 0);
      engine.localToWorld(loadTop);
      const handW = handle.getWorldPosition(new THREE.Vector3());
      leverShadow.position.set(engine.getWorldPosition(new THREE.Vector3()).x, 0.004, 0);
      weightArrow.tailAt(loadTop.clone().add(new THREE.Vector3(0, REF + 0.05, 0)), new THREE.Vector3(0, -1, 0), REF);
      const len = THREE.MathUtils.clamp((REF * F) / W, 0.06, 2.4);
      effortArrow.tipAt(handW.clone().add(new THREE.Vector3(0, 0.11, 0)), new THREE.Vector3(0, -1, 0), len);
      const loadY0 = PIVOT_Y - a * Math.sin(rest);
      const loadY = PIVOT_Y - a * Math.sin(phi);
      const handY0 = PIVOT_Y + b * Math.sin(rest);
      const handY = PIVOT_Y + b * Math.sin(phi);
      travelOut.set(LOAD_X * Math.cos(phi) + fx * (1 - Math.cos(phi)) - 0.42, loadY0, loadY, 0.32, '↑');
      travelIn.set(fx + b * Math.cos(phi) + 0.3, handY0, handY, 0.32, '↓');
      report(F, travel, rise, `lever:${fx.toFixed(1)}`);
    }

    stage.addHandle(fulcrum, {
      plane: () => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      onStart: () => leverRest(),
      onDrag: (p) => {
        fx = THREE.MathUtils.clamp(p.x, -1.15, 1.25);
        leverRest();
        fulSlider.set(fx);
        touch();
        layoutLever();
      },
      enabled: () => mode === 'lever',
    });
    stage.addHandle(handle, {
      plane: () => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      onDrag: (p) => {
        const { b } = arms();
        const r = angRange();
        phi = THREE.MathUtils.clamp(Math.asin(THREE.MathUtils.clamp((p.y - 0.13 - PIVOT_Y) / b, -1, 1)), r.min, r.max);
        pushSlider.set(Math.round(((r.max - phi) / (r.max - r.min)) * 100));
        touch();
        layoutLever();
      },
      enabled: () => mode === 'lever',
    });

    // ---------------- PULLEY ----------------
    const pulley = new THREE.Group();
    pulley.visible = false;
    scene.add(pulley);
    const R = 0.1;
    const Y_TOP = 2.2;
    const HOOK = 0.24;
    const LOAD_H = 0.45;
    const HAND0 = 1.4;
    const X0 = -0.2;
    let n = 2;
    let handY = HAND0;
    let wheelAngle = 0;
    const beamMat = std(0x56606c, { metal: 0.6, rough: 0.45 });
    const BEAM_Y = Y_TOP + R + 0.2;
    const post1 = box(0.1, BEAM_Y, 0.1, beamMat);
    post1.position.set(-1.1, BEAM_Y / 2, 0);
    const post2 = box(0.1, BEAM_Y, 0.1, beamMat);
    post2.position.set(1.2, BEAM_Y / 2, 0);
    const beam = box(2.42, 0.12, 0.14, beamMat);
    beam.position.set(0.05, BEAM_Y, 0);
    pulley.add(post1, post2, beam, blobShadow(3.2, 0.9, 0.35));
    const ropeMat = MAT.rope();
    const wheelMat = std(COL.yellow, { metal: 0.3, rough: 0.4 });
    const pulleyEngine = makeEngineBlock();
    pulley.add(pulleyEngine);
    const pShadow = blobShadow(0.9, 0.6, 0.45);
    pulley.add(pShadow);
    const dyn = new THREE.Group(); // rebuilt when n changes
    pulley.add(dyn);
    const pHandle = new THREE.Group();
    const pKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 12), MAT.handle());
    pKnob.rotation.z = Math.PI / 2;
    const pHit = new THREE.Mesh(new THREE.SphereGeometry(0.34, 8, 6), new THREE.MeshBasicMaterial({ visible: false }));
    pHandle.add(pKnob, pHit);
    pulley.add(pHandle);
    let lines: { rod: THREE.Mesh; i: number }[] = [];
    let wheels: { m: THREE.Mesh; bottom: boolean }[] = [];
    let arcs: { m: THREE.Mesh; bottom: boolean; i: number }[] = [];
    let block: THREE.Mesh | null = null;
    let hookRod: THREE.Mesh | null = null;
    let anchor: THREE.Mesh | null = null;

    const lx = (i: number) => X0 + i * 2 * R;
    const restBottom = LOAD_H + HOOK; // pulley-centre height at rest

    function buildPulley() {
      dyn.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      dyn.clear();
      lines = [];
      wheels = [];
      arcs = [];
      for (let i = 0; i <= n; i++) {
        const rod = unitRod(0.013, ropeMat, 6);
        dyn.add(rod);
        lines.push({ rod, i });
      }
      // pulleys: pair (i,i+1) at top if (n-1-i) even, bottom if odd
      for (let i = 0; i < n; i++) {
        const top = (n - 1 - i) % 2 === 0;
        const w = cyl(R * 0.92, R * 0.92, 0.05, wheelMat, 20);
        w.rotation.x = Math.PI / 2;
        dyn.add(w);
        wheels.push({ m: w, bottom: !top });
        const arc = new THREE.Mesh(new THREE.TorusGeometry(R, 0.013, 5, 14, Math.PI), ropeMat);
        dyn.add(arc);
        arcs.push({ m: arc, bottom: !top, i });
        (w as THREE.Mesh).userData.i = i;
      }
      // top axle bracket
      const axle = box(Math.max(0.3, n * 2 * R + 0.1), 0.05, 0.09, beamMat);
      axle.position.set(lx(0) + (n * 2 * R) / 2, Y_TOP + R + 0.13, 0);
      const hanger = box(0.05, 0.16, 0.05, beamMat);
      hanger.position.set(lx(0) + (n * 2 * R) / 2, Y_TOP + R + 0.2, 0);
      dyn.add(axle, hanger);
      const bw = Math.max(0.22, Math.floor(n / 2) * 2 * R + 0.08);
      block = box(bw, 0.06, 0.1, beamMat);
      dyn.add(block);
      hookRod = unitRod(0.015, MAT.steel(), 6);
      dyn.add(hookRod);
      anchor = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 6, 12), MAT.steel());
      dyn.add(anchor);
      handY = HAND0;
    }

    function layoutPulley() {
      const rise = (HAND0 - handY) / n;
      const yb = restBottom + rise; // bottom pulley centres / attachment height
      const cx = lx(0) + (n - 1) * R; // centre of supporting lines
      pulleyEngine.position.set(cx, rise, 0);
      pShadow.position.set(cx, 0.004, 0);
      // lines
      for (const { rod, i } of lines) {
        const x = lx(i);
        if (i === n) between(rod, new THREE.Vector3(x, Y_TOP, 0), new THREE.Vector3(x, handY + 0.02, 0));
        else between(rod, new THREE.Vector3(x, yb, 0), new THREE.Vector3(x, Y_TOP, 0));
      }
      for (let i = 0; i < n; i++) {
        const w = wheels[i];
        const xC = lx(i) + R;
        w.m.position.set(xC, w.bottom ? yb : Y_TOP, 0.0);
        w.m.rotation.y = wheelAngle * (w.bottom ? -1 : 1);
        const a = arcs[i];
        a.m.position.set(xC, a.bottom ? yb : Y_TOP, 0);
        a.m.rotation.z = a.bottom ? Math.PI : 0;
      }
      const bottoms = wheels.filter((w) => w.bottom);
      if (block && hookRod && anchor) {
        block.visible = bottoms.length > 0;
        block.position.set(cx, yb - R - 0.03, 0);
        const hookTop = bottoms.length ? yb - R - 0.06 : yb;
        between(hookRod, new THREE.Vector3(cx, LOAD_H + rise, 0), new THREE.Vector3(cx, hookTop, 0));
        // anchor of line 0: at top beam when n even, at the block when n odd
        anchor.position.set(lx(0), n % 2 === 0 ? Y_TOP + 0.02 : yb, 0.0);
        if (n === 1) {
          // single fixed pulley: line 0 goes straight to the load hook
          between(lines[0].rod, new THREE.Vector3(lx(0), LOAD_H + rise + 0.02, 0), new THREE.Vector3(lx(0), Y_TOP, 0));
          hookRod.visible = false;
          pulleyEngine.position.x = lx(0);
          pShadow.position.x = lx(0);
          anchor.position.set(lx(0), LOAD_H + rise + 0.02, 0);
        } else hookRod.visible = true;
      }
      const hx = lx(n);
      pHandle.position.set(hx, handY, 0);
      const F = W / n;
      const travel = HAND0 - handY;
      const ex = pulleyEngine.position.x;
      weightArrow.tipAt(new THREE.Vector3(ex - 0.62, rise + 0.22, 0.3), new THREE.Vector3(0, -1, 0), REF);
      effortArrow.tipAt(new THREE.Vector3(hx + 0.2, handY, 0), new THREE.Vector3(0, -1, 0), THREE.MathUtils.clamp((REF * F) / W, 0.06, 2.4));
      travelIn.set(hx + 0.42, HAND0, handY, 0, '↓');
      travelOut.set(ex - 0.38, 0.22, 0.22 + rise, 0.3, '↑');
      report(F, travel, rise, `pulley:${n}`);
    }

    stage.addHandle(pHandle, {
      plane: () => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      onDrag: (p) => {
        const minHand = Math.max(0.12, HAND0 - n * (Y_TOP - R - 0.35 - restBottom - 0.0));
        const prev = handY;
        handY = THREE.MathUtils.clamp(p.y, minHand, HAND0);
        wheelAngle += (handY - prev) / R;
        pushSlider.set(Math.round(((HAND0 - handY) / (HAND0 - minHand)) * 100));
        touch();
        layoutPulley();
      },
      enabled: () => mode === 'pulley',
    });

    // ---------------- reporting & challenges ----------------
    function report(F: number, din: number, dout: number, key: string) {
      const workIn = F * din;
      const workOut = W * dout;
      hud.set('F', `${num(F)} N`, `≈ ${num(F / G)} kg`, F < 300 ? 'ok' : '');
      hud.set('MA', `×${num(W / F, 1)}`);
      hud.set('din', `${num(din, 2)} m`);
      hud.set('dout', `${num(dout, 2)} m`);
      hud.set('Win', `${num(workIn)} J`);
      hud.set('Wout', `${num(workOut)} J`);
      fTag.textContent = `${num(F)} N`;
      if (dout > 0.05) {
        if (F < 300) challenges.complete('light');
        if (W / F >= 3.95 && dout >= 0.15) challenges.complete('ma4');
        tried.add(key);
        if (tried.size >= 3) challenges.complete('compare');
      }
    }

    function touch() {
      if (touched) return;
      touched = true;
      handTag.style.display = 'none';
      fulTag.style.display = 'none';
    }

    stage.addLabel(fTag, () => effortArrow.position.clone().add(new THREE.Vector3(0.28, 0, 0)));
    stage.addLabel(wTag, () => weightArrow.position.clone().add(new THREE.Vector3(0, 0.08, 0)), { dy: -10 });
    stage.addLabel(handTag, () => (mode === 'lever' ? handle.getWorldPosition(new THREE.Vector3()) : pHandle.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0.55, 0, 0))), {
      dy: () => (mode === 'lever' ? 46 : 0),
    });
    stage.addLabel(fulTag, () => fulcrum.position.clone().add(new THREE.Vector3(0, 0.18, 0.4)), { visible: () => mode === 'lever' });

    // ---------------- controls ----------------
    const modeSeg = segmented({
      options: [
        { value: 'lever', label: l('Lever', 'Palanca') },
        { value: 'pulley', label: l('Pulley', 'Polea') },
      ],
      value: mode,
      onChange: (v) => setMode(v as 'lever' | 'pulley'),
    });
    const fulSlider = slider({
      label: l('Fulcrum position', 'Posición del fulcro'),
      min: -1.15,
      max: 1.25,
      step: 0.01,
      value: fx,
      fmt: () => {
        const { a, b } = arms();
        return `${num(a, 2)} m : ${num(b, 2)} m`;
      },
      onInput: (v) => {
        fx = v;
        leverRest();
        pushSlider.set(0);
        touch();
        layoutLever();
        stage.invalidate(60);
      },
    });
    const ropeSeg = segmented({
      label: l('Rope segments holding the load', 'Tramos de cuerda que sostienen la carga'),
      options: [1, 2, 3, 4].map((k) => ({ value: k, label: String(k) })),
      value: n,
      onChange: (v) => {
        n = v as number;
        buildPulley();
        pushSlider.set(0);
        layoutPulley();
        stage.invalidate(60);
      },
    });
    const pushSlider = slider({
      label: l('Push (or drag the handle)', 'Empuje (o arrastra el mango)'),
      min: 0,
      max: 100,
      step: 1,
      value: 0,
      fmt: (v) => `${v}%`,
      onInput: (v) => {
        touch();
        if (mode === 'lever') {
          const r = angRange();
          phi = r.max - (v / 100) * (r.max - r.min);
          layoutLever();
        } else {
          const minHand = Math.max(0.12, HAND0 - n * (Y_TOP - R - 0.35 - restBottom));
          const prev = handY;
          handY = HAND0 - (v / 100) * (HAND0 - minHand);
          wheelAngle += (handY - prev) / R;
          layoutPulley();
        }
        stage.invalidate(60);
      },
    });
    const drop = button(l('Drop it', 'Soltar'), () => {
      pushSlider.set(0);
      if (mode === 'lever') {
        leverRest();
        layoutLever();
      } else {
        handY = HAND0;
        layoutPulley();
      }
      stage.invalidate(60);
    }, 'btn btn-small');
    controls.append(modeSeg.el, fulSlider.el, ropeSeg.el, pushSlider.el, drop);

    function setMode(m: 'lever' | 'pulley') {
      mode = m;
      lever.visible = m === 'lever';
      pulley.visible = m === 'pulley';
      fulSlider.el.style.display = m === 'lever' ? '' : 'none';
      ropeSeg.el.style.display = m === 'pulley' ? '' : 'none';
      pushSlider.set(0);
      if (m === 'lever') {
        leverRest();
        layoutLever();
        stage.setHome(new THREE.Vector3(0.1, 1.95, 5.9), new THREE.Vector3(0, 1.15, 0), true, [4.4, 2.6]);
      } else {
        handY = HAND0;
        layoutPulley();
        stage.setHome(new THREE.Vector3(0.3, 1.7, 6.2), new THREE.Vector3(0.15, 1.28, 0), true, [2.3, 2.75]);
      }
      stage.invalidate(80);
    }

    buildPulley();
    setMode('lever');
    return () => {};
  },
};

export default mod;
