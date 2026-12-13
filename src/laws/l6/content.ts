import { l, num, tr } from '../../core/i18n';
import type { LawContent } from '../../core/types';
import { diagram, sliderVisual } from '../common';

/** A jackscrew: a motor turns the screw, the nut rides up and down and tilts the tail. */
const jackSvg = (en: boolean) => {
  const threads = Array.from({ length: 14 }, (_, i) => `<line x1="100" y1="${54 + i * 9}" x2="120" y2="${60 + i * 9}" stroke="#5e6772" stroke-width="2"/>`).join('');
  return `<svg viewBox="0 0 320 200" role="img" aria-label="${en ? 'Jackscrew turning in a fixed nut and tilting the tail wing' : 'Tornillo sinfín girando en una tuerca fija e inclinando el ala de la cola'}">
  <defs><marker id="ar6" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#ffc21a"/></marker></defs>
  <path d="M8 196 L8 92 L40 70 L62 70 L62 196 Z" fill="#2b3240"/>
  <text x="35" y="186" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'tail fin' : 'deriva'}</text>
  <rect x="62" y="128" width="26" height="8" fill="#6c7787"/>
  <rect x="100" y="50" width="20" height="132" rx="3" fill="#c7ced6"/>
  ${threads}
  <rect x="86" y="120" width="48" height="26" rx="4" fill="#d9a441"/>
  <text x="142" y="131" fill="#d9a441" font-size="12" font-weight="700">${en ? 'nut' : 'tuerca'}</text>
  <text x="142" y="145" fill="#d9a441" font-size="11">${en ? '(fixed)' : '(fija)'}</text>
  <rect x="88" y="28" width="44" height="22" rx="4" fill="#3b424b"/>
  <text x="84" y="43" text-anchor="end" fill="#9ba7b6" font-size="11">${en ? 'motor' : 'motor'}</text>
  <path d="M96 22 a14 6 0 1 0 26 0" fill="none" stroke="#ffc21a" stroke-width="2.5" marker-end="url(#ar6)"/>
  <path d="M132 32 L306 14 L306 28 L132 48 Z" fill="#3fa7ff"/>
  <circle cx="284" cy="21" r="5" fill="#edf1f6"/>
  <text x="236" y="52" text-anchor="middle" fill="#3fa7ff" font-size="12" font-weight="700">${en ? 'tail wing' : 'ala de la cola'}</text>
  <path d="M214 118 v-24" stroke="#ffc21a" stroke-width="2.5" marker-end="url(#ar6)"/>
  <path d="M214 148 v24" stroke="#ffc21a" stroke-width="2.5" marker-end="url(#ar6)"/>
  <text x="226" y="128" fill="#ffc21a" font-size="11">${en ? 'screw climbs' : 'el tornillo'}</text>
  <text x="226" y="142" fill="#ffc21a" font-size="11">${en ? 'or sinks' : 'sube o baja'}</text>
  <text x="150" y="76" fill="#edf1f6" font-size="12" font-weight="700">${en ? 'friction in the thread' : 'la fricción en la rosca'}</text>
  <text x="150" y="91" fill="#edf1f6" font-size="12" font-weight="700">${en ? 'holds it in place' : 'lo mantiene en su sitio'}</text>
</svg>`;
};

/** Friction both ways: fight it in bearings, use it in bolts and brakes. */
const bothSvg = (en: boolean) => {
  const balls = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return `<circle cx="${(80 + Math.cos(a) * 31).toFixed(1)}" cy="${(80 + Math.sin(a) * 31).toFixed(1)}" r="8" fill="#c7ced6"/>`;
  }).join('');
  return `<svg viewBox="0 0 320 190" role="img" aria-label="${en ? 'Bearing and brake' : 'Rodamiento y freno'}">
  <circle cx="80" cy="80" r="44" fill="none" stroke="#5e6772" stroke-width="7"/>
  <circle cx="80" cy="80" r="19" fill="none" stroke="#5e6772" stroke-width="7"/>
  ${balls}
  <path d="M128 40 q6 10 0 16 q-6 -6 0 -16 Z" fill="#ffc21a"/>
  <text x="80" y="148" text-anchor="middle" fill="#3ddc84" font-size="14" font-weight="800">${en ? 'FIGHT IT' : 'COMBÁTELA'}</text>
  <text x="80" y="166" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'where things move:' : 'donde algo se mueve:'}</text>
  <text x="80" y="181" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'oil, grease, rolling balls' : 'aceite, grasa, bolas'}</text>
  <circle cx="232" cy="78" r="44" fill="#2a2f37" stroke="#9ba7b6" stroke-width="5"/>
  <circle cx="232" cy="78" r="12" fill="#5e6772"/>
  <rect x="262" y="52" width="14" height="52" rx="3" fill="#ff7a1a"/>
  <path d="M290 66 q8 -10 0 -20" stroke="#ff4d4d" stroke-width="3" fill="none"/>
  <path d="M302 70 q8 -10 0 -20" stroke="#ffc21a" stroke-width="3" fill="none"/>
  <text x="240" y="148" text-anchor="middle" fill="#ff7a1a" font-size="14" font-weight="800">${en ? 'USE IT' : 'ÚSALA'}</text>
  <text x="240" y="166" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'where things must hold:' : 'donde algo debe sujetar:'}</text>
  <text x="240" y="181" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'brakes, bolts, belts' : 'frenos, tornillos, correas'}</text>
</svg>`;
};

const SURF = [
  { mu: 0.03, en: 'ice on steel', es: 'hielo sobre acero' },
  { mu: 0.12, en: 'oiled steel', es: 'acero aceitado' },
  { mu: 0.4, en: 'wood on wood', es: 'madera sobre madera' },
  { mu: 0.6, en: 'dry steel', es: 'acero seco' },
  { mu: 0.8, en: 'rubber on asphalt', es: 'goma sobre asfalto' },
];
const N10 = 98; // N: a 10 kg block

const content: LawContent = {
  storyTitle: l('The jackscrew', 'El tornillo sinfín'),
  storyWhere: l('Alaska Airlines Flight 261, 2000', 'Vuelo 261 de Alaska Airlines, 2000'),
  story: [
    {
      kind: 'text',
      kicker: l('Off California, 31 January 2000', 'Frente a California, 31 de enero de 2000'),
      title: l('The tail that wouldn’t move', 'La cola que no se movía'),
      body: l(
        'Alaska Airlines Flight 261 was flying from Puerto Vallarta, Mexico, to San Francisco when the mechanism that tilts the small wing on its tail jammed. That little wing keeps the nose at the right angle. The pilots fought the problem for at least half an hour and turned towards Los Angeles to land. Then something inside the tail gave way, and the plane dived into the Pacific Ocean. All 88 people on board died.',
        'El vuelo 261 de Alaska Airlines iba de Puerto Vallarta, en México, a San Francisco cuando se trabó el mecanismo que inclina el ala pequeña de su cola. Esa ala pequeña mantiene la nariz en el ángulo correcto. Los pilotos lucharon con el problema al menos media hora y pusieron rumbo a Los Ángeles para aterrizar. Entonces algo cedió dentro de la cola, y el avión cayó en picada al océano Pacífico. Murieron las 88 personas a bordo.',
      ),
    },
    diagram(
      {
        kicker: l('How the tail moves', 'Cómo se mueve la cola'),
        title: l('A screw and a nut', 'Un tornillo y una tuerca'),
        caption: l(
          'A motor turns a long steel screw, the jackscrew, inside a nut made of a softer metal. The nut is fixed, so as the screw turns, it climbs or sinks and tilts the tail wing. The air pushes hard on that wing, but the screw doesn’t slip back, because friction in the thread holds it. Here, friction is the tool.',
          'Un motor hace girar un largo tornillo de acero, el tornillo sinfín, dentro de una tuerca de un metal más blando. La tuerca está fija, así que al girar el tornillo sube o baja e inclina el ala de la cola. El aire empuja con fuerza esa ala, pero el tornillo no se devuelve, porque la fricción en la rosca lo sujeta. Aquí la fricción es la herramienta.',
        ),
      },
      jackSvg,
    ),
    {
      kind: 'stat',
      kicker: l('Before the last flight', 'Antes del último vuelo'),
      stat: '90%',
      statUnit: l('of the nut’s thread gone', 'de la rosca de la tuerca, perdida'),
      body: l(
        'The same thread also slides every time the tail moves, so it has to be greased; otherwise metal rubs on metal and wears away. Alaska greased it every 2,500 flight hours, about every eight months, while some airlines did it every 500 hours. By the day of the crash, about 90% of the nut’s thread was already gone.',
        'Esa misma rosca también se desliza cada vez que la cola se mueve, así que hay que engrasarla; si no, el metal roza contra el metal y se gasta. Alaska la engrasaba cada 2500 horas de vuelo, unos ocho meses, mientras algunas aerolíneas lo hacían cada 500 horas. El día del accidente, cerca del 90 % de la rosca de la tuerca ya no estaba.',
      ),
    },
    {
      kind: 'text',
      kicker: l('On the sea floor', 'En el fondo del mar'),
      title: l('A spiral of metal', 'Una espiral de metal'),
      body: l(
        'Investigators raised the jackscrew from the sea floor. Wrapped around it like a coiled wire was the thread of the nut, worn thin and finally stripped off. There was no working grease left on it. Friction had done two jobs: holding the tail, and slowly eating the part that held it.',
        'Los investigadores sacaron el tornillo sinfín del fondo del mar. Enrollada a su alrededor como un alambre en espiral estaba la rosca de la tuerca, gastada hasta quedar fina y finalmente arrancada. No le quedaba grasa que sirviera. La fricción había hecho dos trabajos: sujetar la cola y, poco a poco, comerse la pieza que la sujetaba.',
      ),
    },
    diagram(
      {
        kicker: l('The idea', 'La idea'),
        title: l('Enemy and tool', 'Enemiga y herramienta'),
        caption: l(
          'Wherever parts slide, friction turns motion into heat and wear, so we fight it with oil, grease and rolling balls. But friction is also what keeps a bolt tight, stops a car and lets a belt drive a wheel. The jackscrew needed both at once: grip in the thread, and grease so that the grip didn’t wear it away.',
          'Donde las piezas se deslizan, la fricción convierte el movimiento en calor y desgaste, así que la combatimos con aceite, grasa y bolas que ruedan. Pero la fricción también mantiene apretado un tornillo, detiene un auto y deja que una correa mueva una rueda. El tornillo sinfín necesitaba las dos cosas a la vez: agarre en la rosca, y grasa para que ese agarre no la gastara.',
        ),
      },
      bothSvg,
    ),
    {
      kind: 'law',
      body: l(
        'Friction is the force that resists sliding. Where parts move against each other, it wastes energy as heat and wears them away, so fight it with lubricant and bearings. Where parts must hold, it’s the hero: bolts, brakes and belts all work by friction. For every contact, ask which one you want: slide or grip?',
        'La fricción es la fuerza que se opone al deslizamiento. Donde las piezas se mueven una contra otra, desperdicia energía en calor y las desgasta, así que combátela con lubricante y rodamientos. Donde las piezas deben sujetar, es la heroína: tornillos, frenos y correas funcionan por fricción. En cada contacto, pregúntate qué quieres: ¿que deslice o que agarre?',
      ),
    },
  ],
  quiz: [
    {
      id: 'l6q1',
      q: l('What actually keeps a tightened bolt from coming loose?', '¿Qué es lo que realmente evita que un tornillo apretado se afloje?'),
      options: [
        l('Friction in the threads and under the head', 'La fricción en la rosca y bajo la cabeza'),
        l('Magnetism between the steel parts', 'El magnetismo entre las piezas de acero'),
        l('The paint on the threads', 'La pintura de la rosca'),
        l('Air pressure', 'La presión del aire'),
      ],
      answer: 0,
      explain: l(
        'A tight bolt is a stretched spring that squeezes the parts together, and friction in the thread and under the head stops it from unscrewing itself.',
        'Un tornillo apretado es un resorte estirado que aprieta las piezas, y la fricción en la rosca y bajo la cabeza evita que se desenrosque solo.',
      ),
    },
    {
      id: 'l6q2',
      q: l('You push a heavy crate across the floor. Which change halves the friction?', 'Empujas un cajón pesado por el suelo. ¿Qué cambio reduce la fricción a la mitad?'),
      options: [
        l('Take out half of what’s inside', 'Sacar la mitad de lo que tiene adentro'),
        l('Turn it onto a smaller side', 'Apoyarlo sobre una cara más chica'),
        l('Push it faster', 'Empujarlo más rápido'),
        l('Push it from lower down', 'Empujarlo desde más abajo'),
      ],
      answer: 0,
      explain: l(
        'Friction = μ × the force pressing the surfaces together. Half the weight, half the friction. Surprisingly, the size of the contact area hardly matters.',
        'Fricción = μ × la fuerza que aprieta las superficies. La mitad del peso, la mitad de la fricción. Sorprendentemente, el tamaño del área de contacto casi no importa.',
      ),
    },
    {
      id: 'l6q3',
      q: l('Which of these parts needs MORE friction, not less?', '¿Cuál de estas piezas necesita MÁS fricción, no menos?'),
      options: [
        l('A brake pad against its disc', 'Una pastilla de freno contra su disco'),
        l('A wheel bearing', 'Un rodamiento de rueda'),
        l('A sliding door’s track', 'El riel de una puerta corrediza'),
        l('A piston in its cylinder', 'Un pistón en su cilindro'),
      ],
      answer: 0,
      explain: l(
        'Brakes work by friction: it turns motion into heat. Everywhere parts should move freely, we fight friction with oil, grease and bearings.',
        'Los frenos funcionan por fricción: convierte el movimiento en calor. Donde las piezas deben moverse libres, la combatimos con aceite, grasa y rodamientos.',
      ),
    },
  ],
  sources: [
    { kind: 'story', title: 'Aircraft Accident Report NTSB/AAR-02/01: Alaska Airlines Flight 261 (archived copy)', site: 'National Transportation Safety Board', url: 'https://webarchive.library.unt.edu/eot2008/20090118102036/http://ntsb.gov/publictn/2002/AAR0201.htm' },
    { kind: 'story', title: 'Alaska Airlines Flight 261', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Alaska_Airlines_Flight_261' },
    { kind: 'story', title: 'Many airlines lubricated jackscrews more often than Alaska', site: 'The Seattle Times', url: 'https://archive.seattletimes.com/archive/20000220/4005839/many-airlines-lubricated-jackscrews-more-often-than-alaska' },
    { kind: 'story', title: 'Lack of grease caused plane crash', site: 'CBS News', url: 'https://www.cbsnews.com/news/lack-of-grease-caused-plane-crash/' },
    { kind: 'science', title: '5.1 Friction', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/5-1-friction' },
    { kind: 'science', title: 'Leadscrew (self-locking screws)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Leadscrew' },
    { kind: 'science', title: 'Rolling-element bearing', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Rolling-element_bearing' },
    { kind: 'science', title: 'Belt (mechanical)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Belt_(mechanical)' },
  ],
  formula: {
    visual: (host) =>
      sliderVisual(host, {
        min: 0,
        max: 4,
        step: 1,
        value: 2,
        aria: l('Surface', 'Superficie'),
        viewBox: '0 0 320 200',
        draw: (i, en) => {
          const s = SURF[i];
          const f = s.mu * N10;
          const len = 14 + f * 1.15;
          const bump = 1 + s.mu * 7;
          let ground = 'M10 150';
          for (let x = 10; x <= 310; x += 10) ground += ` L${x + 5} ${150 - bump} L${x + 10} 150`;
          return `
          <path d="${ground} L310 166 L10 166 Z" fill="#3b424b"/>
          <rect x="118" y="94" width="84" height="56" rx="4" fill="#c4945a"/>
          <text x="160" y="127" text-anchor="middle" fill="#2a1e10" font-size="13" font-weight="800">10 kg</text>
          <path d="M160 60 v28" stroke="#3fa7ff" stroke-width="4"/><path d="M152 82 L160 94 L168 82 Z" fill="#3fa7ff"/>
          <text x="172" y="72" fill="#3fa7ff" font-size="12" font-weight="700">N = ${N10} N</text>
          <path d="M${116 - len} 110 H104" stroke="#edf1f6" stroke-width="4"/><path d="M104 102 L116 110 L104 118 Z" fill="#edf1f6"/>
          <text x="${112 - len}" y="98" fill="#edf1f6" font-size="11">${en ? 'push' : 'empuje'}</text>
          <path d="M116 140 H${128 - len}" stroke="#ff7a1a" stroke-width="4"/><path d="M${128 - len} 132 L${116 - len} 140 L${128 - len} 148 Z" fill="#ff7a1a"/>
          <text x="160" y="186" text-anchor="middle" fill="#9ba7b6" font-size="12">${en ? s.en : s.es} · μ = ${num(s.mu, 2)}</text>
          <text x="14" y="30" fill="#ff7a1a" font-size="16" font-weight="800">${en ? 'friction' : 'fricción'} ${num(f)} N</text>
          <text x="14" y="48" fill="#9ba7b6" font-size="11">${en ? 'the push needed to slide it = the friction' : 'el empuje para deslizarlo = la fricción'}</text>`;
        },
        caption: (i) => {
          const s = SURF[i];
          return tr(
            l(
              `${s.en[0].toUpperCase() + s.en.slice(1)}: μ = ${num(s.mu, 2)}. Pressed down with ${N10} N, it grips back with ${num(s.mu * N10)} N. Press harder, or use a grippier pair, and friction grows in step.`,
              `${s.es[0].toUpperCase() + s.es.slice(1)}: μ = ${num(s.mu, 2)}. Apretado con ${N10} N, agarra con ${num(s.mu * N10)} N. Aprieta más, o usa un par más agarrador, y la fricción crece en proporción.`,
            ),
          );
        },
      }),
    expr: '<b class="sym" style="color:var(--accent)">F</b> = <b class="sym c4">μ</b> × <b class="sym c1">N</b>',
    legend: [
      { sym: 'F', text: l('friction force, in newtons: the most grip the surfaces can give before sliding.', 'fuerza de fricción, en newtons: el máximo agarre antes de deslizar.'), color: 'var(--accent)' },
      { sym: 'μ', text: l('“mu”, how grippy the pair of surfaces is: ice 0.03, wood 0.4, rubber on asphalt 0.8.', '“mu”, qué tan agarrador es el par de superficies: hielo 0,03, madera 0,4, goma sobre asfalto 0,8.'), color: 'var(--green)' },
      { sym: 'N', text: l('the force pressing the surfaces together, in newtons.', 'la fuerza que aprieta las superficies entre sí, en newtons.'), color: 'var(--blue)' },
    ],
    reading: l(
      'The most grip two surfaces can give depends on just two things: how hard they are pressed together (N) and how grippy that pair of materials is (μ). So to make things slide, lower μ with oil or grease; to make them hold, raise N by clamping them harder.',
      'El máximo agarre que dan dos superficies depende solo de dos cosas: cuánto se aprietan entre sí (N) y qué tan agarrador es ese par de materiales (μ). Así que, para que algo deslice, baja μ con aceite o grasa; para que sujete, sube N apretando más.',
    ),
  },
};

export default content;
