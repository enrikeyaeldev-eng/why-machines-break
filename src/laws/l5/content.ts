import { l, num, tr } from '../../core/i18n';
import type { LawContent } from '../../core/types';
import { diagram, sliderVisual } from '../common';
import { ktWindow } from './fatigue';


/** The cabin is pumped up every flight and let down on landing. */
const pumpSvg = (en: boolean) => `<svg viewBox="0 0 320 190" role="img" aria-label="${en ? 'Cabin pressure cycles' : 'Ciclos de presión de la cabina'}">
  <defs><marker id="ar5" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 L10 5 L0 10 Z" fill="#3fa7ff"/></marker></defs>
  <circle cx="72" cy="78" r="42" fill="#2a2f37" stroke="#c7ced6" stroke-width="4"/>
  <rect x="96" y="58" width="16" height="22" rx="7" fill="#14181d" stroke="#ff4d4d" stroke-width="2"/>
  ${[0, 60, 120, 180, 240, 300]
    .map((a) => {
      const r = (a * Math.PI) / 180;
      const x1 = 72 + Math.cos(r) * 18;
      const y1 = 78 + Math.sin(r) * 18;
      const x2 = 72 + Math.cos(r) * 34;
      const y2 = 78 + Math.sin(r) * 34;
      return `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#3fa7ff" stroke-width="3" marker-end="url(#ar5)"/>`;
    })
    .join('')}
  <text x="72" y="140" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'cabin pushes out' : 'la cabina empuja hacia afuera'}</text>
  <path d="M150 128 l14 -64 l14 64 l14 -64 l14 64 l14 -64 l14 64 l14 -64 l14 64 l14 -64 l14 64" fill="none" stroke="#ffc21a" stroke-width="3" stroke-linejoin="round"/>
  <line x1="150" y1="132" x2="306" y2="132" stroke="#5e6772" stroke-width="1.5"/>
  <text x="228" y="52" text-anchor="middle" fill="#ffc21a" font-size="12" font-weight="700">${en ? 'up, down, up, down…' : 'sube, baja, sube, baja…'}</text>
  <text x="228" y="150" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'one bump = one flight' : 'un pico = un vuelo'}</text>
  <text x="160" y="180" text-anchor="middle" fill="#edf1f6" font-size="13" font-weight="700">${en ? 'thousands of times' : 'miles de veces'}</text>
</svg>`;

/** Force lines squeezing around a square and a round hole. */
const flowSvg = (en: boolean) => {
  const lines = (cx: number, round: boolean) => {
    const out: string[] = [];
    for (let i = 0; i < 9; i++) {
      const y = 28 + i * 13;
      const dy = y - 86;
      const inside = Math.abs(dy) < 30;
      if (!inside) {
        const bend = Math.max(0, 1 - (Math.abs(dy) - 30) / 40) * (round ? 7 : 4) * Math.sign(dy);
        out.push(`<path d="M${cx - 66} ${y} C${cx - 30} ${y} ${cx - 30} ${y + bend} ${cx} ${y + bend} S${cx + 30} ${y} ${cx + 66} ${y}" stroke="#3fa7ff" stroke-width="2" fill="none" opacity=".85"/>`);
      } else {
        const ey = dy < 0 ? 86 - 33 - (round ? (30 + dy) / 9 : 0) : 86 + 33 + (round ? (30 - dy) / 9 : 0);
        const side = round
          ? `C${cx - 40} ${y} ${cx - 30} ${ey} ${cx} ${ey} S${cx + 40} ${y} ${cx + 66} ${y}`
          : `L${cx - 38} ${y} L${cx - 32} ${ey} L${cx + 32} ${ey} L${cx + 38} ${y} L${cx + 66} ${y}`;
        out.push(`<path d="M${cx - 66} ${y} ${side}" stroke="#3fa7ff" stroke-width="2" fill="none" opacity=".85"/>`);
      }
    }
    return out.join('');
  };
  return `<svg viewBox="0 0 320 200" role="img" aria-label="${en ? 'Force lines around a square and a round hole' : 'Líneas de fuerza alrededor de un agujero cuadrado y uno redondo'}">
  ${lines(82, false)}
  <rect x="52" y="56" width="60" height="60" fill="#14181d" stroke="#c7ced6" stroke-width="2"/>
  <circle cx="52" cy="56" r="9" fill="#ff4d4d" opacity=".55"/><circle cx="112" cy="56" r="9" fill="#ff4d4d" opacity=".55"/>
  <circle cx="52" cy="116" r="9" fill="#ff4d4d" opacity=".55"/><circle cx="112" cy="116" r="9" fill="#ff4d4d" opacity=".55"/>
  ${lines(238, true)}
  <circle cx="238" cy="86" r="31" fill="#14181d" stroke="#c7ced6" stroke-width="2"/>
  <ellipse cx="238" cy="55" rx="18" ry="6" fill="#ffc21a" opacity=".45"/><ellipse cx="238" cy="117" rx="18" ry="6" fill="#ffc21a" opacity=".45"/>
  <text x="82" y="164" text-anchor="middle" fill="#ff4d4d" font-size="13" font-weight="800">${en ? 'sharp corners' : 'esquinas vivas'}</text>
  <text x="82" y="181" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'lines pile up: hot spots' : 'las líneas se amontonan'}</text>
  <text x="238" y="164" text-anchor="middle" fill="#ffc21a" font-size="13" font-weight="800">${en ? 'round' : 'redondo'}</text>
  <text x="238" y="181" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'lines bend gently' : 'las líneas se curvan suave'}</text>
</svg>`;
};

const AVG = 45; // MPa, average stress in the skin
const LIMIT = 150; // MPa, fatigue limit of the plate in the play

const content: LawContent = {
  storyTitle: l('The Comet', 'El Comet'),
  storyWhere: l('de Havilland Comet, 1954', 'de Havilland Comet, 1954'),
  story: [
    {
      kind: 'text',
      kicker: l('Near Elba, 10 January 1954', 'Cerca de Elba, 10 de enero de 1954'),
      title: l('The first jet airliner', 'El primer avión de pasajeros a reacción'),
      body: l(
        'The de Havilland Comet was the world’s first jet airliner. It flew higher and faster than any airliner before it, with a pressurised cabin. About twenty minutes after leaving Rome, one Comet broke apart in the air and fell into the sea near the island of Elba, killing all 35 people on board. Three months later, another Comet broke apart near Naples.',
        'El de Havilland Comet fue el primer avión de pasajeros a reacción del mundo. Volaba más alto y más rápido que cualquier avión de pasajeros anterior, con la cabina presurizada. Unos veinte minutos después de salir de Roma, un Comet se partió en el aire y cayó al mar cerca de la isla de Elba; murieron las 35 personas a bordo. Tres meses después, otro Comet se partió cerca de Nápoles.',
      ),
    },
    diagram(
      {
        kicker: l('Why pressurise?', '¿Por qué presurizar?'),
        title: l('Pumped up every flight', 'Inflado en cada vuelo'),
        caption: l(
          'High up, the air is too thin to breathe, so on every flight the cabin is pumped full of air, like a balloon, and on landing the extra air is let out. To find out what was failing, investigators put a whole Comet in a giant water tank and pumped its cabin up and down again and again, each cycle standing for one flight.',
          'Allá arriba el aire es demasiado delgado para respirar, así que en cada vuelo la cabina se llena de aire, como un globo, y al aterrizar se deja salir el aire de más. Para averiguar qué fallaba, los investigadores metieron un Comet entero en un tanque de agua gigante e inflaron y desinflaron su cabina una y otra vez; cada ciclo equivalía a un vuelo.',
        ),
      },
      pumpSvg,
    ),
    {
      kind: 'stat',
      kicker: l('Farnborough, June 1954', 'Farnborough, junio de 1954'),
      get stat() {
        return `≈${num(3000)}`;
      },
      statUnit: l('pressurisations', 'presurizaciones'),
      body: l(
        'That’s roughly how many times the test Comet’s cabin had been pumped up, counting its real flights and the tank, when it split open. The crack started at the corner of a window in an emergency exit. The wreckage from Elba showed the same thing: its crack had begun at the corner of a small square window in the roof, made for a radio antenna.',
        'Esas son, más o menos, las veces que se había inflado la cabina del Comet de prueba, sumando sus vuelos reales y el tanque, cuando se abrió. La grieta empezó en la esquina de una ventana de una salida de emergencia. Los restos de Elba mostraban lo mismo: su grieta había empezado en la esquina de una pequeña ventana cuadrada en el techo, hecha para una antena de radio.',
      ),
    },
    diagram(
      {
        kicker: l('Why corners?', '¿Por qué las esquinas?'),
        title: l('Force flows around holes', 'La fuerza rodea los agujeros'),
        caption: l(
          'Picture the force in the metal skin as lines flowing through it. A hole forces the lines to go around it. At a round hole they curve gently and spread out; at a sharp corner they crowd into one tiny spot, so the metal there works several times harder than the rest of the skin.',
          'Imagina la fuerza en el revestimiento de metal como líneas que fluyen por él. Un agujero obliga a las líneas a rodearlo. En un agujero redondo se curvan suavemente y se reparten; en una esquina viva se amontonan en un punto diminuto, así que el metal ahí trabaja varias veces más que el resto.',
        ),
      },
      flowSvg,
    ),
    {
      kind: 'text',
      kicker: l('Fatigue', 'Fatiga'),
      title: l('A little damage every flight', 'Un poco de daño en cada vuelo'),
      body: l(
        'No single flight was too much for the metal. But at those corners, every pumping-up stretched it a little more than it could take forever. So a crack too small to see began there and grew a tiny step with each flight, until the skin tore open. Damage from small loads repeated thousands of times is called fatigue.',
        'Ningún vuelo por sí solo era demasiado para el metal. Pero en esas esquinas, cada inflado lo estiraba un poco más de lo que podía aguantar para siempre. Así que ahí nació una grieta demasiado pequeña para verse, que creció un pasito en cada vuelo hasta que el revestimiento se rasgó. El daño de cargas pequeñas repetidas miles de veces se llama fatiga.',
      ),
    },
    {
      kind: 'law',
      body: l(
        'A part doesn’t fail everywhere at once. It fails at its weakest point, which is almost always where force crowds together: a sharp corner, a hole, a notch or a scratch. Repeat a load there enough times and a fatigue crack starts. That’s why openings in an airliner’s cabin have rounded corners and thicker metal around their edges.',
        'Una pieza no falla en todas partes a la vez. Falla en su punto más débil, que casi siempre está donde la fuerza se amontona: una esquina viva, un agujero, una muesca o un rayón. Repite una carga ahí suficientes veces y nace una grieta por fatiga. Por eso las aberturas de la cabina de un avión tienen esquinas redondeadas y metal más grueso alrededor.',
      ),
    },
  ],
  quiz: [
    {
      id: 'l5q1',
      q: l('An L-shaped steel bracket is shaken for months. Where will it most likely crack first?', 'Una escuadra de acero en forma de L vibra durante meses. ¿Dónde es más probable que se agriete primero?'),
      options: [
        l('At the sharp inside corner of the L', 'En la esquina interior viva de la L'),
        l('In the middle of a flat arm', 'En el medio de un brazo plano'),
        l('At the very tip of an arm', 'En la punta de un brazo'),
        l('Wherever the paint is thinnest', 'Donde la pintura es más delgada'),
      ],
      answer: 0,
      explain: l(
        'Force lines crowd around the inside corner, so the metal there works several times harder. Fatigue cracks start at the hottest spot.',
        'Las líneas de fuerza se amontonan en la esquina interior, así que ahí el metal trabaja varias veces más. Las grietas por fatiga nacen en el punto más exigido.',
      ),
    },
    {
      id: 'l5q2',
      q: l('A small crack has started at the end of a slot in a metal panel. A classic quick fix is to…', 'Una pequeña grieta nació en el extremo de una ranura de un panel metálico. Un arreglo rápido clásico es…'),
      options: [
        l('Drill a small round hole right at the crack’s tip', 'Taladrar un agujerito redondo justo en la punta de la grieta'),
        l('Paint over it so water can’t get in', 'Pintarla para que no entre agua'),
        l('Make the slot a little longer', 'Alargar un poco la ranura'),
        l('Tighten the nearest bolts', 'Apretar los tornillos más cercanos'),
      ],
      answer: 0,
      explain: l(
        'A crack tip is the sharpest corner there is. A round hole replaces it with a gentle curve, so the stress there drops a lot and the crack stops growing for a long time.',
        'La punta de una grieta es la esquina más viva que existe. Un agujero redondo la reemplaza por una curva suave, así que el esfuerzo ahí baja mucho y la grieta deja de crecer por mucho tiempo.',
      ),
    },
    {
      id: 'l5q3',
      q: l('A part holds a heavy load easily, but snaps after a year of small vibrations. That’s…', 'Una pieza aguanta una carga pesada sin problema, pero se rompe tras un año de pequeñas vibraciones. Eso es…'),
      options: [l('Fatigue', 'Fatiga'), l('Thermal expansion', 'Dilatación térmica'), l('Too much friction', 'Demasiada fricción'), l('Bad luck', 'Mala suerte')],
      answer: 0,
      explain: l(
        'Fatigue: small loads, repeated many times, grow a crack one tiny step at a time, almost always from a corner, hole or scratch.',
        'Fatiga: cargas pequeñas repetidas muchas veces hacen crecer una grieta de a pasitos, casi siempre desde una esquina, un agujero o un rayón.',
      ),
    },
  ],
  sources: [
    { kind: 'story', title: 'BOAC Flight 781', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/BOAC_Flight_781' },
    { kind: 'story', title: 'South African Airways Flight 201', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/South_African_Airways_Flight_201' },
    { kind: 'story', title: 'De Havilland DH-106 Comet 1', site: 'FAA Lessons Learned', url: 'https://www.faa.gov/lessons_learned/transport_airplane/accidents/G-ALYV' },
    { kind: 'story', title: 'Section of upper fuselage of Comet G-ALYP showing fatigue cracks', site: 'Science Museum Group', url: 'https://collection.sciencemuseumgroup.org.uk/objects/co202453' },
    { kind: 'story', title: 'Common Comet Misconceptions and Collaborative Contribution to Safety', site: 'Aerossurance', url: 'https://aerossurance.com/safety-management/comet-misconceptions/' },
    { kind: 'science', title: 'Stress concentration', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Stress_concentration' },
    { kind: 'science', title: 'Fatigue (material)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Fatigue_(material)' },
    { kind: 'science', title: 'Fillet (mechanics)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Fillet_(mechanics)' },
  ],
  formula: {
    visual: (host) =>
      sliderVisual(host, {
        min: 1,
        max: 25,
        step: 1,
        value: 4,
        aria: l('Window corner radius in mm', 'Radio de las esquinas de la ventana en mm'),
        viewBox: '0 0 320 200',
        draw: (r, en) => {
          const A = 25;
          const k = ktWindow(A, r);
          const peak = k * AVG;
          const cx = 104;
          const cy = 100;
          const s = 2; // px per mm
          const rp = r * s;
          const roundness = r / A;
          const off = A * s - rp * 0.293;
          const gx = off * (1 - roundness);
          const gy = A * s - rp * 0.293 * (1 - roundness);
          const glowR = 5 + 10 * (3 / k);
          const hot = peak > LIMIT ? '#ff4d4d' : '#ffc21a';
          const bar = Math.min(150, (peak / 400) * 150);
          const lim = (LIMIT / 400) * 150;
          const glows = [
            [cx + gx, cy - gy],
            [cx - gx, cy - gy],
            [cx + gx, cy + gy],
            [cx - gx, cy + gy],
          ]
            .map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${glowR.toFixed(1)}" fill="${hot}" opacity="${Math.min(0.9, 0.25 + k / 12).toFixed(2)}"/>`)
            .join('');
          return `
          <rect x="22" y="22" width="164" height="156" rx="4" fill="#3b424b"/>
          <path d="M6 100 h14 M10 94 l-6 6 l6 6" stroke="#3fa7ff" stroke-width="3" fill="none"/>
          <path d="M188 100 h14 M198 94 l6 6 l-6 6" stroke="#3fa7ff" stroke-width="3" fill="none"/>
          <rect x="${cx - A * s}" y="${cy - A * s}" width="${2 * A * s}" height="${2 * A * s}" rx="${rp}" fill="#14181d" stroke="#c7ced6" stroke-width="2"/>
          ${glows}
          <text x="${cx}" y="${cy + 5}" text-anchor="middle" fill="#9ba7b6" font-size="12">r = ${num(r)} mm</text>
          <line x1="236" y1="178" x2="300" y2="178" stroke="#5e6772" stroke-width="1.5"/>
          <rect x="250" y="${178 - bar}" width="36" height="${bar}" rx="3" fill="${hot}"/>
          <line x1="236" y1="${178 - lim}" x2="300" y2="${178 - lim}" stroke="#3ddc84" stroke-width="2" stroke-dasharray="5 4"/>
          <text x="300" y="${178 - lim - 6}" text-anchor="end" fill="#3ddc84" font-size="10">${en ? 'fatigue limit' : 'límite de fatiga'}</text>
          <text x="268" y="${Math.max(16, 172 - bar)}" text-anchor="middle" fill="#edf1f6" font-size="15" font-weight="800">${num(peak)}</text>
          <text x="268" y="196" text-anchor="middle" fill="#9ba7b6" font-size="10">${en ? 'peak, MPa' : 'pico, MPa'}</text>
          <text x="214" y="40" fill="#ffc21a" font-size="16" font-weight="800">K ≈ ${num(k, 1)}</text>`;
        },
        caption: (r) => {
          const k = ktWindow(25, r);
          const peak = k * AVG;
          const ok = peak <= LIMIT;
          return tr(
            l(
              `A 50 mm window with ${num(r)} mm corners: K ≈ ${num(k, 1)}. The skin averages ${AVG} MPa, so the corner feels ${num(peak)} MPa${ok ? ', under the fatigue limit: it can last forever.' : ', over the fatigue limit: a crack will grow, one flight at a time.'}`,
              `Una ventana de 50 mm con esquinas de ${num(r)} mm: K ≈ ${num(k, 1)}. El revestimiento promedia ${AVG} MPa, así que la esquina siente ${num(peak)} MPa${ok ? ', bajo el límite de fatiga: puede durar para siempre.' : ', sobre el límite de fatiga: crecerá una grieta, vuelo a vuelo.'}`,
            ),
          );
        },
      }),
    expr: '<b class="sym c2">σ<sub>peak</sub></b> = <b class="sym c3">K</b> × <b class="sym c1">σ<sub>avg</sub></b>',
    legend: [
      { sym: 'σpeak', text: l('the stress at the hot spot (a corner, hole or notch), in MPa.', 'el esfuerzo en el punto caliente (una esquina, agujero o muesca), en MPa.'), color: 'var(--accent)' },
      { sym: 'K', text: l('how much the shape multiplies the stress. Round hole: 3. Sharp corner: 6 or more.', 'cuánto multiplica la forma el esfuerzo. Agujero redondo: 3. Esquina viva: 6 o más.'), color: 'var(--green)' },
      { sym: 'σavg', text: l('the average stress in the part, away from the hole, in MPa.', 'el esfuerzo promedio en la pieza, lejos del agujero, en MPa.'), color: 'var(--blue)' },
    ],
    reading: l(
      'Cracks don’t care about the average stress. They start where the stress peaks, and the shape decides how high that peak is: about 3 times the average at a round hole, 6 or more at a sharp corner. So rounding off a corner can make the same part last far longer.',
      'A las grietas no les importa el esfuerzo promedio. Nacen donde el esfuerzo es máximo, y la forma decide cuán alto es ese pico: unas 3 veces el promedio en un agujero redondo, 6 o más en una esquina viva. Así que redondear una esquina puede hacer que la misma pieza dure muchísimo más.',
    ),
  },
};

export default content;
