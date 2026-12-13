import { getState, save, type ReviewItem } from './store';

// Leitner boxes: how many completed sessions / days until a question comes back.
const SESSIONS = [0, 1, 2, 4, 8, 16];
const DAYS = [0, 1, 3, 7, 21, 60];
const DAY = 24 * 3600 * 1000;

export function schedule(qid: string, correct: boolean): void {
  const s = getState();
  const prev: ReviewItem = s.review[qid] ?? { box: 0, dueSession: 0, dueAt: 0, seen: 0, right: 0 };
  const box = correct ? Math.min(prev.box + 1, SESSIONS.length - 1) : 0;
  s.review[qid] = {
    box,
    dueSession: s.session + Math.max(SESSIONS[box], correct ? 1 : 0),
    dueAt: Date.now() + DAYS[box] * DAY,
    seen: prev.seen + 1,
    right: prev.right + (correct ? 1 : 0),
  };
  save();
}

/** Ids of questions due now, most urgent first. */
export function dueIds(limit = 99): string[] {
  const s = getState();
  const now = Date.now();
  return Object.entries(s.review)
    .filter(([, r]) => r.dueSession <= s.session || r.dueAt <= now)
    .sort((a, b) => a[1].box - b[1].box || a[1].dueAt - b[1].dueAt)
    .slice(0, limit)
    .map(([id]) => id);
}

/** Law number from a question id like "l3q2". */
export function lawOf(qid: string): number {
  return Number(qid.match(/^l(\d)/)?.[1] ?? 0);
}

export function mastered(): number {
  return Object.values(getState().review).filter((r) => r.box >= 3).length;
}
