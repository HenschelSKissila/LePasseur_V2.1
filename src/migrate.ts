import type { AppState } from './db';
import { INTERVALS } from './engine/srs';
import type { Library } from './engine/library';
import type { Progress } from './types';
import { LEVELS } from './types';

/**
 * Import d'une sauvegarde V1 (lp_a1_v1) ou V2 (lp_deutsch_v2), ou d'un export V3.
 * Les anciens identifiants sont convertis grâce au champ `legacy` des mots fusionnés.
 * Quand plusieurs anciennes fiches correspondent au même mot, on garde la meilleure maîtrise.
 */
export interface ImportResult { progress: Progress[]; state: Partial<AppState>; words: number; exprs: number; kind: 'v1' | 'v2' | 'v3' }

export function parseBackup(raw: unknown, lib: Library, now = Date.now()): ImportResult {
  if (!raw || typeof raw !== 'object') throw new Error('Sauvegarde non reconnue');
  const r = raw as Record<string, any>;

  if (r.v === 3 && Array.isArray(r.progress)) {
    return { progress: r.progress as Progress[], state: r.state ?? {}, words: r.progress.length, exprs: 0, kind: 'v3' };
  }
  if (!r.mastery || typeof r.mastery !== 'object') throw new Error('Sauvegarde non reconnue (aucune progression trouvée)');

  const legacyWord = new Map<string, number>();
  for (const w of lib.words) for (const id of w.legacy) legacyWord.set(String(id), w.id);
  const legacyExpr = new Map<string, string>();
  for (const e of lib.exprs) for (const id of e.legacy) legacyExpr.set(String(id), e.id);

  const best = new Map<string, Progress>();
  const add = (key: string, m: number, due: number | undefined) => {
    const box = Math.max(0, Math.min(4, Math.round(m)));
    const prev = best.get(key);
    if (prev && prev.box >= box) return;
    best.set(key, { key, box, due: due && due > 0 ? due : now + INTERVALS[box], seen: Math.max(1, box), ok: box, ko: 0, last: now });
  };
  let words = 0, exprs = 0;
  for (const [id, m] of Object.entries(r.mastery as Record<string, number>)) {
    const nid = legacyWord.get(id);
    if (nid === undefined || !(+m >= 0)) continue;
    add(`w:${nid}`, +m, r.due?.[id]); words++;
  }
  for (const [id, m] of Object.entries((r.emastery ?? {}) as Record<string, number>)) {
    const nid = legacyExpr.get(id);
    if (nid === undefined) continue;
    add(`e:${nid}`, +m, r.edue?.[id]); exprs++;
  }
  const state: Partial<AppState> = {
    xp: +r.xp || 0,
    streak: +r.streak || 0,
    bestStreak: Math.max(+r.bestStreak || 0, +r.streak || 0),
    lastDay: typeof r.last === 'string' ? r.last : '',
  };
  if (LEVELS.includes(r.level)) state.level = r.level;
  if (['general', 'technik', 'medizin'].includes(r.domain)) state.domain = r.domain;
  if (r.domain === 'pflege') { state.domain = 'medizin'; state.sub = 'pflege'; }
  return { progress: [...best.values()], state, words, exprs, kind: r.v === 2 ? 'v2' : 'v1' };
}
