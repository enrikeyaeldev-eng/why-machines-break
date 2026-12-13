import * as THREE from 'three';
import { h, toast } from '../../core/dom';
import { l, num, tr, type L } from '../../core/i18n';
import { Arrow, COL, MAT, between, box, cyl, own, std, tag, unitRod } from '../../three/kit';
import { button, segmented, slider, toggle } from '../../ui/widgets';
import { G, anim, clamp } from '../common';
import type { PlayModule } from '../types';

type Mode = 'slide' | 'bolt';
type Pair = 'wood' | 'steel' | 'rubber' | 'ice';

/** Static friction coefficients, dry and oiled. Sliding (kinetic) friction is 75% of these. */
const PAIRS: Record<Pair, { name: L; dry: number; oiled: number }> = {
  wood: { name: l('Wood', 'Madera'), dry: 0.5, oiled: 0.2 },
  steel: { name: l('Steel', 'Acero'), dry: 0.6, oiled: 0.12 },
  rubber: { name: l('Rubber', 'Goma'), dry: 0.9, oiled: 0.3 },
  ice: { name: l('Ice', 'Hielo'), dry: 0.05, oiled: 0.04 },
};
const KIN = 0.75;
const MASS = 10; // kg
const WEIGHT = MASS * G; // 98 N
const DEG = Math.PI / 180;

// ---- ramp ----
const HX = -1.0; // hinge
const HY = 0.16;
const LR = 2.1; // ramp length
const RT = 0.06; // ramp thickness
const RW = 0.62; // ramp width
const BL = 0.34; // block length (along the ramp)
const BH = 0.2;
const BW = 0.3;
const LIP = 0.04;
const S_MIN = LIP + BL / 2;
const S0 = LR - 0.3;
const MAX_ANG = 50;
const FS = 0.0055; // arrow metres per newton

// ---- bolt (an M10, drawn 10× size) ----
const D = 0.01; // m
const K_DRY = 0.2; // nut factor: torque = K × d × clamp
const K_OIL = 0.14;
const PITCH_ARM = 0.0015 / (2 * Math.PI); // m: the part of the torque that actually stretches the bolt
const THREAD_SHARE = 0.44; // of the friction part, the rest is under the head
const PROOF = 33.7; // kN: more than this stretches it for good
const BREAK = 40; // kN
const NEED = 25; // kN of clamp to survive the shake test
const MU_PLATES = 0.2;
const SIDE = 5; // kN side load in the shake test
const T_MAX = 70; // N·m
const AREA = 58; // mm², stress area of an M10
const DEG_PER_KN = 2.4; // how far the wrench turns per kN of clamp
const PHI0 = -10 * DEG;
// heights
const PB0 = 0.45; // bottom plate
const PB1 = 0.57; // interface
const PT1 = 0.69; // top of the top plate
const WT = 0.02; // washer
const HEAD_H = 0.065;
const HEAD0 = PT1 + WT;
const HEAD1 = HEAD0 + HEAD_H;
const NUT_H = 0.08;
const NUT1 = PB0 - WT;
const NUT0 = NUT1 - NUT_H;
const TIP = NUT0 - 0.06;
const WY = HEAD0 + HEAD_H / 2; // wrench plane

const RAMP = [0x1f45c4, 0x1fb3d6, 0x44c95c, 0xffd52b, 0xf2402e].map((c) => new THREE.Color(c));
function stressColor(t: number, out: THREE.Color): THREE.Color {
  t = clamp(t, 0, 1) * (RAMP.length - 1);
  const i = Math.min(RAMP.length - 2, Math.floor(t));
  return out.copy(RAMP[i]).lerp(RAMP[i + 1], t - i);
}

const T_ = {
  holds: l('Holds', 'Sujeta'),
  slides: l('Slides!', '¡Desliza!'),
  atStop: l('At the stop', 'En el tope'),
  fricEqPull: l('friction = pull', 'fricción = tirón'),
  pull: l('pull', 'tirón'),
  friction: l('friction', 'fricción'),
  presses: l('presses', 'aprieta'),
  dry: l('dry threads', 'rosca seca'),
  oiled: l('oiled threads', 'rosca aceitada'),
  inBolt: l('in the bolt', 'en el tornillo'),
  stretched: l('stretched for good!', '¡estirado para siempre!'),
  broken: l('broken', 'roto'),
  stretch: l('stretches the bolt', 'estira el tornillo'),
  threads: l('thread friction', 'fricción en la rosca'),
  head: l('under the head', 'bajo la cabeza'),
  clamp: l('clamp N', 'apriete N'),
  plateGrip: l('plate grip', 'agarre placas'),
  side: l('side load ±5 kN', 'carga lateral ±5 kN'),
};

const mod: PlayModule = {
  intro: l(
    'Friction lives in two places. Tilt a ramp until a 10 kg block breaks free, then oil it. Then switch to the bolt: tighten it and see where your effort goes.',
    'La fricción vive en dos lugares. Inclina una rampa hasta que un bloque de 10 kg se suelte y luego acéitala. Después cambia al tornillo: apriétalo y mira adónde va tu esfuerzo.',
  ),
  challenges: [
    {
      id: 'free',
      text: l('Tilt the wooden ramp until the block breaks free.', 'Inclina la rampa de madera hasta que el bloque se suelte.'),
      win: l(
        'It let go when the downhill pull beat μ × N. For wood on wood (μ 0.5) that’s about 27°.',
        'Se soltó cuando el tirón cuesta abajo superó μ × N. Para madera sobre madera (μ 0,5) son unos 27°.',
      ),
    },
    {
      id: 'oil',
      text: l('Oil the steel ramp, then find a slope of 10° or less that still makes the block slide.', 'Aceita la rampa de acero y encuentra una pendiente de 10° o menos que aún haga deslizar el bloque.'),
      win: l(
        'Oil cut μ from 0.6 to 0.12: it slides at about 7°. That’s how you fight friction where things must move.',
        'El aceite bajó μ de 0,6 a 0,12: desliza con unos 7°. Así se combate la fricción donde algo debe moverse.',
      ),
    },
    {
      id: 'hold',
      text: l('Switch to the bolt. Tighten it until the joint survives the shake test.', 'Cambia al tornillo. Apriétalo hasta que la unión aguante la prueba de vibración.'),
      win: l(
        'The plates hold the side load by friction: 0.2 × the clamp force. The bolt is a stretched spring that supplies the N.',
        'Las placas aguantan la carga lateral por fricción: 0,2 × la fuerza de apriete. El tornillo es un resorte estirado que pone la N.',
      ),
    },
    {
      id: 'lube',
      text: l('Pass the shake test using no more than 40 N·m of torque.', 'Pasa la prueba de vibración usando 40 N·m o menos.'),
      win: l(
        'Oiled threads! Dry, 88% of your effort just fought friction. Same clamp for less torque, which is why torque specs say “dry” or “oiled”.',
        '¡Rosca aceitada! En seco, el 88% de tu esfuerzo solo peleaba con la fricción. Mismo apriete con menos par; por eso las especificaciones dicen “en seco” o “aceitado”.',
      ),
    },
  ],
  stageOpts: {
    camPos: [0.25, 1.35, 4.3],
    target: [0.05, 0.75, 0],
    fov: 40,
    fit: [2.7, 1.85],
    orbit: { minPolar: 0.85, maxPolar: 1.62, minAzimuth: -0.95, maxAzimuth: 0.95, minDist: 1.0, maxDist: 7 },
  },

  mount(ctx) {
    const { stage, hud, controls, challenges } = ctx;
    const scene = stage.scene;
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });
    let mode: Mode = 'slide';

    hud
      .add('pull', l('Downhill pull', 'Tirón cuesta abajo'), { color: 'var(--violet)' })
      .add('grip', l('Max grip', 'Agarre máx.'), { color: 'var(--accent)' })
      .add('state', l('Block', 'Bloque'))
      .add('torque', l('Your torque', 'Tu par'), { color: 'var(--accent)' })
      .add('clamp', l('Clamp force N', 'Fuerza de apriete N'), { color: 'var(--blue)' })
      .add('useful', l('Useful', 'Útil'), { color: 'var(--green)' });

    // =====================================================================
    // RAMP
    // =====================================================================
    const slideG = new THREE.Group();
    scene.add(slideG);
    const baseBoard = box(2.5, 0.06, RW + 0.12, MAT.iron(), 0.01);
    baseBoard.position.set(0.12, 0.03, 0);
    slideG.add(baseBoard);
    for (const z of [-1, 1]) {
      const br = box(0.1, HY - RT / 2 - 0.04, 0.03, MAT.steelDark());
      br.position.set(HX, 0.06 + (HY - RT / 2 - 0.06) / 2, z * (RW / 2 + 0.035));
      slideG.add(br);
    }

    const ramp = new THREE.Group();
    ramp.position.set(HX, HY, 0);
    slideG.add(ramp);
    const board = box(LR, RT, RW, MAT.steelDark(), 0.008);
    board.position.set(LR / 2, -RT / 2, 0);
    ramp.add(board);
    const pin = cyl(0.024, 0.024, RW + 0.12, MAT.steel(), 12);
    pin.rotation.x = Math.PI / 2;
    pin.position.set(0, -RT / 2, 0);
    ramp.add(pin);

    const surfMats: Record<Pair, THREE.Material> = {
      wood: MAT.wood(),
      steel: std(0xa7b0ba, { metal: 0.85, rough: 0.35 }),
      rubber: std(0x4a4f56, { metal: 0, rough: 0.95 }),
      ice: std(0xa7b0ba, { metal: 0.85, rough: 0.35 }),
    };
    const blockMats: Record<Pair, THREE.Material> = {
      wood: std(0xd9a86a, { metal: 0, rough: 0.8 }),
      steel: std(0x7f8b97, { metal: 0.85, rough: 0.3 }),
      rubber: MAT.rubber(),
      ice: std(0xd4f0ff, { metal: 0, rough: 0.08, opacity: 0.82 }),
    };
    const surf = new THREE.Mesh(new THREE.PlaneGeometry(LR - 0.04, RW - 0.04), surfMats.wood);
    surf.rotation.x = -Math.PI / 2;
    surf.position.set(LR / 2, 0.0015, 0);
    ramp.add(surf);
    const oilFilm = new THREE.Mesh(new THREE.PlaneGeometry(LR - 0.25, RW - 0.14), std(0xb8741a, { metal: 0.25, rough: 0.06, opacity: 0.62 }));
    oilFilm.rotation.x = -Math.PI / 2;
    oilFilm.position.set(LR / 2 + 0.08, 0.003, 0);
    oilFilm.visible = false;
    ramp.add(oilFilm);
    const lip = box(LIP, 0.075, RW, MAT.iron());
    lip.position.set(LIP / 2, 0.0375, 0);
    ramp.add(lip);
    const block = box(BL, BH, BW, blockMats.wood, 0.014);
    ramp.add(block);

    // handle bar at the free end of the ramp
    const rampHandle = new THREE.Group();
    rampHandle.position.set(LR + 0.04, -RT / 2, 0);
    ramp.add(rampHandle);
    const bar = cyl(0.036, 0.036, RW + 0.12, MAT.handle(), 16);
    bar.rotation.x = Math.PI / 2;
    rampHandle.add(bar);
    rampHandle.add(new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, RW + 0.2), hitMat));

    // telescopic post under the free end
    const post = unitRod(0.028, MAT.steel(), 12);
    const postFoot = box(0.16, 0.02, 0.16, MAT.iron());
    slideG.add(post, postFoot);

    // angle arc
    const arc = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.58, 24, 1, 0, 0.01), own(std(COL.yellow, { emissive: COL.yellow, emissiveI: 0.5 })));
    arc.position.set(HX, HY, RW / 2 + 0.05);
    slideG.add(arc);

    // force arrows
    const aN = new Arrow(COL.blue, 0.018, 0.08, 0.045);
    const aPull = new Arrow(COL.violet, 0.018, 0.08, 0.045);
    const aFric = new Arrow(COL.orange, 0.018, 0.08, 0.045);
    slideG.add(aN, aPull, aFric);

    let theta = 0;
    let pair: Pair = 'wood';
    let oiled = false;
    let s = S0;
    let v = 0;
    let sliding = false;
    let atStop = false;
    let fric = 0;
    let rampTouched = false;

    const muS = () => (oiled ? PAIRS[pair].oiled : PAIRS[pair].dry);
    const forces = () => {
      const th = theta * DEG;
      const N = WEIGHT * Math.cos(th);
      const grip = muS() * N;
      return { th, N, pull: WEIGHT * Math.sin(th), grip, kin: KIN * grip };
    };

    const hinge = new THREE.Vector3(HX, HY, 0);
    const u = new THREE.Vector3();
    const n = new THREE.Vector3();
    const nTagAt = new THREE.Vector3();
    const pullTagAt = new THREE.Vector3();
    const fricTagAt = new THREE.Vector3();
    const angTagAt = new THREE.Vector3();
    const tA = new THREE.Vector3();
    const tB = new THREE.Vector3();

    const tN = tag('', 'blue');
    const tPull = tag('', 'violet');
    const tFric = tag('', 'orange');
    const tAng = tag('', 'yellow');
    const slideOn = () => mode === 'slide';
    // (the stage projects the returned vector in place, so hand it a copy)
    stage.addLabel(tN, () => nTagAt.clone(), { visible: slideOn });
    stage.addLabel(tPull, () => pullTagAt.clone(), { visible: () => slideOn() && forces().pull > 0.5 });
    stage.addLabel(tFric, () => fricTagAt.clone(), { visible: () => slideOn() && fric > 0.5 });
    stage.addLabel(tAng, () => angTagAt.clone(), { visible: () => slideOn() && theta > 1.5 });
    const rampHint = tag('↕ ' + tr(l('LIFT ME', 'LEVÁNTAME')), 'hint');
    stage.addLabel(rampHint, () => rampHandle.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.3, 0)), { visible: () => slideOn() && !rampTouched });

    function layoutSlide() {
      const f = forces();
      ramp.rotation.z = f.th;
      block.position.set(s, BH / 2, 0);
      u.set(Math.cos(f.th), Math.sin(f.th), 0);
      n.set(-Math.sin(f.th), Math.cos(f.th), 0);
      // post from the floor to the underside near the end
      tA.copy(hinge).addScaledVector(u, LR - 0.16).addScaledVector(n, -RT);
      between(post, tB.set(tA.x, 0.06, 0), tA);
      postFoot.position.set(tA.x, 0.07, 0);
      arc.geometry.dispose();
      arc.geometry = new THREE.RingGeometry(0.55, 0.58, 24, 1, 0, Math.max(0.002, f.th));
      angTagAt.set(HX + Math.cos(f.th / 2) * 0.76, HY + Math.sin(f.th / 2) * 0.76, RW / 2);

      fric = sliding ? f.kin : atStop ? Math.min(f.pull, f.grip) : f.pull;
      const c = tA.copy(hinge).addScaledVector(u, s).addScaledVector(n, BH / 2);
      const top = c.clone().addScaledVector(n, BH / 2);
      aN.fromTo(top.clone().addScaledVector(n, 0.04 + f.N * FS), top.clone().addScaledVector(n, 0.012));
      nTagAt.copy(top).addScaledVector(n, 0.12 + f.N * FS);
      const face = c.clone().addScaledVector(u, -BL / 2 - 0.01);
      aPull.fromTo(face, face.clone().addScaledVector(u, -f.pull * FS));
      pullTagAt.copy(face).addScaledVector(u, -f.pull * FS * 0.5).addScaledVector(n, -0.17);
      const edge = tB.copy(hinge).addScaledVector(u, s + BL / 2 + 0.01).addScaledVector(n, 0.024);
      aFric.fromTo(edge, edge.clone().addScaledVector(u, fric * FS));
      fricTagAt.copy(edge).addScaledVector(u, fric * FS * 0.5).addScaledVector(n, 0.2);
    }

    function readSlide() {
      if (mode !== 'slide') return;
      const f = forces();
      hud.set('pull', `${num(f.pull)} N`, `θ = ${num(theta)}°`);
      hud.set('grip', `${num(f.grip)} N`, `μ ${num(muS(), 2)} × N ${num(f.N)}`);
      if (sliding) hud.set('state', tr(T_.slides), `${num(v, 1)} m/s`, 'bad');
      else if (atStop) hud.set('state', tr(T_.atStop), '', '');
      else hud.set('state', tr(T_.holds), tr(T_.fricEqPull), 'ok');
      tN.textContent = `${tr(T_.presses)} N = ${num(f.N)} N`;
      tPull.textContent = `${tr(T_.pull)} ${num(f.pull)} N`;
      tFric.textContent = `${tr(T_.friction)} ${num(fric)} N`;
      tAng.textContent = `${num(theta)}°`;
    }

    function check() {
      if (sliding || mode !== 'slide') return;
      const f = forces();
      if (f.pull > f.grip && s > S_MIN + 1e-4) {
        sliding = true;
        atStop = false;
        v = 0;
        stage.setContinuous('slide', true);
        if (pair === 'wood' && !oiled) challenges.complete('free');
        if (pair === 'steel' && oiled && theta <= 10.05) challenges.complete('oil');
      }
    }

    function stopSliding() {
      sliding = false;
      stage.setContinuous('slide', false);
      stage.invalidate(80);
    }

    stage.frame((dt) => {
      if (!sliding) return;
      const f = forces();
      v += ((f.pull - f.kin) / MASS) * dt;
      if (v <= 0) {
        v = 0;
        stopSliding();
      }
      s -= v * dt;
      if (s <= S_MIN) {
        s = S_MIN;
        v = 0;
        atStop = true;
        stopSliding();
      }
      layoutSlide();
      readSlide();
    });

    function setAngle(a: number) {
      theta = clamp(a, 0, MAX_ANG);
      layoutSlide();
      check();
      layoutSlide();
      readSlide();
      stage.invalidate(60);
    }

    function putBack() {
      s = S0;
      v = 0;
      atStop = false;
      if (sliding) stopSliding();
      setAngle(theta);
    }

    stage.addHandle(rampHandle, {
      plane: () => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0),
      onStart: () => {
        rampTouched = true;
      },
      onDrag: (p) => {
        const a = Math.atan2(p.y - HY, Math.max(0.05, p.x - HX)) / DEG;
        angleSl.set(Math.round(clamp(a, 0, MAX_ANG)));
        setAngle(a);
      },
      enabled: slideOn,
    });

    // =====================================================================
    // BOLT
    // =====================================================================
    const boltG = new THREE.Group();
    scene.add(boltG);
    for (const x of [-0.3, 0.3]) {
      const st = box(0.12, PB0, 0.42, MAT.iron(), 0.01);
      st.position.set(x, PB0 / 2, -0.02);
      boltG.add(st);
    }
    /** A plate with its front-right quarter cut away, so you can see the bolt inside. */
    const plate = (y0: number, y1: number, mat: THREE.Material) => {
      const g = new THREE.Group();
      const hh = y1 - y0;
      const back = box(0.84, hh, 0.26, mat);
      back.position.set(0, (y0 + y1) / 2, -0.13);
      const fl = box(0.42, hh, 0.26, mat);
      fl.position.set(-0.21, (y0 + y1) / 2, 0.13);
      g.add(back, fl);
      return g;
    };
    const botPlate = plate(PB0, PB1, std(0x8a96a3, { metal: 0.6, rough: 0.45 }));
    const topPlate = plate(PB1, PT1, MAT.paint(0x2f6fb3));
    boltG.add(botPlate, topPlate);

    const hexMat = std(COL.steel, { metal: 0.8, rough: 0.32, flat: true });
    const boltMat = own(std(0x8fa3b5, { metal: 0.55, rough: 0.4 }));

    // upper piece: head, washer, shank and the wrench (what flies off if it snaps)
    const upperG = new THREE.Group();
    boltG.add(upperG);
    const headHex = cyl(0.092, 0.092, HEAD_H, hexMat, 6);
    headHex.position.y = HEAD0 + HEAD_H / 2;
    const topWasher = cyl(0.106, 0.106, WT, MAT.steel(), 28);
    topWasher.position.y = PT1 + WT / 2;
    const shank = cyl(0.05, 0.05, HEAD0 - PB0, boltMat, 20);
    shank.position.y = (HEAD0 + PB0) / 2;
    upperG.add(headHex, topWasher, shank);

    // lower piece: threads, washer, nut
    const lowerG = new THREE.Group();
    boltG.add(lowerG);
    const pts: THREE.Vector2[] = [new THREE.Vector2(0, TIP), new THREE.Vector2(0.043, TIP)];
    const P = 0.015;
    for (let y = TIP; y < PB0 - 1e-6; y += P) {
      pts.push(new THREE.Vector2(0.05, y + P * 0.5), new THREE.Vector2(0.042, Math.min(PB0, y + P)));
    }
    pts.push(new THREE.Vector2(0, PB0));
    const threads = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), boltMat);
    const botWasher = cyl(0.106, 0.106, WT, MAT.steel(), 28);
    botWasher.position.y = PB0 - WT / 2;
    const nut = cyl(0.092, 0.092, NUT_H, hexMat, 6);
    nut.position.y = (NUT0 + NUT1) / 2;
    lowerG.add(threads, botWasher, nut);

    // wrench
    const wrenchG = new THREE.Group();
    wrenchG.position.y = WY;
    upperG.add(wrenchG);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.022, 8, 28), MAT.steel());
    ring.rotation.x = Math.PI / 2;
    const shaft = box(0.5, 0.024, 0.062, MAT.steel(), 0.008);
    shaft.position.x = 0.37;
    const wrenchHandle = new THREE.Group();
    wrenchHandle.position.x = 0.58;
    const wGrip = cyl(0.034, 0.034, 0.17, MAT.handle(), 16);
    wGrip.rotation.z = Math.PI / 2;
    wrenchHandle.add(wGrip, new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.24, 0.24), hitMat));
    wrenchG.add(ring, shaft, wrenchHandle);

    // clamp arrows and the side load
    const aTop = new Arrow(COL.blue, 0.02, 0.08, 0.05);
    const aBot = new Arrow(COL.blue, 0.02, 0.08, 0.05);
    const sideL = new Arrow(COL.violet, 0.02, 0.08, 0.05);
    const sideR = new Arrow(COL.violet, 0.02, 0.08, 0.05);
    boltG.add(aTop, aBot, sideL, sideR);
    sideL.visible = sideR.visible = false;

    let oiledB = false;
    let F = 0; // kN
    let shaking = false;
    let broken = false;
    let topShift = 0;
    let resOn = false;
    let wrenchTouched = false;
    const K = () => (oiledB ? K_OIL : K_DRY);
    const torque = () => K() * D * F * 1000;
    const fMax = () => T_MAX / (K() * D * 1000);

    const boltOn = () => mode === 'bolt';
    const tClamp = tag('', 'blue');
    const tGrip = tag('', 'orange');
    const tSide = tag(tr(T_.side), 'violet');
    const tRes = tag('', '');
    stage.addLabel(tClamp, () => new THREE.Vector3(0.2 + topShift, HEAD1 + 0.17, 0), { visible: () => boltOn() && F > 0.2 && !broken });
    stage.addLabel(tGrip, () => new THREE.Vector3(-0.2, PB1, 0.27), { visible: () => boltOn() && !broken });
    stage.addLabel(tSide, () => new THREE.Vector3(-0.62, PT1 + 0.08, 0), { visible: () => boltOn() && shaking });
    stage.addLabel(tRes, () => new THREE.Vector3(0, HEAD1 + 0.36, 0), { visible: () => boltOn() && resOn });
    const wrenchHint = tag('↻ ' + tr(l('TURN ME', 'GÍRAME')), 'hint');
    stage.addLabel(wrenchHint, () => wrenchHandle.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.16, 0)), {
      visible: () => boltOn() && !wrenchTouched && !broken && F < 0.1,
    });

    // torque split bar
    const segUse = h('span', { style: { background: 'var(--green)' } });
    const segThr = h('span', { style: { background: 'var(--accent)' } });
    const segHead = h('span', { style: { background: 'var(--red)' } });
    const kUse = h('span');
    const kThr = h('span');
    const kHead = h('span');
    const tbar = h(
      'div',
      { class: 'ebar' },
      h('div', { class: 'ebar-track' }, segUse, segThr, segHead),
      h(
        'div',
        { class: 'ebar-keys' },
        h('span', null, h('b', { style: { background: 'var(--green)' } }), kUse),
        h('span', null, h('b', { style: { background: 'var(--accent)' } }), kThr),
        h('span', null, h('b', { style: { background: 'var(--red)' } }), kHead),
      ),
    );
    hud.el.parentElement?.appendChild(tbar);

    const split = () => {
      const use = PITCH_ARM / (K() * D);
      const pu = Math.round(use * 100);
      const pt = Math.round((1 - use) * THREAD_SHARE * 100);
      return { use, pu, pt, ph: 100 - pu - pt };
    };

    function layoutBolt() {
      const phi = PHI0 - F * DEG_PER_KN * DEG;
      wrenchG.rotation.y = phi;
      headHex.rotation.y = phi;
      if (!broken) upperG.position.x = topShift;
      topPlate.position.x = topShift;
      stressColor(((F * 1000) / AREA) / 700, boltMat.color);
      const len = 0.06 + (F / 50) * 0.26;
      aTop.fromTo(tA.set(topShift, HEAD1 + 0.012 + len, 0), tB.set(topShift, HEAD1 + 0.012, 0));
      aBot.fromTo(tA.set(0, TIP - 0.012 - len, 0), tB.set(0, TIP - 0.012, 0));
      const show = F > 0.2 && !broken;
      aTop.visible = aTop.visible && show;
      aBot.visible = aBot.visible && show;
    }

    function readBolt() {
      if (mode !== 'bolt') return;
      const T = torque();
      const sigma = (F * 1000) / AREA;
      hud.set('torque', `${num(T)} N·m`, tr(oiledB ? T_.oiled : T_.dry));
      if (broken) hud.set('clamp', '0 kN', tr(T_.broken), 'bad');
      else hud.set('clamp', `${num(F, 1)} kN`, F > PROOF ? tr(T_.stretched) : `${num(sigma)} MPa ${tr(T_.inBolt)}`, F > PROOF ? 'warn' : F >= NEED ? 'ok' : '');
      const sp = split();
      hud.set('useful', `${sp.pu}%`, tr(T_.stretch));
      const tot = broken ? 0 : (T / T_MAX) * 100;
      segUse.style.width = `${tot * (sp.pu / 100)}%`;
      segThr.style.width = `${tot * (sp.pt / 100)}%`;
      segHead.style.width = `${tot * (sp.ph / 100)}%`;
      kUse.textContent = `${tr(T_.stretch)} ${sp.pu}%`;
      kThr.textContent = `${tr(T_.threads)} ${sp.pt}%`;
      kHead.textContent = `${tr(T_.head)} ${sp.ph}%`;
      tClamp.textContent = `${tr(T_.clamp)} = ${num(F, 1)} kN`;
      tGrip.textContent = `${tr(T_.plateGrip)} 0.2 × N = ${num(MU_PLATES * F, 1)} kN`;
    }

    function setClamp(f: number, fromDrag: boolean) {
      if (broken) return;
      F = clamp(f, 0, fMax());
      if (fromDrag) torqueSl.set(Math.round(torque()));
      resOn = false;
      if (F >= BREAK) snap();
      layoutBolt();
      readBolt();
      stage.invalidate(60);
    }

    function snap() {
      broken = true;
      const T = torque();
      tRes.className = 'tag red label3d';
      tRes.textContent = `✗ ${tr(l('Snapped at', 'Se rompió a'))} ${num(T)} N·m`;
      resOn = true;
      F = 0;
      toast(tr(l('Snapped! With oiled threads the same torque makes far more stretch. Oiled bolts need a lower torque.', '¡Se rompió! Con la rosca aceitada el mismo par estira mucho más. Los tornillos aceitados necesitan menos par.')), 'bad', 4800);
      const x0 = upperG.position.x;
      void anim(
        stage,
        0.8,
        (k) => {
          upperG.position.set(x0 + 0.05 * k, 0.1 * Math.sin(k * Math.PI * 0.5), 0);
          upperG.rotation.z = -0.3 * k;
          lowerG.position.set(0.04 * k, -(TIP - 0.02) * k * k, 0.05 * k);
          lowerG.rotation.x = 0.9 * k * k;
          layoutBolt();
        },
        'snap',
      );
    }

    function newBolt() {
      broken = false;
      shaking = false;
      resOn = false;
      upperG.position.set(0, 0, 0);
      upperG.rotation.set(0, 0, 0);
      lowerG.position.set(0, 0, 0);
      lowerG.rotation.set(0, 0, 0);
      topShift = 0;
      F = 0;
      torqueSl.set(0);
      layoutBolt();
      readBolt();
      stage.invalidate(60);
    }

    async function shake() {
      if (shaking || broken || mode !== 'bolt') return;
      shaking = true;
      resOn = false;
      const holds = MU_PLATES * F >= SIDE - 1e-6;
      const F0 = F;
      const T0 = torque();
      readBolt();
      await anim(
        stage,
        2.6,
        (k) => {
          const w = Math.sin(k * Math.PI * 2 * 9);
          const a = Math.abs(w) * 0.3 + 0.02;
          const y = (PB1 + PT1) / 2;
          topShift = holds ? w * 0.002 : w * 0.024;
          sideL.fromTo(tA.set(-0.42 + topShift - 0.03 - a, y, 0), tB.set(-0.42 + topShift - 0.03, y, 0));
          sideR.fromTo(tA.set(0.42 + topShift + 0.03 + a, y, 0), tB.set(0.42 + topShift + 0.03, y, 0));
          sideL.visible = w > 0;
          sideR.visible = w < 0;
          if (!holds) F = F0 * Math.max(0, 1 - k * 1.5);
          layoutBolt();
          readBolt();
        },
        'shake',
      );
      topShift = 0;
      sideL.visible = sideR.visible = false;
      shaking = false;
      if (!holds) {
        F = 0;
        torqueSl.set(0);
      }
      tRes.className = `tag ${holds ? 'green' : 'red'} label3d`;
      tRes.textContent = holds
        ? `✓ ${tr(l('Holds', 'Aguanta'))}: ${num(MU_PLATES * F0, 1)} ≥ 5 kN`
        : `✗ ${tr(l('Shook loose', 'Se aflojó'))}: ${num(MU_PLATES * F0, 1)} < 5 kN`;
      resOn = true;
      layoutBolt();
      readBolt();
      stage.invalidate(80);
      if (holds) {
        challenges.complete('hold');
        if (T0 <= 40.05) challenges.complete('lube');
      } else {
        toast(tr(l('The plates slipped and the vibration walked the nut off. More clamp N means more grip.', 'Las placas resbalaron y la vibración aflojó la tuerca. Más apriete N significa más agarre.')), 'info', 4200);
      }
    }

    let lastAng: number | null = null;
    stage.addHandle(wrenchHandle, {
      plane: () => new THREE.Plane(new THREE.Vector3(0, 1, 0), -WY),
      onStart: () => {
        lastAng = null;
        wrenchTouched = true;
      },
      onDrag: (p) => {
        const a = Math.atan2(-p.z, p.x - upperG.position.x);
        if (lastAng === null) {
          lastAng = a;
          return;
        }
        let d = a - lastAng;
        if (d > Math.PI) d -= Math.PI * 2;
        if (d < -Math.PI) d += Math.PI * 2;
        lastAng = a;
        setClamp(F - d / (DEG_PER_KN * DEG), true);
      },
      enabled: () => boltOn() && !shaking && !broken,
    });

    // =====================================================================
    // CONTROLS
    // =====================================================================
    const modeSeg = segmented<Mode>({
      options: [
        { value: 'slide', label: l('Ramp', 'Rampa') },
        { value: 'bolt', label: l('Bolt', 'Tornillo') },
      ],
      value: mode,
      onChange: (m) => setMode(m),
    });

    const putBtn = button(l('Put it back', 'Volver a ponerlo'), putBack, 'btn btn-small');
    const pairSeg = segmented<Pair>({
      label: l('Block and ramp', 'Bloque y rampa'),
      options: (Object.keys(PAIRS) as Pair[]).map((k) => ({ value: k, label: PAIRS[k].name })),
      value: pair,
      onChange: (p) => {
        pair = p;
        surf.material = surfMats[p];
        block.material = blockMats[p];
        putBack();
      },
    });
    const oilTg = toggle({
      label: l('Oil the ramp', 'Aceitar la rampa'),
      value: oiled,
      onChange: (o) => {
        oiled = o;
        oilFilm.visible = o;
        putBack();
      },
    });
    const angleSl = slider({
      label: l('Ramp angle (or lift the yellow bar)', 'Ángulo de la rampa (o levanta la barra amarilla)'),
      min: 0,
      max: MAX_ANG,
      step: 1,
      value: 0,
      fmt: (x) => `${num(x)}°`,
      onInput: (x) => setAngle(x),
    });
    const slideCtl = h('div', { class: 'ctl-group' }, angleSl.el, pairSeg.el, oilTg.el, putBtn);

    const shakeBtn = button(l('Shake test', 'Prueba de vibración'), () => void shake(), 'btn btn-primary');
    const newBtn = button(l('New bolt', 'Tornillo nuevo'), newBolt);
    shakeBtn.style.flex = '1';
    const torqueSl = slider({
      label: l('Wrench torque (or turn the wrench)', 'Par de la llave (o gira la llave)'),
      min: 0,
      max: T_MAX,
      step: 1,
      value: 0,
      fmt: (x) => `${num(x)} N·m`,
      onInput: (x) => setClamp(x / (K() * D * 1000), false),
    });
    const oilBoltTg = toggle({
      label: l('Oil the threads', 'Aceitar la rosca'),
      value: oiledB,
      onChange: (o) => {
        const T = torque();
        oiledB = o;
        // same torque on a dry or oiled thread gives a different clamp
        setClamp(T / (K() * D * 1000), false);
      },
    });
    const boltCtl = h('div', { class: 'ctl-group' }, h('div', { class: 'row', style: { display: 'flex', gap: '10px' } }, shakeBtn, newBtn), torqueSl.el, oilBoltTg.el);

    controls.append(modeSeg.el, slideCtl, boltCtl);

    function setMode(m: Mode) {
      mode = m;
      slideG.visible = m === 'slide';
      boltG.visible = m === 'bolt';
      slideCtl.style.display = m === 'slide' ? '' : 'none';
      boltCtl.style.display = m === 'bolt' ? '' : 'none';
      tbar.style.display = m === 'bolt' ? '' : 'none';
      for (const k of ['pull', 'grip', 'state']) hud.show(k, m === 'slide');
      for (const k of ['torque', 'clamp', 'useful']) hud.show(k, m === 'bolt');
      if (m === 'slide') {
        stage.setHome(new THREE.Vector3(0.25, 1.35, 4.3), new THREE.Vector3(0.05, 0.75, 0), true, [2.7, 1.85]);
        setAngle(theta);
      } else {
        if (sliding) {
          v = 0;
          stopSliding();
        }
        stage.setHome(new THREE.Vector3(0.8, 1.2, 1.6), new THREE.Vector3(0, 0.6, 0), true, [1.45, 1.05]);
        layoutBolt();
        readBolt();
      }
      stage.invalidate(80);
    }

    layoutBolt();
    setMode('slide');

    return () => {
      stage.setContinuous('slide', false);
      tbar.remove();
    };
  },
};

export default mod;
