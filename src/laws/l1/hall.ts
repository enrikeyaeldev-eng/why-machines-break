import * as THREE from 'three';
import { l } from '../../core/i18n';
import { blobShadow } from '../../three/kit';
import type { HallModule } from '../types';
import { buildJack, Y_END, Y_START } from './jack';

const mod: HallModule = {
  title: l('Scissor jack', 'Gato de tijera'),
  blurb: l(
    'Two force-for-distance trades stacked together: a screw (a ramp wrapped around a rod) squeezes a set of levers (the scissor arms).',
    'Dos intercambios de fuerza por distancia apilados: un tornillo (una rampa enrollada en una varilla) aprieta un juego de palancas (los brazos de tijera).',
  ),
  stageOpts: { camPos: [0.62, 0.42, 0.78], target: [0, 0.17, 0], fov: 40, orbit: { minDist: 0.35, maxDist: 2.4, minPolar: 0.2, maxPolar: 1.56 }, floor: { radius: 3 } },
  build(stage) {
    const jack = buildJack();
    jack.setCrank(0.2);
    jack.setGreased(true);
    stage.scene.add(jack.group, blobShadow(0.6, 0.3, 0.5));
    const P = jack.parts;
    const offsets: [THREE.Object3D, THREE.Vector3][] = [
      [P.base, new THREE.Vector3(0, -0.06, 0)],
      [P.saddle, new THREE.Vector3(0, 0.16, 0)],
      [P.arms, new THREE.Vector3(0, 0, 0.2)],
      [P.bearing, new THREE.Vector3(-0.1, 0, -0.05)],
      [P.nut, new THREE.Vector3(0.14, 0, -0.05)],
      [P.screw, new THREE.Vector3(-0.1, 0, -0.2)],
      [P.crank, new THREE.Vector3(-0.3, 0.02, 0.12)],
    ];
    let ex = 0;
    let y = (Y_START + Y_END) / 2;
    let t = 0;
    let angle = 0;
    const relayout = () => {
      jack.setHeight(y);
      const k = ex < 0.5 ? 2 * ex * ex : 1 - Math.pow(-2 * ex + 2, 2) / 2;
      for (const [o, d] of offsets) o.position.addScaledVector(d, k);
    };
    relayout();
    const objects = new Map<string, THREE.Object3D>([
      ['base', P.base],
      ['arms', P.arms],
      ['bearing', P.bearing],
      ['nut', P.nut],
      ['screw', P.screw],
      ['saddle', P.saddle],
      ['crank', P.crank],
    ]);
    return {
      objects,
      canRun: true,
      parts: [
        { id: 'crank', name: l('Crank', 'Manivela'), desc: l('Your lever. The longer it is, the less force you need, and the farther your hand travels.', 'Tu palanca. Cuanto más larga, menos fuerza necesitas y más recorre tu mano.'), law: 1 },
        { id: 'screw', name: l('Lead screw', 'Tornillo sinfín'), desc: l('A ramp wrapped around a rod. One full turn moves it just 3 mm: a huge trade of distance for force.', 'Una rampa enrollada en una varilla. Una vuelta completa lo avanza solo 3 mm: un gran cambio de distancia por fuerza.'), law: 1 },
        { id: 'nut', name: l('Threaded trunnion', 'Tuerca (muñón roscado)'), desc: l('The screw winds through it like a bolt through a nut, pulling the two joints together every turn.', 'El tornillo avanza por ella como un perno en su tuerca, juntando las dos articulaciones en cada vuelta.'), law: 1 },
        { id: 'bearing', name: l('Bearing block', 'Soporte del tornillo'), desc: l('Lets the screw spin without sliding. Friction here is wasted work, which is why it likes grease.', 'Deja girar el tornillo sin que se deslice. La fricción aquí es trabajo perdido; por eso le gusta la grasa.'), law: 6 },
        { id: 'arms', name: l('Scissor arms', 'Brazos de tijera'), desc: l('Four levers. Nearly flat at the bottom, they give huge force and little lift; upright at the top, they give speed and less force.', 'Cuatro palancas. Casi planas abajo, dan mucha fuerza y poco avance; erguidas arriba, dan velocidad y menos fuerza.'), law: 1 },
        { id: 'saddle', name: l('Saddle', 'Cabezal'), desc: l('Meets the car’s jacking point. A small contact area means high stress, so it’s thick steel.', 'Apoya en el punto de elevación del auto. Un área de contacto pequeña significa mucho esfuerzo, por eso es acero grueso.'), law: 4 },
        { id: 'base', name: l('Base plate', 'Base'), desc: l('Spreads the load over a bigger area so the jack doesn’t sink into soft ground.', 'Reparte la carga en un área mayor para que el gato no se hunda en suelo blando.'), law: 4 },
      ],
      setExplode(v) {
        ex = v;
        relayout();
      },
      update(dt, running) {
        if (!running) return;
        t += dt;
        angle -= dt * 6;
        y = (Y_START + Y_END) / 2 + Math.sin(t * 0.6) * (Y_END - Y_START) * 0.5;
        jack.setCrankAngle(angle);
        relayout();
      },
    };
  },
};

export default mod;
