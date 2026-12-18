// Étape 8 — Enrichissement lexical (cahier V4 § 4) : vérification des candidats contre des sources ouvertes.
// Entrée : data-src/enrich/candidates/*.txt   Sortie : data-src/enrich/cache/{wiktionary,wikidata}.json
//
// Pour chaque lemme candidat, on interroge (une seule fois, résultats mis en cache) :
//  • Wiktionary allemand (CC BY-SA 4.0) : la page existe-t-elle, section « Deutsch », nature (Wortart),
//    genre ({{m}}/{{f}}/{{n}}), traductions françaises ({{Ü|fr|…}}). On garde la revid pour la traçabilité.
//  • Wikidata (CC0) : lexèmes allemands (lemme + genre) et éléments dont le libellé/alias allemand
//    correspond (libellés/alias français + identifiant MeSH P486).
// Aucune donnée n'est inventée : un lemme introuvable reste « absent » et sera traité par l'étape 9.
import fs from 'node:fs';
import { candidateFiles, parseCandidates, lookupTitles } from './enrich-lib.mjs';

const UA = 'LePasseurLexiconCheck/0.1 (educational vocabulary app; contact via project maintainer)';
const CACHE = 'data-src/enrich/cache';
fs.mkdirSync(CACHE, { recursive: true });
const load = (f) => (fs.existsSync(`${CACHE}/${f}`) ? JSON.parse(fs.readFileSync(`${CACHE}/${f}`, 'utf8')) : {});
const save = (f, o) => fs.writeFileSync(`${CACHE}/${f}`, JSON.stringify(o, null, 0));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, body) {
  for (let i = 0; i < 12; i++) {
    let r;
    try { r = await fetch(url, body
      ? { method: 'POST', body: new URLSearchParams(body), headers: { 'User-Agent': UA, Accept: 'application/json' } }
      : { headers: { 'User-Agent': UA, Accept: 'application/sparql-results+json' } }); }
    catch (e) { console.warn(`\nRéseau (${e.cause?.code ?? e.message}), nouvel essai…`); await sleep(5000 * (i + 1)); continue; }
    if (r.ok) return r.json();
    console.warn(`\nHTTP ${r.status}, nouvel essai…`);
    if (r.status === 429 || r.status >= 500) { const ra = Number(r.headers.get('retry-after')); await sleep(Math.max(ra > 0 ? ra * 1000 : 0, 10000 * (i + 1))); continue; }
    throw new Error(`${r.status} ${url.slice(0, 120)}`);
  }
  throw new Error('trop de tentatives ' + url.slice(0, 120));
}

// ------------------------------------------------------------------ Wiktionary
function parseWikt(content) {
  const m = content.match(/==\s*[^=\n]*\(\{\{Sprache\|Deutsch\}\}\)\s*==([\s\S]*?)(?=\n==\s*[^=\n]*\(\{\{Sprache\||$)/);
  if (!m) return { german: false };
  const sec = m[1];
  const pos = [], gender = new Set(), fr = new Set();
  for (const h of sec.matchAll(/^===\s*(.*?)\s*===\s*$/gm)) {
    for (const w of h[1].matchAll(/\{\{Wortart\|([^|}]+)\|Deutsch\}\}/g)) pos.push(w[1]);
    for (const g of h[1].matchAll(/\{\{([mfn])\}\}/g)) gender.add(g[1]);
  }
  for (const line of sec.split('\n')) {
    if (!/^\*\{\{fr\}\}:/.test(line)) continue;
    for (const t of line.matchAll(/\{\{Üt?\|fr\|([^}|]+)(?:\|[^}]*)?\}\}/g)) fr.add(t[1].trim());
  }
  return { german: true, pos: [...new Set(pos)], gender: [...gender], fr: [...fr] };
}

async function wiktionary(titles) {
  const cache = load('wiktionary.json');
  const todo = titles.filter((t) => !(t in cache));
  for (let i = 0; i < todo.length; i += 25) {
    const batch = todo.slice(i, i + 25);
    const j = await get('https://de.wiktionary.org/w/api.php', {
      action: 'query', format: 'json', formatversion: '2', redirects: '1', prop: 'revisions', rvprop: 'content|ids', rvslots: 'main', titles: batch.join('|'),
    });
    const redir = new Map((j.query.redirects ?? []).map((r) => [r.to, r.from]));
    const norm = new Map((j.query.normalized ?? []).map((r) => [r.to, r.from]));
    for (const p of j.query.pages) {
      let from = redir.get(p.title) ?? p.title;
      from = norm.get(from) ?? from;
      const entry = p.missing ? { missing: true } : { revid: p.revisions[0].revid, title: p.title, ...parseWikt(p.revisions[0].slots.main.content) };
      if (redir.has(p.title)) entry.redirectedFrom = redir.get(p.title);
      cache[from] = entry;
    }
    for (const t of batch) if (!(t in cache)) cache[t] = { missing: true };
    save('wiktionary.json', cache);
    process.stdout.write(`\rWiktionary ${Math.min(i + 25, todo.length)}/${todo.length}`);
    await sleep(2000);
  }
  if (todo.length) console.log();
  return cache;
}

// ------------------------------------------------------------------ Wikidata
const SPARQL = 'https://query.wikidata.org/sparql?format=json&query=';
const lit = (s) => JSON.stringify(s) + '@de';

async function wikidata(titles) {
  const cache = load('wikidata.json');
  const todo = titles.filter((t) => !(t in cache));
  for (let i = 0; i < todo.length; i += 60) {
    const batch = todo.slice(i, i + 60);
    const vals = batch.map(lit).join(' ');
    const qLex = `SELECT ?lemma ?l ?cat ?g WHERE { VALUES ?lemma { ${vals} } ?l dct:language wd:Q188; wikibase:lemma ?lemma; wikibase:lexicalCategory ?cat. OPTIONAL { ?l wdt:P5185 ?g } }`;
    const qItem = `SELECT ?lab ?item ?fr ?mesh WHERE { VALUES ?lab { ${vals} } { ?item rdfs:label ?lab } UNION { ?item skos:altLabel ?lab }
      OPTIONAL { ?item rdfs:label ?fr FILTER(LANG(?fr)='fr') } OPTIONAL { ?item wdt:P486 ?mesh } } LIMIT 3000`;
    const qAlt = `SELECT ?lab ?item ?fr WHERE { VALUES ?lab { ${vals} } { ?item rdfs:label ?lab } UNION { ?item skos:altLabel ?lab }
      ?item skos:altLabel ?fr FILTER(LANG(?fr)='fr') } LIMIT 3000`;
    const [lex, items, alts] = [await get(SPARQL + encodeURIComponent(qLex)), await get(SPARQL + encodeURIComponent(qItem)), await get(SPARQL + encodeURIComponent(qAlt))];
    for (const t of batch) cache[t] = { lexemes: [], items: {} };
    const id = (u) => u.value.split('/').pop();
    for (const b of lex.results.bindings) cache[b.lemma.value].lexemes.push({ id: id(b.l), cat: id(b.cat), gender: b.g ? id(b.g) : null });
    for (const b of [...items.results.bindings, ...alts.results.bindings]) {
      const e = cache[b.lab.value];
      const it = (e.items[id(b.item)] ??= { fr: [], mesh: null });
      if (b.fr && !it.fr.includes(b.fr.value)) it.fr.push(b.fr.value);
      if (b.mesh) it.mesh = b.mesh.value;
    }
    save('wikidata.json', cache);
    process.stdout.write(`\rWikidata ${Math.min(i + 60, todo.length)}/${todo.length}`);
    await sleep(1000);
  }
  if (todo.length) console.log();
  return cache;
}

const cands = parseCandidates(candidateFiles()).filter((c) => !c.error);
const titles = [...new Set(cands.flatMap(lookupTitles))];
console.log({ candidats: cands.length, titres: titles.length });
await wiktionary(titles);
await wikidata(titles);
console.log('cache à jour :', CACHE);
