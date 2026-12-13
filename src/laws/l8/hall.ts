import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { COL, Exploder, MAT, cyl, gearGeo, own, springGeo, std, tag } from '../../three/kit';
import type { HallModule } from '../types';

const YC = 0.4; // shaft height
const SLOW = 0.1; // drawn 10× slower than real
const IDLE = 800; // rpm

// diaphragm spring: a dished disc that tips about its pivot ring (radius R_F, height Z_F)
const R_F = 0.165;
const Z_F = 0.06;
const S_ENG = 0.2; // cone slope with the pedal up
const S_PRESS = -0.06; // pushed just past flat
const R_TIP = 0.045;
const LIFT = (R_F - 0.205) * (S_PRESS - S_ENG); // how far the plate pulls back (m)
const TIP_TRAVEL = (R_F - R_TIP) * (S_PRESS - S_ENG); // release bearing travel (negative: toward the flywheel)
const FORK_IN = 0.1; // fork: pivot to bearing
const FORK_OUT = 0.46; // pivot to slave-cylinder rod

/** A solid of revolution around the Z axis from an anticlockwise (radius, z) outline. */
function lathe(profile: [number, number][], mat: THREE.Material, seg = 48, phiStart = 0, phiLength = Math.PI * 2): THREE.Mesh {
  const g = new THREE.LatheGeometry(
    profile.map(([r, z]) => new THREE.Vector2(r, z)),
    seg,
    phiStart,
    phiLength,
  );
  g.rotateX(Math.PI / 2);
  return new THREE.Mesh(g, mat);
}
const ringZ = (r0: number, r1: number, z0: number, z1: number, mat: THREE.Material, seg = 48) =>
  lathe(
    [
      [r0, z0],
      [r1, z0],
      [r1, z1],
      [r0, z1],
      [r0, z0],
    ],
    mat,
    seg,
  );
/** A cylinder along Z. */
function rodZ(r: number, z0: number, z1: number, mat: THREE.Material, seg = 16, x = 0, y = 0): THREE.Mesh {
  const m = cyl(r, r, z1 - z0, mat, seg);
  m.rotation.x = Math.PI / 2;
  m.position.set(x, y, (z0 + z1) / 2);
  return m;
}

/** The diaphragm spring with slope s: 18 fingers pointing in, outer rim pressing the plate. */
function diaphragmGeo(s: number): THREE.BufferGeometry {
  const N = 18;
  const R_O = 0.205;
  const R_SLOT = 0.14;
  const WS = 0.0028;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, R_O, 0, Math.PI * 2, false);
  const P = (r: number, a: number) => new THREE.Vector2(Math.cos(a) * r, Math.sin(a) * r);
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2;
    const b = a + Math.PI / N; // slot centre line
    const a0 = a - Math.PI / N + WS / R_TIP;
    const a1 = b - WS / R_TIP;
    for (let k = 0; k <= 3; k++) pts.push(P(R_TIP, a0 + ((a1 - a0) * k) / 3));
    for (const r of [0.07, 0.1, 0.125]) pts.push(P(r, b - WS / r));
    const u = new THREE.Vector2(Math.cos(b), Math.sin(b));
    const v = new THREE.Vector2(-Math.sin(b), Math.cos(b));
    for (let k = 0; k <= 4; k++) {
      const t = -Math.PI / 2 + (Math.PI * k) / 4;
      pts.push(
        u
          .clone()
          .multiplyScalar(R_SLOT + WS * Math.cos(t))
          .add(v.clone().multiplyScalar(WS * Math.sin(t))),
      );
    }
    for (const r of [0.125, 0.1, 0.07]) pts.push(P(r, b + WS / r));
  }
  shape.holes.push(new THREE.Path(pts));
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.004, bevelEnabled: false, curveSegments: 64 });
  const pos = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i), pos.getY(i));
    pos.setZ(i, pos.getZ(i) + Z_F + (R_F - r) * s);
  }
  g.computeVertexNormals();
  return g;
}

const mod: HallModule = {
  title: l('Flywheel and clutch', 'Volante y embrague'),
  blurb: l(
    'Between the engine and the gearbox. The heavy flywheel stores spin, to smooth out the engine’s bursts and to carry it through pulling away; the clutch connects and disconnects the two without stopping the engine. Run it to start the engine and work the pedal.',
    'Entre el motor y la caja de cambios. El volante pesado guarda giro, para suavizar los empujones del motor y sostenerlo al arrancar; el embrague conecta y desconecta los dos sin parar el motor. Ponlo en marcha para arrancar el motor y accionar el pedal.',
  ),
  stageOpts: {
    camPos: [0.34, 1.55, 1.5],
    target: [0.02, 0.27, 0.2],
    fov: 36,
    fit: [0.8, 1.32],
    orbit: { minPolar: 0.3, maxPolar: 1.55, minDist: 0.5, maxDist: 4 },
  },

  build(stage) {
    const scene = stage.scene;
    const ex = new Exploder();
    /** One explode group per part, with a spinning group inside. */
    const part = (dir: [number, number, number], dist: number) => {
      const g = new THREE.Group();
      g.position.set(0, YC, 0);
      const spin = new THREE.Group();
      g.add(spin);
      scene.add(g);
      ex.add(g, dir, dist);
      return { g, spin };
    };

    const iron = std(0x5b636d, { metal: 0.55, rough: 0.55 });
    const polished = std(0xd4dae1, { metal: 0.95, rough: 0.16 });
    const black = std(0x23272c, { metal: 0.3, rough: 0.6 });

    // ---- crankshaft end ----
    const crank = part([0, 0, -1], 0.2);
    crank.spin.add(rodZ(0.032, -0.27, -0.07, MAT.steelDark(), 24));
    crank.spin.add(ringZ(0.032, 0.075, -0.078, -0.06, MAT.steelDark()));
    const web = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.034, 32, 1, false, Math.PI / 2, Math.PI), MAT.steelDark());
    web.rotation.x = Math.PI / 2;
    web.position.z = -0.17;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.13, 0.034), MAT.steelDark());
    arm.position.set(0, 0.055, -0.17);
    crank.spin.add(web, arm, rodZ(0.026, -0.25, -0.187, MAT.steel(), 20, 0, 0.085));

    // ---- flywheel with ring gear ----
    const fly = part([0, 0, -1], 0.05);
    fly.spin.add(
      lathe(
        [
          [0.03, -0.06],
          [0.28, -0.06],
          [0.29, -0.05],
          [0.29, -0.002],
          [0.288, 0],
          [0.1, 0],
          [0.1, -0.02],
          [0.03, -0.02],
          [0.03, -0.06],
        ],
        iron,
        64,
      ),
    );
    const face = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.226, 64), polished);
    face.position.z = 0.0006;
    fly.spin.add(face);
    const ringGear = new THREE.Mesh(gearGeo(100, 0.006, 0.022, 0.284), MAT.steel());
    ringGear.position.z = -0.035;
    fly.spin.add(ringGear);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const b = cyl(0.011, 0.011, 0.008, MAT.steel(), 6);
      b.rotation.x = Math.PI / 2;
      b.position.set(Math.cos(a) * 0.062, Math.sin(a) * 0.062, -0.016);
      fly.spin.add(b);
    }

    // ---- starter motor (fixed to the engine) ----
    const PHI = (200 * Math.PI) / 180;
    const SX = Math.cos(PHI) * 0.33;
    const SY = Math.sin(PHI) * 0.33;
    const starter = part([-1, -0.35, -0.2], 0.16);
    starter.spin.add(rodZ(0.05, -0.28, -0.1, std(0x30353b, { metal: 0.4, rough: 0.5 }), 24, SX, SY));
    starter.spin.add(rodZ(0.054, -0.11, -0.094, MAT.steel(), 24, SX, SY));
    const solenoid = rodZ(0.024, -0.26, -0.12, MAT.steel(), 16, SX + 0.0, SY + 0.07);
    starter.spin.add(solenoid);
    const pinionG = new THREE.Group();
    pinionG.position.set(SX, SY, 0);
    const pinion = new THREE.Mesh(gearGeo(10, 0.006, 0.022, 0), MAT.steel());
    pinionG.add(pinion, rodZ(0.01, -0.1, -0.02, MAT.steel(), 10));
    starter.spin.add(pinionG);
    const PIN_OUT = -0.075;
    const PIN_IN = -0.035;
    pinionG.position.z = PIN_OUT;
    pinion.position.z = 0;

    // ---- clutch disc ----
    const disc = part([0, 0, 1], 0.12);
    const discIn = new THREE.Group(); // slides a little when released
    disc.spin.add(discIn);
    const lining = own(std(0x6e5a48, { rough: 0.95, emissive: 0xff5a1a, emissiveI: 0 }));
    discIn.add(ringZ(0.12, 0.215, 0.0, 0.006, lining, 64), ringZ(0.12, 0.215, 0.012, 0.018, lining, 64));
    discIn.add(ringZ(0.045, 0.205, 0.006, 0.012, MAT.steel(), 64));
    discIn.add(ringZ(0.022, 0.045, -0.012, 0.04, MAT.steelDark(), 24));
    const hubSpring = springGeo(0.011, 0.003, 5, 0.046, 8);
    hubSpring.translate(0, -0.023, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const sp = new THREE.Mesh(hubSpring, std(COL.yellow, { metal: 0.4, rough: 0.45 }));
      sp.position.set(Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.009);
      sp.rotation.z = a;
      discIn.add(sp);
    }

    // ---- pressure plate and cover ----
    const plate = part([0, 0, 1], 0.24);
    const plateIn = lathe(
      [
        [0.12, 0.018],
        [0.215, 0.018],
        [0.215, 0.048],
        [0.205, 0.048],
        [0.205, 0.052],
        [0.195, 0.052],
        [0.195, 0.048],
        [0.12, 0.048],
        [0.12, 0.018],
      ],
      iron,
      64,
    );
    plate.spin.add(plateIn);
    const coverMat = std(0xaab3bd, { metal: 0.75, rough: 0.35 });
    plate.spin.add(ringZ(0.239, 0.275, 0, 0.004, coverMat, 64));
    const coverProfile: [number, number][] = [
      [0.235, 0.004],
      [0.239, 0.004],
      [0.239, 0.072],
      [0.17, 0.072],
      [0.17, 0.068],
      [0.235, 0.068],
      [0.235, 0.004],
    ];
    for (let i = 0; i < 3; i++) plate.spin.add(lathe(coverProfile, coverMat, 16, (i * 2 * Math.PI) / 3, 1.4));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      const b = cyl(0.009, 0.009, 0.007, MAT.steel(), 6);
      b.rotation.x = Math.PI / 2;
      b.position.set(Math.cos(a) * 0.257, Math.sin(a) * 0.257, 0.0075);
      plate.spin.add(b);
    }
    const pivot = new THREE.Mesh(new THREE.TorusGeometry(R_F, 0.002, 6, 64), MAT.steel());
    pivot.position.z = 0.066;
    plate.spin.add(pivot);

    // ---- diaphragm spring (morphs from dished to pushed-through) ----
    const dia = part([0, 0, 1], 0.35);
    const diaGeo = diaphragmGeo(S_ENG);
    const pressed = diaphragmGeo(S_PRESS);
    diaGeo.morphAttributes.position = [pressed.getAttribute('position')];
    diaGeo.morphAttributes.normal = [pressed.getAttribute('normal')];
    const diaMesh = new THREE.Mesh(diaGeo, std(0x45505e, { metal: 0.75, rough: 0.32 }));
    dia.spin.add(diaMesh);
    pressed.dispose();

    // ---- release bearing, fork and slave cylinder (fixed to the gearbox) ----
    const rel = part([0, 0, 1], 0.45);
    const Z_BRG = Z_F + (R_F - R_TIP) * S_ENG + 0.004; // touching the finger tips
    const bearing = lathe(
      [
        [0.036, 0],
        [0.05, 0],
        [0.05, 0.008],
        [0.062, 0.008],
        [0.062, 0.03],
        [0.072, 0.03],
        [0.072, 0.036],
        [0.036, 0.036],
        [0.036, 0],
      ],
      MAT.steel(),
      40,
    );
    bearing.position.z = Z_BRG;
    rel.spin.add(bearing);
    rel.spin.add(ringZ(0.03, 0.034, Z_BRG + 0.036 - 0.04, 0.26, MAT.steelDark(), 24));
    const Z_FORK = Z_BRG + 0.036;
    const fork = new THREE.Group();
    fork.position.set(-FORK_IN, 0, Z_FORK + 0.005);
    const forkMat = std(0x2c3138, { metal: 0.5, rough: 0.5 });
    for (const y of [-0.05, 0.05]) {
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.014, 0.01), forkMat);
      prong.position.set(0.08, y, 0);
      fork.add(prong);
    }
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.114, 0.01), forkMat);
    cross.position.set(0.16, 0, 0);
    const lever = new THREE.Mesh(new THREE.BoxGeometry(FORK_OUT - 0.16, 0.022, 0.01), forkMat);
    lever.position.set((FORK_OUT + 0.16) / 2, 0, 0);
    fork.add(cross, lever);
    rel.spin.add(fork);
    const stud = new THREE.Mesh(new THREE.SphereGeometry(0.014, 14, 10), MAT.steel());
    stud.position.set(-FORK_IN, 0, Z_FORK + 0.012);
    rel.spin.add(stud, rodZ(0.007, Z_FORK + 0.012, 0.26, MAT.steel(), 10, -FORK_IN, 0));
    const SLAVE_X = -FORK_IN + FORK_OUT;
    const Z_SLAVE = Z_FORK + 0.06;
    const slaveMat = std(0xc4ccd5, { metal: 0.85, rough: 0.3 });
    rel.spin.add(rodZ(0.022, Z_SLAVE, Z_SLAVE + 0.1, slaveMat, 20, SLAVE_X, 0));
    rel.spin.add(rodZ(0.006, Z_SLAVE + 0.06, Z_SLAVE + 0.17, std(COL.blue, { metal: 0.2, rough: 0.5 }), 8, SLAVE_X + 0.026, 0.01));
    const slaveRod = cyl(0.006, 0.006, 1, MAT.steel(), 10);
    slaveRod.rotation.x = Math.PI / 2;
    rel.spin.add(slaveRod);

    // ---- gearbox input shaft ----
    const shaft = part([0, 0, 1], 0.55);
    const splines = new THREE.Mesh(gearGeo(16, 0.0025, 0.16, 0), MAT.steel());
    splines.position.z = 0.06;
    shaft.spin.add(splines, rodZ(0.012, -0.05, -0.02, MAT.steel(), 12), rodZ(0.026, 0.14, 0.46, MAT.steel(), 24));
    const inGear = new THREE.Mesh(gearGeo(17, 0.009, 0.05, 0), MAT.steel());
    inGear.position.z = 0.38;
    shaft.spin.add(inGear, ringZ(0.03, 0.056, 0.28, 0.31, black, 32));

    // ---- labels ----
    const phaseTag = tag('', 'yellow');
    const rpmTag = tag('', '');
    let tagsOn = false;
    const tagAt = () => new THREE.Vector3(0, YC + 0.42, 0.05);
    stage.addLabel(phaseTag, tagAt, { dy: -16, visible: () => tagsOn });
    stage.addLabel(rpmTag, tagAt, { dy: 14, visible: () => tagsOn });

    // ---- run: start the engine, then work the pedal ----
    type Phase = 'off' | 'start' | 'down' | 'release' | 'engaged' | 'press' | 'held';
    let phase: Phase = 'off';
    let pt = 0;
    let we = 0; // engine (flywheel) rpm
    let wd = 0; // disc and gearbox rpm
    let press = 0; // 0 pedal up … 1 pedal down
    let locked = true;
    let pinIn = 0;
    let angE = 0;
    let angD = 0;
    let glow = 0;
    const go = (p: Phase) => {
      phase = p;
      pt = 0;
    };

    function pose() {
      crank.spin.rotation.z = fly.spin.rotation.z = plate.spin.rotation.z = dia.spin.rotation.z = angE;
      disc.spin.rotation.z = shaft.spin.rotation.z = angD;
      if (pinIn > 0.02) pinion.rotation.z = PHI + Math.PI + Math.PI / 10 - 10 * (angE - PHI);
      pinionG.position.z = PIN_OUT + (PIN_IN - PIN_OUT) * pinIn;
      diaMesh.morphTargetInfluences![0] = press;
      plateIn.position.z = LIFT * press;
      discIn.position.z = 0.4 * LIFT * press;
      bearing.position.z = Z_BRG + TIP_TRAVEL * press;
      const th = Math.asin(Math.min(0.95, (-TIP_TRAVEL * press) / FORK_IN));
      fork.rotation.y = th;
      const zEnd = Z_FORK + 0.005 + 0.005 - FORK_OUT * Math.sin(th);
      slaveRod.position.set(SLAVE_X - FORK_OUT * (1 - Math.cos(th)), 0, (zEnd + Z_SLAVE) / 2);
      slaveRod.scale.y = Math.max(0.001, Z_SLAVE - zEnd);
      lining.emissiveIntensity = glow * 0.9;
    }
    pose();

    const objects = new Map<string, THREE.Object3D>([
      ['crank', crank.g],
      ['flywheel', fly.g],
      ['starter', starter.g],
      ['disc', disc.g],
      ['plate', plate.g],
      ['diaphragm', dia.g],
      ['release', rel.g],
      ['shaft', shaft.g],
    ]);

    return {
      objects,
      canRun: true,
      parts: [
        {
          id: 'flywheel',
          name: l('Flywheel', 'Volante de inercia'),
          desc: l(
            'About 8 kg of iron with its mass out towards the rim, where it counts most (I = m × r²). It soaks up each power burst and hands it back between them, so the engine turns smoothly, and it carries the engine through the moment you let the clutch out. Its rim carries the ring gear for the starter.',
            'Unos 8 kg de hierro con la masa hacia el borde, donde más cuenta (I = m × r²). Absorbe cada empujón del motor y lo devuelve entre uno y otro, así el motor gira suave, y lo sostiene en el momento en que sueltas el embrague. En el borde lleva la corona para el arranque.',
          ),
          law: 8,
        },
        {
          id: 'crank',
          name: l('Crankshaft', 'Cigüeñal'),
          desc: l(
            'Where the engine’s power comes out. Each cylinder fires once every two turns, so the crank is pushed in bursts: on its own it would surge on every bang and slow down between them.',
            'Por donde sale la potencia del motor. Cada cilindro explota una vez cada dos vueltas, así que el cigüeñal recibe empujones: solo, se aceleraría en cada explosión y se frenaría entre una y otra.',
          ),
          law: 9,
        },
        {
          id: 'starter',
          name: l('Starter motor', 'Motor de arranque'),
          desc: l(
            'A small, fast electric motor. To start the engine its 10-tooth pinion slides into the flywheel’s 100-tooth ring gear: ten times the torque at a tenth of the speed. Once the engine fires, the pinion pulls back out.',
            'Un motor eléctrico chico y rápido. Para arrancar, su piñón de 10 dientes entra en la corona de 100 dientes del volante: diez veces el par a un décimo de la velocidad. Cuando el motor arranca, el piñón se retira.',
          ),
          law: 2,
        },
        {
          id: 'disc',
          name: l('Clutch disc', 'Disco de embrague'),
          desc: l(
            'Friction lining on both faces, like a brake pad. Clamped between the flywheel and the pressure plate, friction makes it turn with the engine. It slides along the shaft’s splines, and the little springs round the hub soften the bite when it grabs.',
            'Forro de fricción en ambas caras, como una pastilla de freno. Apretado entre el volante y el plato de presión, la fricción lo hace girar con el motor. Se desliza por las estrías del eje, y los resortitos del cubo suavizan el tirón cuando agarra.',
          ),
          law: 6,
        },
        {
          id: 'plate',
          name: l('Pressure plate and cover', 'Plato de presión y tapa'),
          desc: l(
            'The cover is bolted to the flywheel and spins with it; the heavy ring inside clamps the disc. Every time you pull away the disc slips for a moment, and that energy turns into heat right here. Ride the clutch and the faces glaze and crack.',
            'La tapa va atornillada al volante y gira con él; el anillo pesado de adentro aprieta el disco. Cada vez que arrancas, el disco patina un momento y esa energía se vuelve calor justo aquí. Si abusas del embrague, las caras se cristalizan y se agrietan.',
          ),
          law: 3,
        },
        {
          id: 'diaphragm',
          name: l('Diaphragm spring', 'Resorte de diafragma'),
          desc: l(
            'A dished steel spring with fingers. Squashed nearly flat, it presses the plate with about 5,000 N. Push the fingers in the middle and it tips about its pivot ring like a lever, lifting the plate off the disc.',
            'Un resorte de acero en forma de plato, con dedos. Casi aplastado, empuja el plato con unos 5000 N. Empuja los dedos del centro y se inclina sobre su anillo de apoyo como una palanca, separando el plato del disco.',
          ),
          law: 4,
        },
        {
          id: 'release',
          name: l('Release bearing and fork', 'Collarín y horquilla'),
          desc: l(
            'Your foot pushes fluid to the small slave cylinder, which pushes the fork. The fork is a lever: it turns a long, light push into a short, strong one that slides the bearing against the spinning fingers.',
            'Tu pie empuja líquido hasta el pequeño cilindro receptor, que empuja la horquilla. La horquilla es una palanca: convierte un empujón largo y suave en uno corto y fuerte que lleva el collarín contra los dedos que giran.',
          ),
          law: 1,
        },
        {
          id: 'shaft',
          name: l('Gearbox input shaft', 'Eje primario de la caja'),
          desc: l(
            'Splined into the clutch disc. With the pedal up it turns with the engine; pedal down, it’s free and slows to a stop, so the gears can change without grinding. From here the gearbox trades speed for torque.',
            'Encaja con estrías en el disco de embrague. Con el pedal arriba gira con el motor; con el pedal pisado queda libre y se detiene, así las marchas cambian sin rascar. Desde aquí la caja cambia velocidad por par.',
          ),
          law: 2,
        },
      ],
      setExplode(v) {
        ex.set(v);
      },
      update(dtRaw, running) {
        const dt = Math.min(dtRaw, 0.05);
        if (running && phase === 'off') go('start');
        if (!running && phase !== 'off') go('off');
        pt += dt;
        let governor = true;
        switch (phase) {
          case 'off':
            governor = false;
            press = Math.max(0, press - dt * 2);
            pinIn = Math.max(0, pinIn - dt * 4);
            we = Math.max(0, we - (we * 1.6 + 20) * dt);
            break;
          case 'start':
            // pedal down, the starter's pinion slides in and cranks; the engine catches
            press = Math.min(1, press + dt * 3);
            pinIn = pt < 1.3 ? Math.min(1, pinIn + dt * 4) : Math.max(0, pinIn - dt * 4);
            governor = pt > 1.15;
            if (!governor && pt > 0.3) we += (250 - we) * Math.min(1, dt * 4);
            if (pt > 1.9) go('down');
            break;
          case 'down':
            if (pt > 0.9) go('release');
            break;
          case 'release':
            press = Math.max(0, 1 - pt / 1.9);
            if ((press === 0 && locked) || pt > 3.2) go('engaged');
            break;
          case 'engaged':
            if (pt > 2.2) go('press');
            break;
          case 'press':
            press = Math.min(1, pt / 0.6);
            if (pt > 0.6) go('held');
            break;
          case 'held':
            if (pt > 1.9) go('release');
            break;
        }
        // the clutch: clamped below ~70% pedal, slipping while the speeds differ
        const c = Math.max(0, Math.min(1, (0.7 - press) / 0.7));
        let slipping = false;
        if (locked && c < 0.35) locked = false;
        if (!locked) {
          const slip = we - wd;
          if (c > 0) {
            const dw = Math.sign(slip) * 950 * c * dt;
            if (Math.abs(dw) >= Math.abs(slip)) {
              if (c >= 0.35) locked = true;
              wd = we;
            } else {
              wd += dw;
              we -= dw * 0.4; // the flywheel pays for it
              slipping = Math.abs(slip) > 15;
            }
          } else wd = Math.max(0, wd - (wd * 1.8 + 8) * dt); // free: the gearbox spins down
        }
        if (governor) we += (IDLE - we) * Math.min(1, dt * 1.6);
        if (locked) wd = we;
        glow = slipping ? Math.min(1, glow + dt * 2.5) : Math.max(0, glow - dt * 1.2);

        angE += (we / 60) * Math.PI * 2 * dt * SLOW;
        angD += (wd / 60) * Math.PI * 2 * dt * SLOW;
        pose();

        const moving = we > 0.5 || wd > 0.5 || press > 0 || pinIn > 0;
        if (phase === 'off' && moving) stage.invalidate(60);
        tagsOn = phase !== 'off';
        if (tagsOn) {
          const P: Record<Exclude<Phase, 'off'>, [string, string, string]> = {
            start: ['Starter cranking the flywheel', 'El arranque gira el volante', 'yellow'],
            down: ['Pedal down: disc free, gearbox stopped', 'Pedal pisado: disco libre, caja quieta', ''],
            release: slipping
              ? ['Pedal coming up: the disc slips…', 'Soltando el pedal: el disco patina…', 'orange']
              : locked
                ? ['Pedal coming up: it grips', 'Soltando el pedal: agarra', 'green']
                : ['Pedal coming up…', 'Soltando el pedal…', ''],
            engaged: ['Engaged: engine and gearbox as one', 'Acoplado: motor y caja como uno', 'green'],
            press: ['Pedal down…', 'Pisando el pedal…', ''],
            held: ['Pedal down: disc free, gearbox slows', 'Pedal pisado: disco libre, la caja se frena', ''],
          };
          const [en, es, cls] = P[phase as Exclude<Phase, 'off'>];
          phaseTag.textContent = tr(l(en, es));
          phaseTag.className = `tag label3d ${cls || 'yellow'}`;
          rpmTag.textContent = `${tr(l('Engine', 'Motor'))} ${num(Math.round(we / 10) * 10)} · ${tr(l('gearbox', 'caja'))} ${num(Math.round(wd / 10) * 10)} rpm`;
        }
      },
    };
  },
};

export default mod;
