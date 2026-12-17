import { useEffect, useMemo, useState } from 'react';
import { ChevronRight, Repeat, Search, X } from 'lucide-react';
import { imgOf } from '../engine/questions';
import { isMastered, type Grade } from '../engine/srs';
import { norm } from '../engine/util';
import { exprOrder, filterWords, studyOrder } from '../selection';
import { useStore } from '../store';
import { domainLabel, eKey, LEVELS, wKey, type Expr, type Kind, type Level, type Word } from '../types';
import { Button, Chip, Empty, GermanWord, Header, Picture, ProgressBar, Segmented, SpeakButton } from '../ui';

type Item = { t: 'w'; w: Word } | { t: 'e'; e: Expr };
const KINDS: { k: Kind | 'all'; label: string }[] = [
  { k: 'all', label: 'Tout' }, { k: 'noun', label: 'Noms' }, { k: 'verb', label: 'Verbes' }, { k: 'adj', label: 'Adjectifs' }, { k: 'adv', label: 'Adverbes' },
];

export function Learn({ setImmersive }: { setImmersive: (b: boolean) => void }) {
  const { lib, cats, state, update, progress } = useStore();
  const [view, setView] = useState<'cards' | 'lexicon'>('cards');
  const [track, setTrack] = useState<'w' | 'e'>('w');
  const [kind, setKind] = useState<Kind | 'all'>('all');
  const [withImg, setWithImg] = useState(false);
  const [cat, setCat] = useState('all');
  const [session, setSession] = useState<Item[] | null>(null);

  const words = useMemo(() => filterWords(lib, { dom: state.domain, sub: state.sub, level: state.level, kinds: kind === 'all' ? undefined : [kind], withImage: withImg }), [lib, state.domain, state.sub, state.level, kind, withImg]);
  const exprs = useMemo(() => lib.exprsFor('all', state.level, cat === 'all' ? undefined : [cat]), [lib, state.level, cat]);

  const start = () => {
    const items: Item[] = track === 'w'
      ? studyOrder(words, progress).slice(0, state.batch).map((w) => ({ t: 'w', w }))
      : exprOrder(exprs, progress).slice(0, state.batch).map((e) => ({ t: 'e', e }));
    if (!items.length) return;
    setSession(items); setImmersive(true);
  };
  const stop = () => { setSession(null); setImmersive(false); };
  useEffect(() => () => setImmersive(false), [setImmersive]);

  if (session) return <CardSession items={session} onEnd={stop} />;

  const learned = (track === 'w' ? words.map(wKey) : exprs.map(eKey)).filter((k) => isMastered(progress.get(k))).length;
  const total = track === 'w' ? words.length : exprs.length;

  return (
    <div className="space-y-4">
      <Header title="Apprendre" sub={`${domainLabel(state.domain, state.sub)} · ${state.level}`} />
      <Segmented label="Vue" value={view} onChange={setView} options={[{ k: 'cards', label: 'Cartes' }, { k: 'lexicon', label: 'Lexique' }]} />
      {view === 'lexicon' ? <Lexicon /> : (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {LEVELS.map((l) => <Chip key={l} on={state.level === l} onClick={() => update({ level: l as Level })}>{l}</Chip>)}
          </div>
          <Segmented label="Contenu" value={track} onChange={setTrack} options={[{ k: 'w', label: 'Mots' }, { k: 'e', label: 'Expressions' }]} />
          {track === 'w' ? (
            <div className="space-y-2">
              <div className="flex gap-2 overflow-x-auto pb-1">{KINDS.map((k) => <Chip key={k.k} on={kind === k.k} onClick={() => setKind(k.k)}>{k.label}</Chip>)}</div>
              <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={withImg} onChange={(e) => setWithImg(e.target.checked)} className="size-4 accent-brand-600" /> Uniquement les mots illustrés</label>
            </div>
          ) : (
            <select value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Catégorie d'expressions" className="card w-full px-4 py-3 ring-1">
              <option value="all">Toutes les catégories</option>
              {cats.map((c) => <option key={c.k} value={c.k}>{c.label}</option>)}
            </select>
          )}
          <div className="card p-4">
            <div className="mb-2 flex justify-between text-sm"><span className="font-semibold">{total} {track === 'w' ? 'mots' : 'expressions'}</span><span className="text-slate-500">{learned} maîtrisés</span></div>
            <ProgressBar value={total ? (learned / total) * 100 : 0} />
          </div>
          <div>
            <p className="mb-2 text-sm font-semibold text-slate-500">Taille de la session</p>
            <Segmented label="Taille" value={String(state.batch)} onChange={(v) => update({ batch: Number(v) })} options={[10, 20, 30, 50].map((n) => ({ k: String(n), label: String(n) }))} />
          </div>
          <Button size="lg" className="w-full" onClick={start} disabled={!total}>Commencer {Math.min(state.batch, total)} cartes <ChevronRight className="size-4" /></Button>
          {!total && <Empty>Aucun contenu pour ces filtres. Change de niveau ou de domaine.</Empty>}
        </>
      )}
    </div>
  );
}

function CardSession({ items, onEnd }: { items: Item[]; onEnd: () => void }) {
  const { answer } = useStore();
  const [i, setI] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [exIdx, setExIdx] = useState(0);
  const [stats, setStats] = useState({ ok: 0, ko: 0 });
  const it = items[i];

  const rate = (g: Grade) => {
    if (!it) return;
    answer([it.t === 'w' ? wKey(it.w) : eKey(it.e)], 'card', g > 0, g);
    setStats((s) => ({ ok: s.ok + (g > 0 ? 1 : 0), ko: s.ko + (g === 0 ? 1 : 0) }));
    setFlipped(false); setExIdx(0); setI(i + 1);
  };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ') { e.preventDefault(); setFlipped((f) => !f); }
      if (flipped && ['1', '2', '3', '4'].includes(e.key)) rate((Number(e.key) - 1) as Grade);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!it) return (
    <div className="space-y-4 pt-8 text-center">
      <div className="text-5xl">🎉</div>
      <h2 className="text-2xl font-extrabold">Session terminée</h2>
      <p className="text-slate-500">{items.length} cartes revues · {stats.ok} sues · {stats.ko} à revoir</p>
      <p className="text-sm text-slate-500">Chaque carte reviendra au bon moment (révision espacée).</p>
      <Button className="w-full" onClick={onEnd}>Terminer</Button>
    </div>
  );

  const de = it.t === 'w' ? it.w.de : it.e.de;
  const ex = it.t === 'w' ? it.w.ex : it.e.ex;
  const img = it.t === 'w' ? imgOf(it.w) : undefined;
  const fr = it.t === 'w' ? it.w.fr.slice(0, 5).join(', ') : it.e.fr;
  const sub = it.t === 'w' ? it.w.pos : 'Expression';
  const curEx = ex[exIdx % Math.max(1, ex.length)];
  const highlight = (s: string) => {
    if (it.t !== 'w') return s;
    const base = it.w.base.replace(/^sich\s+/, '').toLowerCase();
    const stem = base.slice(0, Math.max(3, base.length - 2));
    return s.split(/(\s+)/).map((tok, k) => (tok.toLowerCase().includes(stem) ? <mark key={k} className="rounded bg-accent-400/30 px-0.5 text-inherit">{tok}</mark> : tok));
  };

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center gap-3">
        <button onClick={onEnd} aria-label="Quitter" className="grid size-10 place-items-center rounded-full text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-800"><X className="size-5" /></button>
        <ProgressBar value={(i / items.length) * 100} className="flex-1" />
        <span className="text-sm font-semibold tabular-nums text-slate-500">{i + 1}/{items.length}</span>
      </div>
      <div className="flip">
        <div className={`flip-inner relative grid ${flipped ? 'flipped' : ''}`}>
          <button onClick={() => setFlipped(true)} aria-label="Retourner la carte" className="flip-face card col-start-1 row-start-1 flex min-h-[22rem] flex-col items-center justify-center gap-3 p-6 text-center">
            {img && <Picture src={img} alt="" className="size-40" credit="ARASAAC" />}
            <GermanWord de={de} className="text-3xl font-extrabold leading-tight" />
            <span className="text-sm text-slate-500">{sub}</span>
            <span className="mt-2 text-xs text-slate-400">Touche pour voir la réponse</span>
          </button>
          <div className="flip-face flip-back card col-start-1 row-start-1 flex min-h-[22rem] flex-col gap-3 p-6" aria-hidden={!flipped}>
            <div className="flex items-start justify-between gap-3">
              <div><GermanWord de={de} className="text-2xl font-extrabold" /><p className="text-sm text-slate-500">{sub}</p></div>
              <SpeakButton text={de} />
            </div>
            <p className="text-xl font-semibold text-brand-700 dark:text-brand-200">{fr}</p>
            {curEx && (
              <div className="rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[17px] leading-relaxed">{highlight(curEx.de)}</p>
                  <SpeakButton text={curEx.de} label="Écouter la phrase" className="size-9 shrink-0" />
                </div>
                <p className="mt-1 text-sm text-slate-500">{curEx.fr}</p>
                {ex.length > 1 && <button onClick={() => setExIdx(exIdx + 1)} className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 dark:text-brand-200"><Repeat className="size-3.5" /> Autre exemple ({(exIdx % ex.length) + 1}/{ex.length})</button>}
              </div>
            )}
          </div>
        </div>
      </div>
      {flipped ? (
        <div className="mt-4 grid grid-cols-4 gap-2">
          {([['À revoir', 'bg-red-600'], ['Difficile', 'bg-orange-500'], ['Bien', 'bg-brand-600'], ['Facile', 'bg-emerald-600']] as const).map(([l, c], g) => (
            <button key={l} onClick={() => rate(g as Grade)} className={`rounded-2xl px-1 py-3 text-sm font-bold text-white shadow-sm active:scale-95 ${c}`}>{l}<span className="block text-[10px] font-medium opacity-80">touche {g + 1}</span></button>
          ))}
        </div>
      ) : <Button variant="accent" size="lg" className="mt-4 w-full" onClick={() => setFlipped(true)}>Voir la réponse</Button>}
    </div>
  );
}

function Lexicon() {
  const { lib, state, progress } = useStore();
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Word | null>(null);
  const results = useMemo(() => {
    const n = norm(q);
    const pool = lib.wordsFor(state.domain, 'all', state.sub);
    if (!n) return pool.filter((w) => w.niv === state.level).slice(0, 60);
    return pool.filter((w) => norm(w.de).includes(n) || w.fr.some((f) => norm(f).includes(n))).slice(0, 80);
  }, [q, lib, state.domain, state.sub, state.level]);

  return (
    <div className="space-y-3">
      <label className="card flex items-center gap-2 px-4 ring-1">
        <Search className="size-5 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher en allemand ou en français…" aria-label="Rechercher" className="min-w-0 flex-1 bg-transparent py-3.5 outline-none" />
      </label>
      <ul className="card divide-y divide-slate-100 dark:divide-slate-800">
        {results.map((w) => (
          <li key={w.id}>
            <button onClick={() => setOpen(w)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/50">
              {imgOf(w) ? <img src={imgOf(w)} alt="" loading="lazy" className="size-9 rounded-lg bg-white object-contain" /> : <span className="size-9" />}
              <span className="min-w-0 flex-1"><GermanWord de={w.de} className="font-semibold" /><span className="block truncate text-sm text-slate-500">{w.fr.slice(0, 3).join(', ')}</span></span>
              <span className="text-xs font-semibold text-slate-400">{w.niv}</span>
              {isMastered(progress.get(wKey(w))) && <span className="size-2 rounded-full bg-emerald-500" title="Maîtrisé" />}
            </button>
          </li>
        ))}
        {!results.length && <li className="p-6 text-center text-slate-500">Aucun résultat</li>}
      </ul>
      {open && (
        <div role="dialog" aria-modal className="fixed inset-0 z-50 grid place-items-end bg-black/40 sm:place-items-center" onClick={() => setOpen(null)}>
          <div className="card max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-b-none p-6 sm:rounded-b-[var(--radius-card)]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div><GermanWord de={open.de} className="text-2xl font-extrabold" /><p className="text-sm text-slate-500">{open.pos} · {open.levels.join(', ')}</p></div>
              <div className="flex gap-2"><SpeakButton text={open.de} /><button onClick={() => setOpen(null)} aria-label="Fermer" className="grid size-11 place-items-center rounded-full bg-slate-100 dark:bg-slate-800"><X className="size-5" /></button></div>
            </div>
            {imgOf(open) && <Picture src={imgOf(open)} alt={open.fr1} credit="ARASAAC" className="mx-auto my-3 size-40" />}
            <p className="mt-2 text-lg font-semibold text-brand-700 dark:text-brand-200">{open.fr.join(', ')}</p>
            <div className="mt-3 space-y-2">{open.ex.map((e, k) => <div key={k} className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60"><p>{e.de}</p><p className="text-sm text-slate-500">{e.fr}</p></div>)}</div>
          </div>
        </div>
      )}
    </div>
  );
}
