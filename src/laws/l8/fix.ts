import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { MAT, blobShadow, box, cyl, highlight, own, springGeo, std, tag } from '../../three/kit';
import { anim } from '../common';
import type { FixDef, FixState } from '../types';

const RPM_SPIN = 1200;
const E = 0.22; // m, radius of the drum
const M_TUB = 30; // kg, drum and tub on their springs
const F_TUB = 250 / 60; // Hz: the drum bounces on its springs about 4 times a second (250 rpm)
const ZETA = 0.15; // the dampers
const K_FLOOR = 200_000; // N/m: cabinet on its feet on a solid floor
const M_CAB = 72; // kg, whole machine
const MU = 0.6; // rubber feet on tiles
const rad = (rpm: number) => (rpm * 2 * Math.PI) / 60;

function machine(s: FixState, rpm = RPM_SPIN) {
  const locked = s.bolts !== 'out';
  const U = (s.load === 'spread' ? 0.25 : 0.5) * E; // kg·m out of balance
  const w = rad(rpm);
  const F = U * w * w; // the tug of the load, going round
  const r = w / (2 * Math.PI * F_TUB);
  const damp = (2 * ZETA * r) ** 2;
  // on its springs only a little of the tug reaches the cabinet (above the drum's own rhythm)
  const trans = locked ? 1 : Math.sqrt(1 + damp) / Math.sqrt((1 - r * r) ** 2 + damp);
  const Fc = F * trans;
  const brick = s.brick === 'yes' ? 5 : 0;
  const shake = (Fc / K_FLOOR) * 1000 * (brick ? 0.94 : 1) * (s.feet === 'level' ? 0.97 : 1); // mm
  const grip = MU * (M_CAB + brick) * 9.81;
  const walk = Fc > grip ? Math.min(60, ((Fc - grip) / grip) * 9) : 0; // cm in one spin
  const tub = locked ? 0 : ((U / M_TUB) * r * r) / Math.sqrt((1 - r * r) ** 2 + damp) * 1000; // mm the drum swings inside
  const db = locked ? 84 : 61;
  return { locked, U, F, Fc, shake, walk, tub, db, grip };
}

const def: FixDef = {
  title: l('The walking washing machine', 'La lavadora que camina'),
  machine: l('Front-loading washing machine', 'Lavadora de carga frontal'),
  who: l('Inés, owner', 'Inés, dueña'),
  symptom: l(
    'It’s brand new, installed yesterday. On the spin cycle it shakes so violently that it walks across the kitchen floor, banging like a drum. The installer says our floor is too weak. My neighbour says to put a brick on top.',
    'Es nueva, la instalaron ayer. En el centrifugado tiembla tanto que camina por el piso de la cocina, golpeando como un tambor. El instalador dice que nuestro piso es muy débil. Mi vecina dice que le ponga un ladrillo encima.',
  ),
  rule: 7,
  ruleHow: l(
    'Question your assumptions. Everyone assumed the machine was installed properly, so the blame went to the floor and the parts. Start at the beginning and check the boring, obvious things first: is it unpacked, plugged in, set up the way the manual says?',
    'Cuestiona lo que das por hecho. Todos dieron por hecho que la máquina estaba bien instalada, así que la culpa fue para el piso y las piezas. Empieza por el principio y revisa primero lo aburrido y obvio: ¿está desembalada, enchufada, instalada como dice el manual?',
  ),
  system: l(
    'The drum spins at up to 1,200 rpm. Clothes never sit perfectly evenly, so the spinning drum is always a little out of balance and tugs in a circle, harder the faster it spins. That’s why the drum is not bolted to the cabinet: it hangs on two springs and rests on two dampers, so it can wobble inside while only a little of the tug reaches the box. Above the drum’s own bouncing rhythm, about 250 rpm, the springs soak the shaking up instead of passing it on.',
    'El tambor gira hasta 1200 rpm. La ropa nunca queda perfectamente repartida, así que el tambor que gira siempre está un poco desequilibrado y tira en círculo, más fuerte cuanto más rápido gira. Por eso el tambor no va atornillado al mueble: cuelga de dos resortes y se apoya en dos amortiguadores, así puede bambolearse adentro mientras solo un poco del tirón llega a la caja. Por encima del ritmo propio de rebote del tambor, unas 250 rpm, los resortes absorben el temblor en vez de pasarlo.',
  ),
  history: [l('Yesterday · delivered, unboxed and connected by the shop’s installer', 'Ayer · entregada, desembalada y conectada por el instalador de la tienda')],
  parts: [
    {
      id: 'drum',
      name: l('Drum', 'Tambor'),
      reading: (s) =>
        s.bolts === 'out'
          ? l('Push the drum through the door: it moves a couple of centimetres on its springs and settles back.', 'Empuja el tambor por la puerta: se mueve un par de centímetros sobre sus resortes y vuelve a su lugar.')
          : l('Push the drum through the door: it doesn’t move at all. It feels solid, as if it were part of the cabinet.', 'Empuja el tambor por la puerta: no se mueve nada. Se siente sólido, como si fuera parte del mueble.'),
    },
    {
      id: 'back',
      name: l('Back panel', 'Panel trasero'),
      reading: (s) =>
        s.bolts === 'out'
          ? l('Three holes closed with the plastic caps from the bag of parts. The bolts are in a drawer, for the next time you move house.', 'Tres agujeros tapados con los tapones de plástico de la bolsa de piezas. Los tornillos están en un cajón, para la próxima mudanza.')
          : l(
              'Three big bolt heads, each with a plastic spacer, go deep into the back panel. Page 1 of the manual shows the same bolts under “Before first use”.',
              'Tres cabezas de tornillo grandes, cada una con un separador de plástico, entran hondo en el panel trasero. La página 1 del manual muestra los mismos tornillos bajo “Antes del primer uso”.',
            ),
    },
    {
      id: 'springs',
      name: l('Drum springs', 'Resortes del tambor'),
      reading: (s) =>
        s.bolts === 'out'
          ? l('Two springs at the top, now stretched: the drum hangs on them, as designed.', 'Dos resortes arriba, ahora estirados: el tambor cuelga de ellos, como en el diseño.')
          : l('Two springs at the top hold the drum. They look slack: the drum isn’t hanging on them. Its weight is resting on something else.', 'Dos resortes arriba sostienen el tambor. Se ven flojos: el tambor no cuelga de ellos. Su peso descansa en otra cosa.'),
    },
    {
      id: 'dampers',
      name: l('Dampers', 'Amortiguadores'),
      reading: (s) =>
        s.bolts === 'out'
          ? l('They slide smoothly as the drum moves, and stop it bouncing.', 'Se deslizan suaves cuando el tambor se mueve, y frenan su rebote.')
          : s.dampers === 'new'
            ? l('Two brand-new dampers fitted. Push the drum and they still don’t move at all.', 'Dos amortiguadores nuevos puestos. Empujas el tambor y siguen sin moverse nada.')
            : l('Two dampers under the drum, new and dry. Odd: push the drum and they don’t move at all.', 'Dos amortiguadores bajo el tambor, nuevos y secos. Raro: empujas el tambor y no se mueven nada.'),
    },
    {
      id: 'feet',
      name: l('Feet', 'Patas'),
      reading: (s) =>
        s.feet === 'level'
          ? l('Re-levelled and locked. It was level already.', 'Nivelada otra vez y bloqueada. Ya estaba nivelada.')
          : l('All four feet touch the floor and the bubble level on top is centred. Lock nuts tight.', 'Las cuatro patas tocan el piso y la burbuja del nivel está centrada. Contratuercas apretadas.'),
    },
    {
      id: 'floor',
      name: l('Floor', 'Piso'),
      reading: () => l('Concrete under tiles. Solid as a rock: the machine doesn’t rock on it.', 'Concreto bajo baldosas. Sólido como una roca: la máquina no se balancea sobre él.'),
    },
    {
      id: 'load',
      name: l('Load', 'Carga'),
      reading: (s) =>
        s.load === 'spread'
          ? l('One towel and some shirts: better spread, but no load is ever perfectly balanced.', 'Una toalla y unas camisas: mejor repartido, pero ninguna carga queda perfectamente equilibrada.')
          : l('Three wet bath towels. Towels clump, so the drum is a bit out of balance: normal for any washing machine.', 'Tres toallas de baño mojadas. Las toallas se amontonan, así que el tambor queda algo desequilibrado: normal en cualquier lavadora.'),
    },
  ],
  changes: [
    {
      id: 'feet',
      part: 'feet',
      label: l('Feet', 'Patas'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaban') },
        { v: 'level', label: l('Re-level and lock the feet', 'Nivelar y bloquear las patas') },
      ],
    },
    {
      id: 'dampers',
      part: 'dampers',
      label: l('Dampers', 'Amortiguadores'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaban') },
        { v: 'new', label: l('Fit new dampers', 'Poner amortiguadores nuevos') },
      ],
    },
    {
      id: 'load',
      part: 'load',
      label: l('Load', 'Carga'),
      options: [
        { v: 'asis', label: l('Three towels (as found)', 'Tres toallas (como estaba)') },
        { v: 'spread', label: l('A smaller, better-spread load', 'Una carga más chica y repartida') },
      ],
    },
    {
      id: 'bolts',
      part: 'back',
      label: l('Back panel bolts', 'Tornillos del panel trasero'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaban') },
        { v: 'out', label: l('Remove the three bolts and fit the caps', 'Quitar los tres tornillos y poner los tapones') },
      ],
    },
    {
      id: 'brick',
      part: 'floor',
      label: l('The neighbour’s tip', 'El consejo de la vecina'),
      options: [
        { v: 'no', label: l('No brick', 'Sin ladrillo') },
        { v: 'yes', label: l('Put a heavy brick on top', 'Poner un ladrillo pesado encima') },
      ],
    },
  ],
  hyps: [
    { id: 'floor', text: l('The floor is too weak', 'El piso es muy débil') },
    { id: 'load', text: l('The load is unbalanced', 'La carga está desequilibrada') },
    { id: 'dampers', text: l('The dampers are faulty', 'Los amortiguadores fallan') },
    { id: 'locked', text: l('The drum can’t move on its springs', 'El tambor no puede moverse sobre sus resortes'), correct: true },
  ],
  initial: { feet: 'asis', dampers: 'asis', load: 'asis', bolts: 'asis', brick: 'no' },
  tests: [
    { id: 'spin', label: l('Spin cycle at 1,200 rpm', 'Centrifugado a 1200 rpm') },
    { id: 'ramp', label: l('Spin up slowly and watch (0 → 1,200 rpm)', 'Acelerar despacio y mirar (0 → 1200 rpm)'), probe: true },
    { id: 'slow', label: l('Gentle wash: tumble at 50 rpm', 'Lavado suave: girar a 50 rpm'), probe: true },
  ],
  goal: 'spin',
  test(s, id) {
    const m = machine(s);
    if (id === 'slow') {
      const q = machine(s, 50);
      return {
        pass: true,
        headline: l(
          'Tumbling at 50 rpm it’s quiet and steady. Whatever is wrong only shows up at speed.',
          'Girando a 50 rpm está tranquila y estable. Lo que esté mal solo aparece con velocidad.',
        ),
        metrics: [
          { label: l('Cabinet shaking', 'Temblor del mueble'), value: `${num(q.shake, 2)} mm`, state: 'ok' },
          { label: l('Tug of the load', 'Tirón de la carga'), value: `${num(q.F)} N` },
        ],
      };
    }
    if (id === 'ramp') {
      const mid = machine(s, 600);
      return {
        pass: !m.locked,
        headline: m.locked
          ? l(
              `The shaking grows and grows as it speeds up: ${num(mid.shake, 1)} mm at 600 rpm, ${num(m.shake, 1)} mm at 1,200. It never settles: the drum and the cabinet move as one piece.`,
              `El temblor crece y crece al acelerar: ${num(mid.shake, 1)} mm a 600 rpm, ${num(m.shake, 1)} mm a 1200. Nunca se calma: el tambor y el mueble se mueven como una sola pieza.`,
            )
          : l(
              `A short wobble of the drum at about 250 rpm, its own bouncing rhythm, then it smooths out: ${num(m.shake, 1)} mm at 1,200 rpm. That’s how a healthy machine behaves.`,
              `Un bamboleo corto del tambor cerca de 250 rpm, su propio ritmo de rebote, y luego se suaviza: ${num(m.shake, 1)} mm a 1200 rpm. Así se comporta una máquina sana.`,
            ),
        metrics: [
          { label: l('Shaking at 600 rpm', 'Temblor a 600 rpm'), value: `${num(mid.shake, 1)} mm`, state: mid.shake > 1.5 ? 'bad' : 'ok' },
          { label: l('At 1,200 rpm', 'A 1200 rpm'), value: `${num(m.shake, 1)} mm`, state: m.shake > 1.5 ? 'bad' : 'ok' },
          { label: l('Drum swing inside', 'Vaivén del tambor'), value: m.locked ? '0 mm' : `${num(m.tub, 0)} mm` },
        ],
      };
    }
    const pass = m.shake < 1.5 && m.walk === 0;
    return {
      pass,
      headline: pass
        ? l(`Calm at 1,200 rpm: ${num(m.shake, 1)} mm of shaking and it stays exactly where it is. You can hear the water spin out.`, `Tranquila a 1200 rpm: ${num(m.shake, 1)} mm de temblor y se queda justo donde está. Se oye cómo sale el agua.`)
        : s.brick === 'yes'
          ? l(
              `The brick bounces on top and the machine still walks ${num(m.walk)} cm. A few kilos can’t hold down a tug of ${num(Math.round(m.Fc / 10) * 10)} N.`,
              `El ladrillo rebota encima y la máquina igual camina ${num(m.walk)} cm. Unos kilos no pueden sujetar un tirón de ${num(Math.round(m.Fc / 10) * 10)} N.`,
            )
          : l(
              `Banging and shaking (${num(m.shake, 1)} mm) and it walked ${num(m.walk)} cm across the floor during one spin.`,
              `Golpea y tiembla (${num(m.shake, 1)} mm) y caminó ${num(m.walk)} cm por el piso en un solo centrifugado.`,
            ),
      metrics: [
        { label: l('Cabinet shaking', 'Temblor del mueble'), value: `${num(m.shake, 1)} mm`, state: m.shake < 1.5 ? 'ok' : 'bad' },
        { label: l('Walked', 'Caminó'), value: `${num(m.walk)} cm`, state: m.walk === 0 ? 'ok' : 'bad' },
        { label: l('Force on the cabinet', 'Fuerza sobre el mueble'), value: `${num(Math.round(m.Fc / 10) * 10)} N`, state: m.Fc > m.grip ? 'bad' : 'ok' },
        { label: l('Noise', 'Ruido'), value: `${m.db} dB`, state: m.db > 70 ? 'bad' : 'ok' },
      ],
    };
  },
  debrief(s) {
    const a = machine(def.initial);
    const b = machine(s);
    const en: string[] = [];
    const es: string[] = [];
    if (s.brick === 'yes') {
      en.push('The brick can come off: it was never going to hold down a tug that size.');
      es.push('El ladrillo se puede sacar: nunca iba a sujetar un tirón de ese tamaño.');
    }
    if (s.dampers === 'new' || s.feet === 'level') {
      en.push('The new dampers and the levelling were fine before, and change nothing now.');
      es.push('Los amortiguadores nuevos y la nivelación ya estaban bien, y ahora no cambian nada.');
    }
    return l(
      `Rule 7, check the plug: everyone assumed the installer had done the basics, so the floor, the dampers and the load took the blame. But the three transport bolts that lock the drum for the delivery truck were still in. A spinning load is never perfectly balanced: at 1,200 rpm a few clumped towels tug in a circle with about ${num(Math.round(a.F / 100) * 100)} N, as much as the weight of ${num(Math.round(a.F / 98.1) * 10)} kg. On its springs, spinning far above its own bouncing rhythm, the drum lets only about ${num(Math.round(machine({ ...s, bolts: 'out', load: 'asis' }).Fc / 10) * 10)} N reach the cabinet. Bolted solid, the whole tug went into the box: ${num(a.shake, 1)} mm of shaking, and it walked. Bolts out: ${num(b.shake, 1)} mm, and it stays put. ${en.join(' ')}`.trim(),
      `Regla 7, revisa el enchufe: todos dieron por hecho que el instalador había hecho lo básico, así que la culpa fue para el piso, los amortiguadores y la carga. Pero los tres tornillos de transporte que traban el tambor para el camión seguían puestos. Una carga que gira nunca está perfectamente equilibrada: a 1200 rpm unas toallas amontonadas tiran en círculo con unos ${num(Math.round(a.F / 100) * 100)} N, como el peso de ${num(Math.round(a.F / 98.1) * 10)} kg. Sobre sus resortes, girando muy por encima de su propio ritmo de rebote, el tambor deja llegar al mueble solo unos ${num(Math.round(machine({ ...s, bolts: 'out', load: 'asis' }).Fc / 10) * 10)} N. Atornillado, todo el tirón iba a la caja: ${num(a.shake, 1)} mm de temblor, y caminaba. Sin los tornillos: ${num(b.shake, 1)} mm, y se queda quieta. ${es.join(' ')}`.trim(),
    );
  },
  stageOpts: {
    camPos: [1.15, 1.1, 1.95],
    target: [0.02, 0.5, 0],
    fov: 38,
    fit: [1.3, 1.24],
    floor: false,
    orbit: { minPolar: 0.3, maxPolar: 1.5, minDist: 0.8, maxDist: 6 },
  },

  build(stage, pick) {
    const scene = stage.scene;

    // ---------------- tiled floor and a tape mark where the machine was installed ----------------
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d')!;
    g.fillStyle = '#c9ced4';
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#b4bac2';
    g.fillRect(0, 0, 64, 64);
    g.fillRect(64, 64, 64, 64);
    g.strokeStyle = '#8f969f';
    g.lineWidth = 2;
    g.strokeRect(0, 0, 128, 128);
    g.strokeRect(0, 0, 64, 64);
    g.strokeRect(64, 64, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(24, 24);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14.4, 14.4), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0 }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
    const tapeMat = std(0xf2c230, { rough: 0.8 });
    for (const [w, d, x, z] of [
      [0.66, 0.025, 0, 0.31],
      [0.66, 0.025, 0, -0.31],
      [0.025, 0.64, 0.33, 0],
      [0.025, 0.64, -0.33, 0],
    ]) {
      const t = box(w, 0.003, d, tapeMat);
      t.position.set(x, 0.0015, z);
      scene.add(t);
    }

    // ---------------- the machine ----------------
    const mach = new THREE.Group();
    scene.add(mach);
    const FOOT = 0.025;
    const W = 0.6;
    const H = 0.85;
    const D = 0.58;
    const YC = FOOT + H / 2;
    const white = std(0xeef1f4, { metal: 0.05, rough: 0.35 });
    const cabinet = new THREE.Group();
    mach.add(cabinet);
    // a shell made of panels, so the x-ray view can see inside
    const panel = (w: number, hh: number, d: number, x: number, y: number, z: number) => {
      const p = box(w, hh, d, white, 0.006);
      p.position.set(x, y, z);
      cabinet.add(p);
      return p;
    };
    panel(W, 0.02, D, 0, FOOT + H - 0.01, 0); // top
    panel(0.02, H, D, -W / 2 + 0.01, YC, 0);
    panel(0.02, H, D, W / 2 - 0.01, YC, 0);
    panel(W, 0.03, D, 0, FOOT + 0.015, 0); // base
    const backPanel = panel(W, H, 0.015, 0, YC, -D / 2 + 0.0075);
    // front with a round opening for the door
    const fs = new THREE.Shape();
    fs.moveTo(-W / 2, -H / 2);
    fs.lineTo(W / 2, -H / 2);
    fs.lineTo(W / 2, H / 2);
    fs.lineTo(-W / 2, H / 2);
    fs.closePath();
    const DOOR_Y = 0.43;
    const hole = new THREE.Path();
    hole.absarc(0, DOOR_Y - YC, 0.19, 0, Math.PI * 2, true);
    fs.holes.push(hole);
    const front = new THREE.Mesh(new THREE.ExtrudeGeometry(fs, { depth: 0.015, bevelEnabled: false, curveSegments: 36 }), white);
    front.position.set(0, YC, D / 2 - 0.015);
    cabinet.add(front);
    // rubber boot between the opening and the tub
    const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.1, 32, 1, true), std(0x2a2e33, { rough: 0.8, side: THREE.DoubleSide }));
    boot.rotation.x = Math.PI / 2;
    boot.position.set(0, DOOR_Y, D / 2 - 0.065);
    cabinet.add(boot);
    // control strip
    const strip = box(W - 0.01, 0.11, 0.012, std(0xdfe3e8, { rough: 0.4 }), 0.004);
    strip.position.set(0, FOOT + H - 0.075, D / 2 + 0.004);
    const dial = cyl(0.034, 0.034, 0.025, std(0xc7cfd8, { metal: 0.7, rough: 0.3 }), 24);
    dial.rotation.x = Math.PI / 2;
    dial.position.set(0.18, FOOT + H - 0.075, D / 2 + 0.014);
    const display = box(0.12, 0.04, 0.004, std(0x10161d, { rough: 0.3, emissive: 0x1d6f99, emissiveI: 0.5 }));
    display.position.set(-0.02, FOOT + H - 0.075, D / 2 + 0.011);
    const drawer = box(0.16, 0.06, 0.012, std(0xe7ebef, { rough: 0.4 }), 0.006);
    drawer.position.set(-0.19, FOOT + H - 0.075, D / 2 + 0.012);
    cabinet.add(strip, dial, display, drawer);
    // door
    const door = new THREE.Group();
    door.position.set(0, DOOR_Y, D / 2 + 0.012);
    const ringD = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.026, 12, 48), std(0xc7cfd8, { metal: 0.85, rough: 0.25 }));
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.16, 40), own(std(0x274a66, { metal: 0.2, rough: 0.08, opacity: 0.38 })));
    glass.position.z = 0.004;
    door.add(ringD, glass);
    cabinet.add(door);
    // feet
    const feet = new THREE.Group();
    mach.add(feet);
    for (const [x, z] of [
      [-0.25, -0.24],
      [0.25, -0.24],
      [-0.25, 0.24],
      [0.25, 0.24],
    ]) {
      const f = cyl(0.026, 0.03, FOOT, MAT.rubber(), 14);
      f.position.set(x, FOOT / 2, z);
      const nut = cyl(0.02, 0.02, 0.008, MAT.steelDark(), 6);
      nut.position.set(x, FOOT + 0.004, z);
      feet.add(f, nut);
    }
    // brick (the neighbour's tip)
    const brickMesh = box(0.22, 0.07, 0.1, std(0xa4472b, { rough: 0.9 }), 0.006);
    brickMesh.position.set(0.08, FOOT + H + 0.035, -0.06);
    mach.add(brickMesh);
    const shadow = blobShadow(0.95, 0.9, 0.45);
    shadow.position.y = 0.004;
    mach.add(shadow);

    // ---------------- inside: tub and drum on springs and dampers ----------------
    const tubG = new THREE.Group(); // swings on its springs
    tubG.position.set(0, DOOR_Y, -0.02);
    mach.add(tubG);
    const tub = cyl(0.25, 0.25, 0.44, std(0x8f98a3, { metal: 0.3, rough: 0.5 }), 36);
    tub.rotation.x = Math.PI / 2;
    tub.position.z = -0.02;
    const drum = new THREE.Group(); // spins
    drum.position.z = 0.02;
    const holes = document.createElement('canvas');
    holes.width = 128;
    holes.height = 64;
    const hg = holes.getContext('2d')!;
    hg.fillStyle = '#c9d1da';
    hg.fillRect(0, 0, 128, 64);
    hg.fillStyle = '#4b535d';
    for (let y = 4; y < 64; y += 8) for (let x = (y / 8) % 2 ? 4 : 8; x < 128; x += 8) hg.beginPath(), hg.arc(x, y, 1.6, 0, Math.PI * 2), hg.fill();
    const holesTex = new THREE.CanvasTexture(holes);
    holesTex.colorSpace = THREE.SRGBColorSpace;
    holesTex.wrapS = holesTex.wrapT = THREE.RepeatWrapping;
    holesTex.repeat.set(3, 1);
    stage.onDispose(() => {
      tex.dispose();
      holesTex.dispose();
    });
    const drumMat = new THREE.MeshStandardMaterial({ map: holesTex, metalness: 0.6, roughness: 0.35, side: THREE.BackSide });
    const drumWall = new THREE.Mesh(new THREE.CylinderGeometry(E, E, 0.4, 36, 1, true), drumMat);
    drumWall.rotation.x = Math.PI / 2;
    const drumBack = new THREE.Mesh(new THREE.CircleGeometry(E, 36), new THREE.MeshStandardMaterial({ map: holesTex, metalness: 0.6, roughness: 0.35 }));
    drumBack.position.z = -0.2;
    drum.add(drumWall, drumBack);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const lifter = box(0.035, 0.03, 0.36, std(0xdde3e9, { metal: 0.5, rough: 0.3 }), 0.01);
      lifter.position.set(Math.cos(a) * (E - 0.015), Math.sin(a) * (E - 0.015), 0);
      lifter.rotation.z = a + Math.PI / 2;
      drum.add(lifter);
    }
    const towels = new THREE.Group();
    const towelCols = [0x5b9bd5, 0xe8eef3, 0xd95f6b];
    towelCols.forEach((col, i) => {
      const t = new THREE.Mesh(new THREE.SphereGeometry(1, 14, 10), std(col, { rough: 0.95 }));
      t.scale.set(0.09, 0.055, 0.11);
      t.position.set(-0.07 + i * 0.07, -E + 0.06 + (i % 2) * 0.02, -0.04 + i * 0.03);
      t.rotation.z = i * 0.6;
      towels.add(t);
    });
    drum.add(towels);
    tubG.add(tub, drum);

    const springMat = std(0xd8dde3, { metal: 0.7, rough: 0.3 });
    const springs: THREE.Mesh[] = [];
    for (const x of [-0.17, 0.17]) {
      const sp = new THREE.Mesh(springGeo(0.014, 0.0035, 9, 1, 12), springMat);
      sp.position.set(x, DOOR_Y + 0.2, -0.02);
      mach.add(sp);
      springs.push(sp);
    }
    const SPRING_TOP = FOOT + H - 0.03;
    const dampers = new THREE.Group();
    mach.add(dampers);
    const damperBodies: THREE.Mesh[] = [];
    for (const x of [-0.15, 0.15]) {
      const body = cyl(0.018, 0.018, 0.1, std(0x2a2e34, { metal: 0.4, rough: 0.5 }), 12);
      body.position.set(x, FOOT + 0.08, -0.02);
      const rod = cyl(0.008, 0.008, 0.12, MAT.steel(), 8);
      rod.position.set(x, FOOT + 0.16, -0.02);
      dampers.add(body, rod);
      damperBodies.push(rod);
    }

    // transport bolts: from the back panel into the tub
    const bolts = new THREE.Group();
    mach.add(bolts);
    const caps = new THREE.Group();
    mach.add(caps);
    const BOLT_AT: [number, number][] = [
      [-0.17, DOOR_Y + 0.17],
      [0.17, DOOR_Y + 0.17],
      [0, DOOR_Y - 0.2],
    ];
    for (const [x, y] of BOLT_AT) {
      const head = cyl(0.024, 0.024, 0.016, MAT.steel(), 6);
      head.rotation.x = Math.PI / 2;
      head.position.set(x, y, -D / 2 - 0.008);
      const spacer = cyl(0.03, 0.03, 0.012, std(0xff7a1a, { rough: 0.6 }), 16);
      spacer.rotation.x = Math.PI / 2;
      spacer.position.set(x, y, -D / 2 - 0.0005);
      const shank = cyl(0.009, 0.009, 0.08, MAT.steel(), 8);
      shank.rotation.x = Math.PI / 2;
      shank.position.set(x, y, -D / 2 + 0.04);
      bolts.add(head, spacer, shank);
      const cap = cyl(0.016, 0.016, 0.006, std(0xf2f4f6, { rough: 0.5 }), 14);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(x, y, -D / 2 - 0.003);
      caps.add(cap);
    }

    // ---------------- x-ray ----------------
    const ghost = own(std(0xdfe8f2, { metal: 0, rough: 0.2, opacity: 0.12 }));
    ghost.depthWrite = false;
    const shellMeshes: THREE.Mesh[] = [];
    cabinet.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.parent !== door) shellMeshes.push(m);
    });
    const savedMat = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    const noRay = () => {};
    let xray = false;
    function setXray(on: boolean) {
      if (on === xray) return;
      xray = on;
      if (on)
        shellMeshes.forEach((m) => {
          if (m === backPanel) return; // keep the back panel: the bolts sit in it
          savedMat.set(m, m.material);
          m.material = ghost;
          m.raycast = noRay; // taps go through the ghost to the parts inside
        });
      else {
        savedMat.forEach((mat, m) => {
          m.material = mat;
          m.raycast = THREE.Mesh.prototype.raycast;
        });
        savedMat.clear();
      }
      door.visible = !on;
      stage.invalidate(60);
    }

    // ---------------- labels ----------------
    const runTag = tag('', '');
    let runOn = false;
    stage.addLabel(runTag, () => mach.position.clone().add(new THREE.Vector3(0, FOOT + H + 0.07, 0)), { dy: -14, visible: () => runOn });

    // ---------------- picking ----------------
    const parts = new Map<string, THREE.Object3D[]>([
      ['drum', [tubG, door]],
      ['back', [bolts, caps, backPanel]],
      ['springs', springs],
      ['dampers', [dampers]],
      ['feet', [feet]],
      ['floor', [floor]],
      ['load', [towels]],
    ]);
    parts.forEach((objs, id) => objs.forEach((o) => stage.addPickable(o, () => pick(id))));
    // the rest of the cabinet: you look in through the door
    stage.addPickable(cabinet, () => pick('drum'));

    // ---------------- motion ----------------
    let drumAng = 0;
    let walked = 0;
    let yaw = 0;
    function pose(tubX: number, tubY: number) {
      tubG.position.set(tubX, DOOR_Y + tubY, -0.02);
      // the springs hang from the top of the cabinet to the tub
      springs.forEach((sp, i) => {
        const bottom = DOOR_Y + tubY + 0.19;
        sp.position.set((i ? 0.17 : -0.17) + tubX * 0.6, bottom, -0.02);
        sp.scale.set(1, Math.max(0.02, SPRING_TOP - bottom), 1);
      });
      damperBodies.forEach((rod, i) => rod.position.set((i ? 0.15 : -0.15) + tubX * 0.5, FOOT + 0.16 + tubY * 0.8, -0.02));
    }
    function setState(s: FixState) {
      const locked = s.bolts !== 'out';
      bolts.visible = locked;
      caps.visible = !locked;
      brickMesh.visible = s.brick === 'yes';
      brickMesh.position.y = FOOT + H + 0.035;
      // locked, the tub sits a little high on the bolts and the springs go slack
      pose(0, locked ? 0.012 : 0);
      towels.scale.setScalar(s.load === 'spread' ? 0.7 : 1);
      towels.rotation.z = 0;
      drum.rotation.z = drumAng = 0;
    }
    function home() {
      mach.position.set(0, 0, 0);
      mach.rotation.y = 0;
      walked = 0;
      yaw = 0;
    }

    let restoreHi: (() => void) | null = null;
    const VIEWS: Record<string, [THREE.Vector3, THREE.Vector3, [number, number]]> = {
      front: [new THREE.Vector3(1.15, 1.1, 1.95), new THREE.Vector3(0.02, 0.5, 0), [1.3, 1.24]],
      back: [new THREE.Vector3(-1.0, 1.0, -1.75), new THREE.Vector3(0, 0.5, 0), [1.15, 1.16]],
      inside: [new THREE.Vector3(1.25, 0.95, 1.45), new THREE.Vector3(0, 0.5, 0), [1.05, 1.1]],
    };

    function reset(s: FixState) {
      home();
      setState(s);
      runOn = false;
      stage.invalidate(80);
    }
    reset(def.initial);

    /** Run the drum through a speed profile; the cabinet or the tub moves depending on the bolts. */
    async function run(s: FixState, dur: number, rpmAt: (k: number) => number, walkTotal: number) {
      const locked = s.bolts !== 'out';
      await anim(stage, dur, (k, dt) => {
        const r = rpmAt(k);
        const m = machine(s, r);
        drumAng += Math.min(r, 160) * 0.105 * dt; // drawn slower than real: fast but readable
        drum.rotation.z = drumAng;
        // clothes tumble at the bottom when slow; above ~90 rpm they press against the wall and go round with it
        if (r <= 90) towels.rotation.z = -drumAng + 0.35 + 0.25 * Math.sin(drumAng * 1.3);
        const phase = drumAng * 3;
        if (locked) {
          const a = Math.min(0.012, m.shake * 0.0016);
          mach.position.x = walked * 0.01 + Math.sin(phase * 1.7) * a;
          mach.position.z = Math.cos(phase * 1.3) * a * 0.6;
          mach.position.y = Math.abs(Math.sin(phase)) * a * 0.5;
          if (walkTotal > 0 && r > 700) {
            walked = Math.min(walkTotal, walked + dt * (walkTotal / (dur * 0.55)));
            yaw = -walked * 0.004;
          }
          mach.rotation.y = yaw;
          if (brickMesh.visible) brickMesh.position.y = FOOT + H + 0.035 + Math.abs(Math.sin(phase * 0.9)) * a * 1.5;
        } else {
          const a = Math.min(0.03, m.tub * 0.0022);
          pose(Math.cos(phase) * a, Math.sin(phase) * a * 0.8);
        }
        runTag.textContent = `${num(Math.round(r / 10) * 10)} rpm · ${tr(l('shaking', 'temblor'))} ${num(m.shake, 1)} mm${locked && walked > 0 ? ` · ${tr(l('walked', 'caminó'))} ${num(walked)} cm` : ''}`;
      });
      mach.position.y = 0;
      if (!locked) pose(0, 0);
      if (brickMesh.visible) brickMesh.position.y = FOOT + H + 0.035;
    }

    return {
      views: [
        { id: 'front', label: l('Front', 'Frente') },
        { id: 'back', label: l('Back', 'Atrás') },
        { id: 'inside', label: l('X-ray', 'Rayos X') },
      ],
      setView(id) {
        const v = VIEWS[id];
        if (!v) return;
        restoreHi?.();
        restoreHi = null;
        setXray(id === 'inside');
        stage.setHome(v[0], v[1], true, v[2]);
      },
      apply(s) {
        reset(s);
      },
      async play(s, id, r) {
        reset(s);
        runOn = true;
        runTag.className = 'tag label3d';
        const m = machine(s);
        if (id === 'slow') {
          await run(s, 3, () => 50, 0);
        } else if (id === 'ramp') {
          await run(s, 5, (k) => k * RPM_SPIN, 0);
        } else {
          await run(s, 4.5, (k) => Math.min(1, k * 2.5) * RPM_SPIN, m.walk);
        }
        runTag.className = `tag label3d ${id === 'slow' ? '' : r.pass ? 'green' : 'red'}`;
        if (id === 'spin') runTag.textContent = r.pass ? `${tr(l('Calm at 1,200 rpm', 'Tranquila a 1200 rpm'))} ✓` : `${tr(l('Walked', 'Caminó'))} ${num(m.walk)} cm ✗`;
      },
      highlight(id) {
        restoreHi?.();
        restoreHi = null;
        const list = id ? parts.get(id) : undefined;
        if (list) {
          const wasX = xray;
          // springs, dampers and drum live inside the cabinet
          if (id === 'springs' || id === 'dampers') setXray(true);
          const undo = list.map((o) => highlight(o));
          restoreHi = () => {
            undo.forEach((u) => u());
            if (!wasX) setXray(false);
          };
        }
        stage.invalidate(60);
      },
    };
  },
};

export default def;
