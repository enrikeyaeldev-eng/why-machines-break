import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { buildCar } from '../../three/car';
import { MAT, basic, box, cyl, highlight, own, std, tag } from '../../three/kit';
import { anim, clamp } from '../common';
import type { FixDef, FixState } from '../types';

// ---------------- the cooling system, one second at a time ----------------
const T_AIR = 30; // °C, a hot day
const T_ON = 98; // the fan switch closes here...
const T_OFF = 92; // ...and opens again here
const T_BOIL = 120; // under the pressure cap
const C_HEAT = 120; // kJ per °C: the coolant plus the metal of the engine
const UA_STILL = 0.045; // kW per °C the radiator sheds into still air
const UA_WIND = 0.9; // ...with 110 km/h of wind through it
const UA_FAN = 0.2; // ...what the fan adds at full speed
const AMPS_OK = 14;
const AMPS_SEIZED = 45;
const FUSE_A = 30;
const FUSE_SECS = 40; // how long a 30 A fuse survives 45 A

type Mode = 'traffic' | 'motorway' | 'idle';

interface Sample {
  T: number;
  /** coolant coming back out of the radiator */
  lower: number;
  /** fan speed, 0..1 */
  fan: number;
  /** the fan has power */
  on: boolean;
  /** the switch is asking for the fan */
  want: boolean;
  fuse: boolean;
  boil: boolean;
}

interface Drive {
  samples: Sample[];
  end: number;
  t98: number | null;
  fuseAt: number | null;
  boilAt: number | null;
  maxT: number;
  fanSecs: number;
  cycles: number;
  seized: boolean;
  works: boolean;
  /** [from, to, game seconds per real second]: slow down around the moments that matter */
  slow: [number, number, number][];
}

function drive(s: FixState, mode: Mode): Drive {
  const seized = s.fan !== 'new';
  let fuse = s.fuse === 'new';
  const works = !seized && fuse;
  const Q = mode === 'motorway' ? 24 : 8; // kW of heat into the coolant
  const uaAir = mode === 'motorway' ? UA_WIND : UA_STILL;
  const dur = mode === 'idle' ? 900 : 1200;
  let T = 88; // warm from the drive into town
  let want = false;
  let prevOn = false;
  let onSecs = 0;
  let fanSecs = 0;
  let cycles = 0;
  let t98: number | null = null;
  let fuseAt: number | null = null;
  let boilAt: number | null = null;
  let offAt: number | null = null;
  let maxT = T;
  let end = dur;
  const samples: Sample[] = [];
  for (let t = 0; t <= dur; t++) {
    if (T >= T_ON && !want) {
      want = true;
      if (t98 === null) t98 = t;
    } else if (T <= T_OFF && want) {
      want = false;
      if (offAt === null) offAt = t;
    }
    const on = want && fuse;
    let fan = 0;
    if (on) {
      fan = seized ? 0.25 : 1;
      if (!prevOn) cycles++;
      fanSecs++;
      if (seized && ++onSecs >= FUSE_SECS) {
        fuse = false;
        fuseAt = t;
      }
    }
    prevOn = on;
    const open = clamp((T - 88) / 4, 0, 1); // the thermostat lets coolant into the radiator
    const loss = (uaAir + UA_FAN * fan) * (T - T_AIR) * open;
    const boil = T >= T_BOIL;
    if (boil && boilAt === null) boilAt = t;
    maxT = Math.max(maxT, T);
    samples.push({ T, lower: T - loss / 1.5, fan, on, want, fuse, boil });
    if (boilAt !== null && t >= boilAt + 30) {
      end = t; // pulled over, engine off
      break;
    }
    if (mode === 'idle') {
      if (fuseAt !== null && t >= fuseAt + 20) {
        end = t;
        break;
      }
      if (offAt !== null && t >= offAt + 10) {
        end = t;
        break;
      }
      if (t98 !== null && !on && T >= 104) {
        end = t; // switched off before it boils
        break;
      }
    }
    T = Math.min(T_BOIL, T + (Q - loss) / C_HEAT);
  }
  const slow: [number, number, number][] = [];
  if (t98 !== null) slow.push([t98 - 8, fuseAt !== null ? fuseAt + 18 : t98 + 30, fuseAt !== null ? 35 : 30]);
  if (boilAt !== null) slow.push([boilAt - 10, end, 25]);
  return { samples, end, t98, fuseAt, boilAt, maxT, fanSecs, cycles, seized, works, slow };
}

const minute = (t: number | null) => Math.floor((t ?? 0) / 60);
const deg = (T: number) => `${num(Math.round(T))} °C`;
const fanTime = (secs: number) => (secs < 90 ? `${num(secs)} s` : `${num(Math.round(secs / 60))} min`);

const def: FixDef = {
  title: l('The car that boils in traffic', 'El auto que hierve en el tráfico'),
  machine: l('Delivery car, liquid-cooled engine', 'Auto de reparto, motor refrigerado por líquido'),
  who: l('Tomás, delivery driver', 'Tomás, repartidor'),
  symptom: l(
    'On the motorway it’s fine. In city traffic the temperature needle creeps into the red and steam comes out from under the bonnet. Last week the garage topped up the coolant, took it for a drive and said it was sorted. Two days later it boiled again, in a jam.',
    'En la autopista va bien. En el tráfico de la ciudad la aguja de temperatura sube hasta el rojo y sale vapor de debajo del capó. La semana pasada en el taller rellenaron el refrigerante, lo sacaron a dar una vuelta y dijeron que estaba resuelto. Dos días después volvió a hervir, en un embotellamiento.',
  ),
  lesson: l(
    'To prove something is fixed, repeat the test that failed, in the same conditions, not an easier one. And when a part fails, ask why: a blown fuse replaced without asking what blew it will just blow again.',
    'Para demostrar que algo está arreglado, repite la prueba que falló, en las mismas condiciones, no una más fácil. Y cuando una pieza falla, pregunta por qué: un fusible quemado que cambias sin preguntar qué lo quemó se volverá a quemar.',
  ),
  system: l(
    'Burning fuel makes heat, and only about a third of it turns the wheels (Law 3). The rest goes into the coolant, which the water pump pushes through the engine and then through the radiator, a grid of thin tubes and fins at the front of the car. Heat flows from the hot coolant into the cooler air between the fins. On the move, the wind blows that air through. Standing still, an electric fan behind the radiator has to pull it through: a switch starts the fan at 98 °C and stops it at 92 °C. The thermostat keeps the engine near 90 °C, and the pressure cap lets the coolant reach about 120 °C before it boils.',
    'Quemar combustible produce calor, y solo un tercio mueve las ruedas (Ley 3). El resto pasa al refrigerante, que la bomba de agua empuja por el motor y luego por el radiador, una rejilla de tubitos y aletas al frente del auto. El calor fluye del refrigerante caliente al aire más frío entre las aletas. En marcha, el viento empuja ese aire a través. Parado, un ventilador eléctrico detrás del radiador tiene que hacerlo pasar: un interruptor lo enciende a 98 °C y lo apaga a 92 °C. El termostato mantiene el motor cerca de 90 °C, y el tapón a presión deja que el refrigerante llegue a unos 120 °C antes de hervir.',
  ),
  history: [
    l('Last week · garage: coolant topped up, 15-minute test drive on the motorway, “sorted”', 'La semana pasada · taller: refrigerante rellenado, prueba de 15 minutos por la autopista, “resuelto”'),
    l('Two days ago · boiled over again in rush-hour traffic', 'Hace dos días · volvió a hervir en el tráfico de la hora pico'),
  ],
  parts: [
    {
      id: 'reservoir',
      name: l('Coolant and expansion tank', 'Refrigerante y depósito de expansión'),
      reading: (s) =>
        s.coolant === 'top'
          ? l('Topped up to MAX, as the garage did last week.', 'Rellenado hasta MAX, como hizo el taller la semana pasada.')
          : l(
              'Between MIN and MAX, a little below where the garage filled it: some boiled out two days ago. A dried pink crust around the cap where it spat. The coolant itself is clean, with no oil in it.',
              'Entre MIN y MAX, un poco por debajo de donde lo dejó el taller: algo se evaporó hace dos días. Una costra rosada seca alrededor del tapón, por donde escupió. El refrigerante en sí está limpio, sin aceite.',
            ),
    },
    {
      id: 'radiator',
      name: l('Radiator', 'Radiador'),
      reading: (s) =>
        s.radiator === 'flush'
          ? l('Flushed with a hose: the water came out clear from the start. It was already clean.', 'Lavado con manguera: el agua salió limpia desde el principio. Ya estaba limpio.')
          : l(
              'Fins straight and clean: no leaves, no squashed bugs, no bent rows. With the engine warm it feels evenly hot from top to bottom, so no tubes are blocked inside.',
              'Aletas rectas y limpias: sin hojas, sin insectos aplastados, sin filas dobladas. Con el motor tibio se siente parejo de arriba abajo, así que no hay tubos tapados por dentro.',
            ),
    },
    {
      id: 'fan',
      name: l('Radiator fan', 'Ventilador del radiador'),
      reading: (s) =>
        s.fan === 'new'
          ? l('New fan motor: the blades coast round freely by hand.', 'Motor de ventilador nuevo: las aspas giran libres con la mano.')
          : l(
              'Engine off, spin the blades by hand: stiff and gritty, they stop after a quarter of a turn. A healthy fan coasts round two or three times. There’s a brown scorch mark on the motor casing.',
              'Con el motor apagado, gira las aspas con la mano: duras y arenosas, se paran tras un cuarto de vuelta. Un ventilador sano sigue girando dos o tres vueltas. Hay una mancha marrón de quemado en la carcasa del motor.',
            ),
    },
    {
      id: 'fuse',
      name: l('Fuse box', 'Caja de fusibles'),
      reading: (s) =>
        s.fuse === 'new'
          ? l('A fresh 30 A fuse in the FAN slot.', 'Un fusible nuevo de 30 A en la posición FAN.')
          : l(
              'The green 30 A fuse marked FAN is blown: the metal strip inside is melted through. All the other fuses are fine.',
              'El fusible verde de 30 A marcado FAN está quemado: la tirita de metal de adentro está fundida. Todos los demás están bien.',
            ),
    },
    {
      id: 'thermostat',
      name: l('Thermostat', 'Termostato'),
      reading: (s) =>
        s.thermostat === 'new'
          ? l('A new thermostat. It opens at 90 °C, just like the old one did.', 'Un termostato nuevo. Abre a 90 °C, igual que el viejo.')
          : l(
              'With the engine hot, both big radiator hoses are too hot to hold: coolant is flowing through the radiator, so the thermostat is opening as it should.',
              'Con el motor caliente, las dos mangueras grandes del radiador queman al tocarlas: el refrigerante circula por el radiador, así que el termostato abre como debe.',
            ),
    },
    {
      id: 'pump',
      name: l('Water pump and belt', 'Bomba de agua y correa'),
      reading: () =>
        l(
          'Belt tight, no cracks. No drips from the pump. Squeeze the top hose while someone revs the engine: you feel the coolant surge. It’s pumping.',
          'Correa tensa, sin grietas. La bomba no gotea. Aprieta la manguera de arriba mientras alguien acelera el motor: sientes el empujón del refrigerante. Está bombeando.',
        ),
    },
    {
      id: 'engine',
      name: l('Engine', 'Motor'),
      reading: () =>
        l(
          'Runs smoothly. No white smoke from the exhaust and no oil in the coolant, so the head gasket is fine. Oil level correct.',
          'Funciona suave. No sale humo blanco por el escape y no hay aceite en el refrigerante, así que la junta de culata está bien. Nivel de aceite correcto.',
        ),
    },
  ],
  changes: [
    {
      id: 'coolant',
      part: 'reservoir',
      label: l('Coolant', 'Refrigerante'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaba') },
        { v: 'top', label: l('Top it up to MAX (the garage’s fix)', 'Rellenarlo hasta MAX (el arreglo del taller)') },
      ],
    },
    {
      id: 'thermostat',
      part: 'thermostat',
      label: l('Thermostat', 'Termostato'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaba') },
        { v: 'new', label: l('Fit a new thermostat', 'Poner un termostato nuevo') },
      ],
    },
    {
      id: 'radiator',
      part: 'radiator',
      label: l('Radiator', 'Radiador'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaba') },
        { v: 'flush', label: l('Flush it out', 'Lavarlo por dentro') },
      ],
    },
    {
      id: 'fuse',
      part: 'fuse',
      label: l('Fan fuse', 'Fusible del ventilador'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaba') },
        { v: 'new', label: l('Fit a new 30 A fuse', 'Poner un fusible nuevo de 30 A') },
      ],
    },
    {
      id: 'fan',
      part: 'fan',
      label: l('Fan motor', 'Motor del ventilador'),
      options: [
        { v: 'asis', label: l('As found', 'Como estaba') },
        { v: 'new', label: l('Fit a new fan motor', 'Poner un motor de ventilador nuevo') },
      ],
    },
  ],
  hyps: [
    { id: 'coolant', text: l('There isn’t enough coolant', 'No hay suficiente refrigerante') },
    { id: 'thermostat', text: l('The thermostat sticks shut', 'El termostato se queda cerrado') },
    { id: 'radiator', text: l('The radiator is clogged', 'El radiador está tapado') },
    { id: 'air', text: l('Nothing moves air through the radiator when the car stands still', 'Nada mueve aire por el radiador cuando el auto está parado'), correct: true },
  ],
  initial: { coolant: 'asis', thermostat: 'asis', radiator: 'asis', fuse: 'asis', fan: 'asis' },
  tests: [
    { id: 'traffic', label: l('20 minutes in a traffic jam (30 °C day)', '20 minutos en un embotellamiento (día de 30 °C)') },
    { id: 'motorway', label: l('20 minutes on the motorway at 110 km/h', '20 minutos en autopista a 110 km/h') },
    { id: 'idle', label: l('Idle in the driveway, bonnet open: watch the fan', 'En ralentí frente a la casa, capó abierto: mirar el ventilador'), probe: true },
  ],
  goal: 'traffic',
  test(s, id) {
    if (id === 'idle') {
      const r = drive(s, 'idle');
      const current = l('Fan current', 'Corriente del ventilador');
      const speed = l('Fan speed', 'Velocidad del ventilador');
      if (r.works)
        return {
          pass: true,
          headline: l(
            `At 98 °C the fan cuts in at full speed, drawing ${AMPS_OK} A from its ${FUSE_A} A fuse. The needle drops back to 92 °C and the fan switches off again. That’s a healthy cooling fan.`,
            `A 98 °C el ventilador arranca a toda velocidad y consume ${AMPS_OK} A de su fusible de ${FUSE_A} A. La aguja vuelve a 92 °C y el ventilador se apaga otra vez. Así funciona un ventilador sano.`,
          ),
          metrics: [
            { label: current, value: `${AMPS_OK} A`, state: 'ok' },
            { label: l('Fuse', 'Fusible'), value: `${FUSE_A} A` },
            { label: speed, value: '100%', state: 'ok' },
          ],
        };
      if (r.fuseAt !== null)
        return {
          pass: false,
          headline: l(
            `At 98 °C the fan groans and turns slowly, at about a quarter of its normal speed. A clamp meter on its wire reads ${AMPS_SEIZED} A, through a ${FUSE_A} A fuse. ${FUSE_SECS} seconds later: pop, and it stops. The new fuse has blown.`,
            `A 98 °C el ventilador gruñe y gira despacio, a un cuarto de su velocidad normal. Una pinza amperimétrica en su cable marca ${AMPS_SEIZED} A, por un fusible de ${FUSE_A} A. ${FUSE_SECS} segundos después: pum, y se para. El fusible nuevo se quemó.`,
          ),
          metrics: [
            { label: current, value: `${AMPS_SEIZED} A`, state: 'bad' },
            { label: l('Fuse', 'Fusible'), value: `${FUSE_A} A` },
            { label: speed, value: '25%', state: 'bad' },
          ],
        };
      return {
        pass: false,
        headline: l(
          `At 98 °C the fan should cut in. Nothing: not a click, not a twitch. A test lamp on the fan’s plug stays dark: no power is reaching it. You switch off at ${deg(r.maxT)}, before it boils.`,
          `A 98 °C el ventilador debería arrancar. Nada: ni un clic, ni un temblor. Una lámpara de prueba en el conector del ventilador no se enciende: no le llega corriente. Apagas a ${deg(r.maxT)}, antes de que hierva.`,
        ),
        metrics: [
          { label: l('Power at the fan', 'Voltaje en el ventilador'), value: '0 V', state: 'bad' },
          { label: current, value: '0 A' },
          { label: speed, value: '0%', state: 'bad' },
        ],
      };
    }
    if (id === 'motorway') {
      const r = drive(s, 'motorway');
      return {
        pass: true,
        headline: l(
          `Twenty minutes at 110 km/h and the needle sits at ${deg(r.maxT)} the whole way. The wind through the radiator carries the heat away; the fan never needs to run.`,
          `Veinte minutos a 110 km/h y la aguja se queda en ${deg(r.maxT)} todo el camino. El viento que atraviesa el radiador se lleva el calor; el ventilador nunca necesita funcionar.`,
        ),
        metrics: [
          { label: l('Hottest', 'Máxima'), value: deg(r.maxT), state: 'ok' },
          { label: l('Boiled', 'Hirvió'), value: tr(l('no', 'no')), state: 'ok' },
          { label: l('Fan ran for', 'Ventilador funcionó'), value: '0 s' },
          { label: l('Speed', 'Velocidad'), value: '110 km/h' },
        ],
      };
    }
    const r = drive(s, 'traffic');
    const pass = r.boilAt === null && r.maxT < 105;
    const m98 = minute(r.t98);
    const mb = minute(r.boilAt);
    const topEn = s.coolant === 'top' ? 'Topped up to MAX, just as the garage did, and the same thing happens. ' : '';
    const topEs = s.coolant === 'top' ? 'Rellenado hasta MAX, igual que hizo el taller, y pasa lo mismo. ' : '';
    const headline = pass
      ? l(
          `Twenty minutes nose to tail and the needle never went past ${deg(r.maxT)}. The fan cut in ${r.cycles} times: each time the needle reached 98 °C, it pulled air through the radiator until it was back down to 92 °C.`,
          `Veinte minutos parachoques con parachoques y la aguja nunca pasó de ${deg(r.maxT)}. El ventilador arrancó ${r.cycles} veces: cada vez que la aguja llegó a 98 °C, hizo pasar aire por el radiador hasta bajar a 92 °C.`,
        )
      : r.fuseAt !== null
        ? l(
            `${topEn}At minute ${m98} the needle reached 98 °C and the fan groaned into life, turning slowly. ${FUSE_SECS} seconds later it stopped dead: the new fuse had blown too. At minute ${mb} the coolant boiled.`,
            `${topEs}En el minuto ${m98} la aguja llegó a 98 °C y el ventilador arrancó gruñendo, girando despacio. ${FUSE_SECS} segundos después se paró en seco: el fusible nuevo también se quemó. En el minuto ${mb} el refrigerante hirvió.`,
          )
        : s.fan === 'new'
          ? l(
              `${topEn}The new fan never turned. At minute ${m98} the needle passed 98 °C and nothing happened: no power is reaching the fan. At minute ${mb} the coolant boiled.`,
              `${topEs}El ventilador nuevo nunca giró. En el minuto ${m98} la aguja pasó de 98 °C y no pasó nada: al ventilador no le llega corriente. En el minuto ${mb} el refrigerante hirvió.`,
            )
          : l(
              `${topEn}At minute ${m98} the needle passed 98 °C and kept climbing. The fan never turned. At minute ${mb} steam poured out from under the bonnet: the coolant was boiling at ${T_BOIL} °C.`,
              `${topEs}En el minuto ${m98} la aguja pasó de 98 °C y siguió subiendo. El ventilador nunca giró. En el minuto ${mb} salió vapor a chorros de debajo del capó: el refrigerante hervía a ${T_BOIL} °C.`,
            );
    return {
      pass,
      headline,
      metrics: [
        { label: l('Hottest', 'Máxima'), value: deg(r.maxT), state: pass ? 'ok' : 'bad' },
        { label: l('Boiled', 'Hirvió'), value: r.boilAt !== null ? `${tr(l('min', 'min'))} ${mb}` : tr(l('no', 'no')), state: r.boilAt !== null ? 'bad' : 'ok' },
        { label: l('Fan ran for', 'Ventilador funcionó'), value: fanTime(r.fanSecs), state: r.works ? 'ok' : 'bad' },
        { label: l('Outside air', 'Aire exterior'), value: `${T_AIR} °C` },
      ],
    };
  },
  debrief(s) {
    const a = drive(def.initial, 'traffic');
    const b = drive(s, 'traffic');
    const en: string[] = [];
    const es: string[] = [];
    if (s.coolant === 'top') {
      en.push('The top-up was the garage’s fix: it replaced the coolant that boiled away, not whatever made it boil.');
      es.push('Rellenar era el arreglo del taller: repone el refrigerante que se evaporó, no lo que lo hizo hervir.');
    }
    const thermo = s.thermostat === 'new';
    const flush = s.radiator === 'flush';
    if (thermo && flush) {
      en.push('The new thermostat and the flush went on parts that were already working.');
      es.push('El termostato nuevo y el lavado se gastaron en piezas que ya funcionaban.');
    } else if (thermo) {
      en.push('The new thermostat was money spent on a part that was working.');
      es.push('El termostato nuevo fue dinero gastado en una pieza que funcionaba.');
    } else if (flush) {
      en.push('The flush was time spent on a radiator that was already clean.');
      es.push('El lavado fue tiempo gastado en un radiador que ya estaba limpio.');
    }
    return l(
      `The garage topped up the coolant, drove the car on the motorway, saw the needle sit at 90 °C and called it sorted. But that was the test that never failed. At speed the wind pushes air through the radiator; only standing still does the fan have to do it, and the fan never ran because its fuse had blown. A fuse doesn’t blow by itself: worn bearings had made the fan motor stiff, and a stiff motor draws ${AMPS_SEIZED} A through a ${FUSE_A} A fuse. So a new fuse alone lasts ${FUSE_SECS} seconds, and a new motor alone gets no power. Heat only flows downhill, from hot to cold (Law 9): standing still, the air around the radiator soon heats up and the heat stops leaving, unless the fan keeps bringing in cooler air. Before: boiling at minute ${minute(a.boilAt)}. Now: 20 minutes in the jam, never above ${deg(b.maxT)}. ${en.join(' ')}`.trim(),
      `El taller rellenó el refrigerante, llevó el auto por la autopista, vio la aguja quieta en 90 °C y lo dio por resuelto. Pero esa era la prueba que nunca fallaba. En marcha, el viento empuja aire por el radiador; solo parado tiene que hacerlo el ventilador, y el ventilador nunca funcionó porque su fusible estaba quemado. Un fusible no se quema solo: los rodamientos gastados habían endurecido el motor del ventilador, y un motor duro consume ${AMPS_SEIZED} A por un fusible de ${FUSE_A} A. Por eso un fusible nuevo solo dura ${FUSE_SECS} segundos, y un motor nuevo solo no recibe corriente. El calor solo fluye cuesta abajo, de lo caliente a lo frío (Ley 9): parado, el aire alrededor del radiador se calienta pronto y el calor deja de salir, salvo que el ventilador siga trayendo aire más fresco. Antes: hervía en el minuto ${minute(a.boilAt)}. Ahora: 20 minutos en el embotellamiento, nunca por encima de ${deg(b.maxT)}. ${es.join(' ')}`.trim(),
    );
  },
  stageOpts: {
    camPos: [4.3, 1.9, 4.4],
    target: [1.2, 0.5, 0.2],
    fov: 36,
    fit: [5.0, 1.9],
    floor: false,
    orbit: { minPolar: 0.3, maxPolar: 1.5, minDist: 1.2, maxDist: 20 },
  },

  build(stage, pick) {
    const scene = stage.scene;
    const fog = scene.fog as THREE.Fog | null;
    if (fog) {
      fog.near = 14;
      fog.far = 60;
    }

    // ---------------- road (it scrolls under the car on the motorway) ----------------
    const road = box(90, 0.04, 7.4, own(std(0x30363f, { rough: 0.95 })));
    road.position.set(0, -0.02, 1.75);
    scene.add(road);
    const paintMat = std(0xe4e0cf, { rough: 0.8 });
    const dashes: THREE.Mesh[] = [];
    for (let i = 0; i < 15; i++) {
      const d = box(3, 0.006, 0.13, paintMat);
      d.position.set(-45 + i * 6, 0.003, 1.75);
      scene.add(d);
      dashes.push(d);
    }
    const edge = box(90, 0.006, 0.12, paintMat);
    edge.position.set(0, 0.003, -1.85);
    scene.add(edge);
    let travelled = 0;
    const scroll = (dx: number) => {
      travelled += dx;
      dashes.forEach((d, i) => {
        let xx = (i * 6 - travelled) % 90;
        if (xx < 0) xx += 90;
        d.position.x = xx - 45;
      });
    };

    // the car in front, in the jam
    const ahead = buildCar(0xb8432f);
    ahead.group.position.x = 5.75;
    ahead.group.visible = false;
    scene.add(ahead.group);

    // ---------------- our car and what's under its bonnet ----------------
    const car = buildCar(0xe3e7ea);
    scene.add(car.group);
    const bay = new THREE.Group();
    car.body.add(bay);
    const tempMat = (color: number, metal: number, rough: number) => {
      const m = own(std(color, { metal, rough }));
      m.emissiveIntensity = 0;
      return m;
    };

    // radiator: fins between a top and a bottom tank
    const finC = document.createElement('canvas');
    finC.width = 16;
    finC.height = 4;
    const fg = finC.getContext('2d')!;
    fg.fillStyle = '#454d57';
    fg.fillRect(0, 0, 16, 4);
    fg.fillStyle = '#aab3bd';
    for (let x = 0; x < 16; x += 4) fg.fillRect(x, 0, 1.5, 4);
    const finTex = new THREE.CanvasTexture(finC);
    finTex.colorSpace = THREE.SRGBColorSpace;
    finTex.wrapS = finTex.wrapT = THREE.RepeatWrapping;
    finTex.repeat.set(30, 1);
    stage.onDispose(() => finTex.dispose());
    const RX = 1.855;
    const radG = new THREE.Group();
    bay.add(radG);
    const core = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.32, 1.0), new THREE.MeshStandardMaterial({ map: finTex, metalness: 0.5, roughness: 0.55 }));
    core.position.set(RX, 0.52, 0);
    const tankTopMat = tempMat(0x24282d, 0.1, 0.6);
    const tankBotMat = tempMat(0x24282d, 0.1, 0.6);
    const topTank = box(0.06, 0.045, 1.04, tankTopMat, 0.01);
    topTank.position.set(RX, 0.7025, 0);
    const botTank = box(0.06, 0.045, 1.04, tankBotMat, 0.01);
    botTank.position.set(RX, 0.3375, 0);
    const inlet = cyl(0.022, 0.022, 0.06, tankTopMat, 12);
    inlet.rotation.z = Math.PI / 2;
    inlet.position.set(RX - 0.05, 0.7025, 0.43);
    const outlet = cyl(0.022, 0.022, 0.06, tankBotMat, 12);
    outlet.rotation.z = Math.PI / 2;
    outlet.position.set(RX - 0.05, 0.3375, -0.38);
    radG.add(core, topTank, botTank, inlet, outlet);

    // fan: shroud, motor and blades, behind the radiator
    const FR = 0.16;
    const fanG = new THREE.Group();
    fanG.position.set(1.775, 0.52, 0.2);
    bay.add(fanG);
    const darkPlastic = std(0x2b2f35, { rough: 0.7 });
    const ss = new THREE.Shape();
    ss.moveTo(-0.2, -0.17);
    ss.lineTo(0.2, -0.17);
    ss.lineTo(0.2, 0.17);
    ss.lineTo(-0.2, 0.17);
    ss.closePath();
    const sHole = new THREE.Path();
    sHole.absarc(0, 0, FR + 0.012, 0, Math.PI * 2, true);
    ss.holes.push(sHole);
    const shroudGeo = new THREE.ExtrudeGeometry(ss, { depth: 0.012, bevelEnabled: false, curveSegments: 24 });
    shroudGeo.rotateY(Math.PI / 2);
    const shroud = new THREE.Mesh(shroudGeo, darkPlastic);
    shroud.position.x = 0.03;
    const tunnel = new THREE.Mesh(new THREE.CylinderGeometry(FR + 0.012, FR + 0.012, 0.045, 32, 1, true), std(0x2b2f35, { rough: 0.7, side: THREE.DoubleSide }));
    tunnel.rotation.z = Math.PI / 2;
    tunnel.position.x = 0.012;
    const motorOld = std(0x5c4632, { metal: 0.3, rough: 0.75 });
    const motorNew = std(0x2c3138, { metal: 0.6, rough: 0.35 });
    const motor = cyl(0.055, 0.055, 0.07, motorOld, 20);
    motor.rotation.z = Math.PI / 2;
    motor.position.x = -0.045;
    const motorCap = cyl(0.03, 0.03, 0.012, MAT.steel(), 14);
    motorCap.rotation.z = Math.PI / 2;
    motorCap.position.x = -0.086;
    fanG.add(shroud, tunnel, motor, motorCap);
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      g.rotation.x = Math.PI / 2 + (i * Math.PI * 2) / 3;
      const st = box(0.012, 0.122, 0.012, darkPlastic);
      st.position.set(-0.02, 0.111, 0);
      g.add(st);
      fanG.add(g);
    }
    const rotor = new THREE.Group();
    rotor.position.x = 0.004;
    fanG.add(rotor);
    const hub = cyl(0.035, 0.035, 0.03, std(0x24282d, { rough: 0.5 }), 16);
    hub.rotation.z = Math.PI / 2;
    rotor.add(hub);
    const bladeMat = std(0x343a41, { metal: 0.2, rough: 0.55 });
    for (let i = 0; i < 5; i++) {
      const g = new THREE.Group();
      g.rotation.x = (i / 5) * Math.PI * 2;
      const b = box(0.008, 0.12, 0.062, bladeMat, 0.003);
      b.position.y = 0.1;
      b.rotation.y = 0.55;
      g.add(b);
      rotor.add(g);
    }

    // engine
    const engG = new THREE.Group();
    bay.add(engG);
    const blockMat = own(std(0x737b85, { metal: 0.55, rough: 0.5 }));
    blockMat.emissive.setHex(0xff3a10);
    blockMat.emissiveIntensity = 0;
    const block = box(0.5, 0.33, 0.62, blockMat, 0.02);
    block.position.set(1.2, 0.525, 0);
    const head = box(0.46, 0.07, 0.58, blockMat, 0.015);
    head.position.set(1.2, 0.725, 0);
    const cover = box(0.38, 0.05, 0.5, std(0x9c2b2b, { metal: 0.4, rough: 0.35 }), 0.02);
    cover.position.set(1.19, 0.78, 0);
    const filler = cyl(0.025, 0.025, 0.02, std(0xf2c230, { rough: 0.5 }), 12);
    filler.position.set(1.1, 0.815, 0.13);
    engG.add(block, head, cover, filler);

    // thermostat housing, water pump, hoses
    const thermoOld = std(0xa9b0b8, { metal: 0.6, rough: 0.45 });
    const thermoNew = std(0xd5dbe1, { metal: 0.8, rough: 0.25 });
    const thermo = cyl(0.028, 0.028, 0.05, thermoOld, 14);
    thermo.rotation.z = Math.PI / 2;
    thermo.position.set(1.46, 0.71, 0.2);
    bay.add(thermo);
    const pumpG = new THREE.Group();
    bay.add(pumpG);
    const pumpBody = cyl(0.045, 0.045, 0.05, std(0x9aa2ab, { metal: 0.6, rough: 0.4 }), 16);
    pumpBody.rotation.z = Math.PI / 2;
    pumpBody.position.set(1.47, 0.46, -0.17);
    const pulley = cyl(0.065, 0.065, 0.018, MAT.steelDark(), 24);
    pulley.rotation.z = Math.PI / 2;
    pulley.position.set(1.505, 0.46, -0.17);
    pumpG.add(pumpBody, pulley);
    const upperMat = tempMat(0x1b1e22, 0.1, 0.6);
    const lowerMat = tempMat(0x1b1e22, 0.1, 0.6);
    const tube = (pts: [number, number, number][], r: number, mat: THREE.Material) =>
      new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), 32, r, 8, false),
        mat,
      );
    const upperHose = tube(
      [
        [1.48, 0.71, 0.2],
        [1.6, 0.75, 0.27],
        [1.72, 0.75, 0.4],
        [RX - 0.075, 0.7025, 0.43],
      ],
      0.022,
      upperMat,
    );
    const lowerHose = tube(
      [
        [RX - 0.075, 0.3375, -0.38],
        [1.68, 0.36, -0.36],
        [1.57, 0.41, -0.26],
        [1.49, 0.43, -0.22],
      ],
      0.022,
      lowerMat,
    );
    bay.add(upperHose, lowerHose);

    // expansion tank with MIN and MAX marks
    const resG = new THREE.Group();
    resG.position.set(1.62, 0.585, 0.5);
    bay.add(resG);
    const tank = box(0.15, 0.15, 0.1, std(0xf3efe6, { rough: 0.3, opacity: 0.45 }), 0.015);
    tank.position.y = 0.075;
    const coolant = box(0.13, 1, 0.085, std(0xff4f9a, { rough: 0.3, emissive: 0xff2f7a, emissiveI: 0.25 }));
    coolant.geometry.translate(0, 0.5, 0);
    coolant.position.y = 0.008;
    const markMat = std(0x30353b, { rough: 0.8 });
    const minMark = box(0.05, 0.004, 0.002, markMat);
    minMark.position.set(-0.03, 0.05, 0.0505);
    const maxMark = box(0.05, 0.004, 0.002, markMat);
    maxMark.position.set(-0.03, 0.115, 0.0505);
    const resCap = cyl(0.03, 0.03, 0.022, std(0xf2c230, { rough: 0.5 }), 14);
    resCap.position.set(0.02, 0.16, 0);
    resG.add(tank, coolant, minMark, maxMark, resCap);

    // fuse box, the fan's fuse and its wire to the fan
    const fuseG = new THREE.Group();
    fuseG.position.set(1.32, 0.6, -0.48);
    bay.add(fuseG);
    const fb = box(0.16, 0.09, 0.12, std(0x1d2025, { rough: 0.6 }), 0.012);
    fb.position.y = 0.045;
    fuseG.add(fb);
    const fuseNewMat = std(0x3ddc84, { rough: 0.35, opacity: 0.9 });
    const fuseBlownMat = std(0x2a4a35, { rough: 0.7 });
    let fanFuse: THREE.Mesh | null = null;
    [0xff4d4d, 0x3fa7ff, 0xffc21a, 0x3ddc84].forEach((c, i) => {
      const f = box(0.02, 0.028, 0.008, i === 3 ? fuseNewMat : std(c, { rough: 0.35, opacity: 0.9 }));
      f.position.set(-0.045 + i * 0.03, 0.1, 0);
      fuseG.add(f);
      if (i === 3) fanFuse = f;
    });
    const fuseMesh = fanFuse as unknown as THREE.Mesh;
    const wireMat = tempMat(0xc0392b, 0.1, 0.5);
    const wire = tube(
      [
        [1.4, 0.65, -0.46],
        [1.56, 0.64, -0.42],
        [1.66, 0.62, -0.12],
        [1.68, 0.57, 0.12],
        [1.69, 0.53, 0.19],
      ],
      0.008,
      wireMat,
    );
    bay.add(wire);
    const spark = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), own(basic(0xfff0a0)));
    spark.position.set(1.365, 0.715, -0.48);
    spark.visible = false;
    bay.add(spark);

    // air through the radiator: blue before it, warm after it
    const airCool = basic(0x9fdcff, 0.75);
    const airWarm = basic(0xffa24a, 0.75);
    const streakGeo = new THREE.BoxGeometry(0.22, 0.007, 0.007);
    const streaks: THREE.Mesh[] = [];
    let si = 0;
    for (const y of [0.42, 0.52, 0.62])
      for (const z of [-0.34, -0.1, 0.14, 0.38]) {
        const m = new THREE.Mesh(streakGeo, airCool);
        m.position.set(0.95 + ((si * 0.618) % 1) * 1.6, y + ((si * 0.37) % 1) * 0.04, z);
        m.visible = false;
        bay.add(m);
        streaks.push(m);
        si++;
      }
    function moveAir(v: number, dt: number) {
      streaks.forEach((m) => {
        m.visible = v > 0.01;
        m.position.x -= v * dt;
        if (m.position.x < 0.95) m.position.x += 1.6;
        m.material = m.position.x > RX ? airCool : airWarm;
      });
    }

    // steam, when it boils
    const steamMat = own(basic(0xffffff, 0.5));
    const puffGeo = new THREE.SphereGeometry(1, 10, 8);
    const puffs: THREE.Mesh[] = [];
    for (let i = 0; i < 9; i++) {
      const p = new THREE.Mesh(puffGeo, steamMat);
      p.visible = false;
      bay.add(p);
      puffs.push(p);
    }
    let steamT = 0;
    function steam(dt: number, on: boolean) {
      steamT += dt;
      puffs.forEach((p, i) => {
        const u = (steamT * 0.55 + i / puffs.length) % 1;
        p.visible = on;
        p.position.set(1.64 + Math.sin(i * 2.3) * 0.08 + u * 0.12, 0.78 + u * 0.75, 0.46 + Math.cos(i * 1.7) * 0.1);
        p.scale.setScalar(0.04 + u * 0.16);
      });
    }

    // ---------------- temperature colours ----------------
    const COOL = new THREE.Color(0x3fa7ff);
    const WARM = new THREE.Color(0xffb020);
    const HOT = new THREE.Color(0xff2a10);
    const tempCol = (T: number, m: THREE.MeshStandardMaterial) => {
      if (T <= 60) m.emissive.copy(COOL);
      else if (T <= 95) m.emissive.copy(COOL).lerp(WARM, (T - 60) / 35);
      else m.emissive.copy(WARM).lerp(HOT, Math.min(1, (T - 95) / 20));
      m.emissiveIntensity = 0.25 + 0.45 * clamp((T - 50) / 60, 0, 1);
    };
    let baseLevel = 0.42;
    function setTemps(T: number, lower: number) {
      tempCol(T, upperMat);
      tempCol(T, tankTopMat);
      tempCol(lower, lowerMat);
      tempCol(lower, tankBotMat);
      blockMat.emissiveIntensity = clamp((T - 100) / 20, 0, 1) * 0.65;
      // hot coolant grows (Law 9): the level in the tank rises as it warms
      coolant.scale.y = 0.134 * Math.min(1, baseLevel + 0.002 * (T - 25));
    }
    function setWire(level: number) {
      // 0 no power, 1 normal, 2 overloaded
      if (level === 0) wireMat.emissiveIntensity = 0;
      else {
        wireMat.emissive.setHex(level === 2 ? 0xff5a1a : 0xffd040);
        wireMat.emissiveIntensity = level === 2 ? 1.1 : 0.6;
      }
    }

    // ---------------- x-ray (see under the bonnet) ----------------
    const ghostBody = own(std(0x9fd2ff, { metal: 0, rough: 0.2, opacity: 0.1 }));
    ghostBody.depthWrite = false;
    const ghostWheel = own(std(0x202429, { metal: 0, rough: 0.9, opacity: 0.22 }));
    ghostWheel.depthWrite = false;
    const saved = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    const inBay = (o: THREE.Object3D) => {
      for (let p: THREE.Object3D | null = o; p; p = p.parent) if (p === bay) return true;
      return false;
    };
    let xray = false;
    function setXray(on: boolean) {
      if (on === xray) return;
      xray = on;
      if (on) {
        car.group.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh || inBay(m)) return;
          saved.set(m, m.material);
          m.material = car.wheels.some((w) => w === m.parent) ? ghostWheel : ghostBody;
        });
      } else {
        saved.forEach((mat, m) => (m.material = mat));
        saved.clear();
      }
      stage.invalidate(60);
    }

    // ---------------- labels ----------------
    const runTag = tag('', '');
    let runOn = false;
    stage.addLabel(runTag, () => new THREE.Vector3(1.3, 1.25, 0), { dy: -14, visible: () => runOn });
    const fanTag = tag('', '');
    let fanOn = false;
    stage.addLabel(fanTag, () => new THREE.Vector3(1.775, 0.74, 0.2), { dy: -10, visible: () => fanOn });
    const setTag = (el: HTMLElement, cls: string, text: string) => {
      const c = `tag label3d ${cls}`;
      if (el.className !== c) el.className = c;
      if (el.textContent !== text) el.textContent = text;
    };

    // ---------------- picking ----------------
    const parts = new Map<string, THREE.Object3D[]>([
      ['reservoir', [resG]],
      ['radiator', [radG]],
      ['fan', [fanG]],
      ['fuse', [fuseG, wire]],
      ['thermostat', [thermo, upperHose]],
      ['pump', [pumpG, lowerHose]],
      ['engine', [engG]],
    ]);
    parts.forEach((objs, id) => objs.forEach((o) => stage.addPickable(o, () => pick(id))));

    // ---------------- views ----------------
    let restoreHi: (() => void) | null = null;
    const VIEWS: Record<string, [THREE.Vector3, THREE.Vector3, [number, number]]> = {
      car: [new THREE.Vector3(4.3, 1.9, 4.4), new THREE.Vector3(1.2, 0.5, 0.2), [5.0, 1.9]],
      bay: [new THREE.Vector3(3.0, 1.85, 2.2), new THREE.Vector3(1.42, 0.55, 0), [1.7, 1.2]],
    };
    let view = 'car';

    let fanAng = 0;
    let wheelAng = 0;
    function reset(s: FixState) {
      runOn = false;
      fanOn = false;
      ahead.group.visible = false;
      motor.material = s.fan === 'new' ? motorNew : motorOld;
      fuseMesh.material = s.fuse === 'new' ? fuseNewMat : fuseBlownMat;
      thermo.material = s.thermostat === 'new' ? thermoNew : thermoOld;
      baseLevel = s.coolant === 'top' ? 0.78 : 0.42;
      setTemps(25, 25);
      setWire(0);
      streaks.forEach((m) => (m.visible = false));
      puffs.forEach((p) => (p.visible = false));
      steamMat.opacity = 0.5;
      spark.visible = false;
      setXray(view === 'bay');
      stage.invalidate(80);
    }
    reset(def.initial);

    return {
      views: [
        { id: 'car', label: l('Car', 'Auto') },
        { id: 'bay', label: l('X-ray: engine bay', 'Rayos X: motor') },
      ],
      setView(id) {
        const v = VIEWS[id];
        if (!v) return;
        view = id;
        restoreHi?.();
        restoreHi = null;
        setXray(id === 'bay');
        stage.setHome(v[0], v[1], true, v[2]);
      },
      apply(s) {
        reset(s);
      },
      async play(s, id, r) {
        restoreHi?.();
        restoreHi = null;
        reset(s);
        const mode: Mode = id === 'motorway' ? 'motorway' : id === 'idle' ? 'idle' : 'traffic';
        const d = drive(s, mode);
        setXray(true);
        ahead.group.visible = mode === 'traffic';
        runOn = true;
        // play the drive back fast, slowing down around the moments that matter
        const base = mode === 'motorway' ? 300 : 260;
        const frames: number[] = [];
        for (let gt = 0; gt < d.end; ) {
          frames.push(gt);
          let rate = base;
          for (const [a, b, rr] of d.slow) if (gt >= a && gt <= b) rate = Math.min(rate, rr);
          gt += rate / 60;
        }
        frames.push(d.end);
        const n = frames.length - 1;
        let fuseWas = s.fuse === 'new';
        let sparkT = 0;
        await anim(stage, Math.max(0.5, n / 60), (k, dt) => {
          const f = k * n;
          const i = Math.min(n - 1, Math.floor(f));
          const gt = frames[i] + (frames[i + 1] - frames[i]) * (f - i);
          const sm = d.samples[Math.min(d.samples.length - 1, Math.floor(gt))];
          setTemps(sm.T, sm.lower);
          // the fan: a stiff motor lurches round
          const lurch = d.seized ? 0.5 + 0.5 * Math.abs(Math.sin(fanAng * 2.5)) : 1;
          fanAng += sm.fan * 30 * lurch * dt;
          rotor.rotation.x = fanAng;
          setWire(sm.on ? (d.seized ? 2 : 1) : 0);
          if (fuseWas && !sm.fuse) {
            sparkT = 0.4;
            fuseMesh.material = fuseBlownMat;
          }
          fuseWas = sm.fuse;
          if (sparkT > 0) {
            sparkT -= dt;
            spark.visible = sparkT > 0;
            spark.scale.setScalar(0.015 + (0.4 - sparkT) * 0.1);
          }
          moveAir(mode === 'motorway' ? 7 : sm.fan * 2.2, dt);
          if (mode === 'motorway') {
            scroll(30 * dt);
            wheelAng += (30 / car.wheelR) * dt;
            car.spinWheels(wheelAng);
          }
          steam(dt, sm.boil);
          // tags
          const hot = sm.T >= 105;
          setTag(
            runTag,
            sm.boil ? 'red' : hot ? 'yellow' : '',
            `${mode === 'motorway' ? '110 km/h · ' : ''}${tr(l('Minute', 'Minuto'))} ${minute(gt)} · ${deg(sm.T)}${sm.boil ? ' · ' + tr(l('BOILING', 'HIERVE')) : ''}`,
          );
          let ft = '';
          let fc = '';
          if (mode === 'motorway') {
            ft = tr(l('Fan off: the wind does it', 'Ventilador apagado: lo hace el viento'));
            fc = 'blue';
          } else if (sm.on) {
            ft = d.seized ? `${tr(l('Fan groaning', 'Ventilador forzado'))} · ${AMPS_SEIZED} A` : `${tr(l('Fan on', 'Ventilador encendido'))} · ${AMPS_OK} A`;
            fc = d.seized ? 'orange' : 'green';
          } else if (d.fuseAt !== null && gt >= d.fuseAt && gt < d.fuseAt + 60) {
            ft = tr(l('Pop! Fuse blown', '¡Pum! Fusible quemado'));
            fc = 'red';
          } else if (sm.want) {
            ft = tr(l('Over 98 °C: fan not turning', 'Más de 98 °C: el ventilador no gira'));
            fc = 'red';
          }
          fanOn = ft !== '';
          if (fanOn) setTag(fanTag, fc, ft);
        });
        fanOn = false;
        streaks.forEach((m) => (m.visible = false));
        spark.visible = false;
        setWire(0);
        if (mode === 'traffic')
          setTag(
            runTag,
            r.pass ? 'green' : 'red',
            r.pass
              ? `20 min · ${tr(l('max', 'máx'))} ${deg(d.maxT)} ✓`
              : `${tr(l('Boiled at minute', 'Hirvió en el minuto'))} ${minute(d.boilAt)} ✗`,
          );
        else if (mode === 'motorway') setTag(runTag, 'green', `20 min · 110 km/h · ${deg(d.maxT)} ✓`);
        else
          setTag(
            runTag,
            r.pass ? 'green' : 'red',
            r.pass
              ? `${tr(l('Fan works', 'El ventilador funciona'))} ✓`
              : d.fuseAt !== null
                ? `${tr(l('Fuse blew at', 'Fusible quemado a'))} ${AMPS_SEIZED} A ✗`
                : `${tr(l('No power to the fan', 'Sin corriente en el ventilador'))} ✗`,
          );
        if (d.boilAt !== null) {
          await anim(stage, 0.9, (k, dt) => {
            steamMat.opacity = 0.5 * (1 - k);
            steam(dt, true);
          });
          puffs.forEach((p) => (p.visible = false));
          steamMat.opacity = 0.5;
        }
        setXray(view === 'bay');
      },
      highlight(id) {
        restoreHi?.();
        restoreHi = null;
        const list = id ? parts.get(id) : undefined;
        if (list) {
          // everything here lives under the bonnet: show it through the body while highlighted
          const wasX = xray;
          setXray(true);
          const undo = list.map((o) => highlight(o));
          restoreHi = () => {
            undo.forEach((u) => u());
            if (!wasX) setXray(false);
          };
        }
        stage.invalidate(60);
      },
    };
  },
};

export default def;
