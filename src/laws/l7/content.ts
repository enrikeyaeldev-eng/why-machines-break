import { l, num, tr } from '../../core/i18n';
import type { LawContent } from '../../core/types';
import { diagram, sliderVisual } from '../common';

/** A tall tank: the liquid pushes out on every wall, harder further down. */
const tankSvg = (en: boolean) => {
  const arrows = [0, 1, 2, 3, 4]
    .map((i) => {
      const y = 50 + i * 26;
      const len = 8 + i * 9;
      return `<path d="M108 ${y} h-${len}" stroke="#3fa7ff" stroke-width="3"/><path d="M${104 - len} ${y - 5} l-8 5 l8 5 Z" fill="#3fa7ff"/>
      <path d="M212 ${y} h${len}" stroke="#3fa7ff" stroke-width="3"/><path d="M${216 + len} ${y - 5} l8 5 l-8 5 Z" fill="#3fa7ff"/>`;
    })
    .join('');
  return `<svg viewBox="0 0 320 200" role="img" aria-label="${en ? 'Pressure on the tank walls grows with depth' : 'La presión en las paredes crece con la profundidad'}">
  <rect x="110" y="26" width="100" height="148" rx="4" fill="#5a3a1c" stroke="#c7ced6" stroke-width="3"/>
  <rect x="112" y="36" width="96" height="136" fill="#7a4a1e"/>
  ${arrows}
  <path d="M160 180 v10" stroke="#3fa7ff" stroke-width="3"/>
  <text x="160" y="20" text-anchor="middle" fill="#edf1f6" font-size="12" font-weight="700">${en ? '15 m of molasses' : '15 m de melaza'}</text>
  <text x="40" y="52" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'top: gentle' : 'arriba: poca'}</text>
  <text x="34" y="176" text-anchor="middle" fill="#3fa7ff" font-size="11" font-weight="700">${en ? 'bottom:' : 'abajo:'}</text>
  <text x="34" y="190" text-anchor="middle" fill="#3fa7ff" font-size="11" font-weight="700">${en ? 'huge' : 'enorme'}</text>
</svg>`;
};

/** Pascal: push a small piston, the same pressure lifts a big one. */
const pascalSvg = (en: boolean) => `<svg viewBox="0 0 320 200" role="img" aria-label="${en ? 'Small piston and big piston' : 'Pistón chico y pistón grande'}">
  <path d="M40 60 v100 h240 v-120" fill="none" stroke="#c7ced6" stroke-width="3"/>
  <path d="M70 60 v70 h150 v-90" fill="none" stroke="#c7ced6" stroke-width="3"/>
  <path d="M42 70 h26 v62 h150 v-82 h60 v108 h-236 Z" fill="#d9822b" opacity=".75"/>
  <rect x="40" y="60" width="30" height="10" fill="#9ba7b6"/>
  <rect x="220" y="40" width="60" height="10" fill="#9ba7b6"/>
  <rect x="226" y="10" width="48" height="30" rx="4" fill="#3fa7ff"/>
  <text x="250" y="30" text-anchor="middle" fill="#0d1116" font-size="12" font-weight="800">${en ? 'car' : 'auto'}</text>
  <path d="M55 22 v30" stroke="#ff5a5a" stroke-width="4"/><path d="M47 46 L55 58 L63 46 Z" fill="#ff5a5a"/>
  <text x="70" y="30" fill="#ff5a5a" font-size="12" font-weight="700">${en ? 'small push' : 'empuje chico'}</text>
  ${[90, 120, 150, 180, 250]
    .map((x) => `<circle cx="${x}" cy="${x < 220 ? 150 : 120}" r="3" fill="#ffc21a"/>`)
    .join('')}
  <text x="150" y="186" text-anchor="middle" fill="#ffc21a" font-size="12" font-weight="700">${en ? 'same pressure everywhere' : 'la misma presión en todas partes'}</text>
</svg>`;

const PUSH = 100; // N on the small piston
const A_SMALL = 2; // cm²

const content: LawContent = {
  storyTitle: l('The molasses flood', 'La inundación de melaza'),
  storyWhere: l('Boston, 1919', 'Boston, 1919'),
  story: [
    {
      kind: 'text',
      kicker: l('Boston, 15 January 1919', 'Boston, 15 de enero de 1919'),
      title: l('A wave of syrup', 'Una ola de melaza'),
      body: l(
        'In Boston’s North End stood a steel tank 15 m tall and 27 m across, holding about 8.7 million litres of molasses, a thick sugar syrup. At about 12:30 pm it burst. A brown wave up to 8 m high rushed through the streets at around 56 km/h, crushing buildings and bending the steel girders of an elevated railway. 21 people died and about 150 were injured.',
        'En el North End de Boston había un tanque de acero de 15 m de alto y 27 m de ancho, con unos 8,7 millones de litros de melaza, un almíbar espeso de azúcar. Hacia las 12:30 reventó. Una ola marrón de hasta 8 m de alto corrió por las calles a unos 56 km/h, aplastando edificios y doblando las vigas de acero de un tren elevado. Murieron 21 personas y unas 150 resultaron heridas.',
      ),
    },
    diagram(
      {
        kicker: l('How a liquid pushes', 'Cómo empuja un líquido'),
        title: l('It pushes on every wall', 'Empuja todas las paredes'),
        caption: l(
          'A liquid doesn’t just press down on the floor of its tank. It also pushes outward on every wall, and the deeper you go, the harder it pushes, because more liquid is stacked above that spot. So the bottom of a tall tank’s wall takes the biggest push.',
          'Un líquido no solo aprieta el fondo de su tanque. También empuja hacia afuera cada pared, y cuanto más hondo, más fuerte empuja, porque hay más líquido apilado encima de ese punto. Así que la base de la pared de un tanque alto recibe el mayor empuje.',
        ),
      },
      tankSvg,
    ),
    {
      kind: 'stat',
      kicker: l('At the bottom of the wall', 'En la base de la pared'),
      stat: '21',
      statUnit: l('tonnes on every m²', 'toneladas en cada m²'),
      body: l(
        'Molasses is 1.4 times as heavy as water. When the tank was full, 15 m of it pushed out on the bottom of the wall with a pressure of about 206 kPa, as if 21 tonnes were resting on every square metre. A 2014 study found the steel was only about half as thick as it should have been, even by the standards of the time.',
        'La melaza pesa 1,4 veces lo que el agua. Con el tanque lleno, sus 15 m empujaban la base de la pared con una presión de unos 206 kPa, como si hubiera 21 toneladas apoyadas en cada metro cuadrado. Un estudio de 2014 halló que el acero tenía solo la mitad del grosor que debía, incluso con las normas de la época.',
      ),
    },
    {
      kind: 'text',
      kicker: l('The warning signs', 'Las señales de aviso'),
      title: l('Painted brown', 'Pintado de marrón'),
      body: l(
        'The tank was badly built and never properly tested. It leaked from the day it was first filled, so badly that the company painted it brown to hide the streaks, and neighbours collected the drips to take home. The leaks were the walls warning that the pressure was too much for them.',
        'El tanque estaba mal construido y nunca se probó como correspondía. Goteaba desde el primer día en que lo llenaron, tanto que la empresa lo pintó de marrón para esconder las manchas, y los vecinos recogían las gotas para llevárselas a casa. Las fugas eran las paredes avisando que la presión era demasiada para ellas.',
      ),
    },
    diagram(
      {
        kicker: l('The useful side', 'El lado útil'),
        title: l('Squeeze here, push there', 'Aprieta aquí, empuja allá'),
        caption: l(
          'The same behaviour is very useful. Push on a liquid trapped in a closed system and its pressure rises by the same amount everywhere. Push a small piston and you get a high pressure from a small force; let that pressure act on a big piston and it turns back into a big force. That’s how your foot stops a car and a hydraulic jack lifts one.',
          'Ese mismo comportamiento es muy útil. Empuja un líquido encerrado en un sistema cerrado y su presión sube lo mismo en todas partes. Empuja un pistón chico y consigues mucha presión con poca fuerza; deja que esa presión actúe sobre un pistón grande y vuelve a ser una fuerza grande. Así tu pie frena un auto y un gato hidráulico lo levanta.',
        ),
      },
      pascalSvg,
    ),
    {
      kind: 'law',
      body: l(
        'Pressure is force spread over an area. At any point in a liquid it pushes equally in every direction, and it grows with depth; push on a trapped liquid and the extra pressure reaches every corner. Respect it in tanks, pipes and seals. Use it to multiply force with a big piston. And keep air out of hydraulic systems: air squashes, but liquid doesn’t.',
        'La presión es fuerza repartida sobre un área. En cada punto de un líquido empuja igual en todas direcciones, y crece con la profundidad; empuja un líquido encerrado y la presión extra llega a cada rincón. Respétala en tanques, tubos y sellos. Úsala para multiplicar fuerza con un pistón grande. Y no dejes entrar aire en un sistema hidráulico: el aire se comprime, el líquido no.',
      ),
    },
  ],
  quiz: [
    {
      id: 'l7q1',
      q: l('You squeeze a sealed water balloon in one spot. Where does the pressure inside rise?', 'Aprietas un globo de agua cerrado en un punto. ¿Dónde sube la presión adentro?'),
      options: [
        l('Everywhere inside, equally', 'En todo el interior, por igual'),
        l('Only where you squeeze', 'Solo donde aprietas'),
        l('Only at the bottom', 'Solo abajo'),
        l('Only on the far side', 'Solo del lado opuesto'),
      ],
      answer: 0,
      explain: l('A trapped liquid passes the push on in every direction: the pressure rises everywhere, which is why it bulges all round.', 'Un líquido encerrado pasa el empuje en todas las direcciones: la presión sube en todas partes, por eso se abulta por todos lados.'),
    },
    {
      id: 'l7q2',
      q: l('Why does a brake pedal feel spongy when there’s air in the brake line?', '¿Por qué el pedal de freno se siente esponjoso cuando hay aire en el circuito?'),
      options: [
        l('Air squashes, so the pedal’s travel goes into squeezing it', 'El aire se comprime, así que el recorrido del pedal se va en apretarlo'),
        l('Air is heavier than brake fluid', 'El aire es más pesado que el líquido de frenos'),
        l('Air makes the pads slippery', 'El aire hace resbalar las pastillas'),
        l('Air cools the brakes too much', 'El aire enfría demasiado los frenos'),
      ],
      answer: 0,
      explain: l('Liquid barely compresses, so pedal travel goes straight to the pistons. A bubble squashes first, so the pedal sinks before the brakes really push.', 'El líquido casi no se comprime, así que el recorrido del pedal llega directo a los pistones. Una burbuja se aplasta primero, y el pedal se hunde antes de que los frenos empujen de verdad.'),
    },
    {
      id: 'l7q3',
      q: l('A dam is always thickest at the…', 'Una represa siempre es más gruesa en…'),
      options: [
        l('Bottom: water pushes harder the deeper it is', 'la base: el agua empuja más fuerte cuanto más hondo'),
        l('Top: that’s where the waves hit', 'la parte de arriba: ahí pegan las olas'),
        l('Middle', 'el medio'),
        l('Nowhere: it’s the same all the way up', 'ningún lado: es igual en toda la altura'),
      ],
      answer: 0,
      explain: l('Pressure grows with depth, so the bottom of a dam, a tank or a molasses wall carries the biggest push.', 'La presión crece con la profundidad, así que la base de una represa, de un tanque o de la pared de melaza aguanta el mayor empuje.'),
    },
  ],
  sources: [
    { kind: 'story', title: 'Great Molasses Flood', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Great_Molasses_Flood' },
    { kind: 'story', title: '100 years ago today: Molasses crashes through Boston’s North End', site: 'City of Boston', url: 'https://www.boston.gov/news/100-years-ago-today-molasses-crashes-through-bostons-north-end' },
    { kind: 'story', title: 'Great Molasses Flood of 1919', site: 'HISTORY', url: 'https://www.history.com/articles/the-great-molasses-flood-of-1919' },
    { kind: 'science', title: '11.4 Variation of Pressure with Depth in a Fluid', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/11-4-variation-of-pressure-with-depth-in-a-fluid' },
    { kind: 'science', title: '11.5 Pascal’s Principle', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/11-5-pascals-principle' },
    { kind: 'science', title: 'Hydraulic brake', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Hydraulic_brake' },
    { kind: 'science', title: 'Brake bleeding', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Brake_bleeding' },
  ],
  formula: {
    visual: (host) =>
      sliderVisual(host, {
        min: 2,
        max: 60,
        step: 2,
        value: 20,
        aria: l('Big piston area', 'Área del pistón grande'),
        viewBox: '0 0 320 200',
        draw: (a2, en) => {
          const p = PUSH / A_SMALL; // N/cm²
          const out = p * a2;
          const w2 = 20 + a2 * 2.2;
          const x2 = 236 - w2 / 2;
          const kg = out / 9.81;
          const bh = Math.min(70, 14 + kg / 6);
          return `
          <path d="M50 82 H64 V152 H${x2 + 2} V82 H${x2 + w2 - 2} V164 H50 Z" fill="#d9822b" opacity=".8"/>
          <path d="M48 70 V166 H${x2 + w2} V70" fill="none" stroke="#c7ced6" stroke-width="3"/>
          <path d="M66 70 V150 H${x2} V70" fill="none" stroke="#c7ced6" stroke-width="3"/>
          <rect x="49" y="74" width="16" height="8" fill="#9ba7b6"/>
          <rect x="${x2 + 1}" y="74" width="${w2 - 2}" height="8" fill="#9ba7b6"/>
          <rect x="${236 - Math.min(w2, 70) / 2}" y="${74 - bh}" width="${Math.min(w2, 70)}" height="${bh}" rx="4" fill="#3fa7ff"/>
          <text x="236" y="${74 - bh / 2 + 4}" text-anchor="middle" fill="#0d1116" font-size="12" font-weight="800">${num(kg)} kg</text>
          <path d="M57 30 v34" stroke="#ff5a5a" stroke-width="4"/><path d="M49 58 L57 70 L65 58 Z" fill="#ff5a5a"/>
          <text x="70" y="38" fill="#ff5a5a" font-size="12" font-weight="700">${PUSH} N</text>
          <text x="70" y="54" fill="#9ba7b6" font-size="11">${en ? 'on' : 'en'} ${A_SMALL} cm²</text>
          <text x="160" y="190" text-anchor="middle" fill="#ffc21a" font-size="12" font-weight="700">P = ${num(p)} N/cm² ${en ? 'everywhere' : 'en todas partes'}</text>`;
        },
        caption: (a2) => {
          const p = PUSH / A_SMALL;
          return tr(
            l(
              `${PUSH} N on ${A_SMALL} cm² makes a pressure of ${num(p)} N per cm². On a ${num(a2)} cm² piston that’s ${num(p * a2)} N: enough to hold ${num((p * a2) / 9.81)} kg. It rises ${num(a2 / A_SMALL)}× less than you push.`,
              `${PUSH} N sobre ${A_SMALL} cm² dan una presión de ${num(p)} N por cm². En un pistón de ${num(a2)} cm² son ${num(p * a2)} N: alcanza para sostener ${num((p * a2) / 9.81)} kg. Sube ${num(a2 / A_SMALL)} veces menos de lo que empujas.`,
            ),
          );
        },
      }),
    expr: '<b class="sym c3">P</b> = <b class="sym c2">F</b> ÷ <b class="sym c1">A</b>',
    legend: [
      { sym: 'P', text: l('pressure: newtons on every square centimetre, the same everywhere in a trapped liquid.', 'presión: newtons en cada centímetro cuadrado, la misma en todo un líquido encerrado.'), color: 'var(--accent2)' },
      { sym: 'F', text: l('the force, in newtons.', 'la fuerza, en newtons.'), color: 'var(--red)' },
      { sym: 'A', text: l('the area it pushes on, in cm².', 'el área sobre la que empuja, en cm².'), color: 'var(--blue)' },
    ],
    reading: l(
      'Pressure tells you how concentrated a push is. Push on a small area and you get a high pressure; let that pressure act on a big area and you get a big force back, because F = P × A. The price is distance: the big piston moves much less than the small one.',
      'La presión dice qué tan concentrado está un empuje. Empuja sobre un área chica y consigues mucha presión; deja que esa presión actúe sobre un área grande y recuperas una fuerza grande, porque F = P × A. El precio es la distancia: el pistón grande se mueve mucho menos que el chico.',
    ),
  },
};

export default content;
