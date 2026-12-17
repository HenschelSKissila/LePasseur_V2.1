import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, ChevronRight, Lightbulb, X } from 'lucide-react';
import type { Option, Question, TargetKey } from '../types';
import { FORMATS } from '../types';
import { typingMatches } from '../engine/util';
import { speak } from '../speech';
import { useStore } from '../store';
import { Button, GermanWord, Picture, ProgressBar, SpeakButton } from '../ui';

export interface QResult { uid: string; format: Question['format']; targets: TargetKey[]; okTargets: TargetKey[]; ok: boolean }

interface Props {
  questions: Question[];
  title: string;
  mode?: 'practice' | 'test';
  startIndex?: number;
  onResult: (r: QResult) => void;
  onFinish: () => void;
  onQuit: () => void;
}

export function QuizRunner({ questions, title, mode = 'practice', startIndex = 0, onResult, onFinish, onQuit }: Props) {
  const [i, setI] = useState(startIndex);
  const [done, setDone] = useState<QResult | null>(null);
  const q = questions[i];
  const last = i >= questions.length - 1;

  const next = () => {
    setDone(null);
    if (last) onFinish(); else setI(i + 1);
  };
  const finish = (okTargets: TargetKey[]) => {
    if (done) return;
    const r: QResult = { uid: q.uid, format: q.format, targets: q.targets, okTargets, ok: okTargets.length === q.targets.length };
    setDone(r);
    onResult(r);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && done && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); next(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!q) return null;
  const fmt = FORMATS.find((f) => f.k === q.format)!;
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col">
      <div className="mb-3 flex items-center gap-3">
        <button onClick={onQuit} aria-label="Quitter" className="grid size-10 place-items-center rounded-full text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"><X className="size-5" /></button>
        <ProgressBar value={(i / questions.length) * 100} className="flex-1" />
        <span className="text-sm font-semibold tabular-nums text-slate-500">{i + 1}/{questions.length}</span>
      </div>
      <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-500">
        <span>{title}</span><span className="rounded-full bg-slate-200 px-2 py-0.5 normal-case tracking-normal dark:bg-slate-800">{fmt.label}</span>
      </div>
      <QuestionView key={q.uid} q={q} locked={!!done} onDone={finish} />
      {done && (
        <div className={`mt-4 animate-pop rounded-2xl p-4 ${done.ok ? 'bg-emerald-50 dark:bg-emerald-950/40' : 'bg-red-50 dark:bg-red-950/40'}`}>
          <div className={`mb-1 flex items-center gap-2 font-bold ${done.ok ? 'text-emerald-700 dark:text-emerald-300' : 'text-red-700 dark:text-red-300'}`}>
            {done.ok ? <Check className="size-5" /> : <X className="size-5" />}
            {done.ok ? 'Bonne réponse' : q.format === 'pairs' ? `${done.okTargets.length}/5 paires du premier coup` : 'Pas tout à fait'}
          </div>
          {(mode === 'practice' || !done.ok) && <Explain q={q} />}
          <Button className="mt-3 w-full" onClick={next} autoFocus>{last ? 'Voir le résultat' : 'Continuer'} <ChevronRight className="size-4" /></Button>
        </div>
      )}
    </div>
  );
}

function Explain({ q }: { q: Question }) {
  const e = q.explain;
  return (
    <div className="text-sm text-slate-700 dark:text-slate-300">
      <div className="flex items-start gap-2"><Lightbulb className="mt-0.5 size-4 shrink-0 text-accent-500" />
        <div><GermanWord de={e.title} className="font-semibold" />{e.text && <span> — {e.text}</span>}</div></div>
      {e.ex && <p className="mt-1.5 border-l-2 border-accent-400 pl-3 italic">{e.ex.de}<br /><span className="not-italic text-slate-500">{e.ex.fr}</span></p>}
    </div>
  );
}

function Prompt({ q }: { q: Question }) {
  const p = q.prompt;
  const { state } = useStore();
  // écoute : lecture automatique au démarrage
  useEffect(() => { if (q.format === 'listen' && p.audio) { const t = setTimeout(() => speak(p.audio!, state.voiceRate), 250); return () => clearTimeout(t); } }, [q.uid]);
  return (
    <div className="card mb-4 p-5 text-center">
      <p className="mb-3 text-sm font-medium text-slate-500 dark:text-slate-400">{q.instruction}</p>
      {p.img && <Picture src={p.img} alt="Illustration à identifier" credit={p.imgCredit} className="mx-auto mb-3 size-40 sm:size-48" />}
      {q.format === 'listen' && p.audio && (
        <button onClick={() => speak(p.audio!, state.voiceRate)} className="mx-auto mb-2 grid size-20 place-items-center rounded-full bg-brand-600 text-white shadow-lg hover:bg-brand-700" aria-label="Réécouter">
          <svg viewBox="0 0 24 24" className="size-9" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 5 6 9H2v6h4l5 4V5z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></svg>
        </button>
      )}
      {q.format === 'listen' && <p className="text-xs text-slate-400">Voix de synthèse · touche pour réécouter</p>}
      {p.text && q.format !== 'listen' && (
        <div className="flex items-center justify-center gap-3">
          <div className="text-3xl font-bold leading-tight">{q.format === 'article' ? <span>___ {p.text}</span> : <GermanWord de={p.text} />}</div>
          {p.audio && <SpeakButton text={p.audio} />}
        </div>
      )}
      {p.sub && <p className="mt-1 text-slate-500 dark:text-slate-400">{p.sub}</p>}
      {p.sentence && (
        <div>
          <p className="text-xl leading-relaxed font-medium">{p.sentence.before}<span className="mx-1 inline-block min-w-16 border-b-2 border-accent-500 text-accent-500">?</span>{p.sentence.after}</p>
          {p.sentence.fr && <p className="mt-2 text-sm text-slate-500">{p.sentence.fr}</p>}
        </div>
      )}
    </div>
  );
}

export function QuestionView({ q, locked, onDone }: { q: Question; locked: boolean; onDone: (okTargets: TargetKey[]) => void }) {
  return (
    <div>
      <Prompt q={q} />
      {q.pairs ? <Pairs q={q} locked={locked} onDone={onDone} />
        : q.accept ? <Typing q={q} locked={locked} onDone={onDone} />
          : <Choices q={q} locked={locked} onDone={onDone} />}
    </div>
  );
}

function Choices({ q, locked, onDone }: { q: Question; locked: boolean; onDone: (ok: TargetKey[]) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const opts = q.options ?? [];
  const pick = (k: number) => {
    if (locked || picked !== null) return;
    setPicked(k);
    onDone(k === q.answer ? q.targets : []);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { const n = Number(e.key); if (n >= 1 && n <= opts.length) pick(n - 1); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const state = (k: number) => picked === null ? 'idle' : k === q.answer ? 'ok' : k === picked ? 'ko' : 'dim';
  const cls = (s: string) => s === 'ok' ? 'ring-2 ring-emerald-500 bg-emerald-50 dark:bg-emerald-950/50' : s === 'ko' ? 'ring-2 ring-red-500 bg-red-50 dark:bg-red-950/50 animate-shake' : s === 'dim' ? 'opacity-50' : 'hover:ring-brand-500 active:scale-[.98]';

  if (q.format === 'wordToImg') {
    return (
      <div className="grid grid-cols-2 gap-3">
        {opts.map((o, k) => (
          <button key={o.key} onClick={() => pick(k)} aria-label={`Image ${k + 1}`} className={`card aspect-square p-2 transition ${cls(state(k))}`}>
            <Picture src={o.img} alt={picked !== null ? o.label : `Choix ${k + 1}`} className="size-full" />
            {picked !== null && <span className="sr-only">{o.label}</span>}
          </button>
        ))}
      </div>
    );
  }
  if (q.format === 'article') {
    return (
      <div className="grid grid-cols-3 gap-3">
        {opts.map((o, k) => (
          <button key={o.key} onClick={() => pick(k)} className={`card py-5 text-2xl font-extrabold transition art-${o.key} ${cls(state(k))}`}>{o.label}</button>
        ))}
      </div>
    );
  }
  return (
    <div className={`grid gap-2.5 ${q.format === 'trueFalse' ? 'grid-cols-2' : ''}`}>
      {opts.map((o: Option, k) => (
        <button key={o.key + k} onClick={() => pick(k)} className={`card flex items-center gap-3 px-4 py-3.5 text-left text-[17px] font-medium ring-1 transition ${cls(state(k))} ${q.format === 'trueFalse' ? 'justify-center text-lg font-bold' : ''}`}>
          {q.format !== 'trueFalse' && <span className="grid size-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-500 dark:bg-slate-800">{k + 1}</span>}
          <span className="flex-1">{/^(der|die|das) /.test(o.label) ? <GermanWord de={o.label} /> : o.label}</span>
          {state(k) === 'ok' && <Check className="size-5 text-emerald-600" />}
          {state(k) === 'ko' && <X className="size-5 text-red-600" />}
        </button>
      ))}
    </div>
  );
}

function Typing({ q, locked, onDone }: { q: Question; locked: boolean; onDone: (ok: TargetKey[]) => void }) {
  const [v, setV] = useState('');
  const [res, setRes] = useState<boolean | null>(null);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  const submit = () => {
    if (locked || res !== null || !v.trim()) return;
    const ok = typingMatches(v, q.accept!);
    setRes(ok);
    onDone(ok ? q.targets : []);
  };
  const ins = (c: string) => {
    const el = ref.current; if (!el || res !== null) return;
    const s = el.selectionStart ?? v.length, e = el.selectionEnd ?? v.length;
    const nv = v.slice(0, s) + c + v.slice(e);
    setV(nv);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + 1, s + 1); });
  };
  return (
    <div>
      <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="flex gap-2">
        <input ref={ref} value={v} onChange={(e) => setV(e.target.value)} disabled={res !== null} lang="de" autoCapitalize="off" autoCorrect="off" autoComplete="off" spellCheck={false}
          aria-label="Ta réponse en allemand" placeholder="Ta réponse…"
          className={`card min-w-0 flex-1 px-4 py-3.5 text-lg font-medium outline-none ring-1 focus:ring-2 focus:ring-brand-500 ${res === true ? 'ring-2 ring-emerald-500' : res === false ? 'ring-2 ring-red-500' : ''}`} />
        <Button type="submit" disabled={res !== null || !v.trim()}>Valider</Button>
      </form>
      <div className="mt-2 flex gap-2">
        {['ä', 'ö', 'ü', 'ß', 'Ä', 'Ö', 'Ü'].map((c) => (
          <button key={c} type="button" onClick={() => ins(c)} disabled={res !== null} className="card size-10 text-lg font-semibold ring-1 hover:ring-brand-500">{c}</button>
        ))}
      </div>
      {res === false && <p className="mt-3 text-sm">Réponse attendue : <b><GermanWord de={q.accept![q.accept!.length > 1 ? 0 : 0]} /></b></p>}
    </div>
  );
}

function Pairs({ q, locked, onDone }: { q: Question; locked: boolean; onDone: (ok: TargetKey[]) => void }) {
  const { left, right } = q.pairs!;
  const [sel, setSel] = useState<string | null>(null);
  const [matched, setMatched] = useState<Set<string>>(new Set());
  const [wrongKeys, setWrongKeys] = useState<Set<string>>(new Set());
  const [flash, setFlash] = useState<string | null>(null);
  const t0 = useMemo(() => Date.now(), []);
  const [secs, setSecs] = useState(0);
  useEffect(() => { const id = setInterval(() => setSecs(Math.round((Date.now() - t0) / 1000)), 1000); return () => clearInterval(id); }, [t0]);

  const tryMatch = (l: string, r: string) => {
    if (l === r) {
      const m = new Set(matched); m.add(l); setMatched(m); setSel(null);
      if (m.size === left.length) onDone(left.map((x) => x.key).filter((k) => !wrongKeys.has(k)));
    } else {
      const w = new Set(wrongKeys); w.add(l); w.add(r); setWrongKeys(w);
      setFlash(r); setTimeout(() => setFlash(null), 350); setSel(null);
    }
  };
  const col = (items: Option[], side: 'l' | 'r') => (
    <div className="grid gap-2">
      {items.map((o) => {
        const isM = matched.has(o.key);
        const isSel = side === 'l' && sel === o.key;
        return (
          <button key={o.key} disabled={isM || locked}
            onClick={() => { if (side === 'l') setSel(o.key); else if (sel) tryMatch(sel, o.key); }}
            className={`card min-h-14 px-3 py-2 text-[15px] font-medium ring-1 transition ${isM ? 'bg-emerald-50 opacity-60 ring-emerald-400 dark:bg-emerald-950/40' : isSel ? 'ring-2 ring-brand-500' : flash === o.key ? 'animate-shake ring-2 ring-red-500' : 'hover:ring-brand-400'}`}>
            {o.img ? <Picture src={o.img} alt={o.label} className="mx-auto size-14" /> : side === 'l' ? <GermanWord de={o.label} /> : o.label}
          </button>
        );
      })}
    </div>
  );
  return (
    <div>
      <p className="mb-2 text-center text-xs text-slate-500">Touche un mot allemand, puis sa traduction · {secs} s</p>
      <div className="grid grid-cols-2 gap-3">{col(left, 'l')}{col(right, 'r')}</div>
    </div>
  );
}
