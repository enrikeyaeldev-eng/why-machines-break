import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { box, cyl, highlight, sphere, std, tag } from '../../three/kit';
import { anim } from '../common';
import type { FixDef, FixState } from '../types';
import { Beam, MATERIALS, SECTIONS, pointLoad } from './beam';

const SPAN = 4.0; // m
const PERSON = 785; // N (80 kg)
const LIMIT = (SPAN / 250) * 1000; // 16 mm
const E = MATERIALS.wood.E;
const BANK = 0.55; // bank top height
const SHOW = 3; // drawn ×3

const shapeOf = (s: FixState) => (s.orient === 'edge' ? 'edge' : 'flat') as 'edge' | 'flat';
const beamCount = (s: FixState) => (s.count === '3' ? 3 : 2);

/** Where each walker stands relative to the group centre (m along the bridge, and across it). */
const GROUP_X = [0, -0.3, 0.3];
const GROUP_Z = [0.05, -0.22, 0.25];
const groupX = (n: number) => GROUP_X.slice(0, n);

/** Sag (m) at mid-span with n people standing as a group in the middle. */
function sag(s: FixState, n: number) {
  const EI = E * SECTIONS[shapeOf(s)].I * 1e-12;
  const F = PERSON / beamCount(s);
  return groupX(n).reduce((acc, x) => acc + pointLoad(SPAN, SPAN / 2 + x, F, EI).v(SPAN / 2), 0);
}

const def: FixDef = {
  title: l('The bouncy bridge', 'El puente que rebota'),
  machine: l('Garden footbridge', 'Puente peatonal de jardín'),
  who: l('Ana, a new footbridge over her stream', 'Ana, un puente nuevo sobre su arroyo'),
  symptom: l(
    'My new footbridge sags and bounces like a trampoline when my friends and I cross. My neighbour says: add beams, thicker boards, tighten everything and paint it. Where do I even start?',
    'Mi puente nuevo se hunde y rebota como una cama elástica cuando cruzamos con mis amigos. Mi vecino dice: más vigas, tablas más gruesas, ajustar todo y pintarlo. ¿Por dónde empiezo?',
  ),
  lesson: l(
    'If you change four things at once, you never learn which one mattered, or whether one of them made it worse. Change one thing, test it and write down what happened. Then you know exactly what fixed it.',
    'Si cambias cuatro cosas a la vez, nunca sabrás cuál importó, ni si alguna lo empeoró. Cambia una sola cosa, pruébala y anota qué pasó. Así sabrás exactamente qué lo arregló.',
  ),
  system: l(
    'The deck boards rest on long beams that span the 4 m stream. All the weight of the people goes into bending those beams. A footbridge should sag no more than 1/250 of its span: 16 mm here.',
    'Las tablas del piso se apoyan en vigas largas que cruzan los 4 m del arroyo. Todo el peso de la gente se va en doblar esas vigas. Un puente peatonal no debería hundirse más de 1/250 de su luz: 16 mm aquí.',
  ),
  parts: [
    {
      id: 'beams',
      name: l('Beams', 'Vigas'),
      reading: (s) =>
        l(
          `${beamCount(s)} pine beams, 50 × 200 mm, ${shapeOf(s) === 'edge' ? 'stood on edge, with blocks between them so they can’t tip' : 'laid flat (wide face down) so the deck sits on a broad surface'}.`,
          `${beamCount(s)} vigas de pino de 50 × 200 mm, ${shapeOf(s) === 'edge' ? 'puestas de canto, con tacos entre ellas para que no se vuelquen' : 'acostadas (cara ancha abajo) para que el piso apoye en una superficie amplia'}.`,
        ),
    },
    {
      id: 'deck',
      name: l('Deck boards', 'Tablas del piso'),
      reading: (s) =>
        s.deck === '30'
          ? l('30 mm boards, firm underfoot.', 'Tablas de 30 mm, firmes al pisar.')
          : l('20 mm boards spanning just 0.8 m between the beams. They feel solid underfoot.', 'Tablas de 20 mm que cruzan solo 0,8 m entre las vigas. Se sienten firmes al pisar.'),
    },
    {
      id: 'rail',
      name: l('Handrail', 'Baranda'),
      reading: (s) =>
        s.rail === 'tight'
          ? l('All posts tight.', 'Todos los postes firmes.')
          : l('One post is a bit loose. It wobbles when you lean on it, but it carries no weight.', 'Un poste está algo flojo. Se mueve si te apoyas, pero no carga peso.'),
    },
    {
      id: 'wood',
      name: l('The wood', 'La madera'),
      reading: () => l('Pine, dry, no rot or cracks. Knock on it: it sounds solid.', 'Pino seco, sin podredumbre ni grietas. Al golpearlo suena sólido.'),
    },
    {
      id: 'pads',
      name: l('Supports', 'Apoyos'),
      reading: () => l('The beams sit on concrete pads on firm ground. They don’t move.', 'Las vigas apoyan en bases de hormigón sobre suelo firme. No se mueven.'),
    },
  ],
  changes: [
    {
      id: 'orient',
      part: 'beams',
      label: l('Beam orientation', 'Posición de las vigas'),
      options: [
        { v: 'flat', label: l('Flat (as found)', 'Acostadas (como estaba)') },
        { v: 'edge', label: l('Stand them on edge', 'Ponerlas de canto') },
      ],
    },
    {
      id: 'count',
      part: 'beams',
      label: l('Number of beams', 'Cantidad de vigas'),
      options: [
        { v: '2', label: l('2 beams (as found)', '2 vigas (como estaba)') },
        { v: '3', label: l('Add a third beam', 'Agregar una tercera viga') },
      ],
    },
    {
      id: 'deck',
      part: 'deck',
      label: l('Deck boards', 'Tablas del piso'),
      options: [
        { v: '20', label: l('20 mm (as found)', '20 mm (como estaba)') },
        { v: '30', label: l('Thicker 30 mm boards', 'Tablas más gruesas de 30 mm') },
      ],
    },
    {
      id: 'rail',
      part: 'rail',
      label: l('Handrail', 'Baranda'),
      options: [
        { v: 'loose', label: l('As found', 'Como estaba') },
        { v: 'tight', label: l('Tighten the loose post', 'Ajustar el poste flojo') },
      ],
    },
  ],
  hyps: [
    { id: 'deck', text: l('The deck boards are too thin', 'Las tablas del piso son muy delgadas') },
    { id: 'rail', text: l('The loose handrail lets it bounce', 'La baranda floja lo hace rebotar') },
    { id: 'beams', text: l('The beams lie flat, so they bend easily', 'Las vigas están acostadas, así que se doblan fácil'), correct: true },
    { id: 'wood', text: l('The wood is too weak', 'La madera es demasiado débil') },
  ],
  initial: { orient: 'flat', count: '2', deck: '20', rail: 'loose' },
  tests: [
    { id: 'one', label: l('One person walks across', 'Cruza una persona') },
    { id: 'three', label: l('Three friends cross together', 'Cruzan tres amigos juntos') },
  ],
  goal: 'three',
  test(s, id) {
    const n = id === 'one' ? 1 : 3;
    const mm = sag(s, n) * 1000;
    const pass = mm <= LIMIT;
    return {
      pass,
      headline: pass
        ? l(`Solid: ${num(mm, 1)} mm of sag in the middle. It barely moves.`, `Firme: ${num(mm, 1)} mm de flecha en el centro. Casi no se mueve.`)
        : l(`It sags ${num(mm, 1)} mm in the middle and bounces with every step.`, `Se hunde ${num(mm, 1)} mm en el centro y rebota a cada paso.`),
      metrics: [
        { label: l('Sag in the middle', 'Flecha en el centro'), value: `${num(mm, 1)} mm`, state: pass ? 'ok' : 'bad' },
        { label: l('Allowed', 'Permitido'), value: `${num(LIMIT)} mm` },
        { label: l('Load', 'Carga'), value: `${n * 80} kg` },
      ],
    };
  },
  debrief(s) {
    const a = sag(def.initial, 3) * 1000;
    const b = sag(s, 3) * 1000;
    const third = sag({ ...def.initial, count: '3' }, 3) * 1000;
    return l(
      `Laid flat, each beam is only 50 mm deep. Stood on edge, the same wood is 200 mm deep and 16 times stiffer. With three people the sag went from ${num(a, 1)} mm to ${num(b, 1)} mm. A third flat beam alone only gets it to ${num(third, 1)} mm, and thicker boards or a tight rail change nothing. Testing one change at a time is how you know which is which.`,
      `Acostada, cada viga tiene solo 50 mm de altura. De canto, la misma madera tiene 200 mm y es 16 veces más rígida. Con tres personas la flecha pasó de ${num(a, 1)} mm a ${num(b, 1)} mm. Una tercera viga acostada sola la deja en ${num(third, 1)} mm, y tablas más gruesas o una baranda firme no cambian nada. Probar un cambio a la vez es como sabes cuál es cuál.`,
    );
  },
  stageOpts: {
    camPos: [0.8, 1.7, 6.8],
    target: [0, 0.85, 0],
    fov: 40,
    fit: [6.2, 2.4],
    floor: false,
    orbit: { minPolar: 0.4, maxPolar: 1.6, minDist: 1, maxDist: 12 },
  },

  build(stage, pick) {
    const scene = stage.scene;
    // ---- landscape ----
    const grass = std(0x335a2e, { rough: 1 });
    const soil = std(0x4a3a2a, { rough: 1 });
    for (const sx of [-1, 1]) {
      const bank = box(2.4, BANK, 3.2, grass);
      bank.position.set(sx * 3.3, BANK / 2, 0);
      const face = box(0.3, BANK - 0.05, 3.2, soil);
      face.position.set(sx * 2.05, (BANK - 0.05) / 2, 0);
      scene.add(bank, face);
    }
    const bed = box(4.2, 0.04, 3.2, std(0x2a2622, { rough: 1 }));
    bed.position.set(0, 0.02, 0);
    const water = box(4.0, 0.02, 3.2, std(0x2a6fb0, { rough: 0.15, metal: 0.1, opacity: 0.8 }));
    water.position.set(0, 0.14, 0);
    scene.add(bed, water);
    const pads: THREE.Mesh[] = [];
    for (const sx of [-1, 1]) {
      const p = box(0.35, 0.12, 1.2, std(0x9aa0a6, { rough: 0.9 }));
      p.position.set(sx * 2.05, BANK + 0.06 - 0.06, 0);
      pads.push(p);
      scene.add(p);
    }
    const padTop = BANK + 0.06;

    // ---- bridge (rebuilt when the beams change) ----
    const bridge = new THREE.Group();
    scene.add(bridge);
    let beams: Beam[] = [];
    let beamZ: number[] = [];
    const deckMat = std(0xb07a45, { rough: 0.8 });
    const boards: THREE.Mesh[] = [];
    for (let x = -2.1; x <= 2.11; x += 0.15) {
      const b = box(0.13, 0.02, 1.1, deckMat, 0.004);
      b.position.x = x;
      boards.push(b);
      bridge.add(b);
    }
    const railMat = std(0x8a6238, { rough: 0.8 });
    const posts: THREE.Mesh[] = [];
    for (const x of [-2.0, -1.0, 0, 1.0, 2.0]) {
      const p = box(0.07, 0.95, 0.07, railMat);
      p.position.set(x, 0, -0.52);
      posts.push(p);
      bridge.add(p);
    }
    const rail = box(4.2, 0.06, 0.08, railMat);
    rail.position.set(0, 0, -0.52);
    bridge.add(rail);

    let state: FixState = { ...def.initial };
    let depth = 0.05;
    let boardT = 0.02;
    function buildBeams() {
      beams.forEach((b) => {
        bridge.remove(b.mesh);
        b.dispose();
      });
      const n = beamCount(state);
      beamZ = n === 3 ? [-0.38, 0, 0.38] : [-0.38, 0.38];
      beams = beamZ.map((z) => {
        const b = new Beam(shapeOf(state), 4.3, 1, 48);
        b.mesh.position.z = z;
        bridge.add(b.mesh);
        return b;
      });
      registerPicks();
      depth = SECTIONS[shapeOf(state)].d / 1000;
      boardT = state.deck === '30' ? 0.03 : 0.02;
      boards.forEach((b) => (b.scale.y = boardT / 0.02));
    }

    // ---- people ----
    const people: THREE.Group[] = [];
    const shirtCols = [0xe76f51, 0x2a9d8f, 0xe9c46a];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      const shirt = std(shirtCols[i], { rough: 0.8 });
      const pants = std(0x264653, { rough: 0.85 });
      const body = cyl(0.17, 0.15, 0.62, shirt, 12);
      body.position.y = 1.18;
      const head = sphere(0.12, std(0xd9a27a, { rough: 0.7 }), 12);
      head.position.y = 1.62;
      g.add(body, head);
      for (const z of [-0.08, 0.08]) {
        const leg = cyl(0.065, 0.06, 0.86, pants, 8);
        leg.position.set(0, 0.43, z);
        leg.userData.leg = z;
        g.add(leg);
      }
      g.visible = false;
      people.push(g);
      scene.add(g);
    }

    // ---- sag gauge ----
    const ruler = box(0.035, 0.5, 0.035, std(0xffc21a, { rough: 0.5 }));
    ruler.position.set(0, 0.36, 0.62);
    for (let i = 0; i < 6; i++) {
      const tick = box(0.07, 0.006, 0.01, std(0x20242a));
      tick.position.set(0, 0.14 + i * 0.09, 0.64);
      scene.add(tick);
    }
    const pointer = box(0.2, 0.012, 0.012, std(0xff4d4d, { emissive: 0x401010 }));
    scene.add(ruler, pointer);
    let sagShown = 0;
    let peak = 0;
    let walking = false;
    let gaugeOn = false;
    let view = 'side';
    const gTag = tag('', '');
    stage.addLabel(gTag, () => new THREE.Vector3(0, 0.25, 0.7), { visible: () => gaugeOn });

    // ---- pose the bridge for people at positions xs (world x) ----
    let load: number[] = [];
    let bob = 0;
    function pose() {
      const I = SECTIONS[shapeOf(state)].I * 1e-12;
      const n = beams.length;
      const loads = load.filter((x) => Math.abs(x) < SPAN / 2).map((x) => pointLoad(SPAN, x + SPAN / 2, PERSON / n, E * I));
      const v = (x: number) => loads.reduce((acc, p) => acc + p.v(x + SPAN / 2), 0);
      const M = (x: number) => loads.reduce((acc, p) => acc + p.M(x + SPAN / 2), 0);
      const dy = (x: number) => v(x) * SHOW;
      const c = SECTIONS[shapeOf(state)].c / 1000;
      const stress = (x: number, yf: number) => (-yf * ((M(x) * c) / I / 1e6)) / 20;
      const base = new THREE.Color(0xc8955a).multiplyScalar(0.8);
      beams.forEach((b) => {
        b.update(dy, stress, base);
        b.mesh.position.y = padTop + depth / 2;
      });
      const deckY = (x: number) => padTop + depth - dy(x) + boardT / 2;
      boards.forEach((b) => (b.position.y = deckY(b.position.x)));
      posts.forEach((p) => (p.position.y = deckY(p.position.x) + 0.47));
      rail.position.y = deckY(0) + 0.95;
      rail.scale.y = 1;
      people.forEach((p) => {
        if (p.visible) p.position.y = (Math.abs(p.position.x) <= 2.15 ? deckY(p.position.x) + boardT / 2 : BANK) + bob;
      });
      pointer.position.set(0, padTop - dy(0), 0.6);
      sagShown = v(0);
      if (walking) peak = Math.max(peak, sagShown);
      const mm = (walking ? sagShown : peak) * 1000;
      const word = walking ? tr(l('sag', 'flecha')) : tr(l('max sag', 'flecha máx.'));
      gTag.textContent = `${word} ${num(mm, mm < 10 ? 1 : 0)} mm`;
      gTag.className = `tag label3d ${mm > LIMIT ? 'red' : 'green'}`;
      stage.invalidate(60);
    }

    // pick targets (re-registered whenever the beams are rebuilt)
    function registerPicks() {
      stage.clearPickables();
      beams.forEach((b) => stage.addPickable(b.mesh, () => pick('beams')));
      boards.forEach((b) => stage.addPickable(b, () => pick('deck')));
      posts.forEach((p) => stage.addPickable(p, () => pick('rail')));
      stage.addPickable(rail, () => pick('rail'));
      pads.forEach((p) => stage.addPickable(p, () => pick('pads')));
    }

    const VIEWS: Record<string, [THREE.Vector3, THREE.Vector3, [number, number]]> = {
      side: [new THREE.Vector3(0.8, 1.7, 6.8), new THREE.Vector3(0, 0.85, 0), [6.2, 2.4]],
      end: [new THREE.Vector3(-3.25, 0.8, 0.4), new THREE.Vector3(-2.15, 0.66, 0.12), [1.25, 0.55]],
    };
    let restoreHi: (() => void) | null = null;
    buildBeams();
    pose();

    return {
      views: [
        { id: 'side', label: l('Side', 'Lado') },
        { id: 'end', label: l('Beam ends', 'Extremos') },
      ],
      setView(id) {
        const v = VIEWS[id];
        if (!v) return;
        view = id;
        stage.setHome(v[0], v[1], true, v[2]);
      },
      apply(s) {
        state = { ...s };
        buildBeams();
        load = [];
        people.forEach((p) => (p.visible = false));
        gaugeOn = false;
        walking = false;
        peak = 0;
        pose();
      },
      async play(s, id) {
        state = { ...s };
        const n = id === 'one' ? 1 : 3;
        const offs = groupX(n);
        people.forEach((p, i) => {
          p.visible = i < n;
          if (i < n) p.position.set(-3.2 + offs[i], BANK, n === 1 ? 0 : GROUP_Z[i]);
        });
        if (beams.length === 0) buildBeams();
        gaugeOn = true;
        walking = true;
        peak = 0;
        // from the beam-end camera the walkers would block the view: they still load the bridge
        const loadOnly = view === 'end';
        // walk to the middle, pause, walk off
        const walk = (from: number, to: number, dur: number) =>
          anim(stage, dur, (k) => {
            const x = from + (to - from) * k;
            const ph = k * dur * 7;
            bob = Math.abs(Math.sin(ph)) * 0.03;
            people.forEach((p, i) => {
              if (i >= n) return;
              p.position.x = x + offs[i];
              p.visible = !loadOnly && Math.abs(p.position.x) < 3.1;
              p.children.forEach((c) => {
                if (c.userData.leg !== undefined) c.rotation.z = Math.sin(ph + (c.userData.leg > 0 ? Math.PI : 0)) * 0.3;
              });
            });
            load = people.slice(0, n).map((p) => p.position.x);
            pose();
          });
        await walk(-3.2, 0, 2.6);
        bob = 0;
        await anim(stage, 0.9, () => pose());
        await walk(0, 3.2, 2.2);
        load = [];
        bob = 0;
        walking = false;
        people.forEach((p) => (p.visible = false));
        pose();
      },
      highlight(id) {
        restoreHi?.();
        restoreHi = null;
        const map: Record<string, THREE.Object3D[]> = {
          beams: beams.map((b) => b.mesh),
          deck: boards,
          rail: [rail, ...posts],
          pads,
          wood: beams.map((b) => b.mesh),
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

export default def;
