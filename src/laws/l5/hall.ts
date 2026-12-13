import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { Exploder, MAT, box, cyl, own, std, tag } from '../../three/kit';
import type { HallModule } from '../types';

const YC = 0.78; // window centre height

/** Rounded rectangle path centred on the origin. */
function rr<T extends THREE.Path>(p: T, w: number, h: number, r: number): T {
  const x = w / 2 - r;
  const y = h / 2 - r;
  p.moveTo(x + r, -y);
  p.lineTo(x + r, y);
  p.absarc(x, y, r, 0, Math.PI / 2, false);
  p.lineTo(-x, y + r);
  p.absarc(-x, y, r, Math.PI / 2, Math.PI, false);
  p.lineTo(-x - r, -y);
  p.absarc(-x, -y, r, Math.PI, Math.PI * 1.5, false);
  p.lineTo(x, -y - r);
  p.absarc(x, -y, r, Math.PI * 1.5, Math.PI * 2, false);
  return p;
}

/** A flat plate (rounded outline, optional rounded hole) of a given thickness, front face at z = 0. */
function plate(o: [number, number, number], hole: [number, number, number] | null, depth: number, mat: THREE.Material): THREE.Mesh {
  const s = rr(new THREE.Shape(), ...o);
  if (hole) s.holes.push(rr(new THREE.Path(), ...hole));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 14 });
  g.translate(0, 0, -depth / 2);
  return new THREE.Mesh(g, mat);
}

const mod: HallModule = {
  title: l('Airliner window', 'Ventana de avión'),
  blurb: l(
    'Every part of this window is shaped by the Comet’s lesson. The corners are fully rounded so force flows around the opening, and extra metal is riveted around the hole where the stress crowds. Run it to fly a few pressure cycles.',
    'Cada pieza de esta ventana está diseñada con la lección del Comet. Las esquinas son totalmente redondeadas para que la fuerza rodee la abertura, y hay metal extra remachado alrededor del agujero, donde se amontona el esfuerzo. Hazla funcionar para volar algunos ciclos de presión.',
  ),
  stageOpts: {
    camPos: [1.3, 1.0, 1.05],
    target: [0, 0.74, 0.05],
    fov: 38,
    fit: [1.15, 1.05],
    orbit: { minDist: 0.5, maxDist: 3.5, minPolar: 0.3, maxPolar: 1.6 },
    floor: { radius: 2.5 },
  },
  build(stage) {
    const scene = stage.scene;
    const ex = new Exploder();
    const root = new THREE.Group();
    root.position.y = YC;
    scene.add(root);

    // skeleton: frames and stringers (cabin side of the skin)
    const ribMat = own(std(0x8fae6a, { metal: 0.3, rough: 0.55 }));
    const frames = new THREE.Group();
    for (const x of [-0.44, 0.44]) {
      const f = box(0.035, 0.92, 0.07, ribMat);
      f.position.set(x, 0, 0.02);
      frames.add(f);
    }
    for (const y of [-0.37, 0.37]) {
      const st = box(0.84, 0.025, 0.035, ribMat);
      st.position.set(0, y, 0.005);
      frames.add(st);
    }
    root.add(frames);
    // a simple stand
    for (const x of [-0.44, 0.44]) {
      const leg = box(0.05, YC - 0.46, 0.05, MAT.iron());
      leg.position.set(x, -(YC - 0.46) / 2 - 0.46, 0.02);
      root.add(leg);
      const foot = box(0.07, 0.02, 0.3, MAT.iron());
      foot.position.set(x, -YC + 0.01, 0.02);
      root.add(foot);
    }

    // outside: skin with its cut-out, doubler, rivets
    const skinMat = own(std(0xe8ecef, { metal: 0.35, rough: 0.35, side: THREE.DoubleSide }));
    const skin = plate([1.0, 0.9, 0.04], [0.27, 0.37, 0.11], 0.004, skinMat);
    skin.position.z = -0.03;
    const rivets = new THREE.Group();
    const rivetMat = MAT.steel();
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * Math.PI * 2;
      const rv = cyl(0.006, 0.006, 0.004, rivetMat, 8);
      rv.rotation.x = Math.PI / 2;
      // around a rounded rectangle: superellipse
      const c = Math.cos(a);
      const s = Math.sin(a);
      const px = Math.sign(c) * Math.pow(Math.abs(c), 0.6) * 0.19;
      const py = Math.sign(s) * Math.pow(Math.abs(s), 0.6) * 0.24;
      rv.position.set(px, py, -0.033);
      rivets.add(rv);
    }
    const skinG = new THREE.Group();
    skinG.add(skin, rivets);
    root.add(skinG);
    const doublerMat = own(std(0x9fb48a, { metal: 0.4, rough: 0.45 }));
    const doubler = plate([0.44, 0.54, 0.17], [0.27, 0.37, 0.11], 0.006, doublerMat);
    doubler.position.z = -0.024;
    root.add(doubler);

    // window frame (forging) and pane stack
    const forging = plate([0.33, 0.43, 0.14], [0.235, 0.335, 0.095], 0.032, own(std(0xb8c0c8, { metal: 0.85, rough: 0.3 })));
    forging.position.z = -0.006;
    root.add(forging);
    const paneMat = own(std(0x9fd3ff, { metal: 0, rough: 0.05, opacity: 0.32 }));
    const outer = plate([0.25, 0.35, 0.1], null, 0.012, paneMat);
    outer.position.z = -0.012;
    root.add(outer);
    const seal = plate([0.25, 0.35, 0.1], [0.215, 0.315, 0.088], 0.008, MAT.rubber());
    seal.position.z = 0.0;
    root.add(seal);
    const inner = plate([0.24, 0.34, 0.095], null, 0.007, own(std(0xbfe3ff, { metal: 0, rough: 0.05, opacity: 0.28 })));
    inner.position.z = 0.009;
    root.add(inner);
    const breather = cyl(0.004, 0.004, 0.009, MAT.steelDark(), 8);
    breather.rotation.x = Math.PI / 2;
    breather.position.set(0, -0.12, 0);
    inner.add(breather);
    const clips = new THREE.Group();
    for (const [x, y] of [
      [0, 0.19],
      [0, -0.19],
      [0.14, 0.09],
      [-0.14, 0.09],
      [0.14, -0.09],
      [-0.14, -0.09],
    ]) {
      const c = box(0.03, 0.02, 0.01, MAT.steelDark());
      c.position.set(x, y, 0.017);
      clips.add(c);
    }
    root.add(clips);

    // cabin side: trim reveal, scratch pane, shade
    const trimMat = own(std(0xf0efe8, { rough: 0.7 }));
    const reveal = plate([0.4, 0.52, 0.16], [0.225, 0.325, 0.09], 0.05, trimMat);
    reveal.position.z = 0.085;
    root.add(reveal);
    const scratch = plate([0.226, 0.326, 0.09], null, 0.003, own(std(0xd7ecff, { metal: 0, rough: 0.1, opacity: 0.22 })));
    scratch.position.z = 0.07;
    root.add(scratch);
    const shade = box(0.22, 0.13, 0.004, own(std(0xdedbd2, { rough: 0.8 })));
    shade.position.set(0, 0.095, 0.075);
    root.add(shade);

    ex.add(skinG, [0, 0, -1], 0.26);
    ex.add(doubler, [0, 0, -1], 0.15);
    ex.add(forging, [0, 0, -1], 0.06);
    ex.add(outer, [0, 0, 1], 0.06);
    ex.add(seal, [0, 0, 1], 0.12);
    ex.add(inner, [0, 0, 1], 0.18);
    ex.add(clips, [0, 0, 1], 0.24);
    ex.add(scratch, [0, 0, 1], 0.31);
    ex.add(reveal, [0, 0, 1], 0.38);
    ex.add(shade, [0, 0.4, 1], 0.45);

    const st = tag('', 'yellow');
    let stOn = false;
    stage.addLabel(st, () => new THREE.Vector3(0, YC + 0.52, 0), { visible: () => stOn });

    // ---- run: pressure cycles, one per "flight" ----
    let t = 0;
    let flights = 0;
    doublerMat.emissive.setRGB(1, 0.45, 0.05);
    doublerMat.emissiveIntensity = 0;

    const objects = new Map<string, THREE.Object3D>([
      ['skin', skinG],
      ['doubler', doubler],
      ['frame', forging],
      ['outer', outer],
      ['seal', seal],
      ['inner', inner],
      ['clips', clips],
      ['reveal', reveal],
      ['frames', frames],
    ]);
    return {
      objects,
      canRun: true,
      parts: [
        {
          id: 'skin',
          name: l('Fuselage skin', 'Revestimiento del fuselaje'),
          desc: l(
            'Aluminium under 2 mm thick. Every flight the cabin pressure stretches it like a balloon, then lets it relax: one fatigue cycle per flight.',
            'Aluminio de menos de 2 mm de espesor. En cada vuelo la presión de la cabina lo estira como un globo y luego lo suelta: un ciclo de fatiga por vuelo.',
          ),
          law: 5,
        },
        {
          id: 'doubler',
          name: l('Doubler', 'Refuerzo (doubler)'),
          desc: l(
            'An extra layer of metal riveted around the cut-out. Cutting a hole removes material exactly where the stress crowds, so this ring puts it back.',
            'Una capa extra de metal remachada alrededor del recorte. Cortar un agujero quita material justo donde se amontona el esfuerzo; este anillo lo devuelve.',
          ),
          law: 5,
        },
        {
          id: 'frame',
          name: l('Window frame', 'Marco de la ventana'),
          desc: l(
            'Machined from one solid piece, with fully rounded corners, so force flows around the opening instead of piling up in a corner.',
            'Mecanizado de una sola pieza maciza, con esquinas totalmente redondeadas, para que la fuerza rodee la abertura en vez de amontonarse en una esquina.',
          ),
          law: 5,
        },
        {
          id: 'outer',
          name: l('Outer pane', 'Panel exterior'),
          desc: l(
            'Thick stretched acrylic. It carries the whole pressure: at cruise, about half a tonne of force pushes outward on a window this size.',
            'Acrílico estirado grueso. Soporta toda la presión: en crucero, cerca de media tonelada de fuerza empuja hacia afuera sobre una ventana de este tamaño.',
          ),
          law: 7,
        },
        {
          id: 'seal',
          name: l('Seal', 'Sello'),
          desc: l(
            'A rubber gasket that keeps the pressure in and lets the panes move a little as the fuselage flexes, flight after flight.',
            'Una junta de goma que mantiene la presión adentro y deja que los paneles se muevan un poco cuando el fuselaje se flexiona, vuelo tras vuelo.',
          ),
          law: 4,
        },
        {
          id: 'inner',
          name: l('Inner pane', 'Panel interior'),
          desc: l(
            'A back-up: if the outer pane ever cracked, this one would hold. The tiny breather hole lets the outer pane do the work and keeps the gap from fogging.',
            'Un respaldo: si el panel exterior se agrietara, este aguantaría. El agujerito de ventilación deja que el exterior haga el trabajo y evita que se empañe.',
          ),
          law: 7,
        },
        {
          id: 'clips',
          name: l('Retainer clips', 'Clips de sujeción'),
          desc: l('Hold the pane stack firmly in the frame, clamped by friction.', 'Sujetan firmemente el conjunto de paneles en el marco, apretados por fricción.'),
          law: 6,
        },
        {
          id: 'reveal',
          name: l('Trim and scratch pane', 'Moldura y panel antirrayas'),
          desc: l(
            'The plastic you see from your seat, plus a thin pane in front of the real ones. Scratches are stress raisers, so this cheap pane takes them instead.',
            'El plástico que ves desde tu asiento, más un panel delgado delante de los verdaderos. Los rayones concentran esfuerzos, así que este panel barato se los lleva.',
          ),
          law: 5,
        },
        {
          id: 'frames',
          name: l('Frames and stringers', 'Cuadernas y larguerillos'),
          desc: l(
            'The fuselage’s skeleton. They carry loads around the window and stop a crack from running far.',
            'El esqueleto del fuselaje. Llevan las cargas alrededor de la ventana y evitan que una grieta corra lejos.',
          ),
          law: 5,
        },
      ],
      setExplode(v) {
        ex.set(v);
      },
      update(dt, running) {
        if (!running) return;
        t += dt;
        const c = t % 4.8;
        if (c < dt) flights++;
        // climb, cruise, descend: cabin pressure difference 0 → 1 → 0
        const p = c < 1.6 ? c / 1.6 : c < 3.2 ? 1 : Math.max(0, 1 - (c - 3.2) / 1.6);
        doublerMat.emissiveIntensity = p * 0.55;
        stOn = true;
        const phase =
          c < 1.6
            ? tr(l('Climbing: the cabin is pumped up', 'Subiendo: se infla la cabina'))
            : c < 3.2
              ? tr(l('Cruise: rounded corners spread the load', 'Crucero: las esquinas redondas reparten la carga'))
              : tr(l('Landing: pressure let out', 'Aterrizando: se suelta la presión'));
        st.textContent = `${tr(l('Flight', 'Vuelo'))} ${num(Math.max(1, flights))} · ${phase}`;
      },
    };
  },
};

export default mod;
