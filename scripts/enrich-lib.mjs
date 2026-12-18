// Outils communs à l'enrichissement lexical (étapes 8 et 9).
//
// Format des fichiers candidats (data-src/enrich/candidates/*.txt), une entrée par ligne :
//   kind|de|fr|niv|spec|exDe|exFr
//   kind : n (nom) · v (verbe) · a (adjectif) · adv (adverbe)
//   de   : avec l'article pour les noms (« die Herzklappe »)
//   fr   : traductions séparées par « ; » — la première est la traduction principale
//   niv  : A1…C2 (niveau linguistique, indépendant de la technicité)
//   spec : b (basic) · p (professional) · a (advanced) → specialty_level
// Directives : « @dom medizin|pflege », « @sub <sous-domaine> », « @src <nom de lot> ». « # » = commentaire.
import fs from 'node:fs';

export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const DOMS = ['medizin', 'pflege', 'technik'];
export const SPEC = { b: 'basic', p: 'professional', a: 'advanced' };
export const KIND = { n: 'noun', v: 'verb', a: 'adj', adv: 'adv' };
export const POS = { noun: 'Nomen', verb: 'Verb', adj: 'Adjektiv', adv: 'Adverb' };
export const WIKT_POS = { noun: ['Substantiv', 'Abkürzung'], verb: ['Verb'], adj: ['Adjektiv', 'Partizip II', 'Partizip I'], adv: ['Adverb', 'Adjektiv'] };
export const LEX_CAT = { noun: 'Q1084', verb: 'Q24905', adj: 'Q34698', adv: 'Q380057' };
export const GENDER_Q = { Q499327: 'm', Q1775415: 'f', Q1775461: 'n' };
export const ART_G = { der: 'm', die: 'f', das: 'n' };

/** Sous-domaines autorisés (cahier V4 § 2.3 et § 3.3) */
export const SUBDOMAINS = {
  medizin: ['anatomy', 'physiology', 'symptoms', 'pathology', 'diagnostics', 'laboratory', 'radiology', 'cardiology',
    'pneumology', 'neurology', 'psychiatry', 'gastro_nephro_endo', 'surgery', 'anesthesia_icu', 'emergency',
    'pharmacology', 'devices', 'patient_record', 'infectiology', 'gynecology_obstetrics', 'pediatrics', 'dermatology', 'ophthalmology_ent'],
  technik: ['electrical', 'electronics', 'mechanical', 'computer_science', 'physics', 'automation', 'production', 'mathematics'],
  pflege: ['hygiene', 'mobilisation', 'nutrition', 'elimination', 'monitoring', 'daily_care', 'wound_care', 'medication',
    'documentation', 'communication', 'palliative', 'organisation', 'geriatrics'],
};

export const norm = (s) => (s ?? '').toString().replace(/\s+/g, ' ').trim();

/** Clé de dédoublonnage stricte : sans article, sans parenthèses, minuscules, tirets/espaces unifiés. */
// La casse est conservée : en allemand elle distingue des mots différents (« übel » ≠ « das Übel ») ;
// « sich » aussi (« sich übergeben » ≠ « übergeben »). Les infinitifs substantivés sont traités dans 09.
export function dedupKey(de) {
  return norm(de).replace(/\([^)]*\)/g, ' ').replace(/^(der|die|das)\s+/, '')
    .replace(/[-‐–]/g, '').replace(/\s+/g, ' ').trim();
}
/** Clé « infinitif substantivé » : das Zittern ↔ zittern, das Röntgen ↔ röntgen */
export function nominalKey(de) {
  const k = dedupKey(de);
  return /^[A-Za-zÄÖÜäöüß]+(en|ern|eln)$/.test(k) ? 'NOM:' + k.toLowerCase() : null;
}
/** Variantes de la clé pour attraper les doublons « déguisés » (parenthèse = synonyme déjà présent). */
export function dedupKeys(de) {
  const keys = new Set([dedupKey(de)]);
  for (const m of norm(de).matchAll(/\(([^)]*)\)/g)) keys.add(dedupKey(m[1]));
  return [...keys].filter((k) => k.length > 1);
}

export function candidateFiles(dir = 'data-src/enrich/candidates') {
  return fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.txt')).sort().map((f) => `${dir}/${f}`) : [];
}

export function parseCandidates(files) {
  const out = [];
  for (const file of files) {
    let dom = null, sub = null, batch = 'lot1';
    fs.readFileSync(file, 'utf8').split(/\r?\n/).forEach((raw, i) => {
      const line = raw.trim();
      if (!line || line.startsWith('#')) return;
      const at = `${file.split('/').pop()}:${i + 1}`;
      if (line.startsWith('@dom ')) { dom = line.slice(5).trim(); return; }
      if (line.startsWith('@sub ')) { sub = line.slice(5).trim(); return; }
      if (line.startsWith('@src ')) { batch = line.slice(5).trim(); return; }
      const f = line.split('|').map(norm);
      const c = { at, line, dom, sub, batch };
      if (f.length !== 7) { out.push({ ...c, error: `champs: ${f.length} au lieu de 7` }); return; }
      const [k, de, fr, niv, spec, exDe, exFr] = f;
      Object.assign(c, { kind: KIND[k], de, frList: fr.split(';').map(norm).filter(Boolean), niv, spec: SPEC[spec], exDe, exFr });
      const m = de.match(/^(der|die|das)\s+(.+)$/);
      c.art = c.kind === 'noun' && m ? m[1] : '';
      c.base = c.kind === 'noun' && m ? m[2] : de.replace(/^sich\s+/, '');
      if (!c.kind) c.error = `kind inconnu « ${k} »`;
      else if (!DOMS.includes(dom)) c.error = `domaine inconnu « ${dom} »`;
      else if (!SUBDOMAINS[dom].includes(sub)) c.error = `sous-domaine inconnu « ${sub} » pour ${dom}`;
      else if (!LEVELS.includes(niv)) c.error = `niveau inconnu « ${niv} »`;
      else if (!c.spec) c.error = `specialty_level inconnu « ${spec} »`;
      else if (c.kind === 'noun' && !c.art) c.error = 'nom sans article';
      out.push(c);
    });
  }
  return out;
}

/** Noyau lexical d'une entrée : pour « der zentrale Venenkatheter » → « Venenkatheter ». */
export function head(c) {
  const parts = c.base.split(/\s+/);
  return c.kind === 'noun' ? parts[parts.length - 1] : parts[0];
}

export function lookupTitles(c) {
  const t = new Set([c.base, head(c)]);
  if (c.kind !== 'noun') t.add(c.base[0].toUpperCase() + c.base.slice(1));
  return [...t];
}

/** Normalisation française pour comparer avec les traductions des sources */
export function frNorm(s) {
  return norm(s).toLowerCase().replace(/\([^)]*\)/g, ' ').replace(/[’']/g, "'")
    .replace(/^(le |la |les |l'|un |une |des |se |s')/, '').replace(/[.,;:!?]/g, '').replace(/\s+/g, ' ').trim();
}

// --- La phrase contient-elle le mot étudié ? (même heuristique que 02-clean, plus stricte pour les noms)
const PREFIXES = ['zurück', 'zusammen', 'weiter', 'heraus', 'herein', 'hinaus', 'fest', 'nach', 'unter', 'durch', 'über', 'wieder', 'weg', 'vor', 'auf', 'aus', 'ein', 'mit', 'zu', 'an', 'ab', 'bei', 'her', 'hin', 'um', 'da', 'ent', 'ver', 'be'];
const fold = (x) => x.toLowerCase().replace(/ä/g, 'a').replace(/ö/g, 'o').replace(/ü/g, 'u');
export function containsWord(sentence, c) {
  const s = fold(sentence);
  const b = fold(head(c));
  if (c.kind === 'noun') {
    const stem = b.length >= 6 ? b.slice(0, -2) : b.replace(/e$/, '');
    return s.includes(stem);
  }
  if (s.includes(b)) return true;
  if (c.kind === 'verb') {
    const stem = b.replace(/(eln|ern|en|n)$/, '');
    if (stem.length >= 3 && s.includes(stem)) return true;
    for (const p of PREFIXES) {
      if (!b.startsWith(p)) continue;
      const root = b.slice(p.length).replace(/(eln|ern|en|n)$/, '');
      if (root.length >= 3 && s.includes(root.slice(0, Math.max(3, root.length - 1))) && new RegExp(`\\b${p}\\b|${p}`).test(s)) return true;
    }
    return false;
  }
  const stem = b.replace(/(e|en|er|isch|ig|lich)$/, '');
  return stem.length >= 3 && s.includes(stem);
}

/** Squelette d'une phrase (mot étudié masqué) pour repérer les phrases-modèles */
export function skeleton(sentence, c) {
  const s = sentence.toLowerCase();
  const b = head(c).toLowerCase().slice(0, Math.max(3, head(c).length - 2));
  return s.split(/[^a-zäöüß]+/).filter(Boolean).map((t) => (t.startsWith(b) || t.includes(b) ? '_' : t))
    .filter((t) => !['der', 'die', 'das', 'den', 'dem', 'des', 'ein', 'eine', 'einen', 'einem', 'einer'].includes(t)).join(' ');
}

/** Phrases génériques interdites (cahier V3 § 1.2 : « phrases génériques ») */
export const TEMPLATE_RES = [
  /^(das|dies) ist (ein|eine|der|die|das)\s+\S+\.?$/i,
  /^ich (brauche|habe|sehe|kenne|lerne) (ein|eine|einen|den|die|das)\s+\S+\.?$/i,
  /^\S+ ist (sehr )?wichtig\.?$/i,
  /^(der|die|das) \S+ ist (gut|schlecht|wichtig|neu|groß|klein)\.?$/i,
  /\bwort\b/i,
];

/** Corrections de mots douteux de la base V3 (appliquées par 05-build-data, connues de 09 pour le dédoublonnage).
 *  • « floriere » : forme fléchie (1re pers.), pas un lemme → infinitif « florieren » (Wiktionary DE).
 *  • « die Lohnung » : aucune attestation (Wiktionary DE : page inexistante, 0 résultat de recherche ;
 *    absent des lexèmes Wikidata) → « die Entlohnung », que la phrase d'exemple emploie déjà. */
export const FIX_WORD = {
  'der Schmerzensgeld': { de: 'das Schmerzensgeld', art: 'das' },
  floriere: { de: 'florieren', base: 'florieren' },
  'die Lohnung': { de: 'die Entlohnung', base: 'Entlohnung', fr1: 'rémunération', fr: ['rémunération', 'salaire'] },
};
export const DOMAIN_FILES = ['general', 'technik', 'pflege', 'medizin'];
