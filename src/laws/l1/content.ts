import { h } from '../../core/dom';
import { l, tr, num } from '../../core/i18n';
import type { LawContent } from '../../core/types';
import { diagram } from '../common';

const panel = (ox: number, title: string, found: boolean) => {
  const aT = (cx: number) => `${cx - 18},40 ${cx + 18},40 ${cx + 11},92 ${cx - 11},92`;
  const bT = (cx: number) => `${cx - 18},140 ${cx + 18},140 ${cx + 11},88 ${cx - 11},88`;
  const a1 = ox + 35;
  const a2 = ox + 115;
  const b = ox + 75;
  const wear = found
    ? `<line x1="${b + 18}" y1="140" x2="${b + 11}" y2="88" /><line x1="${a2 - 18}" y1="40" x2="${a2 - 11}" y2="92" />`
    : `<line x1="${a1 + 18}" y1="40" x2="${a1 + 11}" y2="92" /><line x1="${b - 18}" y1="140" x2="${b - 11}" y2="88" />`;
  return `
  <text x="${ox + 77}" y="16" text-anchor="middle" fill="#9ba7b6" font-size="12" font-weight="700" letter-spacing="1.5">${title}</text>
  <rect x="${ox + 4}" y="27" width="146" height="13" rx="3" fill="#3fa7ff" opacity="0.85"/>
  <polygon points="${aT(a1)}" fill="#3fa7ff" opacity="0.85"/><polygon points="${aT(a2)}" fill="#3fa7ff" opacity="0.85"/>
  <rect x="${ox + 4}" y="140" width="146" height="13" rx="3" fill="#6c7787"/>
  <polygon points="${bT(b)}" fill="#6c7787"/>
  <g stroke="#ff7a1a" stroke-width="6" stroke-linecap="round">${wear}</g>`;
};

const gearsSvg = (en: boolean) => `<svg viewBox="0 0 320 172" role="img" aria-label="${en ? 'Gear tooth wear' : 'Desgaste de los dientes'}">
  ${panel(0, en ? 'EXPECTED' : 'LO ESPERADO', false)}
  ${panel(166, en ? 'WHAT THEY SAW' : 'LO QUE VIERON', true)}
  <text x="77" y="168" text-anchor="middle" fill="#edf1f6" font-size="11">${en ? 'blue gear pushes grey' : 'el azul empuja al gris'}</text>
  <text x="243" y="168" text-anchor="middle" fill="#ff7a1a" font-size="11">${en ? 'grey gear pushes blue!' : '¡el gris empuja al azul!'}</text>
</svg>`;

const crankSvg = (en: boolean) => `<svg viewBox="0 0 320 190" role="img" aria-label="${en ? 'Hidden crank behind the wall' : 'Manivela oculta tras la pared'}">
  <rect x="0" y="160" width="320" height="4" fill="#2b3240"/>
  <!-- machine -->
  <line x1="40" y1="160" x2="55" y2="95" stroke="#9ba7b6" stroke-width="4"/><line x1="100" y1="160" x2="85" y2="95" stroke="#9ba7b6" stroke-width="4"/>
  <circle cx="70" cy="82" r="38" fill="none" stroke="#edf1f6" stroke-width="5"/>
  <g stroke="#edf1f6" stroke-width="3"><line x1="70" y1="44" x2="70" y2="120"/><line x1="32" y1="82" x2="108" y2="82"/><line x1="43" y1="55" x2="97" y2="109"/><line x1="97" y1="55" x2="43" y2="109"/></g>
  <circle cx="70" cy="82" r="7" fill="#ff7a1a"/>
  <text x="70" y="182" text-anchor="middle" fill="#9ba7b6" font-size="12">${en ? '“perpetual” machine' : 'máquina “perpetua”'}</text>
  <!-- wall -->
  <rect x="150" y="10" width="22" height="150" fill="#2b3240"/>
  <g stroke="#3a4352" stroke-width="2">${Array.from({ length: 9 }, (_, i) => `<line x1="150" y1="${22 + i * 16}" x2="172" y2="${12 + i * 16}"/>`).join('')}</g>
  <!-- belt -->
  <path d="M70 75 L250 62 M70 89 L250 102" stroke="#ff7a1a" stroke-width="3" fill="none" stroke-dasharray="7 4"/>
  <text x="205" y="54" text-anchor="middle" fill="#ff7a1a" font-size="12" font-weight="700">${en ? 'catgut cord' : 'cuerda de tripa'}</text>
  <!-- crank and man -->
  <circle cx="250" cy="82" r="20" fill="none" stroke="#9ba7b6" stroke-width="4"/>
  <line x1="250" y1="82" x2="268" y2="100" stroke="#edf1f6" stroke-width="4"/><circle cx="268" cy="100" r="4" fill="#edf1f6"/>
  <circle cx="295" cy="70" r="10" fill="none" stroke="#edf1f6" stroke-width="3"/>
  <path d="M295 80 L295 125 L283 160 M295 125 L307 160 M295 92 L270 100" stroke="#edf1f6" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M285 64 q10 -8 20 0" stroke="#9ba7b6" stroke-width="2" fill="none"/>
  <text x="262" y="182" text-anchor="middle" fill="#9ba7b6" font-size="12">${en ? 'hidden crank' : 'manivela oculta'}</text>
</svg>`;

/** Interactive "same area" picture: work in vs work out. */
function workRects(host: HTMLElement): () => void {
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg');
  svg.setAttribute('viewBox', '0 0 320 210');
  host.appendChild(svg);
  const label = h('div', { class: 'muted', style: { fontSize: '14px', margin: '6px 0 0' } });
  const input = h('input', { type: 'range', min: 1, max: 6, step: 0.1, value: 3, 'aria-label': 'ratio' }) as HTMLInputElement;
  host.append(input, label);
  const draw = () => {
    const r = Number(input.value);
    input.style.setProperty('--pct', `${((r - 1) / 5) * 100}%`);
    const Fo = 120; // load force (px)
    const Do = 22; // load distance (px)
    const Fi = Fo / r;
    const Di = Do * r;
    const base = 176;
    svg.innerHTML = `
      <text x="80" y="18" text-anchor="middle" fill="#3fa7ff" font-size="13" font-weight="700">${tr(l('YOU PUSH', 'TÚ EMPUJAS'))}</text>
      <text x="246" y="18" text-anchor="middle" fill="#ff5a5a" font-size="13" font-weight="700">${tr(l('LOAD RISES', 'LA CARGA SUBE'))}</text>
      <line x1="14" y1="${base}" x2="160" y2="${base}" stroke="#363f4f" stroke-width="2"/>
      <line x1="196" y1="${base}" x2="306" y2="${base}" stroke="#363f4f" stroke-width="2"/>
      <rect x="16" y="${base - Fi}" width="${Di}" height="${Fi}" fill="#3fa7ff" opacity="0.8" rx="2"/>
      <rect x="236" y="${base - Fo}" width="${Do}" height="${Fo}" fill="#ff5a5a" opacity="0.8" rx="2"/>
      <text x="${16 + Di / 2}" y="${base + 18}" text-anchor="middle" fill="#9ba7b6" font-size="11">${tr(l('distance', 'distancia'))}</text>
      <text x="${236 + Do / 2}" y="${base + 18}" text-anchor="middle" fill="#9ba7b6" font-size="11">${tr(l('distance', 'distancia'))}</text>
      <text x="${Math.max(30, 16 + Di + 6)}" y="${base - Fi / 2 + 4}" fill="#9ba7b6" font-size="11">${tr(l('force', 'fuerza'))}</text>
      <text x="${236 + Do + 6}" y="${base - Fo / 2 + 4}" fill="#9ba7b6" font-size="11">${tr(l('force', 'fuerza'))}</text>
      <text x="160" y="${base + 32}" text-anchor="middle" fill="#ffb020" font-size="12" font-weight="700">${tr(l('same area = same work', 'misma área = mismo trabajo'))}</text>`;
    label.textContent = tr(l(`Advantage ×${num(r, 1)}: your force is 1/${num(r, 1)} of the load, your hand moves ${num(r, 1)}× as far.`, `Ventaja ×${num(r, 1)}: tu fuerza es 1/${num(r, 1)} de la carga y tu mano recorre ${num(r, 1)} veces más.`));
  };
  input.addEventListener('input', draw);
  draw();
  return () => input.removeEventListener('input', draw);
}

const content: LawContent = {
  storyTitle: l('The machine that ran forever', 'La máquina que funcionaba para siempre'),
  storyWhere: l('Philadelphia & New York, 1812–13', 'Filadelfia y Nueva York, 1812–13'),
  story: [
    {
      kind: 'text',
      kicker: l('Philadelphia, 1812', 'Filadelfia, 1812'),
      title: l('A machine that ran by itself', 'Una máquina que andaba sola'),
      body: l(
        'Charles Redheffer charged visitors to see his invention: a machine that kept turning with no horse, water or wind to push it. A machine like that, a “perpetual motion” machine, would give free work forever, so it would be worth a fortune. Redheffer asked the city for money to build a bigger one.',
        'Charles Redheffer cobraba entrada para ver su invento: una máquina que seguía girando sin que la empujara un caballo, el agua o el viento. Una máquina así, de “movimiento perpetuo”, daría trabajo gratis para siempre, así que valdría una fortuna. Redheffer pidió dinero a la ciudad para construir una más grande.',
      ),
    },
    {
      kind: 'text',
      kicker: l('21 January 1813', '21 de enero de 1813'),
      title: l('The city sends inspectors', 'La ciudad envía inspectores'),
      body: l(
        'Before paying, the city sent eight inspectors. Redheffer let them look only through a barred window, and told them his machine was driving a second machine through a set of gears. One inspector, Nathan Sellers, had brought his son Coleman, and Coleman looked very closely at those gears.',
        'Antes de pagar, la ciudad envió a ocho inspectores. Redheffer solo les dejó mirar a través de una ventana con rejas, y les dijo que su máquina movía una segunda máquina a través de unos engranajes. Uno de los inspectores, Nathan Sellers, había llevado a su hijo Coleman, y Coleman miró muy de cerca esos engranajes.',
      ),
    },
    diagram(
      {
        kicker: l('The clue', 'La pista'),
        title: l('Worn on the wrong side', 'Gastados del lado equivocado'),
        caption: l(
          'When one gear drives another, its teeth press on the other gear’s teeth and wear on the side that does the pushing. Coleman saw the wear on the wrong side: the “second machine” was turning Redheffer’s, not the other way round. The power was coming from somewhere hidden.',
          'Cuando un engranaje mueve a otro, sus dientes aprietan los del otro y se gastan del lado que empuja. Coleman vio el desgaste del lado equivocado: la “segunda máquina” hacía girar la de Redheffer, y no al revés. La fuerza venía de algún lugar oculto.',
        ),
      },
      gearsSvg,
    ),
    {
      kind: 'text',
      kicker: l('New York, 1813', 'Nueva York, 1813'),
      title: l('An uneven speed', 'Una velocidad irregular'),
      body: l(
        'Found out in Philadelphia, Redheffer took his machine to New York. There the engineer Robert Fulton noticed that it didn’t turn smoothly: its speed kept changing, the way a crank does when a person turns it by hand. Convinced that someone was turning it, Fulton pulled some boards off the wall next to the machine.',
        'Descubierto en Filadelfia, Redheffer llevó su máquina a Nueva York. Allí el ingeniero Robert Fulton notó que no giraba de forma pareja: su velocidad cambiaba todo el tiempo, como una manivela cuando la gira una persona. Convencido de que alguien la estaba girando, Fulton arrancó unas tablas de la pared junto a la máquina.',
      ),
    },
    diagram(
      {
        kicker: l('Behind the wall', 'Detrás de la pared'),
        title: l('The real engine', 'El verdadero motor'),
        caption: l(
          'Behind the boards, a cord made of catgut ran up to the floor above. Upstairs, an old man was turning a crank with one hand and eating a crust of bread with the other. All the work the machine did came from his arm. The crowd smashed the machine, and Redheffer fled.',
          'Tras las tablas, una cuerda de tripa subía hasta el piso de arriba. Arriba, un anciano giraba una manivela con una mano y comía un mendrugo de pan con la otra. Todo el trabajo que hacía la máquina salía de su brazo. El público destrozó la máquina y Redheffer huyó.',
        ),
      },
      crankSvg,
    ),
    {
      kind: 'law',
      body: l(
        'In physics, work is a force moving something through a distance: force × distance. No machine gives out more work than you put in. Levers, gears and pulleys only trade one for the other: less force over a longer distance, or more force over a shorter one. So when a machine seems to give you something for nothing, look for the hidden crank.',
        'En física, trabajo es una fuerza que mueve algo a lo largo de una distancia: fuerza × distancia. Ninguna máquina entrega más trabajo del que le das. Palancas, engranajes y poleas solo cambian una cosa por la otra: menos fuerza a lo largo de más distancia, o más fuerza a lo largo de menos. Así que, cuando una máquina parece darte algo a cambio de nada, busca la manivela oculta.',
      ),
    },
  ],
  quiz: [
    {
      id: 'l1q1',
      q: l(
        'A ramp lets you push a 100 kg box (weight ≈ 1,000 N) up 1 m of height using only 250 N. How long must the ramp be, at least?',
        'Una rampa te deja subir una caja de 100 kg (peso ≈ 1000 N) a 1 m de altura empujando solo con 250 N. ¿Cuánto debe medir la rampa, como mínimo?',
      ),
      options: [l('1 m', '1 m'), l('2.5 m', '2,5 m'), l('4 m', '4 m'), l('10 m', '10 m')],
      answer: 2,
      explain: l(
        'Work in = work out: 250 N × d = 1,000 N × 1 m, so d = 4 m. A quarter of the force, four times the distance.',
        'Trabajo que entra = trabajo que sale: 250 N × d = 1000 N × 1 m, así que d = 4 m. Un cuarto de la fuerza, cuatro veces la distancia.',
      ),
    },
    {
      id: 'l1q2',
      q: l('Why could Redheffer’s machine never have been real?', '¿Por qué la máquina de Redheffer nunca pudo ser real?'),
      options: [
        l('Its gears were too small', 'Sus engranajes eran demasiado pequeños'),
        l('Machines can trade force for distance, but never create work', 'Las máquinas cambian fuerza por distancia, pero nunca crean trabajo'),
        l('It needed better bearings', 'Le faltaban mejores rodamientos'),
        l('It would only work in a vacuum', 'Solo funcionaría en el vacío'),
      ],
      answer: 1,
      explain: l(
        'A machine never puts out more work than goes in. If it keeps running and doing work, something is feeding it: here, a man with a crank.',
        'Una máquina nunca entrega más trabajo del que recibe. Si sigue girando y haciendo trabajo, algo la alimenta: aquí, un hombre con una manivela.',
      ),
    },
    {
      id: 'l1q3',
      q: l('You swap a 10 cm wrench for a 30 cm one to undo a stuck nut. What changes?', 'Cambias una llave de 10 cm por una de 30 cm para aflojar una tuerca trabada. ¿Qué cambia?'),
      options: [
        l('⅓ of the force, and your hand travels 3× as far', '⅓ de la fuerza, y tu mano recorre 3 veces más'),
        l('⅓ of the force, same hand travel', '⅓ de la fuerza, con el mismo recorrido'),
        l('You need 3× the force', 'Necesitas 3 veces más fuerza'),
        l('Nothing, the nut is the same', 'Nada, la tuerca es la misma'),
      ],
      answer: 0,
      explain: l(
        'Three times the lever arm: one third of the force, three times the distance per turn. Nothing is free.',
        'Tres veces el brazo de palanca: un tercio de la fuerza, tres veces la distancia por vuelta. Nada es gratis.',
      ),
    },
  ],
  sources: [
    { kind: 'story', title: 'Charles Redheffer', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Charles_Redheffer' },
    { kind: 'story', title: 'Redheffer’s Perpetual Motion Machine (1812)', site: 'The Museum of Hoaxes', url: 'https://hoaxes.org/archive/permalink/redheffers_perpetual_motion_machine' },
    { kind: 'story', title: 'Redheffer’s PMM-I (episode 438)', site: 'The Engines of Our Ingenuity, University of Houston', url: 'https://engines.egr.uh.edu/episode/438' },
    { kind: 'science', title: '7.1 Work: The Scientific Definition', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/7-1-work-the-scientific-definition' },
    { kind: 'science', title: '9.5 Simple Machines', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/9-5-simple-machines' },
    { kind: 'science', title: 'Mechanical advantage', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Mechanical_advantage' },
    { kind: 'science', title: 'Jack (device)', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Jack_(device)' },
    { kind: 'science', title: 'Perpetual Motion Machines: Working Against Physical Laws', site: 'Live Science', url: 'https://www.livescience.com/55944-perpetual-motion-machines.html' },
  ],
  formula: {
    visual: workRects,
    expr: '<b class="sym c1">F</b>×<b class="sym c1">d</b><sub>in</sub> = <b class="sym c2">F</b>×<b class="sym c2">d</b><sub>out</sub>',
    legend: [
      { sym: 'F', text: l('force, in newtons (N). 10 N ≈ the weight of 1 kg.', 'fuerza, en newtons (N). 10 N ≈ el peso de 1 kg.'), color: 'var(--blue)' },
      { sym: 'd', text: l('distance it moves, in metres (m).', 'distancia que recorre, en metros (m).'), color: 'var(--blue)' },
      { sym: 'F×d', text: l('work, in joules (J). It is the area of the rectangle.', 'trabajo, en julios (J). Es el área del rectángulo.'), color: 'var(--accent2)' },
    ],
    reading: l(
      'The work you put in is your push times how far your hand moves; the work you get out is the lift times how far the load rises. A machine can change the shape of that rectangle, tall and narrow or long and flat, but it can’t make it bigger. In fact friction always makes the output a little smaller.',
      'El trabajo que pones es tu empuje por lo que se mueve tu mano; el trabajo que obtienes es la fuerza que levanta por lo que sube la carga. Una máquina puede cambiar la forma de ese rectángulo, alto y estrecho o largo y bajo, pero no agrandarlo. De hecho, la fricción siempre hace la salida un poco menor.',
    ),
  },
};

export default content;
