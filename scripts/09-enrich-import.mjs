// Étape 9 — Import contrôlé des candidats (cahier V4 § 4.4, § 9.3).
// Entrées : data-src/enrich/candidates/*.txt, cache des sources (étape 8), data-src/clean.json (base V3),
//           data-src/enrich/review.json (décisions de relecture humaine/éditoriale), data-src/enrich/ids.json (ids stables)
// Sorties : data-src/enrich/accepted.json (mots au format words-*.json + champs V4)
//           data-src/enrich/rejected.json (rejets motivés, à ne pas reproposer)
//           data-src/enrich/review-todo.json (traductions non confirmées par une source, à relire)
//           data-src/enrich/stats.json
//
// Une entrée n'est acceptée que si :
//  1. elle n'est pas un doublon (clé sans article/parenthèses, tous domaines confondus, et dans le lot) ;
//  2. son lemme allemand est attesté (Wiktionary DE, lexème Wikidata ou élément Wikidata ; pour un groupe
//     nominal, son noyau doit être attesté) ;
//  3. l'article correspond au genre donné par les sources quand elles le donnent ;
//  4. la phrase d'exemple contient le mot, n'est ni générique, ni partagée, ni construite sur un modèle commun ;
//  5. la traduction française est confirmée par une source (Wiktionary/Wikidata) OU validée en relecture.
import fs from 'node:fs';
import {
  ART_G, FIX_WORD, GENDER_Q, LEX_CAT, POS, TEMPLATE_RES, WIKT_POS, candidateFiles, containsWord, dedupKeys, frNorm, nominalKey, head, norm, parseCandidates, skeleton,
} from './enrich-lib.mjs';

const E = 'data-src/enrich';
const readJ = (f, d) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d);
const wikt = readJ(`${E}/cache/wiktionary.json`, {});
const wd = readJ(`${E}/cache/wikidata.json`, {});
const review = readJ(`${E}/review.json`, {});
const ids = readJ(`${E}/ids.json`, {});
const { words: base } = readJ('data-src/clean.json', { words: [] });

// --- index anti-doublon de la base V3 (tous domaines) + corrections déjà décidées dans 05-build-data
const existing = new Map();
const existingEx = new Set();
for (const w0 of base) {
  const w = { ...w0, ...(FIX_WORD[w0.de] ?? {}) };
  for (const k of [...dedupKeys(w.de), nominalKey(w.de)].filter(Boolean)) if (!existing.has(k)) existing.set(k, `${w.dom}:${w.de}`);
  for (const e of w.ex) existingEx.add(norm(e.de).toLowerCase());
}

const cands = parseCandidates(candidateFiles());
const accepted = [], rejected = [], todo = [];
const seen = new Map();
const reject = (c, reason, detail = '') => rejected.push({ at: c.at, dom: c.dom, de: c.de, reason, detail });

// --- lexique de référence pour la décomposition des composés : mots de la base + pages Wiktionary DE attestées
const known = new Set();
const baseLemmas = new Set();
for (const w of base) { const l = w.de.replace(/^(der|die|das)\s+/, '').toLowerCase(); known.add(l); baseLemmas.add(l); }
for (const [t, p] of Object.entries(wikt)) if (p && !p.missing && p.german) known.add(t.toLowerCase());
for (const [t, e] of Object.entries(wd)) if (e.lexemes?.length) known.add(t.toLowerCase());
const STEM = (x) => [x, x.replace(/(s|es|n|en|e)$/, ''), x + 'en', x + 'n', x + 'e'];
const TAIL_ADJ = ['los', 'frei', 'fest', 'sicher', 'seitig', 'polig', 'phasig', 'drähtig', 'bar', 'fähig', 'gerecht', 'geregelt', 'gesteuert', 'betrieben', 'gebunden', 'isoliert', 'arm', 'reich', 'dicht'];
/** Décompose un mot composé en parties attestées (2 ou 3 parties de 3 lettres au moins), sinon null. */
function splitCompound(word, kind) {
  const w = word.toLowerCase().replace(/-/g, '');
  const isKnown = (x) => x.length >= 3 && STEM(x).some((v) => known.has(v));
  const tails = kind === 'noun' ? null : TAIL_ADJ;
  for (let i = w.length - 3; i >= 3; i--) {
    const left = w.slice(0, i), right = w.slice(i);
    const rightOk = kind === 'noun' ? known.has(right) : (tails.includes(right) || known.has(right));
    if (!rightOk) continue;
    if (isKnown(left)) return [left, right];
    for (let j = left.length - 3; j >= 3; j--) if (isKnown(left.slice(0, j)) && isKnown(left.slice(j))) return [left.slice(0, j), left.slice(j), right];
  }
  return null;
}
/** Source qui atteste une partie de composé : page Wiktionary DE, sinon lexème Wikidata, sinon mot déjà dans la base */
function partSource(part) {
  for (const v of STEM(part)) for (const t of [v, v[0].toUpperCase() + v.slice(1)]) {
    const p = wikt[t];
    if (p && !p.missing && p.german) return VERIF.wiktionary(p.title, p.revid);
    if (wd[t]?.lexemes?.length) return VERIF.wikidata(wd[t].lexemes[0].id);
  }
  for (const v of STEM(part)) if (baseLemmas.has(v)) return { name: 'LE PASSEUR — mot déjà présent dans la base V3', url: '', license: 'Contenu du projet', word: v };
  return null;
}
const germanPage = (t) => { const p = wikt[t]; return p && !p.missing && p.german ? p : null; };
const posOk = (p, kind) => p && p.pos.some((x) => WIKT_POS[kind].includes(x));

// première passe : squelettes de phrases du lot (phrases-modèles)
const skel = new Map();
for (const c of cands) if (!c.error) { const s = skeleton(c.exDe, c); skel.set(s, (skel.get(s) ?? 0) + 1); }

const VERIF = {
  wiktionary: (t, revid) => ({ name: 'Wiktionary (de)', url: `https://de.wiktionary.org/w/index.php?title=${encodeURIComponent(t)}&oldid=${revid}`, license: 'CC BY-SA 4.0' }),
  wikidata: (id) => ({ name: 'Wikidata', url: `https://www.wikidata.org/wiki/${id.startsWith('L') ? 'Lexeme:' : ''}${id}`, license: 'CC0 1.0' }),
};

for (const c of cands) {
  if (c.error) { reject(c, 'format', c.error); continue; }
  const keys = [...dedupKeys(c.de), nominalKey(c.de)].filter(Boolean);
  const dupBase = keys.map((k) => existing.get(k)).find(Boolean);
  if (dupBase) { reject(c, 'doublon-existant', dupBase); continue; }
  const dupLot = keys.map((k) => seen.get(k)).find(Boolean);
  if (dupLot) { reject(c, 'doublon-lot', dupLot); continue; }

  // ---------------------------------------------------------------- attestation du lemme
  const h = head(c);
  const multi = c.base.includes(' ');
  const verif = [];
  const pFull = germanPage(c.base) ?? (c.kind !== 'noun' ? germanPage(c.base[0].toUpperCase() + c.base.slice(1)) : null);
  const lexFull = (wd[c.base]?.lexemes ?? []).filter((l) => l.cat === LEX_CAT[c.kind]);
  const itemsFull = Object.entries(wd[c.base]?.items ?? {});
  const pHead = multi ? germanPage(h) : pFull;
  const lexHead = multi ? (wd[h]?.lexemes ?? []).filter((l) => l.cat === LEX_CAT.noun) : lexFull;
  let attest = null;
  if (posOk(pFull, c.kind)) { attest = 'wiktionary'; verif.push(VERIF.wiktionary(pFull.title, pFull.revid)); }
  if (lexFull.length) { attest ??= 'wikidata-lexeme'; verif.push(VERIF.wikidata(lexFull[0].id)); }
  if (!attest && multi && itemsFull.length) { attest = 'wikidata-item'; verif.push(VERIF.wikidata(itemsFull[0][0])); }
  // concept médical : libellé allemand d'un élément Wikidata lié au MeSH (P486)
  const meshItem = itemsFull.find(([, it]) => it.mesh);
  if (!attest && meshItem) { attest = 'wikidata-item-mesh'; verif.push(VERIF.wikidata(meshItem[0])); }
  if (!attest && multi && (posOk(pHead, 'noun') || lexHead.length)) {
    attest = 'composition';
    if (pHead) verif.push(VERIF.wiktionary(pHead.title, pHead.revid));
    else verif.push(VERIF.wikidata(lexHead[0].id));
  }
  // terme d'un seul mot : élément Wikidata dont le libellé ou l'alias allemand est exactement ce terme (concept attesté)
  if (!attest && !multi && itemsFull.length) { attest = 'wikidata-item'; verif.push(VERIF.wikidata(itemsFull[0][0])); }
  // composé transparent (Messleitung = Mess + Leitung) : toutes les parties sont des mots allemands attestés
  if (!attest && !multi) {
    const parts = splitCompound(c.base, c.kind);
    if (parts) {
      attest = 'composition-transparente'; c.parts = parts;
      for (const part of parts) { const src = partSource(part); if (src) verif.push(src); }
    }
  }
  if (!attest) { reject(c, 'lemme-non-atteste', 'absent de Wiktionary DE et de Wikidata'); continue; }

  // ---------------------------------------------------------------- genre
  if (c.kind === 'noun') {
    const g = new Set([...(pHead?.gender ?? []), ...lexHead.map((l) => GENDER_Q[l.gender]).filter(Boolean)]);
    if (g.size && !g.has(ART_G[c.art])) { reject(c, 'genre-incoherent', `article ${c.art}, sources : ${[...g].join('/')}`); continue; }
    if (!g.size) c.flagGender = true;
  }

  // ---------------------------------------------------------------- phrase d'exemple
  const exLow = c.exDe.toLowerCase();
  if (!/^[A-ZÄÖÜ„"]/.test(c.exDe) || !/[.!?…]["“]?$/.test(c.exDe)) { reject(c, 'phrase-forme', c.exDe); continue; }
  if (c.exDe.split(/\s+/).length < 5 || c.exFr.split(/\s+/).length < 4) { reject(c, 'phrase-trop-courte', c.exDe); continue; }
  if (TEMPLATE_RES.some((re) => re.test(c.exDe))) { reject(c, 'phrase-generique', c.exDe); continue; }
  if (!containsWord(c.exDe, c)) { reject(c, 'mot-absent', c.exDe); continue; }
  if (existingEx.has(exLow)) { reject(c, 'phrase-partagee', 'phrase déjà utilisée dans la base'); continue; }
  if ((skel.get(skeleton(c.exDe, c)) ?? 0) > 1) { reject(c, 'phrase-modele', c.exDe); continue; }

  // ---------------------------------------------------------------- traduction française
  const srcFr = [];
  const addSrc = (list, src) => { for (const f of list) srcFr.push({ f: frNorm(f), raw: f, src }); };
  for (const p of [pFull, multi ? null : pHead]) if (p?.fr?.length) addSrc(p.fr, VERIF.wiktionary(p.title, p.revid));
  let mesh = null;
  for (const [qid, it] of itemsFull) { addSrc(it.fr, VERIF.wikidata(qid)); mesh ??= it.mesh; }
  const mine = c.frList.map(frNorm);
  const hit = srcFr.find((s) => s.f && mine.some((m) => m === s.f || (m.length >= 5 && s.f.length >= 5 && (` ${s.f} `.includes(` ${m} `) || ` ${m} `.includes(` ${s.f} `)))));
  const key = `${c.dom}|${c.de}`;
  const rv = review[key];
  let status;
  if (rv?.decision === 'reject') { reject(c, 'rejet-relecture', rv.note ?? ''); continue; }
  if (rv?.decision === 'fix') { c.frList = rv.fr.split(';').map(norm); }
  if (hit && rv?.decision !== 'fix') { status = 'verified-source'; if (!verif.some((v) => v.url === hit.src.url)) verif.push(hit.src); }
  else if (rv?.decision === 'ok' || rv?.decision === 'fix') status = 'verified-review';
  else {
    todo.push({ key, at: c.at, de: c.de, fr: c.frList.join(' ; '), sources: [...new Set(srcFr.map((s) => s.raw))].slice(0, 12), exDe: c.exDe });
    reject(c, 'fr-non-verifiee', 'en attente de relecture');
    continue;
  }

  // ---------------------------------------------------------------- acceptation
  let id = ids[key];
  if (id === undefined) {
    const start = { medizin: 50000, technik: 60000 }[c.dom] ?? 35000;
    const used = new Set(Object.values(ids));
    id = start; while (used.has(id)) id++;
    ids[key] = id;
  }
  for (const k of keys) seen.set(k, `${c.dom}:${c.de}`);
  accepted.push({
    word: {
      id, legacy: [], dom: c.dom, niv: c.niv, levels: [c.niv], de: c.de, art: c.art, base: c.base, pos: POS[c.kind], kind: c.kind,
      fr1: c.frList[0], fr: c.frList, ex: [{ de: c.exDe, fr: c.exFr }],
      subdomain: c.sub, specialty_level: c.spec, reviewStatus: status, ...(mesh ? { mesh } : {}),
    },
    reg: {
      id, de: c.de, dom: c.dom, subdomain: c.sub, batch: c.batch, reviewStatus: status, attestation: attest,
      ...(c.parts ? { compoundParts: c.parts } : {}),
      ...(c.flagGender ? { note: 'genre non fourni par les sources ; article relu' } : {}),
      source: { name: 'LE PASSEUR — rédaction éditoriale (mot, traduction, phrases)', license: 'Contenu original du projet' },
      ...(c.batch === 'lot1-wikidata-mesh' ? { selectedFrom: { name: 'Wikidata — libellés DE/FR des éléments liés au MeSH (P486, P672)', license: 'CC0 1.0', file: 'data-src/enrich/raw/wikidata-mesh-de-fr.json' } } : {}),
      verifiedAgainst: verif, ...(hit && status === 'verified-source' ? { frMatch: hit.raw } : {}), ...(rv?.note ? { reviewNote: rv.note } : {}), ...(mesh ? { mesh } : {}),
    },
  });
}

fs.writeFileSync(`${E}/ids.json`, JSON.stringify(ids, null, 1));
fs.writeFileSync(`${E}/accepted.json`, JSON.stringify(accepted));
fs.writeFileSync(`${E}/rejected.json`, JSON.stringify(rejected, null, 1));
fs.writeFileSync(`${E}/review-todo.json`, JSON.stringify(todo, null, 1));
const count = (arr, f) => arr.reduce((m, x) => ((m[f(x)] = (m[f(x)] ?? 0) + 1), m), {});
const stats = {
  generatedAt: new Date().toISOString(),
  candidats: cands.length, acceptes: accepted.length, rejetes: rejected.length - todo.length, aRelire: todo.length,
  parDomaine: count(accepted, (a) => a.word.dom),
  parSousDomaine: count(accepted, (a) => `${a.word.dom}/${a.word.subdomain}`),
  parNiveau: count(accepted, (a) => a.word.niv),
  parSpecialite: count(accepted, (a) => a.word.specialty_level),
  parStatut: count(accepted, (a) => a.word.reviewStatus),
  parAttestation: count(accepted, (a) => a.reg.attestation),
  motifsRejet: count(rejected, (r) => r.reason),
};
fs.writeFileSync(`${E}/stats.json`, JSON.stringify(stats, null, 1));
console.log(stats);
