import fs from 'node:fs';
import path from 'node:path';
import { beforeAll, describe, expect, it } from 'vitest';
import type { Expr, Question, Word } from '../types';
import { LEVELS } from '../types';
import { findCloze, Library } from './library';
import { pickDistractors, typingAccept, wordFormats, wordQuestion } from './questions';
import { buildLevelTest, buildPractice, countTargets } from './session';
import { grade, newProgress } from './srs';
import { norm, rng, sharesSense, typingMatches } from './util';

let lib: Library;
let version: { words: number; expressions: number; byDomain: Record<string, number> };
let register: { count: number; sources: Record<string, { license: string }>; entries: { id: number; reviewStatus: string; source: string; verifiedAgainst: unknown[] }[] };
beforeAll(() => {
  const dir = path.resolve(__dirname, '../../public/data');
  const words: Word[] = ['general', 'technik', 'pflege', 'medizin'].flatMap((d) => JSON.parse(fs.readFileSync(`${dir}/words-${d}.json`, 'utf8')));
  const { items } = JSON.parse(fs.readFileSync(`${dir}/expressions.json`, 'utf8')) as { items: Expr[] };
  lib = new Library(words, items);
  version = JSON.parse(fs.readFileSync(`${dir}/version.json`, 'utf8'));
  register = JSON.parse(fs.readFileSync(`${dir}/lexical-register.json`, 'utf8'));
});

/** Entrée ajoutée par l'enrichissement lexical V4 : seules ces entrées portent un statut de vérification */
const isNew = (w: Word) => !!(w as Word & { reviewStatus?: string }).reviewStatus;
/** Même clé que scripts/enrich-lib.mjs : sans article ni parenthèse ni trait d'union */
const dedupKey = (de: string) => de.normalize('NFC').replace(/\([^)]*\)/g, ' ').trim().replace(/^(der|die|das)\s+/, '').replace(/[-‐–]/g, '').replace(/\s+/g, ' ').trim();

/** Vérifie les règles anti-doublon d'une question */
function checkQuestion(q: Question) {
  if (q.options && q.format !== 'trueFalse' && q.format !== 'article') {
    expect(q.options.length).toBe(4);
    const labels = q.options.map((o) => (q.format === 'wordToImg' ? o.img! : norm(o.label)));
    expect(new Set(labels).size).toBe(4);                       // 4 options toutes différentes
    expect(q.answer).toBeGreaterThanOrEqual(0);
    // aucun distracteur synonyme de la bonne réponse (mots)
    const t = lib.word(q.targets[0]);
    if (t && q.format !== 'cloze') {
      const st = lib.senses.get(t.id)!;
      q.options.forEach((o, i) => {
        if (i === q.answer) return;
        const w = lib.word(o.key);
        if (w) expect(sharesSense(st, lib.senses.get(w.id)!)).toBe(false);
      });
    }
  }
  if (q.pairs) {
    expect(q.pairs.left.length).toBe(5);
    expect(new Set(q.pairs.right.map((o) => norm(o.label))).size).toBe(5);
  }
}

describe('données', () => {
  it('contient tous les mots uniques et des expressions', () => {
    expect(lib.words.length).toBe(version.words);
    expect(lib.words.length).toBeGreaterThanOrEqual(8535);
    expect(lib.exprs.length).toBe(3085);
    expect(version.byDomain.medizin + version.byDomain.pflege).toBe(lib.words.filter((w) => w.dom === 'medizin').length);
    const ids = new Set(lib.words.map((w) => w.id));
    expect(ids.size).toBe(lib.words.length);
  });
  it('aucun doublon de mot dans un même domaine', () => {
    const k = new Set<string>();
    for (const w of lib.words) { const key = w.dom + '|' + w.de; expect(k.has(key)).toBe(false); k.add(key); }
  });
  it('enrichissement : aucune entrée nouvelle ne double un mot existant (clé normalisée, tous domaines)', () => {
    const seen = new Map<string, Word>();
    for (const w of lib.words.filter((x) => !isNew(x))) seen.set(dedupKey(w.de), w);
    for (const w of lib.words.filter(isNew)) {
      const k = dedupKey(w.de);
      expect(seen.has(k), `${w.de} (${w.dom}) double ${seen.get(k)?.de} (${seen.get(k)?.dom})`).toBe(false);
      seen.set(k, w);
    }
  });
  it('enrichissement : domaine, sous-domaine, niveau de spécialité, statut et registre pour chaque entrée', () => {
    const reg = new Map(register.entries.map((e) => [e.id, e]));
    const added = lib.words.filter(isNew);
    expect(added.length).toBe(register.count);
    expect(added.length).toBeGreaterThan(1000);
    for (const w of added) {
      expect(w.subdomain, w.de).toBeTruthy();
      expect(['basic', 'professional', 'advanced']).toContain(w.specialty_level);
      expect(['verified-source', 'verified-review']).toContain(w.reviewStatus);
      expect(w.ex.length, w.de).toBeGreaterThan(0);
      const e = reg.get(w.id);
      expect(e, w.de).toBeTruthy();
      expect(register.sources[e!.source]).toBeTruthy();
      expect(e!.verifiedAgainst.length, w.de).toBeGreaterThan(0);
    }
  });
  it('enrichissement : aucune phrase d\'exemple partagée par deux mots nouveaux', () => {
    const s = new Set<string>();
    for (const w of lib.words.filter(isNew)) for (const e of w.ex) { expect(s.has(e.de), e.de).toBe(false); s.add(e.de); }
  });
  it('a des verbes irréguliers, prépositions et NVV analysés', () => {
    expect(lib.irregular.length).toBeGreaterThan(150);
    expect(lib.preps.length).toBeGreaterThan(300);
    expect(lib.nvv.length).toBeGreaterThan(150);
    expect(lib.cloze.size).toBeGreaterThan(4000);
  });
});

describe('outils', () => {
  it('saisie : tolère casse, article et ae/oe/ue/ss, refuse une autre réponse', () => {
    const w = lib.words.find((x) => x.de === 'die Adresse')!;
    const acc = typingAccept(w);
    expect(typingMatches('adresse', acc)).toBe(true);
    expect(typingMatches('die Adresse', acc)).toBe(true);
    expect(typingMatches('Adrese', acc)).toBe(false);
    expect(typingMatches('Strasse', ['Straße'])).toBe(true);
    expect(typingMatches('der Adresse', acc)).toBe(false);
  });
  it('phrase à trous : trouve la forme fléchie', () => {
    const w = { base: 'Apfel', kind: 'noun' } as Word;
    expect(findCloze(w, 'Ich esse einen Apfel.')?.token).toBe('Apfel');
    const v = { base: 'kaufen', kind: 'verb' } as Word;
    expect(findCloze(v, 'Wir kauften ein Auto.')?.token).toBe('kauften');
    expect(findCloze(v, 'Er hat es gekauft.')?.token).toBe('gekauft');
  });
  it('révision espacée : une erreur fait redescendre la carte', () => {
    let p = newProgress('w:1');
    p = grade(p, 2, 0); p = grade(p, 2, 0); p = grade(p, 3, 0);
    expect(p.box).toBe(4);
    p = grade(p, 0, 0);
    expect(p.box).toBe(1);
    expect(p.due).toBe(10 * 60_000);
  });
});

describe('11 formats', () => {
  it('chaque format produit des questions valides', () => {
    const r = rng(42);
    const counts: Record<string, number> = {};
    for (const w of r.shuffle(lib.words).slice(0, 3000)) {
      for (const f of wordFormats(lib, w)) {
        const q = wordQuestion(lib, w, f, r);
        if (!q) continue;
        checkQuestion(q);
        counts[f] = (counts[f] ?? 0) + 1;
      }
    }
    for (const f of ['imgToWord', 'wordToImg', 'translate', 'article', 'cloze', 'listen', 'typing', 'trueFalse']) expect(counts[f] ?? 0).toBeGreaterThan(50);
  });
  it('distracteurs : même nature, jamais le même mot', () => {
    const r = rng(7);
    for (const w of r.shuffle(lib.words).slice(0, 2000)) {
      const d = pickDistractors(lib, w, 3, r, (x) => x.fr1);
      for (const x of d) { expect(x.kind).toBe(w.kind); expect(norm(x.de)).not.toBe(norm(w.de)); }
    }
  });
});

describe('sessions', () => {
  it('10 000 sessions : jamais deux fois le même mot, options distinctes', () => {
    let qCount = 0;
    const formats = new Set<string>();
    for (let s = 0; s < 10_000; s++) {
      const r = rng(s + 1);
      const dom = (['general', 'technik', 'medizin'] as const)[s % 3];
      const lv = LEVELS[s % 6];
      let words = lib.wordsFor(dom, lv);
      if (words.length < 30) words = lib.wordsFor(dom, 'all');
      const pick = r.shuffle(words).slice(0, 30);
      const qs = buildPractice(lib, { words: pick, exprs: r.shuffle(lib.exprsFor('general', lv)).slice(0, 8), count: 15, seed: s + 1 });
      const seen = new Set<string>();
      const seenDe = new Set<string>();
      for (const q of qs) {
        formats.add(q.format);
        for (const t of q.targets) {
          expect(seen.has(t)).toBe(false); seen.add(t);
          const x = lib.get(t)!;
          const de = norm(x.de);
          expect(seenDe.has(de)).toBe(false); seenDe.add(de);
        }
        if (s % 50 === 0) checkQuestion(q);
      }
      qCount += qs.length;
    }
    expect(qCount).toBeGreaterThan(100_000);
    expect(formats.size).toBe(11);
  }, 120_000);

  it('test complet : ~100 cibles distinctes, 11 formats, A1→C2', () => {
    for (const lv of LEVELS) {
      const qs = buildLevelTest(lib, 'general', lv, 'full', 1234);
      const targets = qs.flatMap((q) => q.targets);
      expect(new Set(targets).size).toBe(targets.length);
      expect(countTargets(qs)).toBeGreaterThanOrEqual(95);
      expect(countTargets(qs)).toBeLessThanOrEqual(100);
      const fs2 = new Set(qs.map((q) => q.format));
      expect(fs2.size).toBeGreaterThanOrEqual(10);
      qs.forEach(checkQuestion);
    }
  });
  it('sessions spéciales (expressions seules, irréguliers seuls, erreurs) se terminent', () => {
    const r = rng(3);
    const ex = lib.exprsFor('all', 'B1');
    expect(buildPractice(lib, { words: [], exprs: ex, count: 15, formats: ['expression'], seed: 1 }).length).toBe(15);
    const irr = buildPractice(lib, { words: [], exprs: lib.irregular.map((v) => v.e), count: 15, formats: ['irregular'], seed: 2 });
    expect(irr.length).toBe(15);
    expect(new Set(irr.flatMap((q) => q.targets)).size).toBe(15);
    // peu de mots + irréguliers : ne boucle pas, s'arrête proprement
    const few = buildPractice(lib, { words: r.shuffle(lib.words).slice(0, 3), exprs: lib.irregular.slice(0, 2).map((v) => v.e), count: 30, seed: 4 });
    expect(few.length).toBeLessThanOrEqual(5);
    expect(buildPractice(lib, { words: [], exprs: [], count: 10, seed: 5 }).length).toBe(0);
    for (const f of ['imgToWord', 'wordToImg', 'translate', 'article', 'cloze', 'listen', 'typing', 'trueFalse'] as const) {
      const qs = buildPractice(lib, { words: r.shuffle(lib.wordsFor('general', 'A2')).slice(0, 300), count: 15, formats: [f], seed: 9 });
      expect(qs.length).toBe(15);
      expect(qs.every((q) => q.format === f)).toBe(true);
    }
  });
  it('test reproductible avec la même graine', () => {
    const a = buildLevelTest(lib, 'general', 'B1', 'mini', 99).flatMap((q) => q.targets);
    const b = buildLevelTest(lib, 'general', 'B1', 'mini', 99).flatMap((q) => q.targets);
    expect(a).toEqual(b);
    expect(a.length).toBeGreaterThanOrEqual(18);
  });
  it('tests Technik, Pflege et Medizin fonctionnent', () => {
    expect(countTargets(buildLevelTest(lib, 'medizin', 'B2', 'full', 5))).toBeGreaterThan(80);
    expect(countTargets(buildLevelTest(lib, 'medizin', 'C1', 'full', 5))).toBeGreaterThan(80);
    expect(countTargets(buildLevelTest(lib, 'technik', 'B2', 'full', 5))).toBeGreaterThan(80);
    expect(countTargets(buildLevelTest(lib, 'medizin', 'B1', 'full', 5, new Set(), 'pflege'))).toBeGreaterThan(80);
  });
  it('Pflege est un sous-domaine de Medizin', () => {
    expect(lib.words.some((w) => (w.dom as string) === 'pflege')).toBe(false);
    const pflege = lib.wordsFor('medizin', 'all', 'pflege');
    expect(pflege.length).toBe(version.byDomain.pflege);
    expect(pflege.length).toBeGreaterThan(780);
    expect(lib.wordsFor('pflege' as never, 'all').length).toBe(pflege.length); // ancien domaine encore accepté
    expect(lib.subdomainsOf('medizin')[0].k).toBe('pflege');
    // un test Pflege ne contient que des mots Pflege
    const keys = buildLevelTest(lib, 'medizin', 'B1', 'full', 7, new Set(), 'pflege').flatMap((q) => q.targets).filter((k) => k.startsWith('w:'));
    expect(keys.every((k) => lib.word(k)!.subdomain === 'pflege')).toBe(true);
    // plus aucun doublon après fusion dans Medizin
    const seen = new Set<string>();
    for (const w of lib.wordsFor('medizin', 'all')) { expect(seen.has(w.de), w.de).toBe(false); seen.add(w.de); }
  });
});
