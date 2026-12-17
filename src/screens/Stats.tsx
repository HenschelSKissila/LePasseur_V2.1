import { Flame, Trophy } from 'lucide-react';
import { imgOf } from '../engine/questions';
import { isLearned, isMastered } from '../engine/srs';
import { MASTERY_BADGES, STREAK_BADGES, today, useStore } from '../store';
import { DOMAINS, FORMATS, LEVELS, eKey, wKey } from '../types';
import { Header, ProgressBar } from '../ui';

export function Stats() {
  const { lib, state, progress } = useStore();
  const all = [...progress.values()];
  const mastered = all.filter(isMastered).length;
  const learned = all.filter(isLearned).length;
  const rank = Math.floor(Math.sqrt(state.xp / 100)) + 1;
  const rankLo = (rank - 1) ** 2 * 100, rankHi = rank ** 2 * 100;
  const withImg = lib.words.filter((w) => imgOf(w)).length;

  // calendrier d'activité : 12 dernières semaines
  const days: { d: string; n: number }[] = [];
  for (let i = 83; i >= 0; i--) { const dt = new Date(Date.now() - i * 86_400_000); const d = today(dt); days.push({ d, n: state.activity[d] ?? 0 }); }
  const shade = (n: number) => n === 0 ? 'bg-slate-200 dark:bg-slate-800' : n < 10 ? 'bg-brand-200' : n < 30 ? 'bg-brand-500' : 'bg-brand-700';

  return (
    <div className="space-y-4">
      <Header title="Progrès" />
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="card p-3"><div className="text-2xl font-extrabold">{learned}</div><div className="text-xs text-slate-500">vus</div></div>
        <div className="card p-3"><div className="text-2xl font-extrabold text-emerald-600">{mastered}</div><div className="text-xs text-slate-500">maîtrisés</div></div>
        <div className="card p-3"><div className="flex items-center justify-center gap-1 text-2xl font-extrabold text-orange-600"><Flame className="size-5" />{state.streak}</div><div className="text-xs text-slate-500">série (max {state.bestStreak})</div></div>
      </div>

      <div className="card p-4">
        <div className="mb-1 flex justify-between text-sm"><span className="font-bold"><Trophy className="mr-1 inline size-4 text-accent-500" />Rang {rank}</span><span className="text-slate-500">{state.xp.toLocaleString('fr-FR')} / {rankHi.toLocaleString('fr-FR')} XP</span></div>
        <ProgressBar value={((state.xp - rankLo) / (rankHi - rankLo)) * 100} />
      </div>

      <div className="card p-4">
        <h3 className="mb-3 font-bold">Activité (12 semaines)</h3>
        <div className="grid grid-flow-col grid-rows-7 gap-1" role="img" aria-label="Calendrier d'activité">
          {days.map((x) => <div key={x.d} title={`${x.d} : ${x.n}`} className={`aspect-square rounded-[3px] ${shade(x.n)}`} />)}
        </div>
      </div>

      {DOMAINS.map((d) => {
        const ws = lib.wordsFor(d.k, 'all');
        return (
          <div key={d.k} className="card p-4">
            <h3 className="mb-3 font-bold">{d.label} <span className="text-sm font-normal text-slate-500">· {ws.length} mots</span></h3>
            <div className="space-y-2">{LEVELS.map((l) => {
              const lw = ws.filter((w) => w.niv === l);
              if (!lw.length) return null;
              const m = lw.filter((w) => isMastered(progress.get(wKey(w)))).length;
              const s = lw.filter((w) => isLearned(progress.get(wKey(w)))).length;
              return (
                <div key={l} className="flex items-center gap-3 text-sm">
                  <span className="w-7 font-bold">{l}</span>
                  <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div className="absolute inset-y-0 left-0 bg-brand-200" style={{ width: `${(s / lw.length) * 100}%` }} />
                    <div className="absolute inset-y-0 left-0 bg-emerald-500" style={{ width: `${(m / lw.length) * 100}%` }} />
                  </div>
                  <span className="w-24 text-right tabular-nums text-slate-500">{m}/{lw.length}</span>
                </div>
              );
            })}</div>
          </div>
        );
      })}

      <div className="card p-4">
        <h3 className="mb-3 font-bold">Précision par format</h3>
        <div className="space-y-2.5">{FORMATS.map((f) => {
          const s = state.formatStats[f.k];
          const tot = (s?.ok ?? 0) + (s?.ko ?? 0);
          return (
            <div key={f.k} className="flex items-center gap-3 text-sm">
              <span className="w-36 shrink-0">{f.label}</span>
              <ProgressBar value={tot ? (s!.ok / tot) * 100 : 0} className="flex-1" />
              <span className="w-12 text-right tabular-nums text-slate-500">{tot ? `${Math.round((s!.ok / tot) * 100)}%` : '–'}</span>
            </div>
          );
        })}</div>
      </div>

      <div className="card p-4">
        <h3 className="mb-3 font-bold">Médailles</h3>
        <div className="grid grid-cols-5 gap-2 text-center text-[11px]">
          {[...MASTERY_BADGES, ...STREAK_BADGES].map((b) => {
            const on = state.badges.includes(b.id);
            return (
              <div key={b.id} className={`rounded-xl p-2 ${on ? 'bg-accent-400/20 text-slate-900 dark:text-white' : 'bg-slate-100 text-slate-400 dark:bg-slate-800'}`}>
                <div className="text-xl">{b.id.startsWith('m') ? (on ? '🏅' : '○') : (on ? '🔥' : '○')}</div>
                <div className="font-semibold">{b.name}</div><div>{b.id.startsWith('m') ? `${b.n} mots` : ''}</div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card p-4 text-sm text-slate-600 dark:text-slate-300">
        <h3 className="mb-2 font-bold">La base</h3>
        <p>{lib.words.length.toLocaleString('fr-FR')} mots uniques · {lib.exprs.length.toLocaleString('fr-FR')} expressions (comptées séparément)</p>
        <p>{withImg.toLocaleString('fr-FR')} mots illustrés ({Math.round((withImg / lib.words.length) * 100)} %) · {lib.irregular.length} verbes irréguliers</p>
        <p>Expressions apprises : {lib.exprs.filter((e) => isLearned(progress.get(eKey(e)))).length}</p>
      </div>
    </div>
  );
}
