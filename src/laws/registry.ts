import { l, type L } from '../core/i18n';
import { ICONS } from './icons';
import type { LawLoaders } from './types';

export interface LawMeta {
  n: number;
  name: L;
  topics: L;
  mnemonic: L;
  icon: string;
  machine: L;
  fixMachine: L;
  load?: LawLoaders;
}

export const LAWS: LawMeta[] = [
  {
    n: 1,
    name: l('Nothing is free', 'Nada es gratis'),
    topics: l('Levers, gears and pulleys trade force for distance', 'Palancas, engranajes y poleas cambian fuerza por distancia'),
    mnemonic: l('Push less, travel more.', 'Menos fuerza, más recorrido.'),
    icon: ICONS[1],
    machine: l('Scissor jack', 'Gato de tijera'),
    fixMachine: l('Scissor car jack', 'Gato de tijera'),
    load: {
      content: () => import('./l1/content'),
      play: () => import('./l1/play'),
      fix: () => import('./l1/fix'),
      hall: () => import('./l1/hall'),
    },
  },
  {
    n: 2,
    name: l('Torque or speed, pick one', 'Torque o velocidad: elige uno'),
    topics: l('Gear ratios and transmissions', 'Relaciones de engranajes y transmisiones'),
    mnemonic: l('Small drives big: strong and slow.', 'Chico mueve a grande: fuerte y lento.'),
    icon: ICONS[2],
    machine: l('Two-speed gearbox', 'Caja de dos velocidades'),
    fixMachine: l('Bicycle', 'Bicicleta'),
    load: {
      content: () => import('./l2/content'),
      play: () => import('./l2/play'),
      fix: () => import('./l2/fix'),
      hall: () => import('./l2/hall'),
    },
  },
  {
    n: 3,
    name: l('Energy always goes somewhere', 'La energía siempre va a algún lado'),
    topics: l('Work, power, friction, heat, efficiency', 'Trabajo, potencia, fricción, calor, eficiencia'),
    mnemonic: l('Energy never vanishes. Find where it went.', 'La energía no desaparece. Busca a dónde fue.'),
    icon: ICONS[3],
    machine: l('Disc brake', 'Freno de disco'),
    fixMachine: l('E-scooter', 'Patinete eléctrico'),
    load: {
      content: () => import('./l3/content'),
      play: () => import('./l3/play'),
      fix: () => import('./l3/fix'),
      hall: () => import('./l3/hall'),
    },
  },
  {
    n: 4,
    name: l('Everything bends', 'Todo se dobla'),
    topics: l('Stress, strain, stiffness, beams', 'Esfuerzo, deformación, rigidez, vigas'),
    mnemonic: l('Nothing is rigid. Everything is a spring.', 'Nada es rígido. Todo es un resorte.'),
    icon: ICONS[4],
    machine: l('Coil-over suspension', 'Suspensión con resorte'),
    fixMachine: l('Garden footbridge', 'Puente peatonal'),
    load: {
      content: () => import('./l4/content'),
      play: () => import('./l4/play'),
      fix: () => import('./l4/fix'),
      hall: () => import('./l4/hall'),
    },
  },
  {
    n: 5,
    name: l('It breaks at the weakest point', 'Se rompe por el punto más débil'),
    topics: l('Stress concentration and fatigue', 'Concentración de esfuerzos y fatiga'),
    mnemonic: l('Cracks start at corners. Round them off.', 'Las grietas nacen en las esquinas. Redondéalas.'),
    icon: ICONS[5],
    machine: l('Airliner window', 'Ventana de avión'),
    fixMachine: l('Conveyor drive shaft', 'Eje de una cinta transportadora'),
    load: {
      content: () => import('./l5/content'),
      play: () => import('./l5/play'),
      fix: () => import('./l5/fix'),
      hall: () => import('./l5/hall'),
    },
  },
  {
    n: 6,
    name: l('Friction is the enemy and the tool', 'La fricción es enemiga y herramienta'),
    topics: l('Bearings, brakes, bolts', 'Rodamientos, frenos, tornillos'),
    mnemonic: l('Fight it where things move. Use it where things must hold.', 'Combátela donde algo se mueve. Úsala donde algo debe sujetar.'),
    icon: ICONS[6],
    machine: l('Ball bearing', 'Rodamiento de bolas'),
    fixMachine: l('Go-kart', 'Go-kart'),
    load: {
      content: () => import('./l6/content'),
      play: () => import('./l6/play'),
      fix: () => import('./l6/fix'),
      hall: () => import('./l6/hall'),
    },
  },
  {
    n: 7,
    name: l('Push a fluid, it pushes everywhere', 'Empuja un fluido y empuja en todas partes'),
    topics: l('Pressure and hydraulics', 'Presión e hidráulica'),
    mnemonic: l('Squeeze it here, it pushes back everywhere.', 'Apriétalo aquí y empuja en todas partes.'),
    icon: ICONS[7],
    machine: l('Hydraulic bottle jack', 'Gato hidráulico de botella'),
    fixMachine: l('Car brakes', 'Frenos de auto'),
    load: { content: () => import('./l7/content'), play: () => import('./l7/play'), fix: () => import('./l7/fix'), hall: () => import('./l7/hall') },
  },
  {
    n: 8,
    name: l('Spinning things fight change', 'Lo que gira se resiste al cambio'),
    topics: l('Inertia, flywheels, balance, resonance', 'Inercia, volantes, equilibrio, resonancia'),
    mnemonic: l('Spin resists change. Push in rhythm and it grows.', 'El giro se resiste al cambio. Empuja a su ritmo y crece.'),
    icon: ICONS[8],
    machine: l('Flywheel and clutch', 'Volante y embrague'),
    fixMachine: l('Washing machine', 'Lavadora'),
    load: { content: () => import('./l8/content'), play: () => import('./l8/play'), fix: () => import('./l8/fix'), hall: () => import('./l8/hall') },
  },
  {
    n: 9,
    name: l('Heat moves and grows things', 'El calor se mueve y hace crecer las cosas'),
    topics: l('Expansion, cooling, the four-stroke engine', 'Dilatación, refrigeración, el motor de cuatro tiempos'),
    mnemonic: l('Hot grows, cold shrinks, heat flows downhill.', 'Lo caliente crece, lo frío encoge y el calor fluye cuesta abajo.'),
    icon: ICONS[9],
    machine: l('Four-stroke engine', 'Motor de cuatro tiempos'),
    fixMachine: l('Car cooling system', 'Refrigeración del auto'),
    load: { content: () => import('./l9/content'), play: () => import('./l9/play'), fix: () => import('./l9/fix'), hall: () => import('./l9/hall') },
  },
];

export function law(n: number): LawMeta | undefined {
  return LAWS.find((x) => x.n === n);
}

export function available(n: number): boolean {
  return !!law(n)?.load;
}
