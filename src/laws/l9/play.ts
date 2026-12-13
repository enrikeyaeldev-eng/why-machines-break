import * as THREE from 'three';
import { h } from '../../core/dom';
import { l, num, tr } from '../../core/i18n';
import { COL, MAT, blobShadow, box, own, std, tag } from '../../three/kit';
import { segmented, slider, toggle } from '../../ui/widgets';
import { isEn } from '../common';
import type { PlayModule } from '../types';
import { STROKES, buildEngine, cycle } from './engine';

const ALPHA = 0.000012; // steel, per °C
const L_REAL = 30; // m of rail
const T_LAID = 15; // °C when the rail was laid
const SCALE = 20; // gap and growth drawn 20× bigger
const LV = 2.0; // drawn length of the rail (m)
const Z0 = -1.05; // anchored end of the rail
const GAUGE = 0.25; // half the distance between the two rails
const NSEG = 40;
const SLAM = 30; // mm: wider than this and the wheels slam into the gap

const growMm = (T: number) => ALPHA * L_REAL * (T - T_LAID) * 1000;

const STROKE_TIP: [string, string][] = [
  ['the piston goes down and sucks in air and fuel', 'el pistón baja y aspira aire y combustible'],
  ['both valves shut, the piston squashes the mix', 'válvulas cerradas, el pistón aprieta la mezcla'],
  ['the spark lights it and the hot gas shoves the piston down', 'la chispa la enciende y el gas caliente empuja el pistón'],
  ['the exhaust valve opens and the piston pushes the gas out', 'se abre la válvula de escape y el pistón expulsa el gas'],
];

const mod: PlayModule = {
  intro: l(
    'Two heat experiments. Rail: a 30 m steel rail was laid at 15 °C with a gap at its end. Change the weather and the gap, and watch the rail grow and shrink (the gap and the growth are drawn 20× bigger). Engine: turn the crank by its handle, or run it slowly, and follow one charge of fuel through the four strokes.',
    'Dos experimentos con calor. Riel: un riel de acero de 30 m se colocó a 15 °C con un hueco en el extremo. Cambia el clima y el hueco, y mira cómo el riel crece y encoge (el hueco y el crecimiento se dibujan 20 veces más grandes). Motor: gira el cigüeñal con la manivela, o ponlo en marcha lenta, y sigue una carga de combustible por los cuatro tiempos.',
  ),
  hint: l('Drag the glowing handle · drag the background to look around', 'Arrastra la manivela brillante · arrastra el fondo para mirar alrededor'),
  challenges: [
    {
      id: 'buckle',
      text: l('Make the rail buckle on a hot day.', 'Haz que el riel se pandee en un día de calor.'),
      win: l(
        'With no gap left, the growing rail has nowhere to go but sideways. Real track bends like this in heatwaves: railway workers call it a sun kink.',
        'Sin hueco, el riel que crece no tiene adónde ir más que de costado. Las vías reales se doblan así en olas de calor: los ferroviarios lo llaman “pandeo térmico”.',
      ),
    },
    {
      id: 'gap',
      text: l('Pick a gap that survives both a 50 °C summer afternoon and a −20 °C winter night.', 'Elige un hueco que aguante tanto una tarde de verano a 50 °C como una noche de invierno a −20 °C.'),
      win: l(
        'From 15 °C up to 50 °C the 30 m rail grows about 12.6 mm, and on a −20 °C night it shrinks by as much. So the gap needs at least 13 mm, and no more than about 17 mm or the wheels slam into it in winter. Modern welded track has no gaps at all: the rails are stretched as they are laid and clamped down hard.',
        'De 15 °C a 50 °C el riel de 30 m crece unos 12,6 mm, y en una noche de −20 °C encoge lo mismo. Así que el hueco necesita al menos 13 mm, y no más de unos 17 mm o las ruedas golpean en invierno. La vía soldada moderna no tiene huecos: los rieles se estiran al colocarlos y se sujetan con fuerza.',
      ),
    },
    {
      id: 'cycle',
      text: l('Take the engine through one whole cycle: intake, squeeze, bang, blow. How many turns of the crank is that?', 'Lleva el motor por un ciclo completo: admisión, compresión, explosión, escape. ¿Cuántas vueltas del cigüeñal son?'),
      win: l(
        'Two full turns for one bang. The camshafts turn at half the crank’s speed, so each valve opens once per cycle. Only one stroke in four pushes; the flywheel carries the engine through the other three.',
        'Dos vueltas completas por cada explosión. Los árboles de levas giran a la mitad de velocidad que el cigüeñal, así que cada válvula se abre una vez por ciclo. Solo uno de cada cuatro tiempos empuja; el volante lleva al motor durante los otros tres.',
      ),
    },
  ],
  stageOpts: {
    camPos: [1.25, 1.35, 2.25],
    target: [0, 0.02, 0.25],
    fov: 38,
    fit: [1.2, 2.2],
    orbit: { minPolar: 0.35, maxPolar: 1.45, minDist: 0.6, maxDist: 6 },
  },

  mount(ctx) {
    const { stage, hud, controls, challenges } = ctx;
    const scene = stage.scene;
    let mode: 'rail' | 'engine' = 'rail';
    let T = T_LAID;
    let gapMm = 6;
    let hotOK = false;
    let coldOK = false;
    let bow = 0; // drawn amplitude of the buckle (m), eased
    let bowTarget = 0;

    // =====================================================================
    // RAIL
    // =====================================================================
    const railG = new THREE.Group();
    scene.add(railG);
    const ballast = box(1.3, 0.08, 3.4, std(0x6f6a63, { rough: 0.95 }), 0.02);
    ballast.position.set(0, -0.04, 0.15);
    railG.add(ballast);
    const sleeperMat = std(0x5a4636, { rough: 0.9 });
    const sleepers: THREE.Mesh[] = [];
    for (let i = 0; i < 13; i++) {
      const s = box(0.9, 0.05, 0.12, sleeperMat, 0.01);
      s.position.set(0, 0.025, -1.0 + i * 0.25);
      railG.add(s);
      sleepers.push(s);
    }
    const railMat = own(std(0x9aa3ad, { metal: 0.85, rough: 0.35, emissive: 0xff5a1a, emissiveI: 0 }));
    const segLen = LV / NSEG;
    const segGeo = new THREE.BoxGeometry(0.045, 0.07, 1);
    const rails = new THREE.InstancedMesh(segGeo, railMat, NSEG * 2);
    rails.frustumCulled = false;
    railG.add(rails);
    const railB = [-1, 1].map((sx) => {
      const b = box(0.045, 0.07, 0.6, railMat);
      b.position.set(sx * GAUGE, 0.085, 0);
      railG.add(b);
      return b;
    });
    const anchor = box(0.95, 0.1, 0.14, MAT.iron(), 0.01);
    anchor.position.set(0, 0.07, Z0 - 0.07);
    railG.add(anchor);
    const gapTag = tag('', 'yellow');
    const tempTag = tag('', '');
    stage.addLabel(gapTag, () => new THREE.Vector3(GAUGE + 0.12, 0.16, Z0 + LV + (gapMm * SCALE) / 2000), { visible: () => mode === 'rail' });
    stage.addLabel(tempTag, () => new THREE.Vector3(0, 0.3, Z0 + 0.2), { visible: () => mode === 'rail' });

    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const v = new THREE.Vector3();
    const sc = new THREE.Vector3(1, 1, 1);
    const yAxis = new THREE.Vector3(0, 1, 0);
    function layoutRail() {
      const grow = growMm(T);
      const gapNow = gapMm - grow;
      const buckled = gapNow < 0;
      const end = buckled ? Z0 + LV + (gapMm * SCALE) / 1000 : Z0 + LV + (grow * SCALE) / 1000;
      const c = end - Z0;
      const len = LV + (grow * SCALE) / 1000;
      bowTarget = buckled ? (2 / Math.PI) * Math.sqrt(Math.max(0, c * (len - c))) : 0;
      const lateral = (z: number) => bow * Math.sin((Math.PI * (z - Z0)) / c) ** 2 * 1.0;
      // two rails made of short pieces that follow the bow
      for (let r = 0; r < 2; r++) {
        const sx = r ? 1 : -1;
        for (let i = 0; i < NSEG; i++) {
          const za = Z0 + (c * i) / NSEG;
          const zb = Z0 + (c * (i + 1)) / NSEG;
          const xa = sx * GAUGE + lateral(za);
          const xb = sx * GAUGE + lateral(zb);
          const dx = xb - xa;
          const dz = zb - za;
          const ln = Math.hypot(dx, dz);
          q.setFromAxisAngle(yAxis, Math.atan2(dx, dz));
          v.set((xa + xb) / 2, 0.085, (za + zb) / 2);
          sc.set(1, 1, ln + 0.002);
          m4.compose(v, q, sc);
          rails.setMatrixAt(r * NSEG + i, m4);
        }
      }
      rails.instanceMatrix.needsUpdate = true;
      railB.forEach((b) => (b.position.z = Z0 + LV + (gapMm * SCALE) / 1000 + 0.3));
      sleepers.forEach((s) => (s.position.x = lateral(Math.min(end, Math.max(Z0, s.position.z))) * 0.85));
      // colour: blue-grey in the cold, a hot tint on a summer afternoon
      const hot = Math.max(0, (T - 25) / 25);
      const cold = Math.max(0, (T_LAID - T) / 35);
      railMat.color.setRGB(0.6 - 0.1 * cold + 0.15 * hot, 0.64 - 0.04 * cold - 0.05 * hot, 0.68 + 0.12 * cold - 0.2 * hot);
      railMat.emissiveIntensity = 0.12 * hot;
      // readouts
      const tooWide = gapNow > SLAM;
      gapTag.textContent = buckled
        ? tr(l('no gap: buckled!', 'sin hueco: ¡pandeado!'))
        : `${tr(l('gap', 'hueco'))} ${num(gapNow, 1)} mm${tooWide ? ` · ${tr(l('wheels slam', 'las ruedas golpean'))}` : ''}`;
      gapTag.className = `tag label3d ${buckled || tooWide ? 'red' : 'yellow'}`;
      tempTag.textContent = `${num(T)} °C`;
      tempTag.className = `tag label3d ${T >= 35 ? 'red' : T <= 0 ? 'blue' : ''}`;
      hud.set('T', `${num(T)} °C`, tr(l(`rail laid at ${T_LAID} °C`, `riel colocado a ${T_LAID} °C`)), T >= 45 ? 'warn' : '');
      hud.set('grow', `${grow >= 0 ? '+' : ''}${num(grow, 1)} mm`, tr(l('ΔL = α × 30 m × ΔT', 'ΔL = α × 30 m × ΔT')));
      hud.set('gap', buckled ? tr(l('closed', 'cerrado')) : `${num(gapNow, 1)} mm`, buckled ? tr(l('buckled!', '¡pandeado!')) : tooWide ? tr(l('too wide', 'demasiado ancho')) : tr(l('drawn 20× bigger', 'dibujado 20× más grande')), buckled || tooWide ? 'bad' : 'ok');
      if (buckled) challenges.complete('buckle');
      if (T >= 50 && !buckled) hotOK = true;
      if (T <= -20 && !tooWide) coldOK = true;
      if (hotOK && coldOK) challenges.complete('gap');
      if (Math.abs(bow - bowTarget) > 0.001) stage.setContinuous('bow', true);
      stage.invalidate(40);
    }
    const offBow = stage.frame((dt) => {
      if (mode !== 'rail') return;
      const d = bowTarget - bow;
      if (Math.abs(d) < 0.001) {
        if (bow !== bowTarget) {
          bow = bowTarget;
          layoutRail();
        }
        stage.setContinuous('bow', false);
        return;
      }
      bow += d * Math.min(1, dt * 6);
      layoutRail();
    });

    // =====================================================================
    // ENGINE
    // =====================================================================
    const engG = new THREE.Group();
    engG.visible = false;
    scene.add(engG);
    const eng = buildEngine({ handle: true });
    const ROOT_Y = 0.19;
    eng.root.position.y = ROOT_Y;
    engG.add(eng.root);
    const shadow = blobShadow(0.6, 0.45, 0.5);
    shadow.position.y = 0.003;
    engG.add(shadow);
    let th = 0;
    let travelled = 0; // forward crank rotation since the challenge started
    let running = false;
    const strokeTag = tag('', 'yellow');
    const crankTag = tag(tr(l('turn me', 'gírame')), 'hint');
    const inTag = tag(tr(l('intake', 'admisión')), 'blue');
    const exTag = tag(tr(l('exhaust', 'escape')), 'orange');
    stage.addLabel(strokeTag, () => new THREE.Vector3(0, ROOT_Y + 0.72, 0), { visible: () => mode === 'engine' });
    stage.addLabel(crankTag, () => eng.knob!.getWorldPosition(new THREE.Vector3()), { dy: 26, visible: () => mode === 'engine' && !running && travelled < 0.5 });
    stage.addLabel(inTag, () => new THREE.Vector3(-0.2, ROOT_Y + 0.52, 0), { visible: () => mode === 'engine' });
    stage.addLabel(exTag, () => new THREE.Vector3(0.2, ROOT_Y + 0.52, 0), { visible: () => mode === 'engine' });

    // pressure over one cycle, drawn once; a marker follows the crank
    const W = 300;
    const H = 92;
    const PMAX = 60;
    const px = (a: number) => (a / (4 * Math.PI)) * W;
    const py = (p: number) => H - 6 - (Math.min(PMAX, p) / PMAX) * (H - 16);
    const pts: string[] = [];
    for (let i = 0; i <= 240; i++) {
      const a = (i / 240) * 4 * Math.PI;
      pts.push(`${px(a).toFixed(1)},${py(cycle(a).p).toFixed(1)}`);
    }
    const bandCol = ['#3fa7ff', '#a98bff', '#ff7a1a', '#8a8f96'];
    const chartSvg = (en: boolean) => `<svg viewBox="0 0 ${W} ${H + 16}" width="100%" role="img" aria-label="${en ? 'Pressure in the cylinder over one cycle' : 'Presión en el cilindro durante un ciclo'}">
      ${[0, 1, 2, 3].map((k) => `<rect x="${px(k * Math.PI)}" y="0" width="${px(Math.PI)}" height="${H}" fill="${bandCol[k]}" opacity=".08"/><text x="${px(k * Math.PI + Math.PI / 2)}" y="${H + 12}" text-anchor="middle" font-size="10" fill="${bandCol[k]}">${en ? STROKES[k][0] : STROKES[k][1]}</text>`).join('')}
      <polyline points="${pts.join(' ')}" fill="none" stroke="#ff4d4d" stroke-width="2"/>
      <line id="pm" x1="0" y1="2" x2="0" y2="${H}" stroke="#edf1f6" stroke-width="1.5"/>
      <circle id="pd" cx="0" cy="${py(0.9)}" r="4" fill="#edf1f6"/>
    </svg>`;
    const chartVal = h('span', { class: 'sl-val' }, '');
    const chartBox = h('div', { class: 'res-chart' });
    const chart = h('div', { class: 'res-chart' }, h('div', { class: 'sl-top' }, h('span', { class: 'sl-label' }, tr(l('Pressure in the cylinder', 'Presión en el cilindro'))), chartVal), chartBox);
    chartBox.innerHTML = chartSvg(isEn());
    const marker = chartBox.querySelector('#pm') as SVGLineElement;
    const dot = chartBox.querySelector('#pd') as SVGCircleElement;

    function poseEngine() {
      const st = eng.setAngle(th);
      const ph = ((th % (4 * Math.PI)) + 4 * Math.PI) % (4 * Math.PI);
      const k = st.stroke;
      strokeTag.textContent = `${k + 1} · ${tr(l(STROKES[k][0], STROKES[k][1]))}: ${tr(l(STROKE_TIP[k][0], STROKE_TIP[k][1]))}`;
      strokeTag.className = `tag label3d ${['blue', 'violet', 'orange', ''][k]}`;
      inTag.style.opacity = st.inLift > 0.05 ? '1' : '0.45';
      exTag.style.opacity = st.exLift > 0.05 ? '1' : '0.45';
      hud.set('stroke', tr(l(STROKES[k][0], STROKES[k][1])), `${num((ph * 180) / Math.PI)}° ${tr(l('of 720°', 'de 720°'))}`);
      hud.set('p', `${num(st.p, st.p < 10 ? 1 : 0)} bar`, st.p > 30 ? tr(l('the bang!', '¡la explosión!')) : '', st.p > 30 ? 'warn' : '');
      hud.set('Tg', `${num(Math.round(st.T / 10) * 10)} °C`, '', st.T > 1000 ? 'bad' : st.T > 300 ? 'warn' : '');
      marker.setAttribute('x1', px(ph).toFixed(1));
      marker.setAttribute('x2', px(ph).toFixed(1));
      dot.setAttribute('cx', px(ph).toFixed(1));
      dot.setAttribute('cy', py(st.p).toFixed(1));
      chartVal.textContent = `${num(st.p, st.p < 10 ? 1 : 0)} bar`;
      if (travelled >= 4 * Math.PI) challenges.complete('cycle');
      stage.invalidate(40);
    }
    const turn = (d: number) => {
      th += d;
      if (d > 0) travelled += d;
      poseEngine();
    };

    // drag the starting handle round
    const knobPlane = () => new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.16);
    stage.addHandle(eng.knob!, {
      plane: knobPlane,
      enabled: () => mode === 'engine' && !running,
      onDrag: (p) => {
        const a = Math.atan2(p.x, p.y - ROOT_Y);
        let d = a - (((th % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI));
        d = Math.atan2(Math.sin(d), Math.cos(d));
        turn(d);
      },
    });
    const offRun = stage.frame((dt) => {
      if (mode !== 'engine' || !running) return;
      turn(Math.min(dt, 0.05) * 2 * Math.PI * 0.3);
    });

    // =====================================================================
    // controls and modes
    // =====================================================================
    const tSl = slider({
      label: l('Temperature of the rail', 'Temperatura del riel'),
      min: -20,
      max: 50,
      step: 1,
      value: T,
      fmt: (x) => `${num(x)} °C`,
      onInput: (x) => {
        T = x;
        layoutRail();
      },
    });
    const gSl = slider({
      label: l('Gap left when laid at 15 °C', 'Hueco dejado al colocarlo a 15 °C'),
      min: 0,
      max: 30,
      step: 1,
      value: gapMm,
      fmt: (x) => `${num(x)} mm`,
      onInput: (x) => {
        gapMm = x;
        hotOK = false;
        coldOK = false;
        layoutRail();
      },
    });
    const runTg = toggle({
      label: l('Run it slowly', 'Ponlo en marcha lenta'),
      value: false,
      onChange: (on) => {
        running = on;
        stage.setContinuous('engine', on);
      },
    });
    const railCtl = h('div', { class: 'ctl-group' }, tSl.el, gSl.el);
    const engCtl = h('div', { class: 'ctl-group' }, chart, runTg.el);
    engCtl.style.display = 'none';

    function setMode(m: 'rail' | 'engine') {
      mode = m;
      railG.visible = m === 'rail';
      engG.visible = m === 'engine';
      railCtl.style.display = m === 'rail' ? '' : 'none';
      engCtl.style.display = m === 'engine' ? '' : 'none';
      hud.clear();
      if (m === 'rail') {
        running = false;
        runTg.set(false);
        stage.setContinuous('engine', false);
        hud
          .add('T', l('Temperature', 'Temperatura'), { color: 'var(--red)' })
          .add('grow', l('Rail growth', 'Crecimiento'), { color: 'var(--accent2)' })
          .add('gap', l('Gap now', 'Hueco ahora'), { color: 'var(--blue)' });
        stage.setHome(new THREE.Vector3(1.25, 1.35, 2.25), new THREE.Vector3(0, 0.02, 0.25), true, [1.2, 2.2]);
        layoutRail();
      } else {
        hud
          .add('stroke', l('Stroke', 'Tiempo'), { color: 'var(--accent2)' })
          .add('p', l('Pressure', 'Presión'), { color: 'var(--red)' })
          .add('Tg', l('Gas temperature', 'Temp. del gas'), { color: 'var(--violet)' });
        stage.setHome(new THREE.Vector3(0.62, 0.78, 1.32), new THREE.Vector3(0, ROOT_Y + 0.3, 0), true, [0.6, 0.98]);
        poseEngine();
      }
    }
    const modeSeg = segmented({
      options: [
        { value: 'rail', label: l('Rail', 'Riel') },
        { value: 'engine', label: l('Engine', 'Motor') },
      ],
      value: mode,
      onChange: (x) => setMode(x as 'rail' | 'engine'),
    });
    controls.append(modeSeg.el, railCtl, engCtl);
    setMode('rail');
    bow = bowTarget;
    layoutRail();

    return () => {
      offBow();
      offRun();
    };
  },
};

export default mod;
