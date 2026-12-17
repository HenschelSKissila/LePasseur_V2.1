import { useEffect, useMemo, useState } from 'react';
import { Award, Clock, Pause, Play, RotateCcw } from 'lucide-react';
import type { Tab } from '../App';
import { db } from '../db';
import { buildLevelTest, countTargets } from '../engine/session';
import { randomSeed } from '../engine/util';
import { useStore } from '../store';
import { DOMAINS, domainLabel, FORMATS, LEVELS, type DomainKey, type Level, type Question, type TestRun } from '../types';
import { Button, Chip, GermanWord, Header, ProgressBar, Ring, Segmented } from '../ui';
import type { PracticeLaunch } from './Practice';
import { QuizRunner, type QResult } from './Quiz';
import { SubPicker } from './SubPicker';

export function verdict(pct: number) {
  if (pct >= 85) return { label: 'Palier bien maîtrisé', color: 'text-emerald-600' };
  if (pct >= 75) return { label: 'Palier validé dans l’application', color: 'text-emerald-600' };
  if (pct >= 60) return { label: 'Connaissances partielles — révision ciblée', color: 'text-amber-600' };
  return { label: 'Palier non maîtrisé — reprise conseillée', color: 'text-red-600' };
}

export function LevelTest({ setImmersive, go }: { setImmersive: (b: boolean) => void; go: (t: Tab, l?: PracticeLaunch) => void }) {
  const { lib, state, toast } = useStore();
  const [dom, setDom] = useState<DomainKey>(state.domain);
  const [sub, setSub] = useState<string>(state.sub);
  const [level, setLevel] = useState<Level>(state.level);
  const [kind, setKind] = useState<'full' | 'mini'>('full');
  const [history, setHistory] = useState<TestRun[]>([]);
  const [run, setRun] = useState<{ t: TestRun; qs: Question[] } | null>(null);
  const [report, setReport] = useState<TestRun | null>(null);

  // anciens tests « pflege » → Medizin › Pflege
  const refresh = async () => setHistory((await db.tests.orderBy('startedAt').reverse().toArray()).map((h) => ((h.dom as string) === 'pflege' ? { ...h, dom: 'medizin', sub: 'pflege' } : h)));
  useEffect(() => { void refresh(); return () => setImmersive(false); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const sb = dom === 'medizin' ? sub : 'all';
  const levels = LEVELS.filter((l) => lib.wordsFor(dom, l, sb).length >= 20);
  const lvl = levels.includes(level) ? level : levels[0];
  const unfinished = history.find((h) => !h.finishedAt && h.dom === dom && (h.sub ?? 'all') === sb && h.level === lvl && h.kind === kind);

  const open = (t: TestRun) => {
    const qs = buildLevelTest(lib, t.dom, t.level, t.kind, t.seed, new Set(t.avoid ?? []), t.sub);
    if (!t.planned) { t.planned = countTargets(qs); void db.tests.put({ ...t }); }
    setRun({ t, qs }); setImmersive(true);
  };
  const start = async () => {
    if (!lvl) return;
    const t: TestRun = { id: `t${Date.now()}`, dom, ...(sb !== 'all' ? { sub: sb } : {}), level: lvl, kind, seed: randomSeed(), startedAt: Date.now(), results: [], questionUids: [], index: 0 };
    t.avoid = [...avoidFor(history, t)];
    await db.tests.put(t);
    open(t);
  };

  const onResult = (r: QResult) => {
    if (!run) return;
    const t = run.t;
    t.results.push({ uid: r.uid, format: r.format, targets: r.targets, ok: r.ok, answered: true, okTargets: r.okTargets });
    t.index = t.results.length;
    void db.tests.put({ ...t });
  };
  const finish = async () => {
    if (!run) return;
    const t = { ...run.t, finishedAt: Date.now() };
    await db.tests.put(t);
    setRun(null); setImmersive(false); setReport(t); void refresh();
  };
  const pause = () => { setRun(null); setImmersive(false); void refresh(); toast('Test en pause — reprends quand tu veux'); };

  if (run) {
    return <QuizRunner questions={run.qs} startIndex={Math.min(run.t.index, run.qs.length - 1)} mode="test"
      title={`Test ${run.t.level} · ${domainLabel(run.t.dom, run.t.sub)}`} onResult={onResult} onFinish={finish} onQuit={pause} />;
  }
  if (report) return <Report t={report} history={history} onClose={() => setReport(null)} onReview={(keys) => go('practice', { mode: 'targets', keys, title: `Erreurs du test ${report.level}` })} />;

  return (
    <div className="space-y-4">
      <Header title="Test de vocabulaire" sub="Évaluation interne du vocabulaire de l’application — pas une certification officielle" />
      <Segmented label="Domaine" value={dom} onChange={(d) => { setDom(d); setSub('all'); }} options={DOMAINS.map((d) => ({ k: d.k, label: d.short }))} />
      <SubPicker dom={dom} value={sb} onChange={setSub} />
      <div className="flex gap-2 overflow-x-auto pb-1">{LEVELS.map((l) => <Chip key={l} on={lvl === l} onClick={() => levels.includes(l) && setLevel(l)}><span className={levels.includes(l) ? '' : 'opacity-40'}>{l}</span></Chip>)}</div>
      <div className="grid grid-cols-2 gap-3">
        {([['full', 'Test complet', '≈ 100 mots · 11 formats · 25–40 min'], ['mini', 'Mini-test', '20 questions · entraînement rapide']] as const).map(([k, t, d]) => (
          <button key={k} onClick={() => setKind(k)} aria-pressed={kind === k} className={`card p-4 text-left ring-1 transition ${kind === k ? 'ring-2 ring-brand-500' : ''}`}>
            <span className="block font-bold">{t}</span><span className="text-xs text-slate-500">{d}</span>
          </button>
        ))}
      </div>
      {unfinished ? (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="ghost" onClick={async () => { await db.tests.delete(unfinished.id); await refresh(); }}>Abandonner</Button>
          <Button onClick={() => open(unfinished)}><Play className="size-4" /> Reprendre ({unfinished.results.length} faits)</Button>
        </div>
      ) : <Button size="lg" className="w-full" onClick={start} disabled={!lvl}><Play className="size-4" /> Commencer le test {lvl}</Button>}
      <p className="flex items-center gap-2 text-xs text-slate-500"><Pause className="size-3.5" /> Le test est sauvegardé à chaque réponse : tu peux le quitter et le reprendre.</p>

      <h2 className="pt-2 text-sm font-bold uppercase tracking-wide text-slate-500">Derniers résultats</h2>
      <div className="space-y-2">
        {history.filter((h) => h.finishedAt).slice(0, 8).map((h) => {
          const s = score(h);
          return (
            <button key={h.id} onClick={() => setReport(h)} className="card flex w-full items-center gap-3 p-3 text-left ring-1 hover:ring-brand-400">
              <span className="grid size-11 place-items-center rounded-xl bg-brand-50 font-extrabold text-brand-700 dark:bg-slate-800 dark:text-brand-200">{h.level}</span>
              <span className="flex-1"><span className="block text-sm font-semibold">{domainLabel(h.dom, h.sub)} · {h.kind === 'full' ? 'complet' : 'mini'}</span><span className="text-xs text-slate-500">{new Date(h.startedAt).toLocaleDateString('fr-FR')}</span></span>
              <span className={`font-extrabold ${verdict(s.pct).color}`}>{s.pct} %</span>
            </button>
          );
        })}
        {!history.some((h) => h.finishedAt) && <p className="text-sm text-slate-500">Aucun test terminé pour l’instant.</p>}
      </div>
    </div>
  );
}

/** Mots des 2 dernières tentatives du même palier : évités en priorité pour renouveler le test */
function avoidFor(history: TestRun[], t: TestRun) {
  const prev = history.filter((h) => h.id !== t.id && h.dom === t.dom && (h.sub ?? 'all') === (t.sub ?? 'all') && h.level === t.level).slice(0, 2);
  return new Set(prev.flatMap((h) => h.results.flatMap((r) => r.targets)));
}

type R = TestRun['results'][number] & { okTargets?: string[] };
export function score(t: TestRun) {
  const rs = t.results as R[];
  const tot = rs.reduce((n, r) => n + r.targets.length, 0);
  const ok = rs.reduce((n, r) => n + (r.okTargets ? r.okTargets.length : r.ok ? r.targets.length : 0), 0);
  return { tot, ok, pct: tot ? Math.round((ok / tot) * 100) : 0 };
}

function Report({ t, history, onClose, onReview }: { t: TestRun; history: TestRun[]; onClose: () => void; onReview: (keys: string[]) => void }) {
  const { lib } = useStore();
  const s = score(t);
  const v = verdict(s.pct);
  const planned = useMemo(() => t.planned ?? countTargets(buildLevelTest(lib, t.dom, t.level, t.kind, t.seed, new Set(), t.sub)), [lib, t]);
  const rs = t.results as R[];
  const byFormat = FORMATS.map((f) => {
    const xs = rs.filter((r) => r.format === f.k);
    const tot = xs.reduce((n, r) => n + r.targets.length, 0);
    const ok = xs.reduce((n, r) => n + (r.okTargets ? r.okTargets.length : r.ok ? r.targets.length : 0), 0);
    return { f, tot, ok };
  }).filter((x) => x.tot);
  const cat = (k: string) => { const w = lib.word(k); return w ? ({ noun: 'Noms', verb: 'Verbes', adj: 'Adjectifs', adv: 'Adverbes' } as Record<string, string>)[w.kind] ?? 'Autres mots' : 'Expressions'; };
  const byCat = new Map<string, { ok: number; tot: number }>();
  const wrong: string[] = [];
  for (const r of rs) for (const k of r.targets) {
    const good = r.okTargets ? r.okTargets.includes(k) : r.ok;
    const c = byCat.get(cat(k)) ?? { ok: 0, tot: 0 };
    c.tot++; if (good) c.ok++; else wrong.push(k);
    byCat.set(cat(k), c);
  }
  const prev = history.find((h) => h.id !== t.id && h.finishedAt && h.dom === t.dom && (h.sub ?? 'all') === (t.sub ?? 'all') && h.level === t.level && h.kind === t.kind && h.startedAt < t.startedAt);
  const mins = t.finishedAt ? Math.max(1, Math.round((t.finishedAt - t.startedAt) / 60000)) : 0;

  return (
    <div className="space-y-4">
      <Header title={`Résultat · ${t.level}`} sub={`${domainLabel(t.dom, t.sub, true)} · test ${t.kind === 'full' ? 'complet' : 'mini'}`} />
      <div className="card flex items-center gap-5 p-5">
        <Ring pct={s.pct} size={110}><div><div className="text-3xl font-extrabold">{s.pct}%</div></div></Ring>
        <div className="space-y-1 text-sm">
          <p className={`text-base font-bold ${v.color}`}><Award className="mr-1 inline size-4" />{v.label}</p>
          <p>{s.ok} correctes · {s.tot - s.ok} incorrectes · {Math.max(0, planned - s.tot)} non répondues</p>
          <p className="text-slate-500"><Clock className="mr-1 inline size-3.5" />{mins} min{prev ? ` · tentative précédente : ${score(prev).pct} %` : ''}</p>
          <p className="text-xs text-slate-400">« Vocabulaire {t.level} de l’application » — pas un certificat CECR.</p>
        </div>
      </div>
      <div className="card p-4">
        <h3 className="mb-3 font-bold">Par format</h3>
        <div className="space-y-2.5">{byFormat.map(({ f, ok, tot }) => (
          <div key={f.k}><div className="mb-1 flex justify-between text-sm"><span>{f.label}</span><span className="tabular-nums text-slate-500">{ok}/{tot}</span></div><ProgressBar value={(ok / tot) * 100} /></div>
        ))}</div>
      </div>
      <div className="card p-4">
        <h3 className="mb-3 font-bold">Par catégorie</h3>
        <div className="grid grid-cols-2 gap-2 text-sm">{[...byCat].map(([k, c]) => <div key={k} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><b>{Math.round((c.ok / c.tot) * 100)} %</b> <span className="text-slate-500">{k} ({c.ok}/{c.tot})</span></div>)}</div>
      </div>
      {wrong.length > 0 && (
        <div className="card p-4">
          <h3 className="mb-2 font-bold">Mots à revoir ({wrong.length})</h3>
          <ul className="max-h-64 space-y-1.5 overflow-y-auto text-sm">{wrong.map((k) => { const x = lib.get(k); return x ? <li key={k} className="flex justify-between gap-3"><GermanWord de={x.de} className="font-semibold" /><span className="text-right text-slate-500">{'fr1' in x ? x.fr1 : x.fr}</span></li> : null; })}</ul>
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Button variant="ghost" onClick={onClose}>Retour</Button>
        <Button onClick={() => onReview(wrong)} disabled={!wrong.length}><RotateCcw className="size-4" /> Réviser mes erreurs</Button>
      </div>
    </div>
  );
}
