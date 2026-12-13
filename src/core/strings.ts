import { l, type L } from './i18n';
import type { Step } from './types';

export const S = {
  appName: l('Why Machines Break', 'Por qué se rompen las máquinas'),
  tagline: l(
    'Nine laws of mechanical engineering. Nine broken machines. One car to fix.',
    'Nueve leyes de la ingeniería mecánica. Nueve máquinas rotas. Un auto que reparar.',
  ),
  start: l('Start Law 1', 'Empezar la Ley 1'),
  continue: l('Continue', 'Continuar'),
  law: l('Law', 'Ley'),
  next: l('Next', 'Siguiente'),
  back: l('Back', 'Atrás'),
  home: l('Home', 'Inicio'),
  done: l('Done', 'Hecho'),
  close: l('Close', 'Cerrar'),
  skip: l('Skip', 'Saltar'),
  machineHall: l('Machine Hall', 'Sala de máquinas'),
  hallSub: l('Every law you finish unlocks a machine you can take apart.', 'Cada ley que terminas desbloquea una máquina que puedes desarmar.'),
  capstone: l('Capstone', 'Desafío final'),
  capstoneTitle: l('The car with nine complaints', 'El auto con nueve quejas'),
  capstoneLocked: l('Finish all nine laws to unlock.', 'Termina las nueve leyes para desbloquearlo.'),
  review: l('Review', 'Repaso'),
  reviewDue: l('{n} due', '{n} pendientes'),
  settings: l('Settings', 'Ajustes'),
  comingSoon: l('Coming soon', 'Muy pronto'),
  locked: l('Locked', 'Bloqueado'),
  complete: l('Complete', 'Completada'),
  progress: l('{n} of 9 laws', '{n} de 9 leyes'),
  resetView: l('Reset view', 'Restablecer vista'),
  slowMo: l('Slow-mo', 'Cámara lenta'),
  challenges: l('Challenges', 'Retos'),
  nextStep: l('Next: {s}', 'Siguiente: {s}'),
  finishLaw: l('Finish law', 'Terminar la ley'),
  loading: l('Loading…', 'Cargando…'),
  webglFail: l(
    'Your browser could not start 3D graphics. Try closing other tabs, or use a recent Chrome, Safari or Firefox.',
    'Tu navegador no pudo iniciar los gráficos 3D. Cierra otras pestañas o usa un Chrome, Safari o Firefox reciente.',
  ),
  dragHint: l('Drag the glowing parts · drag the background to look around', 'Arrastra las piezas que brillan · arrastra el fondo para girar la vista'),
};

export const STEP_NAME: Record<Step, L> = {
  story: l('Story', 'Historia'),
  play: l('Play', 'Juega'),
  fix: l('Fix it', 'Arréglalo'),
  lock: l('Lock it in', 'Fíjalo'),
};

export const STEP_MIN: Record<Step, string> = { story: '2', play: '5', fix: '5', lock: '2' };
