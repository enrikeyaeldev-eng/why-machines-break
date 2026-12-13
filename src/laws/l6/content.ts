import { l, num, tr } from '../../core/i18n';
import type { LawContent } from '../../core/types';
import { diagram, sliderVisual } from '../common';

/** A jackscrew: a motor turns the screw, the nut rides up and down and tilts the tail. */
const jackSvg = (en: boolean) => {
  const threads = Array.from({ length: 14 }, (_, i) => `<line x1="92" y1="${44 + i * 9}" x2="112" y2="${50 + i * 9}" stroke="#5e6772" stroke-width="2"/>`).join('');
  return `<svg viewBox="0 0 320 200" role="img" aria-label="${en ? 'Jackscrew moving the tail' : 'Tornillo sinfín moviendo la cola'}">
  <defs><marker id="ar6" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#ffc21a"/></marker></defs>
  <rect x="92" y="40" width="20" height="132" rx="3" fill="#c7ced6"/>
  ${threads}
  <rect x="78" y="84" width="48" height="26" rx="4" fill="#d9a441"/>
  <text x="70" y="101" text-anchor="end" fill="#d9a441" font-size="12" font-weight="700">${en ? 'nut' : 'tuerca'}</text>
  <rect x="80" y="172" width="44" height="22" rx="4" fill="#3b424b"/>
  <text x="70" y="188" text-anchor="end" fill="#9ba7b6" font-size="11">${en ? 'motor' : 'motor'}</text>
  <path d="M136 186 a10 6 0 1 0 -4 -10" fill="none" stroke="#ffc21a" stroke-width="2.5" marker-end="url(#ar6)"/>
  <line x1="126" y1="97" x2="214" y2="72" stroke="#9ba7b6" stroke-width="3"/>
  <path d="M200 66 L304 44 L304 58 L206 84 Z" fill="#3fa7ff"/>
  <circle cx="214" cy="74" r="5" fill="#edf1f6"/>
  <text x="256" y="92" text-anchor="middle" fill="#3fa7ff" font-size="12" font-weight="700">${en ? 'tail' : 'cola'}</text>
  <path d="M148 60 v-26" stroke="#ffc21a" stroke-width="2.5" marker-end="url(#ar6)"/>
  <path d="M148 128 v26" stroke="#ffc21a" stroke-width="2.5" marker-end="url(#ar6)"/>
  <text x="160" y="140" fill="#ffc21a" font-size="11">${en ? 'nut climbs' : 'la tuerca'}</text>
  <text x="160" y="154" fill="#ffc21a" font-size="11">${en ? 'the thread' : 'sube por la rosca'}</text>
  <text x="160" y="28" fill="#edf1f6" font-size="12" font-weight="700">${en ? 'friction holds it there' : 'la fricción la mantiene ahí'}</text>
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
      kicker: l('Pacific Ocean, 31 January 2000', 'Océano Pacífico, 31 de enero de 2000'),
      title: l('A tail that wouldn’t move', 'Una cola que no se movía'),
      body: l(
        'Alaska Airlines Flight 261 was flying from Mexico to San Francisco when the part that tilts its tail jammed. Hours later, near Los Angeles, the crew tried to free it. Something inside gave way, and the airliner dived into the sea. All 88 people on board died.',
        'El vuelo 261 de Alaska Airlines iba de México a San Francisco cuando se trabó la pieza que inclina su cola. Horas después, cerca de Los Ángeles, la tripulación intentó liberarla. Algo cedió por dentro y el avión cayó en picada al mar. Murieron las 88 personas a bordo.',
      ),
    },
    diagram(
      {
        kicker: l('How the tail moves', 'Cómo se mueve la cola'),
        title: l('A screw and a nut', 'Un tornillo y una tuerca'),
        caption: l(
          'A motor turns a long screw, the jackscrew. A nut rides up and down it and tilts the tail. Friction in the thread is what keeps the nut from sliding back down under the huge air load: the screw holds because it grips.',
          'Un motor hace girar un tornillo largo, el tornillo sinfín. Una tuerca sube y baja por él e inclina la cola. La fricción en la rosca es lo que impide que la tuerca se deslice hacia abajo con la enorme carga del aire: el tornillo sujeta porque agarra.',
        ),
      },
      jackSvg,
    ),
    {
      kind: 'stat',
      kicker: l('Between greasings', 'Entre un engrase y otro'),
      stat: '8',
      statUnit: l('months', 'meses'),
      body: l(
        'But the same thread also slides every time the tail moves, so it must be greased. Over the years the time between greasings had been stretched to about 8 months. Without enough grease, metal rubbed on metal, and friction wore the nut’s thread away a little on every flight.',
        'Pero esa misma rosca también se desliza cada vez que la cola se mueve, así que hay que engrasarla. Con los años, el tiempo entre engrases se había estirado a unos 8 meses. Sin grasa suficiente, el metal rozaba contra el metal y la fricción gastaba la rosca de la tuerca un poco en cada vuelo.',
      ),
    },
    {
      kind: 'text',
      kicker: l('The wreckage', 'Los restos'),
      title: l('A spiral of metal', 'Una espiral de metal'),
      body: l(
        'Investigators raised the jackscrew from the sea floor. Wrapped around it, like a metal spring, was the thread of the nut: worn thin and torn off. There was almost no grease left on it.',
        'Los investigadores sacaron el tornillo sinfín del fondo del mar. Enrollada a su alrededor, como un resorte de metal, estaba la rosca de la tuerca: gastada y arrancada. Casi no le quedaba grasa.',
      ),
    },
    diagram(
      {
        kicker: l('The idea', 'La idea'),
        title: l('Enemy and tool', 'Enemiga y herramienta'),
        caption: l(
          'Wherever things slide, friction turns motion into heat and wear, so we fight it with oil, grease and rolling balls. But friction is also what holds a bolt tight, stops a car and drives a belt. The jackscrew needed both: grip in the thread, and grease so the grip didn’t eat it.',
          'Donde algo se desliza, la fricción convierte el movimiento en calor y desgaste, así que la combatimos con aceite, grasa y bolas que ruedan. Pero la fricción también es lo que mantiene apretado un tornillo, detiene un auto y mueve una correa. El tornillo sinfín necesitaba las dos: agarre en la rosca, y grasa para que ese agarre no se la comiera.',
        ),
      },
      bothSvg,
    ),
    {
      kind: 'law',
      body: l(
        'Friction is the force that resists sliding. Where parts move, it eats energy and wears them away: fight it with lubricant and bearings. Where parts must hold, it’s the hero: bolts, brakes and belts all work by friction. Know which one you want.',
        'La fricción es la fuerza que se opone al deslizamiento. Donde las piezas se mueven, se come la energía y las desgasta: combátela con lubricante y rodamientos. Donde las piezas deben sujetar, es la heroína: tornillos, frenos y correas funcionan por fricción. Sabe cuál quieres.',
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
      'Grip comes from two things only: how hard the surfaces are pressed together, and how grippy the pair is. Oil lowers μ where you want things to slide; clamping harder raises N where you want them to hold.',
      'El agarre depende solo de dos cosas: cuánto se aprietan las superficies y qué tan agarrador es el par. El aceite baja μ donde quieres que algo deslice; apretar más sube N donde quieres que sujete.',
    ),
  },
};

export default content;
