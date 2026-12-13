import * as THREE from 'three';
import { l } from '../core/i18n';
import type { HallModule, HallPart } from '../laws/types';
import { Exploder, blobShadow } from '../three/kit';
import { buildAnatomy, type HallKey } from './anatomy';

// The capstone car in the Machine Hall: every part, and the law it answers to.

const PARTS: (HallPart & { id: HallKey })[] = [
  {
    id: 'handbrake',
    law: 1,
    name: l('Handbrake', 'Freno de mano'),
    desc: l(
      'A chain of levers and a cable. Your hand pulls lightly through about 20 cm; at the rear brakes the pads move only a few millimetres, with a strong squeeze. Force is traded for distance, never created.',
      'Una cadena de palancas y un cable. Tu mano tira suave unos 20 cm; en los frenos traseros las pastillas se mueven solo unos milímetros, con un apriete fuerte. La fuerza se cambia por distancia, nunca se crea.',
    ),
  },
  {
    id: 'drivetrain',
    law: 2,
    name: l('Gearbox and driveshafts', 'Caja de cambios y palieres'),
    desc: l(
      'The gearbox picks the trade between twist and speed. In first gear the engine turns about 12 times for each turn of the wheels: slow but strong, for pulling away and hills. In top gear only about 3 times: fast, with much less push. The wheels themselves are the last “gear”.',
      'La caja de cambios elige el intercambio entre torque y velocidad. En primera el motor da unas 12 vueltas por cada vuelta de las ruedas: lento pero fuerte, para arrancar y subir cuestas. En la marcha más larga, solo unas 3: rápido, con mucho menos empuje. Las propias ruedas son el último “engranaje”.',
    ),
  },
  {
    id: 'engine',
    law: 3,
    name: l('Engine', 'Motor'),
    desc: l(
      'It turns the chemical energy in fuel into motion, but most of that energy, 60 to 80%, never moves the car: it leaves as heat through the radiator and the exhaust. Energy always goes somewhere.',
      'Convierte la energía química del combustible en movimiento, pero la mayor parte de esa energía, del 60 al 80 %, nunca mueve el auto: sale como calor por el radiador y el escape. La energía siempre va a algún lado.',
    ),
  },
  {
    id: 'battery',
    law: 3,
    name: l('Battery', 'Batería'),
    desc: l(
      'A store of energy for starting the engine and for when it is off: 12 V × 45 Ah is about 0.54 kWh. A 10 W bulb left on empties it in about two days.',
      'Una reserva de energía para arrancar el motor y para cuando está apagado: 12 V × 45 Ah son unos 0,54 kWh. Una bombilla de 10 W encendida la vacía en unos dos días.',
    ),
  },
  {
    id: 'springs',
    law: 4,
    name: l('Springs and shock absorbers', 'Resortes y amortiguadores'),
    desc: l(
      'The springs carry the car’s weight and are made to bend, a set distance for each kilo. The shock absorbers don’t hold anything up: they soak up the energy of each bounce so it dies away.',
      'Los resortes cargan el peso del auto y están hechos para doblarse, una distancia fija por cada kilo. Los amortiguadores no sostienen nada: absorben la energía de cada rebote para que se apague.',
    ),
  },
  {
    id: 'body',
    law: 5,
    name: l('Body shell', 'Carrocería'),
    desc: l(
      'A stiff shell of pressed steel. Look at the door and window openings: every corner is rounded, because a sharp corner would concentrate the stress and start fatigue cracks. It’s the lesson the Comet airliner taught.',
      'Una carcasa rígida de acero estampado. Mira los huecos de puertas y ventanas: todas las esquinas son redondeadas, porque una esquina viva concentraría el esfuerzo y haría nacer grietas por fatiga. Es la lección que dejó el avión Comet.',
    ),
  },
  {
    id: 'exhaust',
    law: 5,
    name: l('Exhaust', 'Escape'),
    desc: l(
      'It shakes with the engine, millions of times. Rubber hangers let it move, and its brackets need rounded corners, or a fatigue crack starts at the sharpest one.',
      'Se sacude con el motor, millones de veces. Las gomas le dejan moverse, y sus soportes necesitan esquinas redondeadas, o una grieta por fatiga nace en la esquina más viva.',
    ),
  },
  {
    id: 'brakes',
    law: 6,
    name: l('Disc brakes', 'Frenos de disco'),
    desc: l(
      'Friction used as a tool: the pads squeeze a spinning disc and turn the car’s motion into heat. The wheel bolts hold by friction too: tightened properly, they clamp the wheel so hard it can’t slip on the hub.',
      'La fricción usada como herramienta: las pastillas aprietan un disco que gira y convierten el movimiento del auto en calor. Los tornillos de rueda también sujetan por fricción: bien apretados, aprietan la rueda tanto que no puede resbalar sobre el buje.',
    ),
  },
  {
    id: 'hydraulics',
    law: 7,
    name: l('Brake hydraulics', 'Hidráulica de frenos'),
    desc: l(
      'Your foot pushes a small piston in the master cylinder. The fluid carries the same pressure to bigger pistons at every wheel, so each one pushes harder than your foot, all at the same moment.',
      'Tu pie empuja un pistón pequeño en la bomba de freno. El líquido lleva la misma presión a pistones más grandes en cada rueda, así que cada uno empuja más fuerte que tu pie, todos en el mismo instante.',
    ),
  },
  {
    id: 'wheels',
    law: 8,
    name: l('Wheels and tyres', 'Ruedas y neumáticos'),
    desc: l(
      'Spinning masses. At 100 km/h each wheel turns about 14 times a second, so a few grams out of balance tug on the suspension 14 times a second. Small weights clipped or stuck to the rims cancel that.',
      'Masas que giran. A 100 km/h cada rueda da unas 14 vueltas por segundo, así que unos gramos de desequilibrio tiran de la suspensión 14 veces por segundo. Pequeños contrapesos en las llantas lo compensan.',
    ),
  },
  {
    id: 'cooling',
    law: 9,
    name: l('Cooling system', 'Sistema de refrigeración'),
    desc: l(
      'The coolant soaks up the engine’s heat and carries it to the radiator, where air takes it away; the fan helps when the car stands still. The thermostat is a wax capsule that swells as it warms and starts to open the way at its rated temperature, often around 80–90 °C.',
      'El refrigerante absorbe el calor del motor y lo lleva al radiador, donde el aire se lo lleva; el ventilador ayuda cuando el auto está parado. El termostato es una cápsula de cera que se hincha al calentarse y empieza a abrir el paso a su temperatura nominal, a menudo entre 80 y 90 °C.',
    ),
  },
];

const mod: HallModule = {
  title: l('The whole car', 'El auto completo'),
  blurb: l(
    'Dani’s hatchback, with the parts that matter. Every part answers to one of the nine laws. Slide “Explode” to take it apart, or run it.',
    'El hatchback de Dani, con las piezas que importan. Cada pieza responde a una de las nueve leyes. Desliza “Despiece” para desarmarlo, o ponlo en marcha.',
  ),
  stageOpts: { camPos: [4.8, 3.1, 5.6], target: [0, 1.0, 0], fit: [5.6, 3.2] },
  build(stage) {
    const A = buildAnatomy(0x2f6fb3);
    const { car } = A;
    stage.scene.add(car.group);
    car.group.add(blobShadow(4.6, 2.2, 0.5));
    A.setCableSlack(false);
    A.setBootLight(false);

    const wheelsG = new THREE.Group();
    car.group.add(wheelsG);
    for (const w of car.wheels) wheelsG.add(w);

    const objects = new Map<string, THREE.Object3D>();
    for (const p of PARTS) objects.set(p.id, p.id === 'wheels' ? wheelsG : A.groups[p.id]);

    const ex = new Exploder();
    ex.add(A.groups.body, [0, 1, 0], 1.7);
    ex.add(A.groups.engine, [0.55, 0.8, 0], 1.0);
    ex.add(A.groups.cooling, [1, 0.25, 0], 1.15);
    ex.add(A.groups.drivetrain, [0.2, 0.25, -1], 0.75);
    ex.add(A.groups.battery, [0.5, 0.7, -0.6], 1.0);
    ex.add(A.groups.hydraulics, [-0.1, 0.9, 0.45], 0.95);
    ex.add(A.groups.handbrake, [0, 1, 0], 0.6);
    ex.add(A.groups.exhaust, [0, 0, -1], 1.3);
    ex.add(A.groups.springs, [0, 1, 0], 0.8);
    for (const c of A.corners) {
      ex.add(c.wheel, [0, 0, c.side], 0.8);
      ex.add(c.brake, [0, 0, c.side], 0.42);
    }

    let a = 0;
    let fan = 0;
    return {
      parts: PARTS,
      objects,
      setExplode: (t) => ex.set(t),
      canRun: true,
      update(dt, running) {
        if (!running) return;
        a += 9 * dt;
        fan += 20 * dt;
        A.spin(a);
        A.setFan(fan);
      },
    };
  },
};

export default mod;
