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
      kicker: l('Mannheim, 5 August 1888', 'Mannheim, 5 de agosto de 1888'),
      title: l('The first long drive', 'El primer viaje largo'),
      body: l(
        'Carl Benz had built a motor car, but people doubted it was good for anything. So before dawn, while Carl was still asleep, his wife Bertha took the car and set off with their sons Eugen, 15, and Richard, 13, to visit her mother in Pforzheim, 106 km away. Nobody had ever driven a car that far.',
        'Karl Benz había construido un automóvil, pero la gente dudaba de que sirviera para algo. Así que antes del amanecer, mientras Karl dormía, su esposa Bertha tomó el auto y salió con sus hijos Eugen, de 15 años, y Richard, de 13, a visitar a su madre en Pforzheim, a 106 km. Nadie había conducido un auto tan lejos.',
      ),
    },
    {
      kind: 'text',
      kicker: l('On the road', 'En el camino'),
      title: l('She fixed it as she went', 'Lo arregló sobre la marcha'),
      body: l(
        'There were no petrol stations, so she bought fuel, a cleaning solvent called ligroin, at a pharmacy in Wiesloch. She cleared a blocked fuel line with her hat pin, and when the wooden brakes wore down, a shoemaker nailed leather onto them. Those problems she could fix. The hills were a different kind of problem.',
        'No había gasolineras, así que compró combustible, un disolvente de limpieza llamado ligroína, en una farmacia de Wiesloch. Desatascó un conducto de combustible con su alfiler de sombrero y, cuando los frenos de madera se gastaron, un zapatero les clavó cuero. Esos problemas los pudo arreglar. Las cuestas eran otro tipo de problema.',
      ),
    },
    {
      kind: 'text',
      kicker: l('The hills', 'Las cuestas'),
      title: l('Too weak to climb', 'Sin fuerza para subir'),
      body: l(
        'The car had only two gears, and both were made for flat roads. On steep hills the small engine couldn’t turn the wheels with enough force, so the car slowed down and stopped, and the boys had to get out and push.',
        'El auto tenía solo dos marchas, y ambas estaban pensadas para el llano. En las cuestas empinadas el pequeño motor no podía girar las ruedas con suficiente fuerza, así que el auto se frenaba y se detenía, y los chicos tenían que bajarse a empujar.',
      ),
    },
    diagram(
      {
        kicker: l('Why gears help', 'Por qué ayudan los engranajes'),
        title: l('Small drives big', 'Chico mueve a grande'),
        caption: l(
          'The twisting force on a wheel or shaft is called torque. When a small gear drives a big one, the big one turns more slowly but with more torque. A big gear driving a small one does the opposite: faster, but weaker. A hill needs torque, so climbing needs a gear that turns the wheels slowly and strongly.',
          'La fuerza que hace girar una rueda o un eje se llama torque. Cuando un engranaje chico mueve a uno grande, el grande gira más lento pero con más torque. Uno grande que mueve a uno chico hace lo contrario: más rápido, pero con menos fuerza. Una cuesta pide torque, así que para subir hace falta una marcha que gire las ruedas lento y con fuerza.',
        ),
      },
      pairSvg,
    ),
    {
      kind: 'text',
      kicker: l('Her report', 'Su informe'),
      title: l('Add a gear for hills', 'Falta una marcha para cuestas'),
      body: l(
        'Bertha reached Pforzheim after dark and sent Carl a telegram. Back home, she told him what the trip had taught her, and one of her suggestions was an extra, lower gear for climbing hills. Today every car, and most bicycles, has low gears for exactly that job.',
        'Bertha llegó a Pforzheim ya de noche y le envió un telegrama a Karl. De vuelta en casa le contó lo que había aprendido en el viaje, y una de sus propuestas fue una marcha extra, más corta, para subir cuestas. Hoy todos los autos, y casi todas las bicicletas, tienen marchas cortas justo para eso.',
      ),
    },
    {
      kind: 'law',
      body: l(
        'Gears can’t add power. They only trade torque for speed: a small gear driving a big one gives more torque and less speed, and a big gear driving a small one gives more speed and less torque. That’s why you shift down to climb a hill: you accept going slower in order to push harder.',
        'Los engranajes no pueden sumar potencia. Solo cambian torque por velocidad: un engranaje chico que mueve a uno grande da más torque y menos velocidad, y uno grande que mueve a uno chico da más velocidad y menos torque. Por eso bajas de marcha para subir una cuesta: aceptas ir más lento para empujar con más fuerza.',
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
  sources: [
    { kind: 'story', title: 'Bertha Benz', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Bertha_Benz' },
    { kind: 'story', title: 'Bertha Benz', site: 'National Motor Museum, Beaulieu', url: 'https://nationalmotormuseum.org.uk/story-of-motoring/motoring-topics/international-womens-day-and-womens-history-month/bertha-benz/' },
    { kind: 'story', title: 'Bertha Benz Memorial Route', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Bertha_Benz_Memorial_Route' },
    { kind: 'story', title: 'Scientist of the Day: Bertha Benz, Pioneer of the Automotive Road Trip', site: 'Linda Hall Library', url: 'https://www.lindahall.org/about/news/scientist-of-the-day/bertha-benz/' },
    { kind: 'science', title: '9.2 The Second Condition for Equilibrium (torque)', site: 'OpenStax College Physics', url: 'https://openstax.org/books/college-physics/pages/9-2-the-second-condition-for-equilibrium' },
    { kind: 'science', title: 'Torque', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Torque' },
    { kind: 'science', title: 'Gear train', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Gear_train' },
    { kind: 'science', title: 'Bicycle gearing', site: 'Wikipedia', url: 'https://en.wikipedia.org/wiki/Bicycle_gearing' },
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
      'The output gear turns more slowly than the input gear, by the ratio of their teeth, and in exchange it gets that many times more torque. Torque × turning speed is the power, and it stays the same, apart from a little lost to friction. So a 3 to 1 gear pair gives three times the torque at a third of the speed.',
      'El engranaje de salida gira más lento que el de entrada, según la relación de dientes, y a cambio recibe esas mismas veces más torque. Torque × velocidad de giro es la potencia, y se mantiene, salvo un poco que se pierde por fricción. Así que un par de engranajes de 3 a 1 da el triple de torque a un tercio de la velocidad.',
    ),
  },
};

export default content;
