// Registre des licences médias (cahier V4) : une ligne par média réellement utilisé.
// N'invente rien : seules les sources présentes dans les données sont listées.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { DOMAIN_FILES, FIX_WORD } from './enrich-lib.mjs';

const words = DOMAIN_FILES.flatMap((d) => JSON.parse(readFileSync(`public/data/words-${d}.json`, 'utf8')));
const SOURCES = {
  arasaac: {
    name: 'ARASAAC — Centro Aragonés para la Comunicación Aumentativa y Alternativa',
    author: 'Sergio Palao',
    owner: 'Gobierno de Aragón (España)',
    license: 'CC BY-NC-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-nc-sa/4.0/',
    site: 'https://arasaac.org',
    terms: 'https://arasaac.org/terms-of-use',
    commercialUse: false,
    url: 'https://static.arasaac.org/pictograms/{id}/{id}_300.png',
  },
};
const items = [];
for (const w of words) {
  if (!w.img) continue;
  if (!SOURCES[w.img.src]) throw new Error(`Source inconnue ${w.img.src} pour ${w.de}`);
  items.push({ media: `${w.img.src}:${w.img.id}`, word: w.id, de: w.de, source: w.img.src, validated: 'correspondance vérifiée (2026)' });
}
const audio = { kind: 'tts', label: 'Voix de synthèse de l’appareil (Web Speech API, de-DE) — signalée comme telle dans l’application', files: 0 };

// ── Registre lexical (enrichissement V4) : source, licence et vérification de chaque entrée ajoutée.
// Les informations viennent telles quelles de data-src/enrich/accepted.json (écrit par 09-enrich-import).
const LEX_SOURCES = {
  editorial: { name: 'LE PASSEUR — rédaction éditoriale (mot, traduction, phrases)', license: 'Contenu original du projet' },
  wiktionary: { name: 'Wiktionary (de)', site: 'https://de.wiktionary.org', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', role: 'vérification : existence du lemme, genre, classe de mot, traductions françaises (révision citée par entrée)', attribution: 'Contributeurs du Wiktionnaire allemand' },
  wikidata: { name: 'Wikidata', site: 'https://www.wikidata.org', license: 'CC0 1.0', licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/', role: 'vérification : lexèmes allemands (genre), libellés français, identifiants MeSH (P486)' },
  'wikidata-mesh': { name: 'Wikidata — libellés DE/FR des éléments liés au MeSH (P486)', license: 'CC0 1.0', file: 'data-src/enrich/raw/wikidata-mesh-de-fr.json', role: 'sélection des concepts du lot « lot1-wikidata-mesh » ; seuls les identifiants MeSH sont repris, pas le texte du thésaurus' },
};
const accFile = 'data-src/enrich/accepted.json';
const acc = existsSync(accFile) ? JSON.parse(readFileSync(accFile, 'utf8')) : [];
const byId = new Map(words.map((w) => [w.id, w]));
const entries = [];
for (const { reg } of acc) {
  if (!byId.has(reg.id)) throw new Error(`Entrée du registre absente des données : ${reg.id} ${reg.de}`);
  const { source, selectedFrom, ...rest } = reg;
  entries.push({ ...rest, source: 'editorial', ...(selectedFrom ? { selectedFrom: 'wikidata-mesh' } : {}) });
}
const FIX_REASONS = {
  'der Schmerzensgeld': 'genre corrigé (neutre)',
  floriere: 'forme fléchie remplacée par le lemme (Wiktionary DE : florieren, révision 10289285)',
  'die Lohnung': 'forme non attestée (ni Wiktionary DE ni lexème Wikidata) remplacée par « die Entlohnung » (Wiktionary DE révision 10501417 ; Wikidata L839214), déjà employée dans la phrase d’exemple',
};
const corrections = Object.entries(FIX_WORD).map(([from, fix]) => ({ from, to: fix.de, reason: FIX_REASONS[from] ?? 'correction de lemme' }));
const lexical = { generatedAt: new Date().toISOString(), sources: LEX_SOURCES, count: entries.length, corrections, entries };
writeFileSync('public/data/lexical-register.json', JSON.stringify(lexical));

const out = { generatedAt: new Date().toISOString(), sources: SOURCES, audio, count: items.length, items,
  lexical: { register: 'data/lexical-register.json', entries: entries.length, sources: Object.values(LEX_SOURCES).map((x) => `${x.name} — ${x.license}`) } };
writeFileSync('public/data/media-licenses.json', JSON.stringify(out));
console.log({ images: items.length, sources: Object.keys(SOURCES), registreLexical: entries.length });
