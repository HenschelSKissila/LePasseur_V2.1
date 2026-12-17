import type { DomainKey, Expr, Kind, Level, Word } from '../types';
import { LEVELS } from '../types';
import { escapeRe, norm, senseSet } from './util';

export interface ClozeInfo { token: string; before: string; after: string; exFr: string }
export interface PrepItem { e: Expr; head: string; prep: string; casus: string }
export interface NvvItem { e: Expr; stem: string; verb: string }
export interface IrregItem { e: Expr; inf: string; prat: string; part: string; aux: string }

export const PREPS = ['an', 'auf', 'aus', 'bei', 'für', 'gegen', 'in', 'mit', 'nach', 'über', 'um', 'unter', 'von', 'vor', 'zu', 'zwischen'];

/** Trouve dans la phrase le mot étudié (forme fléchie) pour l'exercice « phrase à trous ». */
export function findCloze(w: Word, sentence: string, exFr = ''): ClozeInfo | null {
  const base = w.base.replace(/^sich\s+/i, '').trim();
  if (!base || /[\s/]/.test(base) || base.length < 3) return null;
  const b = base.toLowerCase();
  let stem = b;
  if (w.kind === 'verb') stem = b.replace(/(eln|ern|en|n)$/, '');
  else if (w.kind === 'adj' || w.kind === 'adv') stem = b.replace(/e$/, '');
  if (stem.length < 3) return null;
  const re = /[A-Za-zÄÖÜäöüß]+/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(sentence))) {
    const tok = m[0];
    const t = tok.toLowerCase();
    const ok = w.kind === 'noun' ? t.startsWith(b) || (b.length >= 5 && t.startsWith(b.slice(0, -1)))
      : t === b || (t.startsWith(stem) && t.length <= stem.length + 4) || (w.kind === 'verb' && t.startsWith('ge') && t.slice(2).startsWith(stem) && t.length <= stem.length + 5);
    if (ok) {
      // le mot doit être unique dans la phrase
      const count = (sentence.match(new RegExp(`\\b${escapeRe(tok)}\\b`, 'g')) || []).length;
      if (count !== 1) return null;
      return { token: tok, before: sentence.slice(0, m.index), after: sentence.slice(m.index + tok.length), exFr };
    }
  }
  return null;
}

function parsePrep(e: Expr): PrepItem | null {
  const m = e.de.match(/^(.*?)\s+(an|auf|aus|bei|für|gegen|in|mit|nach|über|um|unter|von|vor|zu|zwischen)\s*\(\+\s*([A-Za-z.]+)\)\s*$/);
  if (!m) return null;
  return { e, head: m[1].trim(), prep: m[2], casus: m[3] };
}
function parseNvv(e: Expr): NvvItem | null {
  const de = e.de.replace(/[.!]+$/, '').trim();
  const parts = de.split(/\s+/);
  if (parts.length < 2 || parts.length > 6) return null;
  const verb = parts[parts.length - 1];
  if (!/^[a-zäöüß]+(en|ern|eln|n)$/.test(verb)) return null;
  return { e, stem: parts.slice(0, -1).join(' '), verb };
}
function parseIrreg(e: Expr): IrregItem | null {
  let m = e.de.match(/^([a-zäöüß]+)\s*·\s*([^·]+?)\s*·\s*(ist|hat)\s+([a-zäöüß]+)$/i);
  if (m) return { e, inf: m[1], prat: m[2].trim(), aux: m[3], part: m[4] };
  m = e.de.match(/^([a-zäöüß]+)\s*\(([^-–)]+?)\s*[-–]{1,2}\s*([^)]+?)\)$/i);
  if (m) return { e, inf: m[1], prat: m[2].trim(), aux: '', part: m[3].trim() };
  return null;
}

/** Index du contenu, construit une fois au chargement */
export class Library {
  words: Word[];
  exprs: Expr[];
  byId = new Map<string, Word | Expr>();
  senses = new Map<number, Set<string>>();
  byDomKind = new Map<string, Word[]>(); // `${dom}|${kind}`
  cloze = new Map<number, ClozeInfo>();
  preps: PrepItem[] = [];
  nvv: NvvItem[] = [];
  irregular: IrregItem[] = [];
  /** prépositions/verbes acceptés par tête (pour ne jamais proposer une autre réponse juste comme distracteur) */
  prepsByHead = new Map<string, Set<string>>();
  verbsByStem = new Map<string, Set<string>>();

  constructor(words: Word[], exprs: Expr[]) {
    // Pflege est un sous-domaine de Medizin : les mots de words-pflege.json y sont rattachés ici
    this.words = words.map((w) => ((w.dom as string) === 'pflege' ? { ...w, dom: 'medizin', subdomain: 'pflege', topic: w.subdomain } : w));
    words = this.words;
    this.exprs = exprs;
    for (const w of words) {
      this.byId.set(`w:${w.id}`, w);
      this.senses.set(w.id, senseSet([w.fr1, ...w.fr]));
      const k = `${w.dom}|${w.kind}`;
      if (!this.byDomKind.has(k)) this.byDomKind.set(k, []);
      this.byDomKind.get(k)!.push(w);
      for (const ex of w.ex) {
        const c = findCloze(w, ex.de, ex.fr);
        if (c) { this.cloze.set(w.id, c); break; }
      }
    }
    const seenInf = new Set<string>();
    for (const e of exprs) {
      this.byId.set(`e:${e.id}`, e);
      if (e.cat === 'verbprep' || e.cat === 'adjprep' || e.cat === 'nomprep') {
        const p = parsePrep(e);
        if (p) {
          this.preps.push(p);
          const h = norm(p.head);
          if (!this.prepsByHead.has(h)) this.prepsByHead.set(h, new Set());
          this.prepsByHead.get(h)!.add(p.prep);
        }
      } else if (e.cat === 'nvv') {
        const n = parseNvv(e);
        if (n) {
          this.nvv.push(n);
          const s = norm(n.stem);
          if (!this.verbsByStem.has(s)) this.verbsByStem.set(s, new Set());
          this.verbsByStem.get(s)!.add(n.verb);
        }
      } else if (e.cat === 'unregel') {
        const v = parseIrreg(e);
        if (v && !seenInf.has(v.inf.toLowerCase())) { seenInf.add(v.inf.toLowerCase()); this.irregular.push(v); }
      }
    }
  }

  get(key: string) { return this.byId.get(key); }
  word(key: string) { const x = this.byId.get(key); return x && 'kind' in x ? (x as Word) : undefined; }
  expr(key: string) { const x = this.byId.get(key); return x && 'cat' in x ? (x as Expr) : undefined; }

  wordsFor(dom: DomainKey | 'all', level?: Level | 'all', sub?: string) {
    if ((dom as string) === 'pflege') { dom = 'medizin'; sub = 'pflege'; }
    return this.words.filter((w) => (dom === 'all' || w.dom === dom) && (!level || level === 'all' || w.niv === level) && (!sub || sub === 'all' || w.subdomain === sub));
  }
  /** Sous-domaines présents dans un domaine, avec leur nombre de mots (Pflege d'abord) */
  subdomainsOf(dom: DomainKey): { k: string; n: number }[] {
    const c = new Map<string, number>();
    for (const w of this.words) if (w.dom === dom && w.subdomain) c.set(w.subdomain, (c.get(w.subdomain) ?? 0) + 1);
    return [...c].map(([k, n]) => ({ k, n })).sort((a, b) => (a.k === 'pflege' ? -1 : b.k === 'pflege' ? 1 : b.n - a.n));
  }
  exprsFor(dom: DomainKey | 'all', level?: Level | 'all', cats?: string[]) {
    return this.exprs.filter((e) => (dom === 'all' || e.dom === dom) && (!level || level === 'all' || e.niv === level) && (!cats || cats.includes(e.cat)));
  }

  /** Pool de distracteurs : même nature, domaine du mot d'abord, puis domaine général */
  private poolCache = new Map<string, Word[][]>();
  pool(w: Word): Word[][] {
    const ck = `${w.dom}|${w.kind}|${w.niv}|${w.subdomain ?? ''}`;
    const hit = this.poolCache.get(ck);
    if (hit) return hit;
    const tiers: Word[][] = [];
    const same = this.byDomKind.get(`${w.dom}|${w.kind}`) ?? [];
    const lv = LEVELS.indexOf(w.niv);
    // même sous-domaine d'abord (ex. un mot Pflege reçoit des distracteurs Pflege)
    if (w.subdomain) tiers.push(same.filter((x) => x.subdomain === w.subdomain));
    tiers.push(same.filter((x) => Math.abs(LEVELS.indexOf(x.niv) - lv) <= 1));
    tiers.push(same);
    if (w.dom !== 'general') tiers.push(this.byDomKind.get(`general|${w.kind}`) ?? []);
    this.poolCache.set(ck, tiers);
    return tiers;
  }
}

export const isArticleNoun = (w: Word) => w.kind === 'noun' && (w.art === 'der' || w.art === 'die' || w.art === 'das');
export const kindOf = (k: Kind) => k;
