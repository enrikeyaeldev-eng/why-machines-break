import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { COL, MAT, basic, between, blobShadow, box, cyl, gearGeo, highlight, own, std, tag, unitRod } from '../../three/kit';
import { anim } from '../common';
import type { FixDef, FixState } from '../types';

const ENGINE_RPM = 3600;
const BELT_RATIO = 1.4;
const CHAIN_RATIO = 3;
const WHEEL_R = 0.14; // m
const KMH_PER_RPM = (2 * Math.PI * WHEEL_R * 60) / 1000; // axle rpm → km/h
const GOAL_KMH = 40;
const PULLEY_EXP = ENGINE_RPM / BELT_RATIO; // 2,571
const AXLE_EXP = PULLEY_EXP / CHAIN_RATIO; // 857

function drive(s: FixState) {
  const big = s.engine === 'big';
  let slip = s.belt === 'new' ? 0.02 : s.belt === 'adjust' ? 0.06 : 0.45;
  if (big) slip += s.belt === 'asis' ? 0.07 : 0.02; // more torque into the same belt: more slip
  if (s.bearings === 'asis') slip += 0.01; // a little extra drag
  const pulley = PULLEY_EXP * (1 - slip);
  const axle = pulley / CHAIN_RATIO;
  const kmh = axle * KMH_PER_RPM;
  const heat = slip * (big ? 4800 : 3500); // W turned into heat in the belt
  return { slip, pulley, axle, kmh, heat };
}

const def: FixDef = {
  title: l('The slow, smelly go-kart', 'El go-kart lento y con olor'),
  machine: l('Belt-drive go-kart', 'Go-kart con transmisión por correa'),
  who: l('Diego, kart club', 'Diego, club de karts'),
  symptom: l(
    'Full throttle, the engine screams, but the kart crawls: about 25 km/h when it used to do 45. And after a few laps it smells of burning. I think the engine is tired. Should I buy a bigger one?',
    'A fondo, el motor grita pero el kart se arrastra: unos 25 km/h cuando antes hacía 45. Y después de unas vueltas huele a quemado. Creo que el motor está cansado. ¿Le compro uno más grande?',
  ),
  rule: 4,
  ruleHow: l(
    'Divide and conquer. Don’t check every part one by one. Measure the speed halfway along the drive: if it’s already too low there, the fault is upstream; if it’s right, it’s downstream. Each measurement cuts the search in half.',
    'Divide y vencerás. No revises cada pieza una por una. Mide la velocidad a mitad de la transmisión: si ya es baja ahí, la falla está antes; si está bien, está después. Cada medición parte la búsqueda por la mitad.',
  ),
  system: l(
    'The engine spins a small pulley. A rubber belt carries the motion to a bigger pulley that turns 1.4× slower. That pulley turns a small sprocket, and a chain drives a big sprocket on the rear axle, 3× slower again. Engine 3,600 rpm → pulley 2,571 rpm → axle 857 rpm → about 45 km/h. The belt drives only by friction: its tension squeezes it onto the pulleys.',
    'El motor hace girar una polea chica. Una correa de goma lleva el movimiento a una polea más grande que gira 1,4 veces más lento. Esa polea mueve un piñón chico y una cadena mueve una corona grande en el eje trasero, 3 veces más lento otra vez. Motor 3600 rpm → polea 2571 rpm → eje 857 rpm → unos 45 km/h. La correa transmite solo por fricción: su tensión la aprieta contra las poleas.',
  ),
  parts: [
    {
      id: 'engine',
      name: l('Engine', 'Motor'),
      reading: (s) =>
        s.engine === 'big'
          ? l('A bigger 9 hp engine, bolted in. Like the old one, it’s governed to 3,600 rpm.', 'Un motor más grande, de 9 hp, ya montado. Como el anterior, está limitado a 3600 rpm.')
          : l(
              '6.5 hp single cylinder, governed to 3,600 rpm. Compression is good and it revs freely. Maybe too freely: it screams while the kart crawls.',
              'Monocilíndrico de 6,5 hp, limitado a 3600 rpm. La compresión es buena y sube de vueltas con facilidad. Quizá demasiada: grita mientras el kart se arrastra.',
            ),
    },
    {
      id: 'plug',
      name: l('Spark plug', 'Bujía'),
      reading: (s) =>
        s.plug === 'new'
          ? l('A brand-new plug, gapped to 0.7 mm.', 'Una bujía nueva, con separación de 0,7 mm.')
          : l('Light tan tip and a 0.7 mm gap, as specified. That’s what a healthy plug looks like.', 'Punta color café claro y separación de 0,7 mm, según especificación. Así se ve una bujía sana.'),
    },
    {
      id: 'belt',
      name: l('Drive belt', 'Correa'),
      reading: (s) =>
        s.belt === 'new'
          ? l('A new belt, tensioned to spec: it sags 10 mm when you press the middle.', 'Una correa nueva, tensada según especificación: cede 10 mm al presionar en el medio.')
          : s.belt === 'adjust'
            ? l('Tensioned to spec: it sags 10 mm when you press the middle. The sides are still shiny and glazed.', 'Tensada según especificación: cede 10 mm al presionar en el medio. Los costados siguen brillantes y vidriados.')
            : l(
                'The sides are glazed shiny and the edges are blackened. Press the middle and it sags 25 mm; the spec is 10 mm. After a run it smells of hot rubber.',
                'Los costados están vidriados y brillantes y los bordes, ennegrecidos. Al presionar en el medio cede 25 mm; la especificación es 10 mm. Después de andar huele a goma caliente.',
              ),
    },
    {
      id: 'chain',
      name: l('Chain and sprockets', 'Cadena y piñones'),
      reading: () =>
        l(
          'Chain tension and oil fine. 12 teeth on the small sprocket, 36 on the axle: the axle turns 3× slower than the driven pulley, as designed.',
          'Tensión y aceite de la cadena bien. 12 dientes en el piñón y 36 en la corona: el eje gira 3 veces más lento que la polea conducida, como en el diseño.',
        ),
    },
    {
      id: 'bearings',
      name: l('Axle bearings', 'Rodamientos del eje'),
      reading: (s) =>
        s.bearings === 'grease'
          ? l('Freshly greased. They spin smooth and quiet.', 'Recién engrasados. Giran suaves y en silencio.')
          : l('The right one feels a little dry and rough when you spin the axle by hand, but it still turns freely.', 'El derecho se siente un poco seco y áspero al girar el eje con la mano, pero aún gira libre.'),
    },
    {
      id: 'tyres',
      name: l('Tyres', 'Neumáticos'),
      reading: () => l('Pressures and tread are fine.', 'Presión y dibujo bien.'),
    },
  ],
  changes: [
    {
      id: 'belt',
      part: 'belt',
      label: l('Belt', 'Correa'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaba') },
        { v: 'adjust', label: l('Tension it to spec', 'Tensarla según especificación') },
        { v: 'new', label: l('Fit a new belt, tensioned to spec', 'Poner una correa nueva, bien tensada') },
      ],
    },
    {
      id: 'bearings',
      part: 'bearings',
      label: l('Axle bearings', 'Rodamientos del eje'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaban') },
        { v: 'grease', label: l('Grease them', 'Engrasarlos') },
      ],
    },
    {
      id: 'plug',
      part: 'plug',
      label: l('Spark plug', 'Bujía'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaba') },
        { v: 'new', label: l('Fit a new plug', 'Poner una bujía nueva') },
      ],
    },
    {
      id: 'engine',
      part: 'engine',
      label: l('Engine', 'Motor'),
      options: [
        { v: 'asis', label: l('6.5 hp (as found)', '6,5 hp (como estaba)') },
        { v: 'big', label: l('Bolt in a bigger 9 hp engine', 'Montar un motor más grande de 9 hp') },
      ],
    },
  ],
  hyps: [
    { id: 'engine', text: l('The engine has lost power', 'El motor perdió potencia') },
    { id: 'bearings', text: l('A dry bearing is dragging', 'Un rodamiento seco está frenando') },
    { id: 'chain', text: l('The chain gearing is wrong', 'La relación de la cadena está mal') },
    { id: 'belt', text: l('The belt is slipping', 'La correa está patinando'), correct: true },
  ],
  initial: { belt: 'asis', bearings: 'asis', plug: 'asis', engine: 'asis' },
  tests: [
    { id: 'drive', label: l('Drive test: full throttle', 'Prueba de manejo: a fondo') },
    { id: 'tachE', label: l('Tachometer on the engine (start of the drive)', 'Tacómetro en el motor (inicio de la transmisión)'), probe: true },
    { id: 'tachP', label: l('Tachometer on the driven pulley (middle of the drive)', 'Tacómetro en la polea conducida (mitad de la transmisión)'), probe: true },
    { id: 'tachA', label: l('Tachometer on the rear axle (end of the drive)', 'Tacómetro en el eje trasero (final de la transmisión)'), probe: true },
  ],
  goal: 'drive',
  test(s, id) {
    const d = drive(s);
    const rpm = (v: number) => `${num(Math.round(v / 10) * 10)} rpm`;
    if (id === 'tachE') {
      return {
        pass: true,
        headline: l(
          'The engine turns 3,600 rpm at full throttle: exactly its rated speed. Up to here, everything is fine.',
          'El motor gira a 3600 rpm a fondo: justo su velocidad nominal. Hasta aquí, todo bien.',
        ),
        metrics: [
          { label: l('Engine, measured', 'Motor, medido'), value: rpm(ENGINE_RPM), state: 'ok' },
          { label: l('Should be', 'Debería ser'), value: rpm(ENGINE_RPM) },
        ],
      };
    }
    if (id === 'tachP' || id === 'tachA') {
      const meas = id === 'tachP' ? d.pulley : d.axle;
      const exp = id === 'tachP' ? PULLEY_EXP : AXLE_EXP;
      const pass = meas >= exp * 0.9;
      const whereEn = id === 'tachP' ? 'driven pulley' : 'rear axle';
      const whereEs = id === 'tachP' ? 'La polea conducida' : 'El eje trasero';
      return {
        pass,
        headline: pass
          ? l(`The ${whereEn} turns ${rpm(meas)}, close to the ${rpm(exp)} it should. Everything up to here works.`, `${whereEs} gira a ${rpm(meas)}, cerca de las ${rpm(exp)} que debería. Todo funciona hasta aquí.`)
          : l(
              `The ${whereEn} turns only ${rpm(meas)}; it should turn ${rpm(exp)}. Too slow already: the speed is lost somewhere before this point.`,
              `${whereEs} gira solo a ${rpm(meas)}; debería girar a ${rpm(exp)}. Ya va demasiado lento: la velocidad se pierde en algún punto antes de aquí.`,
            ),
        metrics: [
          { label: id === 'tachP' ? l('Pulley, measured', 'Polea, medido') : l('Axle, measured', 'Eje, medido'), value: rpm(meas), state: pass ? 'ok' : 'bad' },
          { label: l('Should be', 'Debería ser'), value: rpm(exp) },
        ],
      };
    }
    const pass = d.kmh >= GOAL_KMH;
    return {
      pass,
      headline: pass
        ? l(`${num(d.kmh)} km/h! It pulls hard again, and no burning smell.`, `¡${num(d.kmh)} km/h! Vuelve a tirar fuerte, y sin olor a quemado.`)
        : s.engine === 'big'
          ? l(
              `Even slower: ${num(d.kmh)} km/h with the bigger engine, and a thick smell of burnt rubber.`,
              `Aún más lento: ${num(d.kmh)} km/h con el motor más grande, y un fuerte olor a goma quemada.`,
            )
          : l(
              `${num(d.kmh)} km/h flat out (it should do about 45). The engine screams, the kart crawls, and it smells of hot rubber.`,
              `${num(d.kmh)} km/h a fondo (debería hacer unos 45). El motor grita, el kart se arrastra y huele a goma caliente.`,
            ),
      metrics: [
        { label: l('Top speed', 'Velocidad máxima'), value: `${num(d.kmh)} km/h`, state: pass ? 'ok' : 'bad' },
        { label: l('Should do', 'Debería hacer'), value: `${num(AXLE_EXP * KMH_PER_RPM)} km/h` },
        { label: l('Heat in the belt', 'Calor en la correa'), value: `${num(Math.round(d.heat / 10) * 10)} W`, state: d.heat > 600 ? 'bad' : d.heat > 300 ? 'warn' : 'ok' },
      ],
    };
  },
  debrief(s) {
    const a = drive(def.initial);
    const b = drive(s);
    const fix = s.belt === 'new' ? l('A new belt at the right tension', 'Una correa nueva con la tensión correcta') : l('Tensioning the belt', 'Tensar la correa');
    const big = s.engine === 'big';
    return l(
      `Measuring split the drive in half: the engine made its full 3,600 rpm, but the driven pulley turned only ${num(Math.round(a.pulley / 10) * 10)} rpm instead of 2,570. The one part between them is the belt. A belt drives by friction, and friction = μ × N: slack, it pressed on the pulleys too lightly, so it slipped ${num(a.slip * 100)}% of the time and turned about ${num(Math.round(a.heat / 100) * 100)} W into heat. That was the smell, and why the engine screamed. ${fix.en} squeezed it back onto the pulleys: ${num(b.kmh)} km/h. ${big ? 'The bigger engine never helped: through a slipping belt, more power only makes more heat.' : 'A bigger engine would only have pushed more power into the slip.'}`,
      `Medir partió la transmisión por la mitad: el motor daba sus 3600 rpm completas, pero la polea conducida giraba solo a ${num(Math.round(a.pulley / 10) * 10)} rpm en vez de 2570. La única pieza entre ambos es la correa. Una correa transmite por fricción, y fricción = μ × N: floja, apretaba las poleas muy poco, así que patinaba el ${num(a.slip * 100)}% del tiempo y convertía unos ${num(Math.round(a.heat / 100) * 100)} W en calor. Ese era el olor, y por eso gritaba el motor. ${fix.es} la volvió a apretar contra las poleas: ${num(b.kmh)} km/h. ${big ? 'El motor más grande nunca ayudó: con una correa que patina, más potencia solo da más calor.' : 'Un motor más grande solo habría metido más potencia en el patinaje.'}`,
    );
  },
  stageOpts: {
    camPos: [0.75, 1.1, 2.55],
    target: [-0.05, 0.22, 0.1],
    fov: 38,
    fit: [2.05, 1.0],
    floor: false,
    orbit: { minPolar: 0.35, maxPolar: 1.5, minDist: 0.4, maxDist: 5 },
  },

  build(stage, pick) {
    const scene = stage.scene;

    // ---------------- road (scrolls during the test) ----------------
    const road = box(9, 0.04, 2.4, own(std(0x30363f, { rough: 0.95 })));
    road.position.set(0, -0.02, 0);
    scene.add(road);
    const dashMat = std(0xd8d2b0, { rough: 0.8 });
    const dashes: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const d = box(0.4, 0.005, 0.05, dashMat);
      d.position.set(-4.5 + i * 0.8, 0.002, -0.95);
      scene.add(d);
      dashes.push(d);
    }
    let travelled = 0;
    const scroll = (dx: number) => {
      travelled += dx;
      dashes.forEach((d, i) => {
        let xx = (i * 0.8 - travelled) % 9.6;
        if (xx < 0) xx += 9.6;
        d.position.x = xx - 4.8;
      });
    };
    scroll(0);

    // ---------------- kart ----------------
    const kart = new THREE.Group();
    scene.add(kart);
    const shadow = blobShadow(1.9, 1.5, 0.5);
    kart.add(shadow);
    const frameMat = std(0xc8352e, { metal: 0.45, rough: 0.4 });
    const tube = (a: [number, number, number], b: [number, number, number], r = 0.016) => {
      const t = unitRod(r, frameMat, 10);
      between(t, new THREE.Vector3(...a), new THREE.Vector3(...b));
      kart.add(t);
      return t;
    };
    for (const z of [-0.3, 0.3]) tube([0.8, 0.09, z], [-0.72, 0.09, z]);
    tube([0.8, 0.09, -0.3], [0.8, 0.09, 0.3]);
    tube([-0.72, 0.09, -0.3], [-0.72, 0.09, 0.3]);
    tube([0.62, 0.1, -0.5], [0.62, 0.1, 0.5], 0.018);
    tube([0.8, 0.09, -0.3], [0.94, 0.13, -0.18]);
    tube([0.8, 0.09, 0.3], [0.94, 0.13, 0.18]);
    tube([0.94, 0.13, -0.18], [0.94, 0.13, 0.18]);
    tube([-0.72, 0.09, -0.3], [-0.86, 0.16, -0.5]);
    tube([-0.72, 0.09, 0.3], [-0.86, 0.16, 0.5]);
    tube([-0.86, 0.16, -0.5], [-0.86, 0.16, 0.5]);
    const pan = box(1.0, 0.012, 0.56, MAT.iron());
    pan.position.set(0.22, 0.08, 0);
    kart.add(pan);
    // seat and steering
    const seatMat = std(0x1d2127, { rough: 0.8 });
    const seatBase = box(0.36, 0.05, 0.38, seatMat, 0.02);
    seatBase.position.set(-0.16, 0.13, -0.04);
    const seatBack = box(0.05, 0.36, 0.38, seatMat, 0.02);
    seatBack.position.set(-0.34, 0.3, -0.04);
    seatBack.rotation.z = 0.28;
    kart.add(seatBase, seatBack);
    const column = unitRod(0.013, MAT.steelDark(), 8);
    between(column, new THREE.Vector3(0.6, 0.12, -0.04), new THREE.Vector3(0.36, 0.42, -0.04));
    const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 8, 28), MAT.rubber());
    wheelRing.position.set(0.35, 0.43, -0.04);
    wheelRing.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-0.62, 0.78, 0).normalize());
    kart.add(column, wheelRing);
    for (const z of [-0.12, 0.06]) {
      const ped = box(0.03, 0.08, 0.06, MAT.steel());
      ped.position.set(0.72, 0.13, z);
      ped.rotation.z = -0.4;
      kart.add(ped);
    }

    // wheels
    const tyreMat = MAT.rubber();
    const rimMat = std(0xd9dde2, { metal: 0.7, rough: 0.3 });
    const wheels: THREE.Group[] = [];
    const rear: THREE.Group[] = [];
    const front: THREE.Group[] = [];
    const wheel = (x: number, y: number, z: number, r: number, w: number) => {
      const g = new THREE.Group();
      g.position.set(x, y, z);
      const t = cyl(r, r, w, tyreMat, 28);
      t.rotation.x = Math.PI / 2;
      const rim = cyl(r * 0.62, r * 0.62, w + 0.004, rimMat, 20);
      rim.rotation.x = Math.PI / 2;
      g.add(t, rim);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2;
        const nut = cyl(0.008, 0.008, w + 0.012, MAT.steelDark(), 6);
        nut.rotation.x = Math.PI / 2;
        nut.position.set(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, 0);
        g.add(nut);
      }
      kart.add(g);
      wheels.push(g);
      return g;
    };
    rear.push(wheel(-0.6, WHEEL_R, -0.7, WHEEL_R, 0.17), wheel(-0.6, WHEEL_R, 0.7, WHEEL_R, 0.17));
    const ghostTyre = std(COL.rubber, { metal: 0, rough: 0.9, opacity: 0.18 });
    const ghostRim = std(0xd9dde2, { metal: 0.7, rough: 0.3, opacity: 0.18 });
    const nearRear = rear[1];
    const ghost = (on: boolean) => {
      nearRear.children.forEach((c, i) => {
        const m = c as THREE.Mesh;
        m.material = on ? (i === 0 ? ghostTyre : i === 1 ? ghostRim : ghostTyre) : i === 0 ? tyreMat : i === 1 ? rimMat : MAT.steelDark();
      });
      stage.invalidate(60);
    };
    front.push(wheel(0.62, 0.11, -0.56, 0.11, 0.12), wheel(0.62, 0.11, 0.56, 0.11, 0.12));

    // rear axle, bearings and brake
    const axle = cyl(0.016, 0.016, 1.56, MAT.steel(), 12);
    axle.rotation.x = Math.PI / 2;
    axle.position.set(-0.6, WHEEL_R, 0);
    kart.add(axle);
    const bearings = new THREE.Group();
    kart.add(bearings);
    for (const z of [-0.36, 0.36]) {
      const b = box(0.1, 0.07, 0.05, std(0x3d4652, { metal: 0.5, rough: 0.5 }), 0.008);
      b.position.set(-0.6, WHEEL_R, z);
      const hanger = box(0.05, 0.06, 0.012, frameMat);
      hanger.position.set(-0.6, 0.1, z + (z > 0 ? -0.04 : 0.04));
      bearings.add(b, hanger);
    }
    const disc = cyl(0.08, 0.08, 0.008, MAT.steel(), 28);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(-0.6, WHEEL_R, -0.46);
    const caliper = box(0.05, 0.05, 0.04, std(0xe0b02a, { metal: 0.4, rough: 0.4 }), 0.008);
    caliper.position.set(-0.53, WHEEL_R + 0.06, -0.46);
    kart.add(disc, caliper);

    // ---------------- engine ----------------
    const engine = new THREE.Group();
    kart.add(engine);
    const engMat = std(0x9aa3ad, { metal: 0.6, rough: 0.45 });
    const crank = box(0.22, 0.18, 0.2, engMat, 0.02);
    crank.position.set(-0.42, 0.24, 0.29);
    const cylG = new THREE.Group();
    cylG.position.set(-0.29, 0.34, 0.27);
    cylG.rotation.z = -0.55;
    const barrel = cyl(0.055, 0.055, 0.15, engMat, 16);
    barrel.position.y = 0.06;
    cylG.add(barrel);
    for (let i = 0; i < 5; i++) {
      const fin = cyl(0.075, 0.075, 0.008, engMat, 16);
      fin.position.y = 0.0 + i * 0.028;
      cylG.add(fin);
    }
    const headBox = box(0.12, 0.05, 0.12, std(0x7d8792, { metal: 0.5, rough: 0.5 }), 0.012);
    headBox.position.y = 0.155;
    cylG.add(headBox);
    const plug = new THREE.Group();
    plug.position.set(0.02, 0.19, 0.02);
    const ceramic = cyl(0.01, 0.01, 0.045, std(0xf2efe8, { rough: 0.3 }), 10);
    ceramic.position.y = 0.022;
    const plugCap = cyl(0.014, 0.012, 0.03, std(0x111111, { rough: 0.6 }), 10);
    plugCap.position.y = 0.055;
    plug.add(ceramic, plugCap);
    cylG.add(plug);
    const tank = box(0.2, 0.09, 0.16, std(0xd8462e, { metal: 0.2, rough: 0.4 }), 0.03);
    tank.position.set(-0.47, 0.38, 0.27);
    const filter = cyl(0.06, 0.06, 0.05, std(0x2b2f36, { rough: 0.7 }), 18);
    filter.rotation.z = Math.PI / 2;
    filter.position.set(-0.17, 0.27, 0.3);
    const muffler = cyl(0.04, 0.04, 0.2, std(0x4a4440, { metal: 0.6, rough: 0.5 }), 14);
    muffler.rotation.z = Math.PI / 2;
    muffler.position.set(-0.5, 0.27, 0.1);
    engine.add(crank, cylG, tank, filter, muffler);

    // ---------------- belt drive and chain (in the plane z = ZP / ZS) ----------------
    const ZP = 0.5;
    const ZS = 0.45;
    const A = new THREE.Vector2(-0.34, 0.27); // engine pulley
    const RA = 0.05;
    const B = new THREE.Vector2(-0.6, 0.42); // driven pulley (jackshaft)
    const RB = 0.07;
    const C = new THREE.Vector2(-0.6, WHEEL_R); // axle sprocket
    const RS1 = 0.032;
    const RS2 = 0.095;

    const shaftE = cyl(0.012, 0.012, 0.16, MAT.steel(), 10);
    shaftE.rotation.x = Math.PI / 2;
    shaftE.position.set(A.x, A.y, 0.44);
    engine.add(shaftE);
    const jack = cyl(0.013, 0.013, 0.17, MAT.steel(), 10);
    jack.rotation.x = Math.PI / 2;
    jack.position.set(B.x, B.y, 0.45);
    const bracket = box(0.07, B.y - C.y + 0.08, 0.014, frameMat);
    bracket.position.set(-0.6, (B.y + C.y) / 2, 0.39);
    kart.add(jack, bracket);

    const pulleyMat = std(0x8c96a1, { metal: 0.75, rough: 0.35 });
    const spokeMat = std(0x3a414a, { metal: 0.4, rough: 0.6 });
    const pulley = (c: THREE.Vector2, r: number) => {
      const g = new THREE.Group();
      g.position.set(c.x, c.y, ZP);
      const rim = cyl(r, r, 0.03, pulleyMat, 28);
      rim.rotation.x = Math.PI / 2;
      g.add(rim);
      for (let i = 0; i < 2; i++) {
        const sp = box(r * 1.7, 0.012, 0.004, spokeMat);
        sp.position.z = 0.016;
        sp.rotation.z = (i * Math.PI) / 2;
        g.add(sp);
      }
      kart.add(g);
      return g;
    };
    const pulA = pulley(A, RA);
    const pulB = pulley(B, RB);
    const sprMat = std(0x50565e, { metal: 0.7, rough: 0.4 });
    const spr1 = new THREE.Mesh(gearGeo(12, (2 * RS1) / 12, 0.012), sprMat);
    spr1.position.set(B.x, B.y, ZS);
    const spr2 = new THREE.Mesh(gearGeo(36, (2 * RS2) / 36, 0.012, 0.02), sprMat);
    spr2.position.set(C.x, C.y, ZS);
    kart.add(spr1, spr2);

    /** Closed loop around two circles turning the same way; the span leaving circle a sags by `sag`. */
    function loop(a: THREE.Vector2, ra: number, b: THREE.Vector2, rb: number, sag: number): THREE.Vector2[] {
      const d = b.distanceTo(a);
      const phi = Math.atan2(b.y - a.y, b.x - a.x);
      const beta = Math.acos((ra - rb) / d);
      const at = (c: THREE.Vector2, r: number, ang: number) => new THREE.Vector2(c.x + Math.cos(ang) * r, c.y + Math.sin(ang) * r);
      const pts: THREE.Vector2[] = [];
      const p0 = at(a, ra, phi + beta);
      const p1 = at(b, rb, phi + beta);
      const out = new THREE.Vector2(Math.cos(phi + beta), Math.sin(phi + beta));
      for (let i = 0; i < 12; i++) {
        const t = i / 12;
        pts.push(p0.clone().lerp(p1, t).addScaledVector(out, sag * 4 * t * (1 - t)));
      }
      const nb = Math.max(6, Math.round(2 * beta * 9));
      for (let i = 0; i < nb; i++) pts.push(at(b, rb, phi + beta - (2 * beta * i) / nb));
      const q0 = at(b, rb, phi - beta);
      const q1 = at(a, ra, phi - beta);
      for (let i = 0; i < 8; i++) pts.push(q0.clone().lerp(q1, i / 8));
      const wa = Math.PI * 2 - 2 * beta;
      const na = Math.max(6, Math.round(wa * 9));
      for (let i = 0; i < na; i++) pts.push(at(a, ra, phi - beta - (wa * i) / na));
      return pts;
    }
    const stripes = (fg: string, bg: string, n: number) => {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 8;
      const g = c.getContext('2d')!;
      g.fillStyle = bg;
      g.fillRect(0, 0, 128, 8);
      g.fillStyle = fg;
      for (let i = 0; i < n; i++) g.fillRect((i * 128) / n, 0, 128 / n / 2.2, 8);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      return t;
    };
    const beltTex = stripes('#5a5148', '#262422', 6);
    beltTex.repeat.set(5, 1);
    const beltMat = new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.75, metalness: 0, emissive: new THREE.Color(0xff5a10), emissiveIntensity: 0 });
    const belt = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.BufferGeometry(), beltMat);
    kart.add(belt);
    const chainTex = stripes('#9aa1a8', '#2c3036', 10);
    chainTex.repeat.set(7, 1);
    const chainMat = new THREE.MeshStandardMaterial({ map: chainTex, roughness: 0.5, metalness: 0.6 });
    const tubeGeo = (pts: THREE.Vector2[], z: number, r: number) =>
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p.x, p.y, z)), true), 140, r, 6, true);
    const chain = new THREE.Mesh(tubeGeo(loop(C, RS2 + 0.004, B, RS1 + 0.004, 0.004), ZS, 0.006), chainMat);
    kart.add(chain);
    function setBelt(slack: boolean) {
      belt.geometry.dispose();
      belt.geometry = tubeGeo(loop(A, RA + 0.006, B, RB + 0.006, slack ? 0.028 : 0.004), ZP, 0.009);
    }

    // smoke puffs from a slipping belt
    const smokeMat = basic(0xb9bec4, 0.35);
    const puffs = Array.from({ length: 12 }, () => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), smokeMat);
      m.visible = false;
      kart.add(m);
      return { m, age: 99 };
    });
    let puffClock = 0;
    function smoke(dt: number, rate: number) {
      puffClock += dt * rate;
      for (const p of puffs) {
        if (p.age > 1.4 && puffClock > 1) {
          puffClock -= 1;
          p.age = 0;
          p.m.position.set(A.x - 0.02 + Math.random() * 0.04, A.y - 0.03, ZP + (Math.random() - 0.5) * 0.04);
        }
        if (p.age <= 1.4) {
          p.age += dt;
          p.m.position.y += dt * 0.28;
          p.m.position.x -= dt * 0.35;
          const s = 0.5 + p.age * 1.6;
          p.m.scale.setScalar(p.age > 1.2 ? s * (1.4 - p.age) * 5 : s);
          p.m.visible = true;
        } else p.m.visible = false;
      }
    }
    const clearSmoke = () => puffs.forEach((p) => ((p.age = 99), (p.m.visible = false)));

    // ---------------- tachometer probe ----------------
    const probe = new THREE.Group();
    const probeBody = box(0.05, 0.09, 0.03, std(0x1f2329, { rough: 0.6 }), 0.008);
    const screen = box(0.036, 0.03, 0.004, std(0x163a22, { emissive: 0x3ddc84, emissiveI: 0.7 }));
    screen.position.set(0, 0.018, -0.017);
    probe.add(probeBody, screen);
    const beam = unitRod(0.0025, basic(COL.red), 6);
    probe.visible = false;
    beam.visible = false;
    scene.add(probe, beam);
    const PROBES: Record<string, { at: THREE.Vector3; from: THREE.Vector3 }> = {
      tachE: { at: new THREE.Vector3(A.x, A.y, ZP + 0.016), from: new THREE.Vector3(A.x + 0.05, A.y + 0.08, 0.74) },
      tachP: { at: new THREE.Vector3(B.x, B.y, ZP + 0.016), from: new THREE.Vector3(B.x + 0.05, B.y + 0.09, 0.74) },
      tachA: { at: new THREE.Vector3(-0.6, WHEEL_R, 0.79), from: new THREE.Vector3(-0.55, WHEEL_R + 0.12, 1.0) },
    };

    // ---------------- labels ----------------
    const runTag = tag('', '');
    let runOn = false;
    stage.addLabel(runTag, () => new THREE.Vector3(-0.1, 0.78, 0.1), { visible: () => runOn });
    const probeTag = tag('', '');
    let probeOn = false;
    stage.addLabel(probeTag, () => probe.position.clone().add(new THREE.Vector3(0, 0.1, 0)), { visible: () => probeOn });

    // ---------------- picking ----------------
    const parts = new Map<string, THREE.Object3D[]>([
      ['engine', [engine]],
      ['plug', [plug]],
      ['belt', [belt, pulA, pulB]],
      ['chain', [chain, spr1, spr2]],
      ['bearings', [bearings]],
      ['tyres', wheels],
    ]);
    parts.forEach((objs, id) => objs.forEach((o) => stage.addPickable(o, () => pick(id))));

    // ---------------- motion ----------------
    let angE = 0;
    let angB = 0;
    let angW = 0;
    function turn(dt: number, d: ReturnType<typeof drive>, throttle: number) {
      const w = 14 * throttle; // drawn engine speed (rad/s)
      angE -= w * dt;
      angB -= w * (d.pulley / ENGINE_RPM) * dt;
      angW -= w * (d.axle / ENGINE_RPM) * dt;
      pulA.rotation.z = angE;
      pulB.rotation.z = angB;
      spr1.rotation.z = angB;
      spr2.rotation.z = angW;
      rear.forEach((g) => (g.rotation.z = angW));
      front.forEach((g) => (g.rotation.z = angW * 1.27));
      // belt surface speed follows the driven pulley; the engine pulley slips against it
      beltTex.offset.x += (w * (d.pulley / ENGINE_RPM) * RB * dt) / 0.9;
      chainTex.offset.x -= (w * (d.axle / ENGINE_RPM) * RS2 * dt) / 0.6;
      engine.position.set((Math.random() - 0.5) * 0.003 * throttle, (Math.random() - 0.5) * 0.003 * throttle, 0);
      scroll(d.kmh * 0.05 * throttle * dt);
    }

    let restoreHi: (() => void) | null = null;
    const VIEWS: Record<string, [THREE.Vector3, THREE.Vector3, [number, number]]> = {
      kart: [new THREE.Vector3(0.75, 1.1, 2.55), new THREE.Vector3(-0.05, 0.22, 0.1), [2.05, 1.0]],
      drive: [new THREE.Vector3(-0.36, 0.55, 1.55), new THREE.Vector3(-0.47, 0.28, 0.45), [0.8, 0.62]],
    };

    function reset(s: FixState) {
      setBelt(s.belt === 'asis');
      beltMat.emissiveIntensity = 0;
      runOn = false;
      probeOn = false;
      probe.visible = false;
      beam.visible = false;
      engine.position.set(0, 0, 0);
      clearSmoke();
      stage.invalidate(80);
    }
    reset(def.initial);

    return {
      views: [
        { id: 'kart', label: l('Kart', 'Kart') },
        { id: 'drive', label: l('Drive close-up', 'Transmisión de cerca') },
      ],
      setView(id) {
        const v = VIEWS[id];
        if (!v) return;
        restoreHi?.();
        restoreHi = null;
        // in the close-up, ghost the near rear wheel so the sprocket behind it shows
        ghost(id === 'drive');
        stage.setHome(v[0], v[1], true, v[2]);
      },
      apply(s) {
        reset(s);
      },
      async play(s, id, r) {
        reset(s);
        const d = drive(s);
        const slipping = d.slip > 0.2;
        if (id === 'drive') {
          runOn = true;
          runTag.className = 'tag label3d';
          await anim(stage, 3.2, (k, dt) => {
            const th = Math.min(1, k * 4);
            turn(dt, d, th);
            const v = d.kmh * Math.min(1, k * 1.6);
            runTag.textContent = `${num(v)} km/h · ${tr(l('engine', 'motor'))} ${num(Math.round((ENGINE_RPM * th) / 10) * 10)} rpm`;
            if (slipping) {
              smoke(dt, 7 * th);
              beltMat.emissiveIntensity = Math.min(0.9, k * 1.2) * (d.heat / 2600);
            }
          });
          runTag.className = `tag label3d ${r.pass ? 'green' : 'red'}`;
          runTag.textContent = `${tr(l('Top speed', 'Velocidad máxima'))} ${num(d.kmh)} km/h`;
          engine.position.set(0, 0, 0);
          await anim(stage, 0.6, (_k, dt) => smoke(dt, 0));
          return;
        }
        // tachometer: run on the stand and read one shaft
        const p = PROBES[id];
        probe.position.copy(p.from);
        probe.lookAt(p.at);
        probe.visible = true;
        beam.visible = true;
        between(beam, p.from, p.at);
        probeOn = true;
        const meas = id === 'tachE' ? ENGINE_RPM : id === 'tachP' ? d.pulley : d.axle;
        probeTag.className = 'tag label3d yellow';
        await anim(stage, 2.4, (k, dt) => {
          const th = Math.min(1, k * 3);
          turn(dt, d, th);
          if (slipping) smoke(dt, 6 * th);
          probeTag.textContent = `${num(Math.round((meas * Math.min(1, k * 1.5)) / 10) * 10)} rpm`;
        });
        probeTag.className = `tag label3d ${r.pass ? 'green' : 'red'}`;
        probeTag.textContent = `${num(Math.round(meas / 10) * 10)} rpm ${r.pass ? '✓' : '✗'}`;
        engine.position.set(0, 0, 0);
        await anim(stage, 0.5, (_k, dt) => smoke(dt, 0));
      },
      highlight(id) {
        restoreHi?.();
        restoreHi = null;
        const list = id ? parts.get(id) : undefined;
        if (list) {
          const undo = list.map((o) => highlight(o));
          restoreHi = () => undo.forEach((u) => u());
        }
        stage.invalidate(60);
      },
    };
  },
};

export default def;
