import * as THREE from 'three';
import { l, num } from '../../core/i18n';
import { buildCar } from '../../three/car';
import { Arrow, COL, blobShadow, highlight, tag } from '../../three/kit';
import type { FixDef, FixState } from '../types';
import { buildJack, jackPhysics, Y_END, Y_START } from './jack';

const LOAD = 3900; // N on this corner (≈ 400 kg)
const MAX_HAND = 150; // N the driver can comfortably push

function physics(s: FixState) {
  return jackPhysics({ load: LOAD, pitchMm: Number(s.pitch), crankCm: Number(s.crank), greased: s.grease === 'greased' });
}

const def: FixDef = {
  title: l('The jack that won’t lift', 'El gato que no levanta'),
  machine: l('Scissor car jack', 'Gato de tijera'),
  who: l('Maria, flat tyre, roadside', 'María, rueda pinchada, en la carretera'),
  symptom: l('I can’t turn the jack handle at all. The car isn’t going up.', 'No puedo girar la manivela del gato. El auto no sube.'),
  lesson: l(
    'Before you blame a part, follow the force from your hand to the load: hand, crank, screw, arms, car. Every link trades force for distance, so the fault is in the link where the trade is too poor, which is not always the part that looks worst.',
    'Antes de culpar a una pieza, sigue la fuerza desde tu mano hasta la carga: mano, manivela, tornillo, brazos, auto. Cada eslabón cambia fuerza por distancia, así que la falla está en el eslabón donde el cambio es demasiado pobre, que no siempre es la pieza con peor aspecto.',
  ),
  system: l(
    'Turning the crank turns the screw. Each turn pulls the two side joints a few millimetres closer, which squeezes the scissor arms and pushes the top up. A healthy jack needs only a comfortable push on the knob (well under 150 N) and about 30 turns.',
    'Al girar la manivela gira el tornillo. Cada vuelta acerca unos milímetros las dos articulaciones laterales, lo que cierra la tijera y empuja la parte de arriba. Un gato sano solo necesita un empuje cómodo en la perilla (bastante menos de 150 N) y unas 30 vueltas.',
  ),
  parts: [
    {
      id: 'car',
      name: l('The car', 'El auto'),
      reading: () =>
        l(
          'About 400 kg rests on this corner (≈ 3,900 N). The jack is rated for 1,000 kg, so it isn’t overloaded.',
          'Unos 400 kg descansan sobre esta esquina (≈ 3900 N). El gato aguanta 1000 kg, así que no está sobrecargado.',
        ),
    },
    {
      id: 'arms',
      name: l('Scissor arms', 'Brazos de tijera'),
      reading: (s) =>
        s.arms === 'hd'
          ? l('New heavy-duty arms. Straight and strong.', 'Brazos reforzados nuevos. Rectos y fuertes.')
          : l(
              'Straight steel, no bends or cracks. Near the bottom they are almost flat, so the screw must pull about twice the car’s weight. That’s normal for every scissor jack.',
              'Acero recto, sin dobleces ni grietas. Abajo están casi planos, así que el tornillo debe tirar con unas dos veces el peso del auto. Es normal en todo gato de tijera.',
            ),
    },
    {
      id: 'screw',
      name: l('Screw thread', 'Rosca del tornillo'),
      reading: (s) =>
        l(
          `Pitch: ${s.pitch} mm per turn (${s.pitch === '3' ? 'standard' : s.pitch === '1.5' ? 'fine' : 'coarse'}). ${s.grease === 'greased' ? 'Freshly greased.' : 'Dry and a little rusty, but it turns by hand with no load.'}`,
          `Paso: ${s.pitch.replace('.', ',')} mm por vuelta (${s.pitch === '3' ? 'estándar' : s.pitch === '1.5' ? 'fino' : 'grueso'}). ${s.grease === 'greased' ? 'Recién engrasado.' : 'Seco y algo oxidado, pero gira a mano sin carga.'}`,
        ),
    },
    {
      id: 'crank',
      name: l('Crank handle', 'Manivela'),
      reading: (s) =>
        s.crank === '3'
          ? l(
              'Crank arm: only 3 cm from the screw to the knob. The original handle was lost; this is a short stub somebody bent from a bolt.',
              'Brazo de la manivela: solo 3 cm del tornillo a la perilla. La manivela original se perdió; esto es un trozo corto doblado de un perno.',
            )
          : l(`Crank arm: ${s.crank} cm from the screw to the knob.`, `Brazo de la manivela: ${s.crank} cm del tornillo a la perilla.`),
    },
    {
      id: 'you',
      name: l('Maria’s strength', 'La fuerza de María'),
      reading: () =>
        l('She can push about 150 N (≈ 15 kg) on a crank knob, comfortably, for a few minutes.', 'Puede empujar unos 150 N (≈ 15 kg) sobre la perilla, cómodamente, durante unos minutos.'),
    },
    {
      id: 'ground',
      name: l('Ground', 'Suelo'),
      reading: () => l('Flat, firm concrete. The jack isn’t sinking or slipping.', 'Concreto plano y firme. El gato no se hunde ni resbala.'),
    },
  ],
  changes: [
    {
      id: 'crank',
      part: 'crank',
      label: l('Crank arm length', 'Largo de la manivela'),
      options: [
        { v: '3', label: l('3 cm stub', 'trozo de 3 cm') },
        { v: '10', label: l('10 cm crank', 'manivela de 10 cm') },
        { v: '20', label: l('20 cm crank', 'manivela de 20 cm') },
      ],
    },
    {
      id: 'pitch',
      part: 'screw',
      label: l('Screw thread', 'Rosca del tornillo'),
      options: [
        { v: '1.5', label: l('Fine: 1.5 mm per turn', 'Fina: 1,5 mm por vuelta') },
        { v: '3', label: l('Standard: 3 mm per turn', 'Estándar: 3 mm por vuelta') },
        { v: '6', label: l('Coarse: 6 mm per turn', 'Gruesa: 6 mm por vuelta') },
      ],
    },
    {
      id: 'grease',
      part: 'screw',
      label: l('Screw lubrication', 'Lubricación del tornillo'),
      options: [
        { v: 'dry', label: l('Dry and rusty', 'Seco y oxidado') },
        { v: 'greased', label: l('Greased', 'Engrasado') },
      ],
    },
    {
      id: 'arms',
      part: 'arms',
      label: l('Scissor arms', 'Brazos de tijera'),
      options: [
        { v: 'std', label: l('Standard arms', 'Brazos estándar') },
        { v: 'hd', label: l('Heavy-duty arms', 'Brazos reforzados') },
      ],
    },
  ],
  hyps: [
    { id: 'heavy', text: l('The car is too heavy for this jack.', 'El auto es demasiado pesado para este gato.') },
    { id: 'short', text: l('The crank is too short: not enough leverage.', 'La manivela es demasiado corta: falta palanca.'), correct: true },
    { id: 'rust', text: l('The rusty screw has too much friction.', 'El tornillo oxidado tiene demasiada fricción.') },
    { id: 'weak', text: l('The scissor arms are too weak.', 'Los brazos de la tijera son demasiado débiles.') },
  ],
  initial: { crank: '3', pitch: '3', grease: 'dry', arms: 'std' },
  tests: [{ id: 'lift', label: l('Try to lift the car', 'Intentar levantar el auto') }],
  goal: 'lift',
  test(s) {
    const p = physics(s);
    const pass = p.force <= MAX_HAND;
    const close = !pass && p.force <= MAX_HAND * 1.2;
    return {
      pass,
      headline: pass
        ? l(
            `The crank turns. The car rises 12 cm after ${num(p.turns)} turns (${num(p.travel, 1)} m of hand travel).`,
            `La manivela gira. El auto sube 12 cm tras ${num(p.turns)} vueltas (${num(p.travel, 1)} m de recorrido de la mano).`,
          )
        : close
          ? l(`So close: it needs ${num(p.force)} N at the knob and Maria can give ${MAX_HAND} N.`, `Casi: necesita ${num(p.force)} N en la perilla y María puede dar ${MAX_HAND} N.`)
          : l(`It needs ${num(p.force)} N at the knob. Maria can give ${MAX_HAND} N. The crank won’t budge.`, `Necesita ${num(p.force)} N en la perilla. María puede dar ${MAX_HAND} N. La manivela no se mueve.`),
      metrics: [
        { label: l('Force needed', 'Fuerza necesaria'), value: `${num(p.force)} N`, state: pass ? 'ok' : 'bad' },
        { label: l('Maria can push', 'María puede empujar'), value: `${MAX_HAND} N` },
        { label: l('Turns to lift', 'Vueltas para subir'), value: num(p.turns) },
        { label: l('Hand travel', 'Recorrido de la mano'), value: `${num(p.travel, 1)} m` },
      ],
    };
  },
  debrief(s) {
    const p = physics(s);
    return l(
      `The jack was healthy; the stub crank was the problem. A longer crank moves Maria’s hand around a bigger circle for every 3 mm the screw advances, so she needs far less force: ${num(p.force)} N. The price: ${num(p.turns)} turns and ${num(p.travel, 1)} m of cranking to lift the car 12 cm. Nothing is free. (Only about ${Math.round(p.eta * 100)}% of her work lifts the car; the rest becomes heat in the threads. That’s Law 6.)`,
      `El gato estaba sano; el problema era la manivela corta. Una manivela más larga hace que la mano de María recorra un círculo mayor por cada 3 mm que avanza el tornillo, así que necesita mucha menos fuerza: ${num(p.force)} N. El precio: ${num(p.turns)} vueltas y ${num(p.travel, 1)} m de recorrido para subir el auto 12 cm. Nada es gratis. (Solo un ${Math.round(p.eta * 100)}% de su trabajo sube el auto; el resto se vuelve calor en la rosca. Eso es la Ley 6.)`,
    );
  },
  stageOpts: {
    camPos: [1.55, 0.95, 3.0],
    target: [-0.2, 0.42, 0.45],
    fov: 42,
    fit: [2.7, 1.35],
    orbit: { minPolar: 0.35, maxPolar: 1.5, minDist: 0.5, maxDist: 7 },
  },

  build(stage, pick) {
    const scene = stage.scene;
    const car = buildCar(0x3f7fc8);
    // Jack under the left sill, just behind the front wheel.
    const JX = 0.55;
    const JZ = 0.7;
    car.group.position.set(-JX - 0.0, 0, 0);
    const pivot = new THREE.Group(); // rotates about the right-side wheel line
    pivot.position.set(0, 0, -car.track / 2);
    scene.add(pivot);
    car.group.position.set(-JX, 0, car.track / 2);
    pivot.add(car.group);
    const shadow = blobShadow(4.6, 2.2, 0.6);
    shadow.position.set(-JX, 0.003, 0);
    scene.add(shadow);

    const jack = buildJack();
    jack.group.position.set(0, 0, JZ);
    scene.add(jack.group);
    const jShadow = blobShadow(0.5, 0.25, 0.6);
    jShadow.position.set(0, 0.004, JZ);
    scene.add(jShadow);

    const arrow = new Arrow(COL.blue, 0.012, 0.06, 0.03);
    arrow.visible = false;
    scene.add(arrow);
    const forceTag = tag('', 'blue');
    let forceOn = false;
    stage.addLabel(forceTag, () => jack.knobWorld().add(new THREE.Vector3(0, 0.12, 0)), { visible: () => forceOn });

    // Tap targets
    stage.addPickable(car.body, () => pick('car'));
    car.wheels.forEach((w) => stage.addPickable(w, () => pick('car')));
    stage.addPickable(jack.parts.arms, () => pick('arms'));
    stage.addPickable(jack.parts.screw, () => pick('screw'));
    stage.addPickable(jack.parts.nut, () => pick('screw'));
    stage.addPickable(jack.parts.bearing, () => pick('screw'));
    stage.addPickable(jack.parts.crank, () => pick('crank'));
    stage.addPickable(jack.parts.base, () => pick('ground'));
    const floor = scene.getObjectByName('floor');
    if (floor) stage.addPickable(floor, () => pick('ground'));

    let restoreHi: (() => void) | null = null;
    const lift = (y: number) => {
      jack.setHeight(y);
      const rise = jack.topY(y) - jack.topY(Y_START);
      pivot.rotation.x = -Math.asin(Math.min(0.2, rise / (car.track / 2 + JZ)));
    };

    const anim = (dur: number, fn: (k: number) => void) =>
      new Promise<void>((resolve) => {
        let t = 0;
        stage.setContinuous('test', true);
        const off = stage.frame((dt) => {
          t += dt;
          const k = Math.min(1, t / dur);
          fn(k);
          if (k >= 1) {
            off();
            stage.setContinuous('test', false);
            resolve();
          }
        });
      });

    const VIEWS: Record<string, [THREE.Vector3, THREE.Vector3, [number, number]]> = {
      wide: [new THREE.Vector3(1.55, 0.95, 3.0), new THREE.Vector3(-0.2, 0.42, 0.45), [2.7, 1.35]],
      close: [new THREE.Vector3(0.5, 0.48, 1.75), new THREE.Vector3(-0.08, 0.17, 0.7), [0.95, 0.5]],
    };
    return {
      views: [
        { id: 'wide', label: l('Car', 'Auto') },
        { id: 'close', label: l('Jack', 'Gato') },
      ],
      setView(id) {
        const v = VIEWS[id];
        if (v) stage.setHome(v[0], v[1], true, v[2]);
      },
      apply(s) {
        jack.setCrank(Number(s.crank) / 100);
        jack.setGreased(s.grease === 'greased');
        jack.setArmsHeavy(s.arms === 'hd');
        lift(Y_START);
        arrow.visible = false;
        forceOn = false;
        stage.invalidate(100);
      },
      async play(s, _id, r) {
        const p = physics(s);
        lift(Y_START);
        const showForce = () => {
          const k = jack.knobWorld();
          const len = THREE.MathUtils.clamp((p.force / 600) * 0.5, 0.05, 0.6);
          arrow.tipAt(k, jack.knobTangent(), len);
          arrow.setColor(r.pass ? COL.blue : COL.red);
          arrow.visible = true;
          forceTag.textContent = `${num(p.force)} N`;
          forceTag.className = `tag label3d ${r.pass ? 'blue' : 'red'}`;
          forceOn = true;
        };
        if (r.pass) {
          const visibleTurns = Math.min(10, p.turns);
          await anim(3.4, (k) => {
            const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            jack.setCrankAngle(-e * visibleTurns * Math.PI * 2);
            lift(Y_START + (Y_END - Y_START) * e);
            showForce();
          });
        } else {
          await anim(1.6, (k) => {
            const wob = Math.sin(k * Math.PI * 6) * 0.22 * (1 - k);
            jack.setCrankAngle(-Math.abs(wob));
            showForce();
          });
        }
        stage.invalidate(100);
      },
      highlight(id) {
        restoreHi?.();
        restoreHi = null;
        const map: Record<string, THREE.Object3D> = {
          car: car.body,
          arms: jack.parts.arms,
          screw: jack.parts.screw,
          crank: jack.parts.crank,
          ground: jack.parts.base,
        };
        if (id && map[id]) restoreHi = highlight(map[id]);
        stage.invalidate(60);
      },
    };
  },
};

export default def;

