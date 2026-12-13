import type * as THREE from 'three';
import type { L } from '../core/i18n';
import type { LawContent } from '../core/types';
import type { Stage, StageOpts } from '../three/stage';
import type { ChallengeDef, Challenges, Hud } from '../ui/widgets';

// ---------- Play (sandbox) ----------
export interface PlayCtx {
  stage: Stage;
  hud: Hud;
  /** Container for controls in the bottom sheet. */
  controls: HTMLElement;
  challenges: Challenges;
  law: number;
}

export interface PlayModule {
  intro: L;
  /** Hint shown over the 3D view; null for none (default: the drag hint). */
  hint?: L | null;
  challenges: ChallengeDef[];
  stageOpts: StageOpts;
  mount(ctx: PlayCtx): () => void;
}

// ---------- Fix it ----------
export type FixState = Record<string, string>;

export interface FixPart {
  id: string;
  name: L;
  /** What you find when you look at it (may depend on the current state). */
  reading: (s: FixState) => L;
  /** Where to fly the camera when inspecting (optional). */
}

export interface FixChange {
  id: string;
  part: string;
  label: L;
  options: { v: string; label: L }[];
}

export interface FixHyp {
  id: string;
  text: L;
  correct?: boolean;
}

export interface FixMetric {
  label: L;
  value: string;
  state?: '' | 'ok' | 'bad' | 'warn';
}

export interface FixResult {
  pass: boolean;
  headline: L;
  metrics: FixMetric[];
}

export interface FixTest {
  id: string;
  label: L;
  /** A measurement rather than a check of the fix: no "is it the one that failed?" nudge when it passes. */
  probe?: boolean;
}

export interface FixScene {
  /** Show the machine in state s (no animation). */
  apply(s: FixState): void;
  /** Animate a test run; resolve when the animation ends. */
  play(s: FixState, testId: string, r: FixResult): Promise<void>;
  /** Highlight a part (null to clear). */
  highlight(partId: string | null): void;
  /** Extra view modes, e.g. thermal camera. */
  views?: { id: string; label: L }[];
  setView?(id: string): void;
}

export interface FixDef {
  title: L;
  machine: L;
  who: L;
  symptom: L;
  system: L;
  parts: FixPart[];
  changes: FixChange[];
  hyps: FixHyp[];
  initial: FixState;
  tests: FixTest[];
  /** The test that must pass to call it fixed. */
  goal: string;
  test(s: FixState, testId: string): FixResult;
  debrief(s: FixState): L;
  stageOpts: StageOpts;
  build(stage: Stage, pick: (partId: string) => void): FixScene;
  /** Optional: a second opinion you can ask for. */
  freshView?: { who: L; says: L };
  /** Optional: earlier entries already in the notebook (what was tried before). */
  history?: L[];
  /** Optional: a troubleshooting lesson this case teaches, shown once it is fixed. */
  lesson?: L;
}

export interface FixModule {
  def: FixDef;
}

// ---------- Machine Hall ----------
export interface HallPart {
  id: string;
  name: L;
  desc: L;
  /** Which law this part mostly obeys. */
  law: number;
}

export interface HallMachine {
  parts: HallPart[];
  /** Objects for each part id (tap to select). */
  objects: Map<string, THREE.Object3D>;
  setExplode(t: number): void;
  /** Optional running animation. */
  update?(dt: number, running: boolean): void;
  canRun?: boolean;
}

export interface HallModule {
  title: L;
  blurb: L;
  stageOpts: StageOpts;
  build(stage: Stage): HallMachine;
}

export interface LawLoaders {
  content: () => Promise<{ default: LawContent }>;
  play: () => Promise<{ default: PlayModule }>;
  fix: () => Promise<{ default: FixDef }>;
  hall: () => Promise<{ default: HallModule }>;
}
