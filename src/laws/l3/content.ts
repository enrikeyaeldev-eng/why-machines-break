import { l, num, tr } from '../../core/i18n';
import type { LawContent } from '../../core/types';
import { diagram, sliderVisual } from '../common';

/** Two objects, same energy: a 0.76 kg block at 870 km/h and a 1-tonne car at 24 km/h. */
const sameEnergySvg = (en: boolean) => `<svg viewBox="0 0 320 190" role="img" aria-label="${en ? 'Foam block and car with equal energy' : 'Bloque de espuma y auto con la misma energía'}">
  <defs><linearGradient id="fl3" x1="0" x2="1"><stop offset="0" stop-color="#ff7a1a" stop-opacity="0"/><stop offset="1" stop-color="#ff7a1a" stop-opacity=".7"/></linearGradient></defs>
  <rect x="18" y="40" width="70" height="8" rx="4" fill="url(#fl3)"/>
  <rect x="88" y="30" width="34" height="26" rx="4" fill="#e8a25a"/>
  <text x="70" y="82" text-anchor="middle" fill="#edf1f6" font-size="13" font-weight="700">0.76 kg</text>
  <text x="70" y="99" text-anchor="middle" fill="#9ba7b6" font-size="12">${en ? 'at 880 km/h' : 'a 880 km/h'}</text>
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
      title: l('Foam hits the wing', 'La espuma golpea el ala'),
      body: l(
        'About 82 seconds after the Space Shuttle Columbia lifted off, a piece of foam insulation roughly the size of a small suitcase broke off its big fuel tank and struck the front edge of the left wing. Foam had come off on earlier flights too, and nothing terrible had happened, so it didn’t seem urgent.',
        'Unos 82 segundos después del despegue del transbordador Columbia, un trozo de espuma aislante, más o menos del tamaño de una maleta pequeña, se desprendió de su gran tanque de combustible y golpeó el borde delantero del ala izquierda. En otros vuelos también se había desprendido espuma sin que pasara nada grave, así que no parecía urgente.',
      ),
    },
    {
      kind: 'stat',
      kicker: l('How heavy was it?', '¿Cuánto pesaba?'),
      get stat() {
        return num(0.76, 2);
      },
      statUnit: l('kg of foam', 'kg de espuma'),
      body: l(
        'Less than a bag of sugar. Managers decided the strike was a maintenance job for after the flight, not a danger to the crew. After all, how could something so light hurt a spacecraft?',
        'Menos que un paquete de azúcar. Los jefes decidieron que el golpe era un tema de mantenimiento para después del vuelo, no un peligro para la tripulación. Al fin y al cabo, ¿cómo algo tan liviano iba a dañar una nave?',
      ),
    },
    diagram(
      {
        kicker: l('The answer: speed', 'La respuesta: la velocidad'),
        title: l('Speed counts twice', 'La velocidad cuenta doble'),
        caption: l(
          'As soon as it broke off, the foam slowed down in the air while the shuttle kept speeding up, so it hit the wing at about 880 km/h. A moving object’s energy grows with its speed times its speed, so at that speed the light foam carried as much energy as a one-tonne car at 24 km/h. All that energy went into the wing’s heat shield and, as investigators later found, broke a hole in it.',
          'Nada más desprenderse, la espuma se frenó en el aire mientras el transbordador seguía acelerando, así que golpeó el ala a unos 880 km/h. La energía de un objeto en movimiento crece con su velocidad multiplicada por su velocidad, así que a esa velocidad la espuma liviana llevaba tanta energía como un auto de una tonelada a 24 km/h. Toda esa energía fue a parar al escudo térmico del ala y, como se supo después, le abrió un agujero.',
        ),
      },
      sameEnergySvg,
    ),
    {
      kind: 'text',
      kicker: l('1 February 2003', '1 de febrero de 2003'),
      title: l('Coming home', 'El regreso'),
      body: l(
        'To land, a spacecraft has to get rid of the huge energy of its orbital speed. The shuttle does it by ploughing through the air, which turns that energy into heat: up to about 1,600 °C on the wing edges. The heat shield normally keeps that heat out, but through the hole, hot gas poured into the wing and melted it from inside. Columbia broke apart over Texas, and all seven astronauts died.',
        'Para aterrizar, una nave tiene que deshacerse de la enorme energía de su velocidad orbital. El transbordador lo hace abriéndose paso a través del aire, que convierte esa energía en calor: hasta unos 1600 °C en los bordes de las alas. El escudo térmico normalmente deja ese calor afuera, pero por el agujero el gas caliente entró al ala y la derritió por dentro. El Columbia se desintegró sobre Texas y murieron los siete astronautas.',
      ),
    },
    {
      kind: 'text',
      kicker: l('San Antonio, 7 July 2003', 'San Antonio, 7 de julio de 2003'),
      title: l('The test that settled it', 'La prueba que lo zanjó'),
      body: l(
        'Some people still doubted that foam could do that. So investigators used a gas cannon to fire a block of the same foam, with the same weight, at a real wing panel at about the same speed. It punched a hole about 41 cm across. Nobody said “it’s just foam” again.',
        'Algunos aún dudaban de que la espuma pudiera hacer eso. Así que los investigadores dispararon con un cañón de gas un bloque de la misma espuma, con el mismo peso, contra un panel de ala real, a casi la misma velocidad. Abrió un agujero de unos 41 cm. Nadie volvió a decir “es solo espuma”.',
      ),
    },
    diagram(
      {
        kicker: l('The idea', 'La idea'),
        title: l('Energy changes form', 'La energía cambia de forma'),
        caption: l(
          'Energy is never created or destroyed; it only changes form. When the foam hit, its energy of motion went into smashing the heat shield. On the way home, the shuttle’s energy of motion became heat. In a bike’s brakes, motion becomes warm brake pads. So when something slows down, ask where its energy went, and when something gets hot, ask where that energy came from.',
          'La energía no se crea ni se destruye: solo cambia de forma. Cuando la espuma golpeó, su energía de movimiento se gastó en romper el escudo térmico. En el regreso, la energía de movimiento del transbordador se volvió calor. En los frenos de una bici, el movimiento se vuelve pastillas calientes. Así que, cuando algo se frena, pregunta a dónde fue su energía, y cuando algo se calienta, pregunta de dónde vino.',
        ),
      },
      brakeSvg,
    ),
    {
      kind: 'law',
      body: l(
        'Energy never disappears; it only changes form. Every machine turns some of its energy into heat it doesn’t want, so heat in the wrong place is a clue. When a machine is slow, weak or runs out early, follow the energy: find where it went, and you’ll find the fault.',
        'La energía nunca desaparece; solo cambia de forma. Toda máquina convierte parte de su energía en calor que no quiere, así que el calor en el lugar equivocado es una pista. Cuando una máquina va lenta, le falta fuerza o se queda sin batería antes de tiempo, sigue la energía: averigua a dónde fue y encontrarás la falla.',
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
  sources: [
    { kind: 'story', title: 'Columbia Accident Investigation Board Report, Volume I (2003)', site: 'NASA', url: 'https://www.nasa.gov/wp-content/uploads/static/history/columbia/reports/CAIBreportv1.pdf' },
    { kind: 'story', title: 'Space Shuttle Columbia disaster', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Space_Shuttle_Columbia_disaster' },
    { kind: 'science', title: '7.2 Kinetic Energy and the Work-Energy Theorem', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/7-2-kinetic-energy-and-the-work-energy-theorem' },
    { kind: 'science', title: '7.6 Conservation of Energy', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/7-6-conservation-of-energy' },
    { kind: 'science', title: '7.7 Power', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/7-7-power' },
    { kind: 'science', title: 'Disc brake', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Disc_brake' },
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
      'Speed is multiplied by itself, so it counts twice: double the speed and you carry four times the energy. And when anything stops, all of that energy has to go somewhere, usually into heat in the brakes, or into damage in a crash.',
      'La velocidad se multiplica por sí misma, así que cuenta dos veces: al doble de velocidad llevas cuatro veces la energía. Y cuando algo se detiene, toda esa energía tiene que ir a algún lado: casi siempre a calor en los frenos, o a daños en un choque.',
    ),
  },
};

export default content;
