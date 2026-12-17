import { Flame, Play, RotateCcw, Sparkles, Zap } from 'lucide-react';
import type { Tab } from '../App';
import { imgOf } from '../engine/questions';
import { isMastered } from '../engine/srs';
import { dueCount, wordOfDay } from '../selection';
import { today, useStore } from '../store';
import { DOMAINS, LEVELS, domainLabel, wKey, type DomainKey } from '../types';
import { Button, Chip, GermanWord, Picture, Ring, Segmented, SpeakButton } from '../ui';
import type { PracticeLaunch } from './Practice';
import { SubPicker } from './SubPicker';

export function Home({ go }: { go: (t: Tab, l?: PracticeLaunch) => void }) {
  const { lib, state, update, progress } = useStore();
  const dom = state.domain;
  const sub = state.sub;
  const doneToday = state.activity[today()] ?? 0;
  const pct = (doneToday / state.dailyGoal) * 100;
  const due = dueCount(lib, dom, progress, sub);
  const wod = wordOfDay(lib, dom, state.level, sub);
  const levelWords = lib.wordsFor(dom, state.level, sub);
  const mastered = levelWords.filter((w) => isMastered(progress.get(wKey(w)))).length;
  const levelsAvail = LEVELS.filter((l) => lib.wordsFor(dom, l, sub).length > 0);
  const hour = new Date().getHours();

  return (
    <div className="space-y-5">
      <section className="card flex items-center gap-5 p-5">
        <Ring pct={pct}>
          <div><div className="text-2xl font-extrabold tabular-nums">{doneToday}</div><div className="text-[11px] text-slate-500">/ {state.dailyGoal}</div></div>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="text-sm text-slate-500">{hour < 12 ? 'Guten Morgen' : hour < 18 ? 'Guten Tag' : 'Guten Abend'} 👋</p>
          <p className="text-lg font-bold leading-snug">{pct >= 100 ? 'Objectif du jour atteint !' : 'Objectif du jour'}</p>
          <div className="mt-1 flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 font-semibold text-orange-600"><Flame className="size-4" /> {state.streak} j</span>
            <span className="text-slate-500">{state.xp.toLocaleString('fr-FR')} XP</span>
          </div>
        </div>
      </section>

      <Button size="lg" className="w-full text-lg" onClick={() => go('practice', { mode: 'mixed' })}>
        <Play className="size-5 fill-current" /> {due > 0 ? `Continuer · ${due} à réviser` : 'Commencer une session'}
      </Button>

      <div className="grid grid-cols-2 gap-3">
        <Button variant="soft" onClick={() => go('learn')}><Sparkles className="size-4" /> Cartes</Button>
        <Button variant="soft" onClick={() => go('practice', { mode: 'quick' })}><Zap className="size-4" /> Rapide 2 min</Button>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-500">Domaine</h2>
        <Segmented<DomainKey> label="Domaine" value={dom} onChange={(k) => {
          const lv = LEVELS.find((l) => l === state.level && lib.wordsFor(k, l).length) ?? LEVELS.find((l) => lib.wordsFor(k, l).length) ?? 'A1';
          update({ domain: k, sub: 'all', level: lv });
        }} options={DOMAINS.map((d) => ({ k: d.k, label: d.short }))} />
        <SubPicker dom={dom} value={sub} onChange={(s) => {
          const lv = LEVELS.find((l) => l === state.level && lib.wordsFor(dom, l, s).length) ?? LEVELS.find((l) => lib.wordsFor(dom, l, s).length) ?? 'A1';
          update({ sub: s, level: lv });
        }} />
        <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="Niveau">
          {LEVELS.map((l) => (
            <Chip key={l} on={state.level === l} onClick={() => levelsAvail.includes(l) && update({ level: l })}
              title={levelsAvail.includes(l) ? `${lib.wordsFor(dom, l, sub).length} mots` : 'Aucun mot à ce niveau dans ce domaine'}>
              <span className={levelsAvail.includes(l) ? '' : 'opacity-40'}>{l}</span>
            </Chip>
          ))}
        </div>
        <p className="text-sm text-slate-500">{mastered} / {levelWords.length} mots maîtrisés en {state.level} · {domainLabel(dom, sub)}</p>
      </section>

      {wod && (
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between bg-brand-600 px-5 py-2.5 text-white">
            <span className="text-sm font-bold">Mot du jour</span><span className="text-xs opacity-80">{wod.niv} · {wod.pos}</span>
          </div>
          <div className="flex gap-4 p-5">
            {imgOf(wod) && <Picture src={imgOf(wod)} alt={wod.fr1} className="size-24 shrink-0" credit="ARASAAC" />}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <GermanWord de={wod.de} className="text-2xl font-bold" />
                <SpeakButton text={wod.de} className="shrink-0" />
              </div>
              <p className="text-slate-600 dark:text-slate-300">{wod.fr.slice(0, 3).join(', ')}</p>
              {wod.ex[0] && <p className="mt-2 text-sm italic text-slate-500">{wod.ex[0].de}</p>}
            </div>
          </div>
        </section>
      )}

      <Button variant="ghost" className="w-full" onClick={() => go('practice', { mode: 'errors' })}><RotateCcw className="size-4" /> Revoir mes erreurs</Button>
    </div>
  );
}
