// Étape 4 — Candidats d'images Wikimedia Commons (via Wikidata, propriété P18 « image »)
// pour les mots des domaines Technik et Pflege qui n'ont pas de pictogramme ARASAAC.
// Les candidats sont ensuite validés sémantiquement (description Wikidata vs sens français).
// Licences : fichiers Wikimedia Commons (libres, variables) → crédit + lien vers la page du fichier.
// Usage : node scripts/04-images-wikidata.mjs <dossier imgcheck>   Sortie : data-src/wdcheck/in-*.json
import fs from 'node:fs';

const UA = 'LePasseurVocabBuild/3.0 (personal non-commercial study app)';
const { words } = JSON.parse(fs.readFileSync('data-src/clean.json', 'utf8'));
const hasArasaac = new Set();
for (const f of fs.readdirSync('data-src/imgcheck').filter((f) => f.startsWith('in-'))) {
  for (const it of JSON.parse(fs.readFileSync('data-src/imgcheck/' + f, 'utf8'))) hasArasaac.add(it.id);
}
const targets = words.filter((w) => (w.dom === 'technik' || w.dom === 'pflege') && w.kind === 'noun' && !hasArasaac.has(w.id));
console.log('mots à chercher :', targets.length);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function api(params) {
  const url = 'https://www.wikidata.org/w/api.php?' + new URLSearchParams({ format: 'json', origin: '*', ...params });
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, { headers: { 'User-Agent': UA } });
    if (r.ok) return r.json();
    await sleep(1500 * (i + 1));
  }
  throw new Error('API Wikidata indisponible');
}

const out = [];
let n = 0;
async function handle(w) {
  const term = w.base.replace(/\s*\(.*\)\s*/g, '').trim();
  const s = await api({ action: 'wbsearchentities', search: term, language: 'de', uselang: 'de', type: 'item', limit: '5' });
  const ids = (s.search || []).filter((x) => (x.label || '').toLowerCase() === term.toLowerCase()).map((x) => x.id).slice(0, 4);
  if (!ids.length) return;
  const e = await api({ action: 'wbgetentities', ids: ids.join('|'), props: 'claims|descriptions', languages: 'de|en|fr' });
  const c = [];
  for (const id of ids) {
    const ent = e.entities?.[id];
    const img = ent?.claims?.P18?.[0]?.mainsnak?.datavalue?.value;
    if (!img) continue;
    const d = ent.descriptions || {};
    c.push({ q: id, file: img, desc: [d.fr?.value, d.en?.value, d.de?.value].filter(Boolean).join(' | ') });
  }
  if (c.length) out.push({ id: w.id, de: w.de, dom: w.dom, fr: w.fr.slice(0, 4).join(', '), c });
}

const queue = [...targets];
await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) {
    const w = queue.shift();
    try { await handle(w); } catch (err) { console.warn('échec', w.de, err.message); }
    if (++n % 100 === 0) console.log(n, '/', targets.length, '— candidats :', out.length);
    await sleep(120);
  }
}));

fs.mkdirSync('data-src/wdcheck', { recursive: true });
out.sort((a, b) => a.id - b.id);
fs.writeFileSync('data-src/wdcheck/in-1.json', JSON.stringify(out));
console.log('mots avec candidat Wikimedia :', out.length);
