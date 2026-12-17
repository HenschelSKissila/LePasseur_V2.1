import type { Example, Expr, Format, Option, Question, Word } from '../types';
import { eKey, wKey } from '../types';
import { isArticleNoun, Library, PREPS, type IrregItem, type NvvItem, type PrepItem } from './library';
import { arasaacUrl, norm, sharesSense, type Rng } from './util';

let uidCounter = 0;
const uid = (f: Format) => `${f}-${++uidCounter}-${Math.floor(Math.random() * 1e6)}`;

export const imgOf = (w: Word) => (w.img?.src === 'arasaac' && w.img.id ? arasaacUrl(w.img.id) : w.img?.url);
const credit = (w: Word) => (w.img?.src === 'arasaac' ? 'Pictogramme : Sergio Palao / ARASAAC (CC BY-NC-SA)' : w.img?.src === 'commons' ? 'Image : Wikimedia Commons' : undefined);

const explainWord = (w: Word): Question['explain'] => ({
  title: w.de,
  text: w.fr.slice(0, 4).join(', ') + (w.pos ? ` · ${w.pos}` : ''),
  ex: w.ex[0],
});
const explainExpr = (e: Expr): Question['explain'] => ({ title: e.de, text: e.fr, ex: e.ex[0] });

/**
 * Choisit `n` distracteurs pour le mot `w` :
 *  - même nature grammaticale (domaine du mot puis général, niveau proche d'abord),
 *  - libellés tous différents entre eux et de la bonne réponse (après normalisation),
 *  - aucun sens partagé avec la bonne réponse (anti-synonyme),
 *  - jamais le même mot allemand.
 */
export function pickDistractors(
  lib: Library, w: Word, n: number, r: Rng,
  label: (x: Word) => string | undefined,
  extra?: (x: Word) => boolean,
): Word[] {
  const chosen: Word[] = [];
  const usedLabels = new Set([norm(label(w) ?? '')]);
  const usedDe = new Set([norm(w.de)]);
  const sw = lib.senses.get(w.id)!;
  for (const tier of lib.pool(w)) {
    if (!tier.length) continue;
    for (let tries = 0; tries < 80 && chosen.length < n; tries++) {
      const x = tier[r.int(tier.length)];
      if (x.id === w.id) continue;
      const l = label(x);
      if (!l) continue;
      const nl = norm(l);
      if (!nl || usedLabels.has(nl) || usedDe.has(norm(x.de))) continue;
      if (sharesSense(sw, lib.senses.get(x.id)!)) continue;
      if (extra && !extra(x)) continue;
      chosen.push(x); usedLabels.add(nl); usedDe.add(norm(x.de));
    }
    if (chosen.length >= n) break;
  }
  return chosen.length >= n ? chosen : [];
}

function mcq(r: Rng, correct: Option, wrong: Option[]): { options: Option[]; answer: number } {
  const options = r.shuffle([correct, ...wrong]);
  return { options, answer: options.findIndex((o) => o.key === correct.key) };
}
const frLabel = (w: Word) => w.fr1 || w.fr[0];

// ---------------------------------------------------------------- 1. Image → mot
function imgToWord(lib: Library, w: Word, r: Rng): Question | null {
  const img = imgOf(w);
  if (!img) return null;
  const d = pickDistractors(lib, w, 3, r, (x) => x.de);
  if (!d.length) return null;
  return {
    uid: uid('imgToWord'), format: 'imgToWord', targets: [wKey(w)],
    instruction: 'Quel mot correspond à cette image ?',
    prompt: { img, imgCredit: credit(w) },
    ...mcq(r, { key: wKey(w), label: w.de }, d.map((x) => ({ key: wKey(x), label: x.de }))),
    explain: explainWord(w),
  };
}

// ---------------------------------------------------------------- 2. Mot → image
function wordToImg(lib: Library, w: Word, r: Rng): Question | null {
  const img = imgOf(w);
  if (!img) return null;
  const used = new Set([w.img?.id]);
  const d = pickDistractors(lib, w, 3, r, (x) => (imgOf(x) ? x.de : undefined), (x) => {
    if (used.has(x.img?.id)) return false;
    used.add(x.img?.id); return true;
  });
  if (!d.length) return null;
  return {
    uid: uid('wordToImg'), format: 'wordToImg', targets: [wKey(w)],
    instruction: 'Choisis l’image qui correspond au mot',
    prompt: { text: w.de, audio: w.de },
    ...mcq(r, { key: wKey(w), label: frLabel(w), img }, d.map((x) => ({ key: wKey(x), label: frLabel(x), img: imgOf(x)! }))),
    explain: explainWord(w),
  };
}

// ---------------------------------------------------------------- 3. DE ↔ FR
function translate(lib: Library, w: Word, r: Rng, dir?: 'deFr' | 'frDe'): Question | null {
  const way = dir ?? (r.next() < 0.6 ? 'deFr' : 'frDe');
  if (way === 'deFr') {
    const d = pickDistractors(lib, w, 3, r, frLabel);
    if (!d.length) return null;
    return {
      uid: uid('translate'), format: 'translate', targets: [wKey(w)],
      instruction: 'Que signifie ce mot ?',
      prompt: { text: w.de, sub: w.pos, audio: w.de },
      ...mcq(r, { key: wKey(w), label: frLabel(w) }, d.map((x) => ({ key: wKey(x), label: frLabel(x) }))),
      explain: explainWord(w),
    };
  }
  const d = pickDistractors(lib, w, 3, r, (x) => x.de);
  if (!d.length) return null;
  return {
    uid: uid('translate'), format: 'translate', targets: [wKey(w)],
    instruction: 'Comment dit-on en allemand ?',
    prompt: { text: w.fr.slice(0, 2).join(', ') },
    ...mcq(r, { key: wKey(w), label: w.de }, d.map((x) => ({ key: wKey(x), label: x.de }))),
    explain: explainWord(w),
  };
}

// ---------------------------------------------------------------- 4. Article
function article(_lib: Library, w: Word, r: Rng): Question | null {
  if (!isArticleNoun(w)) return null;
  const opts: Option[] = ['der', 'die', 'das'].map((a) => ({ key: a, label: a }));
  void r;
  return {
    uid: uid('article'), format: 'article', targets: [wKey(w)],
    instruction: 'Quel est l’article ?',
    prompt: { text: w.base, sub: frLabel(w), img: imgOf(w), imgCredit: credit(w), audio: undefined },
    options: opts, answer: opts.findIndex((o) => o.key === w.art),
    explain: explainWord(w),
  };
}

// ---------------------------------------------------------------- 5. Phrase à trous
function cloze(lib: Library, w: Word, r: Rng, typing = false): Question | null {
  const c = lib.cloze.get(w.id);
  if (!c) return null;
  const sentence = { before: c.before, after: c.after, fr: c.exFr };
  if (typing) {
    return {
      uid: uid('cloze'), format: 'cloze', targets: [wKey(w)],
      instruction: `Complète la phrase (indice : ${frLabel(w)})`,
      prompt: { sentence },
      accept: [c.token],
      explain: { title: w.de, text: w.fr.slice(0, 3).join(', '), ex: { de: c.before + c.token + c.after, fr: c.exFr } },
    };
  }
  const d = pickDistractors(lib, w, 3, r, (x) => lib.cloze.get(x.id)?.token);
  if (!d.length) return null;
  return {
    uid: uid('cloze'), format: 'cloze', targets: [wKey(w)],
    instruction: 'Complète la phrase',
    prompt: { sentence },
    ...mcq(r, { key: wKey(w), label: c.token }, d.map((x) => ({ key: wKey(x), label: lib.cloze.get(x.id)!.token }))),
    explain: { title: w.de, text: w.fr.slice(0, 3).join(', '), ex: { de: c.before + c.token + c.after, fr: c.exFr } },
  };
}

// ---------------------------------------------------------------- 6. Écoute → mot
function listen(lib: Library, w: Word, r: Rng): Question | null {
  // distracteurs proches à l'écrit : même initiale si possible
  const first = norm(w.base)[0];
  let d = pickDistractors(lib, w, 3, r, (x) => x.de, (x) => norm(x.base)[0] === first);
  if (!d.length) d = pickDistractors(lib, w, 3, r, (x) => x.de);
  if (!d.length) return null;
  return {
    uid: uid('listen'), format: 'listen', targets: [wKey(w)],
    instruction: 'Écoute et choisis le mot entendu',
    prompt: { audio: w.de },
    ...mcq(r, { key: wKey(w), label: w.de }, d.map((x) => ({ key: wKey(x), label: x.de }))),
    explain: explainWord(w),
  };
}

// ---------------------------------------------------------------- 7. Saisie
export function typingAccept(w: Word): string[] {
  const acc = new Set<string>([w.de]);
  const base = w.base.trim();
  if (w.kind === 'noun') {
    acc.add(base);
    if (w.art && !w.art.includes('/') && !w.art.includes(',')) acc.add(`${w.art} ${base}`);
  } else {
    acc.add(base);
    acc.add(w.de.replace(/\s*\(.*\)\s*/g, '').trim());
  }
  return [...acc].filter(Boolean);
}
function typing(_lib: Library, w: Word, r: Rng): Question | null {
  void r;
  if (/[()/,]/.test(w.base) || w.base.length < 2) return null;
  return {
    uid: uid('typing'), format: 'typing', targets: [wKey(w)],
    instruction: w.kind === 'noun' ? 'Écris le mot allemand (avec ou sans article)' : 'Écris le mot allemand',
    prompt: { text: w.fr.slice(0, 2).join(', '), sub: w.pos, img: imgOf(w), imgCredit: credit(w) },
    accept: typingAccept(w),
    explain: explainWord(w),
  };
}

// ---------------------------------------------------------------- 8. Paires (5 mots)
export function pairs(lib: Library, ws: Word[], r: Rng, withImages = false): Question | null {
  if (ws.length !== 5) return null;
  // libellés droits tous différents et sans sens partagé entre eux
  const labels = new Set<string>();
  for (let i = 0; i < ws.length; i++) {
    const l = norm(withImages ? String(ws[i].img?.id ?? '') : frLabel(ws[i]));
    if (!l || labels.has(l)) return null;
    labels.add(l);
    for (let j = 0; j < i; j++) if (sharesSense(lib.senses.get(ws[i].id)!, lib.senses.get(ws[j].id)!)) return null;
  }
  const left = ws.map((w) => ({ key: wKey(w), label: w.de }));
  const right = r.shuffle(ws.map((w) => ({ key: wKey(w), label: frLabel(w), img: withImages ? imgOf(w) : undefined })));
  return {
    uid: uid('pairs'), format: 'pairs', targets: ws.map(wKey),
    instruction: withImages ? 'Associe chaque mot à son image' : 'Associe chaque mot à sa traduction',
    prompt: {}, pairs: { left: r.shuffle(left), right },
    explain: { title: 'Paires', text: ws.map((w) => `${w.de} = ${frLabel(w)}`).join(' · ') },
  };
}

// ---------------------------------------------------------------- 9. Vrai / Faux
function trueFalse(lib: Library, w: Word, r: Rng): Question | null {
  const truth = r.next() < 0.5;
  let shown = frLabel(w);
  let shownImg: string | undefined;
  const useImg = !!imgOf(w) && r.next() < 0.4;
  if (!truth) {
    const d = pickDistractors(lib, w, 1, r, useImg ? (x) => (imgOf(x) && x.img?.id !== w.img?.id ? x.de : undefined) : frLabel);
    if (!d.length) return null;
    shown = frLabel(d[0]);
    shownImg = useImg ? imgOf(d[0]) : undefined;
  } else if (useImg) shownImg = imgOf(w);
  return {
    uid: uid('trueFalse'), format: 'trueFalse', targets: [wKey(w)],
    instruction: shownImg ? 'Cette image correspond-elle au mot ?' : 'Cette traduction est-elle juste ?',
    prompt: { text: w.de, sub: shownImg ? undefined : `= ${shown}`, img: shownImg, audio: w.de },
    truth,
    options: [{ key: 'v', label: 'Vrai' }, { key: 'f', label: 'Faux' }],
    answer: truth ? 0 : 1,
    explain: explainWord(w),
  };
}

// ---------------------------------------------------------------- 10. Expressions
function pickOthers<T>(r: Rng, arr: T[], n: number, ok: (x: T) => boolean): T[] {
  const out: T[] = [];
  for (let t = 0; t < 200 && out.length < n && arr.length; t++) {
    const x = arr[r.int(arr.length)];
    if (ok(x) && !out.includes(x)) out.push(x);
  }
  return out;
}
export function expressionQ(lib: Library, e: Expr, r: Rng): Question | null {
  const key = eKey(e);
  const ex: Example | undefined = e.ex[0];
  const p: PrepItem | undefined = lib.preps.find((x) => x.e.id === e.id);
  if (p) {
    const valid = lib.prepsByHead.get(norm(p.head)) ?? new Set([p.prep]);
    const wrong = r.shuffle(PREPS.filter((x) => !valid.has(x))).slice(0, 3);
    return {
      uid: uid('expression'), format: 'expression', targets: [key],
      instruction: 'Quelle préposition ?',
      prompt: { sentence: { before: `${p.head} `, after: ` (+ ${p.casus})`, fr: e.fr } },
      ...mcq(r, { key: p.prep, label: p.prep }, wrong.map((x) => ({ key: x, label: x }))),
      explain: explainExpr(e),
    };
  }
  const n: NvvItem | undefined = lib.nvv.find((x) => x.e.id === e.id);
  if (n) {
    const valid = lib.verbsByStem.get(norm(n.stem)) ?? new Set([n.verb]);
    const others = pickOthers(r, lib.nvv, 3, (x) => !valid.has(x.verb) && x.verb !== n.verb);
    const labels = new Set<string>();
    const wrong = others.filter((x) => (labels.has(x.verb) ? false : (labels.add(x.verb), true)));
    if (wrong.length < 3) return null;
    return {
      uid: uid('expression'), format: 'expression', targets: [key],
      instruction: 'Complète la Nomen-Verb-Verbindung',
      prompt: { sentence: { before: `${n.stem} `, after: '', fr: e.fr } },
      ...mcq(r, { key: n.verb, label: n.verb }, wrong.map((x) => ({ key: x.verb, label: x.verb }))),
      explain: explainExpr(e),
    };
  }
  // autres catégories : sens de l'expression
  const pool = lib.exprs.filter((x) => x.cat === e.cat && x.id !== e.id);
  const seen = new Set([norm(e.fr)]);
  const wrong = pickOthers(r, pool, 3, (x) => {
    const k = norm(x.fr);
    if (!k || seen.has(k)) return false;
    seen.add(k); return true;
  });
  if (wrong.length < 3) return null;
  void ex;
  return {
    uid: uid('expression'), format: 'expression', targets: [key],
    instruction: 'Que signifie cette expression ?',
    prompt: { text: e.de, audio: e.de },
    ...mcq(r, { key, label: e.fr }, wrong.map((x) => ({ key: eKey(x), label: x.fr }))),
    explain: explainExpr(e),
  };
}

// ---------------------------------------------------------------- 11. Verbes irréguliers
export function irregularQ(lib: Library, v: IrregItem, r: Rng): Question | null {
  const slot: 'prat' | 'part' = r.next() < 0.5 ? 'prat' : 'part';
  const correct = v[slot];
  const seen = new Set([norm(correct)]);
  const others = pickOthers(r, lib.irregular, 3, (x) => {
    const k = norm(x[slot]);
    if (seen.has(k)) return false;
    seen.add(k); return true;
  });
  if (others.length < 3) return null;
  return {
    uid: uid('irregular'), format: 'irregular', targets: [eKey(v.e)],
    instruction: slot === 'prat' ? 'Quel est le prétérit (Präteritum) ?' : 'Quel est le participe passé (Partizip II) ?',
    prompt: { text: v.inf, sub: v.e.fr, audio: v.inf },
    ...mcq(r, { key: correct, label: correct }, others.map((x) => ({ key: x[slot], label: x[slot] }))),
    explain: { title: `${v.inf} · ${v.prat} · ${v.aux ? v.aux + ' ' : ''}${v.part}`, text: v.e.fr, ex: v.e.ex[0] },
  };
}

/** Formats possibles pour un mot (selon les données disponibles) */
export function wordFormats(lib: Library, w: Word): Format[] {
  const f: Format[] = ['translate', 'listen', 'trueFalse'];
  if (imgOf(w)) f.push('imgToWord', 'wordToImg');
  if (isArticleNoun(w)) f.push('article');
  if (lib.cloze.has(w.id)) f.push('cloze');
  if (!/[()/,]/.test(w.base) && w.base.length >= 2) f.push('typing');
  return f;
}

export function wordQuestion(lib: Library, w: Word, f: Format, r: Rng, opts: { hard?: boolean } = {}): Question | null {
  switch (f) {
    case 'imgToWord': return imgToWord(lib, w, r);
    case 'wordToImg': return wordToImg(lib, w, r);
    case 'translate': return translate(lib, w, r);
    case 'article': return article(lib, w, r);
    case 'cloze': return cloze(lib, w, r, !!opts.hard && r.next() < 0.5);
    case 'listen': return listen(lib, w, r);
    case 'typing': return typing(lib, w, r);
    case 'trueFalse': return trueFalse(lib, w, r);
    default: return null;
  }
}
