import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { Exploder, MAT, box, cyl, std, tag } from '../../three/kit';
import type { HallModule } from '../types';

const YC = 0.42; // bearing centre height
const RP = 0.175; // pitch radius (ball centres)
const RB = 0.055; // ball radius
const RG = RB * 1.04; // groove radius
const HW = 0.07; // half width
const R_OUT = 0.25;
const R_OUT_IN = 0.218;
const R_IN_OUT = 0.132;
const R_BORE = 0.1;
const N_BALLS = 9;

/** A ring from a cross-section in (radius, z), turned around the Z axis. */
function ring(profile: [number, number][], mat: THREE.Material): THREE.Mesh {
  const g = new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(r, z)),
    64,
  );
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}

/** Groove arc points on the circle of radius RG around (RP, 0), from angle a0 to a1. */
function groove(a0: number, a1: number, n = 10): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i <= n; i++) {
    const t = a0 + ((a1 - a0) * i) / n;
    out.push([RP + RG * Math.cos(t), RG * Math.sin(t)]);
  }
  return out;
}

const mod: HallModule = {
  title: l('Ball bearing', 'Rodamiento de bolas'),
  blurb: l(
    'The part that lets us fight friction where things move. Balls roll between two hardened rings instead of sliding, so the shaft turns with about a hundredth of the friction. Run it to watch the balls roll.',
    'La pieza que nos deja combatir la fricción donde algo se mueve. Las bolas ruedan entre dos anillos endurecidos en vez de deslizarse, así que el eje gira con cerca de la centésima parte de la fricción. Hazlo funcionar para ver rodar las bolas.',
  ),
  stageOpts: {
    camPos: [0.8, 0.78, 1.05],
    target: [0, 0.38, 0.02],
    fov: 38,
    fit: [1.2, 0.8],
    orbit: { minPolar: 0.3, maxPolar: 1.55, minDist: 0.5, maxDist: 4 },
  },

  build(stage) {
    const scene = stage.scene;
    const bearing = new THREE.Group();
    bearing.position.y = YC;
    scene.add(bearing);
    const ex = new Exploder();

    // ---- stand ----
    const standMat = MAT.iron();
    for (const z of [-0.44, 0.44]) {
      const ped = box(0.16, YC - 0.1, 0.07, standMat, 0.01);
      ped.position.set(0, (YC - 0.1) / 2, z);
      const vee = box(0.12, 0.05, 0.07, standMat, 0.008);
      vee.position.set(0, YC - 0.12, z);
      scene.add(ped, vee);
    }
    const plinth = box(0.5, 0.03, 1.08, std(0x2a3038, { rough: 0.7 }), 0.01);
    plinth.position.y = 0.015;
    scene.add(plinth);

    // ---- shaft ----
    const shaft = new THREE.Group();
    bearing.add(shaft);
    const rod = cyl(R_BORE - 0.002, R_BORE - 0.002, 1.0, MAT.steel(), 28);
    rod.rotation.x = Math.PI / 2;
    const key = box(0.03, 0.016, 0.16, MAT.steelDark());
    key.position.set(0, R_BORE + 0.004, 0.36);
    shaft.add(rod, key);

    // ---- inner race (turns with the shaft) ----
    const raceMat = std(0xc7cfd8, { metal: 0.9, rough: 0.18, side: THREE.DoubleSide });
    const a = Math.acos((R_OUT_IN - RP) / RG);
    const inner = new THREE.Group();
    bearing.add(inner);
    const innerRing = ring(
      [
        [R_BORE, -HW],
        [R_BORE, HW],
        [R_IN_OUT - 0.004, HW],
        [R_IN_OUT, HW - 0.004],
        ...groove(Math.PI - a, Math.PI + a),
        [R_IN_OUT, -HW + 0.004],
        [R_IN_OUT - 0.004, -HW],
        [R_BORE, -HW],
      ],
      raceMat,
    );
    const dot = cyl(0.008, 0.008, 0.004, std(0xff4d4d, { rough: 0.5 }), 10);
    dot.rotation.x = Math.PI / 2;
    dot.position.set(0, (R_BORE + R_IN_OUT) / 2, HW + 0.001);
    inner.add(innerRing, dot);

    // ---- outer race (stays still) ----
    const outer = ring(
      [
        [R_OUT, -HW],
        [R_OUT, HW],
        [R_OUT_IN + 0.004, HW],
        [R_OUT_IN, HW - 0.004],
        ...groove(a, -a),
        [R_OUT_IN, -HW + 0.004],
        [R_OUT_IN + 0.004, -HW],
        [R_OUT, -HW],
      ],
      raceMat,
    );
    bearing.add(outer);
    ex.add(outer, [0, 0, -1], 0.2);

    // ---- balls and cage (orbit at about 40% of the shaft speed) ----
    const orbit = new THREE.Group();
    bearing.add(orbit);
    const balls = new THREE.Group();
    orbit.add(balls);
    const ballMat = std(0xe3e8ee, { metal: 0.95, rough: 0.08 });
    for (let i = 0; i < N_BALLS; i++) {
      const t = (i / N_BALLS) * Math.PI * 2;
      const b = new THREE.Mesh(new THREE.SphereGeometry(RB, 24, 16), ballMat);
      b.position.set(Math.cos(t) * RP, Math.sin(t) * RP, 0);
      balls.add(b);
      ex.add(b, [Math.cos(t) * 0.55, Math.sin(t) * 0.55, 1], 0.24);
    }
    const cageMat = std(0xc9a227, { metal: 0.75, rough: 0.35, side: THREE.DoubleSide });
    const cage = ring(
      [
        [RP - 0.007, -0.028],
        [RP - 0.007, 0.028],
        [RP + 0.007, 0.028],
        [RP + 0.007, -0.028],
        [RP - 0.007, -0.028],
      ],
      cageMat,
    );
    orbit.add(cage);
    ex.add(cage, [0, 0, 1], 0.38);

    // ---- seals ----
    const seals = new THREE.Group();
    bearing.add(seals);
    const sealMat = std(0xd5452b, { rough: 0.75, side: THREE.DoubleSide });
    for (const sgn of [1, -1]) {
      const s = new THREE.Mesh(new THREE.RingGeometry(R_IN_OUT + 0.002, R_OUT_IN + 0.004, 48, 1), sealMat);
      s.position.z = sgn * (HW - 0.008);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(R_IN_OUT + 0.006, 0.004, 6, 48), sealMat);
      lip.position.z = sgn * (HW - 0.006);
      const g = new THREE.Group();
      g.add(s, lip);
      seals.add(g);
      ex.add(g, [0, 0, sgn], 0.5);
    }

    // ---- run ----
    const st = tag('', 'yellow');
    let stOn = false;
    stage.addLabel(st, () => new THREE.Vector3(0, YC + R_OUT + 0.12, 0), { visible: () => stOn });
    let ang = 0;
    let w = 0;

    const objects = new Map<string, THREE.Object3D>([
      ['outer', outer],
      ['inner', inner],
      ['balls', balls],
      ['cage', cage],
      ['seals', seals],
      ['shaft', shaft],
    ]);
    return {
      objects,
      canRun: true,
      parts: [
        {
          id: 'balls',
          name: l('Balls', 'Bolas'),
          desc: l(
            'Rolling instead of sliding. Rolling friction is roughly a hundred times smaller than sliding friction: that’s the whole trick of a bearing.',
            'Rodar en vez de deslizar. La fricción al rodar es unas cien veces menor que al deslizar: ese es todo el truco de un rodamiento.',
          ),
          law: 6,
        },
        {
          id: 'outer',
          name: l('Outer race', 'Anillo exterior'),
          desc: l(
            'Hardened steel with a polished groove. Each ball presses on a tiny spot, so the stress there is huge: old bearings die of fatigue, as little flakes break out of the groove.',
            'Acero endurecido con una ranura pulida. Cada bola aprieta un punto diminuto, así que el esfuerzo ahí es enorme: los rodamientos viejos mueren por fatiga, cuando saltan escamitas de la ranura.',
          ),
          law: 5,
        },
        {
          id: 'inner',
          name: l('Inner race', 'Anillo interior'),
          desc: l(
            'Grips the shaft and turns with it. Fitters heat it first: it grows, slides onto the shaft, then shrinks to a tight grip as it cools.',
            'Agarra el eje y gira con él. Los mecánicos primero lo calientan: crece, entra en el eje y al enfriarse se encoge y aprieta fuerte.',
          ),
          law: 9,
        },
        {
          id: 'cage',
          name: l('Cage', 'Jaula'),
          desc: l(
            'Keeps the balls evenly spaced so they never rub against each other, which would be sliding again.',
            'Mantiene las bolas separadas por igual para que nunca se rocen entre sí, que sería volver a deslizar.',
          ),
          law: 6,
        },
        {
          id: 'seals',
          name: l('Seals', 'Sellos'),
          desc: l(
            'Keep the grease in and the grit out. A single grain of sand turns rolling into grinding.',
            'Mantienen la grasa adentro y la suciedad afuera. Un solo grano de arena convierte el rodar en moler.',
          ),
          law: 6,
        },
        {
          id: 'shaft',
          name: l('Shaft', 'Eje'),
          desc: l(
            'Carries the load. With a bearing near each end it bends less, and it turns freely instead of rubbing in a hole.',
            'Lleva la carga. Con un rodamiento cerca de cada extremo se dobla menos, y gira libre en vez de rozar dentro de un agujero.',
          ),
          law: 4,
        },
      ],
      setExplode(v) {
        ex.set(v);
      },
      update(dt, running) {
        w += ((running ? 4 : 0) - w) * Math.min(1, dt * 2.5);
        if (w < 0.01 && !running) {
          w = 0;
          stOn = false;
          return;
        }
        ang += w * dt;
        shaft.rotation.z = ang;
        inner.rotation.z = ang;
        // a ball rolls between a turning and a still ring: its centre goes round at about 40% of the shaft speed
        orbit.rotation.z = ang * 0.4;
        stOn = running;
        st.textContent = `${tr(l('Shaft', 'Eje'))} ${num((w / (Math.PI * 2)) * 60)} rpm · ${tr(l('balls orbit at 40%', 'las bolas giran al 40%'))}`;
      },
    };
  },
};

export default mod;
