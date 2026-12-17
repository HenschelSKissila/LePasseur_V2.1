import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mergeRemote } from '../sync';
import type { AppState } from '../db';
import type { Expr, ExprCat, Word } from '../types';
import { Library } from './library';
import { buildLevelTest } from './session';

const load = (f: string) => JSON.parse(readFileSync(`public/data/${f}`, 'utf8'));
const words: Word[] = [...load('words-general.json'), ...load('words-technik.json'), ...load('words-pflege.json')];
const ex: { cats: ExprCat[]; items: Expr[] } = load('expressions.json');
const lib = new Library(words, ex.items);

describe('renouvellement des tests', () => {
  it('une 2e tentative évite les mots de la 1re', () => {
    const t1 = buildLevelTest(lib, 'general', 'B1', 'full', 11);
    const k1 = new Set(t1.flatMap((q) => q.targets));
    const t2 = buildLevelTest(lib, 'general', 'B1', 'full', 22, k1);
    const k2 = t2.flatMap((q) => q.targets);
    const overlap = k2.filter((k) => k1.has(k)).length;
    expect(k2.length).toBeGreaterThanOrEqual(95);
    expect(overlap / k2.length).toBeLessThan(0.15);
  });
});

describe('synchronisation', () => {
  const base = { xp: 100, bestStreak: 2, streak: 2, lastDay: '2026-12-10', activity: { '2026-12-10': 5 }, formatStats: {}, badges: ['m50'], updatedAt: 1 } as unknown as AppState;
  it('fusion : la fiche la plus récente gagne, XP et activité au maximum', () => {
    const local = [{ key: 'w:1', box: 2, last: 10 }, { key: 'w:2', box: 1, last: 50 }] as never[];
    const remote = { v: 3 as const, state: { ...base, xp: 300, activity: { '2026-12-10': 2, '2026-12-11': 9 }, badges: ['s3'], updatedAt: 5 }, progress: [{ key: 'w:1', box: 4, last: 20 }, { key: 'w:2', box: 5, last: 40 }, { key: 'w:3', box: 1, last: 1 }] as never[] };
    const m = mergeRemote(base, local, remote);
    const by = new Map(m.progress.map((p) => [p.key, p]));
    expect(by.get('w:1')!.box).toBe(4);
    expect(by.get('w:2')!.box).toBe(1);
    expect(by.has('w:3')).toBe(true);
    expect(m.state.xp).toBe(300);
    expect(m.state.activity).toEqual({ '2026-12-10': 5, '2026-12-11': 9 });
    expect(m.state.badges.sort()).toEqual(['m50', 's3']);
  });
  it('sans sauvegarde distante, rien ne change', () => {
    const m = mergeRemote(base, [], null);
    expect(m.state).toBe(base);
  });
});
