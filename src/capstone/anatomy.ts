import * as THREE from 'three';
import { buildCar, type CarModel } from '../three/car';
import { MAT, basic, between, box, cyl, heatColor, own, springGeo, std, unitRod } from '../three/kit';

// A hatchback with the parts that matter inside it, for the capstone and the whole-car hall.
// Car coordinates: front +x, left +z, ground y = 0.

const XF = 1.225;
const XR = -1.225;
const ZW = 0.73;
const WR = 0.31;
/** Wheel order, as buildCar makes them. */
export const WHEELS = ['FL', 'FR', 'RL', 'RR'] as const;

export type HallKey = 'body' | 'engine' | 'cooling' | 'drivetrain' | 'battery' | 'hydraulics' | 'handbrake' | 'exhaust' | 'springs' | 'brakes' | 'wheels';

export interface Anatomy {
  car: CarModel;
  /** Everything above the wheel centres that rises when bigger wheels are fitted. */
  chassis: THREE.Group;
  /** Named parts for tapping and highlighting. */
  obj: Map<string, THREE.Object3D>;
  /** One group per Machine Hall part. */
  groups: Record<HallKey, THREE.Object3D>;
  /** Individual wheels and brake corners, for exploding outwards. */
  corners: { wheel: THREE.Object3D; brake: THREE.Object3D; side: number }[];
  setXray(on: boolean, wheels?: boolean): void;
  /** Body pose on its springs: rise in metres, pitch in radians (+ = nose up). */
  setRide(dy: number, pitch: number): void;
  /** Turn the wheels and brake discs to this angle (radians). */
  spin(a: number): void;
  setWheelScale(s: number): void;
  /** Handbrake lever, 0 = down, 1 = at its top stop. */
  setLever(k: number): void;
  setCableSlack(slack: boolean): void;
  /** Brake pedal, 0 = released, 1 = on the floor. */
  setPedal(k: number): void;
  setFan(a: number): void;
  /** 0..1 heat colours for the engine and the coolant on its way to the radiator. */
  setHeat(engine: number, hose: number): void;
  setBootLight(on: boolean): void;
  setCrack(k: number): void;
  setBolts(loose: boolean): void;
  setBalanceWeight(missing: boolean): void;
  setHoseWet(wet: boolean): void;
  setSoftSprings(soft: boolean): void;
  /** Steering wheel angle (radians), for shake. */
  setSteer(a: number): void;
}

function tube(points: [number, number, number][], r: number, mat: THREE.Material, seg = 28): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
    false,
    'centripetal',
  );
  return new THREE.Mesh(new THREE.TubeGeometry(curve, seg, r, 6, false), mat);
}

function rodX(r: number, len: number, mat: THREE.Material, seg = 14): THREE.Mesh {
  const m = cyl(r, r, len, mat, seg);
  m.rotation.z = Math.PI / 2;
  return m;
}

function rodZ(r: number, len: number, mat: THREE.Material, seg = 14): THREE.Mesh {
  const m = cyl(r, r, len, mat, seg);
  m.rotation.x = Math.PI / 2;
  return m;
}

export function buildAnatomy(color = 0x2f6fb3): Anatomy {
  const car = buildCar(color);
  const obj = new Map<string, THREE.Object3D>();
  const named = <T extends THREE.Object3D>(id: string, o: T): T => {
    o.name = id;
    obj.set(id, o);
    return o;
  };

  // ---------- body shell and cabin (sprung) ----------
  const chassis = new THREE.Group();
  car.group.add(chassis);
  chassis.add(car.body);
  const bodyG = named('body', new THREE.Group());
  const shellG = new THREE.Group();
  for (const m of [...car.body.children]) shellG.add(m);
  bodyG.add(shellG);
  car.body.add(bodyG);

  const seatMat = std(0x2a2f36, { metal: 0, rough: 0.85 });
  const cabin = named('cabin', new THREE.Group());
  for (const z of [0.36, -0.36]) {
    const base = box(0.46, 0.1, 0.42, seatMat, 0.04);
    base.position.set(0.05, 0.47, z);
    const back = box(0.1, 0.55, 0.42, seatMat, 0.04);
    back.position.set(-0.2, 0.78, z);
    back.rotation.z = 0.16;
    cabin.add(base, back);
  }
  const bench = box(0.45, 0.1, 1.2, seatMat, 0.04);
  bench.position.set(-0.85, 0.48, 0);
  const benchBack = box(0.1, 0.5, 1.2, seatMat, 0.04);
  benchBack.position.set(-1.1, 0.76, 0);
  benchBack.rotation.z = 0.2;
  const dash = box(0.22, 0.2, 1.4, std(0x23272d, { metal: 0.1, rough: 0.7 }), 0.04);
  dash.position.set(0.74, 0.78, 0);
  cabin.add(bench, benchBack, dash);
  bodyG.add(cabin);

  const radio = named('radio', box(0.03, 0.08, 0.2, std(0x111418, { metal: 0.3, rough: 0.4, emissive: 0x3fa7ff, emissiveI: 0.25 }), 0.01));
  radio.position.set(0.625, 0.79, 0);
  bodyG.add(radio);

  const steer = named('steering', new THREE.Group());
  steer.position.set(0.47, 0.86, 0.36);
  const wheelRing = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.018, 8, 28), std(0x1b1e22, { rough: 0.6 }));
  wheelRing.rotation.y = Math.PI / 2;
  const spokeS = box(0.02, 0.26, 0.03, std(0x1b1e22, { rough: 0.6 }));
  const column = rodX(0.02, 0.28, MAT.steelDark());
  column.position.set(0.14, 0, 0);
  const steerInner = new THREE.Group();
  steerInner.add(wheelRing, spokeS);
  steer.add(steerInner, column);
  steer.rotation.z = -0.35;
  bodyG.add(steer);

  // boot light, inside the boot
  const lampOff = std(0xe8e2cf, { rough: 0.3 });
  const lampOn = std(0xfff1b8, { rough: 0.3, emissive: 0xffd36a, emissiveI: 1.6 });
  const bootLamp = box(0.06, 0.03, 0.1, lampOff, 0.01);
  bootLamp.position.set(-1.9, 0.84, 0.4);
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), own(basic(0xffd36a, 0.28)));
  (glow.material as THREE.MeshBasicMaterial).depthWrite = false;
  glow.position.copy(bootLamp.position);
  glow.visible = false;
  const bootLight = named('bootLight', new THREE.Group());
  bootLight.add(bootLamp, glow);
  bodyG.add(bootLight);

  // ---------- engine ----------
  const engine = named('engine', new THREE.Group());
  const blockMat = own(std(0x8f979f, { metal: 0.6, rough: 0.45 }));
  const block = box(0.42, 0.36, 0.58, blockMat, 0.03);
  block.position.set(1.32, 0.56, 0.06);
  const coverMat = own(std(0x30343a, { metal: 0.3, rough: 0.5 }));
  const cover = box(0.36, 0.07, 0.52, coverMat, 0.02);
  cover.position.set(1.31, 0.775, 0.06);
  const sump = box(0.3, 0.08, 0.46, MAT.steelDark(), 0.02);
  sump.position.set(1.4, 0.34, 0.06);
  const crankP = rodZ(0.075, 0.03, MAT.steel(), 20);
  crankP.position.set(1.32, 0.45, 0.39);
  const alt = named('alternator', new THREE.Group());
  const altBody = rodZ(0.06, 0.12, std(0xb9c0c8, { metal: 0.7, rough: 0.35 }), 16);
  altBody.position.set(1.58, 0.62, 0.27);
  const altP = rodZ(0.035, 0.03, MAT.steel(), 14);
  altP.position.set(1.58, 0.62, 0.39);
  alt.add(altBody, altP);
  const beltMat = std(0x15171a, { rough: 0.8 });
  const beltA = unitRod(0.008, beltMat);
  between(beltA, new THREE.Vector3(1.3, 0.524, 0.39), new THREE.Vector3(1.565, 0.653, 0.39));
  const beltB = unitRod(0.008, beltMat);
  between(beltB, new THREE.Vector3(1.345, 0.38, 0.39), new THREE.Vector3(1.605, 0.594, 0.39));
  engine.add(block, cover, sump, crankP, alt, beltA, beltB);
  car.body.add(engine);

  // ---------- cooling: radiator, fan, thermostat, hoses ----------
  const cooling = named('cooling', new THREE.Group());
  const radiator = named('radiator', box(0.05, 0.36, 1.0, std(0x6c757f, { metal: 0.5, rough: 0.5 }), 0.01));
  radiator.position.set(1.85, 0.53, 0);
  const fan = named('fan', new THREE.Group());
  fan.position.set(1.77, 0.53, 0.12);
  const fanRing = new THREE.Mesh(new THREE.TorusGeometry(0.165, 0.012, 6, 28), MAT.rubber());
  fanRing.rotation.y = Math.PI / 2;
  const blades = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const b = box(0.008, 0.14, 0.05, std(0x2a2e33, { rough: 0.6 }));
    b.position.y = 0.075;
    b.rotation.y = 0.5;
    const arm = new THREE.Group();
    arm.rotation.x = (i / 5) * Math.PI * 2;
    arm.add(b);
    blades.add(arm);
  }
  const fanHub = rodX(0.03, 0.05, MAT.steelDark());
  fan.add(fanRing, blades, fanHub);
  const thermostat = named('thermostat', cyl(0.04, 0.04, 0.07, std(0xa8b0b8, { metal: 0.7, rough: 0.35 }), 14));
  thermostat.position.set(1.57, 0.76, -0.05);
  const hoseHotMat = own(std(0x1b1e22, { rough: 0.7 }));
  const topHose = named('topHose', tube([[1.6, 0.78, -0.05], [1.7, 0.79, -0.13], [1.82, 0.68, -0.24]], 0.024, hoseHotMat));
  const bottomHose = named('bottomHose', tube([[1.82, 0.4, -0.3], [1.68, 0.36, -0.26], [1.54, 0.43, -0.18]], 0.024, own(std(0x1b1e22, { rough: 0.7 }))));
  cooling.add(radiator, fan, thermostat, topHose, bottomHose);
  car.body.add(cooling);

  // ---------- battery ----------
  const battery = named('battery', new THREE.Group());
  const batt = box(0.2, 0.17, 0.14, std(0x24282e, { rough: 0.6 }), 0.015);
  batt.position.set(1.64, 0.56, -0.47);
  const tPos = cyl(0.014, 0.014, 0.03, std(0xd63a3a, { rough: 0.5 }), 10);
  tPos.position.set(1.7, 0.66, -0.44);
  const tNeg = cyl(0.014, 0.014, 0.03, std(0x2b2b2b, { rough: 0.5 }), 10);
  tNeg.position.set(1.58, 0.66, -0.44);
  battery.add(batt, tPos, tNeg);
  car.body.add(battery);

  // ---------- gearbox and driveshafts ----------
  const drivetrain = named('gearbox', new THREE.Group());
  const gbox = box(0.34, 0.3, 0.22, std(0x9aa2aa, { metal: 0.6, rough: 0.45 }), 0.04);
  gbox.position.set(1.24, 0.5, -0.36);
  drivetrain.add(gbox);
  car.body.add(drivetrain);
  const shafts = new THREE.Group();
  const shaftL = rodZ(0.02, 0.9, MAT.steelDark(), 10);
  shaftL.position.set(XF, WR, 0.15);
  const shaftR = rodZ(0.02, 0.3, MAT.steelDark(), 10);
  shaftR.position.set(XF, WR, -0.45);
  shafts.add(shaftL, shaftR);
  chassis.add(shafts);

  // ---------- brake hydraulics: pedal, master cylinder, lines ----------
  const hyd = new THREE.Group();
  const pedal = named('pedal', new THREE.Group());
  pedal.position.set(0.72, 0.62, 0.38);
  const pedalArm = box(0.02, 0.22, 0.02, MAT.steelDark());
  pedalArm.position.y = -0.11;
  const pedalPad = box(0.025, 0.06, 0.08, MAT.rubber(), 0.008);
  pedalPad.position.set(-0.01, -0.22, 0);
  pedal.add(pedalArm, pedalPad);
  const master = named('master', new THREE.Group());
  const booster = rodX(0.1, 0.1, std(0x1f2328, { metal: 0.4, rough: 0.5 }), 20);
  booster.position.set(0.95, 0.7, 0.42);
  const mcyl = rodX(0.032, 0.16, MAT.steel());
  mcyl.position.set(1.08, 0.7, 0.42);
  master.add(booster, mcyl);
  const reservoir = named('reservoir', new THREE.Group());
  const resv = box(0.1, 0.07, 0.09, std(0xf0ead8, { rough: 0.4, opacity: 0.6 }), 0.012);
  resv.position.set(1.08, 0.775, 0.42);
  const fluidLow = box(0.088, 0.02, 0.078, std(0xc9a43a, { rough: 0.3 }));
  fluidLow.position.set(1.08, 0.752, 0.42);
  reservoir.add(resv, fluidLow);
  const lineMat = std(0xc98a4b, { metal: 0.6, rough: 0.35 });
  const lines = named('lines', new THREE.Group());
  lines.add(
    tube([[1.08, 0.7, 0.42], [0.97, 0.52, 0.45], [0.9, 0.31, 0.45], [0.2, 0.3, 0.45], [-0.95, 0.31, 0.45]], 0.008, lineMat, 40),
    tube([[0.9, 0.31, 0.45], [1.0, 0.36, 0.55], [1.07, 0.42, 0.6]], 0.008, lineMat),
    tube([[0.9, 0.31, 0.45], [0.9, 0.31, 0], [0.9, 0.31, -0.45], [1.0, 0.36, -0.55], [1.07, 0.42, -0.6]], 0.008, lineMat),
    tube([[0.9, 0.31, -0.45], [0.2, 0.3, -0.45], [-0.95, 0.31, -0.45], [-1.12, 0.4, -0.55], [-1.36, 0.44, -0.6]], 0.008, lineMat, 40),
  );
  const hoseMat = own(std(0x16181b, { rough: 0.7, emissive: 0xc9a43a, emissiveI: 0 }));
  const hoseRL = named('hoseRL', tube([[-0.95, 0.31, 0.45], [-1.12, 0.4, 0.55], [-1.36, 0.44, 0.6]], 0.016, hoseMat));
  const drip = new THREE.Mesh(new THREE.CircleGeometry(0.12, 18), own(basic(0xc9a43a, 0.55)));
  drip.rotation.x = -Math.PI / 2;
  drip.position.set(-1.2, 0.006, 0.55);
  drip.visible = false;
  obj.set('drip', drip);
  hyd.add(pedal, master, reservoir, lines, hoseRL);
  car.body.add(hyd);
  car.group.add(drip);

  // ---------- handbrake: lever and cables ----------
  const handbrake = new THREE.Group();
  const lever = named('lever', new THREE.Group());
  lever.position.set(-0.1, 0.46, 0);
  const leverArm = box(0.3, 0.035, 0.045, std(0x2a2e33, { rough: 0.6 }), 0.01);
  leverArm.position.x = 0.15;
  const grip = box(0.12, 0.05, 0.055, MAT.rubber(), 0.02);
  grip.position.x = 0.27;
  lever.add(leverArm, grip);
  const console_ = box(0.36, 0.08, 0.12, std(0x23272d, { rough: 0.7 }), 0.02);
  console_.position.set(0.02, 0.4, 0);
  const cable = named('cable', new THREE.Group());
  const cableMat = std(0x9aa2aa, { metal: 0.7, rough: 0.4 });
  let cableFront: THREE.Mesh | null = null;
  const setCableSlack = (slack: boolean) => {
    if (cableFront) {
      cable.remove(cableFront);
      cableFront.geometry.dispose();
    }
    const s = slack ? 0.07 : 0;
    cableFront = tube([[-0.12, 0.36, 0], [-0.3, 0.33 - s * 0.8, 0], [-0.48, 0.31 - s, 0], [-0.75, 0.3, 0]], 0.011, cableMat, 24);
    cable.add(cableFront);
  };
  setCableSlack(true);
  const equal = box(0.04, 0.03, 0.14, MAT.steelDark(), 0.008);
  equal.position.set(-0.75, 0.3, 0);
  cable.add(
    equal,
    tube([[-0.75, 0.3, 0.06], [-1.05, 0.31, 0.4], [-1.3, 0.38, 0.6]], 0.009, cableMat),
    tube([[-0.75, 0.3, -0.06], [-1.05, 0.31, -0.4], [-1.3, 0.38, -0.6]], 0.009, cableMat),
  );
  handbrake.add(lever, console_, cable);
  car.body.add(handbrake);

  // ---------- exhaust ----------
  const exhaust = named('exhaust', new THREE.Group());
  const pipeMat = std(0x8c8577, { metal: 0.6, rough: 0.55 });
  const pipe = named('pipe', tube([[1.56, 0.52, -0.05], [1.66, 0.38, -0.08], [1.62, 0.18, -0.12], [1.3, 0.14, -0.15], [0.6, 0.14, -0.2], [-0.5, 0.15, -0.25], [-1.33, 0.16, -0.28]], 0.032, pipeMat, 60));
  const muffler = box(0.62, 0.15, 0.34, pipeMat, 0.06);
  muffler.position.set(-1.64, 0.165, -0.3);
  const tail = rodX(0.03, 0.26, pipeMat);
  tail.position.set(-2.05, 0.15, -0.38);
  const shield = named('shield', box(0.7, 0.008, 0.4, std(0xc7ccd2, { metal: 0.8, rough: 0.3 })));
  shield.position.set(-1.64, 0.28, -0.3);
  const bracketMat = std(0x4a4f57, { metal: 0.6, rough: 0.5 });
  const rubberMat = std(0x111214, { rough: 0.9 });
  const rubbers = named('rubbers', new THREE.Group());
  const mkBracket = (x: number, zPlate: number, zFoot: number) => {
    const g = new THREE.Group();
    const plate = box(0.08, 0.1, 0.012, bracketMat);
    plate.position.set(x, 0.27, zPlate);
    const foot = box(0.08, 0.012, Math.abs(zFoot - zPlate) + 0.012, bracketMat);
    foot.position.set(x, 0.226, (zPlate + zFoot) / 2);
    g.add(plate, foot);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.009, 6, 14), rubberMat);
    ring.position.set(x, 0.205, zFoot);
    rubbers.add(ring);
    return g;
  };
  const bracketF = mkBracket(0.3, -0.27, -0.21);
  const bracketR = named('bracket', mkBracket(-1.45, -0.53, -0.47));
  const crackMat = own(basic(0xff3b3b));
  const crack = box(1, 0.006, 0.014, crackMat);
  crack.position.set(-1.45, 0.233, -0.524);
  crack.scale.x = 0.001;
  bracketR.add(crack);
  exhaust.add(pipe, muffler, tail, shield, bracketF, bracketR, rubbers);
  car.body.add(exhaust);

  // ---------- brakes at the four corners (unsprung) ----------
  const brakes = new THREE.Group();
  const discMat = std(0x9aa1a8, { metal: 0.85, rough: 0.3 });
  const caliperMat = std(0xc0392b, { metal: 0.3, rough: 0.45 });
  const discs: THREE.Mesh[] = [];
  const corners: Anatomy['corners'] = [];
  car.wheels.forEach((w, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const x = i < 2 ? XF : XR;
    const g = named(`brake${WHEELS[i]}`, new THREE.Group());
    const disc = rodZ(0.2, 0.03, discMat, 28);
    disc.position.set(x, WR, side * 0.6);
    const cal = box(0.1, 0.11, 0.07, caliperMat, 0.02);
    cal.position.set(x - 0.16, WR + 0.12, side * 0.6);
    cal.rotation.z = 0.6;
    g.add(disc, cal);
    discs.push(disc);
    brakes.add(g);
    named(`wheel${WHEELS[i]}`, w);
    corners.push({ wheel: w, brake: g, side });
  });
  chassis.add(brakes);

  // wheel details: balance weights and bolts
  const weightMat = std(0x5b6168, { metal: 0.7, rough: 0.4 });
  const patchMat = std(0xe9edf1, { metal: 0.3, rough: 0.2 });
  const boltMat = std(0xc2c8ce, { metal: 0.9, rough: 0.25 });
  let flWeight: THREE.Mesh | null = null;
  let flPatch: THREE.Mesh | null = null;
  const frBolts: THREE.Mesh[] = [];
  car.wheels.forEach((w, i) => {
    const side = i % 2 === 0 ? 1 : -1;
    const wt = box(0.05, 0.016, 0.02, weightMat);
    wt.position.set(0, 0.182, side * 0.1);
    w.add(wt);
    if (i === 0) {
      flWeight = wt;
      flPatch = box(0.05, 0.004, 0.02, patchMat);
      flPatch.position.set(0, 0.172, side * 0.1);
      flPatch.visible = false;
      w.add(flPatch);
    }
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const b = rodZ(0.011, 0.03, boltMat, 8);
      b.position.set(Math.cos(a) * 0.065, Math.sin(a) * 0.065, side * 0.128);
      w.add(b);
      if (i === 1) frBolts.push(b);
    }
  });
  const boltsFR = named('boltsFR', new THREE.Group());
  // a tap target over the bolt circle (the bolts themselves spin with the wheel)
  const hidden = own(basic(0xffffff));
  hidden.visible = false;
  const boltTarget = rodZ(0.1, 0.01, hidden, 16);
  boltTarget.position.set(XF, WR, -ZW - 0.13);
  boltsFR.add(boltTarget);
  car.group.add(boltsFR);

  // ---------- springs, shock absorbers, bump stops ----------
  const springs = named('springs', new THREE.Group());
  const springMat = own(std(0x3ddc84, { metal: 0.4, rough: 0.4 }));
  const softMat = own(std(0xf0a23a, { metal: 0.4, rough: 0.4 }));
  const damperMat = std(0x30353b, { metal: 0.5, rough: 0.4 });
  const rodMat = MAT.steel();
  type Spring = { mesh: THREE.Mesh; x: number; z: number; bottom: number; top: number; rest: number; rear: boolean };
  const springList: Spring[] = [];
  type Damper = { body: THREE.Mesh; rod: THREE.Mesh; x: number; z: number; bottom: number; top: number };
  const damperList: Damper[] = [];
  const rearSprings = named('rearSprings', new THREE.Group());
  const rearDampers = named('rearDampers', new THREE.Group());
  const bumpStops = named('bumpStops', new THREE.Group());
  const frontSprings = named('frontSprings', new THREE.Group());
  for (const [x, z, rear] of [
    [XF, 0.56, false],
    [XF, -0.56, false],
    [XR, 0.5, true],
    [XR, -0.5, true],
  ] as [number, number, boolean][]) {
    const bottom = rear ? 0.36 : 0.5;
    const top = rear ? 0.64 : 0.8;
    const rest = top - bottom;
    const m = new THREE.Mesh(springGeo(rear ? 0.065 : 0.06, 0.011, rear ? 6 : 5.5, 1, 8), springMat);
    m.position.set(x, bottom, z);
    m.scale.y = rest;
    (rear ? rearSprings : frontSprings).add(m);
    springList.push({ mesh: m, x, z, bottom, top, rest, rear });
    const dx = rear ? x - 0.2 : x;
    const db = rear ? 0.33 : 0.36;
    const dt = rear ? 0.66 : 0.82;
    const body = cyl(0.026, 0.026, 1, damperMat, 12);
    const rod = cyl(0.011, 0.011, 1, rodMat, 8);
    (rear ? rearDampers : frontSprings).add(body, rod);
    damperList.push({ body, rod, x: dx, z, bottom: db, top: dt });
    if (rear) {
      const bs = cyl(0.03, 0.03, 0.06, MAT.rubber(), 12);
      bs.position.set(x, top - 0.05, z);
      bumpStops.add(bs);
    }
  }
  springs.add(frontSprings, rearSprings, rearDampers, bumpStops);
  chassis.add(springs);

  const tmp = new THREE.Vector3();
  function updateSuspension() {
    car.body.updateMatrix();
    for (const s of springList) {
      tmp.set(s.x, s.top, s.z).applyMatrix4(car.body.matrix);
      const len = Math.max(0.05, tmp.y - s.bottom);
      s.mesh.scale.y = len;
    }
    damperList.forEach((d) => {
      tmp.set(d.x, d.top, d.z).applyMatrix4(car.body.matrix);
      const topY = tmp.y;
      const bodyLen = (d.top - d.bottom) * 0.55;
      d.body.scale.y = bodyLen;
      d.body.position.set(d.x, d.bottom + bodyLen / 2, d.z);
      const rodLen = Math.max(0.02, topY - (d.bottom + bodyLen));
      d.rod.scale.y = rodLen;
      d.rod.position.set(d.x, d.bottom + bodyLen + rodLen / 2, d.z);
    });
    bumpStops.children.forEach((b, i) => {
      const s = springList[2 + i];
      tmp.set(s.x, s.top - 0.05, s.z).applyMatrix4(car.body.matrix);
      b.position.set(s.x, tmp.y, s.z);
    });
  }
  updateSuspension();

  // ---------- x-ray ----------
  const ghostBody = own(std(0x9fd2ff, { metal: 0, rough: 0.2, opacity: 0.1 }));
  ghostBody.depthWrite = false;
  const ghostWheel = own(std(0x202429, { metal: 0, rough: 0.9, opacity: 0.2 }));
  ghostWheel.depthWrite = false;
  const saved = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  const tyreMeshes: THREE.Mesh[] = [];
  car.wheels.forEach((w) => w.children.slice(0, 4).forEach((m) => tyreMeshes.push(m as THREE.Mesh)));
  let xr = '';
  function setXray(on: boolean, wheels = false) {
    const key = on ? (wheels ? 'all' : 'body') : '';
    if (key === xr) return;
    saved.forEach((mat, m) => (m.material = mat));
    saved.clear();
    xr = key;
    if (!on) return;
    shellG.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      saved.set(m, m.material);
      m.material = ghostBody;
    });
    if (wheels)
      for (const m of tyreMeshes) {
        saved.set(m, m.material);
        m.material = ghostWheel;
      }
  }

  // ---------- state setters ----------
  let rideDy = 0;
  let ridePitch = 0;
  function placeBody() {
    car.body.position.y = rideDy;
    car.body.rotation.z = ridePitch;
    updateSuspension();
  }
  const engineCold = new THREE.Color(0x8f979f);
  const coverCold = new THREE.Color(0x30343a);
  const hoseCold = new THREE.Color(0x1b1e22);
  const hc = new THREE.Color();

  const groups: Record<HallKey, THREE.Object3D> = {
    body: bodyG,
    engine,
    cooling,
    drivetrain,
    battery,
    hydraulics: hyd,
    handbrake,
    exhaust,
    springs,
    brakes,
    wheels: new THREE.Group(),
  };
  obj.set('hydraulics', hyd);
  obj.set('handbrake', handbrake);
  obj.set('brakes', brakes);

  return {
    car,
    chassis,
    obj,
    groups,
    corners,
    setXray,
    setRide(dy, pitch) {
      rideDy = dy;
      ridePitch = pitch;
      placeBody();
    },
    spin(a) {
      car.spinWheels(a);
      for (const d of discs) d.rotation.y = -a;
    },
    setWheelScale(s) {
      for (const w of car.wheels) {
        w.scale.setScalar(s);
        w.position.y = WR * s;
      }
      chassis.position.y = WR * (s - 1);
      boltsFR.position.y = WR * (s - 1);
    },
    setLever(k) {
      lever.rotation.z = 0.1 + 0.62 * k;
    },
    setCableSlack,
    setPedal(k) {
      pedal.rotation.z = 0.55 * k;
    },
    setFan(a) {
      blades.rotation.x = a;
    },
    setHeat(e, hose) {
      heatColor(0.15 + e * 0.75, hc);
      blockMat.color.copy(engineCold).lerp(hc, e);
      blockMat.emissive.copy(hc);
      blockMat.emissiveIntensity = e * 0.55;
      coverMat.color.copy(coverCold).lerp(hc, e * 0.7);
      heatColor(0.15 + hose * 0.75, hc);
      hoseHotMat.color.copy(hoseCold).lerp(hc, hose);
      hoseHotMat.emissive.copy(hc);
      hoseHotMat.emissiveIntensity = hose * 0.6;
    },
    setBootLight(on) {
      bootLamp.material = on ? lampOn : lampOff;
      glow.visible = on;
    },
    setCrack(k) {
      crack.scale.x = Math.max(0.001, 0.06 * k);
      crack.position.x = -1.45 + 0.04 - 0.03 * k;
    },
    setBolts(loose) {
      frBolts.forEach((b, k) => {
        const out = loose ? (k % 2 === 0 ? 0.03 : 0.012) : 0;
        b.position.z = -(0.128 + out);
        b.rotation.y = loose ? (k % 2 === 0 ? 0.25 : -0.12) : 0;
      });
    },
    setBalanceWeight(missing) {
      if (flWeight) flWeight.visible = !missing;
      if (flPatch) flPatch.visible = missing;
    },
    setHoseWet(wet) {
      hoseMat.emissiveIntensity = wet ? 0.45 : 0;
      drip.visible = wet;
      fluidLow.scale.y = wet ? 1 : 2.6;
      fluidLow.position.y = wet ? 0.752 : 0.768;
    },
    setSoftSprings(soft) {
      for (const s of springList) if (s.rear) s.mesh.material = soft ? softMat : springMat;
    },
    setSteer(a) {
      steerInner.rotation.x = a;
    },
  };
}

export { XF, XR, ZW, WR };
