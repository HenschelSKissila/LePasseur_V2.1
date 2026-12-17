import type { Library } from './engine/library';
import { isArticleNoun } from './engine/library';
import { imgOf } from './engine/questions';
import { MASTER_BOX } from './engine/srs';
import { rng } from './engine/util';
import type { DomainKey, Expr, Kind, Level, Progress, TargetKey, Word } from './types';
import { eKey, wKey } from './types';

export interface WordFilter { dom: DomainKey; sub?: string; level: Level | 'all'; kinds?: Kind[]; withImage?: boolean; nounsOnly?: boolean }

export function filterWords(lib: Library, f: WordFilter): Word[] {
  return lib.wordsFor(f.dom, f.level, f.sub).filter((w) =>
    (!f.kinds?.length || f.kinds.includes(w.kind)) && (!f.withImage || !!imgOf(w)) && (!f.nounsOnly || isArticleNoun(w)));
}

/** Ordre d'étude : révisions dues (les plus anciennes d'abord), puis mots nouveaux, puis le reste */
export function studyOrder(words: Word[], progress: Map<TargetKey, Progress>, seed = Date.now()): Word[] {
  const r = rng(seed);
  const now = Date.now();
  const due: Word[] = [], fresh: Word[] = [], later: Word[] = [];
  for (const w of words) {
    const p = progress.get(wKey(w));
    if (!p) fresh.push(w);
    else if (p.due <= now && p.box < MASTER_BOX + 2) due.push(w);
    else later.push(w);
  }
  due.sort((a, b) => progress.get(wKey(a))!.due - progress.get(wKey(b))!.due);
  return [...due, ...r.shuffle(fresh), ...r.shuffle(later)];
}

export function exprOrder(exprs: Expr[], progress: Map<TargetKey, Progress>, seed = Date.now()): Expr[] {
  const r = rng(seed);
  const now = Date.now();
  const due = exprs.filter((e) => { const p = progress.get(eKey(e)); return p && p.due <= now; });
  const fresh = exprs.filter((e) => !progress.has(eKey(e)));
  const rest = exprs.filter((e) => { const p = progress.get(eKey(e)); return p && p.due > now; });
  return [...r.shuffle(due), ...r.shuffle(fresh), ...r.shuffle(rest)];
}

/** Erreurs récentes non encore rattrapées */
export function errorTargets(progress: Map<TargetKey, Progress>): TargetKey[] {
  return [...progress.values()].filter((p) => p.lastWrong && p.box <= 2).sort((a, b) => (b.lastWrong ?? 0) - (a.lastWrong ?? 0)).map((p) => p.key);
}

export function dueCount(lib: Library, dom: DomainKey, progress: Map<TargetKey, Progress>, sub?: string): number {
  const now = Date.now();
  let n = 0;
  for (const w of lib.wordsFor(dom, 'all', sub)) { const p = progress.get(wKey(w)); if (p && p.due <= now) n++; }
  return n;
}

/** Mot du jour : stable sur la journée, de préférence illustré et non maîtrisé */
export function wordOfDay(lib: Library, dom: DomainKey, level: Level, sub?: string): Word | undefined {
  const d = new Date();
  const seed = d.getFullYear() * 1000 + d.getMonth() * 40 + d.getDate();
  const pool = lib.wordsFor(dom, level, sub).filter((w) => imgOf(w) && w.ex.length);
  const list = pool.length ? pool : lib.wordsFor(dom, level, sub);
  return list.length ? list[rng(seed).int(list.length)] : undefined;
}
