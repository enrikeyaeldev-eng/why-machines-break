import * as THREE from 'three';
import { MAT, between, cyl, gearGeo, std, unitRod, box, sphere } from '../../three/kit';

export const WHEEL_R = 0.334;
const CHAIN_MOD = 0.0127 / Math.PI; // 12.7 mm chain pitch → module
export const sprocketR = (n: number) => (CHAIN_MOD * n) / 2;

export interface Bike {
  group: THREE.Group;
  rear: THREE.Group;
  front: THREE.Group;
  crank: THREE.Group;
  ring: THREE.Mesh;
  cog: THREE.Mesh;
  frame: THREE.Group;
  chain: THREE.Mesh;
  tyres: THREE.Mesh[];
  rider: THREE.Group | null;
  setGearing(front: number, rear: number): void;
  /** crank angle (rad); wheels follow through the gearing */
  pedal(angle: number): void;
}

function wheel(): { g: THREE.Group; tyre: THREE.Mesh } {
  const g = new THREE.Group();
  const tyre = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_R - 0.016, 0.017, 8, 40), MAT.rubber());
  const rim = new THREE.Mesh(new THREE.TorusGeometry(WHEEL_R - 0.036, 0.007, 6, 40), std(0xc7ced6, { metal: 0.8, rough: 0.3 }));
  const hub = cyl(0.018, 0.018, 0.1, MAT.steel(), 10);
  hub.rotation.x = Math.PI / 2;
  const pts: number[] = [];
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const z = i % 2 ? 0.035 : -0.035;
    pts.push(0, 0, z, Math.cos(a) * (WHEEL_R - 0.04), Math.sin(a) * (WHEEL_R - 0.04), 0);
  }
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const spokes = new THREE.LineSegments(sg, new THREE.LineBasicMaterial({ color: 0x9aa4b0 }));
  g.add(tyre, rim, hub, spokes);
  return { g, tyre };
}

/** Closed chain path around two sprockets in the XY plane (front at f, rear at r). */
function chainCurve(f: THREE.Vector2, rf: number, r: THREE.Vector2, rr: number, z: number): THREE.CatmullRomCurve3 {
  const d = f.distanceTo(r);
  const base = Math.atan2(r.y - f.y, r.x - f.x);
  const phi = Math.asin((rf - rr) / d);
  const a1 = base - Math.PI / 2 + phi; // normal angle of one straight run
  const a2 = base + Math.PI / 2 - phi; // and of the other
  const on = (c: THREE.Vector2, rad: number, a: number) => new THREE.Vector3(c.x + Math.cos(a) * rad, c.y + Math.sin(a) * rad, z);
  const rear: THREE.Vector3[] = [];
  const front: THREE.Vector3[] = [];
  for (let i = 0; i <= 10; i++) rear.push(on(r, rr, a1 + (a2 - a1) * (i / 10)));
  for (let i = 0; i <= 18; i++) front.push(on(f, rf, a2 + (a1 + Math.PI * 2 - a2) * (i / 18)));
  const run = (p: THREE.Vector3, q: THREE.Vector3) => Array.from({ length: 5 }, (_, i) => p.clone().lerp(q, (i + 1) / 6));
  const pts = [...rear, ...run(rear[rear.length - 1], front[0]), ...front, ...run(front[front.length - 1], rear[0])];
  return new THREE.CatmullRomCurve3(pts, true, 'centripetal');
}

export function buildBike(color = 0x2a9d8f, withRider = false): Bike {
  const group = new THREE.Group();
  const frame = new THREE.Group();
  group.add(frame);
  const paint = std(color, { metal: 0.35, rough: 0.35 });
  const RA = new THREE.Vector3(-0.5, WHEEL_R, 0);
  const FA = new THREE.Vector3(0.52, WHEEL_R, 0);
  const BB = new THREE.Vector3(-0.04, 0.29, 0);
  const SC = new THREE.Vector3(-0.19, 0.82, 0);
  const HT = new THREE.Vector3(0.4, 0.84, 0);
  const HB = new THREE.Vector3(0.43, 0.7, 0);
  const tube = (a: THREE.Vector3, b: THREE.Vector3, r = 0.017, mat: THREE.Material = paint) => {
    const t = unitRod(r, mat, 10);
    between(t, a, b);
    frame.add(t);
  };
  tube(BB, SC, 0.018);
  tube(SC, HT, 0.016);
  tube(BB, HB, 0.02);
  tube(HB, HT, 0.022);
  for (const z of [-0.035, 0.035]) {
    tube(BB.clone().setZ(z * 0.6), RA.clone().setZ(z), 0.009);
    tube(SC.clone().setZ(z * 0.4), RA.clone().setZ(z), 0.008);
    tube(HB.clone().setZ(z * 0.5), FA.clone().setZ(z), 0.011);
  }
  // seat + bars
  const post = unitRod(0.012, MAT.steel(), 8);
  between(post, SC, SC.clone().add(new THREE.Vector3(-0.035, 0.12, 0)));
  const saddle = box(0.24, 0.04, 0.1, MAT.rubber(), 0.02);
  saddle.position.copy(SC).add(new THREE.Vector3(-0.05, 0.15, 0));
  const stem = unitRod(0.012, MAT.steel(), 8);
  between(stem, HT, HT.clone().add(new THREE.Vector3(0.06, 0.08, 0)));
  const bar = cyl(0.011, 0.011, 0.5, MAT.steelDark(), 8);
  bar.rotation.x = Math.PI / 2;
  bar.position.copy(HT).add(new THREE.Vector3(0.07, 0.085, 0));
  const grips = [-0.22, 0.22].map((z) => {
    const g = cyl(0.016, 0.016, 0.1, MAT.rubber(), 8);
    g.rotation.x = Math.PI / 2;
    g.position.copy(HT).add(new THREE.Vector3(0.07, 0.085, z));
    return g;
  });
  frame.add(post, saddle, stem, bar, ...grips);

  const rw = wheel();
  rw.g.position.copy(RA);
  const fw = wheel();
  fw.g.position.copy(FA);
  group.add(rw.g, fw.g);

  // drivetrain on the right (+z) side
  const DZ = 0.06;
  const ringMat = std(0xc9d0d8, { metal: 0.85, rough: 0.28 });
  const ring = new THREE.Mesh(gearGeo(52, CHAIN_MOD, 0.004, 0.03), ringMat);
  ring.position.copy(BB).setZ(DZ);
  const cog = new THREE.Mesh(gearGeo(11, CHAIN_MOD, 0.004, 0.01), std(0xe3c15b, { metal: 0.8, rough: 0.3 }));
  cog.position.copy(RA).setZ(DZ);
  const crank = new THREE.Group();
  crank.position.copy(BB);
  const armR = box(0.17, 0.022, 0.012, MAT.steelDark(), 0.006);
  armR.position.set(0.085, 0, DZ + 0.02);
  const armL = armR.clone();
  armL.position.set(-0.085, 0, -DZ - 0.02);
  const pedR = box(0.09, 0.018, 0.1, MAT.rubber(), 0.006);
  pedR.position.set(0.17, 0, DZ + 0.08);
  const pedL = pedR.clone();
  pedL.position.set(-0.17, 0, -DZ - 0.08);
  const axle = cyl(0.012, 0.012, 0.2, MAT.steel(), 8);
  axle.rotation.x = Math.PI / 2;
  crank.add(armR, armL, pedR, pedL, axle);
  group.add(ring, cog, crank);

  const chainMat = std(0x50565e, { metal: 0.7, rough: 0.5 });
  const chain = new THREE.Mesh(new THREE.BufferGeometry(), chainMat);
  group.add(chain);

  // a simple rider whose legs follow the pedals (2-bone IK in the bike's plane)
  let legs: ((a: number) => void) | null = null;
  let rider: THREE.Group | null = null;
  if (withRider) {
    rider = new THREE.Group();
    const shirt = std(0xe76f51, { rough: 0.8 });
    const pants = std(0x264653, { rough: 0.85 });
    const skin = std(0xd9a27a, { rough: 0.7 });
    const helmet = std(0xffc21a, { rough: 0.4, metal: 0.1 });
    const HIP = new THREE.Vector3(-0.22, 1.0, 0);
    const SH = new THREE.Vector3(-0.03, 1.42, 0);
    const torso = unitRod(0.1, shirt, 10);
    between(torso, HIP, SH);
    const hips = sphere(0.1, pants, 12);
    hips.position.copy(HIP);
    const head = sphere(0.095, skin, 14);
    head.position.copy(SH).add(new THREE.Vector3(0.05, 0.19, 0));
    const lid = new THREE.Mesh(new THREE.SphereGeometry(0.105, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), helmet);
    lid.position.copy(head.position).add(new THREE.Vector3(-0.01, 0.015, 0));
    lid.rotation.z = 0.2;
    rider.add(torso, hips, head, lid);
    for (const z of [-0.17, 0.17]) {
      const arm = unitRod(0.035, shirt, 8);
      between(arm, SH.clone().setZ(z), HT.clone().add(new THREE.Vector3(0.06, 0.085, z * 1.25)));
      const sh = sphere(0.05, shirt, 10);
      sh.position.copy(SH).setZ(z * 0.85);
      rider.add(arm, sh);
    }
    const THIGH = 0.45;
    const SHIN = 0.45;
    type Leg = { thigh: THREE.Mesh; shin: THREE.Mesh; knee: THREE.Mesh; shoe: THREE.Mesh; z: number; side: number };
    const mk = (side: number): Leg => {
      const z = side * 0.09;
      const leg: Leg = { thigh: unitRod(0.055, pants, 8), shin: unitRod(0.045, pants, 8), knee: sphere(0.05, pants, 10), shoe: box(0.12, 0.05, 0.07, MAT.rubber(), 0.015), z, side };
      rider!.add(leg.thigh, leg.shin, leg.knee, leg.shoe);
      return leg;
    };
    const L2 = [mk(1), mk(-1)];
    const hip = new THREE.Vector3();
    const foot = new THREE.Vector3();
    const knee = new THREE.Vector3();
    legs = (a: number) => {
      for (const g of L2) {
        const pa = a + (g.side > 0 ? 0 : Math.PI);
        foot.set(BB.x + Math.cos(pa) * 0.17, BB.y + Math.sin(pa) * 0.17 + 0.03, g.z + g.side * 0.04);
        hip.set(HIP.x, HIP.y, g.z);
        const dx = foot.x - hip.x;
        const dy = foot.y - hip.y;
        const d = Math.min(Math.hypot(dx, dy), THIGH + SHIN - 0.002);
        const th = Math.atan2(dy, dx);
        const al = Math.acos((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d));
        knee.set(hip.x + Math.cos(th + al) * THIGH, hip.y + Math.sin(th + al) * THIGH, (hip.z + foot.z) / 2);
        between(g.thigh, hip, knee);
        between(g.shin, knee, foot);
        g.knee.position.copy(knee);
        g.shoe.position.copy(foot).add(new THREE.Vector3(0.02, 0.0, 0));
      }
    };
    legs(0);
    group.add(rider);
  }

  let nf = 52;
  let nr = 11;
  const bike: Bike = {
    group,
    rear: rw.g,
    front: fw.g,
    crank,
    ring,
    cog,
    frame,
    chain,
    tyres: [rw.tyre, fw.tyre],
    rider,
    setGearing(f, r) {
      nf = f;
      nr = r;
      ring.geometry.dispose();
      ring.geometry = gearGeo(f, CHAIN_MOD, 0.004, 0.03);
      cog.geometry.dispose();
      cog.geometry = gearGeo(r, CHAIN_MOD, 0.004, 0.01);
      chain.geometry.dispose();
      const curve = chainCurve(new THREE.Vector2(BB.x, BB.y), sprocketR(f) + 0.002, new THREE.Vector2(RA.x, RA.y), sprocketR(r) + 0.002, DZ);
      chain.geometry = new THREE.TubeGeometry(curve, 90, 0.0045, 4, true);
    },
    pedal(a) {
      crank.rotation.z = a;
      ring.rotation.z = a;
      const wa = a * (nf / nr);
      cog.rotation.z = wa;
      rw.g.rotation.z = wa;
      fw.g.rotation.z = wa;
      legs?.(a);
    },
  };
  bike.setGearing(52, 11);
  return bike;
}
