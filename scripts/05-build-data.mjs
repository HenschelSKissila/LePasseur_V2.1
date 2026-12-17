// Étape 5 — Fusion : données nettoyées + phrases révisées (agents) + images validées → public/data/*.json
import fs from 'node:fs';
import { DOMAIN_FILES, FIX_WORD } from './enrich-lib.mjs';

const { words, expressions, exprCats } = JSON.parse(fs.readFileSync('data-src/clean.json', 'utf8'));
const readAll = (dir, prefix) => fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.startsWith(prefix)).map((f) => JSON.parse(fs.readFileSync(dir + '/' + f, 'utf8'))) : [];

// Phrases révisées
const sent = new Map(readAll('data-src/sentences', 'out-').flat().map((o) => [o.key, o]));
// Images ARASAAC validées (on revérifie que l'image fait partie des candidats du mot)
const cand = new Map(readAll('data-src/imgcheck', 'in-').flat().map((i) => [i.id, new Set(i.c.map((c) => c.p))]));
const imgs = Object.assign({}, ...readAll('data-src/imgcheck', 'out-'));

// Corrections manuelles de données d'origine signalées pendant la revue
const FIX_EXPR = {
  e2272: { de: 'den Nagel auf den Kopf treffen', fr: 'mettre le doigt dessus, viser juste' },
  e2273: { de: 'jemandem reinen Wein einschenken', fr: 'dire la vérité sans détour à quelqu’un' },
};

// Traductions d'expressions coupées à l'apostrophe dans la V2 (corrigées par revue)
const exprFix = new Map(readAll('data-src/exprfix', 'out').flat().map((o) => [o.id, o]));

let nImg = 0, nSent = 0;
for (const w of words) {
  Object.assign(w, FIX_WORD[w.de] || {});
  const s = sent.get('w' + w.id);
  if (s?.de && s?.fr) { w.ex = [{ de: s.de, fr: s.fr }, ...w.ex.filter((e) => e.de !== s.de)]; nSent++; }
  w.ex = w.ex.map(({ de, fr }) => ({ de, fr }));
  const p = imgs[w.id];
  if (p && cand.get(w.id)?.has(p)) { w.img = { src: 'arasaac', id: p }; nImg++; }
}
for (const e of expressions) {
  Object.assign(e, FIX_EXPR[e.id] || {});
  const s = sent.get('e' + e.id);
  if (s?.de && s?.fr) e.ex = [{ de: s.de, fr: s.fr }];
  e.ex = e.ex.filter((x) => x.de && x.de !== 'x').map(({ de, fr }) => ({ de, fr }));
  const fx = exprFix.get(e.id);
  if (fx) { if (fx.fr) e.fr = fx.fr; if (fx.exFr && e.ex[0]) e.ex[0].fr = fx.exFr; }
}
// les mots ne sont jamais dans un format « der, die, das » ambigu pour l'exercice article
for (const w of words) if (!['der', 'die', 'das', ''].includes(w.art)) w.artNote = w.art;

// Enrichissement V4 (étapes 8-9) : entrées acceptées, contrôlées contre la base ci-dessus
const enrich = fs.existsSync('data-src/enrich/accepted.json') ? JSON.parse(fs.readFileSync('data-src/enrich/accepted.json', 'utf8')) : [];
const keyOf = (w) => w.dom + '|' + w.de;
const have = new Set(words.map(keyOf));
const haveId = new Set(words.map((w) => w.id));
for (const { word } of enrich) {
  if (have.has(keyOf(word)) || haveId.has(word.id)) throw new Error(`Doublon à l'import : ${keyOf(word)} (${word.id})`);
  have.add(keyOf(word)); haveId.add(word.id);
  words.push(word);
}

fs.mkdirSync('public/data', { recursive: true });
for (const dom of DOMAIN_FILES) {
  fs.writeFileSync(`public/data/words-${dom}.json`, JSON.stringify(words.filter((w) => w.dom === dom)));
}
fs.writeFileSync('public/data/expressions.json', JSON.stringify({ cats: exprCats, items: expressions }));
fs.writeFileSync('public/data/version.json', JSON.stringify({ version: new Date().toISOString(), words: words.length, expressions: expressions.length, byDomain: Object.fromEntries(DOMAIN_FILES.map((d) => [d, words.filter((w) => w.dom === d).length])) }));
console.log({ mots: words.length, enrichissement: enrich.length, phrasesRevisees: nSent, images: nImg, expressions: expressions.length });
