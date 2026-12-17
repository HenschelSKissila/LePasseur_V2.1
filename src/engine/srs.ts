import type { Progress, TargetKey } from '../types';

export const MASTER_BOX = 4;
const MIN = 60_000, DAY = 86_400_000;
/** Intervalle après avoir atteint la boîte n (0..6) */
export const INTERVALS = [10 * MIN, 1 * DAY, 3 * DAY, 7 * DAY, 21 * DAY, 60 * DAY, 150 * DAY];

export type Grade = 0 | 1 | 2 | 3; // 0 À revoir · 1 Difficile · 2 Bien · 3 Facile

export function newProgress(key: TargetKey): Progress {
  return { key, box: 0, due: 0, seen: 0, ok: 0, ko: 0, last: 0 };
}

/** Applique une note à une fiche. Une erreur fait redescendre la carte (elle revient vite). */
export function grade(p: Progress, g: Grade, now = Date.now()): Progress {
  const n = { ...p, seen: p.seen + 1, last: now };
  if (g === 0) {
    n.ko++; n.lastWrong = now;
    n.box = Math.max(0, Math.min(p.box - 2, 1));
  } else {
    n.ok++;
    if (g === 1) n.box = Math.max(p.box, 1);
    else if (g === 2) n.box = Math.min(p.box + 1, INTERVALS.length - 1);
    else n.box = Math.min(p.box + 2, INTERVALS.length - 1);
  }
  const ivl = g === 0 ? INTERVALS[0] : g === 1 ? Math.max(INTERVALS[0], INTERVALS[n.box] / 2) : INTERVALS[n.box];
  n.due = now + ivl;
  return n;
}

export const isDue = (p: Progress | undefined, now = Date.now()) => !p || p.due <= now;
export const isMastered = (p: Progress | undefined) => !!p && p.box >= MASTER_BOX;
export const isLearned = (p: Progress | undefined) => !!p && p.ok >= 1;
