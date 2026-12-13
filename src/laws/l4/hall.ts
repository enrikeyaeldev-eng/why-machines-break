import * as THREE from 'three';
import { l, tr } from '../../core/i18n';
import { Exploder, MAT, blobShadow, cyl, own, springGeo, std, tag } from '../../three/kit';
import type { HallModule } from '../types';

const Y_EYE = 0.06;
const Y_BODY_TOP = 0.3;
const Y_LOW_SEAT = 0.17;
const Y_TOP_SEAT = 0.5;
const Y_MOUNT = 0.535;

const mod: HallModule = {
  title: l('Coil-over suspension', 'Suspensión coil-over'),
  blurb: l(
    'Two answers to “everything bends”. The spring is a part designed to bend: it soaks up a bump by storing its energy. The damper stops the spring from bouncing forever by turning that energy into heat in oil.',
    'Dos respuestas a “todo se dobla”. El resorte es una pieza hecha para doblarse: absorbe un bache guardando su energía. El amortiguador evita que el resorte rebote para siempre convirtiendo esa energía en calor en el aceite.',
  ),
  stageOpts: {
    camPos: [0.5, 0.47, 0.72],
    target: [0, 0.33, 0],
    fov: 40,
    fit: [0.55, 0.72],
    orbit: { minDist: 0.3, maxDist: 2.2, minPolar: 0.2, maxPolar: 1.56 },
    floor: { radius: 2.5 },
  },
  build(stage) {
    const scene = stage.scene;
    scene.add(blobShadow(0.4, 0.4, 0.4));
    const ex = new Exploder();
    const root = new THREE.Group();
    scene.add(root);

    // moving (wheel) side: body, eye, lower seat — wrapped so explode and motion combine
    const lowerG = new THREE.Group();
    const lower = new THREE.Group();
    lowerG.add(lower);
    const bodyMat = own(std(0x2d6fd0, { metal: 0.5, rough: 0.35 }));
    const body = cyl(0.026, 0.026, Y_BODY_TOP - Y_EYE - 0.02, bodyMat, 24);
    body.position.y = (Y_BODY_TOP + Y_EYE + 0.02) / 2;
    const thread = cyl(0.029, 0.029, 0.12, own(std(0x9aa4b0, { metal: 0.8, rough: 0.35 })), 24);
    thread.position.y = Y_LOW_SEAT - 0.02;
    const cap = cyl(0.02, 0.026, 0.012, MAT.steelDark(), 20);
    cap.position.y = Y_BODY_TOP;
    lower.add(body, thread, cap);
    const eyeG = new THREE.Group();
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.009, 10, 20), MAT.steelDark());
    eye.position.y = Y_EYE;
    const bush = cyl(0.014, 0.014, 0.03, MAT.rubber(), 14);
    bush.rotation.x = Math.PI / 2;
    bush.position.y = Y_EYE;
    eyeG.add(eye, bush);
    lower.add(eyeG);
    const seatG = new THREE.Group();
    const lowSeat = cyl(0.062, 0.062, 0.012, own(std(0xd2402f, { metal: 0.4, rough: 0.4 })), 28);
    lowSeat.position.y = Y_LOW_SEAT;
    const collar = cyl(0.036, 0.036, 0.014, own(std(0xd2402f, { metal: 0.4, rough: 0.4 })), 20);
    collar.position.y = Y_LOW_SEAT - 0.016;
    seatG.add(lowSeat, collar);
    lower.add(seatG);
    root.add(lowerG);

    // fixed (body) side: rod, bump stop, top seat, top mount
    const rodG = new THREE.Group();
    const rod = cyl(0.009, 0.009, Y_MOUNT - Y_BODY_TOP + 0.05, own(std(0xe8edf2, { metal: 0.95, rough: 0.12 })), 14);
    rod.position.y = (Y_MOUNT + Y_BODY_TOP - 0.05) / 2;
    rodG.add(rod);
    root.add(rodG);
    const bumpG = new THREE.Group();
    const bump = cyl(0.016, 0.02, 0.05, own(std(0xffc21a, { rough: 0.85 })), 16);
    bump.position.y = Y_TOP_SEAT - 0.04;
    bumpG.add(bump);
    root.add(bumpG);
    const topG = new THREE.Group();
    const topSeat = cyl(0.062, 0.062, 0.012, own(std(0xd2402f, { metal: 0.4, rough: 0.4 })), 28);
    topSeat.position.y = Y_TOP_SEAT;
    const rubber = cyl(0.042, 0.042, 0.022, MAT.rubber(), 24);
    rubber.position.y = Y_MOUNT - 0.008;
    const plate = cyl(0.058, 0.058, 0.006, MAT.steelDark(), 24);
    plate.position.y = Y_MOUNT + 0.006;
    topG.add(topSeat, rubber, plate);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const st = cyl(0.004, 0.004, 0.03, MAT.steel(), 6);
      st.position.set(Math.cos(a) * 0.045, Y_MOUNT + 0.02, Math.sin(a) * 0.045);
      topG.add(st);
    }
    root.add(topG);

    // spring between the seats (scaled in y as it compresses)
    const L0 = Y_TOP_SEAT - Y_LOW_SEAT - 0.012;
    const springG = new THREE.Group();
    const spring = new THREE.Mesh(springGeo(0.05, 0.0065, 7, L0, 14), own(std(0xffc21a, { metal: 0.5, rough: 0.35 })));
    spring.position.y = Y_LOW_SEAT + 0.006;
    springG.add(spring);
    root.add(springG);

    // screen-right from the default camera is about (+0.82, 0, -0.57)
    ex.add(springG, [0.82, 0.05, -0.57], 0.17);
    ex.add(topG, [0, 1, 0], 0.08);
    ex.add(bumpG, [0, 1, 0], 0.045);
    ex.add(rodG, [0, 1, 0], 0.03);
    ex.add(seatG, [-0.82, 0.25, 0.57], 0.13);
    ex.add(eyeG, [-0.82, -0.2, 0.57], 0.08);

    const st = tag('', 'yellow');
    let stOn = false;
    stage.addLabel(st, () => new THREE.Vector3(0, Y_MOUNT + 0.06, 0), { visible: () => stOn });

    // ---- motion: a bump every 2.6 s, damped rebound ----
    let t = 0;
    const setTravel = (d: number) => {
      lower.position.y = d;
      const len = L0 - d;
      spring.scale.y = len / L0;
      spring.position.y = Y_LOW_SEAT + 0.006 + d;
    };
    bodyMat.emissive.setRGB(1, 0.3, 0);
    bodyMat.emissiveIntensity = 0;
    let heat = 0;

    const objects = new Map<string, THREE.Object3D>([
      ['spring', springG],
      ['damper', lower],
      ['rod', rodG],
      ['seat', seatG],
      ['bump', bumpG],
      ['top', topG],
      ['eye', eyeG],
    ]);
    return {
      objects,
      canRun: true,
      parts: [
        {
          id: 'spring',
          name: l('Coil spring', 'Resorte helicoidal'),
          desc: l(
            'A long steel bar wound into a coil, so it twists a little along its whole length. About 30 N per millimetre: the car’s weight squashes it a few centimetres, and a bump pushes it further.',
            'Una barra de acero larga enrollada, que se tuerce un poco en todo su largo. Unos 30 N por milímetro: el peso del auto la aplasta unos centímetros y un bache la comprime más.',
          ),
          law: 4,
        },
        {
          id: 'damper',
          name: l('Damper (shock absorber)', 'Amortiguador'),
          desc: l(
            'Oil forced through small holes in a piston inside. It turns the energy of the bounce into heat, so the car settles after one bump instead of bouncing on and on.',
            'Aceite forzado por pequeños agujeros de un pistón interno. Convierte la energía del rebote en calor, así el auto se asienta tras un bache en vez de seguir rebotando.',
          ),
          law: 3,
        },
        {
          id: 'rod',
          name: l('Piston rod', 'Vástago'),
          desc: l('Hard chrome, polished so the oil seal slides on it with little friction and little wear.', 'Cromo duro, pulido para que el retén se deslice con poca fricción y poco desgaste.'),
          law: 6,
        },
        {
          id: 'seat',
          name: l('Threaded spring seat', 'Plato roscado'),
          desc: l('Screw it up or down the threaded body to set the ride height: a screw trades many turns for a small, precise movement.', 'Se enrosca arriba o abajo para fijar la altura: un tornillo cambia muchas vueltas por un movimiento pequeño y preciso.'),
          law: 1,
        },
        {
          id: 'bump',
          name: l('Bump stop', 'Tope de goma'),
          desc: l('A very stiff rubber spring that only works at the end of the travel, to stop metal hitting metal on the worst bumps.', 'Un resorte de goma muy rígido que solo actúa al final del recorrido, para que el metal no golpee contra el metal en los peores baches.'),
          law: 4,
        },
        {
          id: 'top',
          name: l('Top mount', 'Copela superior'),
          desc: l('Rubber between the strut and the car body. It soaks up the fast, small vibrations the spring can’t.', 'Goma entre el amortiguador y la carrocería. Absorbe las vibraciones rápidas y pequeñas que el resorte no puede.'),
          law: 8,
        },
        {
          id: 'eye',
          name: l('Lower eye and bushing', 'Ojo inferior y buje'),
          desc: l('A rubber sleeve lets the arm pivot without metal rubbing on metal.', 'Un manguito de goma deja pivotar el brazo sin que el metal roce contra el metal.'),
          law: 6,
        },
      ],
      setExplode(v) {
        ex.set(v);
      },
      update(dt, running) {
        if (!running) return;
        t += dt;
        const c = t % 2.6;
        // bump: fast compression, then a damped rebound
        const w = 9;
        const d = c < 0.12 ? 0.07 * Math.sin((c / 0.12) * (Math.PI / 2)) : 0.07 * Math.exp(-3.2 * (c - 0.12)) * Math.cos(w * (c - 0.12));
        setTravel(d);
        heat = Math.min(1, heat * Math.exp(-dt * 0.6) + Math.abs(d) * dt * 4);
        bodyMat.emissiveIntensity = heat * 0.6;
        stOn = true;
        st.textContent = c < 0.12 ? tr(l('Bump! The spring bends and stores it', '¡Bache! El resorte se dobla y lo guarda')) : tr(l('The damper turns the bounce into heat', 'El amortiguador convierte el rebote en calor'));
      },
    };
  },
};

export default mod;
