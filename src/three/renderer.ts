import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { getState } from '../core/store';

let renderer: THREE.WebGLRenderer | null = null;
let env: THREE.Texture | null = null;
let failed = false;
let dprScale = 1; // adaptive multiplier (drops when frames are slow)

export function baseDpr(): number {
  const q = getState().settings.quality;
  const d = window.devicePixelRatio || 1;
  if (q === 'low') return 1;
  if (q === 'high') return Math.min(d, 2);
  return Math.min(d, 1.6);
}

export function currentDpr(): number {
  return Math.max(1, baseDpr() * dprScale);
}

/** Lower resolution a notch when the device is struggling. Returns true if changed. */
export function degrade(): boolean {
  if (getState().settings.quality !== 'auto' || dprScale <= 0.65) return false;
  dprScale = Math.max(0.65, dprScale - 0.15);
  renderer?.setPixelRatio(currentDpr());
  return true;
}

export function getRenderer(): THREE.WebGLRenderer | null {
  if (renderer) return renderer;
  if (failed) return null;
  try {
    const dpr = window.devicePixelRatio || 1;
    const lowQ = getState().settings.quality === 'low';
    renderer = new THREE.WebGLRenderer({
      antialias: !lowQ && dpr < 2.5,
      alpha: false,
      powerPreference: 'default',
      stencil: false,
    });
    renderer.setPixelRatio(currentDpr());
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.domElement.className = 'gl';
    renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });
    return renderer;
  } catch (err) {
    console.error(err);
    failed = true;
    return null;
  }
}

export function resetQuality(): void {
  dprScale = 1;
  renderer?.setPixelRatio(currentDpr());
}

/** Shared image-based lighting so metals look like metal. */
export function getEnv(): THREE.Texture | null {
  if (env) return env;
  const r = getRenderer();
  if (!r) return null;
  const pm = new THREE.PMREMGenerator(r);
  const room = new RoomEnvironment();
  env = pm.fromScene(room, 0.04).texture;
  pm.dispose();
  return env;
}
