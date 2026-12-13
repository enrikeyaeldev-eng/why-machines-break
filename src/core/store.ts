import type { Step } from './types';
import { STEPS } from './types';

export interface LawProgress {
  story?: boolean;
  play?: boolean;
  fix?: boolean;
  lock?: boolean;
  /** Completed sandbox challenge ids. */
  ch?: string[];
  fixStats?: { tests: number; changes: number; looked: number };
  quiz?: number;
  doneAt?: number;
}

export interface ReviewItem {
  box: number;
  dueSession: number;
  dueAt: number;
  seen: number;
  right: number;
}

export interface Settings {
  quality: 'auto' | 'low' | 'high';
}

export interface State {
  v: 1;
  laws: Record<string, LawProgress>;
  review: Record<string, ReviewItem>;
  /** Number of completed law sessions (drives spaced review). */
  session: number;
  capstone: { solved: string[]; done?: boolean };
  hallSeen: number[];
  settings: Settings;
  /** Session index at which the last warm-up was shown. */
  warmupAt?: number;
}

const KEY = 'wmb.progress.v1';

function fresh(): State {
  return { v: 1, laws: {}, review: {}, session: 0, capstone: { solved: [] }, hallSeen: [], settings: { quality: 'auto' } };
}

let state: State = load();
const listeners = new Set<() => void>();

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      if (s && s.v === 1) {
        const base = fresh();
        return { ...base, ...s, settings: { ...base.settings, ...(s.settings || {}) }, capstone: { ...base.capstone, ...(s.capstone || {}) } };
      }
    }
  } catch {
    /* corrupted or unavailable storage */
  }
  return fresh();
}

export function save(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or unavailable: progress lives in memory only */
  }
  listeners.forEach((fn) => fn());
}

export function getState(): State {
  return state;
}

export function onStore(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function lawProg(n: number): LawProgress {
  const k = String(n);
  if (!state.laws[k]) state.laws[k] = {};
  return state.laws[k];
}

export function stepDone(n: number, step: Step): boolean {
  return !!state.laws[String(n)]?.[step];
}

export function markStep(n: number, step: Step): void {
  const p = lawProg(n);
  if (p[step]) return;
  p[step] = true;
  if (STEPS.every((s) => p[s]) && !p.doneAt) {
    p.doneAt = Date.now();
    state.session += 1;
  }
  save();
}

export function isLawDone(n: number): boolean {
  const p = state.laws[String(n)];
  return !!p && STEPS.every((s) => p[s]);
}

export function lawStepsDone(n: number): number {
  const p = state.laws[String(n)];
  return p ? STEPS.filter((s) => p[s]).length : 0;
}

export function doneCount(): number {
  let c = 0;
  for (let i = 1; i <= 9; i++) if (isLawDone(i)) c++;
  return c;
}

export function addChallenge(n: number, id: string): boolean {
  const p = lawProg(n);
  p.ch = p.ch || [];
  if (p.ch.includes(id)) return false;
  p.ch.push(id);
  save();
  return true;
}

export function setSetting<K extends keyof Settings>(k: K, v: Settings[K]): void {
  state.settings[k] = v;
  save();
}

export function resetAll(): void {
  state = fresh();
  save();
}

export function markHallSeen(n: number): void {
  if (!state.hallSeen.includes(n)) {
    state.hallSeen.push(n);
    save();
  }
}
