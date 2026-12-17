import type { AppState } from './db';
import { db } from './db';
import type { Progress } from './types';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
/** Code secret de 16 caractères (≈ 80 bits) — sert d'identifiant ET de clé d'accès */
export function newSyncCode(): string {
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return [...b].map((x) => ALPHABET[x % ALPHABET.length]).join('');
}

interface Remote { v: 3; state: AppState; progress: Progress[]; savedAt?: number }

/** Fusion : par fiche, la plus récemment travaillée gagne ; compteurs cumulés au maximum */
export function mergeRemote(localState: AppState, localProgress: Progress[], remote: Remote | null): { state: AppState; progress: Progress[] } {
  if (!remote) return { state: localState, progress: localProgress };
  const map = new Map(localProgress.map((p) => [p.key, p]));
  for (const p of remote.progress ?? []) {
    const l = map.get(p.key);
    if (!l || (p.last ?? 0) > (l.last ?? 0)) map.set(p.key, p);
  }
  const rs = remote.state;
  const newer = (rs?.updatedAt ?? 0) > (localState.updatedAt ?? 0) ? rs : localState;
  const activity = { ...(rs?.activity ?? {}) };
  for (const [d, n] of Object.entries(localState.activity)) activity[d] = Math.max(n, activity[d] ?? 0);
  const formatStats = { ...localState.formatStats };
  for (const [f, s] of Object.entries(rs?.formatStats ?? {})) {
    const l = formatStats[f as keyof typeof formatStats];
    if (!l || s.ok + s.ko > l.ok + l.ko) formatStats[f as keyof typeof formatStats] = s;
  }
  const state: AppState = {
    ...localState,
    theme: newer.theme, dailyGoal: newer.dailyGoal, domain: newer.domain, sub: newer.sub ?? 'all', level: newer.level, batch: newer.batch,
    xp: Math.max(localState.xp, rs?.xp ?? 0),
    streak: newer.streak, bestStreak: Math.max(localState.bestStreak, rs?.bestStreak ?? 0),
    lastDay: localState.lastDay > (rs?.lastDay ?? '') ? localState.lastDay : rs?.lastDay ?? '',
    activity, formatStats,
    badges: [...new Set([...localState.badges, ...(rs?.badges ?? [])])],
  };
  return { state, progress: [...map.values()] };
}

interface StoreLike {
  state: AppState;
  replaceAll: (p: Progress[], s: Partial<AppState>) => Promise<void>;
}

export async function syncNow(store: StoreLike, code: string): Promise<string> {
  if (!navigator.onLine) throw new Error('Hors ligne : synchronisation impossible');
  const headers = { 'content-type': 'application/json', 'x-sync-code': code };
  const g = await fetch('/api/sync', { headers });
  if (g.status !== 200 && g.status !== 404) throw new Error(`Serveur indisponible (${g.status})`);
  const remote = g.status === 200 ? ((await g.json()) as Remote) : null;
  const local = await db.progress.toArray();
  const merged = mergeRemote(store.state, local, remote);
  const now = Date.now();
  const p = await fetch('/api/sync', { method: 'PUT', headers, body: JSON.stringify({ v: 3, state: { ...merged.state, syncCode: undefined }, progress: merged.progress }) });
  if (!p.ok) throw new Error(`Envoi refusé (${p.status})`);
  await store.replaceAll(merged.progress, { ...merged.state, syncCode: code, lastSync: now });
  return remote ? `Synchronisé ✓ (${merged.progress.length} fiches)` : 'Progression envoyée ✓ — utilise ce code sur ton autre appareil';
}
