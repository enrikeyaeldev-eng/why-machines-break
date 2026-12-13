import * as THREE from 'three';
import { l, tr } from '../../core/i18n';
import { Exploder, MAT, blobShadow, box, cyl, gearGeo, sphere, std, tag } from '../../three/kit';
import type { HallModule } from '../types';

const M = 0.008; // gear module (m)
const Y_OUT = 0.22;
const Y_IN = Y_OUT + (M * (14 + 42)) / 2; // centre distance is the same for both pairs
const X1 = -0.12; // 1st gear pair
const X2 = 0.12; // 2nd gear pair
const ENGAGE = 0.05; // collar travel to lock a gear
const ZF = 0.2; // selector rail, in front of the gears

/** A gear spinning about world X, placed at (x, y, 0). */
function gearOnX(n: number, mat: THREE.Material, x: number, y: number) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  pivot.rotation.y = Math.PI / 2; // local Z → world X
  const g = new THREE.Mesh(gearGeo(n, M, 0.04, 0.02), mat);
  pivot.add(g);
  return { pivot, gear: g };
}

function dogs(parent: THREE.Object3D, r: number, z: number, mat: THREE.Material) {
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const d = box(0.018, 0.018, 0.016, mat, 0.003);
    d.position.set(Math.cos(a) * r, Math.sin(a) * r, z);
    d.rotation.z = a;
    parent.add(d);
  }
}

const mod: HallModule = {
  title: l('Two-speed gearbox', 'Caja de dos velocidades'),
  blurb: l(
    'Both pairs of gears are always in mesh, so all four always turn. The two lower gears spin freely on their shaft until the sliding collar locks one of them to it: that choice is the gear you are in. Run it and watch the output flange change speed.',
    'Los dos pares de engranajes siempre están engranados, así que los cuatro giran siempre. Los dos de abajo giran libres sobre su eje hasta que el collar deslizante bloquea uno de ellos: esa elección es la marcha. Ponla en marcha y mira cómo cambia la velocidad de la brida de salida.',
  ),
  stageOpts: {
    camPos: [0.78, 0.62, 1.0],
    target: [0, 0.34, 0],
    fov: 40,
    fit: [1.05, 0.95],
    orbit: { minDist: 0.45, maxDist: 2.8, minPolar: 0.2, maxPolar: 1.56 },
    floor: { radius: 3 },
  },
  build(stage) {
    const scene = stage.scene;
    const root = new THREE.Group();
    scene.add(root, blobShadow(1.0, 0.7, 0.5));
    const ex = new Exploder();

    const steel = MAT.steel();
    const g1Mat = std(0xd98a3a, { metal: 0.6, rough: 0.35 });
    const g2Mat = std(0x4f8fd6, { metal: 0.6, rough: 0.35 });
    const yellow = std(0xffc21a, { metal: 0.4, rough: 0.35 });

    // ---- input shaft with its two fixed gears ----
    const inputG = new THREE.Group();
    const inShaft = cyl(0.018, 0.018, 0.68, steel, 12);
    inShaft.rotation.z = Math.PI / 2;
    inShaft.position.set(-0.1, Y_IN, 0);
    const p1 = gearOnX(14, g1Mat, X1, Y_IN);
    const p2 = gearOnX(24, g2Mat, X2, Y_IN);
    const inFlange = new THREE.Group();
    inFlange.position.set(-0.44, Y_IN, 0);
    const inDisc = cyl(0.06, 0.06, 0.02, MAT.steelDark(), 20);
    inDisc.rotation.z = Math.PI / 2;
    inFlange.add(inDisc);
    for (let i = 0; i < 4; i++) {
      const b = cyl(0.008, 0.008, 0.035, steel, 6);
      b.rotation.z = Math.PI / 2;
      const a = (i / 4) * Math.PI * 2;
      b.position.set(0, Math.cos(a) * 0.042, Math.sin(a) * 0.042);
      inFlange.add(b);
    }
    inputG.add(inShaft, p1.pivot, p2.pivot, inFlange);
    root.add(inputG);

    // ---- output shaft, free gears, sliding collar ----
    const outG = new THREE.Group();
    const outShaft = cyl(0.018, 0.018, 0.68, steel, 12);
    outShaft.rotation.z = Math.PI / 2;
    outShaft.position.set(0.1, Y_OUT, 0);
    const outFlange = new THREE.Group();
    outFlange.position.set(0.44, Y_OUT, 0);
    const outDisc = cyl(0.06, 0.06, 0.02, MAT.steelDark(), 20);
    outDisc.rotation.z = Math.PI / 2;
    outFlange.add(outDisc);
    for (let i = 0; i < 4; i++) {
      const b = cyl(0.008, 0.008, 0.035, yellow, 6);
      b.rotation.z = Math.PI / 2;
      const a = (i / 4) * Math.PI * 2;
      b.position.set(0, Math.cos(a) * 0.042, Math.sin(a) * 0.042);
      outFlange.add(b);
    }
    // splines on the shaft where the collar slides
    const spl = cyl(0.023, 0.023, 0.14, MAT.steelDark(), 12);
    spl.rotation.z = Math.PI / 2;
    spl.position.set(0, Y_OUT, 0);
    outG.add(outShaft, outFlange, spl);
    root.add(outG);

    const q1 = gearOnX(42, g1Mat, X1, Y_OUT);
    const q2 = gearOnX(32, g2Mat, X2, Y_OUT);
    // dog rings on the inner faces (toward the collar)
    dogs(q1.gear, 0.034, 0.028, g1Mat);
    dogs(q2.gear, 0.034, -0.028, g2Mat);
    const gear1G = new THREE.Group();
    gear1G.add(q1.pivot);
    const gear2G = new THREE.Group();
    gear2G.add(q2.pivot);
    root.add(gear1G, gear2G);

    const collarG = new THREE.Group();
    const collar = new THREE.Group();
    collar.position.set(-ENGAGE, Y_OUT, 0);
    const ring = cyl(0.05, 0.05, 0.05, yellow, 24);
    ring.rotation.z = Math.PI / 2;
    const groove = cyl(0.043, 0.043, 0.014, MAT.steelDark(), 24);
    groove.rotation.z = Math.PI / 2;
    groove.scale.set(1, 1.05, 1);
    collar.add(ring, groove);
    const collarDogs = new THREE.Group();
    collarDogs.rotation.y = Math.PI / 2;
    dogs(collarDogs, 0.034, 0.03, yellow);
    dogs(collarDogs, 0.034, -0.03, yellow);
    collar.add(collarDogs);
    collarG.add(collar);
    root.add(collarG);

    // ---- selector: rail, fork and lever ----
    const forkG = new THREE.Group();
    const rail = cyl(0.01, 0.01, 0.56, steel, 8);
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, Y_OUT, ZF);
    const fork = new THREE.Group();
    fork.position.set(-ENGAGE, Y_OUT, 0);
    const forkMat = std(0x9aa4b0, { metal: 0.7, rough: 0.4 });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.008, 6, 20, Math.PI), forkMat);
    arc.rotation.set(0, Math.PI / 2, -Math.PI / 2);
    const arm = box(0.016, 0.022, ZF - 0.058, forkMat, 0.004);
    arm.position.set(0, 0, 0.058 + (ZF - 0.058) / 2);
    const block = box(0.05, 0.05, 0.04, forkMat, 0.006);
    block.position.set(0, 0, ZF);
    fork.add(arc, arm, block);
    const TOP = 0.66;
    const LB = TOP - Y_OUT;
    const lever = new THREE.Group();
    lever.position.set(0, TOP, ZF);
    const stick = cyl(0.008, 0.008, LB + 0.2, MAT.steelDark(), 8);
    stick.position.y = (0.2 - LB) / 2;
    const knob = sphere(0.03, std(0x202429, { rough: 0.5 }), 14);
    knob.position.y = 0.2;
    const boot = cyl(0.035, 0.05, 0.035, MAT.rubber(), 14);
    lever.add(stick, knob, boot);
    forkG.add(rail, fork, lever);
    root.add(forkG);

    // ---- bearings in the casing walls ----
    const bearings = new THREE.Group();
    const race = std(0xc7ced6, { metal: 0.8, rough: 0.3 });
    const bearingList: THREE.Group[] = [];
    for (const [x, y] of [
      [-0.31, Y_IN],
      [0.31, Y_IN],
      [-0.31, Y_OUT],
      [0.31, Y_OUT],
    ] as const) {
      const b = new THREE.Group();
      b.position.set(x, y, 0);
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.009, 8, 24), race);
      outer.rotation.y = Math.PI / 2;
      const inner = cyl(0.026, 0.026, 0.02, race, 16);
      inner.rotation.z = Math.PI / 2;
      b.add(outer, inner);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const ball = sphere(0.008, steel, 8);
        ball.position.set(0, Math.cos(a) * 0.032, Math.sin(a) * 0.032);
        b.add(ball);
      }
      bearings.add(b);
      bearingList.push(b);
    }
    root.add(bearings);

    // ---- casing halves (see-through) ----
    const shellMat = std(0x8fa3b8, { metal: 0.3, rough: 0.5, opacity: 0.16, side: THREE.DoubleSide });
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x9fb2c6, transparent: true, opacity: 0.55 });
    const W = 0.64;
    const H = 0.62;
    const D = 0.46;
    const half = (sign: number) => {
      const g = new THREE.Group();
      const geo = new THREE.BoxGeometry(W, H, D / 2 - 0.008);
      const m = new THREE.Mesh(geo, shellMat);
      m.position.set(0, H / 2 + 0.01, (sign * D) / 4 + sign * 0.004);
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat);
      e.position.copy(m.position);
      g.add(m, e);
      return g;
    };
    const caseFront = half(1);
    const caseBack = half(-1);
    root.add(caseFront, caseBack);

    ex.add(caseFront, [0, 1, 0.3], 0.8);
    ex.add(caseBack, [0, -0.1, -1], 0.5);
    ex.add(inputG, [0, 1, 0], 0.22);
    ex.add(gear1G, [-0.5, -0.4, 0], 0.16);
    ex.add(gear2G, [0.5, -0.4, 0], 0.16);
    ex.add(outG, [0, -1, 0], 0.03);
    ex.add(collarG, [0, -0.2, 0.3], 0.1);
    ex.add(forkG, [0, 0.55, 1], 0.32);
    for (const b of bearingList) ex.add(b, [Math.sign(b.position.x), 0, 0], 0.16);

    // ---- gear indicator ----
    const ind = tag('', 'yellow');
    const indAt = new THREE.Vector3(-W / 2 + 0.12, H + 0.01, D / 2);
    stage.addLabel(ind, () => indAt, { dy: -18 });

    // ---- motion ----
    // tooth phases: input tooth points down at the mesh, output gap points up
    const STEP = (n: number) => (Math.PI * 2) / n;
    let psi = 0; // input shaft angle
    let phiOut = 0; // output shaft angle
    let wOut = 0; // output shaft speed
    let s = -ENGAGE; // collar position
    let t = 0;
    const W_IN = 5;
    const RATIO1 = 42 / 14;
    const RATIO2 = 32 / 24;
    let engaged: 0 | 1 | 2 = 1;
    const showGear = () => {
      ind.textContent =
        engaged === 1
          ? tr(l('1st · 14 → 42 · × 3 torque', '1.ª · 14 → 42 · × 3 torque'))
          : engaged === 2
            ? tr(l('2nd · 24 → 32 · × 1.3 torque', '2.ª · 24 → 32 · × 1,3 torque'))
            : tr(l('Neutral', 'Punto muerto'));
    };
    const pose = () => {
      p1.gear.rotation.z = -Math.PI / 2 + psi;
      p2.gear.rotation.z = -Math.PI / 2 + psi;
      q1.gear.rotation.z = Math.PI / 2 - STEP(42) / 2 - psi / RATIO1;
      q2.gear.rotation.z = Math.PI / 2 - STEP(32) / 2 - psi / RATIO2;
      inFlange.rotation.x = psi;
      outFlange.rotation.x = phiOut;
      collar.rotation.x = phiOut;
      collar.position.x = s;
      fork.position.x = s;
      lever.rotation.z = Math.asin(s / LB);
    };
    pose();
    showGear();

    const objects = new Map<string, THREE.Object3D>([
      ['casing', caseFront],
      ['input', inputG],
      ['first', gear1G],
      ['second', gear2G],
      ['selector', collarG],
      ['fork', forkG],
      ['bearings', bearings],
      ['output', outG],
    ]);
    return {
      objects,
      canRun: true,
      parts: [
        {
          id: 'input',
          name: l('Input shaft', 'Eje de entrada'),
          desc: l('Turns at engine speed. Both of its gears are fixed to it, so they always spin with it.', 'Gira a la velocidad del motor. Sus dos engranajes están fijos a él, así que siempre giran juntos.'),
          law: 2,
        },
        {
          id: 'first',
          name: l('1st gear: 14 → 42 teeth', '1.ª marcha: 14 → 42 dientes'),
          desc: l('Small drives big: three turns in, one turn out. Three times the torque, for pulling away and climbing.', 'Chico mueve a grande: tres vueltas entran, una sale. Tres veces el torque, para arrancar y subir cuestas.'),
          law: 2,
        },
        {
          id: 'second',
          name: l('2nd gear: 24 → 32 teeth', '2.ª marcha: 24 → 32 dientes'),
          desc: l('Almost the same size: 1.33 turns in, one out. Less torque, more speed once you are moving.', 'Casi del mismo tamaño: 1,33 vueltas entran, una sale. Menos torque y más velocidad una vez en movimiento.'),
          law: 2,
        },
        {
          id: 'selector',
          name: l('Selector collar (dog clutch)', 'Collar selector (embrague de garras)'),
          desc: l(
            'Splined to the output shaft, so it always turns with it. Slide it into a gear and its dogs lock that gear to the shaft. Real gearboxes add a small friction cone (a synchro) that matches the speeds first, because spinning things fight change.',
            'Va estriado al eje de salida, así que siempre gira con él. Deslízalo hacia un engranaje y sus garras lo bloquean al eje. Las cajas reales añaden un pequeño cono de fricción (sincronizador) que iguala antes las velocidades, porque lo que gira se resiste al cambio.',
          ),
          law: 8,
        },
        {
          id: 'fork',
          name: l('Fork and gear lever', 'Horquilla y palanca de cambios'),
          desc: l('A lever: a long, easy throw at the knob becomes a short, firm slide of the collar.', 'Una palanca: un recorrido largo y suave en el pomo se convierte en un deslizamiento corto y firme del collar.'),
          law: 1,
        },
        {
          id: 'bearings',
          name: l('Ball bearings', 'Rodamientos de bolas'),
          desc: l('Balls roll instead of surfaces sliding: the shafts spin with little friction and stay exactly in line.', 'Las bolas ruedan en vez de deslizar superficies: los ejes giran con poca fricción y se mantienen alineados.'),
          law: 6,
        },
        {
          id: 'output',
          name: l('Output shaft', 'Eje de salida'),
          desc: l('Takes the drive on to the wheels. Its speed depends on which gear the collar has locked to it.', 'Lleva la fuerza hacia las ruedas. Su velocidad depende del engranaje que el collar haya bloqueado.'),
          law: 2,
        },
        {
          id: 'casing',
          name: l('Casing', 'Carcasa'),
          desc: l('A stiff cast box holding the shafts exactly the right distance apart. If it flexed, the teeth would mesh badly and chip, so it is thick and ribbed.', 'Una caja fundida y rígida que mantiene los ejes a la distancia justa. Si se flexionara, los dientes engranarían mal y se astillarían; por eso es gruesa y con nervios.'),
          law: 4,
        },
      ],
      setExplode(v) {
        ex.set(v);
      },
      update(dt, running) {
        if (!running) return;
        t += dt;
        psi += W_IN * dt;
        // 0–2.6 s 1st, 2.6–3.2 shift up, 3.2–5.8 2nd, 5.8–6.4 shift down
        const c = t % 6.4;
        const target = c < 2.6 ? -ENGAGE : c < 3.2 ? -ENGAGE + ((c - 2.6) / 0.6) * 2 * ENGAGE : c < 5.8 ? ENGAGE : ENGAGE - ((c - 5.8) / 0.6) * 2 * ENGAGE;
        s = target;
        const prev = engaged;
        engaged = s <= -ENGAGE + 1e-3 ? 1 : s >= ENGAGE - 1e-3 ? 2 : 0;
        const want = engaged === 1 ? W_IN / RATIO1 : engaged === 2 ? W_IN / RATIO2 : wOut;
        // synchro: speeds blend while shifting
        wOut += (want - wOut) * Math.min(1, dt * 6);
        phiOut -= wOut * dt;
        if (prev !== engaged) showGear();
        pose();
      },
    };
  },
};

export default mod;
