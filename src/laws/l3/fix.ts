import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { MAT, between, blobShadow, box, cyl, heatColor, highlight, own, std, tag, unitRod } from '../../three/kit';
import { anim, ease } from '../common';
import type { FixDef, FixState } from '../types';

const BASE = 10; // Wh/km for a healthy scooter at 25 km/h
const DRAG = 13.9; // Wh/km lost in a dragging rear brake (≈ 350 W at 25 km/h)
const GOAL_KM = 27;
const R = 0.11; // wheel radius

function energy(s: FixState) {
  const eco = s.mode === 'eco';
  const base = eco ? 8.2 : BASE;
  const tyre = s.tyre === 'low' ? (eco ? 0.6 : 0.7) : 0;
  const brake = s.brake === 'stuck' ? DRAG : 0;
  const perKm = base + tyre + brake;
  const wh = s.battery === 'new' ? 300 : 290;
  return { perKm, wh, range: wh / perKm, brake, tyre, base, kmh: eco ? 20 : 25 };
}

/** Temperatures (°C) after a ride for each scene part. */
function temps(s: FixState, ridden: boolean) {
  const amb = 21;
  if (!ridden) return { brake: amb, motor: amb, battery: amb, tyres: amb, controller: amb, frame: amb };
  return {
    brake: s.brake === 'stuck' ? 165 : 30,
    motor: 52,
    battery: 33,
    tyres: s.tyre === 'low' ? 38 : 31,
    controller: 41,
    frame: 24,
  };
}

const def: FixDef = {
  title: l('The scooter that runs out', 'El patinete que se queda sin batería'),
  machine: l('Electric kick scooter', 'Patinete eléctrico'),
  who: l('Sam, 9 km commute each way', 'Sam, 9 km de ida y 9 de vuelta'),
  symptom: l(
    'It used to do 30 km on a charge. Now it dies after about 12 km and I can’t get home. The battery must be worn out, right?',
    'Antes hacía 30 km con una carga. Ahora se apaga a los 12 km y no llego a casa. Seguro que la batería está gastada, ¿no?',
  ),
  lesson: l(
    '“Old battery” was a guess. Looking is better than guessing: energy never disappears, so if the scooter runs out early, the energy went somewhere. The thermal camera shows where, because wasted energy turns into heat.',
    '“Batería vieja” era una suposición. Mirar es mejor que suponer: la energía nunca desaparece, así que si el patinete se queda sin batería antes, la energía fue a algún lado. La cámara térmica muestra dónde, porque la energía desperdiciada se convierte en calor.',
  ),
  system: l(
    'The battery stores energy (Wh). The motor turns it into motion, which is spent pushing air and flexing the tyres, and, if anything rubs, heating parts. A healthy scooter uses about 10 Wh per km at 25 km/h, so a 290 Wh battery should go about 29 km.',
    'La batería guarda energía (Wh). El motor la convierte en movimiento, que se gasta empujando el aire y deformando los neumáticos y, si algo roza, calentando piezas. Un patinete sano gasta unos 10 Wh por km a 25 km/h, así que una batería de 290 Wh debería durar unos 29 km.',
  ),
  parts: [
    {
      id: 'battery',
      name: l('Battery', 'Batería'),
      reading: (s) =>
        s.battery === 'new'
          ? l('Brand-new pack: 300 Wh.', 'Batería nueva: 300 Wh.')
          : l('Capacity test: 290 Wh, 97 % of new. Cells balanced. This battery is healthy.', 'Prueba de capacidad: 290 Wh, el 97 % de una nueva. Celdas equilibradas. Esta batería está sana.'),
    },
    {
      id: 'motor',
      name: l('Hub motor (front)', 'Motor en el buje (delantero)'),
      reading: () => l('Smooth and quiet, no error codes. It pulls as hard as it did when new.', 'Suave y silencioso, sin códigos de error. Tira igual que cuando era nuevo.'),
    },
    {
      id: 'tyres',
      name: l('Tyres', 'Neumáticos'),
      reading: (s) => (s.tyre === 'low' ? l('2 bar. Should be 3.5 bar: a little soft.', '2 bar. Deberían ser 3,5 bar: algo blandos.') : l('3.5 bar, as recommended.', '3,5 bar, lo recomendado.')),
    },
    {
      id: 'brake',
      name: l('Rear disc brake', 'Freno de disco trasero'),
      reading: (s) =>
        s.brake === 'fixed'
          ? l('Caliper piston freed and cleaned. The pads clear the disc.', 'Pistón de la pinza liberado y limpio. Las pastillas no tocan el disco.')
          : l('Pads still have plenty of material. The disc has a blue-brown tint on its surface.', 'A las pastillas les queda mucho material. El disco tiene un tono azul-marrón en la superficie.'),
    },
    {
      id: 'controller',
      name: l('Controller & settings', 'Controlador y ajustes'),
      reading: (s) => (s.mode === 'eco' ? l('Eco mode on: top speed 20 km/h.', 'Modo eco activado: velocidad máxima 20 km/h.') : l('Speed limit 25 km/h, eco mode off. No error codes.', 'Límite de 25 km/h, modo eco apagado. Sin códigos de error.')),
    },
  ],
  changes: [
    {
      id: 'battery',
      part: 'battery',
      label: l('Battery', 'Batería'),
      options: [
        { v: 'old', label: l('Keep the 290 Wh pack (as found)', 'Dejar la de 290 Wh (como estaba)') },
        { v: 'new', label: l('Fit a new 300 Wh pack', 'Poner una nueva de 300 Wh') },
      ],
    },
    {
      id: 'tyre',
      part: 'tyres',
      label: l('Tyre pressure', 'Presión de neumáticos'),
      options: [
        { v: 'low', label: l('2 bar (as found)', '2 bar (como estaba)') },
        { v: 'ok', label: l('3.5 bar', '3,5 bar') },
      ],
    },
    {
      id: 'brake',
      part: 'brake',
      label: l('Rear brake', 'Freno trasero'),
      options: [
        { v: 'stuck', label: l('As found', 'Como estaba') },
        { v: 'fixed', label: l('Free the sticking caliper piston', 'Liberar el pistón trabado de la pinza') },
      ],
    },
    {
      id: 'mode',
      part: 'controller',
      label: l('Riding mode', 'Modo de conducción'),
      options: [
        { v: 'normal', label: l('Normal, 25 km/h (as found)', 'Normal, 25 km/h (como estaba)') },
        { v: 'eco', label: l('Eco, 20 km/h', 'Eco, 20 km/h') },
      ],
    },
  ],
  hyps: [
    { id: 'battery', text: l('The battery is worn out', 'La batería está gastada') },
    { id: 'tyres', text: l('Soft tyres waste the energy', 'Los neumáticos blandos desperdician la energía') },
    { id: 'brake', text: l('Something rubs and turns the energy into heat', 'Algo roza y convierte la energía en calor'), correct: true },
    { id: 'motor', text: l('The motor is getting weak', 'El motor se está debilitando') },
  ],
  initial: { battery: 'old', tyre: 'low', brake: 'stuck', mode: 'normal' },
  tests: [
    { id: 'range', label: l('Ride until the battery is empty', 'Andar hasta vaciar la batería') },
    { id: 'spin', label: l('Lift the back and spin the rear wheel', 'Levantar la parte trasera y girar la rueda') },
  ],
  goal: 'range',
  test(s, id) {
    const e = energy(s);
    if (id === 'spin') {
      const free = s.brake === 'fixed';
      return {
        pass: free,
        headline: free
          ? l('The wheel spins on and on: about 14 s before it stops.', 'La rueda gira y gira: unos 14 s hasta detenerse.')
          : l('The wheel stops after half a turn. You hear a faint scrape.', 'La rueda se detiene tras media vuelta. Se oye un roce leve.'),
        metrics: [
          { label: l('Free spin', 'Giro libre'), value: free ? '14 s' : '0.6 s', state: free ? 'ok' : 'bad' },
          { label: l('Healthy wheel', 'Rueda sana'), value: '> 10 s' },
        ],
      };
    }
    const pass = e.range >= GOAL_KM;
    const brakePct = (e.brake / e.perKm) * 100;
    return {
      pass,
      headline: pass
        ? l(`It goes ${num(e.range, 1)} km on a charge. Sam can ride to work and back with energy to spare.`, `Hace ${num(e.range, 1)} km con una carga. Sam puede ir y volver del trabajo con energía de sobra.`)
        : l(`Dead after ${num(e.range, 1)} km. Sam needs ${GOAL_KM}.`, `Se apaga a los ${num(e.range, 1)} km. Sam necesita ${GOAL_KM}.`),
      metrics: [
        { label: l('Range', 'Autonomía'), value: `${num(e.range, 1)} km`, state: pass ? 'ok' : 'bad' },
        { label: l('Energy per km', 'Energía por km'), value: `${num(e.perKm, 1)} Wh` },
        { label: l('Battery', 'Batería'), value: `${e.wh} Wh` },
        { label: l('Heat in the rear brake', 'Calor en el freno trasero'), value: `${num(brakePct)} %`, state: e.brake > 0 ? 'warn' : 'ok' },
      ],
    };
  },
  debrief(s) {
    const a = energy(def.initial);
    const b = energy(s);
    const newBatt = 300 / a.perKm - a.range;
    return l(
      `Before: ${num(a.perKm, 1)} Wh per km and ${num(a.range, 1)} km of range. The rear caliper’s piston was sticking, so the pads rubbed the disc the whole ride: ${num(DRAG, 1)} Wh of every kilometre, about 350 W at 25 km/h, went into heating the brake, like a small heater bolted to the wheel. Now it uses ${num(b.perKm, 1)} Wh per km and goes ${num(b.range, 1)} km. A new battery alone would have added just ${num(newBatt, 1)} km. You found it by looking at where the heat was, not by guessing.`,
      `Antes: ${num(a.perKm, 1)} Wh por km y ${num(a.range, 1)} km de autonomía. El pistón de la pinza trasera estaba trabado, así que las pastillas rozaban el disco todo el viaje: ${num(DRAG, 1)} Wh de cada kilómetro, unos 350 W a 25 km/h, se iban en calentar el freno, como una pequeña estufa atornillada a la rueda. Ahora gasta ${num(b.perKm, 1)} Wh por km y hace ${num(b.range, 1)} km. Una batería nueva sola habría sumado apenas ${num(newBatt, 1)} km. Lo encontraste mirando dónde estaba el calor, no adivinando.`,
    );
  },
  stageOpts: {
    camPos: [0.25, 0.72, 2.6],
    target: [0.0, 0.5, 0],
    fov: 40,
    fit: [1.75, 1.3],
    floor: false,
    orbit: { minPolar: 0.5, maxPolar: 1.55, minAzimuth: -1.3, maxAzimuth: 1.3, minDist: 0.5, maxDist: 5 },
  },

  build(stage, pick) {
    const scene = stage.scene;
    // ----- ground (scrolls under the scooter during the ride) -----
    const world = new THREE.Group();
    scene.add(world);
    const roadMat = own(std(0x30363f, { rough: 0.95 }));
    const road = box(9, 0.04, 1.6, roadMat);
    road.position.set(0, -0.02, -0.1);
    world.add(road);
    const dashMat = own(std(0xd8d2b0, { rough: 0.8 }));
    const dashes: THREE.Mesh[] = [];
    for (let i = 0; i < 12; i++) {
      const d = box(0.4, 0.005, 0.05, dashMat);
      d.position.set(-4.5 + i * 0.8, 0.002, -0.55);
      world.add(d);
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

    // ----- scooter -----
    const sc = new THREE.Group();
    world.add(sc);
    const frameMat = own(std(0x2b323c, { metal: 0.5, rough: 0.45 }));
    const accent = own(std(0x2ad4d4, { metal: 0.3, rough: 0.4 }));
    const parts = new Map<string, THREE.Object3D[]>();
    const tagPart = (o: THREE.Object3D, part: string) => {
      o.traverse((c) => (c.userData.part = part));
      if (!parts.has(part)) parts.set(part, []);
      parts.get(part)!.push(o);
      return o;
    };
    const RW = new THREE.Vector3(-0.42, R, 0);
    const FW = new THREE.Vector3(0.42, R, 0);
    const wheel = (hub: boolean) => {
      const g = new THREE.Group();
      const tyre = new THREE.Mesh(new THREE.TorusGeometry(R - 0.028, 0.028, 10, 32), own(MAT.rubber()));
      tagPart(tyre, 'tyres');
      const rim = cyl(R - 0.045, R - 0.045, 0.045, own(std(0x9aa4b0, { metal: 0.7, rough: 0.35 })), 24);
      rim.rotation.x = Math.PI / 2;
      tagPart(rim, 'frame');
      g.add(tyre, rim);
      if (hub) {
        const m = cyl(0.068, 0.068, 0.07, own(std(0x3b424b, { metal: 0.6, rough: 0.4 })), 24);
        m.rotation.x = Math.PI / 2;
        g.add(tagPart(m, 'motor'));
      }
      // spoke marks so rotation shows
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const sp = box(0.012, 0.05, 0.05, own(std(0x5e6772, { metal: 0.5 })));
        sp.position.set(Math.cos(a) * 0.045, Math.sin(a) * 0.045, 0);
        sp.rotation.z = a + Math.PI / 2;
        g.add(tagPart(sp, 'frame'));
      }
      return g;
    };
    const rearW = wheel(false);
    rearW.position.copy(RW);
    const frontW = wheel(true);
    frontW.position.copy(FW);
    sc.add(rearW, frontW);
    // rear disc brake on the camera side
    const discMat = own(std(0xc7ced6, { metal: 0.85, rough: 0.3 }));
    const disc = cyl(0.062, 0.062, 0.004, discMat, 28);
    disc.rotation.x = Math.PI / 2;
    disc.position.set(0, 0, 0.042);
    const holes = new THREE.Group();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const hh = cyl(0.007, 0.007, 0.006, own(std(0x20242a)), 8);
      hh.rotation.x = Math.PI / 2;
      hh.position.set(Math.cos(a) * 0.04, Math.sin(a) * 0.04, 0.042);
      holes.add(hh);
    }
    rearW.add(tagPart(disc, 'brake'), tagPart(holes, 'brake'));
    const caliper = box(0.05, 0.034, 0.03, own(std(0xd94a3a, { metal: 0.4, rough: 0.45 })), 0.008);
    caliper.position.copy(RW).add(new THREE.Vector3(-0.035, 0.048, 0.045));
    caliper.rotation.z = 0.6;
    sc.add(tagPart(caliper, 'brake'));
    // deck with the battery underneath
    const deck = box(0.66, 0.045, 0.16, frameMat, 0.015);
    deck.position.set(0.0, 0.135, 0);
    const grip = box(0.5, 0.006, 0.13, own(std(0x15181d, { rough: 1 })));
    grip.position.set(-0.02, 0.16, 0);
    const battery = box(0.5, 0.05, 0.13, own(std(0x3a4350, { metal: 0.3, rough: 0.6 })), 0.01);
    battery.position.set(0.0, 0.09, 0);
    sc.add(tagPart(deck, 'frame'), tagPart(grip, 'frame'), tagPart(battery, 'battery'));
    // rear fender + arm
    const fender = new THREE.Mesh(new THREE.TorusGeometry(R + 0.012, 0.01, 6, 18, Math.PI * 0.75), frameMat);
    fender.position.copy(RW);
    fender.rotation.z = Math.PI * 0.12;
    const rearArm = unitRod(0.012, frameMat, 8);
    between(rearArm, RW.clone().setZ(0.03), new THREE.Vector3(-0.3, 0.13, 0.03));
    sc.add(tagPart(fender, 'frame'), tagPart(rearArm, 'frame'));
    // stem, fork, bars, display
    const stemBase = new THREE.Vector3(0.36, 0.17, 0);
    const top = new THREE.Vector3(0.3, 1.0, 0);
    const fork = unitRod(0.015, frameMat, 8);
    between(fork, FW, stemBase);
    const stem = unitRod(0.02, accent, 10);
    between(stem, stemBase, top);
    const neck = box(0.07, 0.05, 0.06, frameMat, 0.01);
    neck.position.copy(stemBase).add(new THREE.Vector3(-0.04, -0.01, 0));
    const ctrl = box(0.09, 0.05, 0.08, own(std(0x39414b, { rough: 0.6 })), 0.01);
    ctrl.position.set(0.27, 0.13, 0);
    const bar = cyl(0.012, 0.012, 0.48, frameMat, 8);
    bar.rotation.x = Math.PI / 2;
    bar.position.copy(top);
    const screenMat = own(std(0x111418, { emissive: 0x2ad4d4, emissiveI: 0.35 }));
    const screen = box(0.07, 0.02, 0.05, screenMat, 0.006);
    screen.position.copy(top).add(new THREE.Vector3(0.0, 0.02, 0));
    sc.add(tagPart(fork, 'frame'), tagPart(stem, 'frame'), tagPart(neck, 'frame'), tagPart(ctrl, 'controller'), tagPart(bar, 'frame'), tagPart(screen, 'controller'));
    for (const z of [-0.21, 0.21]) {
      const gp = cyl(0.016, 0.016, 0.08, MAT.rubber(), 8);
      gp.rotation.x = Math.PI / 2;
      gp.position.copy(top).setZ(z);
      sc.add(tagPart(gp, 'frame'));
    }
    const shadow = blobShadow(1.3, 0.35, 0.5);
    world.add(shadow);

    // ----- pick targets -----
    const pickMap: Record<string, string> = { tyres: 'tyres', motor: 'motor', brake: 'brake', battery: 'battery', controller: 'controller' };
    for (const [pid, list] of parts) {
      const target = pickMap[pid];
      if (target) list.forEach((o) => stage.addPickable(o, () => pick(target)));
    }

    // ----- thermal camera -----
    let restoreHi: (() => void) | null = null;
    let thermal = false;
    let ridden = false;
    let current: FixState = { ...def.initial };
    const thermalMats = new Map<string, THREE.MeshBasicMaterial>();
    const tMat = (part: string) => {
      let m = thermalMats.get(part);
      if (!m) {
        m = new THREE.MeshBasicMaterial({ color: 0x220a33 });
        thermalMats.set(part, m);
      }
      return m;
    };
    const saved = new Map<THREE.Mesh, THREE.Material>();
    const T01 = (c: number) => (c - 15) / (175 - 15);
    const tempTags: { el: HTMLElement; part: keyof ReturnType<typeof temps>; at: () => THREE.Vector3 }[] = [];
    const addTemp = (part: keyof ReturnType<typeof temps>, at: () => THREE.Vector3) => {
      const el = tag('', 'yellow');
      stage.addLabel(el, at, { visible: () => thermal });
      tempTags.push({ el, part, at });
    };
    addTemp('brake', () => sc.localToWorld(RW.clone().add(new THREE.Vector3(-0.02, 0.26, 0.1))));
    addTemp('motor', () => sc.localToWorld(FW.clone().add(new THREE.Vector3(-0.08, 0.3, 0.1))));
    addTemp('battery', () => sc.localToWorld(new THREE.Vector3(-0.1, 0.3, 0.1)));
    function paintThermal() {
      const t = temps(current, ridden);
      for (const [part, m] of thermalMats) heatColor(T01((t as Record<string, number>)[part] ?? 21), m.color);
      heatColor(T01(19), roadThermal.color);
      tempTags.forEach((x) => (x.el.textContent = `${num(t[x.part])} °C`));
    }
    const roadThermal = new THREE.MeshBasicMaterial({ color: 0x14062a });
    function setThermal(on: boolean) {
      restoreHi?.();
      restoreHi = null;
      thermal = on;
      sc.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.isMesh) return;
        if (on) {
          if (!saved.has(m)) saved.set(m, m.material as THREE.Material);
          m.material = tMat(String(m.userData.part ?? 'frame'));
        } else if (saved.has(m)) {
          m.material = saved.get(m)!;
        }
      });
      road.material = on ? roadThermal : roadMat;
      dashes.forEach((d) => (d.visible = !on));
      paintThermal();
      stage.invalidate(80);
    }
    // a dragging brake glows faintly even to the naked eye after a ride
    function discGlow(k: number) {
      discMat.emissive.setHex(0xff3300);
      discMat.emissiveIntensity = k * 0.35;
    }

    const coldTag = tag(tr(l('Everything is at room temperature. Ride it first.', 'Todo está a temperatura ambiente. Primero úsalo.')), 'hint');
    stage.addLabel(coldTag, () => sc.localToWorld(new THREE.Vector3(0, 1.22, 0)), { visible: () => thermal && !ridden });

    // ----- ride label -----
    let rideOn = false;
    const rideTag = tag('', '');
    stage.addLabel(rideTag, () => sc.localToWorld(new THREE.Vector3(0.3, 1.2, 0)), { visible: () => rideOn });

    let wheelA = 0;
    /** Rotate the scooter about the front tyre's contact point (lifts the rear). */
    const tip = (a: number) => {
      sc.rotation.z = a;
      sc.position.set(FW.x - Math.cos(a) * FW.x, -Math.sin(a) * FW.x, 0);
    };
    const spinWheels = (da: number) => {
      wheelA -= da;
      rearW.rotation.z = wheelA;
      frontW.rotation.z = wheelA;
    };

    return {
      views: [
        { id: 'normal', label: l('Camera', 'Cámara') },
        { id: 'thermal', label: l('Thermal', 'Térmica') },
      ],
      setView(id) {
        setThermal(id === 'thermal');
      },
      apply(s) {
        current = { ...s };
        ridden = false;
        rideOn = false;
        tip(0);
        discGlow(0);
        if (thermal) paintThermal();
        stage.invalidate(100);
      },
      async play(s, id, r) {
        current = { ...s };
        rideOn = false;
        if (id === 'spin') {
          // tip the scooter forward onto the front wheel, spin the rear by hand
          await anim(stage, 0.6, (k) => tip(-0.16 * ease(k)));
          const free = s.brake === 'fixed';
          let w = 28;
          await anim(stage, 2.6, (_k, dt) => {
            w = Math.max(0, w - (free ? 2 : 50) * dt);
            rearW.rotation.z -= w * dt;
          });
          await anim(stage, 0.5, (k) => tip(-0.16 * (1 - ease(k))));
          tip(0);
          stage.invalidate(100);
          return;
        }
        const e = energy(s);
        rideOn = true;
        const dur = 3.4;
        await anim(stage, dur, (k, dt) => {
          const v = 3.2 * Math.min(1, k * 6);
          scroll(v * dt);
          spinWheels((v * dt) / R);
          const km = e.range * k;
          const batt = 100 * (1 - k);
          rideTag.textContent = `${num(km, 1)} km · ${tr(l('battery', 'batería'))} ${num(batt)} %`;
          rideTag.className = `tag label3d ${k >= 1 && !r.pass ? 'red' : ''}`;
          ridden = true;
          if (s.brake === 'stuck') discGlow(k);
          if (thermal) paintThermal();
        });
        ridden = true;
        if (thermal) paintThermal();
        stage.invalidate(100);
      },
      highlight(id) {
        restoreHi?.();
        restoreHi = null;
        if (thermal) return;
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
