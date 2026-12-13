import * as THREE from 'three';
import { l, tr } from '../../core/i18n';
import { Exploder, MAT, blobShadow, box, cyl, own, std, tag } from '../../three/kit';
import type { HallModule } from '../types';

const RD = 0.15; // disc radius
const TH = 0.024; // disc thickness
const C = new THREE.Vector3(0, 0.3, 0); // disc centre
const ANG = 1.0; // caliper position around the disc (rad)

/** Ring-sector pad shape around the disc centre. */
function padGeo(r0: number, r1: number, half: number, depth: number) {
  const s = new THREE.Shape();
  s.absarc(0, 0, r1, -half, half, false);
  s.absarc(0, 0, r0, half, -half, true);
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 10 });
  g.translate(0, 0, -depth / 2);
  return g;
}

const mod: HallModule = {
  title: l('Disc brake', 'Freno de disco'),
  blurb: l(
    'A machine for turning motion into heat. Fluid pressure pushes pistons, pistons squeeze pads, pads rub the spinning disc, and the car’s energy leaves as heat. Run it and watch the disc glow.',
    'Una máquina para convertir movimiento en calor. La presión del líquido empuja los pistones, los pistones aprietan las pastillas, las pastillas frotan el disco que gira y la energía del auto se va como calor. Ponla en marcha y mira brillar el disco.',
  ),
  stageOpts: {
    camPos: [0.42, 0.5, 0.78],
    target: [0.03, 0.3, 0],
    fov: 40,
    fit: [0.66, 0.6],
    orbit: { minDist: 0.3, maxDist: 2.2, minPolar: 0.2, maxPolar: 1.56 },
    floor: { radius: 2.5 },
  },
  build(stage) {
    const scene = stage.scene;
    const root = new THREE.Group();
    root.position.copy(C);
    scene.add(root, blobShadow(0.5, 0.35, 0.45));
    const ex = new Exploder();

    // ---- disc (vented: two faces with fins between) ----
    const discMat = own(std(0x8e979f, { metal: 0.7, rough: 0.42 }));
    const discG = new THREE.Group();
    const face = (z: number) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.08, RD, 48, 1), discMat);
      ring.position.z = z;
      const back = ring.clone();
      back.rotation.y = Math.PI;
      return [ring, back];
    };
    discG.add(...face(TH / 2), ...face(-TH / 2));
    const edge = new THREE.Mesh(new THREE.CylinderGeometry(RD, RD, TH, 48, 1, true), discMat);
    edge.rotation.x = Math.PI / 2;
    discG.add(edge);
    const finMat = own(std(0x6c757f, { metal: 0.6, rough: 0.5 }));
    for (let i = 0; i < 30; i++) {
      const a = (i / 30) * Math.PI * 2;
      const fin = box(0.064, 0.006, TH * 0.9, finMat);
      fin.position.set(Math.cos(a) * 0.115, Math.sin(a) * 0.115, 0);
      fin.rotation.z = a;
      discG.add(fin);
    }
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.13;
      const rr = i % 2 ? 0.105 : 0.13;
      const hole = cyl(0.006, 0.006, TH + 0.002, own(std(0x1a1d22)), 8);
      hole.rotation.x = Math.PI / 2;
      hole.position.set(Math.cos(a) * rr, Math.sin(a) * rr, 0);
      discG.add(hole);
    }
    const hat = cyl(0.082, 0.082, 0.034, discMat, 36);
    hat.rotation.x = Math.PI / 2;
    hat.position.z = 0.02;
    discG.add(hat);
    root.add(discG);

    // ---- hub with studs (turns with the disc) ----
    const hubG = new THREE.Group();
    const hub = cyl(0.058, 0.062, 0.07, MAT.steelDark(), 28);
    hub.rotation.x = Math.PI / 2;
    hub.position.z = -0.05;
    hubG.add(hub);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const st = cyl(0.006, 0.006, 0.06, MAT.steel(), 8);
      st.rotation.x = Math.PI / 2;
      st.position.set(Math.cos(a) * 0.05, Math.sin(a) * 0.05, 0.05);
      hubG.add(st);
    }
    root.add(hubG);

    // ---- caliper assembly, in a frame rotated to ANG ----
    const calFrame = new THREE.Group();
    calFrame.rotation.z = ANG;
    root.add(calFrame);
    const red = own(std(0xd2402f, { metal: 0.35, rough: 0.4 }));
    const caliper = new THREE.Group();
    const sideIn = box(0.075, 0.13, 0.03, red, 0.01);
    sideIn.position.set(0.122, 0, -0.04);
    const sideOut = box(0.07, 0.12, 0.022, red, 0.01);
    sideOut.position.set(0.124, 0, 0.037);
    const bridge = box(0.026, 0.12, 0.1, red, 0.008);
    bridge.position.set(0.168, 0, 0);
    const logo = box(0.04, 0.07, 0.002, own(std(0xf2f4f7, { rough: 0.5 })));
    logo.position.set(0.124, 0, 0.049);
    caliper.add(sideIn, sideOut, bridge, logo);
    calFrame.add(caliper);

    const padMat = own(std(0x4a4038, { metal: 0.1, rough: 0.95 }));
    const backMat = own(std(0x7d868f, { metal: 0.6, rough: 0.4 }));
    const pad = (sign: number) => {
      const g = new THREE.Group();
      const fr = new THREE.Mesh(padGeo(0.094, 0.148, 0.36, 0.009), padMat);
      const bp = new THREE.Mesh(padGeo(0.09, 0.152, 0.4, 0.003), backMat);
      bp.position.z = sign * 0.006;
      g.add(fr, bp);
      g.rotation.z = 0; // already in the caliper frame (centred on +x)
      return g;
    };
    const padOut = pad(1);
    const padIn = pad(-1);
    const GAP = 0.004;
    const padZ = TH / 2 + 0.0045 + GAP;
    padOut.position.z = padZ;
    padIn.position.z = -padZ;
    calFrame.add(padOut, padIn);

    const pistons = new THREE.Group();
    const seals = new THREE.Group();
    const pistonMat = own(std(0xd9dde2, { metal: 0.9, rough: 0.2 }));
    const sealMat = own(std(0x1a1a1a, { rough: 0.9 }));
    for (const t of [-0.03, 0.03]) {
      const p = cyl(0.017, 0.017, 0.026, pistonMat, 18);
      p.rotation.x = Math.PI / 2;
      p.position.set(0.121, t, -0.022);
      pistons.add(p);
      const sl = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.0035, 6, 20), sealMat);
      sl.position.set(0.121, t, -0.03);
      seals.add(sl);
    }
    calFrame.add(pistons, seals);

    // hose + bleed screw
    const hoseG = new THREE.Group();
    const hosePath = new THREE.CatmullRomCurve3([new THREE.Vector3(0.14, -0.05, -0.058), new THREE.Vector3(0.2, -0.12, -0.09), new THREE.Vector3(0.24, -0.25, -0.12), new THREE.Vector3(0.3, -0.33, -0.13)]);
    const hose = new THREE.Mesh(new THREE.TubeGeometry(hosePath, 24, 0.007, 8, false), own(std(0x15181d, { rough: 0.7 })));
    const banjo = cyl(0.011, 0.011, 0.02, MAT.steel(), 10);
    banjo.rotation.x = Math.PI / 2;
    banjo.position.set(0.14, -0.05, -0.06);
    const bleed = cyl(0.005, 0.005, 0.03, MAT.steel(), 8);
    bleed.position.set(0.12, 0.07, -0.045);
    const cap = cyl(0.007, 0.007, 0.01, own(std(0x2a7fd4, { rough: 0.5 })), 8);
    cap.position.set(0.12, 0.086, -0.045);
    hoseG.add(hose, banjo, bleed, cap);
    calFrame.add(hoseG);

    // mounting bracket behind
    const bracket = box(0.05, 0.16, 0.012, MAT.iron(), 0.004);
    bracket.position.set(0.1, 0, -0.07);
    calFrame.add(bracket);

    // ---- explode ----
    ex.add(caliper, [0.6, 0, 0.8], 0.16);
    ex.add(padOut, [0, 0, 1], 0.1);
    ex.add(padIn, [0, 0, -1], 0.07);
    ex.add(pistons, [0.3, 0, -1], 0.14);
    ex.add(seals, [0.5, 0, -1], 0.2);
    ex.add(hoseG, [1, -0.3, -0.5], 0.12);
    ex.add(bracket, [0, 0, -1], 0.2);
    ex.add(hubG, [0, 0, -1], 0.16);

    // ---- status tag ----
    const st = tag('', 'yellow');
    let stOn = false;
    stage.addLabel(st, () => new THREE.Vector3(0, C.y + RD + 0.07, 0), { visible: () => stOn });

    // ---- motion ----
    let w = 10;
    let a = 0;
    let heat = 0;
    let t = 0;
    const setClamp = (k: number) => {
      const shift = GAP * k;
      padOut.position.z = padZ - shift;
      padIn.position.z = -padZ + shift;
      pistons.position.z = shift;
    };
    const glow = () => {
      discMat.emissive.setRGB(0.95, 0.05 + heat * 0.4, 0.0);
      discMat.emissiveIntensity = Math.min(1.3, heat * 1.6);
      padMat.emissive.setRGB(1, 0.25, 0);
      padMat.emissiveIntensity = heat * 0.5;
    };

    const objects = new Map<string, THREE.Object3D>([
      ['disc', discG],
      ['pads', padOut],
      ['pistons', pistons],
      ['seals', seals],
      ['caliper', caliper],
      ['hub', hubG],
      ['hose', hoseG],
    ]);
    return {
      objects,
      canRun: true,
      parts: [
        {
          id: 'disc',
          name: l('Disc (rotor)', 'Disco'),
          desc: l(
            'Turns the car’s motion into heat. It is vented: fins inside pump air through it to carry the heat away. One hard stop from 100 km/h can heat it past 300 °C.',
            'Convierte el movimiento del auto en calor. Es ventilado: las aletas internas bombean aire para llevarse el calor. Una frenada fuerte desde 100 km/h puede calentarlo a más de 300 °C.',
          ),
          law: 3,
        },
        {
          id: 'pads',
          name: l('Brake pads', 'Pastillas de freno'),
          desc: l('Friction material squeezed against the disc. Here friction is the tool: it is what turns motion into heat.', 'Material de fricción que se aprieta contra el disco. Aquí la fricción es la herramienta: es lo que convierte el movimiento en calor.'),
          law: 6,
        },
        {
          id: 'pistons',
          name: l('Pistons', 'Pistones'),
          desc: l('Brake fluid pushes them out. The pressure from your foot, acting on their large area, squeezes the pads with over a tonne of force.', 'El líquido de frenos los empuja. La presión de tu pie, actuando sobre su gran área, aprieta las pastillas con más de una tonelada de fuerza.'),
          law: 7,
        },
        {
          id: 'seals',
          name: l('Piston seals', 'Retenes de pistón'),
          desc: l(
            'Square rubber rings that twist as the piston moves out and pull it back a fraction of a millimetre when you let go. If a piston sticks, the pad keeps rubbing and the energy keeps turning into heat, like Sam’s scooter.',
            'Anillos de goma cuadrados que se tuercen cuando el pistón sale y lo devuelven una fracción de milímetro al soltar. Si un pistón se traba, la pastilla sigue rozando y la energía se sigue yendo en calor, como en el patinete de Sam.',
          ),
          law: 3,
        },
        {
          id: 'caliper',
          name: l('Caliper', 'Pinza'),
          desc: l('A stiff clamp around the disc. If it flexed under the squeeze, the pedal would feel soft and the pads would wear unevenly.', 'Una abrazadera rígida alrededor del disco. Si se flexionara al apretar, el pedal se sentiría blando y las pastillas se gastarían desparejas.'),
          law: 4,
        },
        {
          id: 'hub',
          name: l('Hub and studs', 'Buje y espárragos'),
          desc: l('Carries the wheel on a bearing. The disc is clamped between hub and wheel, so it turns with the wheel.', 'Lleva la rueda sobre un rodamiento. El disco queda apretado entre buje y rueda, así que gira con ella.'),
          law: 6,
        },
        {
          id: 'hose',
          name: l('Hose and bleed screw', 'Manguera y purgador'),
          desc: l('Brings the pressurised fluid. The bleed screw lets trapped air out: air squashes, fluid doesn’t.', 'Trae el líquido a presión. El purgador deja salir el aire atrapado: el aire se comprime, el líquido no.'),
          law: 7,
        },
      ],
      setExplode(v) {
        ex.set(v);
        if (v > 0.01) setClamp(0);
      },
      update(dt, running) {
        if (!running) return;
        t += dt;
        const c = t % 5;
        let k = 0;
        if (c < 2.2) {
          w += (10 - w) * Math.min(1, dt * 1.5);
          st.textContent = tr(l('Rolling: the disc turns with the wheel', 'Rodando: el disco gira con la rueda'));
        } else if (c < 3.8) {
          k = Math.min(1, (c - 2.2) / 0.15);
          w = Math.max(1.2, w - dt * 6);
          heat = Math.min(1, heat + dt * 0.12 * w);
          st.textContent = tr(l('Braking: motion → heat', 'Frenando: movimiento → calor'));
        } else {
          k = Math.max(0, 1 - (c - 3.8) / 0.2);
          w += (10 - w) * Math.min(1, dt * 1.2);
          st.textContent = tr(l('Released: the seals pull the pistons back', 'Soltado: los retenes retraen los pistones'));
        }
        stOn = true;
        heat = Math.max(0, heat - dt * 0.07);
        setClamp(k);
        a -= w * dt;
        discG.rotation.z = a;
        hubG.rotation.z = a;
        glow();
      },
    };
  },
};

export default mod;
