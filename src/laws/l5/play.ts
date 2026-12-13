import * as THREE from 'three';
import { h } from '../../core/dom';
import { l, num, tr } from '../../core/i18n';
import { Arrow, COL, MAT, box, cyl, tag } from '../../three/kit';
import { button, segmented, slider, toggle } from '../../ui/widgets';
import { clamp } from '../common';
import type { PlayModule } from '../types';
import { PLATE, cyclesToCrack, ktSlit, ktWindow } from './fatigue';

const PW = 1.7; // plate width in world units (170 mm)
const PH = 1.0; // plate height (100 mm)
const MM = 1 / 100; // world units per mm
const Y0 = 0.82; // plate centre height
const SMAX = 400; // MPa at the top of the colour scale
const STOP_R = 5; // mm, stop-hole radius
const TIP_R = 1.5; // mm, crack tip radius
const SQ_R = 1; // mm, corner radius of the "square" window
const HALF_H_MM = PH / 2 / MM;

type Shape = 'round' | 'square' | 'rounded' | 'crack';

interface Layout {
  K: number;
  kind: number; // 0 circle, 1 rounded box, 2 slit
  A: number; // mm, half-size
  r: number; // mm, corner radius (box) or half-width (slit)
  stop: number; // mm, stop-hole radius
  halfH: number; // mm
  hot: number[][]; // [x, y, amp, radius] in mm
  start: [number, number]; // where a fatigue crack starts (mm, top side)
}

/** Relative stress (σ / σavg) at a point on the hole's edge, same formula as the shader. */
function edgeField(x: number, y: number, L: Layout, skip = -1): number {
  const sh = Math.max(0, 1 - (y * y) / (L.halfH * L.halfH));
  let s = 1 - 0.85 * sh;
  L.hot.forEach(([hx, hy, amp, rad], i) => {
    if (i === skip) return;
    const q = Math.hypot(x - hx, y - hy) / rad;
    s += amp / (1 + q * q);
  });
  return s;
}

function layout(shape: Shape, size: number, stop: boolean): Layout {
  const A = size / 2;
  const L: Layout = { K: 3, kind: 0, A, r: 0, stop: 0, halfH: A, hot: [], start: [0, A] };
  let peaks: number[] = []; // indices of hot spots calibrated to reach K
  if (shape === 'round') {
    L.hot.push([0, A, 2, 0.45 * A], [0, -A, 2, 0.45 * A]);
    peaks = [0, 1];
  } else if (shape === 'square' || shape === 'rounded') {
    L.kind = 1;
    L.r = shape === 'square' ? SQ_R : A / 3;
    L.K = ktWindow(A, L.r);
    const c = A - 0.293 * L.r;
    L.hot.push([0, A, 1.4, 0.45 * A], [0, -A, 1.4, 0.45 * A]);
    // drawn wider than the real hot spot so it reads on a phone
    const rad = Math.max(0.6 * L.r + 0.6, 0.35 * A);
    for (const sx of [1, -1]) for (const sy of [1, -1]) L.hot.push([sx * c, sy * c, 1, rad]);
    peaks = [2, 3, 4, 5];
    L.start = [c, c];
  } else {
    L.kind = 2;
    L.r = 0.6;
    const tipA = stop ? A + STOP_R : A;
    const tipR = stop ? STOP_R : TIP_R;
    L.K = ktSlit(tipA, tipR);
    L.stop = stop ? STOP_R : 0;
    L.hot.push([0, tipA, 1, 0.45 * A], [0, -tipA, 1, 0.45 * A]);
    const rad = Math.max(0.6 * tipR, 0.3 * A);
    L.hot.push([0, tipA, 1, rad], [0, -tipA, 1, rad]);
    peaks = [2, 3];
    L.start = [0, tipA];
  }
  // calibrate the peak amplitudes so the hottest point reads exactly K
  for (let it = 0; it < 4; it++) {
    for (const i of peaks) {
      const [x, y] = L.hot[i];
      L.hot[i][2] = Math.max(0.05, L.K - edgeField(x, y, L, i));
    }
  }
  return L;
}

const VERT = /* glsl */ `
varying vec2 vP;
void main() {
  vP = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

const FRAG = /* glsl */ `
varying vec2 vP;
uniform float uKind;
uniform float uA;
uniform float uR;
uniform float uStop;
uniform float uHalfH;
uniform vec4 uHot[8];
uniform float uS;
uniform float uMax;
uniform vec3 uCrack;
uniform vec2 uClip;
uniform vec2 uSize;

float sdBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
float holeSd(vec2 p) {
  float d;
  if (uKind < 0.5) d = length(p) - uA;
  else if (uKind < 1.5) d = sdBox(p, vec2(uA), uR);
  else {
    d = sdSeg(p, vec2(0.0, -uA), vec2(0.0, uA)) - uR;
    if (uStop > 0.0) d = min(d, min(length(p - vec2(0.0, uA)), length(p + vec2(0.0, uA))) - uStop);
  }
  if (uCrack.z > 0.0) {
    float c = min(sdSeg(p, vec2(uCrack.x, uCrack.y), vec2(uCrack.x, uCrack.y + uCrack.z)),
                  sdSeg(p, vec2(uCrack.x, -uCrack.y), vec2(uCrack.x, -uCrack.y - uCrack.z))) - 0.0035;
    d = min(d, c);
  }
  return d;
}
vec3 ramp(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c0 = vec3(0.12, 0.27, 0.77);
  vec3 c1 = vec3(0.12, 0.70, 0.84);
  vec3 c2 = vec3(0.27, 0.79, 0.36);
  vec3 c3 = vec3(1.0, 0.84, 0.17);
  vec3 c4 = vec3(0.95, 0.25, 0.18);
  if (t < 0.25) return mix(c0, c1, t / 0.25);
  if (t < 0.5) return mix(c1, c2, (t - 0.25) / 0.25);
  if (t < 0.75) return mix(c2, c3, (t - 0.5) / 0.25);
  return mix(c3, c4, (t - 0.75) / 0.25);
}
void main() {
  if (vP.x < uClip.x || vP.x > uClip.y) discard;
  float d = holeSd(vP);
  if (d < 0.0) discard;
  float sh = exp(-d / (0.9 * uHalfH)) * clamp(1.0 - (vP.y * vP.y) / (uHalfH * uHalfH), 0.0, 1.0);
  float s = 1.0 - 0.85 * sh;
  for (int i = 0; i < 8; i++) {
    vec4 hs = uHot[i];
    float q = length(vP - hs.xy) / max(hs.w, 1e-5);
    s += hs.z / (1.0 + q * q);
  }
  vec3 col = ramp(s * uS / uMax);
  float e = min(uSize.x * 0.5 - abs(vP.x), uSize.y * 0.5 - abs(vP.y));
  col *= mix(0.55, 1.0, smoothstep(0.0, 0.008, e));
  col *= mix(0.25, 1.0, smoothstep(0.0, 0.006, d));
  gl_FragColor = vec4(col, 1.0);
}`;

const fmtCycles = (n: number): string =>
  n >= 1e6 ? `${num(n / 1e6, n >= 1e7 ? 0 : 1)} ${tr(l('million', 'millones'))}` : num(Math.round(n));

const mod: PlayModule = {
  hint: null,
  intro: l(
    '<b>Pull on a metal plate with a window cut in it.</b> Colours show the stress: <span style="color:#4fa3ff">blue</span> is easy, <span style="color:#ff6a5f">red</span> is working hard. Pick a window shape, then press Fly to repeat the load flight after flight.',
    '<b>Tira de una placa de metal con una ventana recortada.</b> Los colores muestran el esfuerzo: <span style="color:#4fa3ff">azul</span> es tranquilo, <span style="color:#ff6a5f">rojo</span> es trabajar duro. Elige la forma de la ventana y pulsa Volar para repetir la carga vuelo tras vuelo.',
  ),
  challenges: [
    {
      id: 'corner',
      text: l('Fly a square window until it cracks. Where does the crack start?', 'Vuela una ventana cuadrada hasta que se agriete. ¿Dónde empieza la grieta?'),
      win: l('Right at a corner, the hottest spot. The rest of the plate was fine: only the weakest point matters.', 'Justo en una esquina, el punto más caliente. El resto de la placa estaba bien: solo importa el punto más débil.'),
    },
    {
      id: 'round',
      text: l('Keep a window of 50 mm or more and the load at 45 MPa or more, and make it last a million flights.', 'Con una ventana de 50 mm o más y la carga en 45 MPa o más, haz que dure un millón de vuelos.'),
      win: l('Same window, same load, round corners: the peak dropped toward the fatigue limit. That’s why airliner windows are rounded.', 'La misma ventana, la misma carga, esquinas redondas: el pico bajó hacia el límite de fatiga. Por eso las ventanas de avión son redondeadas.'),
    },
    {
      id: 'stop',
      text: l('Choose the crack, then make it last at least 10× longer without touching the load.', 'Elige la grieta y haz que dure al menos 10 veces más sin tocar la carga.'),
      win: l('A round hole at each tip blunts the sharpest corner there is. Mechanics really do this, to buy time until a proper repair.', 'Un agujero redondo en cada punta suaviza la esquina más viva que existe. Los mecánicos lo hacen de verdad, para ganar tiempo hasta una reparación en serio.'),
    },
  ],
  stageOpts: {
    camPos: [0, 0.98, 3.0],
    target: [0, 0.8, 0],
    fov: 38,
    fit: [2.75, 1.35],
    orbit: { minPolar: 1.0, maxPolar: 1.75, minAzimuth: -0.75, maxAzimuth: 0.75, minDist: 1.2, maxDist: 5 },
  },

  mount(ctx) {
    const { stage, hud, controls, challenges } = ctx;
    const scene = stage.scene;
    let shape: Shape = 'square';
    let size = 50; // mm
    let load = 45; // MPa
    let stop = false;
    let L = layout(shape, size, stop);
    let broken = false;

    hud
      .add('k', l('Shape factor K', 'Factor de forma K'), { color: 'var(--green)' })
      .add('peak', l('Peak stress', 'Esfuerzo pico'), { color: 'var(--red)' })
      .add('life', l('Flights', 'Vuelos'), { color: 'var(--accent)' });

    // ---- plate: one quad, everything else in the shader ----
    const hot = Array.from({ length: 8 }, () => new THREE.Vector4());
    const common = {
      uKind: { value: 0 },
      uA: { value: 0 },
      uR: { value: 0 },
      uStop: { value: 0 },
      uHalfH: { value: 0.1 },
      uHot: { value: hot },
      uS: { value: load },
      uMax: { value: SMAX },
      uCrack: { value: new THREE.Vector3() },
      uSize: { value: new THREE.Vector2(PW, PH) },
    };
    const makeMat = (clip: [number, number]) =>
      new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, uniforms: { ...common, uClip: { value: new THREE.Vector2(...clip) } } });
    const geo = new THREE.PlaneGeometry(PW, PH);
    const matA = makeMat([-9, 9]);
    const matB = makeMat([0, 9]);
    const left = new THREE.Group();
    const right = new THREE.Group();
    left.position.y = right.position.y = Y0;
    scene.add(left, right);
    const plateA = new THREE.Mesh(geo, matA);
    const plateB = new THREE.Mesh(geo, matB);
    plateB.visible = false;
    left.add(plateA);
    right.add(plateB);

    // grips, posts and pull arrows move with their half
    const gripMat = MAT.steelDark();
    const arrows: Arrow[] = [];
    for (const [g, sx] of [
      [left, -1],
      [right, 1],
    ] as const) {
      const grip = box(0.17, PH + 0.18, 0.12, gripMat, 0.015);
      grip.position.set(sx * (PW / 2 + 0.035), 0, 0);
      g.add(grip);
      for (const y of [-0.3, 0, 0.3]) {
        const bolt = cyl(0.022, 0.022, 0.02, MAT.steel(), 12);
        bolt.rotation.x = Math.PI / 2;
        bolt.position.set(sx * (PW / 2 + 0.035), y, 0.065);
        g.add(bolt);
      }
      const post = box(0.09, Y0 - PH / 2 - 0.09, 0.09, MAT.iron());
      // from the floor up to the bottom of the grip (group origin is the plate centre)
      post.position.set(sx * (PW / 2 + 0.035), -PH / 2 - 0.09 - (Y0 - PH / 2 - 0.09) / 2, 0);
      g.add(post);
      const a = new Arrow(COL.blue, 0.022, 0.1, 0.055);
      g.add(a);
      arrows.push(a);
    }
    const setArrows = () => {
      const len = 0.12 + (load / 100) * 0.36;
      arrows[0].fromTo(new THREE.Vector3(-PW / 2 - 0.14, 0, 0), new THREE.Vector3(-PW / 2 - 0.14 - len, 0, 0));
      arrows[1].fromTo(new THREE.Vector3(PW / 2 + 0.14, 0, 0), new THREE.Vector3(PW / 2 + 0.14 + len, 0, 0));
    };

    // ---- labels ----
    const peakTag = tag('', 'red');
    const avgTag = tag('', 'cyan');
    const resTag = tag('', '');
    let resOn = false;
    // up and to the right of the hot spot, so it doesn't cover it
    stage.addLabel(peakTag, () => new THREE.Vector3(L.start[0] * MM + 0.2, Y0 + L.start[1] * MM + 0.13, 0.01), { visible: () => !broken });
    stage.addLabel(avgTag, () => new THREE.Vector3(-PW / 2 + 0.26, Y0 - PH / 2 + 0.08, 0.01));
    stage.addLabel(resTag, () => new THREE.Vector3(0, Y0 + PH / 2 + 0.1, 0), { visible: () => resOn });

    // colour legend
    const mark = h('span', { class: 'sbar-mark', style: { left: `${(PLATE.SE / SMAX) * 100}%` } });
    const legend = h(
      'div',
      { class: 'sbar' },
      h('div', { class: 'sbar-track' }, mark),
      h(
        'div',
        { class: 'sbar-keys' },
        h('span', { style: { left: '0' } }, '0'),
        h('span', { style: { left: `${(PLATE.SE / SMAX) * 100}%`, transform: 'translateX(-50%)' } }, tr(l(`fatigue limit ${PLATE.SE}`, `límite de fatiga ${PLATE.SE}`))),
        h('span', { style: { right: '0' } }, `${SMAX} MPa`),
      ),
    );
    hud.el.parentElement?.appendChild(legend);

    // ---- apply layout to the shader ----
    function setCrack(g: number) {
      const c = common.uCrack.value;
      const len = Math.max(0, HALF_H_MM - L.start[1]) * g;
      c.set(L.start[0] * MM, L.start[1] * MM, len * MM);
      const tipAmp = g > 0 ? 3 + 5 * g : 0;
      hot[6].set(L.start[0] * MM, (L.start[1] + len) * MM, tipAmp, 4 * MM);
      hot[7].set(L.start[0] * MM, -(L.start[1] + len) * MM, tipAmp, 4 * MM);
    }
    function applyLayout() {
      L = layout(shape, size, stop);
      common.uKind.value = L.kind;
      common.uA.value = L.A * MM;
      common.uR.value = L.r * MM;
      common.uStop.value = L.stop * MM;
      common.uHalfH.value = L.halfH * MM;
      for (let i = 0; i < 6; i++) {
        const v = L.hot[i];
        if (v) hot[i].set(v[0] * MM, v[1] * MM, v[2], v[3] * MM);
        else hot[i].set(0, 0, 0, 0);
      }
      setCrack(0);
      common.uS.value = load;
      setArrows();
      const peak = L.K * load;
      hud.set('k', `×${num(L.K, 1)}`, shape === 'round' ? tr(l('round hole: always 3', 'agujero redondo: siempre 3')) : '');
      hud.set('peak', `${num(peak)} MPa`, `${tr(l('limit', 'límite'))} ${PLATE.SE}`, peak > PLATE.SE ? 'bad' : 'ok');
      hud.set('life', '—', tr(l('press Fly', 'pulsa Volar')));
      peakTag.textContent = `${num(peak)} MPa`;
      peakTag.className = `tag label3d ${peak > PLATE.SE ? 'red' : 'green'}`;
      avgTag.textContent = `${tr(l('avg', 'prom.'))} ${num(load)} MPa`;
      stage.invalidate(60);
    }

    function newPlate() {
      broken = false;
      resOn = false;
      left.position.x = 0;
      right.position.x = 0;
      plateB.visible = false;
      matA.uniforms.uClip.value.set(-9, 9);
      setCrack(0);
    }

    // ---- fly: repeat the load until a crack (or 10 million flights) ----
    let runOff: (() => void) | null = null;
    function stopRun() {
      runOff?.();
      runOff = null;
      stage.setContinuous('fly', false);
      if (!broken) common.uS.value = load;
    }
    function fly() {
      stopRun();
      if (broken) newPlate();
      resOn = false;
      const peak = L.K * load;
      const nCrack = cyclesToCrack(peak);
      const fails = nCrack < 1e7;
      const end = fails ? nCrack : 1e7;
      const T = nCrack <= 1 ? 0.7 : 1.4 + 0.32 * Math.log10(end);
      const grow = fails ? Math.min(1.1, T * 0.35) : 0;
      const sym = { shape, size, stop, load };
      let t = 0;
      let split = 0;
      stage.setContinuous('fly', true);
      runOff = stage.frame((dt) => {
        t += dt;
        const k = Math.min(1, t / T);
        if (k < 1) {
          const n = Math.max(1, Math.pow(end, k));
          hud.set('life', fmtCycles(n), tr(l('flights', 'vuelos')));
          common.uS.value = load * (0.55 + 0.45 * Math.abs(Math.sin(t * 9)));
          if (fails) setCrack(clamp((t - (T - grow)) / grow, 0, 1));
          return;
        }
        if (!fails) {
          common.uS.value = load;
          hud.set('life', fmtCycles(1e7), tr(l('no crack', 'sin grieta')), 'ok');
          resTag.textContent = tr(l('10 million flights: no crack', '10 millones de vuelos: sin grieta'));
          resTag.className = 'tag label3d green';
          resOn = true;
          if (sym.size >= 50 && sym.load >= 45) challenges.complete('round');
          stopRun();
          return;
        }
        // crack reached the edge: the plate splits in two
        if (!broken) {
          broken = true;
          setCrack(1);
          common.uS.value = load * 0.3;
          const cx = L.start[0] * MM;
          matA.uniforms.uClip.value.set(-9, cx);
          matB.uniforms.uClip.value.set(cx, 9);
          plateB.visible = true;
          hud.set('life', fmtCycles(end), tr(l('then it cracked', 'y se agrietó')), 'bad');
          resTag.textContent =
            end <= 1
              ? tr(l('Snapped on the first flight', 'Se partió en el primer vuelo'))
              : tr(l(`Cracked after ${fmtCycles(end)} flights`, `Se agrietó tras ${fmtCycles(end)} vuelos`));
          resTag.className = 'tag label3d red';
          resOn = true;
          if (sym.shape === 'square') challenges.complete('corner');
          if (sym.shape === 'round' || sym.shape === 'rounded') {
            if (end >= 1e6 && sym.size >= 50 && sym.load >= 45) challenges.complete('round');
          }
          if (sym.shape === 'crack' && sym.stop) {
            const without = cyclesToCrack(ktSlit(sym.size / 2, TIP_R) * sym.load);
            if (end >= 10 * without) challenges.complete('stop');
          }
        }
        split = Math.min(1, split + dt / 0.35);
        left.position.x = -0.07 * split;
        right.position.x = 0.07 * split;
        if (split >= 1) stopRun();
      });
    }

    // ---- controls ----
    const changed = () => {
      stopRun();
      if (broken || resOn) newPlate();
      applyLayout();
    };
    const shapeSeg = segmented<Shape>({
      label: l('Window shape', 'Forma de la ventana'),
      options: [
        { value: 'round', label: l('Round', 'Redonda') },
        { value: 'square', label: l('Square', 'Cuadrada') },
        { value: 'rounded', label: l('Rounded', 'Redondeada') },
        { value: 'crack', label: l('Crack', 'Grieta') },
      ],
      value: shape,
      onChange: (v) => {
        shape = v;
        changed();
      },
    });
    const sizeSl = slider({
      label: l('Window size', 'Tamaño de la ventana'),
      min: 20,
      max: 60,
      step: 5,
      value: size,
      fmt: (v) => `${num(v)} mm`,
      onInput: (v) => {
        size = v;
        changed();
      },
    });
    const loadSl = slider({
      label: l('Average stress (the load)', 'Esfuerzo promedio (la carga)'),
      min: 20,
      max: 100,
      step: 5,
      value: load,
      fmt: (v) => `${num(v)} MPa`,
      onInput: (v) => {
        load = v;
        changed();
      },
    });
    const stopTg = toggle({
      label: l('Drill stop holes at the crack tips', 'Taladrar agujeros en las puntas de la grieta'),
      value: stop,
      onChange: (v) => {
        stop = v;
        if (v && shape !== 'crack') {
          shape = 'crack';
          shapeSeg.set('crack');
        }
        changed();
      },
    });
    const flyBtn = button(l('✈ Fly', '✈ Volar'), fly, 'btn btn-primary');
    const newBtn = button(l('New plate', 'Placa nueva'), () => {
      stopRun();
      newPlate();
      applyLayout();
    });
    const row = h('div', { class: 'row', style: { display: 'flex', gap: '10px' } }, flyBtn, newBtn);
    flyBtn.style.flex = '1';
    controls.append(row, shapeSeg.el, sizeSl.el, loadSl.el, stopTg.el);

    applyLayout();

    return () => {
      stopRun();
      legend.remove();
      geo.dispose();
      matA.dispose();
      matB.dispose();
    };
  },
};

export default mod;
