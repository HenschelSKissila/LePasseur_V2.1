// Étape 3 — Association mot ↔ pictogramme ARASAAC (index allemand complet).
// Index : https://api.arasaac.org/v1/pictograms/all/de  (télécharger puis passer le chemin en argument)
// Licence ARASAAC : CC BY-NC-SA 4.0 — auteur Sergio Palao, propriété du Gouvernement d'Aragon.
//   → usage personnel / non commercial OK, attribution affichée dans l'app (écran Infos + crédit sur la carte).
// Usage : node scripts/03-images-arasaac.mjs <chemin/all_de.json>
// Sortie : data-src/images-arasaac.json  { [wordId]: pictogramId }
import fs from 'node:fs';

const idxPath = process.argv[2];
if (!idxPath) throw new Error('chemin de l’index ARASAAC manquant');
const index = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
const { words } = JSON.parse(fs.readFileSync('data-src/clean.json', 'utf8'));

// keyword exact → [{id, rank}]  (rank = position du mot-clé dans le pictogramme : 0 = sens principal)
const byKw = new Map();
for (const p of index) {
  if (p.violence || p.sex) continue;
  (p.keywords || []).forEach((k, rank) => {
    const kw = (k.keyword || '').trim();
    if (!kw) return;
    if (!byKw.has(kw)) byKw.set(kw, []);
    byKw.get(kw).push({ id: p._id, rank, schematic: !!p.schematic, aac: !!p.aac });
  });
}

const ALLOW = new Set(['noun', 'verb', 'adj', 'adv']);
const out = {};
let hit = 0;
for (const w of words) {
  if (!ALLOW.has(w.kind)) continue;
  const cands = [];
  const base = w.base.replace(/^sich\s+/, '').trim();
  cands.push(base);
  if (w.kind === 'noun') cands.push(w.de.replace(/^(der|die|das|der\/die)\s+/, '').trim());
  if (w.de.startsWith('sich ')) cands.push(w.de);
  let best = null;
  for (const c of cands) {
    const list = byKw.get(c);
    if (!list) continue;
    const sorted = [...list].sort((a, b) => a.rank - b.rank || Number(a.schematic) - Number(b.schematic) || Number(a.aac) - Number(b.aac) || a.id - b.id);
    best = sorted[0];
    if (best.rank === 0) break;
  }
  // un mot-clé secondaire (rank>0) est souvent un sens dérivé : on ne le garde que pour les noms
  if (best && (best.rank === 0 || w.kind === 'noun')) { out[w.id] = best.id; hit++; }
}

fs.writeFileSync('data-src/images-arasaac.json', JSON.stringify(out));
const by = {};
for (const w of words) { const k = w.dom + ':' + w.kind; by[k] = by[k] || [0, 0]; by[k][1]++; if (out[w.id]) by[k][0]++; }
console.log('mots illustrés :', hit, '/', words.length);
console.log(Object.fromEntries(Object.entries(by).filter(([, v]) => v[1] > 20).map(([k, v]) => [k, `${v[0]}/${v[1]}`])));
