import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { buildCar } from '../../three/car';
import { MAT, box, cyl, highlight, own, std, tag } from '../../three/kit';
import { anim, ease } from '../common';
import type { FixDef, FixState } from '../types';

const V0 = 50 / 3.6; // m/s
const GOAL_M = 16; // the crossing is this far ahead when you brake
const A_GOOD = 7.4; // m/s², a healthy hatchback on dry road
const A_AIR = 3.6; // the pedal bottoms out on a squashed bubble before full pressure

function brakes(s: FixState) {
  const air = s.bleed !== 'done';
  let a = air ? A_AIR : A_GOOD;
  if (s.discs === 'big') a = Math.min(8.6, a * 1.12); // a longer lever on the same clamp
  const dist = (V0 * V0) / (2 * a);
  const travel = air ? 0.85 : 0.32; // fraction of the way to the floor
  return { air, a, dist, travel, g: a / 9.81 };
}

const def: FixDef = {
  title: l('The spongy brake pedal', 'El pedal de freno esponjoso'),
  machine: l('Hatchback, hydraulic brakes', 'Hatchback con frenos hidráulicos'),
  who: l('Marta, owner', 'Marta, dueña'),
  symptom: l(
    'The brake pedal feels soft, like stepping on a sponge. It sinks a long way before the car slows, and if I pump it twice it gets a bit firmer. My cousin says the pads are worn out. The parts shop says I need bigger discs.',
    'El pedal del freno se siente blando, como pisar una esponja. Se hunde mucho antes de que el auto frene, y si lo bombeo dos veces se pone un poco más firme. Mi primo dice que las pastillas están gastadas. En la tienda de repuestos me dicen que necesito discos más grandes.',
  ),
  lesson: l(
    'When you’re stuck, ask someone who hasn’t been staring at the problem, and describe what happens, not what you think the cause is. You had already been handed two theories; a fresh pair of eyes isn’t stuck on either of them.',
    'Cuando te atasques, pregunta a alguien que no haya estado mirando el problema, y cuéntale qué pasa, no cuál crees que es la causa. Ya te habían dado dos teorías; unos ojos nuevos no están atados a ninguna.',
  ),
  system: l(
    'Your foot pushes a small piston in the master cylinder. That squeezes brake fluid through steel lines and rubber hoses to a bigger piston in each wheel’s caliper, which clamps the pads onto the disc. Brake fluid is a liquid: it barely squashes, so the pressure rises everywhere at once and the pedal feels firm after a short travel. A healthy car stops from 50 km/h in about 13 m.',
    'Tu pie empuja un pistón chico en la bomba de freno. Eso empuja líquido de frenos por tubos de acero y mangueras de goma hasta un pistón más grande en la pinza de cada rueda, que aprieta las pastillas contra el disco. El líquido de frenos es un líquido: casi no se comprime, así que la presión sube en todas partes a la vez y el pedal se siente firme tras un recorrido corto. Un auto sano frena desde 50 km/h en unos 13 m.',
  ),
  parts: [
    {
      id: 'pedal',
      name: l('Brake pedal', 'Pedal de freno'),
      reading: (s) =>
        s.bleed === 'done'
          ? l('Firm. It stops about a third of the way down and stays there.', 'Firme. Se detiene a un tercio del recorrido y ahí se queda.')
          : l(
              'Soft from the very start. It sinks 85% of the way to the floor before it bites. Pump it twice quickly and it rises a little, then sinks back.',
              'Blando desde el principio. Se hunde el 85% del recorrido antes de morder. Si lo bombeas dos veces rápido sube un poco, y luego vuelve a hundirse.',
            ),
    },
    {
      id: 'master',
      name: l('Master cylinder and fluid', 'Bomba de freno y líquido'),
      reading: (s) =>
        s.fluid === 'top'
          ? l('Topped up a hair above MAX. It was already full: the bottle barely went down.', 'Rellenado apenas sobre MAX. Ya estaba lleno: la botella casi no bajó.')
          : l('Fluid clean and amber, right at the MAX line. No wet spots around the master cylinder.', 'Líquido limpio y ámbar, justo en la marca MAX. Sin manchas húmedas alrededor de la bomba.'),
    },
    {
      id: 'pads',
      name: l('Pads and calipers', 'Pastillas y pinzas'),
      reading: (s) =>
        s.pads === 'new'
          ? l('Brand-new 10 mm pads on all four wheels.', 'Pastillas nuevas de 10 mm en las cuatro ruedas.')
          : l(
              'Front pads 7 mm thick, rear 6 mm. New ones are 10 mm, and you replace them at 3 mm: plenty left. The caliper pistons slide freely.',
              'Pastillas delanteras de 7 mm, traseras de 6 mm. Las nuevas miden 10 mm y se cambian a los 3 mm: queda bastante. Los pistones de las pinzas se deslizan libres.',
            ),
    },
    {
      id: 'discs',
      name: l('Discs', 'Discos'),
      reading: (s) =>
        s.discs === 'big'
          ? l('Bigger 300 mm discs and the brackets to fit them.', 'Discos más grandes de 300 mm con sus soportes.')
          : l('Smooth, no grooves or blue heat marks, thickness within spec.', 'Lisos, sin surcos ni marcas azules de calor, espesor dentro de especificación.'),
    },
    {
      id: 'hoseFL',
      name: l('Front-left brake hose', 'Manguera de freno delantera izquierda'),
      reading: (s) =>
        s.bleed === 'done'
          ? l('Bled: fluid came out of the bleed screw with bubbles at first, then clear and solid. Screw tightened.', 'Purgada: el líquido salió por el tornillo de purga con burbujas al principio, luego limpio y sin aire. Tornillo apretado.')
          : l(
              'Shiny and new: the receipt in the glovebox says it was fitted last week, after the old one cracked. The bleed screw on that caliper is still clean and dry. Nobody has opened it.',
              'Brillante y nueva: el recibo de la guantera dice que se puso la semana pasada, cuando la vieja se agrietó. El tornillo de purga de esa pinza sigue limpio y seco. Nadie lo ha abierto.',
            ),
    },
    {
      id: 'lines',
      name: l('Other lines and hoses', 'Otros tubos y mangueras'),
      reading: () =>
        l('Steel lines dry, no rust. The other three hoses are old but dry, with no cracks or bulges.', 'Tubos de acero secos, sin óxido. Las otras tres mangueras son viejas pero están secas, sin grietas ni bultos.'),
    },
  ],
  changes: [
    {
      id: 'pads',
      part: 'pads',
      label: l('Brake pads', 'Pastillas'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaban') },
        { v: 'new', label: l('Fit new pads all round', 'Poner pastillas nuevas en todas') },
      ],
    },
    {
      id: 'discs',
      part: 'discs',
      label: l('Discs', 'Discos'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaban') },
        { v: 'big', label: l('Fit bigger discs', 'Poner discos más grandes') },
      ],
    },
    {
      id: 'fluid',
      part: 'master',
      label: l('Brake fluid', 'Líquido de frenos'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaba') },
        { v: 'top', label: l('Top it up', 'Rellenarlo') },
      ],
    },
    {
      id: 'bleed',
      part: 'lines',
      label: l('Bleed the brakes', 'Purgar los frenos'),
      options: [
        { v: 'asis', label: l('Not bled', 'Sin purgar') },
        { v: 'done', label: l('Bleed all four: push fluid through until no bubbles come out', 'Purgar las cuatro: empujar líquido hasta que no salgan burbujas') },
      ],
    },
  ],
  hyps: [
    { id: 'pads', text: l('The pads are worn out', 'Las pastillas están gastadas') },
    { id: 'discs', text: l('The discs are too small for the car', 'Los discos son muy chicos para el auto') },
    { id: 'fluid', text: l('The fluid is low or leaking', 'Falta líquido o hay una fuga') },
    { id: 'air', text: l('There is air in the brake fluid', 'Hay aire en el líquido de frenos'), correct: true },
  ],
  initial: { pads: 'asis', discs: 'asis', fluid: 'asis', bleed: 'asis' },
  tests: [
    { id: 'stop', label: l('Emergency stop from 50 km/h', 'Frenada de emergencia desde 50 km/h') },
    { id: 'pedal', label: l('Measure pedal travel, engine off', 'Medir el recorrido del pedal, motor apagado'), probe: true },
    { id: 'hold', label: l('Leak check: hold the pedal down for 30 s', 'Prueba de fugas: mantener el pedal pisado 30 s'), probe: true },
  ],
  goal: 'stop',
  test(s, id) {
    const b = brakes(s);
    const pct = `${num(b.travel * 100)}%`;
    if (id === 'pedal') {
      const pass = !b.air;
      return {
        pass,
        headline: pass
          ? l(`The pedal goes ${pct} of the way down and stops, firm. That’s normal.`, `El pedal baja el ${pct} del recorrido y se detiene, firme. Eso es normal.`)
          : l(
              `The pedal sinks ${pct} of the way to the floor before it gets hard, and it feels springy on the way: something in there is squashing before the fluid moves.`,
              `El pedal se hunde el ${pct} del recorrido antes de endurecerse, y se siente elástico por el camino: algo ahí dentro se aplasta antes de que se mueva el líquido.`,
            ),
        metrics: [
          { label: l('Pedal travel', 'Recorrido del pedal'), value: pct, state: pass ? 'ok' : 'bad' },
          { label: l('Normal', 'Normal'), value: tr(l('about 30%', 'cerca de 30%')) },
        ],
      };
    }
    if (id === 'hold') {
      return {
        pass: true,
        headline: l(
          'Held hard for 30 s, the pedal stays exactly where it stopped. No fluid is escaping anywhere: if it were leaking, the pedal would creep to the floor.',
          'Pisado fuerte durante 30 s, el pedal se queda justo donde se detuvo. No se escapa líquido por ningún lado: si hubiera una fuga, el pedal bajaría poco a poco hasta el piso.',
        ),
        metrics: [
          { label: l('Pedal creep in 30 s', 'Descenso en 30 s'), value: '0 mm', state: 'ok' },
          { label: l('Fluid level', 'Nivel de líquido'), value: 'MAX', state: 'ok' },
        ],
      };
    }
    const pass = b.dist < GOAL_M;
    const past = b.dist - GOAL_M;
    return {
      pass,
      headline: pass
        ? l(`Stopped in ${num(b.dist, 1)} m, well before the crossing. The pedal is firm a third of the way down.`, `Se detuvo en ${num(b.dist, 1)} m, bien antes del cruce. El pedal está firme a un tercio del recorrido.`)
        : s.discs === 'big'
          ? l(
              `${num(b.dist, 1)} m: the bigger discs help a little, but the pedal still sinks most of the way before anything happens. It stopped ${num(past, 1)} m past the crossing.`,
              `${num(b.dist, 1)} m: los discos más grandes ayudan un poco, pero el pedal sigue hundiéndose casi todo antes de que pase algo. Se detuvo ${num(past, 1)} m después del cruce.`,
            )
          : l(
              `${num(b.dist, 1)} m to stop, about twice what it should take. The pedal sank most of the way before the brakes bit, and the car rolled ${num(past, 1)} m past the crossing.`,
              `${num(b.dist, 1)} m para detenerse, casi el doble de lo que debería. El pedal se hundió casi todo antes de que mordieran los frenos, y el auto pasó ${num(past, 1)} m más allá del cruce.`,
            ),
      metrics: [
        { label: l('Stopping distance', 'Distancia de frenado'), value: `${num(b.dist, 1)} m`, state: pass ? 'ok' : 'bad' },
        { label: l('Crossing at', 'Cruce a'), value: `${GOAL_M} m` },
        { label: l('Pedal travel', 'Recorrido del pedal'), value: pct, state: b.air ? 'bad' : 'ok' },
        { label: l('Braking', 'Frenado'), value: `${num(b.g, 2)} g` },
      ],
    };
  },
  debrief(s) {
    const a = brakes(def.initial);
    const b = brakes(s);
    const extraEn: string[] = [];
    const extraEs: string[] = [];
    if (s.pads === 'new') {
      extraEn.push('The new pads were money spent on a part that was fine.');
      extraEs.push('Las pastillas nuevas fueron dinero gastado en una pieza que estaba bien.');
    }
    if (s.discs === 'big') {
      extraEn.push('Bigger discs only help the clamp; they never touched what was eating the push.');
      extraEs.push('Los discos más grandes solo mejoran el apriete; nunca tocaron lo que se comía el empuje.');
    }
    return l(
      `Rosa asked for symptoms, not theories, and then asked what was last done to the brakes. The front-left hose had been replaced and nobody bled the system afterwards, so air got in. Brake fluid is a liquid: push it and the pressure rises everywhere at once, the same in every line (Law 7). Air is a gas: push it and it squashes first. Most of the pedal travel went into squeezing the bubble instead of the pads, so the brakes bit late and weakly: ${num(a.dist, 1)} m from 50 km/h. Bleeding pushed the air out: a firm pedal at a third of its travel, and ${num(b.dist, 1)} m. ${extraEn.join(' ')}`.trim(),
      `Rosa pidió síntomas, no teorías, y luego preguntó qué fue lo último que se le hizo a los frenos. Habían cambiado la manguera delantera izquierda y nadie purgó el sistema después, así que entró aire. El líquido de frenos es un líquido: lo empujas y la presión sube en todas partes a la vez, igual en cada tubo (Ley 7). El aire es un gas: lo empujas y primero se aplasta. Casi todo el recorrido del pedal se iba en apretar la burbuja en vez de las pastillas, así que los frenos mordían tarde y débil: ${num(a.dist, 1)} m desde 50 km/h. Purgar sacó el aire: pedal firme a un tercio del recorrido, y ${num(b.dist, 1)} m. ${extraEs.join(' ')}`.trim(),
    );
  },
  freshView: {
    who: l('Rosa, the retired mechanic next door', 'Rosa, la mecánica jubilada de al lado'),
    says: l(
      'Don’t tell me what your cousin thinks, tell me what the pedal does. Soft, sinks, firmer if you pump it twice? Something in that fluid is squashing, and fluid doesn’t squash. So, what was the last thing anybody did to these brakes?',
      'No me digas qué piensa tu primo, dime qué hace el pedal. ¿Blando, se hunde, más firme si lo bombeas dos veces? Algo en ese líquido se está aplastando, y el líquido no se aplasta. A ver, ¿qué fue lo último que alguien le hizo a estos frenos?',
    ),
  },
  stageOpts: {
    camPos: [3.4, 1.7, 4.7],
    target: [1.0, 0.55, 0.1],
    fov: 36,
    fit: [5.2, 1.8],
    floor: false,
    orbit: { minPolar: 0.3, maxPolar: 1.5, minDist: 1.5, maxDist: 30 },
  },

  build(stage, pick) {
    const scene = stage.scene;
    // a long road: push the haze out so the crossing 16 m ahead stays clear
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      fog.near = 40;
      fog.far = 120;
    }

    // ---------------- road (a treadmill: it scrolls under the car) ----------------
    const ROAD_W = 7.4;
    const road = box(90, 0.04, ROAD_W, own(std(0x30363f, { rough: 0.95 })));
    road.position.set(0, -0.02, 1.75);
    scene.add(road);
    const paintMat = std(0xe4e0cf, { rough: 0.8 });
    const dashes: THREE.Mesh[] = [];
    for (let i = 0; i < 15; i++) {
      const d = box(3, 0.006, 0.13, paintMat);
      d.position.set(-45 + i * 6, 0.003, 1.75);
      scene.add(d);
      dashes.push(d);
    }
    const edge = box(90, 0.006, 0.12, paintMat);
    edge.position.set(0, 0.003, -1.85);
    scene.add(edge);
    const crossing = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const st = box(3, 0.007, 0.5, paintMat);
      st.position.set(0, 0.004, -1.45 + i * 1.0);
      crossing.add(st);
    }
    scene.add(crossing);
    const BUMPER = 2.06;
    let travelled = 0;
    const scroll = (dx: number) => {
      travelled += dx;
      dashes.forEach((d, i) => {
        let xx = (i * 6 - travelled) % 90;
        if (xx < 0) xx += 90;
        d.position.x = xx - 45;
      });
    };
    let crossAt = 99;
    const placeCrossing = () => {
      crossing.position.x = BUMPER + crossAt + 1.5;
      crossing.visible = crossing.position.x < 44 && crossing.position.x > -44;
    };

    // ---------------- car ----------------
    const car = buildCar(0x2f6fb3);
    scene.add(car.group);
    const WR = car.wheelR;
    const XF = car.wheelbase / 2;
    const ZW = car.track / 2;

    // ---------------- brake system ----------------
    const brakeG = new THREE.Group();
    car.body.add(brakeG); // dives with the body
    const lineMat = own(std(0xc98a4b, { metal: 0.6, rough: 0.35, emissive: 0xff7a1a, emissiveI: 0 }));
    const hoseMat = own(std(0x1b1e22, { metal: 0.1, rough: 0.7, emissive: 0xff7a1a, emissiveI: 0 }));
    const newHoseMat = own(std(0x111316, { metal: 0.3, rough: 0.2, emissive: 0xff7a1a, emissiveI: 0 }));
    const tube = (pts: [number, number, number][], r: number, mat: THREE.Material) => {
      const curve = new THREE.CatmullRomCurve3(
        pts.map((p) => new THREE.Vector3(...p)),
        false,
        'centripetal',
      );
      const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(12, pts.length * 10), r, 6, false), mat);
      brakeG.add(m);
      return { m, curve };
    };

    // pedal (left-hand drive: the driver sits on the +z side)
    const ZD = 0.36;
    const pedal = new THREE.Group();
    pedal.position.set(0.92, 0.78, ZD);
    // the arm hangs from a pivot under the dash, down and back towards the driver
    const arm = box(0.03, 0.42, 0.02, MAT.steelDark());
    arm.geometry.translate(0, -0.21, 0);
    arm.rotation.z = -0.42;
    const pad = box(0.04, 0.1, 0.09, MAT.rubber(), 0.01);
    pad.position.set(-0.18, -0.39, 0);
    pad.rotation.z = -0.42;
    pedal.add(arm, pad);
    brakeG.add(pedal);
    const pushrod = cyl(0.008, 0.008, 0.18, MAT.steel(), 8);
    pushrod.rotation.z = Math.PI / 2;
    pushrod.position.set(1.0, 0.8, ZD);
    brakeG.add(pushrod);

    // booster, master cylinder and reservoir
    const master = new THREE.Group();
    brakeG.add(master);
    const booster = cyl(0.12, 0.12, 0.13, std(0x2a2e34, { metal: 0.5, rough: 0.45 }), 24);
    booster.rotation.z = Math.PI / 2;
    booster.position.set(1.12, 0.82, ZD);
    const mc = cyl(0.035, 0.035, 0.24, std(0x9aa3ad, { metal: 0.7, rough: 0.35 }), 14);
    mc.rotation.z = Math.PI / 2;
    mc.position.set(1.3, 0.82, ZD);
    const resv = box(0.13, 0.09, 0.1, std(0xf0ead8, { rough: 0.4, opacity: 0.55 }), 0.015);
    resv.position.set(1.3, 0.905, ZD);
    const fluidIn = box(0.115, 0.06, 0.085, std(0xd9a441, { rough: 0.3 }));
    fluidIn.position.set(1.3, 0.892, ZD);
    const capR = cyl(0.025, 0.025, 0.02, std(0xf2c230, { rough: 0.5 }), 12);
    capR.position.set(1.3, 0.96, ZD);
    master.add(booster, mc, resv, fluidIn, capR);

    // calipers and discs
    const discMat = std(0xa9b1ba, { metal: 0.85, rough: 0.3 });
    const calMat = std(0xe0b02a, { metal: 0.4, rough: 0.4 });
    const pads: THREE.Object3D[] = [];
    const discs: THREE.Mesh[] = [];
    const wheelsAt: [number, number][] = [
      [XF, ZW],
      [XF, -ZW],
      [-XF, ZW],
      [-XF, -ZW],
    ];
    const ZC = ZW - 0.13; // inboard of the tyre
    const calPos: THREE.Vector3[] = [];
    wheelsAt.forEach(([x, z]) => {
      const sz = Math.sign(z);
      const d = cyl(0.16, 0.16, 0.024, discMat, 28);
      d.rotation.x = Math.PI / 2;
      d.position.set(x, WR, sz * ZC);
      car.group.add(d); // the discs stay with the wheels, not the body
      discs.push(d);
      const c = box(0.11, 0.1, 0.075, calMat, 0.015);
      c.position.set(x - 0.1, WR + 0.11, sz * ZC);
      c.rotation.z = 0.7;
      car.group.add(c);
      pads.push(c);
      calPos.push(c.position.clone().add(new THREE.Vector3(0.02, 0.05, 0)));
    });

    // lines: master cylinder → each caliper
    const MO: [number, number, number] = [1.44, 0.8, ZD];
    const lines: THREE.Mesh[] = [];
    const hoses: THREE.Mesh[] = [];
    const cp = (i: number): [number, number, number] => [calPos[i].x, calPos[i].y, calPos[i].z];
    const LR = 0.016;
    lines.push(tube([MO, [1.52, 0.66, 0.42], [1.42, 0.5, 0.42], [1.22, 0.5, 0.42]], LR, lineMat).m);
    lines.push(tube([MO, [1.55, 0.72, 0.1], [1.48, 0.55, -0.3], [1.22, 0.5, -0.42]], LR, lineMat).m);
    lines.push(tube([MO, [1.5, 0.62, 0.22], [1.2, 0.2, 0.12], [0, 0.17, 0.1], [-1.0, 0.2, 0.05], [-1.12, 0.24, 0.0]], LR, lineMat).m);
    lines.push(tube([[-1.12, 0.24, 0.0], [-1.2, 0.36, 0.25], [-1.2, 0.42, 0.42]], LR, lineMat).m);
    lines.push(tube([[-1.12, 0.24, 0.0], [-1.2, 0.36, -0.25], [-1.2, 0.42, -0.42]], LR, lineMat).m);
    const flHose = tube([[1.22, 0.5, 0.42], [1.17, 0.56, 0.5], cp(0)], 0.024, newHoseMat);
    hoses.push(flHose.m);
    hoses.push(tube([[1.22, 0.5, -0.42], [1.17, 0.56, -0.5], cp(1)], 0.022, hoseMat).m);
    hoses.push(tube([[-1.2, 0.42, 0.42], [-1.24, 0.5, 0.5], cp(2)], 0.022, hoseMat).m);
    hoses.push(tube([[-1.2, 0.42, -0.42], [-1.24, 0.5, -0.5], cp(3)], 0.022, hoseMat).m);
    // the discs and calipers are on car.group, the lines on the body: keep the hose ends on the calipers
    // (the body dives a few cm at most, the hoses flex, like real ones)

    // air bubbles trapped at the high point of the new hose and the caliper
    const bubbleMat = std(0xffffff, { metal: 0, rough: 0.2, emissive: 0xcfe8ff, emissiveI: 0.5 });
    const bubbles: THREE.Mesh[] = [];
    const bubR = [0.03, 0.025, 0.034, 0.028];
    [0.25, 0.5, 0.75, 0.97].forEach((t, i) => {
      const b = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), bubbleMat);
      b.position.copy(flHose.curve.getPoint(t));
      b.scale.setScalar(bubR[i]);
      brakeG.add(b);
      bubbles.push(b);
    });

    // ---------------- x-ray (see the brakes through the body) ----------------
    const ghostBody = own(std(0x9fd2ff, { metal: 0, rough: 0.2, opacity: 0.1 }));
    ghostBody.depthWrite = false;
    const ghostWheel = own(std(0x202429, { metal: 0, rough: 0.9, opacity: 0.22 }));
    ghostWheel.depthWrite = false;
    const saved = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    const isBrake = (o: THREE.Object3D) => {
      for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === brakeG) return true;
      return pads.includes(o) || discs.includes(o as THREE.Mesh);
    };
    let xray = false;
    function setXray(on: boolean) {
      if (on === xray) return;
      xray = on;
      if (on) {
        car.group.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh || isBrake(m)) return;
          saved.set(m, m.material);
          m.material = car.wheels.some((w) => w === m.parent) ? ghostWheel : ghostBody;
        });
      } else {
        saved.forEach((mat, m) => (m.material = mat));
        saved.clear();
      }
      stage.invalidate(60);
    }

    // ---------------- labels ----------------
    const runTag = tag('', '');
    let runOn = false;
    stage.addLabel(runTag, () => new THREE.Vector3(1.2, 1.9, 0), { visible: () => runOn });
    const crossTag = tag(tr(l('crossing', 'cruce')), 'hint');
    stage.addLabel(crossTag, () => new THREE.Vector3(crossing.position.x, 0.3, -1.0), { visible: () => wide && crossing.visible && Math.abs(crossing.position.x) < 30 });
    const pedalTag = tag('', '');
    let pedalOn = false;
    stage.addLabel(pedalTag, () => new THREE.Vector3(0.7, 1.25, ZD), { visible: () => pedalOn });

    // ---------------- picking ----------------
    const parts = new Map<string, THREE.Object3D[]>([
      ['pedal', [pedal]],
      ['master', [master]],
      ['pads', pads],
      ['discs', discs],
      ['hoseFL', [flHose.m]],
      ['lines', [...lines, ...hoses.slice(1)]],
    ]);
    parts.forEach((objs, id) => objs.forEach((o) => stage.addPickable(o, () => pick(id))));

    // ---------------- motion helpers ----------------
    let wheelAng = 0;
    const PEDAL_MAX = 0.55; // rad at the floor
    function setPedal(travel: number) {
      pedal.rotation.z = travel * PEDAL_MAX;
      pushrod.position.x = 1.0 + travel * 0.06;
    }
    function setPressure(p: number) {
      // p 0..1: the same pressure in every line at once
      lineMat.emissiveIntensity = p * 0.9;
      hoseMat.emissiveIntensity = p * 0.7;
      newHoseMat.emissiveIntensity = p * 0.7;
    }
    function squash(k: number) {
      bubbles.forEach((b, i) => b.scale.setScalar(bubR[i] * (1 - 0.55 * k)));
    }

    let restoreHi: (() => void) | null = null;
    const VIEWS: Record<string, [THREE.Vector3, THREE.Vector3, [number, number]]> = {
      car: [new THREE.Vector3(3.4, 1.7, 4.7), new THREE.Vector3(1.0, 0.55, 0.1), [5.2, 1.8]],
      xray: [new THREE.Vector3(2.5, 2.6, 3.3), new THREE.Vector3(0.2, 0.42, 0), [4.3, 1.7]],
    };
    // during the stop test, ride behind the car so the crossing 16 m ahead is in view
    const WIDE: [THREE.Vector3, THREE.Vector3, [number, number]] = [new THREE.Vector3(-11, 7, 8), new THREE.Vector3(3.6, 0.3, 0.4), [10, 3.5]];
    let view = 'car';
    let wide = false;
    const home = () => {
      const v = VIEWS[view];
      stage.setHome(v[0], v[1], true, v[2]);
    };

    function reset(s: FixState) {
      if (wide) {
        wide = false;
        home();
      }
      const air = s.bleed !== 'done';
      bubbles.forEach((b) => (b.visible = air));
      squash(0);
      setPedal(0);
      setPressure(0);
      fluidIn.scale.y = s.fluid === 'top' ? 1.08 : 1;
      const big = s.discs === 'big';
      discs.forEach((d) => d.scale.set(big ? 1.12 : 1, 1, big ? 1.12 : 1));
      car.body.rotation.z = 0;
      runOn = false;
      pedalOn = false;
      crossAt = 99;
      placeCrossing();
      stage.invalidate(80);
    }
    reset(def.initial);

    async function pedalTest(s: FixState, holdTest: boolean, pass: boolean) {
      const b = brakes(s);
      const wasX = xray;
      restoreHi?.();
      restoreHi = null;
      setXray(true);
      pedalOn = true;
      pedalTag.className = 'tag label3d yellow';
      // press: with air, most of the stroke squashes the bubble before the pressure builds
      await anim(stage, 1.4, (k) => {
        const e = ease(k);
        const tr0 = b.travel * e;
        setPedal(tr0);
        const knee = b.air ? 0.78 : 0.25;
        const p = Math.max(0, (tr0 / b.travel - knee) / (1 - knee));
        setPressure(p);
        if (b.air) squash(Math.min(1, tr0 / (b.travel * knee)));
        pedalTag.textContent = `${tr(l('Pedal', 'Pedal'))} ${num(tr0 * 100)}%`;
      });
      if (holdTest) {
        await anim(stage, 2.2, (k) => {
          pedalTag.textContent = `${tr(l('Holding', 'Sosteniendo'))} ${num(Math.round(k * 30))} s · ${num(b.travel * 100)}%`;
        });
        pedalTag.className = 'tag label3d green';
        pedalTag.textContent = `${tr(l('30 s: no creep', '30 s: no baja'))} ✓`;
      } else {
        pedalTag.className = `tag label3d ${pass ? 'green' : 'red'}`;
        pedalTag.textContent = `${tr(l('Pedal travel', 'Recorrido'))} ${num(b.travel * 100)}% ${pass ? '✓' : '✗'}`;
      }
      await anim(stage, 0.6, (k) => {
        setPedal(b.travel * (1 - ease(k)));
        setPressure(1 - k);
        if (b.air) squash(1 - k);
      });
      if (!wasX) setXray(false);
    }

    return {
      views: [
        { id: 'car', label: l('Car', 'Auto') },
        { id: 'xray', label: l('X-ray: brakes', 'Rayos X: frenos') },
      ],
      setView(id) {
        const v = VIEWS[id];
        if (!v) return;
        view = id;
        wide = false;
        restoreHi?.();
        restoreHi = null;
        setXray(id === 'xray');
        home();
      },
      apply(s) {
        reset(s);
      },
      async play(s, id, r) {
        reset(s);
        if (id === 'pedal' || id === 'hold') {
          await pedalTest(s, id === 'hold', r.pass);
          return;
        }
        const b = brakes(s);
        runOn = true;
        runTag.className = 'tag label3d';
        travelled = 0;
        wide = true;
        stage.setHome(WIDE[0], WIDE[1], true, WIDE[2]);
        // cruise for a moment, then brake hard as the crossing comes up 16 m ahead
        const CRUISE = 1.1;
        crossAt = GOAL_M + V0 * CRUISE;
        await anim(stage, CRUISE, (_k, dt) => {
          const dx = V0 * dt;
          scroll(dx);
          crossAt -= dx;
          placeCrossing();
          wheelAng += (V0 / WR) * dt;
          car.spinWheels(wheelAng);
          runTag.textContent = `50 km/h`;
        });
        crossAt = GOAL_M;
        placeCrossing();
        const T = V0 / b.a;
        let x = 0;
        await anim(stage, T, (k) => {
          const t = k * T;
          const v = Math.max(0, V0 - b.a * t);
          const nx = V0 * t - 0.5 * b.a * t * t;
          const dx = nx - x;
          x = nx;
          scroll(dx);
          crossAt -= dx;
          placeCrossing();
          wheelAng += dx / WR;
          car.spinWheels(wheelAng);
          // pedal and pressure: with air the pedal travels far before the pressure is up
          const press = Math.min(1, t / 0.25);
          setPedal(b.travel * press);
          setPressure(b.air ? Math.min(0.55, press * 0.55) : press);
          if (b.air) squash(press);
          car.body.rotation.z = -0.022 * (b.a / A_GOOD) * Math.min(1, t / 0.3) * (v > 0.05 ? 1 : 0.6);
          runTag.textContent = `${num(v * 3.6)} km/h · ${num(x, 1)} m`;
        });
        runTag.className = `tag label3d ${r.pass ? 'green' : 'red'}`;
        runTag.textContent = r.pass
          ? `${tr(l('Stopped in', 'Se detuvo en'))} ${num(b.dist, 1)} m ✓`
          : `${tr(l('Stopped in', 'Se detuvo en'))} ${num(b.dist, 1)} m: ${num(b.dist - GOAL_M, 1)} m ${tr(l('past the crossing', 'después del cruce'))} ✗`;
        await anim(stage, 0.5, (k) => {
          car.body.rotation.z *= 1 - k;
          setPedal(b.travel * (1 - k));
          setPressure((b.air ? 0.55 : 1) * (1 - k));
          if (b.air) squash(1 - k);
        });
      },
      highlight(id) {
        restoreHi?.();
        restoreHi = null;
        const list = id ? parts.get(id) : undefined;
        if (list) {
          // brakes live inside the car: show them through the body while highlighted
          const wasX = xray;
          if (id !== 'discs' && id !== 'pads') setXray(true);
          const undo = list.map((o) => highlight(o));
          restoreHi = () => {
            undo.forEach((u) => u());
            if (!wasX) setXray(false);
          };
        }
        stage.invalidate(60);
      },
    };
  },
};

export default def;
