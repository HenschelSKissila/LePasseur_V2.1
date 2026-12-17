import { describe, expect, it, vi } from 'vitest';

const mem = new Map<string, unknown>();
vi.mock('@netlify/blobs', () => ({
  getStore: () => ({
    get: async (k: string) => mem.get(k) ?? null,
    setJSON: async (k: string, v: unknown) => { mem.set(k, v); },
  }),
}));

const { default: sync } = await import('../../netlify/functions/sync.mts');
const { default: health } = await import('../../netlify/functions/health.mts');
const CODE = 'ABCDEFGHJKLMNP23';
const req = (method: string, body?: unknown, code = CODE) => new Request('http://x/api/sync', { method, headers: { 'x-sync-code': code }, body: body ? JSON.stringify(body) : undefined });

describe('fonctions Netlify', () => {
  it('health répond ok', async () => {
    const r = await health();
    expect((await r.json()).ok).toBe(true);
  });
  it('sync : code invalide refusé', async () => {
    expect((await sync(req('GET', undefined, 'abc'))).status).toBe(400);
  });
  it('sync : 404 puis PUT puis GET', async () => {
    expect((await sync(req('GET'))).status).toBe(404);
    expect((await sync(req('PUT', { v: 3, state: { xp: 5 }, progress: [{ key: 'w:1' }] }))).status).toBe(200);
    const g = await sync(req('GET'));
    expect(g.status).toBe(200);
    expect((await g.json()).progress).toHaveLength(1);
    expect([...mem.keys()][0]).not.toContain(CODE); // code jamais stocké en clair
  });
  it('sync : format inattendu refusé', async () => {
    expect((await sync(req('PUT', { v: 2 }))).status).toBe(400);
    expect((await sync(req('DELETE'))).status).toBe(405);
  });
});
