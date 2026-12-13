import { h } from '../../core/dom';
import { l, tr, num } from '../../core/i18n';
import type { LawContent } from '../../core/types';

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
  <text x="205" y="54" text-anchor="middle" fill="#ff7a1a" font-size="12" font-weight="700">${en ? 'catgut belt' : 'correa de tripa'}</text>
  <!-- crank and man -->
  <circle cx="250" cy="82" r="20" fill="none" stroke="#9ba7b6" stroke-width="4"/>
  <line x1="250" y1="82" x2="268" y2="100" stroke="#edf1f6" stroke-width="4"/><circle cx="268" cy="100" r="4" fill="#edf1f6"/>
  <circle cx="295" cy="70" r="10" fill="none" stroke="#edf1f6" stroke-width="3"/>
  <path d="M295 80 L295 125 L283 160 M295 125 L307 160 M295 92 L270 100" stroke="#edf1f6" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M285 64 q10 -8 20 0" stroke="#9ba7b6" stroke-width="2" fill="none"/>
  <text x="262" y="182" text-anchor="middle" fill="#9ba7b6" font-size="12">${en ? 'hidden room' : 'cuarto oculto'}</text>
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
      title: l('A machine that never stops', 'Una máquina que nunca se detiene'),
      body: l(
        'Charles Redheffer charges visitors to see his wonder: a machine that keeps turning all by itself. No horse, no water wheel, no wind. He asks the city for money to build a bigger one.',
        'Charles Redheffer cobra entrada para ver su maravilla: una máquina que gira sola. Sin caballo, sin rueda de agua, sin viento. Le pide dinero a la ciudad para construir una más grande.',
      ),
    },
    {
      kind: 'text',
      kicker: l('The inspection', 'La inspección'),
      title: l('Quit thinking. Look.', 'Deja de pensar. Mira.'),
      body: l(
        'The city sends inspectors. They can’t take the machine apart, so they do the next best thing: they look very closely at its gears.',
        'La ciudad envía inspectores. No pueden desarmar la máquina, así que hacen lo siguiente mejor: miran muy de cerca sus engranajes.',
      ),
    },
    {
      kind: 'diagram',
      kicker: l('The clue', 'La pista'),
      title: l('Worn on the wrong side', 'Gastados del lado equivocado'),
      svg: '',
      caption: l(
        'Teeth wear on the face that does the pushing. These were worn as if the gear that was supposed to be driven was doing the driving. Something hidden was turning the machine.',
        'Los dientes se gastan en la cara que empuja. Estos estaban gastados como si el engranaje que debía ser movido fuera el que movía. Algo oculto hacía girar la máquina.',
      ),
    },
    {
      kind: 'text',
      kicker: l('New York, 1813', 'Nueva York, 1813'),
      title: l('The wobble', 'El bamboleo'),
      body: l(
        'Redheffer moves his show to New York. The engineer Robert Fulton watches it run and notices the speed rising and falling in a rhythm, just like a crank turned by hand. He pulls a few boards off the wall…',
        'Redheffer lleva su espectáculo a Nueva York. El ingeniero Robert Fulton la observa y nota que la velocidad sube y baja con un ritmo, igual que una manivela girada a mano. Arranca unas tablas de la pared…',
      ),
    },
    {
      kind: 'diagram',
      kicker: l('Behind the wall', 'Detrás de la pared'),
      title: l('Somebody was paying', 'Alguien estaba pagando'),
      svg: '',
      caption: l(
        '…and finds a catgut belt running through the wall to a hidden room, where an old man is turning a crank, chewing on a crust of bread.',
        '…y encuentra una correa de tripa que atraviesa la pared hasta un cuarto oculto, donde un anciano gira una manivela mientras mastica un mendrugo de pan.',
      ),
    },
    {
      kind: 'law',
      body: l(
        'No machine creates work. Levers, gears and pulleys only trade: less force for more distance, or more force for less. If a machine seems to give you something for nothing, look for the man with the crank.',
        'Ninguna máquina crea trabajo. Palancas, engranajes y poleas solo intercambian: menos fuerza por más distancia, o más fuerza por menos. Si una máquina parece darte algo a cambio de nada, busca al hombre de la manivela.',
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
  formula: {
    visual: workRects,
    expr: '<b class="sym c1">F</b>×<b class="sym c1">d</b><sub>in</sub> = <b class="sym c2">F</b>×<b class="sym c2">d</b><sub>out</sub>',
    legend: [
      { sym: 'F', text: l('force, in newtons (N). 10 N ≈ the weight of 1 kg.', 'fuerza, en newtons (N). 10 N ≈ el peso de 1 kg.'), color: 'var(--blue)' },
      { sym: 'd', text: l('distance it moves, in metres (m).', 'distancia que recorre, en metros (m).'), color: 'var(--blue)' },
      { sym: 'F×d', text: l('work, in joules (J). It is the area of the rectangle.', 'trabajo, en julios (J). Es el área del rectángulo.'), color: 'var(--accent2)' },
    ],
    reading: l(
      'What goes in as push × distance comes out as lift × distance. A machine can reshape the rectangle, never make it bigger. (Friction makes the output a little smaller.)',
      'Lo que entra como empuje × distancia sale como elevación × distancia. Una máquina puede cambiar la forma del rectángulo, nunca agrandarlo. (La fricción hace la salida un poco menor.)',
    ),
  },
};

// Diagrams depend on language, so build them lazily via getters.
Object.defineProperty(content.story[2], 'svg', { get: () => gearsSvg(tr(l('en', 'es')) === 'en') });
Object.defineProperty(content.story[4], 'svg', { get: () => crankSvg(tr(l('en', 'es')) === 'en') });

export default content;
