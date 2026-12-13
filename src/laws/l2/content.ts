import { l, num, tr } from '../../core/i18n';
import type { LawContent } from '../../core/types';
import { gearPath } from '../../ui/logo';
import { diagram, sliderVisual } from '../common';

const gearSvg = (cx: number, cy: number, teeth: number, r: number, color: string, spin: number) => {
  const d = gearPath(cx, cy, teeth, r, r - Math.max(4, r * 0.16), Math.max(3, r * 0.22));
  const anim = spin
    ? `<animateTransform attributeName="transform" type="rotate" from="0 ${cx} ${cy}" to="${spin > 0 ? 360 : -360} ${cx} ${cy}" dur="${Math.abs(spin).toFixed(2)}s" repeatCount="indefinite"/>`
    : '';
  return `<g><path d="${d}" fill="${color}" fill-rule="evenodd"/>${anim}</g>`;
};

const pairSvg = (en: boolean) => {
  const small = 13;
  const big = 34;
  return `<svg viewBox="0 0 320 180" role="img" aria-label="${en ? 'Two gear pairs' : 'Dos pares de engranajes'}">
  <text x="80" y="16" text-anchor="middle" fill="#9ba7b6" font-size="12" font-weight="700" letter-spacing="1.5">${en ? 'BIG DRIVES SMALL' : 'GRANDE MUEVE CHICO'}</text>
  <text x="240" y="16" text-anchor="middle" fill="#9ba7b6" font-size="12" font-weight="700" letter-spacing="1.5">${en ? 'SMALL DRIVES BIG' : 'CHICO MUEVE GRANDE'}</text>
  ${gearSvg(58, 86, 24, big, '#3fa7ff', 6)}${gearSvg(58 + big + small - 3, 86, 9, small, '#6c7787', -2.25)}
  ${gearSvg(186, 86, 9, small, '#3fa7ff', 2.25)}${gearSvg(186 + big + small - 3, 86, 24, big, '#6c7787', -6)}
  <text x="80" y="146" text-anchor="middle" fill="#edf1f6" font-size="13" font-weight="700">${en ? 'fast & weak' : 'rápido y débil'}</text>
  <text x="80" y="164" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'for flat roads' : 'para el llano'}</text>
  <text x="240" y="146" text-anchor="middle" fill="#ff7a1a" font-size="13" font-weight="700">${en ? 'slow & strong' : 'lento y fuerte'}</text>
  <text x="240" y="164" text-anchor="middle" fill="#9ba7b6" font-size="11">${en ? 'for hills' : 'para las cuestas'}</text>
</svg>`;
};

const content: LawContent = {
  storyTitle: l('Bertha’s drive', 'El viaje de Bertha'),
  storyWhere: l('Mannheim to Pforzheim, August 1888', 'De Mannheim a Pforzheim, agosto de 1888'),
  story: [
    {
      kind: 'text',
      kicker: l('Mannheim, August 1888', 'Mannheim, agosto de 1888'),
      title: l('A secret road trip', 'Un viaje en secreto'),
      body: l(
        'Before dawn, Bertha Benz rolls her husband’s Motorwagen out of the workshop without telling him. With her two teenage sons she sets off to visit her mother, 106 km away. No car has ever been driven that far.',
        'Antes del amanecer, Bertha Benz saca el Motorwagen de su marido del taller sin decirle nada. Con sus dos hijos adolescentes sale a visitar a su madre, a 106 km. Nadie ha conducido un auto tan lejos.',
      ),
    },
    {
      kind: 'text',
      kicker: l('On the road', 'En el camino'),
      title: l('Hat pins and shoe leather', 'Horquillas y cuero de zapatero'),
      body: l(
        'She buys fuel at a pharmacy, clears a blocked fuel line with her hat pin and has a shoemaker nail leather onto the wooden brake blocks. But one problem can’t be fixed with a hat pin.',
        'Compra combustible en una farmacia, desatasca un conducto con su horquilla y le pide a un zapatero que clave cuero en los frenos de madera. Pero hay un problema que no se arregla con una horquilla.',
      ),
    },
    {
      kind: 'text',
      kicker: l('The hills', 'Las cuestas'),
      title: l('Everybody out and push', 'Todos abajo a empujar'),
      body: l(
        'The car has two speeds, both made for flat roads. On every steep hill the little engine labours, slows down and gives up. Her sons jump out and push.',
        'El auto tiene dos velocidades, ambas pensadas para el llano. En cada cuesta empinada el motorcito se esfuerza, se frena y se rinde. Sus hijos se bajan a empujar.',
      ),
    },
    diagram(
      {
        kicker: l('The idea', 'La idea'),
        title: l('Small drives big', 'Chico mueve a grande'),
        caption: l(
          'A small gear turning a big one makes it turn slower, but with more twist (torque). A big gear driving a small one does the opposite. A hill needs twist.',
          'Un engranaje chico que mueve a uno grande lo hace girar más lento, pero con más fuerza de giro (torque). Uno grande que mueve a uno chico hace lo contrario. Una cuesta necesita torque.',
        ),
      },
      pairSvg,
    ),
    {
      kind: 'text',
      kicker: l('Her report', 'Su informe'),
      title: l('Add a gear for hills', 'Falta una marcha para cuestas'),
      body: l(
        'Back home, Bertha tells Karl what the trip taught her: the car needs another, lower gear for climbing. Every car, bike and lift since has one.',
        'De vuelta, Bertha le cuenta a Karl lo que aprendió en el viaje: el auto necesita otra marcha, más corta, para subir. Desde entonces todo auto, bici y ascensor la tiene.',
      ),
    },
    {
      kind: 'law',
      body: l(
        'Gears don’t create power. They trade: more twist at lower speed, or more speed with less twist. To climb, gear down and accept going slower.',
        'Los engranajes no crean potencia. Intercambian: más torque a menos velocidad, o más velocidad con menos torque. Para subir, baja de marcha y acepta ir más lento.',
      ),
    },
  ],
  quiz: [
    {
      id: 'l2q1',
      q: l('A 12-tooth gear drives a 36-tooth gear. Compared with the small gear, the big one turns…', 'Un engranaje de 12 dientes mueve a uno de 36. Comparado con el chico, el grande gira…'),
      options: [
        l('3× faster, with ⅓ of the torque', '3 veces más rápido, con ⅓ del torque'),
        l('⅓ as fast, with 3× the torque', 'a ⅓ de la velocidad, con 3 veces el torque'),
        l('at the same speed, with 3× the torque', 'a la misma velocidad, con 3 veces el torque'),
        l('⅓ as fast, with ⅓ of the torque', 'a ⅓ de la velocidad, con ⅓ del torque'),
      ],
      answer: 1,
      explain: l(
        '36 ÷ 12 = 3. The big gear turns once for every 3 turns of the small one, and it gets 3× the torque. Torque or speed: pick one.',
        '36 ÷ 12 = 3. El grande da una vuelta por cada 3 del chico, y recibe 3 veces el torque. Torque o velocidad: elige uno.',
      ),
    },
    {
      id: 'l2q2',
      q: l('Why does a bigger rear cog make a steep hill easier on a bike?', '¿Por qué un piñón trasero más grande hace más fácil una cuesta en bici?'),
      options: [
        l('Each pedal turn moves the bike less far, so it takes less force', 'Cada pedalada mueve la bici menos distancia, así que requiere menos fuerza'),
        l('It makes the chain stronger', 'Hace la cadena más fuerte'),
        l('It makes the bike lighter', 'Hace la bici más liviana'),
        l('It adds speed', 'Le suma velocidad'),
      ],
      answer: 0,
      explain: l(
        'Same work, spread over more pedal turns: less force on the pedals, more turns, lower speed.',
        'El mismo trabajo, repartido en más pedaladas: menos fuerza en los pedales, más vueltas, menos velocidad.',
      ),
    },
    {
      id: 'l2q3',
      q: l('A car in top gear struggles up a steep hill. Shifting down two gears…', 'Un auto en la marcha más larga sufre en una cuesta. Bajar dos marchas…'),
      options: [
        l('multiplies the torque at the wheels; the engine spins faster for the same road speed', 'multiplica el torque en las ruedas; el motor gira más rápido a la misma velocidad'),
        l('adds horsepower to the engine', 'le agrega caballos al motor'),
        l('makes the engine spin slower', 'hace que el motor gire más lento'),
        l('reduces the load on the wheels', 'reduce la carga sobre las ruedas'),
      ],
      answer: 0,
      explain: l(
        'A lower gear multiplies torque at the wheels. The engine spins faster to keep the same road speed: power stays about the same, it’s just traded differently.',
        'Una marcha más corta multiplica el torque en las ruedas. El motor gira más rápido para la misma velocidad: la potencia es casi la misma, solo se intercambia distinto.',
      ),
    },
  ],
  formula: {
    visual: (host) =>
      sliderVisual(host, {
        min: 6,
        max: 48,
        step: 3,
        value: 36,
        aria: l('Teeth on the driven gear', 'Dientes del engranaje movido'),
        viewBox: '0 0 320 210',
        draw: (n, en) => {
          const nIn = 12;
          const ratio = n / nIn;
          const rIn = 6 + nIn * 1.75;
          const rOut = 6 + n * 1.75;
          const cx1 = 62;
          const cx2 = cx1 + rIn + rOut - 4;
          const cy = 98;
          const tq = (v: number) => Math.min(120, 22 * v);
          return `
          ${gearSvg(cx1, cy, nIn, rIn, '#3fa7ff', 2)}
          ${gearSvg(cx2, cy, n, rOut, '#ff7a1a', -2 * ratio)}
          <text x="${cx1}" y="22" text-anchor="middle" fill="#3fa7ff" font-size="12" font-weight="700">${en ? 'IN' : 'ENTRA'}: ${nIn}</text>
          <text x="${Math.min(cx2, 268)}" y="22" text-anchor="middle" fill="#ff7a1a" font-size="12" font-weight="700">${en ? 'OUT' : 'SALE'}: ${n}</text>
          <rect x="16" y="182" width="${tq(1)}" height="10" rx="3" fill="#3fa7ff"/>
          <rect x="16" y="196" width="${tq(ratio)}" height="10" rx="3" fill="#ff7a1a"/>
          <text x="${20 + Math.max(tq(1), tq(ratio))}" y="200" fill="#9ba7b6" font-size="11">${en ? 'torque' : 'torque'}</text>`;
        },
        caption: (n) => {
          const r = n / 12;
          return tr(
            l(
              `Ratio ×${num(r, 2)}: the orange gear turns ${r >= 1 ? `${num(r, 2)}× slower` : `${num(1 / r, 2)}× faster`} with ${num(r, 2)}× the torque.`,
              `Relación ×${num(r, 2)}: el engranaje naranja gira ${r >= 1 ? `${num(r, 2)} veces más lento` : `${num(1 / r, 2)} veces más rápido`} con ${num(r, 2)} veces el torque.`,
            ),
          );
        },
      }),
    expr: '<b class="sym c1">T</b><sub>out</sub> = <b class="sym c1">T</b><sub>in</sub> × <b class="sym c2">N</b><sub>out</sub> ÷ <b class="sym c2">N</b><sub>in</sub>',
    legend: [
      { sym: 'T', text: l('torque: the twisting effect, force × lever arm, in N·m.', 'torque: el efecto de giro, fuerza × brazo, en N·m.'), color: 'var(--blue)' },
      { sym: 'N', text: l('number of teeth on each gear.', 'número de dientes de cada engranaje.'), color: 'var(--accent)' },
    ],
    reading: l(
      'The output gets the tooth ratio times more torque and turns that many times slower. Torque × speed (power) stays the same, minus a little friction.',
      'La salida recibe tantas veces más torque como indica la relación de dientes, y gira esas mismas veces más lento. Torque × velocidad (potencia) se mantiene, menos un poco de fricción.',
    ),
  },
};

export default content;
