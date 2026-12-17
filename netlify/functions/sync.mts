import { getStore } from '@netlify/blobs';
import type { Config } from '@netlify/functions';

/**
 * /api/sync — sauvegarde de la progression (Netlify Blobs, inclus dans l'offre gratuite, jamais mis en pause).
 *  GET  : renvoie la sauvegarde liée au code (404 si aucune)
 *  PUT  : enregistre la sauvegarde
 * Le code secret n'est jamais stocké en clair : la clé est SHA-256(code + SYNC_SALT).
 */
const MAX_BYTES = 8 * 1024 * 1024;
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

async function keyFor(code: string) {
  const salt = process.env.SYNC_SALT ?? 'lepasseur-default-salt';
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${code}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export default async (req: Request) => {
  const code = (req.headers.get('x-sync-code') ?? '').trim().toUpperCase();
  if (!/^[A-Z2-9]{16,40}$/.test(code)) return json({ error: 'Code de synchronisation invalide' }, 400);
  const store = getStore({ name: 'progress', consistency: 'strong' });
  const key = await keyFor(code);

  if (req.method === 'GET') {
    const data = await store.get(key, { type: 'json' });
    return data ? json(data) : json({ empty: true }, 404);
  }
  if (req.method === 'PUT') {
    const text = await req.text();
    if (text.length > MAX_BYTES) return json({ error: 'Sauvegarde trop volumineuse' }, 413);
    let body: { v?: number; state?: unknown; progress?: unknown };
    try { body = JSON.parse(text); } catch { return json({ error: 'JSON invalide' }, 400); }
    if (body.v !== 3 || typeof body.state !== 'object' || !Array.isArray(body.progress)) return json({ error: 'Format inattendu' }, 400);
    await store.setJSON(key, { v: 3, state: body.state, progress: body.progress, savedAt: Date.now() });
    return json({ ok: true });
  }
  return json({ error: 'Méthode non autorisée' }, 405);
};

export const config: Config = { path: '/api/sync' };
