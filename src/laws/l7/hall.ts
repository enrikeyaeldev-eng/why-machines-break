import * as THREE from 'three';
import { l, tr } from '../../core/i18n';
import { Exploder, MAT, box, cyl, std, tag } from '../../three/kit';
import { ease } from '../common';
import type { HallModule } from '../types';

const Y_BASE = 0.07; // top of the base
const Y_TOP = 0.46; // top of the cylinder
const R_SHELL = 0.13;
const R_SHELL_IN = 0.122;
const R_CYL_OUT = 0.08;
const R_CYL = 0.07;
const R_RAM = 0.068;
const RAM_H = 0.41;
const XP = 0.27; // pump axis
const R_PL = 0.024; // plunger: (0.068 / 0.024)² ≈ 8 times less area than the ram
const PL_H = 0.2;
const STROKE = 0.048;
const LIFT_STEP = STROKE * (R_PL * R_PL) / (R_RAM * R_RAM); // ram rise per full stroke
const LIFT_MAX = 0.12;
const PIV = new THREE.Vector3(0.19, 0.324, 0); // lever pivot
const LINK = XP - PIV.x; // plunger link, 0.08 from the pivot
const H_RES = 0.26; // reservoir oil height at rest

/** The back half of a tube (r0 > 0) or a rod (r0 = 0), from y0 up by h: a section view. */
function half(r0: number, r1: number, y0: number, h: number, mat: THREE.Material, seg = 32): THREE.Mesh {
  const s = new THREE.Shape();
  s.absarc(0, 0, r1, 0, Math.PI, false);
  if (r0 > 0) s.absarc(0, 0, r0, Math.PI, 0, true);
  else s.lineTo(0, 0);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: seg });
  g.rotateX(-Math.PI / 2); // extrude upwards; the shape's +y becomes the back (-z)
  const m = new THREE.Mesh(g, mat);
  m.position.y = y0;
  return m;
}

/** A rod standing on y = 0 that can be stretched with scale.y. */
function column(r: number, mat: THREE.Material, seg = 28): THREE.Mesh {
  const g = new THREE.CylinderGeometry(r, r, 1, seg);
  g.translate(0, 0.5, 0);
  return new THREE.Mesh(g, mat);
}

const mod: HallModule = {
  title: l('Hydraulic bottle jack', 'Gato hidráulico de botella'),
  blurb: l(
    'Two pistons, one oil. Cut in half so you can see inside: a small plunger makes the pressure, a big ram turns it into a force that lifts a car, and two steel balls make the oil go only one way. Run it to pump.',
    'Dos pistones, un mismo aceite. Cortado por la mitad para ver adentro: un émbolo chico crea la presión, un pistón grande la convierte en una fuerza que levanta un auto, y dos bolitas de acero hacen que el aceite vaya en un solo sentido. Ponlo en marcha para bombear.',
  ),
  stageOpts: {
    camPos: [1.02, 0.78, 1.3],
    target: [0.3, 0.32, 0],
    fov: 36,
    fit: [1.08, 0.8],
    orbit: { minPolar: 0.3, maxPolar: 1.55, minAzimuth: -1.3, maxAzimuth: 1.3, minDist: 0.5, maxDist: 4 },
  },

  build(stage) {
    const scene = stage.scene;
    const ex = new Exploder();
    const red = std(0xc8352e, { metal: 0.35, rough: 0.45, side: THREE.DoubleSide });
    const steel = std(0xc7cfd8, { metal: 0.85, rough: 0.25, side: THREE.DoubleSide });
    const oil = std(0xd9822b, { metal: 0.1, rough: 0.3, opacity: 0.85, side: THREE.DoubleSide });
    const iron = MAT.iron();

    // ---- base (cut on the centre plane, z = 0) with its drilled oil passages ----
    const base = box(0.62, Y_BASE, 0.15, std(0x3b424b, { metal: 0.5, rough: 0.6 }), 0.006);
    base.position.set(0.07, Y_BASE / 2, -0.075);
    scene.add(base);
    const chanMat = oil;
    const chan = (x0: number, x1: number, y: number) => {
      const c = cyl(0.009, 0.009, Math.abs(x1 - x0), chanMat, 10);
      c.rotation.z = Math.PI / 2;
      c.position.set((x0 + x1) / 2, y, 0);
      scene.add(c);
    };
    const riser = (x: number, y0: number, y1: number) => {
      const c = cyl(0.009, 0.009, y1 - y0, chanMat, 10);
      c.position.set(x, (y0 + y1) / 2, 0);
      scene.add(c);
    };
    chan(0.1, XP, 0.045); // inlet: reservoir → pump
    riser(0.1, 0.045, Y_BASE);
    chan(0, XP, 0.02); // outlet: pump → ram
    riser(XP, 0.02, Y_BASE);
    riser(0, 0.02, Y_BASE);
    chan(-0.1, 0, 0.035); // release: ram → reservoir
    riser(-0.1, 0.035, Y_BASE);

    // ---- reservoir: the outer shell, the oil around the cylinder, the top cap ----
    const reservoir = new THREE.Group();
    scene.add(reservoir);
    const shell = half(R_SHELL_IN, R_SHELL, Y_BASE, Y_TOP - Y_BASE, red, 40);
    const resOil = half(R_CYL_OUT, R_SHELL_IN, 0, H_RES, oil, 40);
    resOil.position.y = Y_BASE;
    const cap = half(R_RAM + 0.004, R_SHELL + 0.004, Y_TOP, 0.026, red, 40);
    const filler = cyl(0.012, 0.012, 0.02, std(0x1d2127, { rough: 0.6 }), 10);
    filler.position.set(-0.1, Y_TOP + 0.034, -0.04);
    reservoir.add(shell, resOil, cap, filler);
    ex.add(reservoir, [0, 0.35, -1], 0.3);

    // ---- working cylinder (stays on the base) ----
    const cylWall = half(R_CYL, R_CYL_OUT, Y_BASE, Y_TOP - Y_BASE, steel, 32);
    scene.add(cylWall);
    const ramOil = column(R_CYL - 0.001, oil);
    ramOil.position.y = Y_BASE;
    scene.add(ramOil);

    // ---- ram with screw and saddle ----
    const ramX = new THREE.Group();
    scene.add(ramX);
    const ram = new THREE.Group();
    ramX.add(ram);
    const ramBody = column(R_RAM, std(0xdfe5ea, { metal: 0.9, rough: 0.15 }));
    ramBody.scale.y = RAM_H;
    const screw = column(0.03, MAT.steelDark(), 16);
    screw.scale.y = 0.07;
    screw.position.y = RAM_H;
    for (let i = 0; i < 5; i++) {
      const th = new THREE.Mesh(new THREE.TorusGeometry(0.031, 0.003, 4, 20), MAT.steelDark());
      th.rotation.x = Math.PI / 2;
      th.position.y = RAM_H + 0.012 + i * 0.011;
      ram.add(th);
    }
    const saddle = column(0.05, iron, 24);
    saddle.scale.y = 0.026;
    saddle.position.y = RAM_H + 0.07;
    for (let i = -2; i <= 2; i++) {
      const tooth = box(0.008, 0.008, 0.09, iron);
      tooth.position.set(i * 0.018, RAM_H + 0.1, 0);
      ram.add(tooth);
    }
    ram.add(ramBody, screw, saddle);
    ex.add(ramX, [0, 1, 0], 0.38);

    // ---- pump: housing, plunger, lever, handle ----
    const housing = half(R_PL + 0.002, R_PL + 0.016, Y_BASE, 0.17, red, 24);
    housing.position.x = XP;
    scene.add(housing);
    const pumpOil = column(R_PL, oil, 16);
    pumpOil.position.set(XP, Y_BASE, 0);
    scene.add(pumpOil);
    const plungerX = new THREE.Group();
    scene.add(plungerX);
    const plunger = column(R_PL - 0.001, std(0xdfe5ea, { metal: 0.9, rough: 0.15 }), 16);
    plunger.scale.y = PL_H;
    plunger.position.x = XP;
    plungerX.add(plunger);
    ex.add(plungerX, [0, 1, 0.4], 0.25);

    const post = box(0.03, PIV.y - Y_BASE + 0.02, 0.03, iron, 0.004);
    post.position.set(PIV.x, (PIV.y + Y_BASE) / 2, -0.035);
    const pin = cyl(0.008, 0.008, 0.08, MAT.steel(), 10);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(PIV.x, PIV.y, -0.01);
    scene.add(post, pin);
    const handleX = new THREE.Group();
    scene.add(handleX);
    const lever = new THREE.Group();
    lever.position.copy(PIV);
    handleX.add(lever);
    const arm = box(0.2, 0.024, 0.036, iron, 0.004);
    arm.position.x = 0.1;
    const socket = cyl(0.019, 0.019, 0.11, iron, 14);
    socket.rotation.z = Math.PI / 2;
    socket.position.x = 0.22;
    const rod = cyl(0.011, 0.011, 0.6, MAT.steel(), 10);
    rod.rotation.z = Math.PI / 2;
    rod.position.x = 0.52;
    const grip = cyl(0.02, 0.02, 0.12, std(0x1d2127, { rough: 0.75 }), 12);
    grip.rotation.z = Math.PI / 2;
    grip.position.x = 0.76;
    lever.add(arm, socket, rod, grip);
    ex.add(handleX, [1, 0.25, 0.3], 0.3);

    // ---- check valves: two balls on seats in the passages ----
    const valves = new THREE.Group();
    scene.add(valves);
    const ballMat = std(0xe3e8ee, { metal: 0.95, rough: 0.08 });
    const seatMat = std(0x2a2f36, { metal: 0.6, rough: 0.4 });
    const mkValve = (x: number, y: number, flowDir: number) => {
      const seat = new THREE.Mesh(new THREE.TorusGeometry(0.01, 0.003, 6, 16), seatMat);
      seat.rotation.y = Math.PI / 2;
      seat.position.set(x - flowDir * 0.008, y, 0);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 14, 10), ballMat);
      ball.position.set(x, y, 0);
      valves.add(seat, ball);
      return { ball, x, flowDir };
    };
    const inlet = mkValve(0.16, 0.045, 1); // opens towards the pump
    const outlet = mkValve(0.21, 0.02, -1); // opens towards the ram
    ex.add(valves, [0, 0, 1], 0.28);

    // ---- release valve: a needle screw into the return passage ----
    const releaseX = new THREE.Group();
    scene.add(releaseX);
    const release = new THREE.Group();
    releaseX.add(release);
    const needle = cyl(0.007, 0.007, 0.2, MAT.steel(), 10);
    needle.rotation.z = Math.PI / 2;
    needle.position.x = -0.15;
    const knob = cyl(0.016, 0.016, 0.022, std(0xf2c230, { metal: 0.3, rough: 0.5 }), 6);
    knob.rotation.z = Math.PI / 2;
    knob.position.x = -0.26;
    release.add(needle, knob);
    release.position.y = 0.035;
    ex.add(releaseX, [-1, 0, 0.4], 0.22);

    // ---- seals: cup seals near the bottom of the ram and the plunger ----
    const seals = new THREE.Group();
    scene.add(seals);
    const sealMat = std(0x1d2127, { rough: 0.8 });
    const ramSeal = new THREE.Mesh(new THREE.TorusGeometry(R_RAM - 0.002, 0.0045, 6, 36), sealMat);
    ramSeal.rotation.x = Math.PI / 2;
    const plSeal = new THREE.Mesh(new THREE.TorusGeometry(R_PL - 0.002, 0.0035, 6, 20), sealMat);
    plSeal.rotation.x = Math.PI / 2;
    seals.add(ramSeal, plSeal);
    ex.add(seals, [0, 0, 1], 0.34);

    // ---- state ----
    let lift = 0;
    let s = 0; // pump stroke 0 (handle up) … 1 (handle down)
    let phase = 0;
    let mode: 'pump' | 'hold' | 'release' = 'pump';
    let timer = 0;
    let screwOut = 0;
    let lastS = 0;

    function pose() {
      const ramBottom = Y_BASE + 0.012 + lift;
      ram.position.y = ramBottom;
      ramOil.scale.y = ramBottom - Y_BASE + 0.002;
      // every drop in the ram came out of the reservoir
      const drop = (lift * (R_RAM * R_RAM)) / (R_SHELL_IN * R_SHELL_IN - R_CYL_OUT * R_CYL_OUT);
      resOil.scale.y = (H_RES - drop) / H_RES;
      const plBottom = Y_BASE + 0.03 + STROKE * (1 - s);
      plunger.position.y = plBottom;
      pumpOil.scale.y = plBottom - Y_BASE;
      lever.rotation.z = Math.asin(Math.max(-1, Math.min(1, (plBottom + PL_H - PIV.y) / LINK)));
      ramSeal.position.set(0, ramBottom + 0.02, 0);
      plSeal.position.set(XP, plBottom + 0.015, 0);
      release.position.x = -screwOut * 0.02;
      release.rotation.x = screwOut * Math.PI * 3;
    }
    pose();

    // ---- run label ----
    const st = tag('', 'yellow');
    let stOn = false;
    stage.addLabel(st, () => new THREE.Vector3(0.2, ram.position.y + RAM_H + 0.2, 0), { visible: () => stOn });

    const objects = new Map<string, THREE.Object3D>([
      ['ram', ramX],
      ['plunger', plungerX],
      ['handle', handleX],
      ['valves', valves],
      ['release', releaseX],
      ['reservoir', reservoir],
      ['seals', seals],
    ]);

    return {
      objects,
      canRun: true,
      parts: [
        {
          id: 'ram',
          name: l('Ram', 'Pistón principal'),
          desc: l(
            'The big piston. The oil under it is at the same pressure as under the plunger, but it has 8 times the area, so it pushes 8 times harder, and rises 8 times less.',
            'El pistón grande. El aceite debajo tiene la misma presión que bajo el émbolo, pero tiene 8 veces más área, así que empuja 8 veces más fuerte, y sube 8 veces menos.',
          ),
          law: 7,
        },
        {
          id: 'plunger',
          name: l('Pump plunger', 'Émbolo de la bomba'),
          desc: l(
            'The small piston. A modest push on a small area makes a big pressure, and that pressure reaches every corner of the oil at once.',
            'El pistón chico. Un empuje modesto sobre un área chica crea mucha presión, y esa presión llega a la vez a cada rincón del aceite.',
          ),
          law: 7,
        },
        {
          id: 'handle',
          name: l('Handle and lever', 'Palanca y mango'),
          desc: l(
            'A lever on top of the hydraulic lever: your hand is 10 times further from the pivot than the plunger, so it pushes 10 times harder. Together, ×10 × 8 = ×80. Nothing is free: your hand travels 80 times further than the car rises.',
            'Una palanca encima de la palanca hidráulica: tu mano está 10 veces más lejos del pivote que el émbolo, así que empuja 10 veces más fuerte. Juntas, ×10 × 8 = ×80. Nada es gratis: tu mano recorre 80 veces más de lo que sube el auto.',
          ),
          law: 1,
        },
        {
          id: 'valves',
          name: l('Check valves', 'Válvulas antirretorno'),
          desc: l(
            'Two steel balls on seats: one-way doors. Handle down, the outlet ball lifts and oil flows into the ram. Handle up, it seats and holds the car, while the inlet ball lifts to refill the pump from the reservoir.',
            'Dos bolitas de acero sobre sus asientos: puertas de un solo sentido. Mango abajo: la bola de salida se levanta y el aceite entra al pistón grande. Mango arriba: se asienta y sostiene el auto, mientras la bola de entrada se levanta para rellenar la bomba desde el depósito.',
          ),
          law: 7,
        },
        {
          id: 'release',
          name: l('Release valve', 'Válvula de descarga'),
          desc: l(
            'A needle screw. Open it and the car’s own weight pushes the oil back to the reservoir. Open it slowly: the pressure under the ram is enormous.',
            'Un tornillo de aguja. Ábrelo y el propio peso del auto empuja el aceite de vuelta al depósito. Ábrelo despacio: la presión bajo el pistón es enorme.',
          ),
          law: 7,
        },
        {
          id: 'reservoir',
          name: l('Reservoir', 'Depósito'),
          desc: l(
            'Oil waits here, around the cylinder. It isn’t used up, just moved into the ram and back. Liquid barely squashes, so every stroke lifts; get air in and the jack turns spongy.',
            'El aceite espera aquí, alrededor del cilindro. No se gasta: solo pasa al pistón y vuelve. El líquido casi no se comprime, así que cada bombeo levanta; si entra aire, el gato se vuelve esponjoso.',
          ),
          law: 7,
        },
        {
          id: 'seals',
          name: l('Cup seals', 'Sellos de copa'),
          desc: l(
            'Rubber lips around each piston. The pressure itself pushes the lip harder against the wall, so the more pressure there is, the better they seal.',
            'Labios de goma alrededor de cada pistón. La propia presión empuja el labio contra la pared, así que cuanta más presión hay, mejor sellan.',
          ),
          law: 7,
        },
      ],
      setExplode(v) {
        ex.set(v);
      },
      update(dt, running) {
        if (!running) {
          stOn = false;
          return;
        }
        stOn = true;
        if (mode === 'pump') {
          phase += dt / 0.62;
          if (phase >= 1) {
            phase -= 1;
            if (lift >= LIFT_MAX - 1e-6) {
              mode = 'hold';
              timer = 0;
              phase = 0;
            }
          }
          s = phase < 0.5 ? ease(phase * 2) : 1 - ease((phase - 0.5) * 2);
          const ds = s - lastS;
          if (ds > 0) lift = Math.min(LIFT_MAX, lift + ds * LIFT_STEP);
          // the balls follow the flow: outlet opens on the down stroke, inlet on the up stroke
          outlet.ball.position.x = outlet.x + (ds > 1e-4 && lift < LIFT_MAX ? outlet.flowDir * 0.006 : 0);
          inlet.ball.position.x = inlet.x + (ds < -1e-4 ? inlet.flowDir * 0.006 : 0);
          st.textContent = `${tr(l('Lever ×10 · pistons ×8 = ×80 force', 'Palanca ×10 · pistones ×8 = ×80 de fuerza'))}`;
        } else if (mode === 'hold') {
          timer += dt;
          outlet.ball.position.x = outlet.x;
          inlet.ball.position.x = inlet.x;
          st.textContent = tr(l('Valves shut: the oil holds the load', 'Válvulas cerradas: el aceite sostiene la carga'));
          if (timer > 1.0) {
            mode = 'release';
            timer = 0;
          }
        } else {
          timer += dt;
          screwOut = Math.min(1, timer / 0.4) * (timer < 2.2 ? 1 : Math.max(0, 1 - (timer - 2.2) / 0.4));
          if (timer > 0.4 && timer < 2.2) lift = Math.max(0, lift - (LIFT_MAX / 1.6) * dt);
          st.textContent = tr(l('Release open: the weight pushes the oil home', 'Descarga abierta: el peso devuelve el aceite'));
          if (timer > 2.6) {
            mode = 'pump';
            lift = 0;
            screwOut = 0;
          }
        }
        lastS = s;
        pose();
      },
    };
  },
};

export default mod;
