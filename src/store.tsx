import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { parseBackup } from './migrate';
import { db, defaultState, loadState, normalizeState, saveState, type AppState } from './db';
import { grade as srsGrade, isMastered, newProgress, type Grade } from './engine/srs';
import { Library } from './engine/library';
import type { Expr, ExprCat, Format, Progress, TargetKey, Word } from './types';

export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const yesterday = () => today(new Date(Date.now() - 86_400_000));

export interface DataVersion { version: string; words: number; expressions: number; byDomain?: Record<string, number> }

interface Store {
  lib: Library;
  cats: ExprCat[];
  version: DataVersion;
  state: AppState;
  progress: Map<TargetKey, Progress>;
  rev: number; // incrémenté à chaque changement de progression (pour les re-rendus)
  update: (p: Partial<AppState>) => void;
  answer: (targets: TargetKey[], format: Format | 'card', ok: boolean, g?: Grade) => void;
  replaceAll: (progress: Progress[], state: Partial<AppState>) => Promise<void>;
  resetAll: () => Promise<void>;
  toast: (msg: string) => void;
}

const Ctx = createContext<Store | null>(null);
export const useStore = () => { const s = useContext(Ctx); if (!s) throw new Error('store'); return s; };

async function fetchJson<T>(url: string): Promise<T> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${url} : ${r.status}`);
  return r.json() as Promise<T>;
}

const MIGRATED_FLAG = 'lp_v3_migrated';
/** Sauvegarde V2 (lp_deutsch_v2) ou V1 (lp_a1_v1) laissée par l'ancienne version sur ce même site. Jamais effacée. */
function legacyBackup(): { raw: unknown } | null {
  try {
    if (localStorage.getItem(MIGRATED_FLAG)) return null;
    for (const k of ['lp_deutsch_v2', 'lp_a1_v1']) {
      const v = localStorage.getItem(k);
      if (v) return { raw: JSON.parse(v) };
    }
  } catch { /* stockage inaccessible */ }
  return null;
}

export async function loadLibrary() {
  const [g, t, p, m, ex, version] = await Promise.all([
    fetchJson<Word[]>('/data/words-general.json'),
    fetchJson<Word[]>('/data/words-technik.json'),
    fetchJson<Word[]>('/data/words-pflege.json'),
    fetchJson<Word[]>('/data/words-medizin.json'),
    fetchJson<{ cats: ExprCat[]; items: Expr[] }>('/data/expressions.json'),
    fetchJson<DataVersion>('/data/version.json'),
  ]);
  return { lib: new Library([...g, ...t, ...p, ...m], ex.items), cats: ex.cats, version };
}

/** Badges : paliers de mots maîtrisés et de séries */
export const MASTERY_BADGES = [
  { n: 50, id: 'm50', name: 'Bronze' }, { n: 250, id: 'm250', name: 'Argent' }, { n: 1000, id: 'm1000', name: 'Or' },
  { n: 3000, id: 'm3000', name: 'Platine' }, { n: 6000, id: 'm6000', name: 'Diamant' },
];
export const STREAK_BADGES = [
  { n: 3, id: 's3', name: '3 jours' }, { n: 7, id: 's7', name: '7 jours' }, { n: 30, id: 's30', name: '30 jours' },
  { n: 100, id: 's100', name: '100 jours' }, { n: 365, id: 's365', name: '1 an' },
];

export function StoreProvider({ children, fallback }: { children: ReactNode; fallback: (err?: string) => ReactNode }) {
  const [boot, setBoot] = useState<{ lib: Library; cats: ExprCat[]; version: DataVersion } | null>(null);
  const [err, setErr] = useState<string>();
  const [state, setState] = useState<AppState>(defaultState());
  const progressRef = useRef(new Map<TargetKey, Progress>());
  const [rev, setRev] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const saveTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    (async () => {
      try {
        const [data, loaded, rows] = await Promise.all([loadLibrary(), loadState(), db.progress.toArray()]);
        let st = loaded;
        // Même adresse que la V2 : au premier lancement, sa progression (localStorage) est reprise automatiquement
        const legacy = rows.length ? null : legacyBackup();
        if (legacy) {
          try {
            const res = parseBackup(legacy.raw, data.lib);
            if (res.progress.length) await db.progress.bulkPut(res.progress);
            rows.push(...res.progress);
            st = normalizeState({ ...st, ...res.state, imported: res.kind, updatedAt: Date.now() });
            await saveState(st);
            window.setTimeout(() => toast(`Progression ${res.kind.toUpperCase()} reprise : ${res.progress.length} mots ✓`), 800);
          } catch { /* sauvegarde illisible : on démarre à zéro, l'import manuel reste possible */ }
          localStorage.setItem(MIGRATED_FLAG, '1');
        }
        progressRef.current = new Map(rows.map((r) => [r.key, r]));
        setState(st);
        setBoot(data);
      } catch (e) {
        setErr(e instanceof Error ? e.message : String(e));
      }
    })();
  }, []);

  // Thème
  useEffect(() => {
    const apply = () => {
      const dark = state.theme === 'dark' || (state.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', dark);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0B1220' : '#022358');
    };
    apply();
    const mq = matchMedia('(prefers-color-scheme: dark)');
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [state.theme]);

  const persist = useCallback((s: AppState) => {
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => { void saveState(s); }, 250);
  }, []);

  const update = useCallback((p: Partial<AppState>) => {
    setState((s) => { const n = { ...s, ...p, updatedAt: Date.now() }; persist(n); return n; });
  }, [persist]);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((m) => (m === msg ? null : m)), 2600);
  }, []);

  const answer = useCallback((targets: TargetKey[], format: Format | 'card', ok: boolean, g?: Grade) => {
    const now = Date.now();
    const changed: Progress[] = [];
    for (const t of targets) {
      const p = progressRef.current.get(t) ?? newProgress(t);
      const n = srsGrade(p, g ?? (ok ? 2 : 0), now);
      progressRef.current.set(t, n);
      changed.push(n);
    }
    void db.progress.bulkPut(changed);
    setRev((r) => r + 1);
    setState((s) => {
      const d = today();
      let streak = s.streak;
      if (s.lastDay !== d) streak = s.lastDay === yesterday() ? s.streak + 1 : 1;
      const fs = { ...s.formatStats };
      if (format !== 'card') { const f = fs[format] ?? { ok: 0, ko: 0 }; fs[format] = { ok: f.ok + (ok ? 1 : 0), ko: f.ko + (ok ? 0 : 1) }; }
      const mastered = [...progressRef.current.values()].filter(isMastered).length;
      const badges = new Set(s.badges);
      let newBadge: string | null = null;
      for (const b of MASTERY_BADGES) if (mastered >= b.n && !badges.has(b.id)) { badges.add(b.id); newBadge = `Médaille ${b.name} : ${b.n} mots maîtrisés !`; }
      for (const b of STREAK_BADGES) if (streak >= b.n && !badges.has(b.id)) { badges.add(b.id); newBadge = `Série de ${b.name} 🔥`; }
      if (newBadge) window.setTimeout(() => toast(newBadge!), 50);
      const n: AppState = {
        ...s, streak, bestStreak: Math.max(s.bestStreak, streak), lastDay: d,
        xp: s.xp + (ok ? 10 : 2) * targets.length,
        activity: { ...s.activity, [d]: (s.activity[d] ?? 0) + 1 },
        formatStats: fs, badges: [...badges], updatedAt: now,
      };
      persist(n);
      return n;
    });
  }, [persist, toast]);

  const replaceAll = useCallback(async (progress: Progress[], st: Partial<AppState>) => {
    await db.progress.clear();
    await db.progress.bulkPut(progress);
    progressRef.current = new Map(progress.map((p) => [p.key, p]));
    setRev((r) => r + 1);
    // un état importé ou synchronisé peut encore porter l'ancien domaine « pflege »
    if (st.domain) { const n = normalizeState({ ...defaultState(), ...st } as AppState); update({ ...st, domain: n.domain, sub: n.sub }); }
    else update(st);
  }, [update]);

  const resetAll = useCallback(async () => {
    await db.progress.clear();
    await db.tests.clear();
    progressRef.current = new Map();
    const s = { ...defaultState(), theme: state.theme };
    await saveState(s);
    setState(s);
    setRev((r) => r + 1);
  }, [state.theme]);

  const value = useMemo<Store | null>(() => boot && ({
    lib: boot.lib, cats: boot.cats, version: boot.version, state, progress: progressRef.current, rev,
    update, answer, replaceAll, resetAll, toast,
  }), [boot, state, rev, update, answer, replaceAll, resetAll, toast]);

  if (!value) return <>{fallback(err)}</>;
  return (
    <Ctx.Provider value={value}>
      {children}
      <div aria-live="polite" className={`fixed left-1/2 bottom-24 z-50 -translate-x-1/2 transition-all duration-300 ${toastMsg ? 'opacity-100 translate-y-0' : 'pointer-events-none opacity-0 translate-y-2'}`}>
        {toastMsg && <div className="rounded-full bg-slate-900 px-4 py-2 text-sm font-medium text-white shadow-lg dark:bg-white dark:text-slate-900">{toastMsg}</div>}
      </div>
    </Ctx.Provider>
  );
}
