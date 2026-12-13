import * as THREE from 'three';
import { l, num, tr } from '../../core/i18n';
import { Exploder, blobShadow, tag } from '../../three/kit';
import type { HallModule } from '../types';
import { STROKES, buildEngine } from './engine';

const ROOT_Y = 0.19;

const mod: HallModule = {
  title: l('Four-stroke engine', 'Motor de cuatro tiempos'),
  blurb: l(
    'One cylinder, cut open. Two turns of the crank make one bang: intake, squeeze, bang, blow. Run it to follow a charge of fuel and air through the engine, or take it apart.',
    'Un cilindro, abierto al medio. Dos vueltas del cigüeñal hacen una explosión: admisión, compresión, explosión, escape. Ponlo en marcha para seguir una carga de aire y combustible por el motor, o desármalo.',
  ),
  stageOpts: {
    camPos: [0.66, 0.84, 1.42],
    target: [0, ROOT_Y + 0.33, 0.04],
    fov: 36,
    fit: [0.72, 1.18],
    orbit: { minPolar: 0.3, maxPolar: 1.55, minDist: 0.5, maxDist: 4 },
  },

  build(stage) {
    const scene = stage.scene;
    const eng = buildEngine();
    eng.root.position.y = ROOT_Y;
    scene.add(eng.root);
    const shadow = blobShadow(0.6, 0.45, 0.5);
    shadow.position.y = 0.003;
    scene.add(shadow);

    const ex = new Exploder();
    const P = eng.parts;
    ex.add(P.head, [0, 1, 0], 0.2);
    ex.add(P.valves, [0, 1, 0.55], 0.34);
    ex.add(P.cams, [0, 1, 0], 0.46);
    ex.add(P.plug, [0, 1, 0.9], 0.38);
    ex.add(P.piston, [0, 0.25, 1], 0.34);
    ex.add(P.rod, [0, 0, 1], 0.2);
    ex.add(P.crank, [0, -0.5, 1], 0.08);
    ex.add(P.block, [0, 0, -1], 0.16);

    const runTag = tag('', 'yellow');
    let tagOn = false;
    stage.addLabel(runTag, () => new THREE.Vector3(0, ROOT_Y + 0.74, 0), { visible: () => tagOn });
    let th = 0;
    let w = 0;
    eng.setAngle(th);

    const objects = new Map<string, THREE.Object3D>(Object.entries(P));
    return {
      objects,
      canRun: true,
      parts: [
        {
          id: 'piston',
          name: l('Piston and rings', 'Pistón y aros'),
          desc: l(
            'The burning gas pushes on its whole top: 50 bar on this 15 cm piston is a force of nearly 9 tonnes. The rings seal the gap to the cylinder wall, and the piston is made a little smaller than the bore because it grows more than the cylinder when hot.',
            'El gas que arde empuja sobre toda su cara: 50 bar sobre este pistón de 15 cm son una fuerza de casi 9 toneladas. Los aros sellan el hueco con la pared del cilindro, y el pistón se hace un poco más chico que el cilindro porque al calentarse crece más que él.',
          ),
          law: 7,
        },
        {
          id: 'plug',
          name: l('Spark plug', 'Bujía'),
          desc: l(
            'A spark jumps a gap of under a millimetre just before the piston reaches the top. The gas burns at over 2,000 °C and its pressure jumps several times over in a few thousandths of a second.',
            'Una chispa salta un hueco de menos de un milímetro justo antes de que el pistón llegue arriba. El gas arde a más de 2000 °C y su presión se multiplica en unas milésimas de segundo.',
          ),
          law: 9,
        },
        {
          id: 'valves',
          name: l('Valves and springs', 'Válvulas y resortes'),
          desc: l(
            'Mushroom-shaped doors: the intake (blue side) lets the fresh mix in, the exhaust (orange side) lets the burnt gas out. Springs snap them shut. Mechanics leave a tiny gap above each valve stem, because a hot valve grows longer and must still close.',
            'Puertas con forma de hongo: la de admisión (lado azul) deja entrar la mezcla fresca, la de escape (lado naranja) deja salir el gas quemado. Los resortes las cierran de golpe. Los mecánicos dejan una holgura mínima sobre cada vástago, porque una válvula caliente se alarga y aun así tiene que cerrar.',
          ),
          law: 9,
        },
        {
          id: 'cams',
          name: l('Camshafts and timing belt', 'Árboles de levas y correa'),
          desc: l(
            'Each cam lobe is a ramp wrapped into a circle: as it comes round it pushes its valve open. The belt drives them from the crank at exactly half speed, a 2:1 ratio, so each valve opens once every two turns.',
            'Cada leva es una rampa enrollada en un círculo: al pasar empuja su válvula y la abre. La correa las mueve desde el cigüeñal exactamente a la mitad de velocidad, una relación 2:1, así cada válvula se abre una vez cada dos vueltas.',
          ),
          law: 2,
        },
        {
          id: 'head',
          name: l('Cylinder head', 'Culata'),
          desc: l(
            'The lid of the combustion chamber, with the ports for the gas in and out. Only about a third of the fuel’s energy ends up turning the crank; most of the rest leaves as heat, through the exhaust and through the head into the cooling system.',
            'La tapa de la cámara de combustión, con los conductos de entrada y salida del gas. Solo cerca de un tercio de la energía del combustible termina girando el cigüeñal; casi todo el resto se va como calor, por el escape y por la culata hacia la refrigeración.',
          ),
          law: 3,
        },
        {
          id: 'rod',
          name: l('Connecting rod', 'Biela'),
          desc: l(
            'Turns the piston’s up-and-down push into the crank’s rotation. It is squashed by every bang and tugged at the top of every exhaust stroke, thousands of times a minute: a classic fatigue part, so it is forged and kept smooth.',
            'Convierte el empuje de arriba abajo del pistón en el giro del cigüeñal. Cada explosión la aplasta y en cada escape la estira, miles de veces por minuto: una pieza típica de fatiga, por eso se forja y se deja lisa.',
          ),
          law: 5,
        },
        {
          id: 'crank',
          name: l('Crankshaft and flywheel', 'Cigüeñal y volante'),
          desc: l(
            'The crank throw is a lever arm that turns the push into torque. Only one stroke in four pushes, so the heavy flywheel carries the engine through the other three.',
            'El codo del cigüeñal es un brazo de palanca que convierte el empuje en par. Solo uno de cada cuatro tiempos empuja, así que el volante pesado lleva al motor durante los otros tres.',
          ),
          law: 8,
        },
        {
          id: 'block',
          name: l('Cylinder and crankcase', 'Cilindro y cárter'),
          desc: l(
            'The piston slides up and down the cylinder on a thin film of oil. Without it the friction would turn into heat fast enough to weld the piston to the wall.',
            'El pistón sube y baja por el cilindro sobre una fina película de aceite. Sin ella, la fricción se convertiría en calor tan rápido que soldaría el pistón a la pared.',
          ),
          law: 6,
        },
      ],
      setExplode(v) {
        ex.set(v);
      },
      update(dt, running) {
        w += ((running ? 1 : 0) - w) * Math.min(1, dt * 3);
        if (w < 0.01 && !running) {
          w = 0;
          tagOn = false;
          return;
        }
        th += Math.min(dt, 0.05) * w * 2 * Math.PI * 0.35;
        const st = eng.setAngle(th);
        tagOn = running;
        runTag.textContent = `${st.stroke + 1} · ${tr(l(STROKES[st.stroke][0], STROKES[st.stroke][1]))} · ${num(st.p, st.p < 10 ? 1 : 0)} bar`;
        runTag.className = `tag label3d ${['blue', 'violet', 'orange', ''][st.stroke]}`;
        if (!running) stage.invalidate(60);
      },
    };
  },
};

export default mod;
