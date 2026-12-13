import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { MAT, basic, box, cyl, highlight, own, std, tag } from '../../three/kit';
import { anim, clamp, ease } from '../common';
import type { FixDef, FixState } from '../types';

const RPM = 72;
const PER_DAY = RPM * 60 * 24; // 103,680 turns a day
const NOM = 110; // MPa, bending stress in the shaft just past the shoulder
const YIELD = 430; // MPa, standard steel
const SCALE = 350; // MPa at the top of the stress colours

const filletR = (s: FixState) => (s.fillet === 'r5' ? 0.005 : s.fillet === 'r2' ? 0.002 : 0.0002);
/** Fatigue notch factor: how much the shoulder multiplies the stress. Strong steel is fussier about sharp corners. */
const kf = (s: FixState) => (s.fillet === 'r5' ? 1.4 : s.fillet === 'r2' ? 1.75 : s.steel === 'hs' ? 2.7 : 2.6);
const limitOf = (s: FixState) => (s.steel === 'hs' ? 270 : 210);

function life(s: FixState) {
  const peak = kf(s) * NOM;
  const se = limitOf(s);
  const turns = peak <= se ? Infinity : 1e7 * Math.pow(se / peak, 3.5);
  return { peak, se, turns, days: turns / PER_DAY };
}

/** Same colour ramp as the stress lab: blue, cyan, green, yellow, red. */
const STOPS = [0x1f45c4, 0x1fb3d6, 0x44c95c, 0xffd52b, 0xf2402e].map((c) => new THREE.Color().setHex(c, THREE.SRGBColorSpace));
function ramp(t: number, out: THREE.Color): THREE.Color {
  t = clamp(t, 0, 1) * 4;
  const i = Math.min(3, Math.floor(t));
  return out.copy(STOPS[i]).lerp(STOPS[i + 1], t - i);
}

const def: FixDef = {
  title: l('The shaft that keeps snapping', 'El eje que se sigue rompiendo'),
  machine: l('Conveyor drive shaft', 'Eje motriz de una cinta transportadora'),
  who: l('Marta, maintenance at a parcel depot', 'Marta, mantenimiento en un depósito de paquetes'),
  symptom: l(
    'The drive shaft of our main conveyor snaps about once a month. We’ve replaced the shaft, the bearings, even the motor. It keeps snapping. Our notes from the last few months are in the notebook below.',
    'El eje motriz de nuestra cinta principal se rompe más o menos una vez al mes. Cambiamos el eje, los rodamientos y hasta el motor. Se sigue rompiendo. Nuestras notas de los últimos meses están abajo, en el cuaderno.',
  ),
  lesson: l(
    'Write down what you changed, what happened and exactly where it broke. Four new shafts, new bearings and a bigger motor changed nothing, and the notes showed it. The one fact nobody wrote down, where it broke, was the clue that mattered.',
    'Anota qué cambiaste, qué pasó y dónde exactamente se rompió. Cuatro ejes nuevos, rodamientos nuevos y un motor más grande no cambiaron nada, y las notas lo mostraban. El único dato que nadie anotó, dónde se rompía, era la pista que importaba.',
  ),
  system: l(
    'A motor and gearbox turn the head drum of the conveyor through a steel shaft resting on two bearings. Every turn, the belt’s pull bends the shaft one way and then back: one load cycle per turn, more than 100,000 a day.',
    'Un motor y una caja reductora hacen girar el tambor de cabeza de la cinta mediante un eje de acero apoyado en dos rodamientos. En cada vuelta, el tirón de la cinta dobla el eje hacia un lado y luego hacia el otro: un ciclo de carga por vuelta, más de 100 000 al día.',
  ),
  history: [
    l('Feb · Snapped after 33 days. Fitted an identical new shaft.', 'Feb · Se rompió a los 33 días. Se puso un eje nuevo idéntico.'),
    l('Mar · Snapped after 34 days. Blamed the bearings: fitted new ones.', 'Mar · Se rompió a los 34 días. Se culpó a los rodamientos: se pusieron nuevos.'),
    l('Apr · Snapped after 32 days. Fitted a bigger 2.2 kW motor.', 'Abr · Se rompió a los 32 días. Se puso un motor más grande, de 2,2 kW.'),
    l('May · Snapped after 33 days. Where exactly? Nobody wrote it down.', 'May · Se rompió a los 33 días. ¿Dónde exactamente? Nadie lo anotó.'),
  ],
  parts: [
    {
      id: 'break',
      name: l('The broken piece', 'El pedazo roto'),
      reading: () =>
        l(
          'The last broken shaft. The break is flat, with curved “beach marks” spreading like ripples from one point on the surface: a fatigue crack that grew a tiny step every turn until the last bit tore off. The ripples start right in the corner of the shoulder.',
          'El último eje roto. La rotura es plana, con “marcas de playa” curvas que se extienden como ondas desde un punto de la superficie: una grieta por fatiga que creció un pasito en cada vuelta hasta que el último trozo se arrancó. Las ondas empiezan justo en la esquina del escalón.',
        ),
    },
    {
      id: 'shoulder',
      name: l('The shoulder', 'El escalón'),
      reading: (s) =>
        s.fillet === 'r5'
          ? l('A generous 5 mm radius where the shaft steps from 50 to 40 mm.', 'Un radio generoso de 5 mm donde el eje pasa de 50 a 40 mm.')
          : s.fillet === 'r2'
            ? l('A smooth 2 mm radius where the shaft steps from 50 to 40 mm.', 'Un radio suave de 2 mm donde el eje pasa de 50 a 40 mm.')
            : l(
                'Where the shaft steps from 50 down to 40 mm, the inside corner is cut sharp: almost no radius, about 0.2 mm. You can catch a fingernail in it.',
                'Donde el eje pasa de 50 a 40 mm, la esquina interior está cortada viva: casi sin radio, unos 0,2 mm. Se te engancha la uña.',
              ),
    },
    {
      id: 'steel',
      name: l('The steel', 'El acero'),
      reading: (s) =>
        s.steel === 'hs'
          ? l('High-strength alloy steel. Fatigue limit about 270 MPa, but fussier about sharp corners.', 'Acero aleado de alta resistencia. Límite de fatiga de unos 270 MPa, pero más sensible a las esquinas vivas.')
          : l('Standard carbon steel, correct hardness, no flaws. Fatigue limit for this shaft: about 210 MPa.', 'Acero al carbono estándar, dureza correcta, sin defectos. Límite de fatiga de este eje: unos 210 MPa.'),
    },
    {
      id: 'motor',
      name: l('Motor and gearbox', 'Motor y reductora'),
      reading: (s) =>
        s.motor === 'small'
          ? l('The original 1.5 kW motor. It uses about 1.1 kW and runs cool.', 'El motor original de 1,5 kW. Usa unos 1,1 kW y no se calienta.')
          : l('2.2 kW, fitted in April (it was 1.5 kW). It uses about 1.1 kW, the same as before: the load sets the torque, not the motor.', 'De 2,2 kW, puesto en abril (era de 1,5 kW). Usa unos 1,1 kW, igual que antes: la carga fija el torque, no el motor.'),
    },
    {
      id: 'bearings',
      name: l('Bearings', 'Rodamientos'),
      reading: () => l('Fitted new in March. They turn smoothly, with no play and no noise.', 'Nuevos desde marzo. Giran suaves, sin juego y sin ruido.'),
    },
    {
      id: 'belt',
      name: l('Belt and load', 'Cinta y carga'),
      reading: () =>
        l(
          'Belt tension as specified. Boxes up to 30 kg, as designed. The shaft turns 72 times a minute: over 100,000 turns a day.',
          'Tensión de la cinta según especificación. Cajas de hasta 30 kg, como en el diseño. El eje gira 72 veces por minuto: más de 100 000 vueltas al día.',
        ),
    },
  ],
  changes: [
    {
      id: 'fillet',
      part: 'shoulder',
      label: l('Shoulder corner', 'Esquina del escalón'),
      options: [
        { v: 'sharp', label: l('Sharp (as found)', 'Viva (como estaba)') },
        { v: 'r2', label: l('Machine a 2 mm radius', 'Mecanizar un radio de 2 mm') },
        { v: 'r5', label: l('Machine a 5 mm radius', 'Mecanizar un radio de 5 mm') },
      ],
    },
    {
      id: 'steel',
      part: 'steel',
      label: l('Steel', 'Acero'),
      options: [
        { v: 'std', label: l('Standard (as found)', 'Estándar (como estaba)') },
        { v: 'hs', label: l('High-strength alloy steel', 'Acero aleado de alta resistencia') },
      ],
    },
    {
      id: 'motor',
      part: 'motor',
      label: l('Motor', 'Motor'),
      options: [
        { v: 'big', label: l('2.2 kW (as found)', '2,2 kW (como estaba)') },
        { v: 'small', label: l('Back to the 1.5 kW motor', 'Volver al motor de 1,5 kW') },
      ],
    },
    {
      id: 'bearings',
      part: 'bearings',
      label: l('Bearings', 'Rodamientos'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaban') },
        { v: 'new', label: l('Fit another new set', 'Poner otro juego nuevo') },
      ],
    },
  ],
  hyps: [
    { id: 'motor', text: l('The motor overloads the shaft', 'El motor sobrecarga el eje') },
    { id: 'bearings', text: l('Worn bearings make it wobble', 'Los rodamientos gastados lo hacen cabecear') },
    { id: 'steel', text: l('The steel is too weak', 'El acero es demasiado débil') },
    { id: 'corner', text: l('The sharp corner at the shoulder concentrates the stress', 'La esquina viva del escalón concentra el esfuerzo'), correct: true },
  ],
  initial: { fillet: 'sharp', steel: 'std', motor: 'big', bearings: 'asis' },
  tests: [
    { id: 'run', label: l('Run it for up to 10 years (time-lapse)', 'Hacerla andar hasta 10 años (cámara rápida)') },
    { id: 'static', label: l('Overload test: 3× the heaviest box', 'Prueba de sobrecarga: 3 veces la caja más pesada') },
  ],
  goal: 'run',
  test(s, id) {
    if (id === 'static') {
      return {
        pass: true,
        headline: l('It holds three times the heaviest load without bending. Strength isn’t the problem.', 'Aguanta tres veces la carga más pesada sin doblarse. La resistencia no es el problema.'),
        metrics: [
          { label: l('Stress at 3× load', 'Esfuerzo con 3× carga'), value: `${num(3 * NOM)} MPa`, state: 'ok' },
          { label: l('Yield strength', 'Límite elástico'), value: `${YIELD} MPa` },
        ],
      };
    }
    const L = life(s);
    const pass = !Number.isFinite(L.days);
    const better = !pass && L.days > 45;
    return {
      pass,
      headline: pass
        ? l('Ten years of turning and no crack. The corner now stays under the fatigue limit.', 'Diez años girando y ni una grieta. La esquina ahora queda bajo el límite de fatiga.')
        : better
          ? l(`It lasted ${num(L.days)} days: longer, but it still snapped at the same corner.`, `Duró ${num(L.days)} días: más, pero se volvió a romper en la misma esquina.`)
          : l(`It snapped after ${num(L.days)} days, right at the shoulder, like every time before.`, `Se rompió a los ${num(L.days)} días, justo en el escalón, como todas las veces anteriores.`),
      metrics: [
        { label: l('Life', 'Vida'), value: pass ? tr(l('10+ years', '10+ años')) : `${num(L.days)} ${tr(l('days', 'días'))}`, state: pass ? 'ok' : 'bad' },
        { label: l('Peak stress at the corner', 'Esfuerzo pico en la esquina'), value: `${num(L.peak)} MPa`, state: pass ? 'ok' : 'bad' },
        { label: l('Fatigue limit', 'Límite de fatiga'), value: `${num(L.se)} MPa` },
      ],
    };
  },
  debrief(s) {
    const a = life(def.initial);
    const b = life(s);
    const hs = life({ ...def.initial, steel: 'hs' });
    const mm = s.fillet === 'r5' ? 5 : 2;
    return l(
      `The notes already held the pattern: about ${num(a.days)} days every time, whatever was replaced, because every failure was the same fatigue crack from the same sharp corner. At that corner the stress was ${num(kf(def.initial), 1)}× the average, ${num(a.peak)} MPa, above the steel’s ${a.se} MPa fatigue limit, so a crack grew a little with every turn. A ${mm} mm radius brings the peak down to ${num(b.peak)} MPa, under the limit: it should never crack. Stronger steel alone only stretched it to ${num(hs.days)} days, and the motor and bearings never mattered.`,
      `Las notas ya tenían el patrón: unos ${num(a.days)} días cada vez, cambiaran lo que cambiaran, porque cada falla era la misma grieta por fatiga desde la misma esquina viva. En esa esquina el esfuerzo era ${num(kf(def.initial), 1)} veces el promedio, ${num(a.peak)} MPa, por encima del límite de fatiga del acero de ${a.se} MPa, así que una grieta crecía un poco en cada vuelta. Un radio de ${mm} mm baja el pico a ${num(b.peak)} MPa, bajo el límite: no debería agrietarse nunca. El acero más fuerte solo lo estiró a ${num(hs.days)} días, y el motor y los rodamientos nunca importaron.`,
    );
  },
  stageOpts: {
    camPos: [2.35, 1.5, 2.45],
    target: [0.45, 0.78, 0.25],
    fov: 38,
    fit: [2.7, 1.5],
    orbit: { minPolar: 0.3, maxPolar: 1.55, minDist: 0.15, maxDist: 6 },
  },

  build(stage, pick) {
    const scene = stage.scene;
    const X = 1.15; // head drum x
    const YB = 0.85; // drum axis height
    const ZS = 0.47; // shoulder position along the shaft
    const R1 = 0.025; // 50 mm part
    const R2 = 0.02; // 40 mm part
    const U0 = -0.45;
    const U1 = 0.64;

    // ---- frame and belt ----
    const frameMat = std(0x3d6a8f, { metal: 0.4, rough: 0.5 });
    for (const z of [-0.36, 0.36]) {
      const rail = box(2.36, 0.12, 0.04, frameMat);
      rail.position.set(0, YB, z);
      scene.add(rail);
      for (const x of [-1.0, 0.95]) {
        const leg = box(0.05, YB - 0.06, 0.05, frameMat);
        leg.position.set(x, (YB - 0.06) / 2, z);
        scene.add(leg);
      }
    }
    const beltMat = std(0x23272d, { rough: 0.9 });
    const beltTop = box(2.3, 0.012, 0.6, beltMat);
    beltTop.position.set(0, YB + 0.082, 0);
    const beltBot = box(2.3, 0.012, 0.6, beltMat);
    beltBot.position.set(0, YB - 0.082, 0);
    scene.add(beltTop, beltBot);
    const cleatMat = std(0x4a515b, { rough: 0.8 });
    const cleats: THREE.Mesh[] = [];
    for (let i = 0; i < 8; i++) {
      const c = box(0.025, 0.01, 0.58, cleatMat);
      c.position.set(-1.1 + i * 0.3, YB + 0.093, 0);
      cleats.push(c);
      scene.add(c);
    }
    const boxMat = std(0xc4945a, { rough: 0.9 });
    const parcels: THREE.Mesh[] = [];
    [
      [-0.8, 0.32, 0.22, 0.3],
      [-0.1, 0.26, 0.18, 0.24],
      [0.55, 0.3, 0.2, 0.34],
    ].forEach(([x, w, hh, d]) => {
      const p = box(w, hh, d, boxMat, 0.01);
      p.position.set(x, YB + 0.088 + hh / 2, 0);
      parcels.push(p);
      scene.add(p);
    });
    const heavy = box(0.4, 0.36, 0.42, own(std(0x8d6b45, { rough: 0.9 })), 0.012);
    heavy.visible = false;
    scene.add(heavy);

    // ---- drums ----
    const head = new THREE.Group();
    head.position.set(X, YB, 0);
    scene.add(head);
    const drum = cyl(0.08, 0.08, 0.62, MAT.steel(), 28);
    drum.rotation.x = Math.PI / 2;
    const stripe = box(0.014, 0.02, 0.625, std(0xff7a1a));
    stripe.position.y = 0.074;
    head.add(drum, stripe);
    const tail = cyl(0.08, 0.08, 0.62, MAT.steel(), 28);
    tail.rotation.x = Math.PI / 2;
    tail.position.set(-X, YB, 0);
    scene.add(tail);

    // ---- shaft: two lathe pieces that meet at the end of the fillet ----
    const axle = new THREE.Group();
    axle.position.set(X, YB, 0);
    scene.add(axle);
    const spinIn = new THREE.Group();
    axle.add(spinIn);
    const pivot = new THREE.Group(); // the outboard end droops from here when it snaps
    pivot.position.z = ZS;
    axle.add(pivot);
    const spinOut = new THREE.Group();
    spinOut.position.z = -ZS;
    pivot.add(spinOut);
    const steelMat = own(std(0xb8c0c8, { metal: 0.85, rough: 0.3 }));
    const vcMat = own(basic(0xffffff));
    vcMat.vertexColors = true;
    const inner = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.BufferGeometry(), steelMat);
    const outer = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.BufferGeometry(), steelMat);
    spinIn.add(inner);
    spinOut.add(outer);
    const V = (x: number, y: number) => new THREE.Vector2(x, y);

    function stressAt(u: number, rad: number, s: FixState): number {
      const r = filletR(s);
      if (rad > R2 + r + 0.0005) return NOM * Math.pow(R2 / R1, 3);
      const M = u <= ZS + r ? 1 : 1 - (0.6 * (u - ZS - r)) / (U1 - ZS);
      const w = Math.max(r, 0.003) * 1.5;
      const du = u - (ZS + r * 0.5);
      return NOM * M * (1 + (kf(s) - 1) * Math.exp(-(du * du) / (w * w))) * clamp(rad / R2, 0.25, 1);
    }
    function lathe(points: THREE.Vector2[], s: FixState): THREE.BufferGeometry {
      const g = new THREE.LatheGeometry(points, 28);
      g.rotateX(Math.PI / 2);
      const pos = g.attributes.position;
      const col = new Float32Array(pos.count * 3);
      const c = new THREE.Color();
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const u = pos.getZ(i);
        ramp(stressAt(u, Math.hypot(x, y), s) / SCALE, c);
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return g;
    }
    function buildShaft(s: FixState) {
      const r = filletR(s);
      const inn = [V(0, U0), V(R1, U0), V(R1, ZS - 0.03), V(R1, ZS - 0.008), V(R1, ZS), V(R2 + r, ZS)];
      for (let i = 1; i <= 8; i++) {
        const th = -Math.PI / 2 - (i / 8) * (Math.PI / 2);
        inn.push(V(R2 + r + r * Math.cos(th), ZS + r + r * Math.sin(th)));
      }
      inn.push(V(0, ZS + r));
      const out = [V(0, ZS + r), V(R2, ZS + r)];
      for (const du of [0.001, 0.002, 0.0035, 0.005, 0.0075, 0.011, 0.016, 0.024, 0.036, 0.06, 0.1]) out.push(V(R2, ZS + r + du));
      out.push(V(R2, U1), V(0, U1));
      inner.geometry.dispose();
      outer.geometry.dispose();
      inner.geometry = lathe(inn, s);
      outer.geometry = lathe(out, s);
      crack.position.z = ZS + r * 0.4;
    }

    // the crack: a dark ring that appears at the corner just before it snaps
    const crack = new THREE.Mesh(new THREE.TorusGeometry(R2 + 0.0006, 0.0014, 6, 36), own(basic(0x111111)));
    crack.visible = false;
    axle.add(crack);

    // ---- bearings ----
    const bearingG = new THREE.Group();
    for (const z of [-0.42, 0.42]) {
      const housing = cyl(0.045, 0.045, 0.05, MAT.iron(), 24);
      housing.rotation.x = Math.PI / 2;
      housing.position.set(X, YB, z);
      const foot = box(0.17, 0.03, 0.06, MAT.iron());
      foot.position.set(X, YB - 0.055, z);
      const bracket = box(0.17, 0.02, 0.1, frameMat);
      bracket.position.set(X, YB - 0.08, z + (z > 0 ? -0.03 : 0.03));
      bearingG.add(housing, foot, bracket);
    }
    scene.add(bearingG);

    // ---- drive: coupling, shaft-mounted gearbox, motor (droops with the outer piece) ----
    const drive = new THREE.Group();
    drive.position.z = -ZS;
    pivot.add(drive);
    const coupling = cyl(0.04, 0.04, 0.05, MAT.steelDark(), 20);
    coupling.rotation.x = Math.PI / 2;
    coupling.position.z = 0.6;
    const gearbox = box(0.2, 0.22, 0.14, own(std(0x2f6f4f, { metal: 0.3, rough: 0.5 })), 0.012);
    gearbox.position.set(0, -0.02, 0.71);
    const motor = cyl(0.075, 0.075, 0.26, own(std(0x2f6f4f, { metal: 0.3, rough: 0.5 })), 24);
    motor.rotation.x = Math.PI / 2;
    motor.position.set(0, -0.02, 0.91);
    const fan = cyl(0.068, 0.068, 0.03, MAT.steelDark(), 24);
    fan.rotation.x = Math.PI / 2;
    fan.position.set(0, -0.02, 1.055);
    const arm = box(0.03, 0.42, 0.03, MAT.steelDark());
    arm.position.set(0.06, -0.31, 0.71);
    drive.add(coupling, gearbox, motor, fan, arm);
    const driveParts = [coupling, gearbox, motor, fan, arm];

    // ---- the last broken piece, on the floor ----
    const brokenG = new THREE.Group();
    brokenG.position.set(0.25, 0.02, 0.85);
    const stub = cyl(R2, R2, 0.2, steelMat, 20);
    stub.rotation.x = Math.PI / 2;
    brokenG.add(stub);
    const face = new THREE.Mesh(new THREE.CircleGeometry(R2 * 0.995, 28), new THREE.MeshStandardMaterial({ map: fractureTexture(), roughness: 0.9, metalness: 0.3 }));
    face.position.z = 0.1005;
    brokenG.add(face);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.4), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    brokenG.add(hit);
    scene.add(brokenG);

    // ---- labels ----
    const dayTag = tag('', 'yellow');
    let dayOn = false;
    stage.addLabel(dayTag, () => new THREE.Vector3(X - 0.05, YB + 0.42, 0.45), { visible: () => dayOn });
    const peakTag = tag('', 'red');
    let view = 'whole';
    stage.addLabel(peakTag, () => new THREE.Vector3(X, YB + 0.035, ZS + 0.012), { dy: -12, visible: () => view === 'stress' });
    const pieceTag = tag(tr(l('last broken piece', 'último pedazo roto')), '');
    stage.addLabel(pieceTag, () => new THREE.Vector3(0.25, 0.1, 0.85), { visible: () => view === 'whole' });

    // ---- picking ----
    stage.addPickable(outer, () => pick('shoulder'));
    stage.addPickable(inner, () => pick('steel'));
    driveParts.forEach((o) => stage.addPickable(o, () => pick('motor')));
    stage.addPickable(bearingG, () => pick('bearings'));
    [beltTop, ...parcels, drum, tail].forEach((o) => stage.addPickable(o, () => pick('belt')));
    stage.addPickable(hit, () => pick('break'));

    // ---- state ----
    let state: FixState = { ...def.initial };
    let restoreHi: (() => void) | null = null;
    function setMaterials() {
      const m = view === 'stress' ? vcMat : steelMat;
      inner.material = m;
      outer.material = m;
      const L = life(state);
      peakTag.textContent = `${tr(l('peak', 'pico'))} ${num(L.peak)} MPa · ${tr(l('limit', 'límite'))} ${L.se}`;
      peakTag.className = `tag label3d ${L.peak > L.se ? 'red' : 'green'}`;
      stage.invalidate(60);
    }
    function reset() {
      pivot.rotation.x = 0;
      crack.visible = false;
      heavy.visible = false;
      dayOn = false;
    }
    let ang = 0;
    function spin(dt: number) {
      const w = 7.5; // rad/s, drawn
      ang += w * dt;
      head.rotation.z = -ang;
      tail.rotation.z = -ang;
      spinIn.rotation.z = -ang;
      spinOut.rotation.z = -ang;
      const v = w * 0.08 * dt;
      cleats.forEach((c) => {
        c.position.x += v;
        if (c.position.x > 1.15) c.position.x -= 2.4;
      });
      parcels.forEach((p) => {
        p.position.x += v;
        if (p.position.x > 1.0) p.position.x -= 2.0;
      });
    }

    const VIEWS: Record<string, [THREE.Vector3, THREE.Vector3, [number, number]]> = {
      whole: [new THREE.Vector3(2.35, 1.5, 2.45), new THREE.Vector3(0.45, 0.78, 0.25), [2.7, 1.5]],
      close: [new THREE.Vector3(X + 0.24, YB + 0.08, ZS + 0.015), new THREE.Vector3(X, YB, ZS - 0.015), [0.2, 0.12]],
    };
    VIEWS.stress = VIEWS.close;

    buildShaft(state);
    setMaterials();

    return {
      views: [
        { id: 'whole', label: l('Conveyor', 'Cinta') },
        { id: 'close', label: l('Close-up', 'De cerca') },
        { id: 'stress', label: l('Stress', 'Esfuerzo') },
      ],
      setView(id) {
        const v = VIEWS[id];
        if (!v) return;
        restoreHi?.();
        restoreHi = null;
        view = id;
        setMaterials();
        stage.setHome(v[0], v[1], true, v[2]);
      },
      apply(s) {
        state = { ...s };
        reset();
        buildShaft(state);
        setMaterials();
      },
      async play(s, id) {
        state = { ...s };
        reset();
        buildShaft(state);
        setMaterials();
        dayOn = true;
        if (id === 'static') {
          heavy.visible = true;
          const yTop = YB + 0.088 + 0.18;
          dayTag.className = 'tag label3d yellow';
          dayTag.textContent = tr(l('3× the heaviest box…', '3× la caja más pesada…'));
          await anim(stage, 0.6, (k) => heavy.position.set(0.72, yTop + 0.7 * (1 - k * k), 0));
          await anim(stage, 0.5, (k) => {
            const b = Math.sin(k * Math.PI * 3) * (1 - k) * 0.006;
            heavy.position.y = yTop - b;
          });
          dayTag.className = 'tag label3d green';
          dayTag.textContent = tr(l('It holds', 'Aguanta'));
          await anim(stage, 0.8, () => {});
          return;
        }
        const L = life(state);
        const fails = Number.isFinite(L.days);
        const end = fails ? L.days : 3650;
        dayTag.className = 'tag label3d yellow';
        await anim(stage, 2.8, (k, dt) => {
          const day = fails ? end * k : end * k * k;
          dayTag.textContent = `${tr(l('Day', 'Día'))} ${num(Math.max(1, Math.floor(day)))}`;
          spin(dt);
          if (fails) crack.visible = k > 0.8;
        });
        if (!fails) {
          dayTag.className = 'tag label3d green';
          dayTag.textContent = tr(l(`Day ${num(3650)} · no crack`, `Día ${num(3650)} · sin grieta`));
          return;
        }
        dayTag.className = 'tag label3d red';
        dayTag.textContent = tr(l(`SNAP · day ${num(L.days)}`, `CRAC · día ${num(L.days)}`));
        await anim(stage, 0.35, (k) => {
          pivot.rotation.x = 0.06 * ease(k);
        });
        await anim(stage, 0.5, () => {});
      },
      highlight(id) {
        restoreHi?.();
        restoreHi = null;
        const map: Record<string, THREE.Object3D[]> = {
          shoulder: [outer, inner],
          steel: [inner, outer],
          motor: driveParts,
          bearings: [bearingG],
          belt: [beltTop, drum, tail, ...parcels],
          break: [stub],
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

/** Fatigue fracture face: "beach marks" rippling out from one point on the edge, rough where it finally tore. */
function fractureTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#8e959d';
  g.fillRect(0, 0, 128, 128);
  g.save();
  g.beginPath();
  g.arc(64, 64, 63, 0, Math.PI * 2);
  g.clip();
  for (let r = 100; r >= 8; r -= 7) {
    g.beginPath();
    g.arc(64, 2, r, 0, Math.PI);
    g.fillStyle = (r / 7) % 2 < 1 ? '#9aa1a9' : '#848b93';
    g.fill();
  }
  // the last part that tore off: rough
  for (let i = 0; i < 260; i++) {
    const a = Math.random() * Math.PI;
    const rr = 100 + Math.random() * 30;
    const x = 64 + Math.cos(a) * rr * 0.6;
    const y = 2 + Math.sin(a) * rr;
    g.fillStyle = Math.random() < 0.5 ? '#6f767e' : '#a7aeb6';
    g.fillRect(x, y, 2, 2);
  }
  g.restore();
  g.fillStyle = '#ff4d4d';
  g.beginPath();
  g.arc(64, 4, 4, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export default def;
