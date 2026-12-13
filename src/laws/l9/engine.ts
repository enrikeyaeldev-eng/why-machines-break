import * as THREE from 'three';
import { COL, MAT, box, cyl, own, springGeo, std } from '../../three/kit';

/** A cut-away single-cylinder four-stroke engine, shared by the sandbox and the Machine Hall. */

const R = 0.075; // crank radius (stroke 0.15)
const LR = 0.26; // connecting rod
const CR = 9.5; // compression ratio used for the numbers
const YD = 0.42; // top of the cylinder (head deck)
const RB = 0.074; // bore radius
const PIN_TO_CROWN = 0.05;
const XV = 0.042; // valves and camshafts, either side of the centre
const YCAM = 0.6;
const LIFT = 0.022;
const TH_IN = Math.PI / 2; // crank angle of full intake lift
const TH_EX = 3.5 * Math.PI; // ... and of full exhaust lift
const SPRING_BASE = YD + 0.045;
const SPRING_LEN = 0.093; // up to the bucket

export type EnginePart = 'head' | 'valves' | 'cams' | 'plug' | 'piston' | 'rod' | 'crank' | 'block';

export interface CycleState {
  /** 0 intake, 1 compression, 2 power, 3 exhaust */
  stroke: number;
  /** pressure in the cylinder, bar */
  p: number;
  /** gas temperature, °C */
  T: number;
  inLift: number;
  exLift: number;
  /** 0..1 flash of the spark */
  spark: number;
  /** 0..1 how far the burn has gone (power stroke) */
  burn: number;
  /** volume, 1 at the top to CR at the bottom */
  v: number;
}

const pinY = (th: number) => R * Math.cos(th) + Math.sqrt(LR * LR - (R * Math.sin(th)) ** 2);
const Y_TDC = pinY(0);
const Y_BDC = pinY(Math.PI);
const wrap = (a: number) => {
  let x = (a + Math.PI) % (2 * Math.PI);
  if (x < 0) x += 2 * Math.PI;
  return x - Math.PI;
};
const lobe = (psi: number) => (Math.abs(psi) < Math.PI / 3 ? Math.cos(1.5 * psi) ** 2 : 0);
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

/** What the gas is doing at crank angle th (radians, 0 = top of the intake stroke, one cycle = 4π). */
export function cycle(th: number): CycleState {
  const ph = ((th % (4 * Math.PI)) + 4 * Math.PI) % (4 * Math.PI);
  const stroke = Math.min(3, Math.floor(ph / Math.PI));
  const v = 1 + ((CR - 1) * (Y_TDC - pinY(ph))) / (Y_TDC - Y_BDC);
  const inLift = lobe(wrap(-(ph - TH_IN) / 2));
  const exLift = lobe(wrap(-(ph - TH_EX) / 2));
  let p = 0.9;
  let T = 40;
  let burn = 0;
  if (stroke === 1 || stroke === 2) {
    burn = stroke === 2 ? smooth((ph - 2 * Math.PI) / 0.35) : 0;
    const k = CR / v;
    p = 0.9 * k ** 1.3 * (1 + 2.5 * burn);
    T = 313 * k ** 0.3 * (1 + 3 * burn) - 273;
  } else if (stroke === 3) {
    const pB = 0.9 * 3.5;
    const t = ph - 3 * Math.PI;
    p = 1.1 + (pB - 1.1) * Math.exp(-t * 10);
    T = 980 - 260 * (t / Math.PI);
  }
  const spark = ph > 2 * Math.PI - 0.06 && ph < 2 * Math.PI + 0.3 ? 1 - Math.abs(ph - 2 * Math.PI - 0.08) / 0.24 : 0;
  return { stroke, p, T, inLift, exLift, spark: Math.max(0, spark), burn, v };
}

export interface Engine {
  root: THREE.Group;
  /** One group per part, for exploding and highlighting. */
  parts: Record<EnginePart, THREE.Group>;
  /** The starting handle on the front of the crank (only with handle: true). */
  knob: THREE.Object3D | null;
  /** Pose everything for crank angle th; returns the gas state. */
  setAngle(th: number): CycleState;
}

export function buildEngine(o: { handle?: boolean } = {}): Engine {
  const root = new THREE.Group();
  const mk = () => {
    const g = new THREE.Group();
    root.add(g);
    return g;
  };
  const parts: Record<EnginePart, THREE.Group> = {
    block: mk(),
    crank: mk(),
    rod: mk(),
    piston: mk(),
    head: mk(),
    valves: mk(),
    cams: mk(),
    plug: mk(),
  };
  const dark = std(0x2c3138, { metal: 0.45, rough: 0.55 });
  const alu = std(0xaeb7c2, { metal: 0.6, rough: 0.42 });

  // ---------------- block: glass cylinder over a cut-away crankcase ----------------
  const wall = new THREE.Mesh(
    new THREE.CylinderGeometry(RB + 0.008, RB + 0.008, YD - 0.15, 36, 1, true),
    std(COL.glass, { metal: 0.1, rough: 0.05, opacity: 0.22, side: THREE.DoubleSide }),
  );
  wall.position.y = (YD + 0.15) / 2;
  wall.renderOrder = 2;
  const flange = cyl(RB + 0.03, RB + 0.03, 0.02, alu, 36);
  flange.position.y = 0.15;
  const caseBack = box(0.34, 0.31, 0.11, dark, 0.01);
  caseBack.position.set(0, -0.005, -0.075);
  const caseBase = box(0.36, 0.03, 0.24, dark, 0.008);
  caseBase.position.set(0, -0.16, -0.02);
  parts.block.add(wall, flange, caseBack, caseBase);
  for (const sx of [-1, 1]) {
    const brg = cyl(0.03, 0.03, 0.02, alu, 20);
    brg.rotation.x = Math.PI / 2;
    brg.position.set(0, 0, sx * 0.075);
    parts.block.add(brg);
  }

  // ---------------- crankshaft, flywheel, timing sprocket and starting handle ----------------
  const crankSpin = new THREE.Group();
  parts.crank.add(crankSpin);
  const steel = MAT.steel();
  const shaft = cyl(0.016, 0.016, 0.36, steel, 16);
  shaft.rotation.x = Math.PI / 2;
  shaft.position.z = -0.05;
  crankSpin.add(shaft);
  const webShape = new THREE.Shape();
  webShape.absarc(0, 0, 0.065, Math.PI * 0.15, Math.PI * 0.85, true);
  webShape.lineTo(-0.028, R);
  webShape.absarc(0, R, 0.028, Math.PI, 0, true);
  webShape.closePath();
  const webGeo = new THREE.ExtrudeGeometry(webShape, { depth: 0.016, bevelEnabled: false, curveSegments: 16 });
  for (const z of [-0.042, 0.026]) {
    const w = new THREE.Mesh(webGeo, MAT.steelDark());
    w.position.z = z;
    crankSpin.add(w);
  }
  const crankPin = cyl(0.017, 0.017, 0.07, steel, 16);
  crankPin.rotation.x = Math.PI / 2;
  crankPin.position.set(0, R, 0);
  crankSpin.add(crankPin);
  const fly = cyl(0.13, 0.13, 0.03, MAT.iron(), 40);
  fly.rotation.x = Math.PI / 2;
  fly.position.z = -0.2;
  const flyMark = box(0.02, 0.05, 0.004, std(COL.yellow, { rough: 0.5 }));
  flyMark.position.set(0, 0.1, -0.184);
  const crankSprocket = cyl(0.019, 0.019, 0.012, steel, 18);
  crankSprocket.rotation.x = Math.PI / 2;
  crankSprocket.position.z = -0.145;
  crankSpin.add(fly, flyMark, crankSprocket);
  let knob: THREE.Object3D | null = null;
  if (o.handle) {
    const arm = box(0.024, 0.13, 0.014, std(COL.handle, { metal: 0.3, rough: 0.5 }), 0.006);
    arm.position.set(0, 0.06, 0.13);
    const k = cyl(0.022, 0.022, 0.06, std(COL.handle, { metal: 0.2, rough: 0.45, emissive: COL.handle, emissiveI: 0.25 }), 16);
    k.rotation.x = Math.PI / 2;
    k.position.set(0, 0.12, 0.16);
    const nose = cyl(0.016, 0.016, 0.05, steel, 12);
    nose.rotation.x = Math.PI / 2;
    nose.position.z = 0.12;
    crankSpin.add(arm, k, nose);
    knob = k;
  }

  // ---------------- connecting rod ----------------
  const rodG = new THREE.Group();
  parts.rod.add(rodG);
  const rodBeam = box(0.026, LR - 0.03, 0.016, alu, 0.006);
  rodBeam.position.y = LR / 2;
  const bigEnd = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.009, 8, 24), alu);
  const smallEnd = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.006, 8, 20), alu);
  smallEnd.position.y = LR;
  rodG.add(rodBeam, bigEnd, smallEnd);

  // ---------------- piston ----------------
  const pistonG = new THREE.Group();
  parts.piston.add(pistonG);
  const pBody = cyl(RB - 0.002, RB - 0.002, 0.085, alu, 36);
  pBody.position.y = PIN_TO_CROWN - 0.0425;
  pistonG.add(pBody);
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(RB - 0.001, 0.0022, 6, 40), MAT.steelDark());
    ring.rotation.x = Math.PI / 2;
    ring.position.y = PIN_TO_CROWN - 0.012 - i * 0.011;
    pistonG.add(ring);
  }
  const pin = cyl(0.012, 0.012, 0.12, steel, 12);
  pin.rotation.x = Math.PI / 2;
  pistonG.add(pin);

  // ---------------- gas in the cylinder ----------------
  const gasMat = own(std(COL.blue, { rough: 0.5, opacity: 0.35, emissive: 0xff6a1a, emissiveI: 0 }));
  gasMat.depthWrite = false;
  const gas = new THREE.Mesh(new THREE.CylinderGeometry(RB - 0.003, RB - 0.003, 1, 32), gasMat);
  gas.renderOrder = 3;
  parts.block.add(gas);

  // ---------------- head (back half, cut open) with ports ----------------
  const headBack = box(0.27, 0.14, 0.1, alu, 0.01);
  headBack.position.set(0, YD + 0.07, -0.055);
  parts.head.add(headBack);
  const portMat = (c: number) => own(std(c, { metal: 0.2, rough: 0.5, emissive: c, emissiveI: 0 }));
  const inPortMat = portMat(0x3fa7ff);
  const exPortMat = portMat(0xff7a1a);
  const port = (sx: number, mat: THREE.Material) => {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * XV, YD + 0.012, 0),
      new THREE.Vector3(sx * (XV + 0.012), YD + 0.05, 0),
      new THREE.Vector3(sx * 0.1, YD + 0.085, 0),
      new THREE.Vector3(sx * 0.17, YD + 0.1, 0),
    ]);
    return new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.017, 10, false), mat);
  };
  parts.head.add(port(-1, inPortMat), port(1, exPortMat));

  // ---------------- valves with springs and buckets ----------------
  const valve = (sx: number) => {
    const g = new THREE.Group();
    g.position.x = sx * XV;
    const head = cyl(0.022, 0.016, 0.008, MAT.steel(), 24);
    head.position.y = YD + 0.006;
    const stem = cyl(0.005, 0.005, 0.15, MAT.steel(), 8);
    stem.position.y = YD + 0.08;
    const spring = new THREE.Mesh(springGeo(0.013, 0.0022, 6, SPRING_LEN, 8), std(COL.yellow, { metal: 0.4, rough: 0.45 }));
    spring.position.y = SPRING_BASE;
    const bucket = cyl(0.017, 0.017, 0.02, MAT.steelDark(), 18);
    bucket.position.y = YD + 0.148;
    g.add(head, stem, spring, bucket);
    parts.valves.add(g);
    return { g, spring };
  };
  const vIn = valve(-1);
  const vEx = valve(1);

  // ---------------- camshafts, sprockets and belt ----------------
  const camShape = new THREE.Shape();
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rr = 0.022 + LIFT * lobe(wrap(a));
    if (i === 0) camShape.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
    else camShape.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  const camGeo = new THREE.ExtrudeGeometry(camShape, { depth: 0.024, bevelEnabled: false });
  camGeo.translate(0, 0, -0.012);
  const cams: THREE.Group[] = [];
  for (const sx of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(sx * XV, YCAM, 0);
    const lobeMesh = new THREE.Mesh(camGeo, std(0xc9d1da, { metal: 0.9, rough: 0.2 }));
    const rod = cyl(0.009, 0.009, 0.17, MAT.steel(), 10);
    rod.rotation.x = Math.PI / 2;
    rod.position.z = -0.075;
    const spr = cyl(0.038, 0.038, 0.012, MAT.steelDark(), 24);
    spr.rotation.x = Math.PI / 2;
    spr.position.z = -0.145;
    const mark = box(0.008, 0.03, 0.004, std(COL.yellow, { rough: 0.5 }));
    mark.position.set(0, 0.022, -0.137);
    g.add(lobeMesh, rod, spr, mark);
    parts.cams.add(g);
    cams.push(g);
  }
  const beltPts = [
    [0.021, -0.006],
    [0.0, -0.023],
    [-0.021, -0.006],
    [-0.083, YCAM - 0.01],
    [-0.066, YCAM + 0.035],
    [-0.03, YCAM + 0.04],
    [0, YCAM + 0.02],
    [0.03, YCAM + 0.04],
    [0.066, YCAM + 0.035],
    [0.083, YCAM - 0.01],
  ].map(([x, y]) => new THREE.Vector3(x, y, -0.145));
  const belt = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(beltPts, true, 'centripetal'), 80, 0.0045, 6, true), std(0x1d2126, { rough: 0.8 }));
  parts.cams.add(belt);

  // ---------------- spark plug ----------------
  const plugBody = cyl(0.011, 0.011, 0.1, std(0xeef1f4, { rough: 0.3 }), 16);
  plugBody.position.y = YD + 0.11;
  const plugHex = cyl(0.016, 0.016, 0.018, MAT.steel(), 6);
  plugHex.position.y = YD + 0.055;
  const plugTip = cyl(0.004, 0.004, 0.03, MAT.steel(), 8);
  plugTip.position.y = YD + 0.03;
  const sparkMat = own(std(0xfff3b0, { emissive: 0xfff3b0, emissiveI: 2 }));
  sparkMat.transparent = true;
  const sparkMesh = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 8), sparkMat);
  sparkMesh.position.y = YD + 0.008;
  sparkMesh.visible = false;
  parts.plug.add(plugBody, plugHex, plugTip, sparkMesh);

  // ---------------- pose ----------------
  const cBlue = new THREE.Color(0x3fa7ff);
  const cHot = new THREE.Color(0xffb347);
  const cSmoke = new THREE.Color(0x8a8f96);
  const tmp = new THREE.Color();

  function setAngle(th: number): CycleState {
    const st = cycle(th);
    crankSpin.rotation.z = -th;
    const px = R * Math.sin(th);
    const py = R * Math.cos(th);
    const yPin = pinY(th);
    rodG.position.set(px, py, 0);
    rodG.rotation.z = Math.atan2(px, yPin - py);
    pistonG.position.y = yPin;
    const crown = yPin + PIN_TO_CROWN;
    gas.scale.y = Math.max(0.001, YD - crown);
    gas.position.y = (YD + crown) / 2;

    vIn.g.position.y = -LIFT * st.inLift;
    vEx.g.position.y = -LIFT * st.exLift;
    // the springs sit on the head and squash as the valves open
    vIn.spring.scale.y = 1 - (LIFT * st.inLift) / SPRING_LEN;
    vEx.spring.scale.y = 1 - (LIFT * st.exLift) / SPRING_LEN;
    vIn.spring.position.y = SPRING_BASE + LIFT * st.inLift;
    vEx.spring.position.y = SPRING_BASE + LIFT * st.exLift;
    cams[0].rotation.z = -th / 2 - Math.PI / 4;
    cams[1].rotation.z = -th / 2 + 1.25 * Math.PI;

    // gas colour: fresh mixture, squeezed, burning, exhaust
    if (st.stroke === 0) {
      tmp.copy(cBlue);
      gasMat.opacity = 0.3;
      gasMat.emissiveIntensity = 0;
    } else if (st.stroke === 1) {
      tmp.copy(cBlue);
      gasMat.opacity = 0.3 + 0.35 * (1 - (st.v - 1) / (CR - 1));
      gasMat.emissiveIntensity = 0;
    } else if (st.stroke === 2) {
      const cool = Math.min(1, (st.v - 1) / (CR - 1));
      tmp.copy(cHot).lerp(cSmoke, cool * 0.6);
      gasMat.opacity = 0.55;
      gasMat.emissiveIntensity = st.burn * (1.6 - 1.2 * cool);
    } else {
      tmp.copy(cSmoke);
      gasMat.opacity = 0.32;
      gasMat.emissiveIntensity = 0;
    }
    gasMat.color.copy(tmp);
    inPortMat.emissiveIntensity = 0.7 * st.inLift;
    exPortMat.emissiveIntensity = 0.9 * st.exLift;
    sparkMesh.visible = st.spark > 0;
    sparkMat.opacity = Math.min(1, st.spark * 1.5);
    sparkMesh.scale.setScalar(0.5 + st.spark);
    return st;
  }
  setAngle(0);
  return { root, parts, knob, setAngle };
}

export const STROKES = [
  ['Intake', 'Admisión'],
  ['Squeeze', 'Compresión'],
  ['Bang', 'Explosión'],
  ['Blow', 'Escape'],
] as const;
