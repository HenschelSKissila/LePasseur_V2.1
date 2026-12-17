import Dexie, { type Table } from 'dexie';
import type { DomainKey, Format, FormatStat, Level, Progress, TestRun } from './types';

/** État global (petit) — stocké en une seule ligne */
export interface AppState {
  v: 3;
  domain: DomainKey;
  /** Sous-domaine choisi ('all' = tout le domaine). Utilisé pour Medizin (Pflege, Anatomie…) */
  sub: string;
  level: Level;
  theme: 'auto' | 'light' | 'dark';
  dailyGoal: number;       // questions / cartes par jour
  batch: number;           // taille de session d'apprentissage
  voiceRate: number;       // vitesse de la voix
  showImages: boolean;
  xp: number;
  streak: number;
  bestStreak: number;
  lastDay: string;         // AAAA-MM-JJ du dernier jour actif
  activity: Record<string, number>; // AAAA-MM-JJ → nombre de réponses
  formatStats: Partial<Record<Format, FormatStat>>;
  badges: string[];
  syncCode?: string;
  lastSync?: number;
  updatedAt: number;
  imported?: string;
}

export const defaultState = (): AppState => ({
  v: 3, domain: 'general', sub: 'all', level: 'A1', theme: 'auto', dailyGoal: 30, batch: 20, voiceRate: 0.9, showImages: true,
  xp: 0, streak: 0, bestStreak: 0, lastDay: '', activity: {}, formatStats: {}, badges: [], updatedAt: 0,
});

class PasseurDB extends Dexie {
  progress!: Table<Progress, string>;
  kv!: Table<{ k: string; v: unknown }, string>;
  tests!: Table<TestRun, string>;
  constructor() {
    super('lepasseur-deutsch');
    // v1 du schéma IndexedDB. Toute évolution future : this.version(2).stores(...).upgrade(...)
    this.version(1).stores({
      progress: 'key, due, box, lastWrong',
      kv: 'k',
      tests: 'id, dom, level, startedAt',
    });
  }
}
export const db = new PasseurDB();

export async function loadState(): Promise<AppState> {
  const row = await db.kv.get('state');
  return normalizeState({ ...defaultState(), ...((row?.v as Partial<AppState>) ?? {}) });
}
/** Ancien domaine « pflege » → Medizin › Pflege ; sous-domaine seulement pour Medizin */
export function normalizeState(s: AppState): AppState {
  if ((s.domain as string) === 'pflege') return { ...s, domain: 'medizin', sub: 'pflege' };
  if (!s.sub || s.domain !== 'medizin') return { ...s, sub: 'all' };
  return s;
}
export async function saveState(s: AppState) {
  await db.kv.put({ k: 'state', v: s });
}
