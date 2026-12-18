// Contrôle rapide d'un ou plusieurs fichiers candidats AVANT l'étape 8 (sans réseau) :
// format, doublons contre la base (tous domaines) et contre les autres fichiers candidats, phrase contenant le mot.
// Usage : node scripts/enrich-check.mjs data-src/enrich/candidates/40-technik-electrical-a.txt [...]
import fs from 'node:fs';
import { DOMAIN_FILES, candidateFiles, containsWord, dedupKeys, nominalKey, parseCandidates, TEMPLATE_RES } from './enrich-lib.mjs';

const files = process.argv.slice(2);
const existing = new Map();
for (const d of DOMAIN_FILES) for (const w of JSON.parse(fs.readFileSync(`public/data/words-${d}.json`, 'utf8')))
  for (const k of [...dedupKeys(w.de), nominalKey(w.de)].filter(Boolean)) existing.set(k, `${w.dom}:${w.de}`);
const others = new Map();
for (const c of parseCandidates(candidateFiles().filter((f) => !files.some((x) => x.replace(/\\/g, '/').endsWith(f.split('/').pop())))))
  if (!c.error) for (const k of [...dedupKeys(c.de), nominalKey(c.de)].filter(Boolean)) others.set(k, c.at);
const seen = new Map();
let ok = 0;
for (const c of parseCandidates(files)) {
  const keys = [...dedupKeys(c.de ?? ''), nominalKey(c.de ?? '')].filter(Boolean);
  const pb = c.error ? `FORMAT ${c.error}`
    : keys.map((k) => existing.get(k)).find(Boolean) ? `DOUBLON base ${keys.map((k) => existing.get(k)).find(Boolean)}`
    : keys.map((k) => others.get(k)).find(Boolean) ? `DOUBLON autre fichier ${keys.map((k) => others.get(k)).find(Boolean)}`
    : keys.map((k) => seen.get(k)).find(Boolean) ? `DOUBLON même fichier ${keys.map((k) => seen.get(k)).find(Boolean)}`
    : !containsWord(c.exDe, c) ? `MOT ABSENT de la phrase : ${c.exDe}`
    : TEMPLATE_RES.some((re) => re.test(c.exDe)) ? 'PHRASE GÉNÉRIQUE'
    : c.exDe.split(/\s+/).length < 5 ? 'PHRASE TROP COURTE' : null;
  if (pb) console.log(`${c.at}  ${c.de ?? c.line}  →  ${pb}`); else ok++;
  for (const k of keys) seen.set(k, c.at);
}
console.log(`\n${ok} entrées sans problème détecté.`);
