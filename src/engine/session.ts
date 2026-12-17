import type { DomainKey, Expr, Format, Level, Question, Word } from '../types';
import { eKey, wKey } from '../types';
import type { Library } from './library';
import { expressionQ, irregularQ, pairs, wordFormats, wordQuestion } from './questions';
import { norm, rng, type Rng } from './util';

/** Répartition des 100 cibles d'un test complet entre les 11 formats (cahier V4 § 8.3) */
export const FULL_TEST_PLAN: Record<Format, number> = {
  imgToWord: 9, wordToImg: 9, translate: 10, article: 9, cloze: 10, listen: 9,
  typing: 10, pairs: 10, trueFalse: 8, expression: 9, irregular: 7,
};
export const MINI_TEST_PLAN: Record<Format, number> = {
  imgToWord: 2, wordToImg: 2, translate: 3, article: 2, cloze: 2, listen: 2,
  typing: 2, pairs: 0, trueFalse: 2, expression: 2, irregular: 1,
};

/** Garantit l'unicité : une cible (id) et une forme allemande (de) au plus une fois par session */
class UniqueGuard {
  keys = new Set<string>();
  des = new Set<string>();
  can(key: string, de: string) { return !this.keys.has(key) && !this.des.has(norm(de)); }
  take(key: string, de: string) { this.keys.add(key); this.des.add(norm(de)); }
}

interface BuildOpts {
  words: Word[];           // cibles mots, par ordre de priorité
  exprs?: Expr[];          // cibles expressions (formats 10/11)
  count: number;           // nombre de questions souhaité
  formats?: Format[];      // formats autorisés (défaut : tous)
  seed?: number;
  hard?: boolean;          // saisie dans les phrases à trous (niveaux élevés)
}

/**
 * Session d'entraînement « mixte » : alterne les formats en privilégiant le format le moins
 * utilisé parmi ceux possibles pour chaque mot. Aucun mot n'apparaît deux fois.
 */
export function buildPractice(lib: Library, o: BuildOpts): Question[] {
  const r = rng(o.seed ?? Date.now());
  const allowed = new Set<Format>(o.formats ?? ['imgToWord', 'wordToImg', 'translate', 'article', 'cloze', 'listen', 'typing', 'pairs', 'trueFalse', 'expression', 'irregular']);
  const guard = new UniqueGuard();
  const used = new Map<Format, number>();
  const out: Question[] = [];
  const bump = (f: Format) => used.set(f, (used.get(f) ?? 0) + 1);

  const exprQueue = (o.exprs ?? []).slice();
  const irregQueue = r.shuffle(lib.irregular.filter((v) => (o.exprs ?? []).some((e) => e.id === v.e.id)));
  const wordQueue = o.words.slice();

  // part d'expressions dans une session mixte : ~1 question sur 6 si disponibles
  const wantExpr = allowed.has('expression') && exprQueue.length > 0;
  const wantIrreg = allowed.has('irregular') && irregQueue.length > 0;
  const onlyExpr = ![...allowed].some((f) => f !== 'expression' && f !== 'irregular');

  while (out.length < o.count) {
    const slot = out.length;
    // expressions / irréguliers intercalés
    if ((onlyExpr || (slot % 6 === 5)) && (wantExpr || wantIrreg)) {
      const useIrreg = wantIrreg && (!wantExpr || (onlyExpr ? r.next() < 0.3 : slot % 12 === 11));
      if (useIrreg) {
        const v = irregQueue.shift();
        if (v && guard.can(eKey(v.e), v.inf)) {
          const q = irregularQ(lib, v, r);
          if (q) { guard.take(eKey(v.e), v.inf); out.push(q); bump('irregular'); continue; }
        }
      } else {
        const e = exprQueue.shift();
        if (e && !(lib.irregular.some((v) => v.e.id === e.id)) && guard.can(eKey(e), e.de)) {
          const q = expressionQ(lib, e, r);
          if (q) { guard.take(eKey(e), e.de); out.push(q); bump('expression'); continue; }
        }
      }
      if (onlyExpr && !exprQueue.length && !irregQueue.length) break;
      if (onlyExpr) continue;
    }

    const w = wordQueue.shift();
    if (!w) {
      // plus de mots : compléter avec des expressions puis des verbes irréguliers, sinon arrêter
      let pushed = false;
      while (wantExpr && !pushed && exprQueue.length) {
        const e = exprQueue.shift()!;
        if (lib.irregular.some((v) => v.e.id === e.id) || !guard.can(eKey(e), e.de)) continue;
        const q = expressionQ(lib, e, r);
        if (q) { guard.take(eKey(e), e.de); out.push(q); bump('expression'); pushed = true; }
      }
      while (wantIrreg && !pushed && irregQueue.length) {
        const v = irregQueue.shift()!;
        if (!guard.can(eKey(v.e), v.inf)) continue;
        const q = irregularQ(lib, v, r);
        if (q) { guard.take(eKey(v.e), v.inf); out.push(q); bump('irregular'); pushed = true; }
      }
      if (!pushed) break;
      continue;
    }
    if (!guard.can(wKey(w), w.de)) continue;

    // paires : de temps en temps, si 4 autres mots compatibles sont disponibles
    if (allowed.has('pairs') && (used.get('pairs') ?? 0) * 8 <= slot && slot > 2 && r.next() < 0.3) {
      const group = [w];
      for (const x of wordQueue) {
        if (group.length === 5) break;
        if (guard.can(wKey(x), x.de) && !group.some((g) => norm(g.de) === norm(x.de))) group.push(x);
      }
      const q = group.length === 5 ? pairs(lib, group, r, false) : null;
      if (q) {
        for (const g of group) { guard.take(wKey(g), g.de); const i = wordQueue.indexOf(g); if (i >= 0) wordQueue.splice(i, 1); }
        out.push(q); bump('pairs'); continue;
      }
    }

    const fs = wordFormats(lib, w).filter((f) => allowed.has(f));
    if (!fs.length) continue;
    const ordered = r.shuffle(fs).sort((a, b) => (used.get(a) ?? 0) - (used.get(b) ?? 0));
    let q: Question | null = null;
    for (const f of ordered) { q = wordQuestion(lib, w, f, r, { hard: o.hard }); if (q) break; }
    if (!q) continue;
    guard.take(wKey(w), w.de);
    out.push(q); bump(q.format);
  }
  return out;
}

/**
 * Test de palier : ~100 cibles distinctes (ou 20 pour le mini-test), réparties sur les 11 formats.
 * Sélection aléatoire reproductible (graine = identifiant de tentative). Une cible n'apparaît
 * que dans un seul format. Si un format manque de cibles admissibles, on complète avec la traduction.
 */
export function buildLevelTest(lib: Library, dom: DomainKey, level: Level, kind: 'full' | 'mini', seed: number, avoid: Set<string> = new Set(), sub?: string) {
  const r: Rng = rng(seed);
  const plan = kind === 'full' ? FULL_TEST_PLAN : MINI_TEST_PLAN;
  const guard = new UniqueGuard();
  // on évite d'abord les mots des tentatives récentes, sans les exclure si le réservoir est petit
  const prio = (arr: Word[]) => [...r.shuffle(arr.filter((w) => !avoid.has(wKey(w)))), ...r.shuffle(arr.filter((w) => avoid.has(wKey(w))))];
  const words = prio(lib.wordsFor(dom, level, sub));
  const exprsLvl = r.shuffle(lib.exprsFor('general', level).filter((e) => e.cat !== 'unregel'));
  const irregLvl = r.shuffle(lib.irregular.filter((v) => v.e.niv === level));
  const out: Question[] = [];
  let missing = 0;

  const takeWord = (f: Format): boolean => {
    for (const w of words) {
      if (!guard.can(wKey(w), w.de)) continue;
      if (!wordFormats(lib, w).includes(f)) continue;
      const q = wordQuestion(lib, w, f, r, { hard: level >= 'C1' });
      if (!q) continue;
      guard.take(wKey(w), w.de); out.push(q); return true;
    }
    return false;
  };

  const order: Format[] = ['imgToWord', 'wordToImg', 'article', 'cloze', 'typing', 'listen', 'trueFalse', 'translate'];
  for (const f of order) for (let i = 0; i < plan[f]; i++) if (!takeWord(f)) missing++;

  for (let i = 0; i < plan.expression; i++) {
    let ok = false;
    while (exprsLvl.length && !ok) {
      const e = exprsLvl.shift()!;
      if (!guard.can(eKey(e), e.de)) continue;
      const q = expressionQ(lib, e, r);
      if (q) { guard.take(eKey(e), e.de); out.push(q); ok = true; }
    }
    if (!ok) missing++;
  }
  for (let i = 0; i < plan.irregular; i++) {
    let ok = false;
    while (irregLvl.length && !ok) {
      const v = irregLvl.shift()!;
      if (!guard.can(eKey(v.e), v.inf)) continue;
      const q = irregularQ(lib, v, r);
      if (q) { guard.take(eKey(v.e), v.inf); out.push(q); ok = true; }
    }
    if (!ok) missing++;
  }
  // paires : groupes de 5 mots
  for (let g = 0; g < Math.floor(plan.pairs / 5); g++) {
    const group: Word[] = [];
    for (const w of words) {
      if (group.length === 5) break;
      if (guard.can(wKey(w), w.de) && !group.some((x) => norm(x.de) === norm(w.de))) group.push(w);
    }
    const q = group.length === 5 ? pairs(lib, group, r, false) : null;
    if (q) { for (const w of group) guard.take(wKey(w), w.de); out.push(q); } else missing += 5;
  }
  // compléter les formats manquants par la traduction (jamais par une image ou un audio douteux)
  for (let i = 0; i < missing; i++) if (!takeWord('translate')) break;

  // mélange : les paires restent réparties
  return r.shuffle(out);
}

export const countTargets = (qs: Question[]) => qs.reduce((n, q) => n + q.targets.length, 0);
