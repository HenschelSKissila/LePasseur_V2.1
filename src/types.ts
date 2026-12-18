export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;
export type Level = (typeof LEVELS)[number];

export type DomainKey = 'general' | 'technik' | 'medizin';
export const DOMAINS: { k: DomainKey; label: string; short: string }[] = [
  { k: 'general', label: 'Général', short: 'Général' },
  { k: 'technik', label: 'Technik — ingénierie', short: 'Technik' },
  { k: 'medizin', label: 'Medizin — médecine et soins', short: 'Medizin' },
];
/** Sous-domaines de Medizin. Pflege (soins) en est un ; les fichiers words-pflege.json y sont rattachés au chargement. */
export const SUBDOMAINS: Record<string, string> = {
  pflege: 'Pflege — soins', anatomy: 'Anatomie', physiology: 'Physiologie', symptoms: 'Symptômes', pathology: 'Pathologies',
  diagnostics: 'Diagnostic', laboratory: 'Laboratoire', radiology: 'Radiologie', cardiology: 'Cardiologie', pneumology: 'Pneumologie',
  neurology: 'Neurologie', psychiatry: 'Psychiatrie', gastro_nephro_endo: 'Gastro, néphro, endocrino', infectiology: 'Infectiologie',
  surgery: 'Chirurgie', anesthesia_icu: 'Anesthésie, réanimation', emergency: 'Urgences', pharmacology: 'Pharmacologie',
  devices: 'Matériel médical', patient_record: 'Dossier patient', gynecology_obstetrics: 'Gynécologie, obstétrique',
  pediatrics: 'Pédiatrie', dermatology: 'Dermatologie', ophthalmology_ent: 'Ophtalmologie, ORL',
  // Technik (cahier V4 § 3.2)
  electrical: 'Elektrotechnik — électrotechnique', electronics: 'Elektronik — électronique', mechanical: 'Maschinenbau — mécanique',
  computer_science: 'Informatik — informatique', physics: 'Physik — physique', automation: 'Automatisierung — automatisme',
  production: 'Produktion, Instandhaltung — production, maintenance', mathematics: 'Mathematik — mathématiques',
};
export const subLabel = (sub?: string) => (sub && sub !== 'all' ? SUBDOMAINS[sub] ?? sub : '');
/** Libellé d'un domaine (+ sous-domaine) ; « pflege » des anciennes données = Medizin › Pflege */
export function domainLabel(dom: string, sub?: string, long = false): string {
  if (dom === 'pflege') return domainLabel('medizin', 'pflege', long);
  const d = DOMAINS.find((x) => x.k === dom);
  const base = d ? (long ? d.label : d.short) : dom;
  return sub && sub !== 'all' ? `${base} › ${subLabel(sub)}` : base;
}

export type Kind = 'noun' | 'verb' | 'adj' | 'adv' | 'prep' | 'conj' | 'pron' | 'phrase' | 'other';

export interface Example { de: string; fr: string }
export interface ImageRef { src: 'arasaac' | 'commons'; id?: number; url?: string }

export interface Word {
  id: number;
  legacy: number[];
  dom: DomainKey;
  niv: Level;
  levels: Level[];
  de: string;
  art: string;
  base: string;
  pos: string;
  kind: Kind;
  fr1: string;
  fr: string[];
  ex: Example[];
  img?: ImageRef;
  subdomain?: string;
  /** Thème fin à l'intérieur du sous-domaine (ex. hygiène, mobilisation pour Pflege) */
  topic?: string;
  /** Niveau de spécialité (enrichissement lexical V4) */
  specialty_level?: 'basic' | 'professional' | 'advanced';
  /** Statut de vérification de l'entrée (verified-source / verified-review) */
  reviewStatus?: string;
  /** Identifiant MeSH quand l'entrée vient d'un concept MeSH (via Wikidata P486) */
  mesh?: string;
}

export interface Expr {
  id: string;
  legacy: string[];
  dom: DomainKey;
  niv: Level;
  cat: string;
  de: string;
  fr: string;
  ex: Example[];
}

export interface ExprCat { k: string; label: string }

/** Les 11 formats d'exercices (cahier des charges V3/V4, § 7) */
export type Format =
  | 'imgToWord' | 'wordToImg' | 'translate' | 'article' | 'cloze'
  | 'listen' | 'typing' | 'pairs' | 'trueFalse' | 'expression' | 'irregular';

export const FORMATS: { k: Format; label: string; short: string }[] = [
  { k: 'imgToWord', label: 'Image → mot', short: 'Image→mot' },
  { k: 'wordToImg', label: 'Mot → image', short: 'Mot→image' },
  { k: 'translate', label: 'DE ↔ FR', short: 'Traduction' },
  { k: 'article', label: 'Article der/die/das', short: 'Article' },
  { k: 'cloze', label: 'Phrase à trous', short: 'Phrase' },
  { k: 'listen', label: 'Écoute → mot', short: 'Écoute' },
  { k: 'typing', label: 'Saisie / épellation', short: 'Saisie' },
  { k: 'pairs', label: 'Paires à associer', short: 'Paires' },
  { k: 'trueFalse', label: 'Vrai / Faux', short: 'Vrai/Faux' },
  { k: 'expression', label: 'Expressions', short: 'Expressions' },
  { k: 'irregular', label: 'Verbes irréguliers', short: 'Irréguliers' },
];

/** Cible lexicale : un mot ou une expression (clé stable "w:<id>" / "e:<id>") */
export type TargetKey = string;
export const wKey = (w: Word) => `w:${w.id}`;
export const eKey = (e: Expr) => `e:${e.id}`;

export interface Option { label: string; img?: string; key: string }

export interface Question {
  uid: string;
  format: Format;
  /** cibles évaluées par cette question (1, ou 5 pour les paires) */
  targets: TargetKey[];
  instruction: string;
  prompt: {
    text?: string;
    sub?: string;
    img?: string;
    imgCredit?: string;
    audio?: string;
    sentence?: { before: string; after: string; fr?: string };
    article?: string;
  };
  options?: Option[];
  answer?: number;
  /** saisie : réponses acceptées */
  accept?: string[];
  /** paires : gauche (DE) / droite (FR ou image), même clé = paire */
  pairs?: { left: Option[]; right: Option[] };
  /** vrai/faux */
  truth?: boolean;
  explain: { title: string; text?: string; ex?: Example };
}

export interface Progress {
  key: TargetKey;
  box: number;        // 0..6 (maîtrisé >= 4)
  due: number;        // timestamp
  seen: number;
  ok: number;
  ko: number;
  last: number;
  lastWrong?: number;
}

export interface FormatStat { ok: number; ko: number }

export interface TestRun {
  id: string;
  dom: DomainKey;
  level: Level;
  kind: 'full' | 'mini';
  seed: number;
  startedAt: number;
  finishedAt?: number;
  /** réponses : uid → résultat */
  results: { uid: string; format: Format; targets: TargetKey[]; okTargets?: TargetKey[]; ok: boolean; answered: boolean }[];
  questionUids: string[];
  index: number;
  planned?: number;
  avoid?: string[];
  /** Sous-domaine testé (ex. pflege), absent = tout le domaine */
  sub?: string;
}
