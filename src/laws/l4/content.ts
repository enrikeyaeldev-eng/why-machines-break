import { l, num, tr } from '../../core/i18n';
import type { LawContent } from '../../core/types';
import { diagram, sliderVisual } from '../common';

/** The design change: one long rod vs two short rods. */
const rodsSvg = (en: boolean) => {
  const walk = (x: number, y: number) => `<rect x="${x}" y="${y}" width="90" height="12" rx="2" fill="#6c7787"/>`;
  const nut = (x: number, y: number, c: string) => `<rect x="${x - 7}" y="${y}" width="14" height="7" rx="1.5" fill="${c}"/>`;
  return `<svg viewBox="0 0 320 210" role="img" aria-label="${en ? 'Hanger rod design change' : 'Cambio en el diseño de las varillas'}">
  <rect x="0" y="24" width="320" height="8" fill="#3b424b"/>
  <text x="80" y="15" text-anchor="middle" fill="#9ba7b6" font-size="11" font-weight="700" letter-spacing="1.2">${en ? 'AS DESIGNED' : 'COMO SE DISEÑÓ'}</text>
  <line x1="80" y1="32" x2="80" y2="176" stroke="#c7ced6" stroke-width="3"/>
  ${walk(35, 72)}${nut(80, 84, '#3fa7ff')}
  ${walk(35, 150)}${nut(80, 162, '#3fa7ff')}
  <text x="80" y="200" text-anchor="middle" fill="#3fa7ff" font-size="11" font-weight="700">${en ? 'each nut: 1 walkway' : 'cada tuerca: 1 pasarela'}</text>
  <text x="240" y="15" text-anchor="middle" fill="#9ba7b6" font-size="11" font-weight="700" letter-spacing="1.2">${en ? 'AS BUILT' : 'COMO SE CONSTRUYÓ'}</text>
  <line x1="232" y1="32" x2="232" y2="92" stroke="#c7ced6" stroke-width="3"/>
  <line x1="248" y1="72" x2="248" y2="176" stroke="#c7ced6" stroke-width="3"/>
  ${walk(195, 72)}${nut(232, 84, '#ff4d4d')}
  ${walk(195, 150)}${nut(248, 162, '#3fa7ff')}
  <path d="M232 84 l-10 -8 M232 84 l10 -8" stroke="#ff4d4d" stroke-width="2"/>
  <text x="240" y="200" text-anchor="middle" fill="#ff4d4d" font-size="11" font-weight="700">${en ? 'top nut: 2 walkways' : 'tuerca de arriba: 2 pasarelas'}</text>
</svg>`;
};

/** Same force, different area. */
const areaSvg = (en: boolean) => `<svg viewBox="0 0 320 170" role="img" aria-label="${en ? 'Force over area' : 'Fuerza sobre área'}">
  <path d="M70 22 v34" stroke="#3fa7ff" stroke-width="4"/><path d="M62 50 L70 62 L78 50 Z" fill="#3fa7ff"/>
  <rect x="64" y="64" width="12" height="10" fill="#ff4d4d"/>
  <rect x="20" y="74" width="100" height="40" fill="#3b424b"/>
  <path d="M64 74 q6 12 12 0" fill="#ff4d4d" opacity=".9"/>
  <text x="70" y="136" text-anchor="middle" fill="#ff4d4d" font-size="13" font-weight="800">${en ? 'small area' : 'área chica'}</text>
  <text x="70" y="154" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'high stress: it digs in' : 'mucho esfuerzo: se clava'}</text>
  <path d="M250 22 v34" stroke="#3fa7ff" stroke-width="4"/><path d="M242 50 L250 62 L258 50 Z" fill="#3fa7ff"/>
  <rect x="205" y="64" width="90" height="10" fill="#3ddc84"/>
  <rect x="200" y="74" width="100" height="40" fill="#3b424b"/>
  <text x="250" y="136" text-anchor="middle" fill="#3ddc84" font-size="13" font-weight="800">${en ? 'big area' : 'área grande'}</text>
  <text x="250" y="154" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'low stress: it holds' : 'poco esfuerzo: aguanta'}</text>
  <text x="160" y="20" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'same force' : 'misma fuerza'}</text>
</svg>`;

const PERSON = 687; // N, a 70 kg person

const content: LawContent = {
  storyTitle: l('The walkways', 'Las pasarelas'),
  storyWhere: l('Hyatt Regency, Kansas City, 1981', 'Hotel Hyatt Regency, Kansas City, 1981'),
  story: [
    {
      kind: 'text',
      kicker: l('Kansas City, 17 July 1981', 'Kansas City, 17 de julio de 1981'),
      title: l('A dance in the atrium', 'Un baile en el atrio'),
      body: l(
        'About 1,600 people crowd the new hotel’s atrium for a Friday tea dance. Dozens more watch from walkways that hang from the ceiling on steel rods, four floors up and two floors up.',
        'Unas 1600 personas llenan el atrio del hotel nuevo para un baile de viernes. Decenas más miran desde pasarelas que cuelgan del techo con varillas de acero, en el cuarto y en el segundo piso.',
      ),
    },
    diagram(
      {
        kicker: l('A small change on a drawing', 'Un pequeño cambio en un plano'),
        title: l('Twice the load on one nut', 'El doble de carga en una tuerca'),
        caption: l(
          'The design hung both walkways from one long rod. Long rods were awkward to fit, so the builder used two short ones: the upper walkway now hung from the ceiling and the lower one hung from the upper one. The nut under the upper walkway now carried both.',
          'El diseño colgaba ambas pasarelas de una varilla larga. Era incómoda de montar, así que el constructor usó dos cortas: la pasarela de arriba colgaba del techo y la de abajo, de la de arriba. La tuerca bajo la pasarela de arriba ahora cargaba las dos.',
        ),
      },
      rodsSvg,
    ),
    {
      kind: 'text',
      kicker: l('Nothing is rigid', 'Nada es rígido'),
      title: l('The edge bends', 'El borde se dobla'),
      body: l(
        'The upper walkway rested on its nut through a beam made of two thin steel channels. Under double the load, their thin edges slowly bent, like the lid of a cardboard box, and the nut began to pull through.',
        'La pasarela de arriba se apoyaba en su tuerca a través de una viga hecha con dos perfiles finos de acero. Con el doble de carga, sus bordes delgados se fueron doblando, como la tapa de una caja de cartón, y la tuerca empezó a atravesarla.',
      ),
    },
    {
      kind: 'stat',
      kicker: l('7:05 pm', '19:05'),
      stat: '114',
      statUnit: l('people killed', 'personas muertas'),
      body: l(
        'The connection let go. Both walkways fell into the crowd; more than 200 more were injured. Investigators found the original design was already too weak, and the change had doubled the load.',
        'La unión cedió. Ambas pasarelas cayeron sobre la gente; más de 200 resultaron heridas. Los investigadores vieron que el diseño original ya era débil, y el cambio había duplicado la carga.',
      ),
    },
    diagram(
      {
        kicker: l('The idea', 'La idea'),
        title: l('Force over area', 'Fuerza sobre área'),
        caption: l(
          'What breaks things is stress: force divided by the area that carries it. The rod’s whole load pressed through one small nut onto a thin edge. Big force, small area, huge stress.',
          'Lo que rompe las cosas es el esfuerzo: la fuerza dividida por el área que la soporta. Toda la carga de la varilla apretaba a través de una tuerca pequeña sobre un borde delgado. Fuerza grande, área chica, esfuerzo enorme.',
        ),
      },
      areaSvg,
    ),
    {
      kind: 'law',
      body: l(
        'Everything bends. Every part is a spring: load it and it gives a little. Stress (force ÷ area) tells you how close it is to failing; shape tells you how much it bends. Spread loads over more area, and put material where it works hardest.',
        'Todo se dobla. Cada pieza es un resorte: cárgala y cede un poco. El esfuerzo (fuerza ÷ área) dice cuán cerca está de fallar; la forma dice cuánto se dobla. Reparte las cargas en más área y pon el material donde más trabaja.',
      ),
    },
  ],
  quiz: [
    {
      id: 'l4q1',
      q: l('A wooden plank sags when you stand on it. Using the same plank, which change makes it stiffest?', 'Un tablón se hunde cuando te paras encima. Con el mismo tablón, ¿qué cambio lo hace más rígido?'),
      options: [
        l('Turn it on its edge', 'Ponerlo de canto'),
        l('Turn it upside down', 'Darlo vuelta'),
        l('Paint it', 'Pintarlo'),
        l('Move the supports further apart', 'Separar más los apoyos'),
      ],
      answer: 0,
      explain: l(
        'Stiffness grows with depth × depth × depth. A 50 × 200 mm plank on edge is 16 times stiffer than the same plank laid flat.',
        'La rigidez crece con la altura × altura × altura. Un tablón de 50 × 200 mm de canto es 16 veces más rígido que el mismo tablón acostado.',
      ),
    },
    {
      id: 'l4q2',
      q: l('The same 1,000 N presses through a 1 cm² pad, then through a 10 cm² pad. The stress in the material…', 'Los mismos 1000 N aprietan a través de una base de 1 cm² y luego de una de 10 cm². El esfuerzo en el material…'),
      options: [
        l('is 10× lower with the bigger pad', 'es 10 veces menor con la base grande'),
        l('is the same: the force is the same', 'es el mismo: la fuerza es la misma'),
        l('is 10× higher with the bigger pad', 'es 10 veces mayor con la base grande'),
        l('depends only on the material', 'depende solo del material'),
      ],
      answer: 0,
      explain: l('Stress = force ÷ area. Ten times the area, a tenth of the stress. That’s why washers exist.', 'Esfuerzo = fuerza ÷ área. Diez veces el área, una décima del esfuerzo. Por eso existen las arandelas.'),
    },
    {
      id: 'l4q3',
      q: l('Why are steel beams shaped like an I?', '¿Por qué las vigas de acero tienen forma de I?'),
      options: [
        l('The material sits far from the middle, where bending stress is biggest', 'El material está lejos del centro, donde el esfuerzo de flexión es mayor'),
        l('It is the cheapest shape to make', 'Es la forma más barata de fabricar'),
        l('So they stack neatly', 'Para que se apilen bien'),
        l('The middle would rust', 'El centro se oxidaría'),
      ],
      answer: 0,
      explain: l(
        'In a bent beam the top is squeezed and the bottom is stretched; the middle barely works. The I puts most of its steel in the top and bottom flanges.',
        'En una viga que se dobla, arriba se comprime y abajo se estira; el centro casi no trabaja. La I pone casi todo su acero en las alas de arriba y de abajo.',
      ),
    },
  ],
  formula: {
    visual: (host) =>
      sliderVisual(host, {
        min: 0,
        max: 100,
        step: 1,
        value: 45,
        aria: l('Contact area', 'Área de contacto'),
        viewBox: '0 0 320 200',
        draw: (v, en) => {
          const area = Math.pow(10, (v / 100) * 3.3); // 1 … 2000 cm²
          const w = 8 + Math.sqrt(area) * 5.2;
          const stressKPa = (PERSON / (area * 1e-4)) / 1000;
          const t = Math.min(1, Math.log10(stressKPa) / Math.log10(7000));
          const col = `hsl(${Math.round(130 - t * 130)} 85% 55%)`;
          const label = area < 3 ? (en ? 'stiletto heel' : 'tacón de aguja') : area < 400 ? (en ? 'trainer' : 'zapatilla') : en ? 'snowshoe' : 'raqueta de nieve';
          return `
          <circle cx="160" cy="36" r="13" fill="#9ba7b6"/>
          <rect x="150" y="52" width="20" height="56" rx="8" fill="#9ba7b6"/>
          <path d="M160 108 v22" stroke="#9ba7b6" stroke-width="8"/>
          <rect x="${160 - w / 2}" y="130" width="${w}" height="8" rx="2" fill="${col}"/>
          <rect x="10" y="138" width="300" height="24" fill="#3b424b"/>
          <rect x="${160 - w / 2}" y="138" width="${w}" height="${4 + t * 20}" fill="${col}" opacity=".75"/>
          <text x="20" y="30" fill="#9ba7b6" font-size="11">${en ? '70 kg = 687 N' : '70 kg = 687 N'}</text>
          <text x="300" y="30" text-anchor="end" fill="${col}" font-size="13" font-weight="800">${label}</text>
          <text x="160" y="184" text-anchor="middle" fill="#edf1f6" font-size="12">${num(area, area < 10 ? 1 : 0)} cm² → ${stressKPa >= 1000 ? `${num(stressKPa / 1000, 1)} MPa` : `${num(stressKPa)} kPa`}</text>`;
        },
        caption: (v) => {
          const area = Math.pow(10, (v / 100) * 3.3);
          const stressKPa = (PERSON / (area * 1e-4)) / 1000;
          return tr(
            l(
              `Same person, ${num(area, area < 10 ? 1 : 0)} cm² of contact: stress ${stressKPa >= 1000 ? `${num(stressKPa / 1000, 1)} MPa` : `${num(stressKPa)} kPa`}. Shrink the area and the stress shoots up.`,
              `La misma persona, ${num(area, area < 10 ? 1 : 0)} cm² de contacto: esfuerzo de ${stressKPa >= 1000 ? `${num(stressKPa / 1000, 1)} MPa` : `${num(stressKPa)} kPa`}. Achica el área y el esfuerzo se dispara.`,
            ),
          );
        },
      }),
    expr: '<b class="sym c2">σ</b> = <b class="sym c1">F</b> ÷ <b class="sym c3">A</b>',
    legend: [
      { sym: 'σ', text: l('stress (sigma), in N/mm² = MPa: how hard the material is being pushed or pulled.', 'esfuerzo (sigma), en N/mm² = MPa: cuánto se empuja o estira el material.'), color: 'var(--accent)' },
      { sym: 'F', text: l('force, in newtons (N).', 'fuerza, en newtons (N).'), color: 'var(--blue)' },
      { sym: 'A', text: l('area that carries it, in mm².', 'área que la soporta, en mm².'), color: 'var(--green)' },
    ],
    reading: l(
      'Same force, smaller area, more stress. Parts fail when stress, not force, gets too high, and every part bends a little under stress.',
      'Misma fuerza, menos área, más esfuerzo. Las piezas fallan cuando el esfuerzo, no la fuerza, es demasiado alto, y toda pieza se dobla un poco bajo esfuerzo.',
    ),
  },
};

export default content;
