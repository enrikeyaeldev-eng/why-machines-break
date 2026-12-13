import { l, num, tr } from '../../core/i18n';
import type { LawContent } from '../../core/types';
import { diagram, sliderVisual } from '../common';

/** Two objects, same energy: a 0.76 kg block at 870 km/h and a 1-tonne car at 24 km/h. */
const sameEnergySvg = (en: boolean) => `<svg viewBox="0 0 320 190" role="img" aria-label="${en ? 'Foam block and car with equal energy' : 'Bloque de espuma y auto con la misma energía'}">
  <defs><linearGradient id="fl3" x1="0" x2="1"><stop offset="0" stop-color="#ff7a1a" stop-opacity="0"/><stop offset="1" stop-color="#ff7a1a" stop-opacity=".7"/></linearGradient></defs>
  <rect x="18" y="40" width="70" height="8" rx="4" fill="url(#fl3)"/>
  <rect x="88" y="30" width="34" height="26" rx="4" fill="#e8a25a"/>
  <text x="70" y="82" text-anchor="middle" fill="#edf1f6" font-size="13" font-weight="700">0.76 kg</text>
  <text x="70" y="99" text-anchor="middle" fill="#9ba7b6" font-size="12">${en ? 'at 870 km/h' : 'a 870 km/h'}</text>
  <g transform="translate(196 26)">
    <rect x="0" y="12" width="96" height="22" rx="8" fill="#3fa7ff"/>
    <path d="M18 12 L30 0 H64 L78 12 Z" fill="#3fa7ff"/>
    <circle cx="22" cy="36" r="9" fill="#20242a" stroke="#9ba7b6" stroke-width="2"/>
    <circle cx="76" cy="36" r="9" fill="#20242a" stroke="#9ba7b6" stroke-width="2"/>
  </g>
  <text x="244" y="82" text-anchor="middle" fill="#edf1f6" font-size="13" font-weight="700">1,000 kg</text>
  <text x="244" y="99" text-anchor="middle" fill="#9ba7b6" font-size="12">${en ? 'at 24 km/h' : 'a 24 km/h'}</text>
  <rect x="30" y="118" width="80" height="18" rx="4" fill="#ff7a1a"/>
  <rect x="204" y="118" width="80" height="18" rx="4" fill="#ff7a1a"/>
  <text x="160" y="132" text-anchor="middle" fill="#edf1f6" font-size="15" font-weight="800">=</text>
  <text x="160" y="166" text-anchor="middle" fill="#ffc21a" font-size="16" font-weight="800">${en ? '≈ 22,000 joules each' : '≈ 22 000 julios cada uno'}</text>
  <text x="160" y="184" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'speed counts twice: ½ × m × v × v' : 'la velocidad cuenta dos veces: ½ × m × v × v'}</text>
</svg>`;

/** Where the energy of a braking car goes. */
const brakeSvg = (en: boolean) => `<svg viewBox="0 0 320 170" role="img" aria-label="${en ? 'Energy turning into heat' : 'Energía que se convierte en calor'}">
  <rect x="14" y="58" width="90" height="34" rx="8" fill="#3fa7ff"/>
  <text x="59" y="80" text-anchor="middle" fill="#0e1115" font-size="12" font-weight="800">${en ? 'MOTION' : 'MOVIMIENTO'}</text>
  <path d="M110 75 H150" stroke="#ffc21a" stroke-width="4" marker-end="url(#ar3)"/>
  <defs><marker id="ar3" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#ffc21a"/></marker></defs>
  <circle cx="190" cy="75" r="34" fill="#2a2f37" stroke="#ff4d4d" stroke-width="6"/>
  <circle cx="190" cy="75" r="12" fill="#5e6772"/>
  <rect x="216" y="56" width="12" height="38" rx="3" fill="#ff7a1a"/>
  <path d="M246 60 q8 -10 0 -20 q-8 -10 0 -20" stroke="#ff7a1a" stroke-width="3" fill="none" opacity=".8"/>
  <path d="M262 66 q8 -10 0 -20 q-8 -10 0 -20" stroke="#ff4d4d" stroke-width="3" fill="none" opacity=".7"/>
  <path d="M278 60 q8 -10 0 -20 q-8 -10 0 -20" stroke="#ffc21a" stroke-width="3" fill="none" opacity=".6"/>
  <text x="190" y="134" text-anchor="middle" fill="#edf1f6" font-size="13" font-weight="700">${en ? 'brakes: motion → heat' : 'frenos: movimiento → calor'}</text>
  <text x="190" y="152" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'the energy is not lost, it moves' : 'la energía no se pierde, se mueve'}</text>
</svg>`;

const content: LawContent = {
  storyTitle: l('“It’s just foam”', '“Es solo espuma”'),
  storyWhere: l('Space Shuttle Columbia, 2003', 'Transbordador Columbia, 2003'),
  story: [
    {
      kind: 'text',
      kicker: l('Florida, 16 January 2003', 'Florida, 16 de enero de 2003'),
      title: l('Something hits the wing', 'Algo golpea el ala'),
      body: l(
        '82 seconds after launch, a piece of foam insulation the size of a small suitcase breaks off Columbia’s fuel tank and smacks into the edge of the left wing. Foam had fallen off on earlier flights. Nothing bad had happened.',
        'A los 82 segundos del despegue, un trozo de espuma aislante del tamaño de una maleta pequeña se desprende del tanque de combustible del Columbia y golpea el borde del ala izquierda. Ya se había desprendido espuma en otros vuelos y nunca pasó nada.',
      ),
    },
    {
      kind: 'stat',
      kicker: l('How light?', '¿Qué tan liviana?'),
      get stat() {
        return num(0.76, 2);
      },
      statUnit: l('kg of foam', 'kg de espuma'),
      body: l(
        'Lighter than a bag of sugar. Managers decided it was a maintenance issue, not a safety one. How could something that light hurt a spacecraft?',
        'Menos que un paquete de azúcar. Los jefes decidieron que era un tema de mantenimiento, no de seguridad. ¿Cómo algo tan liviano iba a dañar una nave?',
      ),
    },
    diagram(
      {
        kicker: l('But it was fast', 'Pero iba rápida'),
        title: l('Speed counts twice', 'La velocidad cuenta doble'),
        caption: l(
          'The shuttle was accelerating hard; the foam slowed down in the air. It hit the wing at about 870 km/h, carrying as much energy as a small car at 24 km/h. That energy had to go somewhere: into cracking the wing’s heat-shield panel.',
          'El transbordador aceleraba con fuerza y la espuma se frenó en el aire. Golpeó el ala a unos 870 km/h, con tanta energía como un auto pequeño a 24 km/h. Esa energía tenía que ir a algún lado: a romper el panel de escudo térmico del ala.',
        ),
      },
      sameEnergySvg,
    ),
    {
      kind: 'text',
      kicker: l('1 February 2003', '1 de febrero de 2003'),
      title: l('Coming home', 'El regreso'),
      body: l(
        'To land, a shuttle must get rid of the energy of moving at 27,000 km/h. The heat shield turns it into heat in the air, up to about 1,600 °C on the wing edges. Through the hidden crack, hot gas poured into the wing and melted it from inside. Columbia broke apart over Texas. All seven astronauts died.',
        'Para aterrizar, el transbordador debe deshacerse de la energía de ir a 27 000 km/h. El escudo térmico la convierte en calor en el aire: hasta unos 1600 °C en los bordes de las alas. Por la grieta oculta, el gas caliente entró al ala y la derritió por dentro. El Columbia se desintegró sobre Texas. Murieron los siete astronautas.',
      ),
    },
    {
      kind: 'text',
      kicker: l('San Antonio, July 2003', 'San Antonio, julio de 2003'),
      title: l('The test that ended the argument', 'La prueba que cerró la discusión'),
      body: l(
        'Investigators fired a block of the same foam from a gas cannon at a spare wing panel, at the same speed. It punched a hole about 41 cm wide. “It’s just foam” was never said again.',
        'Los investigadores dispararon con un cañón de gas un bloque de la misma espuma contra un panel de ala de repuesto, a la misma velocidad. Abrió un agujero de unos 41 cm. Nadie volvió a decir “es solo espuma”.',
      ),
    },
    diagram(
      {
        kicker: l('The idea', 'La idea'),
        title: l('Energy changes form', 'La energía cambia de forma'),
        caption: l(
          'Energy is never created or destroyed. Motion becomes heat in brakes, sound in a crash, bent metal in a dent. If something stops, ask where its energy went. If something is hot, ask where the energy came from.',
          'La energía no se crea ni se destruye. El movimiento se vuelve calor en los frenos, sonido en un choque, metal doblado en una abolladura. Si algo se frena, pregunta a dónde fue su energía. Si algo está caliente, pregunta de dónde vino.',
        ),
      },
      brakeSvg,
    ),
    {
      kind: 'law',
      body: l(
        'Energy never vanishes: it only changes form. Every machine leaks some of it as heat, and heat in the wrong place is a clue. Find where the energy went and you’ll find the fault.',
        'La energía nunca desaparece: solo cambia de forma. Toda máquina pierde parte como calor, y el calor en el lugar equivocado es una pista. Encuentra a dónde fue la energía y encontrarás la falla.',
      ),
    },
  ],
  quiz: [
    {
      id: 'l3q1',
      q: l('You double a car’s speed. Its energy of motion becomes…', 'Duplicas la velocidad de un auto. Su energía de movimiento se vuelve…'),
      options: [
        l('2× as big', '2 veces mayor'),
        l('4× as big', '4 veces mayor'),
        l('the same', 'la misma'),
        l('half as big', 'la mitad'),
      ],
      answer: 1,
      explain: l(
        'E = ½ m v²: speed counts twice. 2 × 2 = 4 times the energy, so four times the heat the brakes must make to stop.',
        'E = ½ m v²: la velocidad cuenta dos veces. 2 × 2 = 4 veces la energía, así que cuatro veces el calor que deben producir los frenos para detenerte.',
      ),
    },
    {
      id: 'l3q2',
      q: l('A bike brakes from 30 km/h to a stop. Where does its energy of motion go?', 'Una bici frena de 30 km/h hasta parar. ¿A dónde va su energía de movimiento?'),
      options: [
        l('Mostly into heat in the brakes', 'Sobre todo a calor en los frenos'),
        l('It disappears', 'Desaparece'),
        l('Back into the rider’s legs', 'Vuelve a las piernas del ciclista'),
        l('Into the tyres’ air pressure', 'A la presión de aire de las ruedas'),
      ],
      answer: 0,
      explain: l('Friction in the brakes turns motion into heat. Touch a disc after a long descent: that warmth is the energy you had.', 'La fricción en los frenos convierte el movimiento en calor. Toca un disco tras una bajada larga: ese calor es la energía que tenías.'),
    },
    {
      id: 'l3q3',
      q: l('One wheel of a car is much hotter than the others after a drive. First suspect?', 'Tras un viaje, una rueda del auto está mucho más caliente que las demás. ¿Primer sospechoso?'),
      options: [
        l('Something is rubbing there, like a sticking brake', 'Algo roza ahí, como un freno que se pega'),
        l('That tyre is newer', 'Ese neumático es más nuevo'),
        l('The sun was on that side', 'El sol daba de ese lado'),
        l('That wheel is doing more of the steering', 'Esa rueda hace más trabajo al girar'),
      ],
      answer: 0,
      explain: l(
        'Heat is energy that went somewhere. One hot corner means energy is being turned into heat there, usually by a brake that doesn’t fully release.',
        'El calor es energía que fue a algún lado. Una rueda caliente significa que ahí se convierte energía en calor, casi siempre por un freno que no se suelta del todo.',
      ),
    },
  ],
  formula: {
    visual: (host) =>
      sliderVisual(host, {
        min: 10,
        max: 130,
        step: 5,
        value: 50,
        aria: l('Car speed in km/h', 'Velocidad del auto en km/h'),
        viewBox: '0 0 320 210',
        draw: (kmh, en) => {
          // a square whose side grows with speed: its area is the energy
          const side = (kmh / 130) * 150;
          const ref = (50 / 130) * 150;
          const y0 = 184;
          return `
          <rect x="24" y="${y0 - side}" width="${side}" height="${side}" fill="#ff7a1a" opacity=".85" rx="2"/>
          <rect x="24" y="${y0 - ref}" width="${ref}" height="${ref}" fill="none" stroke="#edf1f6" stroke-dasharray="4 4" stroke-width="1.5"/>
          <text x="${24 + ref / 2}" y="${y0 - ref - 6}" text-anchor="middle" fill="#9ba7b6" font-size="11">50 km/h</text>
          <line x1="24" y1="${y0 + 8}" x2="${24 + side}" y2="${y0 + 8}" stroke="#3fa7ff" stroke-width="3"/>
          <text x="${24 + side / 2}" y="${y0 + 22}" text-anchor="middle" fill="#3fa7ff" font-size="11" font-weight="700">v</text>
          <text x="${Math.max(200, 34 + side)}" y="40" fill="#edf1f6" font-size="22" font-weight="800">${num(kmh)}</text>
          <text x="${Math.max(200, 34 + side)}" y="58" fill="#9ba7b6" font-size="12">km/h</text>
          <text x="${Math.max(200, 34 + side)}" y="96" fill="#ff7a1a" font-size="22" font-weight="800">${num((0.5 * 1000 * (kmh / 3.6) ** 2) / 1000)}</text>
          <text x="${Math.max(200, 34 + side)}" y="114" fill="#9ba7b6" font-size="12">${en ? 'kJ (1-tonne car)' : 'kJ (auto de 1 t)'}</text>`;
        },
        caption: (kmh) => {
          const r = (kmh / 50) ** 2;
          return tr(
            l(
              `The square’s area is the energy. At ${num(kmh)} km/h the car carries ${num(r, 2)}× the energy it has at 50 km/h, and its brakes must turn all of it into heat.`,
              `El área del cuadrado es la energía. A ${num(kmh)} km/h el auto lleva ${num(r, 2)} veces la energía que tiene a 50 km/h, y sus frenos deben convertirla toda en calor.`,
            ),
          );
        },
      }),
    expr: '<b class="sym c2">E</b> = ½ × <b class="sym c3">m</b> × <b class="sym c1">v</b>²',
    legend: [
      { sym: 'E', text: l('energy of motion, in joules (J).', 'energía de movimiento, en julios (J).'), color: 'var(--accent)' },
      { sym: 'm', text: l('mass, in kg.', 'masa, en kg.'), color: 'var(--green)' },
      { sym: 'v', text: l('speed, in metres per second (km/h ÷ 3.6).', 'velocidad, en metros por segundo (km/h ÷ 3,6).'), color: 'var(--blue)' },
    ],
    reading: l(
      'Speed counts twice. Double the speed and you carry four times the energy, and when you stop, all of it turns into heat somewhere.',
      'La velocidad cuenta dos veces. Al doble de velocidad llevas cuatro veces la energía, y al detenerte toda ella se convierte en calor en algún lado.',
    ),
  },
};

export default content;
