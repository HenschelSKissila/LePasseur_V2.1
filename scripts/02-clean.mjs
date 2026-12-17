// Étape 2 — Nettoyage, normalisation et dédoublonnage.
// Entrée : data-src/raw.json   Sortie : data-src/clean.json + data-src/report.json
//
// Règles (aucun mot n'est perdu) :
//  • Un même mot (domaine + forme "de") présent plusieurs fois est FUSIONNÉ en une seule fiche :
//    niveau = le plus bas, sens FR = union, exemples = union (dédoublonnés), anciens ids conservés
//    dans `legacy` pour pouvoir réimporter la progression V1/V2.
//  • Les champs sont normalisés (kind, article, coquilles de clés comme "exDie").
//  • Chaque exemple reçoit des drapeaux qualité utilisés ensuite pour la révision des phrases.
import fs from 'node:fs';

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const raw = JSON.parse(fs.readFileSync('data-src/raw.json', 'utf8'));

const norm = (s) => (s ?? '').toString().replace(/\s+/g, ' ').trim();

function normKind(w) {
  const k = (w.kind || '').toLowerCase();
  const p = (w.pos || '').toLowerCase();
  if (k === 'noun' || p.startsWith('nomen')) return 'noun';
  if (k === 'verb' || p.startsWith('verb')) return 'verb';
  if (k === 'adj' || p.startsWith('adjektiv')) return 'adj';
  if (k === 'adv' || p.startsWith('adverb')) return 'adv';
  if (k === 'prep' || p.startsWith('präposition')) return 'prep';
  if (k === 'conj' || p.startsWith('konjunktion')) return 'conj';
  if (k === 'pron' || p.startsWith('pronomen') || p.startsWith('artikel')) return 'pron';
  if (k === 'phrase') return 'phrase';
  return 'other';
}

const splitFr = (s) => norm(s).split(/\s*[,;]\s*(?![^()]*\))/).map(norm).filter(Boolean);

// --- Vérifie (heuristique) que la phrase contient bien le mot ou une de ses formes
function stemOf(base) {
  let b = norm(base).replace(/^sich\s+/i, '').split(/[\s/]/)[0].toLowerCase();
  b = b.replace(/(en|ern|eln|n|e)$/i, '');
  return b.length >= 3 ? b.slice(0, Math.max(3, Math.min(b.length, 5))) : b;
}
const PREFIXES = ['zurück', 'zusammen', 'weiter', 'vorbei', 'heraus', 'herein', 'hinaus', 'fest', 'statt', 'teil', 'nach', 'unter', 'durch', 'über', 'wieder', 'weg', 'vor', 'auf', 'aus', 'ein', 'mit', 'zu', 'an', 'ab', 'bei', 'her', 'hin', 'los', 'um', 'da'];
function containsWord(sentence, w) {
  const s = sentence.toLowerCase();
  const base = norm(w.base || w.de).replace(/^sich\s+/i, '').toLowerCase();
  if (!base) return true;
  if (s.includes(base)) return true;
  const st = stemOf(base);
  if (st && s.includes(st)) return true;
  if (w.kind === 'verb') {
    for (const p of PREFIXES) {
      if (base.startsWith(p) && base.length > p.length + 3) {
        const root = stemOf(base.slice(p.length));
        if (root && s.includes(root.slice(0, 3))) return true;
      }
    }
    // verbes forts très irréguliers : on ne signale pas (faux positifs)
    if (/^(sein|haben|werden|gehen|stehen|tun|bringen|denken|wissen|kennen|nehmen|geben|sehen|essen|treffen|helfen|sprechen)$/.test(base)) return true;
  }
  return false;
}

// ----------------------------------------------------------------------------- VOCAB
const vocabIn = raw.VOCAB.filter(Boolean).map((w) => {
  if (w.exDie && !w.exDe) { w.exDe = w.exDie; delete w.exDie; }
  return w;
});

const groups = new Map();
for (const w of vocabIn) {
  const dom = w.domain || 'general';
  const key = dom + '|' + norm(w.de);
  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(w);
}

// phrases utilisées par plusieurs mots différents (signe de phrase « bouche-trou »)
const exUse = new Map();
for (const w of vocabIn) {
  const e = norm(w.exDe);
  if (!e) continue;
  if (!exUse.has(e)) exUse.set(e, new Set());
  exUse.get(e).add(norm(w.de));
}

const words = [];
const usedIds = new Set();
for (const [key, list] of groups) {
  list.sort((a, b) => LEVELS.indexOf(a.niv) - LEVELS.indexOf(b.niv) || a.id - b.id);
  const first = list[0];
  const dom = key.split('|')[0];
  const fr = [];
  for (const w of list) for (const f of splitFr(w.fr)) if (!fr.some((x) => x.toLowerCase() === f.toLowerCase())) fr.push(f);
  const fr1 = norm(first.fr1) || fr[0] || '';
  if (fr1 && !fr.some((x) => x.toLowerCase() === fr1.toLowerCase())) fr.unshift(fr1);

  const kind = normKind(first);
  const ex = [];
  for (const w of list) {
    const de = norm(w.exDe), frx = norm(w.exFr);
    if (!de || ex.some((e) => e.de === de)) continue;
    const flags = [];
    if (!frx || frx.length < 6) flags.push('fr-tronque');
    if ((exUse.get(de)?.size ?? 0) > 1) flags.push('phrase-partagee');
    if (!containsWord(de, { ...w, kind })) flags.push('mot-absent');
    if (de.split(/\s+/).length < 4 && LEVELS.indexOf(first.niv) >= 2) flags.push('trop-courte');
    ex.push({ de, fr: frx, flags });
  }
  // la meilleure phrase en premier
  ex.sort((a, b) => a.flags.length - b.flags.length);

  let id = Math.min(...list.map((w) => w.id));
  while (usedIds.has(id)) id += 100000; // l'ancien fichier contenait un id en double
  usedIds.add(id);

  words.push({
    id,
    legacy: [...new Set(list.map((w) => w.id))],
    dom,
    niv: first.niv,
    levels: [...new Set(list.map((w) => w.niv))],
    de: norm(first.de),
    art: norm(first.art),
    base: norm(first.base) || norm(first.de).replace(/^(der|die|das)\s+/, ''),
    pos: norm(first.pos),
    kind,
    fr1,
    fr,
    ex,
  });
}
words.sort((a, b) => a.id - b.id);

// ----------------------------------------------------------------------------- EXPRESSIONS
const exprMap = new Map();
for (const e of raw.EXPR) {
  const key = (e.domain || 'general') + '|' + e.cat + '|' + norm(e.de);
  const flags = [];
  if (!norm(e.exFr) || norm(e.exFr).length < 6) flags.push('fr-tronque');
  if (!exprMap.has(key)) {
    exprMap.set(key, {
      id: e.id, legacy: [e.id], dom: e.domain || 'general', niv: e.niv, cat: e.cat,
      de: norm(e.de), fr: norm(e.fr),
      ex: norm(e.exDe) ? [{ de: norm(e.exDe), fr: norm(e.exFr), flags }] : [],
    });
  } else {
    const t = exprMap.get(key);
    t.legacy.push(e.id);
    if (LEVELS.indexOf(e.niv) < LEVELS.indexOf(t.niv)) t.niv = e.niv;
    if (norm(e.exDe) && !t.ex.some((x) => x.de === norm(e.exDe))) t.ex.push({ de: norm(e.exDe), fr: norm(e.exFr), flags });
  }
}
const expressions = [...exprMap.values()];

const EXPR_CATS = [
  { k: 'quotidien', label: 'Expressions du quotidien' },
  { k: 'examen', label: 'Spécial examen' },
  ...raw.EXPR_CATS,
  { k: 'unregel', label: 'Verbes irréguliers' },
];
const usedCats = new Set(expressions.map((e) => e.cat));
const cats = EXPR_CATS.filter((c, i, a) => usedCats.has(c.k) && a.findIndex((x) => x.k === c.k) === i);

fs.writeFileSync('data-src/clean.json', JSON.stringify({ words, expressions, exprCats: cats }, null, 0));

// ----------------------------------------------------------------------------- RAPPORT
const count = (arr, f) => arr.reduce((m, x) => ((m[f(x)] = (m[f(x)] || 0) + 1), m), {});
const flagged = words.filter((w) => !w.ex.length || w.ex[0].flags.length);
const report = {
  entreesBrutes: raw.VOCAB.length,
  trous: raw.VOCAB.length - vocabIn.length,
  motsUniques: words.length,
  fusions: vocabIn.length - words.length,
  parDomaineNiveau: count(words, (w) => w.dom + ':' + w.niv),
  parNature: count(words, (w) => w.kind),
  expressionsBrutes: raw.EXPR.length,
  expressionsUniques: expressions.length,
  motsSansBonnePhrase: flagged.length,
  drapeaux: count(words.flatMap((w) => (w.ex[0]?.flags ?? ['aucune-phrase'])), (f) => f),
  exprFrTronque: expressions.filter((e) => e.ex[0]?.flags.includes('fr-tronque')).length,
};
fs.writeFileSync('data-src/report.json', JSON.stringify(report, null, 2));
console.log(report);
