import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { COL, MAT, Arrow, blobShadow, box, cyl, std, tag, wedge } from '../../three/kit';
import { segmented, slider, toggle } from '../../ui/widgets';
import { clamp } from '../common';
import type { PlayModule } from '../types';
import { Beam, MATERIALS, SECTIONS, pointLoad, type Mat, type Shape } from './beam';

const SPAN = 2.0; // m between supports
const LEN = 2.3;
const VIS = 2.2; // section drawn 2.2× real size so shapes read on a phone

const mod: PlayModule = {
  intro: l(
    '<b>Load a beam and watch it bend.</b> Drag the weight along the beam, add force, and try different shapes and materials. Colours show stress: <span style="color:#6aa8ff">blue</span> is squeezed, <span style="color:#ff6a5f">red</span> is stretched.',
    '<b>Carga una viga y mira cómo se dobla.</b> Arrastra el peso por la viga, súmale fuerza y prueba formas y materiales. Los colores muestran el esfuerzo: <span style="color:#6aa8ff">azul</span> es comprimido, <span style="color:#ff6a5f">rojo</span> es estirado.',
  ),
  challenges: [
    {
      id: 'edge',
      text: l('Make the beam at least 10× stiffer without adding material.', 'Haz la viga al menos 10 veces más rígida sin agregar material.'),
      win: l('Same wood, stood on its edge: 16 times stiffer. Stiffness grows with depth × depth × depth.', 'La misma madera, puesta de canto: 16 veces más rígida. La rigidez crece con altura × altura × altura.'),
    },
    {
      id: 'sag',
      text: l('With wood and at least 5 kN, keep the sag under 1 mm.', 'Con madera y al menos 5 kN, mantén la flecha por debajo de 1 mm.'),
      win: l('Only the I-beam does it: the same amount of wood, moved to the top and bottom where the stress is. The middle of a beam barely works.', 'Solo la viga en I lo logra: la misma madera, llevada arriba y abajo donde está el esfuerzo. El centro de una viga casi no trabaja.'),
    },
    {
      id: 'break',
      text: l('Break the wooden plank.', 'Rompe el tablón de madera.'),
      win: l('It failed under the load, on the top and bottom faces, where the colours were brightest. Stress, not force, decides.', 'Falló bajo la carga, en las caras de arriba y abajo, donde los colores eran más intensos. Decide el esfuerzo, no la fuerza.'),
    },
  ],
  stageOpts: {
    camPos: [0.7, 1.15, 3.3],
    target: [0, 0.55, 0],
    fov: 38,
    fit: [2.6, 1.25],
    orbit: { minPolar: 0.3, maxPolar: 1.6, minDist: 1, maxDist: 7 },
  },

  mount(ctx) {
    const { stage, hud, controls, challenges } = ctx;
    const scene = stage.scene;
    let shape: Shape = 'flat';
    let mat: Mat = 'wood';
    let force = 3000; // N
    let pos = 0; // load x (world), −0.9 … 0.9
    let exaggerate = true;
    let broken = false;
    const Y = 0.62; // beam centre height

    hud
      .add('sag', l('Sag', 'Flecha'), { color: 'var(--accent)' })
      .add('st', l('Max stress', 'Esfuerzo máx.'), { color: 'var(--red)' })
      .add('k', l('Stiffness', 'Rigidez'), { color: 'var(--green)' });

    // supports
    const supMat = std(0x4c5560, { metal: 0.4, rough: 0.6 });
    const supports = [-SPAN / 2, SPAN / 2].map((sx) => {
      const w = wedge(0.22, 0.16, 0.5, supMat);
      const ped = box(0.3, 1, 0.5, std(0x2b323c, { rough: 0.8 }));
      w.position.x = sx;
      ped.position.x = sx;
      scene.add(w, ped);
      return { w, ped };
    });
    const placeSupports = (half: number) => {
      const base = Y - half - 0.16;
      for (const s of supports) {
        s.w.position.y = base;
        s.ped.scale.y = base;
        s.ped.position.y = base / 2;
      }
    };
    scene.add(blobShadow(2.8, 0.9, 0.4));

    let beam = new Beam(shape, LEN, VIS);
    scene.add(beam.mesh);

    // the weight: a stack of plates on a hanger that rides on the beam
    const weight = new THREE.Group();
    const plateMat = MAT.handle();
    const plates: THREE.Mesh[] = [];
    for (let i = 0; i < 10; i++) {
      const p = cyl(0.09, 0.09, 0.028, plateMat, 20);
      p.position.y = 0.03 + i * 0.032;
      plates.push(p);
      weight.add(p);
    }
    const rod = cyl(0.01, 0.01, 0.38, MAT.steel(), 8);
    rod.position.y = 0.2;
    weight.add(rod);
    const hit = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.5, 8), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.2;
    weight.add(hit);
    scene.add(weight);
    const arrow = new Arrow(COL.blue, 0.012, 0.06, 0.03);
    scene.add(arrow);

    const fTag = tag('', 'blue');
    stage.addLabel(fTag, () => weight.position.clone().add(new THREE.Vector3(0, 0.5, 0)));
    let hintOn = true;
    const dragTag = tag(tr(l('↔ DRAG', '↔ ARRASTRA')), 'hint');
    stage.addLabel(dragTag, () => weight.position.clone().add(new THREE.Vector3(0, -0.36, 0.3)), { visible: () => hintOn });
    const failTag = tag('', 'red');
    stage.addLabel(failTag, () => new THREE.Vector3(pos, Y - 0.32, 0.3), { visible: () => broken });

    const physics = () => {
      const S = SECTIONS[shape];
      const M = MATERIALS[mat];
      const I = S.I * 1e-12; // mm⁴ → m⁴
      const a = pos + SPAN / 2;
      const pl = pointLoad(SPAN, a, force, M.E * I);
      const sigmaMax = (pl.Mmax * (S.c / 1000)) / I / 1e6; // MPa
      const sagMid = pl.v(a); // m, under the load
      let vmax = 0;
      for (let s = 0.02; s < SPAN; s += 0.02) vmax = Math.max(vmax, pl.v(s));
      return { pl, sigmaMax, sagMid, vmax, kRatio: S.I / SECTIONS.flat.I, strength: M.strength, I, a };
    };

    function update() {
      const p = physics();
      if (!broken && p.sigmaMax > p.strength) {
        broken = true;
        failTag.textContent = tr(mat === 'wood' ? l('SNAP! Stress beat the wood', '¡CRAC! El esfuerzo venció a la madera') : l('Bent for good: the metal yielded', 'Doblada para siempre: el metal cedió'));
        if (mat === 'wood' && shape === 'flat') challenges.complete('break');
      }
      const k = exaggerate ? 10 : 1;
      const kink = broken ? (mat === 'wood' ? 0.22 : 0.09) : 0;
      const dy = (x: number) => {
        const s = x + SPAN / 2;
        let v = Math.min(0.35, p.pl.v(s) * k);
        if (kink > 0 && s > 0 && s < SPAN) v += kink * (s <= p.a ? s / p.a : (SPAN - s) / (SPAN - p.a));
        return v;
      };
      const ref = p.strength; // colour full at the failure stress
      const stress = (x: number, yf: number) => {
        const s = x + SPAN / 2;
        const sig = (p.pl.M(s) * (SECTIONS[shape].c / 1000)) / p.I / 1e6; // at the outer fibre
        return (-yf * sig) / ref;
      };
      beam.update(dy, stress, new THREE.Color(MATERIALS[mat].color).multiplyScalar(0.8));
      beam.mesh.position.y = Y;
      placeSupports(beam.halfDepth);
      const top = Y + beam.halfDepth - dy(pos);
      weight.position.set(pos, top, 0);
      const shown = Math.max(1, Math.min(10, Math.round(force / 1000)));
      plates.forEach((pl, i) => (pl.visible = i < shown));
      arrow.tipAt(new THREE.Vector3(pos, top + 0.02, 0.22), new THREE.Vector3(0, -1, 0), 0.12 + force / 30000);
      fTag.textContent = `${num(force / 1000, 1)} kN ≈ ${num(force / 750)} ${tr(l('people', 'personas'))}`;
      const sagMm = p.vmax * 1000;
      hud.set('sag', sagMm < 1 ? `${num(sagMm, 2)} mm` : `${num(sagMm, sagMm < 10 ? 1 : 0)} mm`, broken ? tr(l('broken', 'rota')) : exaggerate ? tr(l('drawn ×10', 'dibujada ×10')) : tr(l('true scale', 'escala real')), broken ? 'bad' : sagMm < 1 ? 'ok' : '');
      hud.set('st', `${num(p.sigmaMax, 1)} MPa`, `${tr(l('limit', 'límite'))} ${p.strength}`, p.sigmaMax > p.strength ? 'bad' : p.sigmaMax > 0.7 * p.strength ? 'warn' : '');
      hud.set('k', `×${num(p.kRatio, 0)}`, tr(l('vs flat plank', 'vs tablón plano')), p.kRatio >= 10 ? 'ok' : '');
      if (mat === 'wood' && p.kRatio >= 10 && !broken) challenges.complete('edge');
      if (mat === 'wood' && force >= 5000 && !broken && sagMm < 1) challenges.complete('sag');
      stage.invalidate(60);
    }

    function rebuildBeam() {
      scene.remove(beam.mesh);
      beam.dispose();
      beam = new Beam(shape, LEN, VIS);
      scene.add(beam.mesh);
      broken = false;
      update();
    }

    stage.addHandle(hit, {
      axis: new THREE.Vector3(1, 0, 0),
      onStart: () => (hintOn = false),
      onDrag: (p) => {
        pos = clamp(p.x, -SPAN / 2 + 0.1, SPAN / 2 - 0.1);
        update();
      },
    });

    const fSlider = slider({
      label: l('Load', 'Carga'),
      min: 500,
      max: 10000,
      step: 250,
      value: force,
      fmt: (v) => `${num(v / 1000, 2)} kN`,
      onInput: (v) => {
        force = v;
        update();
      },
    });
    const shapeSeg = segmented({
      label: l('Shape (same amount of material)', 'Forma (misma cantidad de material)'),
      options: [
        { value: 'flat' as Shape, label: l('Flat plank', 'Tablón plano') },
        { value: 'edge' as Shape, label: l('On edge', 'De canto') },
        { value: 'ibeam' as Shape, label: l('I-beam', 'Viga I') },
      ],
      value: shape,
      onChange: (v) => {
        shape = v;
        rebuildBeam();
      },
    });
    const matSeg = segmented({
      label: l('Material', 'Material'),
      options: [
        { value: 'wood' as Mat, label: l('Wood', 'Madera') },
        { value: 'aluminium' as Mat, label: l('Aluminium', 'Aluminio') },
        { value: 'steel' as Mat, label: l('Steel', 'Acero') },
      ],
      value: mat,
      onChange: (v) => {
        mat = v;
        broken = false;
        update();
      },
    });
    const ex = toggle({
      label: l('Exaggerate the bending ×10', 'Exagerar la flexión ×10'),
      value: true,
      onChange: (v) => {
        exaggerate = v;
        update();
      },
    });
    const fresh = document.createElement('button');
    fresh.className = 'btn btn-small';
    fresh.type = 'button';
    fresh.textContent = tr(l('New beam', 'Viga nueva'));
    fresh.onclick = () => {
      broken = false;
      update();
    };
    const row = document.createElement('div');
    row.className = 'btn-row';
    row.append(fresh);
    controls.append(fSlider.el, shapeSeg.el, matSeg.el, ex.el, row);

    update();
    return () => beam.dispose();
  },
};

export default mod;
