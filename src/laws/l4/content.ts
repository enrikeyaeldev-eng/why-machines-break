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
      title: l('A dance under the walkways', 'Un baile bajo las pasarelas'),
      body: l(
        'About 1,600 people filled the atrium of the new Hyatt Regency hotel for a Friday evening tea dance. Above them, three walkways crossed the atrium at the second, third and fourth floors, hanging from the roof on steel rods. Dozens of people stood on them to watch the dancers.',
        'Unas 1600 personas llenaban el atrio del nuevo hotel Hyatt Regency para un baile de viernes por la tarde. Sobre ellas, tres pasarelas cruzaban el atrio en el segundo, el tercer y el cuarto piso, colgadas del techo con varillas de acero. Decenas de personas estaban en ellas mirando el baile.',
      ),
    },
    diagram(
      {
        kicker: l('A change during construction', 'Un cambio durante la obra'),
        title: l('Twice the load on one nut', 'El doble de carga en una tuerca'),
        caption: l(
          'The fourth-floor walkway hung directly above the second-floor one. The design hung both from the same long rods, so each nut held up only its own walkway. Long rods were hard to fit, so two shorter rods were used instead: the top walkway hung from the roof, and the lower walkway hung from the top one. Now the nuts under the top walkway carried both walkways.',
          'La pasarela del cuarto piso colgaba justo encima de la del segundo. El diseño colgaba las dos de las mismas varillas largas, así que cada tuerca sostenía solo su propia pasarela. Las varillas largas eran difíciles de montar, así que se usaron dos varillas más cortas: la pasarela de arriba colgaba del techo y la de abajo colgaba de la de arriba. Ahora las tuercas bajo la pasarela de arriba cargaban con las dos.',
        ),
      },
      rodsSvg,
    ),
    {
      kind: 'text',
      kicker: l('Where it gave way', 'Donde cedió'),
      title: l('The steel bent around the nut', 'El acero se dobló alrededor de la tuerca'),
      body: l(
        'Each of those nuts pressed up on a beam made of two thin steel channels welded together along their edges. Steel always bends a little under load, and under double the load the thin steel around the nut bent out of shape. The weld split open, and the nut and rod pulled right through the beam.',
        'Cada una de esas tuercas apretaba hacia arriba una viga hecha con dos perfiles delgados de acero soldados por los bordes. El acero siempre se dobla un poco con la carga, y con el doble de carga el acero delgado alrededor de la tuerca se deformó. La soldadura se abrió, y la tuerca y la varilla atravesaron la viga.',
      ),
    },
    {
      kind: 'stat',
      kicker: l('7:05 pm', '19:05'),
      stat: '114',
      statUnit: l('people killed', 'personas muertas'),
      body: l(
        'The fourth-floor walkway fell onto the second-floor one, and both fell onto the crowd below. More than 180 people were injured. Investigators found that even the original design was too weak for the building code, and the change had doubled the load on its weakest connection.',
        'La pasarela del cuarto piso cayó sobre la del segundo, y las dos cayeron sobre la gente. Más de 180 personas resultaron heridas. Los investigadores vieron que incluso el diseño original era demasiado débil para el reglamento, y el cambio había duplicado la carga en su unión más débil.',
      ),
    },
    diagram(
      {
        kicker: l('The idea', 'La idea'),
        title: l('Force over area', 'Fuerza sobre área'),
        caption: l(
          'Whether a part breaks depends on its stress: the force on it divided by the area that carries that force. At each connection, the weight of two walkways squeezed through one small nut onto a thin strip of steel. A big force on a small area makes a huge stress.',
          'Que una pieza se rompa depende de su esfuerzo: la fuerza que recibe dividida por el área que la soporta. En cada unión, el peso de dos pasarelas pasaba por una tuerca pequeña hacia una franja delgada de acero. Mucha fuerza sobre poca área da un esfuerzo enorme.',
        ),
      },
      areaSvg,
    ),
    {
      kind: 'law',
      body: l(
        'Nothing is perfectly rigid: every part bends a little under load, like a very stiff spring. How much it bends depends on its shape, which is why a plank standing on its edge is far stiffer than the same plank lying flat. Whether it breaks depends on its stress, force divided by area. So spread loads over more area, and put material where the load is.',
        'Nada es perfectamente rígido: toda pieza se dobla un poco con la carga, como un resorte muy duro. Cuánto se dobla depende de su forma; por eso una tabla de canto es mucho más rígida que la misma tabla acostada. Que se rompa depende de su esfuerzo, fuerza dividida por área. Así que reparte las cargas en más área y pon material donde está la carga.',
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
  sources: [
    { kind: 'story', title: 'Walkway Collapse, Kansas City, Missouri, 1981', site: 'NIST', url: 'https://www.nist.gov/el/walkway-collapse-kansas-city-missouri-1981' },
    { kind: 'story', title: 'Investigation of the Kansas City Hyatt Regency Walkways Collapse (Building Science Series 143)', site: 'National Bureau of Standards', url: 'https://nvlpubs.nist.gov/nistpubs/Legacy/BSS/nbsbuildingscience143.pdf' },
    { kind: 'story', title: 'Hyatt Regency walkway collapse', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Hyatt_Regency_walkway_collapse' },
    { kind: 'story', title: 'Understanding the tragic Hyatt Regency walkway collapse', site: 'Engineers Ireland', url: 'https://www.engineersireland.ie/Engineers-Journal/Civil/understanding-the-tragic-hyatt-regency-walkway-collapse' },
    { kind: 'story', title: 'Hyatt Regency Skywalk Collapse Remembered', site: 'STRUCTURE magazine', url: 'https://www.structuremag.org/article/hyatt-regency-skywalk-collapse-remembered/' },
    { kind: 'science', title: '5.3 Elasticity: Stress and Strain', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/5-3-elasticity-stress-and-strain' },
    { kind: 'science', title: 'Second moment of area (why shape decides stiffness)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Second_moment_of_area' },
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
      'Stress tells you how hard each little bit of the material is working. With the same force, half the area means twice the stress. Parts break when the stress, not the force, gets too high, which is why a thin edge under a small nut can fail under a load that a thick plate would carry easily.',
      'El esfuerzo dice cuánto trabaja cada pedacito del material. Con la misma fuerza, la mitad de área significa el doble de esfuerzo. Las piezas se rompen cuando el esfuerzo, no la fuerza, es demasiado alto; por eso un borde delgado bajo una tuerca pequeña puede fallar con una carga que una placa gruesa aguantaría fácilmente.',
    ),
  },
};

export default content;
