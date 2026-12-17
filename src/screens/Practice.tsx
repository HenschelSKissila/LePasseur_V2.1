import { useEffect, useRef, useState } from 'react';
import { AlarmClock, BookA, Dumbbell, Layers, MessageSquareQuote, RotateCcw, Shuffle } from 'lucide-react';
import { buildPractice } from '../engine/session';
import { randomSeed } from '../engine/util';
import { errorTargets, exprOrder, filterWords, studyOrder } from '../selection';
import { useStore } from '../store';
import { domainLabel, FORMATS, type Expr, type Format, type Question, type Word } from '../types';
import { Button, Empty, GermanWord, Header } from '../ui';
import { QuizRunner, type QResult } from './Quiz';

export type PracticeLaunch =
  | { mode: 'mixed' } | { mode: 'quick' } | { mode: 'errors' } | { mode: 'format'; format: Format }
  | { mode: 'expr'; cat?: string } | { mode: 'irregular' } | { mode: 'targets'; keys: string[]; title: string };

const QUICK_SECONDS = 120;

export function Practice({ launch, setImmersive }: { launch: PracticeLaunch | null; setImmersive: (b: boolean) => void }) {
  const store = useStore();
  const { lib, state, progress, answer, cats } = store;
  const [run, setRun] = useState<{ qs: Question[]; title: string; quick?: boolean } | null>(null);
  const [results, setResults] = useState<QResult[] | null>(null);
  const resRef = useRef<QResult[]>([]);
  const [left, setLeft] = useState(QUICK_SECONDS);
  const [msg, setMsg] = useState<string | null>(null);

  const startWith = (l: PracticeLaunch) => {
    const seed = randomSeed();
    const words = studyOrder(filterWords(lib, { dom: state.domain, sub: state.sub, level: state.level }), progress, seed);
    const exprs = exprOrder(lib.exprsFor('all', state.level), progress, seed);
    let qs: Question[] = [];
    let title = 'Session mixte';
    const hard = state.level >= 'C1';
    switch (l.mode) {
      case 'mixed': qs = buildPractice(lib, { words: words.slice(0, 80), exprs: exprs.slice(0, 20), count: 15, seed, hard }); break;
      case 'quick': qs = buildPractice(lib, { words: words.slice(0, 150), exprs: exprs.slice(0, 30), count: 40, seed, formats: ['translate', 'imgToWord', 'article', 'trueFalse', 'listen', 'wordToImg', 'expression'] }); title = 'Rapide · 2 min'; break;
      case 'errors': case 'targets': {
        const keys = l.mode === 'errors' ? errorTargets(progress) : l.keys;
        const ws = keys.map((k) => lib.word(k)).filter(Boolean) as Word[];
        const es = keys.map((k) => lib.expr(k)).filter(Boolean) as Expr[];
        qs = buildPractice(lib, { words: ws, exprs: es, count: Math.min(30, keys.length), seed });
        title = l.mode === 'errors' ? 'Mes erreurs' : l.title;
        break;
      }
      case 'format': {
        qs = l.format === 'expression' ? buildPractice(lib, { words: [], exprs: exprs.slice(0, 40), count: 15, seed, formats: ['expression'] })
          : l.format === 'irregular' ? buildPractice(lib, { words: [], exprs: lib.irregular.map((v) => v.e), count: 15, seed, formats: ['irregular'] })
            : buildPractice(lib, { words: words.slice(0, 300), count: 15, seed, formats: [l.format], hard });
        title = FORMATS.find((f) => f.k === l.format)!.label;
        break;
      }
      case 'expr': {
        const pool = exprOrder(lib.exprsFor('all', 'all', l.cat ? [l.cat] : undefined).filter((e) => e.cat !== 'unregel'), progress, seed);
        qs = buildPractice(lib, { words: [], exprs: pool.slice(0, 40), count: 15, seed, formats: ['expression'] });
        title = l.cat ? cats.find((c) => c.k === l.cat)?.label ?? 'Expressions' : 'Expressions';
        break;
      }
      case 'irregular': qs = buildPractice(lib, { words: [], exprs: lib.irregular.map((v) => v.e), count: 15, seed, formats: ['irregular'] }); title = 'Verbes irréguliers'; break;
    }
    if (!qs.length) { setMsg(l.mode === 'errors' ? 'Aucune erreur à revoir pour le moment 👍' : 'Pas assez de contenu pour cette sélection.'); return; }
    resRef.current = [];
    setResults(null); setMsg(null); setLeft(QUICK_SECONDS);
    setRun({ qs, title, quick: l.mode === 'quick' });
    setImmersive(true);
  };

  useEffect(() => { if (launch) startWith(launch); return () => setImmersive(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // minuterie du mode rapide
  useEffect(() => {
    if (!run?.quick || results) return;
    const id = setInterval(() => setLeft((s) => { if (s <= 1) { clearInterval(id); end(); return 0; } return s - 1; }), 1000);
    return () => clearInterval(id);
  }, [run, results]); // eslint-disable-line react-hooks/exhaustive-deps

  const end = () => { setResults(resRef.current.slice()); setImmersive(false); };
  const onResult = (r: QResult) => {
    resRef.current.push(r);
    const ko = r.targets.filter((t) => !r.okTargets.includes(t));
    if (r.okTargets.length) answer(r.okTargets, r.format, true);
    if (ko.length) answer(ko, r.format, false);
  };

  if (run && !results) {
    return (
      <div>
        {run.quick && <div className="mb-2 text-center text-sm font-bold tabular-nums text-accent-500"><AlarmClock className="mr-1 inline size-4" />{Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</div>}
        <QuizRunner questions={run.qs} title={run.title} onResult={onResult} onFinish={end} onQuit={() => (resRef.current.length ? end() : (setRun(null), setImmersive(false)))} />
      </div>
    );
  }

  if (results && run) {
    const okT = results.reduce((n, r) => n + r.okTargets.length, 0);
    const tot = results.reduce((n, r) => n + r.targets.length, 0);
    const pct = tot ? Math.round((okT / tot) * 100) : 0;
    const wrong = results.flatMap((r) => r.targets.filter((t) => !r.okTargets.includes(t)));
    return (
      <div className="space-y-4 pt-2">
        <div className="card p-6 text-center">
          <div className="text-5xl">{pct >= 80 ? '🏆' : pct >= 50 ? '💪' : '📚'}</div>
          <h2 className="mt-2 text-2xl font-extrabold">{pct} %</h2>
          <p className="text-slate-500">{okT} / {tot} bonnes réponses · {run.title}</p>
        </div>
        {wrong.length > 0 && (
          <div className="card p-4">
            <h3 className="mb-2 font-bold">À revoir</h3>
            <ul className="space-y-1.5 text-sm">
              {wrong.slice(0, 20).map((k) => { const x = lib.get(k)!; return <li key={k} className="flex justify-between gap-3"><GermanWord de={x.de} className="font-semibold" /><span className="text-right text-slate-500">{'fr1' in x ? x.fr1 : x.fr}</span></li>; })}
            </ul>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Button variant="ghost" onClick={() => { setRun(null); setResults(null); }}>Autres exercices</Button>
          <Button onClick={() => startWith(launch?.mode === 'targets' ? { mode: 'mixed' } : launch ?? { mode: 'mixed' })}>Nouvelle session</Button>
        </div>
      </div>
    );
  }

  const modes: { l: PracticeLaunch; title: string; desc: string; Icon: typeof Shuffle }[] = [
    { l: { mode: 'mixed' }, title: 'Mixte', desc: 'Les 11 formats alternés, révisions dues en priorité', Icon: Shuffle },
    { l: { mode: 'quick' }, title: 'Rapide · 2 min', desc: 'Un maximum de bonnes réponses en 2 minutes', Icon: AlarmClock },
    { l: { mode: 'errors' }, title: 'Mes erreurs', desc: 'Uniquement les mots ratés récemment', Icon: RotateCcw },
    { l: { mode: 'expr' }, title: 'Expressions', desc: 'Prépositions, Nomen-Verb-Verbindungen, Redewendungen…', Icon: MessageSquareQuote },
    { l: { mode: 'irregular' }, title: 'Verbes irréguliers', desc: 'Prétérit et participe passé', Icon: BookA },
  ];
  return (
    <div className="space-y-4">
      <Header title="Exercices" sub={`${domainLabel(state.domain, state.sub)} · ${state.level}`} />
      {msg && <Empty>{msg}</Empty>}
      <div className="grid gap-3">
        {modes.map((m) => (
          <button key={m.title} onClick={() => startWith(m.l)} className="card flex items-center gap-4 p-4 text-left ring-1 transition hover:ring-brand-400">
            <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600 dark:bg-slate-800 dark:text-brand-200"><m.Icon className="size-6" /></span>
            <span><span className="block font-bold">{m.title}</span><span className="text-sm text-slate-500">{m.desc}</span></span>
          </button>
        ))}
      </div>
      <h2 className="flex items-center gap-2 pt-2 text-sm font-bold uppercase tracking-wide text-slate-500"><Layers className="size-4" /> Par format</h2>
      <div className="grid grid-cols-2 gap-2">
        {FORMATS.map((f) => (
          <button key={f.k} onClick={() => startWith({ mode: 'format', format: f.k })} className="card flex items-center gap-2 px-3 py-3 text-left text-sm font-semibold ring-1 hover:ring-brand-400">
            <Dumbbell className="size-4 shrink-0 text-accent-500" />{f.label}
          </button>
        ))}
      </div>
      <h2 className="pt-2 text-sm font-bold uppercase tracking-wide text-slate-500">Expressions par catégorie</h2>
      <div className="flex flex-wrap gap-2">
        {cats.filter((c) => c.k !== 'unregel').map((c) => (
          <button key={c.k} onClick={() => startWith({ mode: 'expr', cat: c.k })} className="rounded-full bg-white px-3 py-1.5 text-sm font-medium ring-1 ring-slate-200 hover:ring-brand-400 dark:bg-slate-900 dark:ring-slate-700">{c.label}</button>
        ))}
      </div>
    </div>
  );
}
