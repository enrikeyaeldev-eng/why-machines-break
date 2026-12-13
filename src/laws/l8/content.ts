import { l, num, tr } from '../../core/i18n';
import type { LawContent } from '../../core/types';
import { diagram, sliderVisual } from '../common';

/** The deck seen end-on: bouncing (up and down) versus twisting (one side up, the other down). */
const twistSvg = (en: boolean) => `<svg viewBox="0 0 320 200" role="img" aria-label="${en ? 'The deck bouncing, then twisting' : 'El tablero rebotando y luego torciéndose'}">
  <text x="80" y="22" text-anchor="middle" fill="#9ba7b6" font-size="12" font-weight="700">${en ? 'bounce' : 'rebote'}</text>
  <text x="240" y="22" text-anchor="middle" fill="#ffc21a" font-size="12" font-weight="700">${en ? 'twist' : 'torsión'}</text>
  <rect x="30" y="70" width="100" height="14" rx="3" fill="#5e6772" opacity=".45"/>
  <rect x="30" y="100" width="100" height="14" rx="3" fill="#c7ced6"/>
  <path d="M80 40 v24 M74 56 l6 9 l6 -9" stroke="#9ba7b6" stroke-width="3" fill="none"/>
  <path d="M80 150 v-24 M74 134 l6 -9 l6 9" stroke="#9ba7b6" stroke-width="3" fill="none"/>
  <g transform="rotate(-20 240 100)"><rect x="190" y="93" width="100" height="14" rx="3" fill="#5e6772" opacity=".45"/></g>
  <g transform="rotate(18 240 100)"><rect x="190" y="93" width="100" height="14" rx="3" fill="#ffc21a"/></g>
  <circle cx="240" cy="100" r="4" fill="#0d1116" stroke="#ffc21a" stroke-width="2"/>
  <path d="M176 60 a70 70 0 0 1 22 -18" stroke="#ffc21a" stroke-width="3" fill="none"/>
  <path d="M304 140 a70 70 0 0 1 -22 18" stroke="#ffc21a" stroke-width="3" fill="none"/>
  ${[0, 1, 2, 3].map((i) => `<path d="M150 ${150 + i * 10} h40" stroke="#3fa7ff" stroke-width="2.5"/><path d="M190 ${146 + i * 10} l7 4 l-7 4 Z" fill="#3fa7ff"/>`).join('')}
  <text x="168" y="196" text-anchor="middle" fill="#3fa7ff" font-size="11" font-weight="700">${en ? 'steady wind' : 'viento constante'}</text>
</svg>`;

/** Pushing a swing: in step, each push adds; out of step, they cancel. */
const swingSvg = (en: boolean) => {
  const bar = (x: number, h: number, c: string) => `<rect x="${x}" y="${150 - h}" width="14" height="${h}" rx="3" fill="${c}"/>`;
  const grow = [14, 26, 40, 56, 74, 94].map((hh, i) => bar(30 + i * 20, hh, '#ffc21a')).join('');
  const flat = [14, 18, 12, 17, 13, 16].map((hh, i) => bar(190 + i * 20, hh, '#5e6772')).join('');
  return `<svg viewBox="0 0 320 200" role="img" aria-label="${en ? 'Pushes in rhythm add up' : 'Los empujones a su ritmo se suman'}">
  <line x1="20" y1="150" x2="300" y2="150" stroke="#2a3038" stroke-width="2"/>
  ${grow}${flat}
  <text x="85" y="176" text-anchor="middle" fill="#ffc21a" font-size="12" font-weight="700">${en ? 'push in rhythm' : 'empuje a su ritmo'}</text>
  <text x="85" y="192" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'every swing bigger' : 'cada vaivén crece'}</text>
  <text x="245" y="176" text-anchor="middle" fill="#9ba7b6" font-size="12" font-weight="700">${en ? 'out of rhythm' : 'fuera de ritmo'}</text>
  <text x="245" y="192" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'pushes cancel' : 'se anulan'}</text>
  <text x="160" y="28" text-anchor="middle" fill="#edf1f6" font-size="12" font-weight="700">${en ? 'size of each swing' : 'tamaño de cada vaivén'}</text>
</svg>`;
};

const M = 2; // kg, each of the two sliding masses

const content: LawContent = {
  storyTitle: l('Galloping Gertie', 'Galloping Gertie'),
  storyWhere: l('Tacoma, USA, 1940', 'Tacoma, EE. UU., 1940'),
  story: [
    {
      kind: 'text',
      kicker: l('Washington State, 7 November 1940', 'Estado de Washington, 7 de noviembre de 1940'),
      title: l('The bridge that bounced', 'El puente que rebotaba'),
      body: l(
        'The Tacoma Narrows Bridge had opened only four months earlier. It was the third-longest suspension bridge in the world, with a middle span of 853 m, but its deck was just 12 m wide and very thin. Even in a breeze it bounced up and down, so people nicknamed it Galloping Gertie and drove across just for the ride.',
        'El puente de Tacoma Narrows se había inaugurado solo cuatro meses antes. Era el tercer puente colgante más largo del mundo, con un tramo central de 853 m, pero su tablero tenía solo 12 m de ancho y era muy delgado. Hasta con brisa rebotaba arriba y abajo, así que lo apodaron Galloping Gertie («Gertie la galopante») y la gente lo cruzaba solo por el paseo.',
      ),
    },
    diagram(
      {
        kicker: l('That morning', 'Esa mañana'),
        title: l('Then it began to twist', 'Entonces empezó a torcerse'),
        caption: l(
          'In a steady wind, the deck switched from bouncing to twisting: one edge rose while the other fell, again and again. Each twist tilted the deck so that the wind pushed it harder on the way back, which made the next twist bigger. The bridge was feeding its own motion. Engineers call this flutter.',
          'Con un viento constante, el tablero pasó de rebotar a torcerse: un borde subía mientras el otro bajaba, una y otra vez. Cada torsión inclinaba el tablero de forma que el viento lo empujaba más fuerte a la vuelta, y eso agrandaba la torsión siguiente. El puente alimentaba su propio movimiento. Los ingenieros lo llaman flameo (en inglés, flutter).',
        ),
      },
      twistSvg,
    ),
    {
      kind: 'stat',
      kicker: l('Not a storm', 'No era una tormenta'),
      stat: '64',
      statUnit: l('km/h of wind', 'km/h de viento'),
      body: l(
        'That’s a strong wind, but nothing a bridge shouldn’t handle. What destroyed the deck wasn’t the size of the push but its timing: every swing set up a slightly bigger one. The twisting kept growing for about an hour.',
        'Es un viento fuerte, pero nada que un puente no debiera aguantar. Lo que destruyó el tablero no fue el tamaño del empuje sino su momento: cada vaivén preparaba uno un poco más grande. La torsión siguió creciendo durante cerca de una hora.',
      ),
    },
    {
      kind: 'text',
      kicker: l('Just after 11 am', 'Poco después de las 11'),
      title: l('Into the water', 'Al agua'),
      body: l(
        'A newspaper editor, Leonard Coatsworth, had to leave his car on the heaving deck and crawl to safety on his hands and knees. His daughter’s dog, Tubby, was still in the car. Soon after, the middle of the bridge tore loose and fell into the water. Tubby was the only life lost.',
        'Un editor de periódico, Leonard Coatsworth, tuvo que dejar su auto en el tablero que se sacudía y ponerse a salvo a gatas. Tubby, el perro de su hija, seguía en el auto. Poco después, el centro del puente se desprendió y cayó al agua. Tubby fue la única vida perdida.',
      ),
    },
    diagram(
      {
        kicker: l('The rhythm it likes', 'El ritmo que le gusta'),
        title: l('Push in rhythm and it grows', 'Empuja a su ritmo y crece'),
        caption: l(
          'Anything that can sway or bounce has a rhythm it moves in most easily: its natural frequency. Push in time with that rhythm and each push adds to the last, like pushing a child on a swing. A spinning wheel with an off-centre weight gives exactly that kind of push, once per turn. The cures are to balance it, to damp the motion, or to change the rhythm. The new Tacoma bridge was built with a deep, stiff deck that lets the wind through.',
          'Todo lo que puede oscilar o rebotar tiene un ritmo en el que se mueve con más facilidad: su frecuencia natural. Empuja a ese ritmo y cada empujón se suma al anterior, como al empujar a un niño en un columpio. Una rueda que gira con un peso descentrado da justo ese tipo de empujón, una vez por vuelta. La cura es equilibrarla, amortiguar el movimiento o cambiar el ritmo. El nuevo puente de Tacoma se construyó con un tablero profundo y rígido que deja pasar el viento.',
        ),
      },
      swingSvg,
    ),
    {
      kind: 'law',
      body: l(
        'Mass resists being sped up or slowed down, and spinning mass resists more the farther it sits from the axle; that’s how a flywheel keeps an engine turning smoothly. A spinning part with its weight off-centre shakes, harder the faster it spins. And everything has a natural rhythm: push in time with it and the shaking grows. So balance what spins, and keep pushes out of step with natural rhythms.',
        'La masa se resiste a que la aceleres o la frenes, y la masa que gira se resiste más cuanto más lejos está del eje; así un volante mantiene un motor girando suave. Una pieza que gira con el peso descentrado tiembla, más fuerte cuanto más rápido gira. Y todo tiene un ritmo natural: empuja a ese ritmo y el temblor crece. Así que equilibra lo que gira y no empujes al ritmo natural de las cosas.',
      ),
    },
  ],
  quiz: [
    {
      id: 'l8q1',
      q: l(
        'Two wheels weigh the same. One has its mass in a heavy rim, the other in the hub. Which is harder to spin up?',
        'Dos ruedas pesan lo mismo. Una tiene la masa en un aro pesado y la otra en el centro. ¿Cuál cuesta más hacer girar?',
      ),
      options: [
        l('The one with the heavy rim', 'La del aro pesado'),
        l('The one with the heavy hub', 'La del centro pesado'),
        l('Both the same: they weigh the same', 'Igual: pesan lo mismo'),
        l('Whichever is bigger in diameter, even if hollow', 'La de mayor diámetro, aunque sea hueca'),
      ],
      answer: 0,
      explain: l(
        'I = m × r²: mass far from the axle counts much more. Twice as far out is four times as hard to speed up or slow down.',
        'I = m × r²: la masa lejos del eje cuenta mucho más. El doble de lejos es cuatro veces más difícil de acelerar o frenar.',
      ),
    },
    {
      id: 'l8q2',
      q: l(
        'A car wheel has lost its little balance weight. When is the shaking worst?',
        'Una rueda perdió su pesito de equilibrado. ¿Cuándo tiembla más?',
      ),
      options: [
        l('Around one particular speed, then it eases off', 'Alrededor de una velocidad en particular, y luego se calma'),
        l('Only when the car is parked', 'Solo con el auto estacionado'),
        l('The same at every speed', 'Igual a cualquier velocidad'),
        l('Only when braking', 'Solo al frenar'),
      ],
      answer: 0,
      explain: l(
        'The heavy spot tugs once per turn, harder the faster it spins, but the shaking peaks where that tug matches the suspension’s own rhythm: resonance.',
        'El punto pesado tira una vez por vuelta, más fuerte cuanto más rápido gira, pero el temblor es máximo cuando ese tirón coincide con el ritmo propio de la suspensión: resonancia.',
      ),
    },
    {
      id: 'l8q3',
      q: l('Why do soldiers break step when they march across a bridge?', '¿Por qué los soldados rompen el paso al cruzar un puente?'),
      options: [
        l('So their steps don’t push in rhythm with the bridge', 'Para que sus pasos no empujen al ritmo del puente'),
        l('To make less noise', 'Para hacer menos ruido'),
        l('Because it’s faster', 'Porque es más rápido'),
        l('To spread out their weight', 'Para repartir su peso'),
      ],
      answer: 0,
      explain: l(
        'Marching in step is a rhythmic push. If it matches the bridge’s natural frequency, every step adds to the swing.',
        'Marchar al paso es un empuje rítmico. Si coincide con la frecuencia natural del puente, cada paso agranda el vaivén.',
      ),
    },
  ],
  sources: [
    { kind: 'story', title: 'Tacoma Narrows Bridge history: Collapse', site: 'Washington State Department of Transportation', url: 'https://www.wsdot.wa.gov/TNBHistory/Collapse.htm' },
    { kind: 'story', title: 'Tacoma Narrows Bridge (1940)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Tacoma_Narrows_Bridge_(1940)' },
    { kind: 'story', title: 'Science history: The Tacoma Narrows Bridge collapses, forcing a complete rethink in structural engineering', site: 'Live Science', url: 'https://www.livescience.com/technology/engineering/science-history-the-tacoma-narrows-bridge-collapses-forcing-a-complete-rethink-in-structural-engineering-nov-7-1940' },
    { kind: 'science', title: '10.3 Dynamics of Rotational Motion: Rotational Inertia', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/10-3-dynamics-of-rotational-motion-rotational-inertia' },
    { kind: 'science', title: '16.8 Forced Oscillations and Resonance', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/16-8-forced-oscillations-and-resonance' },
    { kind: 'science', title: 'Flywheel', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Flywheel' },
    { kind: 'science', title: 'Vibration isolation', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Vibration_isolation' },
    { kind: 'science', title: 'Washing machine vibrates and moves (transport bolts)', site: 'Bosch UK', url: 'https://www.bosch-home.co.uk/customer-service/get-support/washing-machine-vibrates-and-moves' },
    { kind: 'science', title: 'Samsung washing machine is shaking too much', site: 'Samsung US', url: 'https://www.samsung.com/us/support/troubleshoot/TSG10007111/' },
  ],
  formula: {
    visual: (host) =>
      sliderVisual(host, {
        min: 2,
        max: 20,
        step: 1,
        value: 10,
        aria: l('Distance of the masses from the axle', 'Distancia de las masas al eje'),
        viewBox: '0 0 320 190',
        draw: (r, en) => {
          const R = 4 + r * 3.6; // drawn radius, px
          const I = 2 * M * (r / 100) ** 2;
          const ref = 2 * M * 0.1 ** 2;
          const bar = Math.min(150, (I / ref) * 30);
          return `
      <circle cx="100" cy="95" r="80" fill="none" stroke="#2a3038" stroke-width="2" stroke-dasharray="4 5"/>
      <rect x="22" y="91" width="156" height="8" rx="4" fill="#5e6772"/>
      <circle cx="100" cy="95" r="9" fill="#c7ced6"/>
      <rect x="${100 - R - 11}" y="83" width="22" height="24" rx="4" fill="#3fa7ff"/>
      <rect x="${100 + R - 11}" y="83" width="22" height="24" rx="4" fill="#3fa7ff"/>
      <path d="M100 120 h${R}" stroke="#ffc21a" stroke-width="2.5"/>
      <text x="${100 + R / 2}" y="136" text-anchor="middle" fill="#ffc21a" font-size="12" font-weight="700">r = ${num(r)} cm</text>
      <path d="M150 38 a62 62 0 0 1 22 30" stroke="#a98bff" stroke-width="3" fill="none"/><path d="M168 64 l5 9 l4 -10 Z" fill="#a98bff"/>
      <text x="246" y="40" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'effort to spin it up' : 'esfuerzo para hacerlo girar'}</text>
      <rect x="226" y="${170 - bar}" width="40" height="${bar}" rx="4" fill="#a98bff"/>
      <text x="246" y="${164 - bar}" text-anchor="middle" fill="#a98bff" font-size="13" font-weight="800">×${num(I / ref, 2)}</text>
      <line x1="210" y1="170" x2="282" y2="170" stroke="#2a3038" stroke-width="2"/>`;
        },
        caption: (r) => {
          const I = 2 * M * (r / 100) ** 2;
          return tr(
            l(
              `Two ${M} kg masses, ${num(r)} cm from the axle: I = ${num(2 * M)} × ${num(r / 100, 2)}² = ${num(I, 3)} kg·m². Double the distance and it is four times as hard to spin up, and keeps spinning four times as long.`,
              `Dos masas de ${M} kg a ${num(r)} cm del eje: I = ${num(2 * M)} × ${num(r / 100, 2)}² = ${num(I, 3)} kg·m². Al doble de distancia cuesta cuatro veces más hacerlo girar, y sigue girando cuatro veces más tiempo.`,
            ),
          );
        },
      }),
    expr: '<b class="sym c5">I</b> = <b class="sym c1">m</b> × <b class="sym c3">r</b>²',
    legend: [
      { sym: 'I', text: l('rotational inertia: how hard it is to speed up or slow down the spin, in kg·m²', 'inercia de rotación: cuánto cuesta acelerar o frenar el giro, en kg·m²'), color: 'var(--violet)' },
      { sym: 'm', text: l('the mass, in kg', 'la masa, en kg'), color: 'var(--blue)' },
      { sym: 'r', text: l('how far that mass is from the axle, in m', 'qué tan lejos del eje está esa masa, en m'), color: 'var(--accent2)' },
    ],
    reading: l(
      'Where the mass sits matters more than how much there is: put it twice as far from the axle and it becomes four times harder to speed up or slow down. That’s why a flywheel keeps its mass in a heavy rim, and why a spinning skater speeds up by pulling their arms in.',
      'Dónde está la masa importa más que cuánta hay: ponla el doble de lejos del eje y costará cuatro veces más acelerarla o frenarla. Por eso un volante lleva la masa en un aro pesado, y quien patina girando acelera al recoger los brazos.',
    ),
  },
};

export default content;
