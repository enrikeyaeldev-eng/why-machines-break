import * as THREE from 'three';
import { l, num } from '../../core/i18n';
import { COL, MAT, TorqueArrow, blobShadow, box, cyl, highlight, std, tag } from '../../three/kit';
import { G, anim, ease } from '../common';
import type { FixDef, FixState } from '../types';
import { WHEEL_R, buildBike } from './bike';

const MASS = 90; // Leo + bike + bag, kg
const CRANK_MAX = 80; // N·m Leo can push standing, for a short climb
const SLOPE = Math.atan(0.12);
const CIRC = 2 * Math.PI * WHEEL_R; // ≈ 2.1 m

function ride(s: FixState) {
  const f = Number(s.ring);
  const r = Number(s.cog);
  const crr = s.tyre === 'low' ? 0.009 : 0.006;
  const eta = s.chain === 'oiled' ? 0.98 : 0.95;
  const perTurn = (f / r) * CIRC;
  const hillF = MASS * G * (Math.sin(SLOPE) + crr * Math.cos(SLOPE));
  const v25 = 25 / 3.6;
  const flatF = crr * MASS * G + 0.5 * 1.2 * 0.5 * v25 * v25;
  const toCrank = (F: number) => (F * WHEEL_R * (f / r)) / eta;
  return {
    f,
    r,
    perTurn,
    hillT: toCrank(hillF),
    flatT: toCrank(flatF),
    hillKmh: (perTurn * 45 * 60) / 1000,
    top90: (perTurn * 90 * 60) / 1000,
  };
}

const def: FixDef = {
  title: l('The bike that can’t climb', 'La bici que no sube'),
  machine: l('Single-speed city bike', 'Bici urbana de una velocidad'),
  who: l('Leo, new bike, daily commute', 'Leo, bici nueva, va al trabajo a diario'),
  symptom: l(
    'It flies on the flat, but I can’t get up the hill to my house. Halfway up the pedals just stop and I have to walk.',
    'En el llano vuela, pero no puedo subir la cuesta hasta mi casa. A mitad de camino los pedales se frenan y tengo que bajarme.',
  ),
  lesson: l(
    'The shop rode the bike on the flat and found nothing wrong, because on the flat nothing is wrong. Test a machine where and how it fails, here on the hill, before you change anything.',
    'En el taller probaron la bici en el llano y no encontraron nada, porque en el llano no falla nada. Prueba la máquina donde y como falla, aquí en la cuesta, antes de cambiar nada.',
  ),
  system: l(
    'Leo’s legs turn the cranks; the chainring pulls the chain; the chain turns the rear cog and wheel. One pedal turn moves the bike (front teeth ÷ rear teeth) × 2.1 m. Standing up, Leo can push about 80 N·m on the cranks for a short climb.',
    'Las piernas de Leo giran las bielas; el plato tira de la cadena; la cadena gira el piñón y la rueda trasera. Una pedalada mueve la bici (dientes del plato ÷ dientes del piñón) × 2,1 m. De pie, Leo puede hacer unos 80 N·m en las bielas durante una subida corta.',
  ),
  parts: [
    {
      id: 'gearing',
      name: l('Chainring & cog', 'Plato y piñón'),
      reading: (s) => {
        const r = ride(s);
        return l(
          `Front ${r.f} teeth, rear ${r.r} teeth: one pedal turn moves the bike ${num(r.perTurn, 1)} m.${r.f === 52 && r.r === 11 ? ' This is track-racing gearing, fitted because it looks fast.' : ''}`,
          `Plato de ${r.f} dientes, piñón de ${r.r}: una pedalada mueve la bici ${num(r.perTurn, 1)} m.${r.f === 52 && r.r === 11 ? ' Es un desarrollo de pista, puesto porque se ve rápido.' : ''}`,
        );
      },
    },
    {
      id: 'chain',
      name: l('Chain', 'Cadena'),
      reading: (s) =>
        s.chain === 'oiled'
          ? l('Freshly oiled, runs smoothly. Right tension.', 'Recién aceitada, corre suave. Tensión correcta.')
          : l('A bit dry, but no stiff links and the tension is right. It doesn’t skip.', 'Algo seca, pero sin eslabones duros y con la tensión correcta. No salta.'),
    },
    {
      id: 'tyres',
      name: l('Tyres', 'Neumáticos'),
      reading: (s) =>
        s.tyre === 'low'
          ? l('3.5 bar. A little soft (6 bar recommended): slightly more rolling drag.', '3,5 bar. Algo blandos (se recomiendan 6 bar): un poco más de resistencia.')
          : l('6 bar, as recommended.', '6 bar, lo recomendado.'),
    },
    {
      id: 'brakes',
      name: l('Brakes', 'Frenos'),
      reading: () => l('Pads clear the rims. Lift the bike and the wheels spin freely for a long time.', 'Las pastillas no tocan las llantas. Al levantar la bici las ruedas giran libres un buen rato.'),
    },
    {
      id: 'rider',
      name: l('Leo (rider)', 'Leo (ciclista)'),
      reading: () =>
        l(
          '90 kg with bike and bag. The bike is rated for 120 kg. He rides 10 km a day: fit enough for a short climb.',
          '90 kg con bici y mochila. La bici aguanta 120 kg. Pedalea 10 km al día: en forma para una subida corta.',
        ),
    },
    {
      id: 'hill',
      name: l('The hill', 'La cuesta'),
      reading: () => l('Rises 12 m for every 100 m (12 %). About 300 m long.', 'Sube 12 m cada 100 m (12 %). Unos 300 m de largo.'),
    },
  ],
  changes: [
    {
      id: 'cog',
      part: 'gearing',
      label: l('Rear cog', 'Piñón trasero'),
      options: [11, 14, 18, 24, 28].map((n) => ({ v: String(n), label: l(`${n} teeth`, `${n} dientes`) })),
    },
    {
      id: 'ring',
      part: 'gearing',
      label: l('Front chainring', 'Plato delantero'),
      options: [52, 42, 34].map((n) => ({ v: String(n), label: l(`${n} teeth`, `${n} dientes`) })),
    },
    {
      id: 'tyre',
      part: 'tyres',
      label: l('Tyre pressure', 'Presión de neumáticos'),
      options: [
        { v: 'low', label: l('3.5 bar (as found)', '3,5 bar (como estaba)') },
        { v: 'ok', label: l('6 bar', '6 bar') },
      ],
    },
    {
      id: 'chain',
      part: 'chain',
      label: l('Chain', 'Cadena'),
      options: [
        { v: 'dry', label: l('Dry (as found)', 'Seca (como estaba)') },
        { v: 'oiled', label: l('Clean and oil it', 'Limpiar y aceitar') },
      ],
    },
  ],
  hyps: [
    { id: 'rider', text: l('Leo is too heavy for this bike', 'Leo pesa demasiado para esta bici') },
    { id: 'tyres', text: l('Soft tyres are holding him back', 'Los neumáticos blandos lo frenan') },
    { id: 'gearing', text: l('The gearing asks too much force per pedal turn for a hill', 'El desarrollo pide demasiada fuerza por pedalada para una cuesta'), correct: true },
    { id: 'chain', text: l('The dry chain wastes his effort', 'La cadena seca desperdicia su esfuerzo') },
  ],
  initial: { cog: '11', ring: '52', tyre: 'low', chain: 'dry' },
  tests: [
    { id: 'flat', label: l('Ride on the flat', 'Andar en el llano') },
    { id: 'hill', label: l('Ride up the hill', 'Subir la cuesta') },
  ],
  goal: 'hill',
  test(s, id) {
    const r = ride(s);
    if (id === 'flat') {
      return {
        pass: r.flatT <= CRANK_MAX,
        headline: l(
          `Easy: ${num(r.flatT)} N·m keeps it at 25 km/h. At a fast 90 pedal turns a minute it does ${num(r.top90)} km/h.`,
          `Fácil: ${num(r.flatT)} N·m lo mantienen a 25 km/h. A 90 pedaladas por minuto va a ${num(r.top90)} km/h.`,
        ),
        metrics: [
          { label: l('Torque at 25 km/h', 'Torque a 25 km/h'), value: `${num(r.flatT)} N·m`, state: 'ok' },
          { label: l('Leo can push', 'Leo puede hacer'), value: `${CRANK_MAX} N·m` },
          { label: l('Per pedal turn', 'Por pedalada'), value: `${num(r.perTurn, 1)} m` },
          { label: l('Speed at 90 turns/min', 'Vel. a 90 vueltas/min'), value: `${num(r.top90)} km/h` },
        ],
      };
    }
    const pass = r.hillT <= CRANK_MAX;
    const close = !pass && r.hillT <= CRANK_MAX * 1.12;
    return {
      pass,
      headline: pass
        ? l(`He stands on the pedals and makes it to the top: ${num(r.hillT)} N·m needed, about ${num(r.hillKmh)} km/h at a slow 45 pedal turns a minute.`, `Se para en los pedales y llega arriba: hacen falta ${num(r.hillT)} N·m, a unos ${num(r.hillKmh)} km/h con 45 pedaladas lentas por minuto.`)
        : close
          ? l(`So close: it needs ${num(r.hillT)} N·m. Leo stalls just before the top.`, `Casi: hacen falta ${num(r.hillT)} N·m. Leo se frena justo antes de llegar.`)
          : l(`Halfway up the cranks stop: it needs ${num(r.hillT)} N·m and Leo can push ${CRANK_MAX}. He walks.`, `A mitad de cuesta las bielas se frenan: hacen falta ${num(r.hillT)} N·m y Leo puede ${CRANK_MAX}. Se baja y camina.`),
      metrics: [
        { label: l('Torque needed', 'Torque necesario'), value: `${num(r.hillT)} N·m`, state: pass ? 'ok' : 'bad' },
        { label: l('Leo can push', 'Leo puede hacer'), value: `${CRANK_MAX} N·m` },
        { label: l('Per pedal turn', 'Por pedalada'), value: `${num(r.perTurn, 1)} m` },
        { label: l('Speed at 90 turns/min', 'Vel. a 90 vueltas/min'), value: `${num(r.top90)} km/h` },
      ],
    };
  },
  debrief(s) {
    const r = ride(s);
    const before = ride(def.initial);
    return l(
      `On the hill Leo needed ${num(before.hillT)} N·m with the 52 × 11 “track” gearing: every pedal turn tried to push the bike ${num(before.perTurn, 1)} m up a 12 % slope. With ${r.f} × ${r.r}, one turn moves it ${num(r.perTurn, 1)} m and needs ${num(r.hillT)} N·m. The price: top speed at 90 rpm on the flat drops from ${num(before.top90)} to ${num(r.top90)} km/h. Torque or speed, pick one. And remember why the shop missed it: they never tested on a hill.`,
      `En la cuesta Leo necesitaba ${num(before.hillT)} N·m con el desarrollo “de pista” 52 × 11: cada pedalada intentaba empujar la bici ${num(before.perTurn, 1)} m cuesta arriba al 12 %. Con ${r.f} × ${r.r}, una pedalada la mueve ${num(r.perTurn, 1)} m y pide ${num(r.hillT)} N·m. El precio: la velocidad máxima a 90 rpm en el llano baja de ${num(before.top90)} a ${num(r.top90)} km/h. Torque o velocidad: elige uno. Y recuerda por qué en el taller no lo vieron: nunca la probaron en una cuesta.`,
    );
  },
  stageOpts: {
    camPos: [0.35, 1.05, 3.5],
    target: [0.05, 0.8, 0],
    fov: 40,
    fit: [2.1, 1.8],
    floor: false,
    orbit: { minPolar: 0.6, maxPolar: 1.55, minAzimuth: -1.2, maxAzimuth: 1.2, minDist: 0.6, maxDist: 7 },
  },

  build(stage, pick) {
    const scene = stage.scene;
    // The bike stays put while the road scrolls under it (a treadmill);
    // for the hill the whole world tilts about the bike.
    const world = new THREE.Group();
    scene.add(world);
    const road = box(14, 0.06, 1.7, std(0x30363f, { rough: 0.95 }));
    road.position.set(0, -0.03, -0.1);
    const verge = box(14, 0.05, 2.4, std(0x2f4a2c, { rough: 1 }));
    verge.position.set(0, -0.06, -2.1);
    const near = box(14, 0.05, 1.2, std(0x2f4a2c, { rough: 1 }));
    near.position.set(0, -0.06, 1.35);
    world.add(road, verge, near);
    const PERIOD = 13.5;
    const lineMat = std(0xd8d2b0, { rough: 0.8 });
    const scrollers: { o: THREE.Object3D; x: number }[] = [];
    for (let i = 0; i < 15; i++) {
      const dash = box(0.42, 0.006, 0.05, lineMat);
      dash.position.set(0, 0.003, -0.5);
      world.add(dash);
      scrollers.push({ o: dash, x: i * 0.9 });
    }
    const postMat = std(0xe8edf2, { rough: 0.6 });
    const capMat = std(0xff7a1a, { rough: 0.5, emissive: 0x401800 });
    for (let i = 0; i < 6; i++) {
      const g = new THREE.Group();
      const p = cyl(0.03, 0.035, 0.62, postMat, 8);
      p.position.y = 0.31;
      const c = cyl(0.032, 0.032, 0.08, capMat, 8);
      c.position.y = 0.55;
      g.add(p, c);
      g.position.z = -1.05;
      world.add(g);
      scrollers.push({ o: g, x: i * 2.25 + 0.6 });
    }
    let travelled = 0;
    const scroll = (dx: number) => {
      travelled += dx;
      for (const s of scrollers) {
        let x = (s.x - travelled) % PERIOD;
        if (x < 0) x += PERIOD;
        s.o.position.x = x - PERIOD / 2;
      }
    };
    scroll(0);

    const bike = buildBike(0x2a9d8f, true);
    bike.group.position.x = 0.0;
    world.add(bike.group);
    const shadow = blobShadow(1.9, 0.45, 0.55);
    shadow.position.set(0, 0.004, 0);
    world.add(shadow);
    // simple rim-brake calipers at the top of each wheel
    const brakeMat = MAT.steelDark();
    const brakes = [bike.rear, bike.front].map((w, i) => {
      const b = box(0.05, 0.035, 0.08, brakeMat, 0.008);
      b.position.set(w.position.x + (i === 0 ? 0.05 : -0.05), w.position.y + WHEEL_R - 0.02, 0);
      bike.group.add(b);
      return b;
    });

    const tq = new TorqueArrow(COL.blue, 0.165, 0.012);
    tq.visible = false;
    bike.crank.parent!.add(tq);
    tq.position.copy(bike.crank.position).setZ(0.24);
    let tagOn = false;
    const tTag = tag('', 'blue');
    stage.addLabel(tTag, () => bike.crank.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(-0.3, 0.13, 0.3)), { visible: () => tagOn });
    let slopeOn = false;
    const slopeTag = tag('12 %', 'yellow');
    stage.addLabel(slopeTag, () => world.localToWorld(new THREE.Vector3(1.35, 0.35, 0.5)), { visible: () => slopeOn });

    let crankA = -0.6;
    const pose = () => bike.pedal(crankA);
    let tilt = 0;
    const setTilt = (a: number) => {
      tilt = a;
      world.rotation.z = a;
      slopeOn = a > 0.03;
    };
    pose();

    stage.addPickable(bike.ring, () => pick('gearing'));
    stage.addPickable(bike.cog, () => pick('gearing'));
    stage.addPickable(bike.crank, () => pick('gearing'));
    stage.addPickable(bike.chain, () => pick('chain'));
    stage.addPickable(bike.rear, () => pick('tyres'));
    stage.addPickable(bike.front, () => pick('tyres'));
    brakes.forEach((b) => stage.addPickable(b, () => pick('brakes')));
    if (bike.rider) stage.addPickable(bike.rider, () => pick('rider'));
    stage.addPickable(bike.frame, () => pick('rider'));
    [road, verge, near].forEach((o) => stage.addPickable(o, () => pick('hill')));

    const VIEWS: Record<string, [THREE.Vector3, THREE.Vector3, [number, number]]> = {
      side: [new THREE.Vector3(0.35, 1.05, 3.5), new THREE.Vector3(0.05, 0.8, 0), [2.1, 1.8]],
      drive: [new THREE.Vector3(-0.05, 0.55, 1.6), new THREE.Vector3(-0.27, 0.33, 0.06), [1.15, 0.7]],
    };
    let restoreHi: (() => void) | null = null;

    const showTorque = (T: number, ok: boolean) => {
      tTag.textContent = `${num(T)} N·m`;
      tTag.className = `tag label3d ${ok ? 'blue' : 'red'}`;
      tagOn = true;
      tq.mat.color.setHex(ok ? COL.blue : COL.red);
      tq.set(-1, Math.min(1, T / 160));
      tq.visible = true;
    };
    const hideTorque = () => {
      tagOn = false;
      tq.visible = false;
    };

    return {
      views: [
        { id: 'side', label: l('Bike', 'Bici') },
        { id: 'drive', label: l('Gears', 'Piñones') },
      ],
      setView(id) {
        const v = VIEWS[id];
        if (v) stage.setHome(v[0], v[1], true, v[2]);
        // close-up of the drivetrain: Leo steps off so you can see it
        if (bike.rider) bike.rider.visible = id !== 'drive';
        stage.invalidate(100);
      },
      apply(s) {
        bike.setGearing(Number(s.ring), Number(s.cog));
        crankA = -0.6;
        pose();
        hideTorque();
        stage.invalidate(100);
      },
      async play(s, id, r) {
        const p = ride(s);
        const target = id === 'hill' ? SLOPE : 0;
        const from = tilt;
        hideTorque();
        if (Math.abs(target - from) > 1e-3) await anim(stage, 0.8, (k) => setTilt(from + (target - from) * ease(k)));
        const T = id === 'hill' ? p.hillT : p.flatT;
        // crank turns per metre travelled
        const perM = (2 * Math.PI) / p.perTurn;
        const roll = (dx: number) => {
          crankA -= dx * perM;
          scroll(dx);
          pose();
        };
        if (r.pass) {
          // cadence ~ 1 turn/s on the hill, faster on the flat
          const turns = id === 'hill' ? 3 : 4.5;
          const dur = id === 'hill' ? 3.2 : 3.0;
          const dist = turns * p.perTurn * 0.5;
          let done = 0;
          await anim(stage, dur, (k) => {
            const want = dist * (k < 0.15 ? (k * k) / 0.3 : k - 0.075) / 0.925;
            roll(want - done);
            done = want;
            showTorque(T, true);
          });
        } else {
          let done = 0;
          const dist = 0.35;
          await anim(stage, 1.3, (k) => {
            const want = dist * (1 - (1 - k) * (1 - k));
            roll(want - done);
            done = want;
            showTorque(T, false);
          });
          const base = crankA;
          await anim(stage, 0.9, (k) => {
            crankA = base + Math.sin(k * Math.PI * 4) * 0.07 * (1 - k);
            pose();
          });
          let back = 0;
          await anim(stage, 0.7, (k) => {
            const want = -0.14 * ease(k);
            roll(want - back);
            back = want;
          });
        }
        stage.invalidate(100);
      },
      highlight(id) {
        restoreHi?.();
        restoreHi = null;
        const map: Record<string, THREE.Object3D[]> = {
          gearing: [bike.ring, bike.cog],
          chain: [bike.chain],
          tyres: [bike.rear, bike.front],
          brakes,
          rider: bike.rider ? [bike.rider] : [bike.frame],
          hill: [road],
        };
        const list = id ? map[id] : undefined;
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
