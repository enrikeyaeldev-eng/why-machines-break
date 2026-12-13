import { l } from '../core/i18n';
import type { HallModule } from '../laws/types';

// Placeholder until the capstone car is built.
const mod: HallModule = {
  title: l('The whole car', 'El auto completo'),
  blurb: l('Coming soon.', 'Muy pronto.'),
  stageOpts: { camPos: [4, 2.5, 5], target: [0, 0.6, 0] },
  build: () => ({ parts: [], objects: new Map(), setExplode: () => {} }),
};
export default mod;
