import * as THREE from 'three';
import { COL, MAT, box, cyl, std } from './kit';

export interface CarModel {
  group: THREE.Group;
  body: THREE.Group;
  shell: THREE.Mesh;
  /** front-left, front-right, rear-left, rear-right */
  wheels: THREE.Group[];
  wheelR: number;
  track: number;
  wheelbase: number;
  setColor(c: number): void;
  spinWheels(a: number): void;
}

/** Low-poly hatchback. Front points to +X, left side to +Z. Ground at y=0. */
export function buildCar(color = 0x2f6fb3): CarModel {
  const group = new THREE.Group();
  const body = new THREE.Group();
  group.add(body);
  const paint = std(color, { metal: 0.45, rough: 0.35 }).clone();
  paint.userData.shared = false;
  const WB = 2.45;
  const TR = 1.46;
  const WR = 0.31;

  const s = new THREE.Shape();
  s.moveTo(-2.02, 0.32);
  s.lineTo(-WB / 2 - 0.42, 0.32);
  s.absarc(-WB / 2, 0.3, 0.42, Math.PI, 0, true);
  s.lineTo(WB / 2 - 0.42, 0.32);
  s.absarc(WB / 2, 0.3, 0.42, Math.PI, 0, true);
  s.lineTo(1.96, 0.32);
  s.lineTo(1.99, 0.58);
  s.lineTo(1.82, 0.8);
  s.lineTo(0.8, 0.9);
  s.lineTo(-1.72, 0.93);
  s.lineTo(-2.0, 0.86);
  s.lineTo(-2.04, 0.45);
  s.closePath();
  const shellGeo = new THREE.ExtrudeGeometry(s, { depth: 1.62, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 2, curveSegments: 10 });
  shellGeo.translate(0, 0, -0.81);
  const shell = new THREE.Mesh(shellGeo, paint);
  shell.name = 'shell';
  body.add(shell);

  const gs = new THREE.Shape();
  gs.moveTo(0.82, 0.88);
  gs.lineTo(0.16, 1.33);
  gs.lineTo(-1.06, 1.35);
  gs.lineTo(-1.74, 0.91);
  gs.closePath();
  const glassGeo = new THREE.ExtrudeGeometry(gs, { depth: 1.44, bevelEnabled: false });
  glassGeo.translate(0, 0, -0.72);
  const glass = new THREE.Mesh(glassGeo, std(0x16202b, { metal: 0.6, rough: 0.12 }));
  body.add(glass);
  const roof = box(1.28, 0.05, 1.42, paint, 0.02);
  roof.position.set(-0.45, 1.35, 0);
  body.add(roof);
  for (const z of [-0.55, 0.55]) {
    const hl = box(0.05, 0.1, 0.32, std(0xfff4d6, { emissive: 0xfff0c0, emissiveI: 0.6 }), 0.02);
    hl.position.set(1.97, 0.64, z);
    const tl = box(0.05, 0.1, 0.3, std(0xff2a2a, { emissive: 0xff2020, emissiveI: 0.5 }), 0.02);
    tl.position.set(-2.03, 0.72, z);
    body.add(hl, tl);
  }
  const bumperF = box(0.12, 0.14, 1.66, MAT.rubber(), 0.04);
  bumperF.position.set(1.98, 0.38, 0);
  const bumperR = box(0.12, 0.14, 1.66, MAT.rubber(), 0.04);
  bumperR.position.set(-2.05, 0.4, 0);
  body.add(bumperF, bumperR);

  const wheels: THREE.Group[] = [];
  const tireMat = MAT.rubber();
  const rimMat = std(COL.steel, { metal: 0.85, rough: 0.3 });
  for (const [x, z] of [
    [WB / 2, TR / 2],
    [WB / 2, -TR / 2],
    [-WB / 2, TR / 2],
    [-WB / 2, -TR / 2],
  ]) {
    const w = new THREE.Group();
    const tire = cyl(WR, WR, 0.22, tireMat, 28);
    tire.rotation.x = Math.PI / 2;
    const rim = cyl(0.19, 0.19, 0.235, rimMat, 20);
    rim.rotation.x = Math.PI / 2;
    const hub = cyl(0.05, 0.05, 0.25, MAT.steelDark(), 10);
    hub.rotation.x = Math.PI / 2;
    const spoke = box(0.3, 0.04, 0.24, MAT.steelDark());
    w.add(tire, rim, hub, spoke);
    w.position.set(x, WR, z);
    group.add(w);
    wheels.push(w);
  }

  return {
    group,
    body,
    shell,
    wheels,
    wheelR: WR,
    track: TR,
    wheelbase: WB,
    setColor: (c) => paint.color.setHex(c),
    spinWheels: (a) => wheels.forEach((w) => (w.rotation.z = -a)),
  };
}
