import { l, num, tr, type L } from '../core/i18n';
import type { FixMetric } from '../laws/types';

// The nine complaints on Dani's car. Dani and the car are made up; each fault is a common real one.

export interface CasePart {
  id: string;
  /** Anatomy object to highlight and tap. */
  obj: string;
  name: L;
  reading: (fixed: boolean) => L;
}

export interface CaseFix {
  id: string;
  label: L;
  correct?: boolean;
}

export interface CaseResult {
  pass: boolean;
  headline: L;
  metrics: FixMetric[];
  /** Numbers for the 3D animation. */
  anim: Record<string, number>;
}

export interface CaseView {
  pos: [number, number, number];
  target: [number, number, number];
  fit: [number, number];
  xray?: boolean | 'all';
}

export interface CaseDef {
  id: string;
  law: number;
  title: L;
  says: L;
  test: L;
  view: CaseView;
  /** Wider view for the test, if it needs one. */
  testView?: CaseView;
  parts: CasePart[];
  fixes: CaseFix[];
  /** Result of the test with this fix applied (null: as the car arrived). */
  run(fix: string | null): CaseResult;
  whyLaw: L;
  lawHint: L;
  debrief: L;
}

const m = (label: L, value: string, state: FixMetric['state'] = ''): FixMetric => ({ label, value, state });
const same = (txt: L) => () => txt;

/** Steering-wheel shake (mm) at v km/h, for a wheel that shakes worst at 100 km/h. */
export function shakeAt(peak: number, v: number): number {
  return peak * Math.exp(-(((v - 100) / 12) ** 2)) + 0.1;
}

const RAMP_VIEW: CaseView = { pos: [0.8, 1.8, 6.6], target: [0.3, 0.75, 0], fit: [6.2, 2.4] };

export const CASES: CaseDef[] = [
  // ------------------------------------------------------------ Law 8
  {
    id: 'shake',
    law: 8,
    title: l('Shakes at 100 km/h', 'Vibra a 100 km/h'),
    says: l(
      'At about 100 km/h the steering wheel shakes in my hands. At 80 it’s smooth, and at 120 it calms down again.',
      'A unos 100 km/h el volante me tiembla en las manos. A 80 va suave, y a 120 se calma otra vez.',
    ),
    test: l('Rolling road: speed up from 60 to 130 km/h', 'Banco de rodillos: acelerar de 60 a 130 km/h'),
    view: { pos: [3.9, 1.9, 3.4], target: [0.8, 0.6, 0.35], fit: [3.4, 1.6], xray: true },
    parts: [
      {
        id: 'wheel',
        obj: 'wheelFL',
        name: l('Front-left wheel', 'Rueda delantera izquierda'),
        reading: (f) =>
          f
            ? l('On the balancing machine: less than 5 g out. A new weight is on the rim.', 'En la máquina de equilibrar: menos de 5 g de diferencia. Tiene un contrapeso nuevo en la llanta.')
            : l(
                'On the balancing machine it is 45 g heavier on one side. There is a clean patch on the rim where a balance weight used to be stuck.',
                'En la máquina de equilibrar pesa 45 g más de un lado. En la llanta hay una marca limpia donde antes había un contrapeso pegado.',
              ),
      },
      {
        id: 'pressure',
        obj: 'wheelFR',
        name: l('Tyre pressures', 'Presión de los neumáticos'),
        reading: same(l('2.3 bar in all four, as the sticker on the door says.', '2,3 bar en las cuatro, como dice la etiqueta de la puerta.')),
      },
      {
        id: 'joints',
        obj: 'frontSprings',
        name: l('Steering and suspension joints', 'Rótulas de dirección y suspensión'),
        reading: same(l('No play anywhere when you rock the wheels by hand.', 'Ninguna holgura al mover las ruedas con la mano.')),
      },
    ],
    fixes: [
      { id: 'pressure', label: l('Pump all four tyres up to 2.8 bar', 'Inflar los cuatro neumáticos a 2,8 bar') },
      { id: 'align', label: l('Do a wheel alignment', 'Hacer una alineación de ruedas') },
      { id: 'balance', label: l('Balance the front-left wheel', 'Equilibrar la rueda delantera izquierda'), correct: true },
      { id: 'dampers', label: l('Fit new front shock absorbers', 'Poner amortiguadores delanteros nuevos') },
    ],
    run(fix) {
      const peak = fix === 'balance' ? 0.2 : fix === 'dampers' ? 3.0 : fix === 'pressure' ? 3.5 : 3.9;
      const worst = shakeAt(peak, 100);
      const pass = worst < 1;
      const v = (x: number) => `${num(x, 1)} mm`;
      const headline = pass
        ? l('Smooth all the way from 60 to 130 km/h. The worst shake is 0.3 mm.', 'Suave de 60 a 130 km/h. La peor vibración es de 0,3 mm.')
        : fix === 'dampers'
          ? l(
              'A little less, but the steering still shakes at 100 km/h: 3.1 mm. New shock absorbers calm the bounce; they don’t remove what is pushing it.',
              'Un poco menos, pero el volante sigue temblando a 100 km/h: 3,1 mm. Los amortiguadores nuevos calman el rebote; no quitan lo que lo empuja.',
            )
          : fix
            ? l('No better: the steering still shakes hard around 100 km/h.', 'No mejora: el volante sigue temblando fuerte cerca de 100 km/h.')
            : l(
                'The shake grows from 85 km/h, peaks at 100 km/h (4 mm at the steering wheel) and fades again by 120.',
                'La vibración crece desde 85 km/h, llega al máximo a 100 km/h (4 mm en el volante) y se apaga otra vez hacia 120.',
              );
      return {
        pass,
        headline,
        metrics: [
          m(l('Shake at 80 km/h', 'Vibración a 80'), v(shakeAt(peak, 80)), 'ok'),
          m(l('At 100 km/h', 'A 100 km/h'), v(worst), pass ? 'ok' : 'bad'),
          m(l('At 130 km/h', 'A 130 km/h'), v(shakeAt(peak, 130)), 'ok'),
        ],
        anim: { peak },
      };
    },
    whyLaw: l(
      'A wheel that is heavier on one side tugs on its axle once every turn. At 100 km/h this wheel turns about 14 times a second, and 14 times a second happens to be the rhythm the front suspension likes to shake at. Tugs in step with a natural rhythm add up, like pushes on a swing: that’s resonance. Slower or faster, the tugs fall out of step and the shake fades.',
      'Una rueda que pesa más de un lado tira de su eje una vez en cada vuelta. A 100 km/h esta rueda gira unas 14 veces por segundo, y 14 veces por segundo resulta ser el ritmo al que le gusta vibrar a la suspensión delantera. Los tirones al compás de un ritmo natural se suman, como los empujones a un columpio: eso es resonancia. Más lento o más rápido, los tirones se descompasan y la vibración se apaga.',
    ),
    lawHint: l(
      'Look at when it happens: only around one speed, and it fades above and below it. What makes a shake grow at one particular rhythm?',
      'Fíjate en cuándo pasa: solo cerca de una velocidad, y se apaga por encima y por debajo. ¿Qué hace crecer una vibración a un ritmo concreto?',
    ),
    debrief: l(
      'A lost 45 g balance weight left the wheel heavy on one side. At 100 km/h it tugged on the suspension 14 times a second, right at the rhythm the front end likes to shake at, so each tug added to the last. Balanced, the wheel has nothing to tug with, so there is nothing to build up.',
      'Un contrapeso de 45 g perdido dejó la rueda más pesada de un lado. A 100 km/h tiraba de la suspensión 14 veces por segundo, justo al ritmo al que le gusta vibrar a la parte delantera, así que cada tirón se sumaba al anterior. Equilibrada, la rueda ya no tiene con qué tirar, y no hay nada que se acumule.',
    ),
  },

  // ------------------------------------------------------------ Law 3
  {
    id: 'battery',
    law: 3,
    title: l('Flat battery', 'Batería descargada'),
    says: l(
      'If I leave it parked for two days, it won’t start: the battery is flat. A jump start gets it going, and then it’s fine all day.',
      'Si lo dejo aparcado dos días, no arranca: la batería está descargada. Con unos cables lo arranco y luego anda bien todo el día.',
    ),
    test: l('Park it for two nights with everything off, then try to start it', 'Dejarlo aparcado dos noches con todo apagado y luego intentar arrancarlo'),
    view: { pos: [-0.4, 2.6, 5.4], target: [-0.1, 0.55, 0], fit: [4.6, 1.6], xray: true },
    parts: [
      {
        id: 'battery',
        obj: 'battery',
        name: l('Battery', 'Batería'),
        reading: same(
          l(
            'On the bench it charges fully, holds 12.7 V and passes a load test. It is a healthy 45 Ah battery.',
            'En el banco carga del todo, mantiene 12,7 V y pasa la prueba de carga. Es una batería sana de 45 Ah.',
          ),
        ),
      },
      {
        id: 'alternator',
        obj: 'alternator',
        name: l('Alternator', 'Alternador'),
        reading: same(l('With the engine running it gives the battery 14.3 V. It charges properly.', 'Con el motor en marcha le da 14,3 V a la batería. Carga bien.')),
      },
      {
        id: 'bootlight',
        obj: 'bootLight',
        name: l('Boot light', 'Luz del maletero'),
        reading: (f) =>
          f
            ? l('The new switch turns the light off when the lid closes. The bulb is cold.', 'El interruptor nuevo apaga la luz al cerrar la tapa. La bombilla está fría.')
            : l(
                'The bulb is warm, though the boot has been shut for an hour! Its switch is broken, so the light never goes off.',
                '¡La bombilla está tibia, aunque el maletero lleva una hora cerrado! Su interruptor está roto, así que la luz nunca se apaga.',
              ),
      },
      {
        id: 'radio',
        obj: 'radio',
        name: l('Radio and alarm', 'Radio y alarma'),
        reading: same(l('Together they draw 0.02 A while the car is locked. That’s normal.', 'Juntas consumen 0,02 A con el auto cerrado. Es normal.')),
      },
    ],
    fixes: [
      { id: 'newbatt', label: l('Fit a new battery', 'Poner una batería nueva') },
      { id: 'charge', label: l('Charge the battery overnight', 'Cargar la batería toda la noche') },
      { id: 'alternator', label: l('Fit a new alternator', 'Poner un alternador nuevo') },
      { id: 'switch', label: l('Replace the boot-light switch', 'Cambiar el interruptor de la luz del maletero'), correct: true },
    ],
    run(fix) {
      const ok = fix === 'switch';
      const draw = ok ? 0.03 : 0.87;
      const left = ok ? 97 : 7;
      return {
        pass: ok,
        headline: ok
          ? l(
              'Starts first time. Parked, the car now draws only 0.03 A: after two nights the battery is still 97% full.',
              'Arranca a la primera. Aparcado, el auto ahora consume solo 0,03 A: tras dos noches la batería sigue llena al 97 %.',
            )
          : fix === 'newbatt'
            ? l(
                'The new battery is flat again on the second morning. A fresh store of energy still empties if something keeps using it.',
                'La batería nueva vuelve a estar descargada la segunda mañana. Una reserva de energía nueva también se vacía si algo la sigue gastando.',
              )
            : fix
              ? l('Flat again after two nights: something still draws 0.87 A while the car is parked.', 'Descargada otra vez tras dos noches: algo sigue consumiendo 0,87 A con el auto aparcado.')
              : l(
                  'Won’t start. While it was parked, something drew 0.87 A all day and all night: after two nights only 7% of the charge was left.',
                  'No arranca. Mientras estaba aparcado, algo consumió 0,87 A de día y de noche: tras dos noches solo quedaba el 7 % de la carga.',
                ),
        metrics: [
          m(l('Parked draw', 'Consumo parado'), `${num(draw, 2)} A`, ok ? 'ok' : 'bad'),
          m(l('After 2 nights', 'Tras 2 noches'), `${left} %`, ok ? 'ok' : 'bad'),
          m(l('Starts?', '¿Arranca?'), ok ? '✓' : '✗', ok ? 'ok' : 'bad'),
        ],
        anim: { draw, left },
      };
    },
    whyLaw: l(
      'A battery is a store of energy, and stored energy can’t just vanish: if it’s empty after two days, something turned it into something else. 0.87 A at 12 V is about 10 W, like a small bulb. Over 48 hours that adds up to about 0.5 kWh, nearly all the 0.54 kWh this battery holds (12 V × 45 Ah). Find what is getting warm, and you’ve found where the energy went.',
      'Una batería es una reserva de energía, y la energía guardada no puede desaparecer sin más: si está vacía tras dos días, algo la convirtió en otra cosa. 0,87 A a 12 V son unos 10 W, como una bombilla pequeña. En 48 horas eso suma unos 0,5 kWh, casi todos los 0,54 kWh que guarda esta batería (12 V × 45 Ah). Encuentra lo que se está calentando y habrás encontrado a dónde fue la energía.',
    ),
    lawHint: l(
      'Nothing moves while the car is parked. Ask a different question: the battery’s energy was there on Friday and gone by Sunday. Where can energy go?',
      'Con el auto aparcado nada se mueve. Hazte otra pregunta: la energía de la batería estaba ahí el viernes y el domingo ya no. ¿A dónde puede ir la energía?',
    ),
    debrief: l(
      'A broken switch kept the boot light on behind the closed lid, day and night. 10 W doesn’t sound like much, but power multiplied by time is energy: in 48 hours it emptied the battery. The warm bulb was the clue, because energy that seems lost usually ends up as heat somewhere. A new battery would only have hidden the leak for a few more hours.',
      'Un interruptor roto mantenía encendida la luz del maletero detrás de la tapa cerrada, de día y de noche. 10 W no parecen mucho, pero potencia por tiempo es energía: en 48 horas vació la batería. La bombilla tibia era la pista, porque la energía que parece perdida suele acabar como calor en algún sitio. Una batería nueva solo habría escondido la fuga unas horas más.',
    ),
  },

  // ------------------------------------------------------------ Law 1
  {
    id: 'handbrake',
    law: 1,
    title: l('Handbrake won’t hold', 'El freno de mano no sujeta'),
    says: l(
      'I have to pull the handbrake right up to the top, and on our steep street the car still creeps backwards. And I pull really hard!',
      'Tengo que subir el freno de mano hasta arriba del todo, y en nuestra calle empinada el auto igual se va hacia atrás. ¡Y tiro muy fuerte!',
    ),
    test: l('Park on a 15% slope and pull the handbrake hard', 'Aparcar en una cuesta del 15 % y tirar fuerte del freno de mano'),
    view: { pos: [0.6, 2.7, 3.5], target: [-0.5, 0.4, 0], fit: [3.2, 1.4], xray: true },
    testView: RAMP_VIEW,
    parts: [
      {
        id: 'lever',
        obj: 'lever',
        name: l('Handbrake lever', 'Palanca del freno de mano'),
        reading: (f) =>
          f
            ? l('Firm after 4 clicks.', 'Firme a los 4 clics.')
            : l('It comes up 11 clicks before it stops against its top. The handbook says 3 to 5.', 'Sube 11 clics hasta que choca con su tope. El manual dice de 3 a 5.'),
      },
      {
        id: 'cable',
        obj: 'cable',
        name: l('Handbrake cable', 'Cable del freno de mano'),
        reading: (f) =>
          f
            ? l('Adjusted: it starts pulling on the brakes as soon as the lever moves.', 'Ajustado: empieza a tirar de los frenos en cuanto se mueve la palanca.')
            : l(
                'Old and stretched. At the adjuster there are about 2 cm of slack before the cable even starts pulling on the brakes.',
                'Viejo y estirado. En el tensor hay unos 2 cm de juego antes de que el cable empiece siquiera a tirar de los frenos.',
              ),
      },
      {
        id: 'rear',
        obj: 'brakeRL',
        name: l('Rear brakes', 'Frenos traseros'),
        reading: same(l('Pads 7 mm thick, discs smooth. They grip well when the cable pulls on them.', 'Pastillas de 7 mm, discos lisos. Agarran bien cuando el cable tira de ellos.')),
      },
    ],
    fixes: [
      { id: 'lever', label: l('Fit a longer handbrake lever', 'Poner una palanca de freno de mano más larga') },
      { id: 'pads', label: l('Fit new rear brake pads', 'Poner pastillas traseras nuevas') },
      { id: 'adjust', label: l('Take up the slack at the cable adjuster', 'Quitar el juego en el tensor del cable'), correct: true },
    ],
    run(fix) {
      const ok = fix === 'adjust';
      const clicks = ok ? 4 : fix === 'pads' ? 10 : 11;
      const roll = ok ? 0 : 0.4;
      return {
        pass: ok,
        headline: ok
          ? l('Firm after 4 clicks, and the car holds still on the 15% slope.', 'Firme a los 4 clics, y el auto se queda quieto en la cuesta del 15 %.')
          : fix === 'lever'
            ? l(
                'Easier to pull, but the lever still hits its top after 11 clicks and the car still creeps back. More leverage can’t add travel that isn’t there.',
                'Cuesta menos tirar, pero la palanca sigue llegando a su tope a los 11 clics y el auto se sigue yendo hacia atrás. Más palanca no añade el recorrido que falta.',
              )
            : fix === 'pads'
              ? l('Barely different: 10 clicks, and the car still creeps back. The pads were fine.', 'Casi igual: 10 clics, y el auto se sigue yendo hacia atrás. Las pastillas estaban bien.')
              : l(
                  'The lever comes up 11 clicks to its top stop, and the car still creeps back: 40 cm in 10 seconds.',
                  'La palanca sube 11 clics hasta su tope y el auto igual se va hacia atrás: 40 cm en 10 segundos.',
                ),
        metrics: [
          m(l('Lever travel', 'Palanca'), `${clicks} ${tr(l('clicks', 'clics'))}${ok ? '' : ' ⤒'}`, ok ? 'ok' : 'bad'),
          m(l('Rolled back', 'Se fue atrás'), ok ? '0 cm' : '40 cm', ok ? 'ok' : 'bad'),
        ],
        anim: { clicks, roll },
      };
    },
    whyLaw: l(
      'A handbrake is a chain of levers. Your hand moves the lever about 20 cm to move the brake pads just a few millimetres, and in return a 200 N pull becomes a squeeze of thousands of newtons. That trade only works while the lever’s travel goes into the brakes. Here a stretched cable wastes most of it on slack, so the lever reaches its top before the pads are squeezed hard. Pulling harder can’t help: at the top, there is no distance left to trade for force.',
      'Un freno de mano es una cadena de palancas. Tu mano mueve la palanca unos 20 cm para mover las pastillas apenas unos milímetros, y a cambio un tirón de 200 N se convierte en un apriete de miles de newtons. Ese intercambio solo funciona mientras el recorrido de la palanca llega a los frenos. Aquí un cable estirado gasta casi todo en juego, así que la palanca llega a su tope antes de apretar fuerte las pastillas. Tirar más fuerte no ayuda: arriba ya no queda distancia que cambiar por fuerza.',
    ),
    lawHint: l(
      'The driver pulls as hard as they can and the lever still reaches the top. Force isn’t what’s missing; something is using up the distance. Which law trades force for distance?',
      'Se tira con toda la fuerza y la palanca igual llega arriba. No falta fuerza: algo se está gastando la distancia. ¿Qué ley cambia fuerza por distancia?',
    ),
    debrief: l(
      'A handbrake trades your long, light pull for a short, strong squeeze. The stretched cable spent most of the lever’s travel on slack, so nothing was left for squeezing. Taking up the slack gave the travel back: the squeeze now starts at the first click and is firm by the fourth. Pulling harder, or a longer lever, could never fix a shortage of distance.',
      'Un freno de mano cambia tu tirón largo y suave por un apriete corto y fuerte. El cable estirado gastaba casi todo el recorrido de la palanca en juego, así que no quedaba nada para apretar. Al quitar el juego volvió el recorrido: el apriete empieza en el primer clic y es firme en el cuarto. Tirar más fuerte, o una palanca más larga, nunca arreglarían la falta de distancia.',
    ),
  },

  // ------------------------------------------------------------ Law 9
  {
    id: 'overheat',
    law: 9,
    title: l('Runs hot everywhere', 'Se calienta en todas partes'),
    says: l(
      'After 15 minutes the temperature needle climbs into the red, even on the motorway. Last month a garage replaced the fan fuse, but nothing changed.',
      'A los 15 minutos la aguja de temperatura sube hasta el rojo, incluso en la autopista. El mes pasado un taller cambió el fusible del ventilador, pero no cambió nada.',
    ),
    test: l('Drive for 20 minutes: motorway, then town', 'Conducir 20 minutos: autopista y luego ciudad'),
    view: { pos: [3.3, 2.3, 1.9], target: [1.45, 0.6, 0], fit: [1.7, 1.0], xray: true },
    parts: [
      {
        id: 'thermostat',
        obj: 'thermostat',
        name: l('Thermostat', 'Termostato'),
        reading: (f) =>
          f
            ? l('In the pan of hot water, the new one starts to open at 90 °C, its rated temperature.', 'En la olla de agua caliente, el nuevo empieza a abrirse a 90 °C, su temperatura nominal.')
            : l(
                'Taken out and put in a pan of water at 95 °C, it stays shut. It is rated to start opening at 90 °C.',
                'Sacado y metido en una olla con agua a 95 °C, se queda cerrado. Su temperatura nominal de apertura es 90 °C.',
              ),
      },
      {
        id: 'hose',
        obj: 'topHose',
        name: l('Top radiator hose', 'Manguera superior del radiador'),
        reading: (f) =>
          f
            ? l('Hot, like the engine: coolant is flowing to the radiator.', 'Caliente, como el motor: el refrigerante está llegando al radiador.')
            : l(
                'With the engine at 115 °C, this hose is barely warm. Hot coolant isn’t reaching the radiator.',
                'Con el motor a 115 °C, esta manguera está apenas tibia. El refrigerante caliente no llega al radiador.',
              ),
      },
      {
        id: 'fan',
        obj: 'fan',
        name: l('Radiator fan', 'Ventilador del radiador'),
        reading: same(l('It switches on when the engine gets hot. The new fuse and the motor are fine.', 'Se enciende cuando el motor se calienta. El fusible nuevo y el motor están bien.')),
      },
      {
        id: 'coolant',
        obj: 'radiator',
        name: l('Coolant level', 'Nivel de refrigerante'),
        reading: same(l('Full, between MIN and MAX. No leaks.', 'Lleno, entre MIN y MAX. Sin fugas.')),
      },
    ],
    fixes: [
      { id: 'fan', label: l('Fit a stronger radiator fan', 'Poner un ventilador más potente') },
      { id: 'thermostat', label: l('Fit a new thermostat', 'Poner un termostato nuevo'), correct: true },
      { id: 'radiator', label: l('Fit a bigger radiator', 'Poner un radiador más grande') },
      { id: 'coolant', label: l('Top up the coolant', 'Rellenar el refrigerante') },
    ],
    run(fix) {
      const ok = fix === 'thermostat';
      const eng = ok ? 90 : 118;
      const hose = ok ? 86 : 38;
      return {
        pass: ok,
        headline: ok
          ? l('The needle settles at 90 °C and stays there, on the motorway and in town.', 'La aguja se queda en 90 °C, en la autopista y en la ciudad.')
          : fix === 'fan' || fix === 'radiator'
            ? l(
                'Still climbs to 118 °C. The radiator stays cold: the heat isn’t getting there, so more air or more radiator can’t help.',
                'Sigue subiendo a 118 °C. El radiador sigue frío: el calor no llega hasta él, así que más aire o más radiador no ayudan.',
              )
            : fix === 'coolant'
              ? l('It was already full. 118 °C again after 15 minutes.', 'Ya estaba lleno. Otra vez 118 °C a los 15 minutos.')
              : l(
                  'The engine passes 100 °C at minute 9 and reaches 118 °C by minute 15. The fan runs, yet the top hose stays barely warm.',
                  'El motor pasa de 100 °C en el minuto 9 y llega a 118 °C en el minuto 15. El ventilador funciona, pero la manguera de arriba sigue apenas tibia.',
                ),
        metrics: [
          m(l('Engine', 'Motor'), `${eng} °C`, ok ? 'ok' : 'bad'),
          m(l('Top hose', 'Manguera sup.'), `${hose} °C`, ok ? 'ok' : 'warn'),
          m(l('Fan', 'Ventilador'), tr(l('runs', 'funciona')), 'ok'),
        ],
        anim: { eng, hose },
      };
    },
    whyLaw: l(
      'Heat only leaves the engine if something carries it away: the coolant soaks it up and flows to the radiator, where the passing air takes it. The door to the radiator is the thermostat, and heat itself opens it: a small capsule of wax melts and swells at its rated temperature (90 °C on this car) and pushes the valve open. Stuck shut, the coolant just circles inside the hot engine and the heat has nowhere to go.',
      'El calor solo sale del motor si algo se lo lleva: el refrigerante lo absorbe y fluye hasta el radiador, donde el aire que pasa se lo lleva. La puerta al radiador es el termostato, y la abre el propio calor: una pequeña cápsula de cera se derrite y se hincha a su temperatura nominal (90 °C en este auto) y empuja la válvula para abrirla. Si se atasca cerrado, el refrigerante solo da vueltas dentro del motor caliente y el calor no tiene por dónde salir.',
    ),
    lawHint: l(
      'The engine makes heat all the time. The question is where that heat goes, and what lets it out. Which law is about heat moving?',
      'El motor produce calor todo el tiempo. La pregunta es a dónde va ese calor y qué lo deja salir. ¿Qué ley habla del calor que se mueve?',
    ),
    debrief: l(
      'The thermostat was stuck shut, so the hot coolant never reached the radiator. That’s why the top hose stayed cold while the engine boiled, and why the fan couldn’t help: it was cooling a radiator with no heat in it. Last time the fuse was changed without testing what was really wrong. A new thermostat opens at 90 °C, heat flows to the radiator, and the needle stays in the middle.',
      'El termostato estaba atascado cerrado, así que el refrigerante caliente nunca llegaba al radiador. Por eso la manguera de arriba seguía fría mientras el motor hervía, y por eso el ventilador no podía ayudar: enfriaba un radiador sin calor. La vez anterior se cambió el fusible sin probar qué fallaba de verdad. Un termostato nuevo se abre a 90 °C, el calor fluye al radiador y la aguja se queda en el medio.',
    ),
  },

  // ------------------------------------------------------------ Law 4
  {
    id: 'sag',
    law: 4,
    title: l('Sits low at the back', 'Va bajo de atrás'),
    says: l(
      'With the family and the luggage in, the back sits really low and it bangs over speed bumps. The seller said it “just needs new shocks”.',
      'Con la familia y el equipaje dentro, la parte de atrás queda muy baja y golpea en los badenes. El vendedor dijo que “solo necesita amortiguadores nuevos”.',
    ),
    test: l('Load 300 kg in the back, measure how far it drops, then drive over a speed bump', 'Cargar 300 kg atrás, medir cuánto baja y pasar por un badén'),
    view: { pos: [-4.3, 1.6, 3.4], target: [-1.1, 0.5, 0], fit: [3.0, 1.5], xray: true },
    parts: [
      {
        id: 'springs',
        obj: 'rearSprings',
        name: l('Rear springs', 'Resortes traseros'),
        reading: (f) =>
          f
            ? l('The right springs for this model.', 'Los resortes correctos para este modelo.')
            : l(
                'The paint code says these springs are for the lighter 3-door model. They are 40% softer than the ones this car should have.',
                'El código de pintura dice que estos resortes son del modelo de 3 puertas, más liviano. Son un 40 % más blandos que los que debería llevar este auto.',
              ),
      },
      {
        id: 'dampers',
        obj: 'rearDampers',
        name: l('Rear shock absorbers', 'Amortiguadores traseros'),
        reading: same(
          l(
            'No oil leaks. Push the back down and let go: it settles after one bounce. They work.',
            'Sin fugas de aceite. Empuja la parte de atrás hacia abajo y suelta: se asienta tras un rebote. Funcionan.',
          ),
        ),
      },
      {
        id: 'stops',
        obj: 'bumpStops',
        name: l('Bump stops', 'Topes de suspensión'),
        reading: same(l('Squashed and scuffed: the suspension has been hitting them hard.', 'Aplastados y raspados: la suspensión ha estado golpeándolos fuerte.')),
      },
    ],
    fixes: [
      { id: 'dampers', label: l('Fit new rear shock absorbers', 'Poner amortiguadores traseros nuevos') },
      { id: 'springs', label: l('Fit the right rear springs for this model', 'Poner los resortes traseros correctos para este modelo'), correct: true },
      { id: 'tyres', label: l('Pump the rear tyres up to 3.5 bar', 'Inflar los neumáticos traseros a 3,5 bar') },
      { id: 'stops', label: l('Fit taller bump stops', 'Poner topes de suspensión más altos') },
    ],
    run(fix) {
      const ok = fix === 'springs';
      const drop = ok ? 5.4 : fix === 'tyres' ? 8.6 : 9.0;
      const bang = ok ? 0 : 1;
      return {
        pass: ok,
        headline: ok
          ? l('With 300 kg in, the back drops 5.4 cm, as it should, and rolls over the bump without a bang.', 'Con 300 kg dentro, la parte de atrás baja 5,4 cm, como debe, y pasa el badén sin golpear.')
          : fix === 'dampers'
            ? l(
                'Still drops 9 cm and bangs over the bump. Shock absorbers slow the bouncing down; they don’t hold the car up.',
                'Sigue bajando 9 cm y golpea en el badén. Los amortiguadores frenan el rebote; no sostienen el auto.',
              )
            : fix === 'stops'
              ? l('Still sits 9 cm low, and now it hits the taller stops even sooner.', 'Sigue 9 cm más bajo, y ahora golpea los topes más altos aún antes.')
              : fix === 'tyres'
                ? l('Barely different: it drops 8.6 cm and still bangs. And over-inflated tyres grip worse.', 'Casi igual: baja 8,6 cm y sigue golpeando. Y los neumáticos demasiado inflados agarran peor.')
                : l(
                    'With 300 kg in, the back drops 9 cm. Over the bump the suspension runs out of travel and bangs into its stops.',
                    'Con 300 kg dentro, la parte de atrás baja 9 cm. En el badén la suspensión se queda sin recorrido y golpea contra sus topes.',
                  ),
        metrics: [
          m(l('Drop with 300 kg', 'Baja con 300 kg'), `${num(drop, 1)} cm`, ok ? 'ok' : 'bad'),
          m(l('Hits the stops?', '¿Toca los topes?'), ok ? tr(l('no', 'no')) : tr(l('yes, bang', 'sí, golpe')), ok ? 'ok' : 'bad'),
        ],
        anim: { drop, bang },
      };
    },
    whyLaw: l(
      'Everything bends under load; the only question is how much. A spring is made to bend by a set amount for each kilo you put on it, and that amount is its stiffness. Put the same load on a spring 40% softer and it bends further: here 9 cm instead of 5.4. Then there is no travel left for bumps, and the suspension hits its stops.',
      'Todo se dobla bajo una carga; la única pregunta es cuánto. Un resorte está hecho para doblarse una cantidad fija por cada kilo que le pones, y esa cantidad es su rigidez. Pon la misma carga en un resorte un 40 % más blando y se dobla más: aquí 9 cm en vez de 5,4. Entonces no queda recorrido para los baches, y la suspensión golpea sus topes.',
    ),
    lawHint: l(
      'Nothing is moving when the car sits low. Something is bending more than it should under a weight. Which law is about how much things bend?',
      'Nada se mueve cuando el auto queda bajo. Algo se dobla más de lo que debería bajo un peso. ¿Qué ley habla de cuánto se doblan las cosas?',
    ),
    debrief: l(
      'The springs carry the car’s weight; the shock absorbers only calm the bouncing. These springs came from a lighter model and were 40% softer, so the same 300 kg bent them 9 cm instead of 5.4. Fitting the right stiffness fixed the height and the banging at once. The seller’s “new shocks” would have cost money and changed nothing.',
      'Los resortes cargan el peso del auto; los amortiguadores solo calman el rebote. Estos resortes eran de un modelo más liviano y un 40 % más blandos, así que los mismos 300 kg los doblaban 9 cm en vez de 5,4. Con la rigidez correcta se arreglaron a la vez la altura y los golpes. Los “amortiguadores nuevos” del vendedor habrían costado dinero sin cambiar nada.',
    ),
  },

  // ------------------------------------------------------------ Law 6
  {
    id: 'clunk',
    law: 6,
    title: l('Clunk when braking', 'Golpe al frenar'),
    says: l(
      'Since I had new tyres fitted, there’s a “clunk” from the front right when I brake hard or turn tightly.',
      'Desde que me pusieron neumáticos nuevos, suena un “clonc” adelante a la derecha cuando freno fuerte o giro cerrado.',
    ),
    test: l('Brake hard, then turn tightly, on the test track', 'Frenar fuerte y luego girar cerrado en la pista de pruebas'),
    view: { pos: [3.3, 1.4, -3.5], target: [1.0, 0.5, -0.6], fit: [2.6, 1.3] },
    parts: [
      {
        id: 'bolts',
        obj: 'boltsFR',
        name: l('Front-right wheel bolts', 'Tornillos de la rueda delantera derecha'),
        reading: (f) =>
          f
            ? l('All five tightened to 110 N·m with a torque wrench, in a star pattern.', 'Los cinco apretados a 110 N·m con llave dinamométrica, en estrella.')
            : l(
                'Two of the five bolts turn by hand, and the rest are only snug. Nobody tightened them properly after the tyre change.',
                'Dos de los cinco tornillos giran con la mano y los demás están apenas ajustados. Nadie los apretó bien después del cambio de neumáticos.',
              ),
      },
      {
        id: 'tyre',
        obj: 'wheelFR',
        name: l('Front-right tyre', 'Neumático delantero derecho'),
        reading: same(l('Brand new, the right size, at the right pressure.', 'Nuevo, de la medida correcta y con la presión correcta.')),
      },
      {
        id: 'bearing',
        obj: 'brakeFR',
        name: l('Wheel bearing and brake', 'Rodamiento y freno de la rueda'),
        reading: same(
          l(
            'With the wheel held tight, there’s no play and it spins quietly. Pads and disc are in good shape.',
            'Con la rueda bien sujeta, no hay holgura y gira sin ruido. Pastillas y disco en buen estado.',
          ),
        ),
      },
    ],
    fixes: [
      { id: 'glue', label: l('Put thread-locking glue on the bolts', 'Poner pegamento fijador de roscas en los tornillos') },
      { id: 'torque', label: l('Tighten the bolts to 110 N·m with a torque wrench, in a star pattern', 'Apretar los tornillos a 110 N·m con llave dinamométrica, en estrella'), correct: true },
      { id: 'bearing', label: l('Fit a new wheel bearing', 'Poner un rodamiento de rueda nuevo') },
      { id: 'tyre', label: l('Swap the front-right tyre', 'Cambiar el neumático delantero derecho') },
    ],
    run(fix) {
      const ok = fix === 'torque';
      return {
        pass: ok,
        headline: ok
          ? l('Hard stops and tight turns, and not a sound: the wheel doesn’t move on the hub.', 'Frenadas fuertes y giros cerrados sin un ruido: la rueda no se mueve sobre el buje.')
          : fix === 'glue'
            ? l(
                'Still clunks. Glue can stop a bolt from turning, but these bolts aren’t clamping the wheel, so it still shifts on the hub.',
                'Sigue sonando. El pegamento evita que un tornillo gire, pero estos tornillos no aprietan la rueda, así que sigue moviéndose sobre el buje.',
              )
            : fix
              ? l('Still clunks on every hard stop.', 'Sigue sonando en cada frenada fuerte.')
              : l(
                  'Clunk on the first hard stop, and again in the tight turn. The wheel shifts 1.5 mm on its hub each time.',
                  '“Clonc” en la primera frenada fuerte, y otra vez en el giro cerrado. La rueda se mueve 1,5 mm sobre su buje cada vez.',
                ),
        metrics: [
          m(l('Wheel shift', 'Rueda se mueve'), ok ? '0 mm' : `${num(1.5, 1)} mm`, ok ? 'ok' : 'bad'),
          m(l('Clunks', 'Golpes'), ok ? '0' : '3', ok ? 'ok' : 'bad'),
        ],
        anim: { clunks: ok ? 0 : 3 },
      };
    },
    whyLaw: l(
      'A wheel bolt holds by friction. Tightening it to the right torque stretches it a tiny bit, like a very stiff spring, and that stretch clamps the wheel against the hub much harder than the car weighs. Friction between wheel and hub then carries the braking and cornering forces. A bolt that is only snug barely clamps, so the wheel slips a little at every hard stop, and every slip loosens the bolts further.',
      'Un tornillo de rueda sujeta gracias a la fricción. Al apretarlo con el par correcto se estira un poquito, como un resorte muy rígido, y ese estiramiento aprieta la rueda contra el buje con mucha más fuerza de lo que pesa el auto. Luego la fricción entre la rueda y el buje soporta las fuerzas de frenar y girar. Un tornillo apenas ajustado casi no aprieta, así que la rueda resbala un poco en cada frenada fuerte, y cada resbalón afloja más los tornillos.',
    ),
    lawHint: l(
      'Something that should stay still is slipping. What stops two clamped parts from sliding over each other?',
      'Algo que debería estar quieto está resbalando. ¿Qué impide que dos piezas apretadas resbalen una sobre otra?',
    ),
    debrief: l(
      'Bolts that were only snug barely clamped the wheel, so braking forces made it slip on the hub with a clunk, and each slip loosened the bolts a little more. A wheel can come off this way. Tightened properly, in a star pattern so the wheel sits flat, the clamp gives enough friction that the wheel can’t slip. That’s also why garages often recheck wheel bolts after a short drive.',
      'Los tornillos apenas ajustados casi no apretaban la rueda, así que las fuerzas de frenado la hacían resbalar sobre el buje con un golpe, y cada resbalón aflojaba un poco más los tornillos. Así se puede soltar una rueda. Bien apretados, en estrella para que la rueda asiente plana, el apriete da suficiente fricción para que la rueda no pueda resbalar. Por eso los talleres suelen revisar los tornillos tras un viaje corto.',
    ),
  },

  // ------------------------------------------------------------ Law 2
  {
    id: 'tyres',
    law: 2,
    title: l('Lazy uphill, slow speedometer', 'Flojo en subida, velocímetro lento'),
    says: l(
      'Since my cousin fitted these big off-road tyres, it struggles to pull away up our steep street. And a speed camera caught me at 101 km/h when my speedometer said 90!',
      'Desde que mi primo le puso estos neumáticos grandes de todoterreno, le cuesta arrancar en nuestra calle empinada. ¡Y un radar me pilló a 101 km/h cuando mi velocímetro marcaba 90!',
    ),
    test: l('Pull away up a 15% slope, then check the speedometer at a true 100 km/h', 'Arrancar en una cuesta del 15 % y revisar el velocímetro a 100 km/h reales'),
    view: { pos: [0.3, 1.1, 5.8], target: [0, 0.5, 0], fit: [5.0, 1.6] },
    testView: RAMP_VIEW,
    parts: [
      {
        id: 'tyres',
        obj: 'wheelRL',
        name: l('Wheels and tyres', 'Ruedas y neumáticos'),
        reading: (f) =>
          f
            ? l('The standard size from the sticker on the door.', 'La medida de serie de la etiqueta de la puerta.')
            : l(
                'Off-road tyres 12% taller than the size on the door sticker. Each turn of the wheel now covers 12% more road.',
                'Neumáticos de todoterreno un 12 % más altos que la medida de la etiqueta de la puerta. Cada vuelta de la rueda ahora recorre un 12 % más de camino.',
              ),
      },
      {
        id: 'engine',
        obj: 'engine',
        name: l('Engine', 'Motor'),
        reading: same(l('On the test bench it makes its normal power. All four cylinders are healthy.', 'En el banco de pruebas da su potencia normal. Los cuatro cilindros están sanos.')),
      },
      {
        id: 'gearbox',
        obj: 'gearbox',
        name: l('Gearbox and clutch', 'Caja de cambios y embrague'),
        reading: same(
          l(
            'Standard gear ratios, oil level right, shifts cleanly. The clutch doesn’t slip.',
            'Relaciones de serie, nivel de aceite correcto, cambia bien. El embrague no patina.',
          ),
        ),
      },
    ],
    fixes: [
      { id: 'tune', label: l('Tune the engine for 10% more power', 'Ajustar el motor para un 10 % más de potencia') },
      { id: 'clutch', label: l('Fit a heavy-duty clutch', 'Poner un embrague reforzado') },
      { id: 'std', label: l('Refit wheels and tyres of the standard size', 'Volver a poner ruedas y neumáticos de la medida de serie'), correct: true },
      { id: 'pressure', label: l('Pump the tyres harder', 'Inflar más los neumáticos') },
    ],
    run(fix) {
      const ok = fix === 'std';
      const push = ok ? 5.1 : fix === 'tune' ? 5.0 : 4.6;
      const speedo = ok ? 100 : 89;
      return {
        pass: ok,
        headline: ok
          ? l(
              'Pulls away up the slope easily, and at a true 100 km/h the speedometer says 100.',
              'Arranca en la cuesta sin esfuerzo, y a 100 km/h reales el velocímetro marca 100.',
            )
          : fix === 'tune'
            ? l(
                'Pulls away a little better, but the speedometer still reads 12% low: 89 at a true 100 km/h. The real problem is still there.',
                'Arranca un poco mejor, pero el velocímetro sigue marcando un 12 % menos: 89 a 100 km/h reales. El problema de fondo sigue ahí.',
              )
            : fix
              ? l('No change: lazy on the slope, and the speedometer shows 89 at a true 100 km/h.', 'Sin cambios: flojo en la cuesta, y el velocímetro marca 89 a 100 km/h reales.')
              : l(
                  'It labours up the slope: the push at the road is 10% weaker than it should be. At a true 100 km/h the speedometer shows only 89.',
                  'Le cuesta subir la cuesta: el empuje en el suelo es un 10 % más débil de lo que debería. A 100 km/h reales el velocímetro marca solo 89.',
                ),
        metrics: [
          m(l('Push in 1st gear', 'Empuje en 1.ª'), `${num(push, 1)} kN`, ok ? 'ok' : 'warn'),
          m(l('Speedo at a true 100', 'Velocímetro a 100 reales'), `${speedo} km/h`, ok ? 'ok' : 'bad'),
        ],
        anim: { push, speedo, scale: ok ? 1 : 1.12 },
      };
    },
    whyLaw: l(
      'The wheel is the last “gear” in the drive. At the axle the engine gives a twist (torque), and the wheel turns that twist into a push on the road: push = torque ÷ wheel radius. A wheel 12% bigger gives about 10% less push, just like a bike in a higher gear: more distance per turn, less force. And the speedometer only counts wheel turns, so each turn now covers 12% more road than it thinks.',
      'La rueda es el último “engranaje” de la transmisión. En el eje el motor da un giro con fuerza (torque), y la rueda convierte ese torque en un empuje sobre el suelo: empuje = torque ÷ radio de la rueda. Una rueda un 12 % más grande da cerca de un 10 % menos de empuje, igual que una bici en un cambio más largo: más distancia por vuelta, menos fuerza. Y el velocímetro solo cuenta vueltas de rueda, así que cada vuelta ahora recorre un 12 % más de lo que cree.',
    ),
    lawHint: l(
      'Both problems started with the bigger wheels. A wheel turns the engine’s twist into a push on the road. Which law is about trading twist for speed?',
      'Los dos problemas empezaron con las ruedas grandes. Una rueda convierte el giro del motor en empuje sobre el suelo. ¿Qué ley habla de cambiar torque por velocidad?',
    ),
    debrief: l(
      'Bigger wheels act like a higher gear: each turn covers more road, so you get more speed per turn and less push. That’s why the car felt lazy on the slope, and why the speedometer, which counts wheel turns, read 12% low. The standard size brought both back. A more powerful engine would have hidden half the problem and left the speedometer wrong.',
      'Las ruedas más grandes funcionan como un cambio más largo: cada vuelta recorre más camino, así que hay más velocidad por vuelta y menos empuje. Por eso el auto iba flojo en la cuesta, y por eso el velocímetro, que cuenta vueltas de rueda, marcaba un 12 % menos. La medida de serie arregló las dos cosas. Un motor más potente habría escondido la mitad del problema y dejado mal el velocímetro.',
    ),
  },

  // ------------------------------------------------------------ Law 7
  {
    id: 'pedal',
    law: 7,
    title: l('Brake pedal sinks', 'El pedal de freno se hunde'),
    says: l(
      'At traffic lights, if I keep my foot on the brake, the pedal slowly sinks towards the floor. And I keep having to top up the brake fluid.',
      'En los semáforos, si mantengo el pie en el freno, el pedal se va hundiendo despacio hacia el piso. Y tengo que rellenar el líquido de frenos a cada rato.',
    ),
    test: l('Hold the brake pedal down firmly for 30 seconds', 'Pisar el freno con firmeza durante 30 segundos'),
    view: { pos: [0.2, 1.8, 4.5], target: [-0.25, 0.45, 0.3], fit: [3.4, 1.4], xray: 'all' },
    parts: [
      {
        id: 'hose',
        obj: 'hoseRL',
        name: l('Rear-left brake hose', 'Manguera de freno trasera izquierda'),
        reading: (f) =>
          f
            ? l('New hose, dry.', 'Manguera nueva, seca.')
            : l(
                'Wet with brake fluid where the rubber meets its metal end, and there’s a small puddle on the floor under the wheel.',
                'Mojada de líquido de frenos donde la goma se une a su extremo de metal, y hay un charquito en el piso bajo la rueda.',
              ),
      },
      {
        id: 'reservoir',
        obj: 'reservoir',
        name: l('Brake fluid reservoir', 'Depósito de líquido de frenos'),
        reading: (f) =>
          f
            ? l('At MAX, and it stays there.', 'En MAX, y ahí se queda.')
            : l('At the MIN mark. It was topped up to MAX three weeks ago.', 'En la marca MIN. Se rellenó hasta MAX hace tres semanas.'),
      },
      {
        id: 'master',
        obj: 'master',
        name: l('Master cylinder', 'Bomba de freno'),
        reading: same(l('Dry all round, inside the cabin too.', 'Seca por todos lados, también por dentro del habitáculo.')),
      },
      {
        id: 'pads',
        obj: 'brakeFL',
        name: l('Brake pads', 'Pastillas de freno'),
        reading: same(l('Plenty of material left on all four wheels.', 'Les queda material de sobra en las cuatro ruedas.')),
      },
    ],
    fixes: [
      { id: 'topup', label: l('Top up the brake fluid', 'Rellenar el líquido de frenos') },
      { id: 'master', label: l('Fit a new master cylinder', 'Poner una bomba de freno nueva') },
      { id: 'hose', label: l('Replace the leaking hose, refill and bleed the brakes', 'Cambiar la manguera que gotea, rellenar y purgar los frenos'), correct: true },
      { id: 'pads', label: l('Fit new brake pads', 'Poner pastillas de freno nuevas') },
    ],
    run(fix) {
      const ok = fix === 'hose';
      const sink = ok ? 0 : 7;
      return {
        pass: ok,
        headline: ok
          ? l('The pedal stays firm at the same height for the whole 30 seconds.', 'El pedal se mantiene firme a la misma altura los 30 segundos.')
          : fix === 'topup'
            ? l(
                'The pedal still sinks 7 cm in 30 seconds. Topping up refills what leaked out; it doesn’t stop the leak.',
                'El pedal sigue hundiéndose 7 cm en 30 segundos. Rellenar repone lo que se escapó; no detiene la fuga.',
              )
            : fix === 'master'
              ? l(
                  'Still sinks the same way. The new master cylinder pushes fluid into the same leaking hose.',
                  'Se sigue hundiendo igual. La bomba de freno nueva empuja líquido hacia la misma manguera que gotea.',
                )
              : fix
                ? l('No change: the pedal still sinks 7 cm in 30 seconds.', 'Sin cambios: el pedal sigue hundiéndose 7 cm en 30 segundos.')
                : l(
                    'The pedal starts firm, then sinks 7 cm in 30 seconds while the pressure in the brakes falls from 80 to 45 bar.',
                    'El pedal empieza firme y luego se hunde 7 cm en 30 segundos mientras la presión en los frenos baja de 80 a 45 bar.',
                  ),
        metrics: [
          m(l('Pedal sank', 'El pedal bajó'), `${sink} cm`, ok ? 'ok' : 'bad'),
          m(l('Pressure after 30 s', 'Presión a los 30 s'), ok ? '80 bar' : '45 bar', ok ? 'ok' : 'bad'),
        ],
        anim: { sink },
      };
    },
    whyLaw: l(
      'In a closed brake system, the push from your foot reaches every brake at once: the pressure is the same everywhere in the fluid. That includes every weak spot. A hose that weeps lets fluid out under that pressure, so to keep pushing, the pedal has to move further and further: it sinks. Topping up only replaces what escaped.',
      'En un sistema de frenos cerrado, el empuje de tu pie llega a todos los frenos a la vez: la presión es igual en todo el líquido. Eso incluye cada punto débil. Una manguera que gotea deja salir líquido con esa presión, así que para seguir empujando el pedal tiene que bajar cada vez más: se hunde. Rellenar solo repone lo que se escapó.',
    ),
    lawHint: l(
      'The pedal moves fluid, and the fluid pushes the brakes. If the pedal keeps going down, where is the fluid going? Which law is about pushing a fluid?',
      'El pedal mueve líquido, y el líquido empuja los frenos. Si el pedal sigue bajando, ¿a dónde va el líquido? ¿Qué ley habla de empujar un fluido?',
    ),
    debrief: l(
      'The pressure from the pedal reached every part of the system, including a cracked rear hose, and squeezed fluid out through it. That’s why the pedal sank and the level kept dropping. Replacing the hose closed the system again, and bleeding removed any air that had got in. Now the pedal holds steady.',
      'La presión del pedal llegaba a todo el sistema, incluida una manguera trasera agrietada, y por ahí empujaba el líquido hacia fuera. Por eso el pedal se hundía y el nivel seguía bajando. Cambiar la manguera volvió a cerrar el sistema, y la purga sacó el aire que hubiera entrado. Ahora el pedal se mantiene firme.',
    ),
  },

  // ------------------------------------------------------------ Law 5
  {
    id: 'rattle',
    law: 5,
    title: l('Rattle that keeps coming back', 'Un traqueteo que siempre vuelve'),
    says: l(
      'A metal rattle from under the back of the car, worst at about 3,000 rpm. A garage welded something there in March, and by June the rattle was back.',
      'Un traqueteo metálico debajo de la parte trasera, peor a unas 3.000 rpm. En marzo un taller soldó algo ahí, y en junio el ruido había vuelto.',
    ),
    test: l('Shaker rig: 2 million vibrations, like months of rough roads', 'Banco de vibración: 2 millones de sacudidas, como meses de caminos malos'),
    view: { pos: [-3.0, 0.75, -2.2], target: [-1.5, 0.22, -0.42], fit: [1.5, 0.75], xray: 'all' },
    parts: [
      {
        id: 'bracket',
        obj: 'bracket',
        name: l('Rear exhaust bracket', 'Soporte trasero del escape'),
        reading: (f) =>
          f
            ? l('The updated bracket has a wide, rounded corner instead of a sharp one.', 'El soporte actualizado tiene una esquina ancha y redondeada en vez de una esquina viva.')
            : l(
                'Cracked again, right where the old weld meets the sharp inside corner of the bracket. The crack is 12 mm long and the bracket flaps.',
                'Agrietado otra vez, justo donde la soldadura vieja se junta con la esquina viva interior del soporte. La grieta mide 12 mm y el soporte se mueve.',
              ),
      },
      {
        id: 'rubbers',
        obj: 'rubbers',
        name: l('Rubber hangers', 'Gomas del escape'),
        reading: same(l('Soft and in one piece. They let the exhaust move a little, as they should.', 'Blandas y enteras. Dejan que el escape se mueva un poco, como debe ser.')),
      },
      {
        id: 'shield',
        obj: 'shield',
        name: l('Heat shield', 'Protector térmico'),
        reading: same(l('All its bolts are tight. It doesn’t rattle when you tap it.', 'Todos sus tornillos están apretados. No suena al golpearlo.')),
      },
    ],
    fixes: [
      { id: 'weld', label: l('Weld the crack again', 'Soldar otra vez la grieta') },
      { id: 'same', label: l('Fit a new bracket of the same design', 'Poner un soporte nuevo del mismo diseño') },
      { id: 'rounded', label: l('Fit the updated bracket with a rounded corner', 'Poner el soporte actualizado con la esquina redondeada'), correct: true },
      { id: 'shield', label: l('Tighten the heat shield', 'Apretar el protector térmico') },
    ],
    run(fix) {
      const ok = fix === 'rounded';
      const at = ok ? 0 : fix === 'weld' ? 0.4 : fix === 'same' ? 0.9 : 0.01;
      return {
        pass: ok,
        headline: ok
          ? l('No crack after 2 million vibrations, and no rattle.', 'Ninguna grieta tras 2 millones de sacudidas, y ningún ruido.')
          : fix === 'weld'
            ? l(
                'Quiet at first, but the crack is back after 0.4 million vibrations, at the same corner. Welding doesn’t remove the sharp corner.',
                'Silencioso al principio, pero la grieta vuelve tras 0,4 millones de sacudidas, en la misma esquina. Soldar no quita la esquina viva.',
              )
            : fix === 'same'
              ? l(
                  'Lasts longer, then cracks after 0.9 million vibrations, at the same sharp corner. Same shape, same weakest point.',
                  'Dura más, pero se agrieta tras 0,9 millones de sacudidas, en la misma esquina viva. Misma forma, mismo punto débil.',
                )
              : l(
                  'It rattles straight away: the bracket is already cracked, and the crack grows with every vibration.',
                  'Suena desde el principio: el soporte ya está agrietado, y la grieta crece con cada sacudida.',
                ),
        metrics: [
          m(l('Crack', 'Grieta'), ok ? tr(l('none', 'ninguna')) : at < 0.05 ? tr(l('already', 'ya estaba')) : `${tr(l('at', 'a'))} ${num(at, 1)} M`, ok ? 'ok' : 'bad'),
          m(l('Rattle', 'Ruido'), ok ? tr(l('none', 'ninguno')) : tr(l('yes', 'sí')), ok ? 'ok' : 'bad'),
        ],
        anim: { at },
      };
    },
    whyLaw: l(
      'A part breaks where the stress is highest, and stress piles up at sharp corners, where the force has to squeeze around them. The exhaust shakes this bracket many times a second, so a tiny crack starts at the sharp corner and grows a little with every shake: that’s fatigue. Welding fills the crack, but the sharp corner is still there, so the crack comes back.',
      'Una pieza se rompe donde el esfuerzo es mayor, y el esfuerzo se amontona en las esquinas vivas, donde la fuerza tiene que apretujarse para rodearlas. El escape sacude este soporte muchas veces por segundo, así que en la esquina viva nace una grieta diminuta que crece un poco con cada sacudida: eso es fatiga. Soldar rellena la grieta, pero la esquina viva sigue ahí, y la grieta vuelve.',
    ),
    lawHint: l(
      'The same part fails again and again, after many small shakes rather than one big hit, and always at the same spot. Which law is about where things break?',
      'La misma pieza falla una y otra vez, tras muchas sacudidas pequeñas y no por un golpe grande, y siempre en el mismo sitio. ¿Qué ley habla de dónde se rompen las cosas?',
    ),
    debrief: l(
      'The bracket kept cracking at the same sharp inside corner, because that is where the stress concentrates every time the exhaust shakes. Welding treated the crack, not its cause. The updated bracket spreads the stress around a rounded corner, so the peak stress is lower and no crack starts. It’s the same lesson the Comet airliner’s window corners taught.',
      'El soporte se agrietaba siempre en la misma esquina viva interior, porque ahí se concentra el esfuerzo cada vez que el escape se sacude. Soldar trataba la grieta, no su causa. El soporte actualizado reparte el esfuerzo por una esquina redondeada, así que el esfuerzo máximo es menor y no nace ninguna grieta. Es la misma lección que dieron las esquinas de las ventanas del avión Comet.',
    ),
  },
];

export function caseById(id: string): CaseDef | undefined {
  return CASES.find((c) => c.id === id);
}
