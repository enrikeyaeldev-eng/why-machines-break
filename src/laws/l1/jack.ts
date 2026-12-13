import * as THREE from 'three';
import { MAT, box, cyl, std } from '../../three/kit';

export const ARM = 0.2; // scissor arm length (m)
export const YB = 0.07; // bottom pivot height
export const Y_START = 0.085; // half-height when the saddle touches the car
export const Y_END = 0.145; // half-height when the car is lifted 12 cm

export interface Jack {
  group: THREE.Group;
  parts: { base: THREE.Object3D; arms: THREE.Group; screw: THREE.Object3D; crank: THREE.Group; saddle: THREE.Object3D; nut: THREE.Object3D; bearing: THREE.Object3D };
  setHeight(y: number): void;
  setCrank(radius: number): void;
  setCrankAngle(a: number): void;
  setArmsHeavy(hd: boolean): void;
  setGreased(g: boolean): void;
  knobWorld(): THREE.Vector3;
  knobTangent(): THREE.Vector3;
  topY(y: number): number;
}

export function buildJack(): Jack {
  const g = new THREE.Group();
  const paint = std(0xc8372d, { metal: 0.35, rough: 0.45 });
  const dark = std(0x2a2f36, { metal: 0.5, rough: 0.5 });
  const rust = std(0x8a5a3c, { metal: 0.4, rough: 0.8 });
  const greasy = std(0xc9cfd6, { metal: 0.9, rough: 0.18 });

  const base = new THREE.Group();
  const plate = box(0.36, 0.024, 0.13, dark, 0.006);
  plate.position.y = 0.012;
  const foot = box(0.07, 0.05, 0.1, paint, 0.006);
  foot.position.y = 0.045;
  base.add(plate, foot);
  g.add(base);

  const arms = new THREE.Group();
  g.add(arms);
  const armMeshes: THREE.Mesh[] = [];
  for (let i = 0; i < 4; i++) {
    const a = box(ARM, 0.026, 0.085, paint, 0.006);
    arms.add(a);
    armMeshes.push(a);
  }

  const saddle = box(0.13, 0.034, 0.1, dark, 0.008);
  g.add(saddle);
  const bearing = box(0.046, 0.05, 0.11, dark, 0.008);
  const nut = box(0.046, 0.05, 0.11, std(0x9aa3ad, { metal: 0.85, rough: 0.35 }), 0.008);
  g.add(bearing, nut);

  const SCREW_LEN = 0.5;
  const screwGeo = new THREE.CylinderGeometry(0.009, 0.009, SCREW_LEN, 14);
  screwGeo.rotateZ(Math.PI / 2);
  screwGeo.translate(SCREW_LEN / 2, 0, 0);
  const screw = new THREE.Mesh(screwGeo, rust);
  g.add(screw);

  const crank = new THREE.Group();
  const shaft = cyl(0.007, 0.007, 0.1, MAT.steel(), 10);
  shaft.rotation.z = Math.PI / 2;
  shaft.position.x = -0.05;
  const armGeo = new THREE.CylinderGeometry(0.007, 0.007, 1, 10);
  armGeo.translate(0, 0.5, 0);
  const crankArm = new THREE.Mesh(armGeo, MAT.steel());
  crankArm.position.x = -0.1;
  const knob = cyl(0.016, 0.016, 0.075, MAT.handle(), 14);
  knob.rotation.z = Math.PI / 2;
  crank.add(shaft, crankArm, knob);
  g.add(crank);

  let R = 0.2;
  let y = Y_START;
  let ang = 0;

  const placeArm = (m: THREE.Mesh, ax: number, ay: number, bx: number, by: number) => {
    m.position.set((ax + bx) / 2, (ay + by) / 2, 0);
    m.rotation.z = Math.atan2(by - ay, bx - ax);
  };

  const jack: Jack = {
    group: g,
    parts: { base, arms, screw, crank, saddle, nut, bearing },
    setHeight(yy: number) {
      y = yy;
      const x = Math.sqrt(ARM * ARM - y * y);
      const yj = YB + y;
      const yt = YB + 2 * y;
      placeArm(armMeshes[0], 0, YB, -x, yj);
      placeArm(armMeshes[1], 0, YB, x, yj);
      placeArm(armMeshes[2], -x, yj, 0, yt);
      placeArm(armMeshes[3], x, yj, 0, yt);
      armMeshes[0].position.z = armMeshes[3].position.z = 0.0;
      saddle.position.set(0, yt + 0.017, 0);
      bearing.position.set(-x, yj, 0);
      nut.position.set(x, yj, 0);
      screw.position.set(-x - 0.03, yj, 0);
      crank.position.set(-x - 0.03, yj, 0);
    },
    setCrank(r: number) {
      R = r;
      crankArm.scale.y = r;
      knob.position.set(-0.1 - 0.035, r, 0);
      jack.setCrankAngle(ang);
    },
    setCrankAngle(a: number) {
      ang = a;
      crank.rotation.x = a;
    },
    setArmsHeavy(hd: boolean) {
      armMeshes.forEach((m) => m.scale.set(1, hd ? 1.6 : 1, hd ? 1.25 : 1));
    },
    setGreased(gr: boolean) {
      screw.material = gr ? greasy : rust;
    },
    knobWorld() {
      return knob.getWorldPosition(new THREE.Vector3());
    },
    knobTangent() {
      // tangent of the knob's circle (rotation about +X)
      const t = new THREE.Vector3(0, -Math.sin(ang), Math.cos(ang));
      return t.applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()));
    },
    topY(yy: number) {
      return YB + 2 * yy + 0.034;
    },
  };
  jack.setCrank(R);
  jack.setHeight(y);
  return jack;
}

/** Force needed at the crank knob (N) and the cost in turns and hand travel. */
export function jackPhysics(opts: { load: number; pitchMm: number; crankCm: number; greased: boolean }) {
  const eta = opts.greased ? 0.4 : 0.25;
  const p = opts.pitchMm / 1000;
  const R = opts.crankCm / 100;
  const x0 = Math.sqrt(ARM * ARM - Y_START * Y_START);
  const x1 = Math.sqrt(ARM * ARM - Y_END * Y_END);
  const tension = (opts.load * x0) / Y_START; // screw pull at the start (worst case)
  const torque = (tension * p) / (2 * Math.PI * eta);
  const force = torque / R;
  const turns = (2 * (x0 - x1)) / p;
  const travel = turns * 2 * Math.PI * R;
  const lift = 2 * (Y_END - Y_START);
  return { force, turns, travel, lift, eta, workOut: opts.load * lift, workIn: (opts.load * lift) / eta };
}
