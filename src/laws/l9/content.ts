import { l, num, tr } from '../../core/i18n';
import type { LawContent } from '../../core/types';
import { diagram, sliderVisual } from '../common';

/** A booster field joint: warm rubber springs back into the gap, cold rubber stays squashed and gas gets by. */
const jointSvg = (en: boolean) => {
  const panel = (x: number, cold: boolean) => {
    const ring = cold
      ? `<ellipse cx="${x + 62}" cy="104" rx="5" ry="10" fill="#2a2f36" stroke="#6b7480"/>`
      : `<circle cx="${x + 62}" cy="104" r="10" fill="#2a2f36" stroke="#6b7480"/>`;
    const gas = cold
      ? `<path d="M${x + 20} 160 C ${x + 50} 140, ${x + 52} 120, ${x + 70} 104 S ${x + 96} 60, ${x + 120} 40" stroke="#ff7a1a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${x + 114} 36 l10 2 l-4 9 Z" fill="#ff7a1a"/>`
      : `<path d="M${x + 20} 160 C ${x + 40} 150, ${x + 48} 132, ${x + 54} 118" stroke="#ff7a1a" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M${x + 48} 118 l7 -8 l3 10 Z" fill="#ff7a1a"/>`;
    return `
    <rect x="${x + 20}" y="20" width="34" height="150" rx="3" fill="#5e6772"/>
    <rect x="${x + 70}" y="20" width="34" height="150" rx="3" fill="#5e6772"/>
    <rect x="${x + 54}" y="20" width="16" height="150" fill="#14181d"/>
    ${ring}${gas}
    <text x="${x + 62}" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="${cold ? '#3fa7ff' : '#ffc21a'}">${cold ? (en ? 'cold: stays squashed' : 'frío: queda aplastado') : en ? 'warm: springs back' : 'tibio: recupera'}</text>`;
  };
  return `<svg viewBox="0 0 320 200" role="img" aria-label="${en ? 'Warm and cold rubber seals in the joint' : 'Sellos de goma tibios y fríos en la junta'}">
  ${panel(10, false)}${panel(170, true)}
  <text x="160" y="104" text-anchor="middle" font-size="11" fill="#9ba7b6">${en ? 'gap' : 'hueco'}</text>
</svg>`;
};

/** Feynman's demonstration: a squeezed strip of rubber in ice water stays flat after the clamp comes off. */
const iceSvg = (en: boolean) => `<svg viewBox="0 0 320 200" role="img" aria-label="${en ? 'Rubber squeezed in ice water stays squashed' : 'La goma apretada en agua helada queda aplastada'}">
  <path d="M40 40 h80 l-8 130 h-64 Z" fill="#3fa7ff" opacity=".14" stroke="#9fd2ff" stroke-width="2"/>
  <path d="M44 70 h72" stroke="#9fd2ff" stroke-width="1.5" opacity=".7"/>
  <rect x="58" y="92" width="14" height="14" rx="2" fill="#e8f3ff" opacity=".8" transform="rotate(15 65 99)"/>
  <rect x="88" y="126" width="13" height="13" rx="2" fill="#e8f3ff" opacity=".8" transform="rotate(-12 94 132)"/>
  <rect x="70" y="76" width="22" height="70" rx="2" fill="#c7ced6"/>
  <rect x="64" y="104" width="34" height="8" rx="2" fill="#8a929c"/>
  <rect x="76" y="112" width="10" height="16" rx="2" fill="#2a2f36"/>
  <text x="80" y="190" text-anchor="middle" font-size="12" font-weight="700" fill="#9fd2ff">${en ? 'clamped, in ice water' : 'apretada, en agua helada'}</text>
  <path d="M140 105 h36 M168 98 l9 7 l-9 7" stroke="#9ba7b6" stroke-width="3" fill="none"/>
  <ellipse cx="250" cy="128" rx="26" ry="5" fill="#2a2f36" stroke="#6b7480"/>
  <circle cx="250" cy="92" r="17" fill="none" stroke="#6b7480" stroke-width="2" stroke-dasharray="4 4"/>
  <text x="250" y="66" text-anchor="middle" font-size="11" fill="#9ba7b6">${en ? 'its real shape' : 'su forma real'}</text>
  <text x="250" y="160" text-anchor="middle" font-size="12" font-weight="700" fill="#3fa7ff">${en ? 'released: still flat' : 'soltada: sigue plana'}</text>
  <text x="250" y="176" text-anchor="middle" font-size="11" fill="#9ba7b6">${en ? 'for several seconds' : 'durante varios segundos'}</text>
</svg>`;

const ALPHA = 0.000012; // steel, per °C
const L_RAIL = 50; // m
const GAP = 25; // mm

const content: LawContent = {
  storyTitle: l('Challenger', 'Challenger'),
  storyWhere: l('Florida, USA, 1986', 'Florida, EE. UU., 1986'),
  story: [
    {
      kind: 'text',
      kicker: l('Florida, 28 January 1986', 'Florida, 28 de enero de 1986'),
      title: l('The coldest launch', 'El lanzamiento más frío'),
      body: l(
        'After a freezing night, icicles hung from the launch tower beside the Space Shuttle Challenger. The evening before, engineers at the company that built its rocket boosters had argued for waiting until it was warmer, because the boosters had never flown in anything close to that cold. They were overruled, and the launch went ahead.',
        'Tras una noche helada, colgaban carámbanos de la torre de lanzamiento junto al transbordador Challenger. La tarde anterior, ingenieros de la empresa que fabricaba sus cohetes propulsores habían pedido esperar a que hiciera más calor, porque los propulsores nunca habían volado con un frío ni parecido. No les hicieron caso, y el lanzamiento siguió adelante.',
      ),
    },
    diagram(
      {
        kicker: l('Inside the boosters', 'Dentro de los propulsores'),
        title: l('Rings of rubber', 'Anillos de goma'),
        caption: l(
          'Each booster was built from steel sections stacked on top of each other, and rubber rings called O-rings sealed every joint between them. At ignition, the enormous pressure flexed each joint and opened the gap slightly, so the rubber had to spring back and fill it within a fraction of a second. But cold rubber is stiff, and springs back slowly.',
          'Cada propulsor estaba hecho de secciones de acero apiladas, y unos anillos de goma llamados juntas tóricas sellaban cada unión entre ellas. Al encender, la enorme presión flexionaba cada unión y abría un poco el hueco, así que la goma tenía que recuperar su forma y llenarlo en una fracción de segundo. Pero la goma fría es rígida y recupera su forma despacio.',
        ),
      },
      jointSvg,
    ),
    {
      kind: 'stat',
      kicker: l('Colder than ever', 'Más frío que nunca'),
      stat: '2',
      statUnit: l('°C at launch (36 °F)', '°C al despegar (36 °F)'),
      body: l(
        'That was about 8 °C colder than any shuttle launch before. Less than a second after ignition, cameras caught puffs of black smoke at a joint near the bottom of the right booster: hot gas was already getting past the cold rubber. For a while, burnt residue plugged the leak.',
        'Eso era unos 8 °C más frío que cualquier lanzamiento anterior. Menos de un segundo después del encendido, las cámaras captaron bocanadas de humo negro en una unión cerca de la base del propulsor derecho: el gas caliente ya pasaba por la goma fría. Durante un rato, restos quemados taparon la fuga.',
      ),
    },
    {
      kind: 'text',
      kicker: l('73 seconds', '73 segundos'),
      title: l('Lost', 'Perdido'),
      body: l(
        'About a minute into the flight, a flame broke through that joint and played on the huge external fuel tank. At 73 seconds, Challenger broke apart. All seven astronauts were killed, among them Christa McAuliffe, a schoolteacher who was going to teach lessons from space.',
        'Cerca de un minuto después del despegue, una llama atravesó esa unión y alcanzó el enorme tanque externo de combustible. A los 73 segundos, el Challenger se desintegró. Murieron los siete astronautas, entre ellos Christa McAuliffe, una maestra que iba a dar clases desde el espacio.',
      ),
    },
    diagram(
      {
        kicker: l('The hearing', 'La audiencia'),
        title: l('A glass of ice water', 'Un vaso de agua helada'),
        caption: l(
          'A few weeks later, at a public hearing, the physicist Richard Feynman squeezed a piece of O-ring rubber in a small clamp and put it in his glass of ice water. When he took the clamp off, the cold rubber stayed squashed for at least a few seconds instead of springing back. With one simple test he showed what the cold had done: the rubber had lost its springiness.',
          'Unas semanas después, en una audiencia pública, el físico Richard Feynman apretó un trozo de goma de junta tórica con una pequeña prensa y lo metió en su vaso de agua helada. Al quitar la prensa, la goma fría siguió aplastada al menos unos segundos en vez de recuperar su forma. Con una prueba sencilla mostró lo que había hecho el frío: la goma había perdido su elasticidad.',
        ),
      },
      iceSvg,
    ),
    {
      kind: 'law',
      body: l(
        'Heat always flows from hot to cold. Most materials grow when they warm up and shrink when they cool down, and temperature also changes how they behave: cold rubber goes stiff and slow, hot oil goes thin. So machines leave room for parts to grow and shrink, and they carry heat away before it builds up. That’s the job of an engine’s cooling system.',
        'El calor siempre fluye de lo caliente a lo frío. Casi todos los materiales crecen al calentarse y encogen al enfriarse, y la temperatura también cambia cómo se comportan: la goma fría se pone rígida y lenta, el aceite caliente se vuelve fluido. Por eso las máquinas dejan lugar para que las piezas crezcan y encojan, y se llevan el calor antes de que se acumule. Ese es el trabajo del sistema de refrigeración de un motor.',
      ),
    },
  ],
  quiz: [
    {
      id: 'l9q1',
      q: l(
        'A 100 m steel rail warms up by 40 °C. About how much longer does it get? (Steel grows 0.000012 of its length per °C.)',
        'Un riel de acero de 100 m se calienta 40 °C. ¿Cuánto más largo queda, más o menos? (El acero crece 0,000012 de su largo por °C.)',
      ),
      options: [l('About 5 cm', 'Unos 5 cm'), l('About 5 mm', 'Unos 5 mm'), l('About 50 cm', 'Unos 50 cm'), l('Not at all: steel is solid', 'Nada: el acero es sólido')],
      answer: 0,
      explain: l(
        'ΔL = α × L × ΔT = 0.000012 × 100 m × 40 °C = 0.048 m, about 5 cm. Tiny per metre, but it adds up over a long rail, which is why rails, bridges and pipes need room to grow.',
        'ΔL = α × L × ΔT = 0,000012 × 100 m × 40 °C = 0,048 m, unos 5 cm. Poco por metro, pero se suma a lo largo del riel; por eso rieles, puentes y tuberías necesitan lugar para crecer.',
      ),
    },
    {
      id: 'l9q2',
      q: l('A metal lid is stuck on a glass jar. Why does hot water over the lid help?', 'Una tapa de metal está trabada en un frasco de vidrio. ¿Por qué ayuda echarle agua caliente a la tapa?'),
      options: [
        l('The metal lid grows more than the glass, so it loosens', 'La tapa de metal crece más que el vidrio, así que se afloja'),
        l('The water lubricates the thread', 'El agua lubrica la rosca'),
        l('The heat softens the glass', 'El calor ablanda el vidrio'),
        l('The air inside shrinks and pushes the lid off', 'El aire de adentro se encoge y empuja la tapa'),
      ],
      answer: 0,
      explain: l(
        'Metal grows about two to three times more than glass for the same warming, so the lid opens up around the rim of the jar.',
        'El metal crece entre dos y tres veces más que el vidrio con el mismo calentamiento, así que la tapa se agranda alrededor de la boca del frasco.',
      ),
    },
    {
      id: 'l9q3',
      q: l(
        'Why does a car need its radiator fan in a traffic jam, but hardly at all on the motorway?',
        '¿Por qué un auto necesita el ventilador del radiador en un atasco, pero casi nada en la autopista?',
      ),
      options: [
        l('Standing still, no air rushes through the radiator, so the fan has to pull it through', 'Parado, no pasa aire por el radiador, así que el ventilador tiene que hacerlo pasar'),
        l('The engine makes more heat at low speed', 'El motor genera más calor a baja velocidad'),
        l('The fan only works when the brakes are on', 'El ventilador solo funciona con los frenos puestos'),
        l('Traffic fumes block the radiator', 'El humo del tráfico tapa el radiador'),
      ],
      answer: 0,
      explain: l(
        'Heat only leaves the coolant if cooler air keeps flowing past the radiator. At speed the wind does it for free; standing still, only the fan moves the air.',
        'El calor solo sale del refrigerante si pasa aire más fresco por el radiador. A velocidad lo hace el viento gratis; parado, solo el ventilador mueve el aire.',
      ),
    },
  ],
  sources: [
    { kind: 'story', title: 'Report of the Presidential Commission on the Space Shuttle Challenger Accident, Chapter IV: The Cause of the Accident', site: 'NASA', url: 'https://www.nasa.gov/history/rogersrep/v1ch4.htm' },
    { kind: 'story', title: 'Appendix F: Personal Observations on the Reliability of the Shuttle, by R. P. Feynman', site: 'NASA', url: 'https://www.nasa.gov/history/rogersrep/v2appf.htm' },
    { kind: 'story', title: 'Space Shuttle Challenger disaster', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Space_Shuttle_Challenger_disaster' },
    { kind: 'story', title: 'How Richard Feynman Found the Root of the Challenger Disaster', site: 'Nautilus', url: 'https://nautil.us/how-richard-feynman-found-the-root-of-the-challenger-disaster-1264270' },
    { kind: 'science', title: '13.2 Thermal Expansion of Solids and Liquids', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/13-2-thermal-expansion-of-solids-and-liquids' },
    { kind: 'science', title: '14.6 Convection', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/14-6-convection' },
    { kind: 'science', title: 'Four-stroke engine', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Four-stroke_engine' },
    { kind: 'science', title: 'Internal combustion engine cooling', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Internal_combustion_engine_cooling' },
    { kind: 'science', title: 'Radiator (engine cooling)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Radiator_(engine_cooling)' },
    { kind: 'science', title: 'Fuse (electrical)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Fuse_(electrical)' },
    { kind: 'science', title: 'Bimetallic strip', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Bimetallic_strip' },
  ],
  formula: {
    visual: (host) =>
      sliderVisual(host, {
        min: 0,
        max: 60,
        step: 5,
        value: 30,
        aria: l('How much the rail warms up', 'Cuánto se calienta el riel'),
        viewBox: '0 0 320 190',
        draw: (dT, en) => {
          const grow = ALPHA * L_RAIL * dT * 1000; // mm
          const k = 1.6; // px per mm
          const x0 = 30;
          const base = 214;
          const wallR = x0 + base + GAP * k;
          const len = base + grow * k;
          const buckled = grow > GAP;
          const hot = Math.min(1, dT / 60);
          const col = `rgb(${Math.round(120 + 135 * hot)},${Math.round(140 - 60 * hot)},${Math.round(160 - 130 * hot)})`;
          let rail: string;
          if (!buckled) rail = `<rect x="${x0}" y="96" width="${len}" height="12" rx="2" fill="${col}"/>`;
          else {
            const c = wallR - x0;
            const hgt = Math.sqrt((3 * c * (len - c)) / 8);
            rail = `<path d="M${x0} 102 Q ${(x0 + wallR) / 2} ${102 - 2 * hgt} ${wallR} 102" stroke="${col}" stroke-width="12" fill="none"/>`;
          }
          const thermo = 10 + 70 * hot;
          return `
      <rect x="14" y="70" width="16" height="64" rx="3" fill="#3a414b"/>
      <rect x="${wallR}" y="70" width="16" height="64" rx="3" fill="#3a414b"/>
      ${rail}
      ${
        buckled
          ? `<text x="${(x0 + wallR) / 2}" y="150" text-anchor="middle" font-size="13" font-weight="800" fill="#ff4d4d">${en ? 'no room left: it buckles' : 'sin lugar: se pandea'}</text>`
          : `<path d="M${x0 + len} 122 H ${wallR}" stroke="#ffc21a" stroke-width="2"/><text x="${(x0 + len + wallR) / 2}" y="140" text-anchor="middle" font-size="12" font-weight="700" fill="#ffc21a">${num(GAP - grow)} mm</text>`
      }
      <text x="${x0 + base / 2}" y="60" text-anchor="middle" font-size="12" fill="#9ba7b6">${en ? '50 m steel rail' : 'riel de acero de 50 m'}</text>
      <rect x="292" y="${172 - thermo}" width="10" height="${thermo}" rx="5" fill="#ff4d4d"/>
      <rect x="292" y="92" width="10" height="80" rx="5" fill="none" stroke="#6b7480"/>
      <text x="297" y="186" text-anchor="middle" font-size="11" font-weight="700" fill="#ff4d4d">+${num(dT)}°</text>`;
        },
        caption: (dT) => {
          const grow = ALPHA * L_RAIL * dT * 1000;
          return tr(
            l(
              `Warmed by ${num(dT)} °C, the rail grows ΔL = 0.000012 × 50 m × ${num(dT)} °C = ${num(grow)} mm. The gap is ${GAP} mm: ${grow > GAP ? 'the rail has nowhere to go, so it bends sideways.' : 'it still fits.'}`,
              `Al calentarse ${num(dT)} °C, el riel crece ΔL = 0,000012 × 50 m × ${num(dT)} °C = ${num(grow)} mm. El hueco es de ${GAP} mm: ${grow > GAP ? 'el riel no tiene adónde ir, así que se dobla de costado.' : 'todavía cabe.'}`,
            ),
          );
        },
      }),
    expr: '<b class="sym c3">ΔL</b> = <b class="sym c5">α</b> × <b class="sym c1">L</b> × <b class="sym c2">ΔT</b>',
    legend: [
      { sym: 'ΔL', text: l('how much longer it gets, in m', 'cuánto se alarga, en m'), color: 'var(--accent2)' },
      {
        sym: 'α',
        text: l('how much the material grows per degree: steel 0.000012, aluminium 0.000023, glass about 0.000009', 'cuánto crece el material por grado: acero 0,000012, aluminio 0,000023, vidrio cerca de 0,000009'),
        color: 'var(--violet)',
      },
      { sym: 'L', text: l('the length you started with, in m', 'el largo inicial, en m'), color: 'var(--blue)' },
      { sym: 'ΔT', text: l('how much warmer it gets, in °C', 'cuánto se calienta, en °C'), color: 'var(--red)' },
    ],
    reading: l(
      'Each metre grows only a tiny amount per degree, but it adds up over long lengths and big temperature changes: a 300 m steel bridge is about 14 cm longer on a hot summer day than on a freezing winter night. So long things need room to grow: bridges have expansion joints, pipes have bends, and engines leave small gaps for their valves. Two metals that grow differently, joined together, curl when heated; that bimetal strip works the switch in many thermostats.',
      'Cada metro crece muy poco por grado, pero se suma en largos grandes y con cambios grandes de temperatura: un puente de acero de 300 m mide unos 14 cm más en un día caluroso de verano que en una noche helada de invierno. Por eso lo largo necesita lugar para crecer: los puentes tienen juntas de dilatación, las tuberías tienen curvas y los motores dejan pequeñas holguras para sus válvulas. Dos metales que crecen distinto, unidos, se curvan al calentarse; esa lámina bimetálica acciona el interruptor de muchos termostatos.',
    ),
  },
};

export default content;
