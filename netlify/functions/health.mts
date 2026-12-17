import type { Config } from '@netlify/functions';

/** /api/health — ping léger utilisé par le workflow GitHub « keepalive » et pour vérifier le déploiement */
export default async () =>
  new Response(JSON.stringify({ ok: true, app: 'lepasseur-deutsch', time: new Date().toISOString() }), {
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store' },
  });

export const config: Config = { path: '/api/health' };
