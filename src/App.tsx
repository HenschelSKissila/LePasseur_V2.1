import { useEffect, useState } from 'react';
import { BarChart3, BookOpen, Dumbbell, Home as HomeIcon, Settings as SettingsIcon, Target } from 'lucide-react';
import { consumeUpdatedFlag } from './pwa';
import { useStore } from './store';
import { Home } from './screens/Home';
import { Learn } from './screens/Learn';
import { Practice, type PracticeLaunch } from './screens/Practice';
import { LevelTest } from './screens/LevelTest';
import { Stats } from './screens/Stats';
import { Settings } from './screens/Settings';

export type Tab = 'home' | 'learn' | 'practice' | 'test' | 'stats' | 'settings';
const NAV: { k: Tab; label: string; Icon: typeof HomeIcon }[] = [
  { k: 'home', label: 'Accueil', Icon: HomeIcon },
  { k: 'learn', label: 'Apprendre', Icon: BookOpen },
  { k: 'practice', label: 'Exercices', Icon: Dumbbell },
  { k: 'test', label: 'Test', Icon: Target },
  { k: 'stats', label: 'Progrès', Icon: BarChart3 },
];

export function App() {
  const { toast } = useStore();
  const initial = (): Tab => {
    const go = new URLSearchParams(location.search).get('go');
    return go === 'learn' ? 'learn' : go === 'quick' ? 'practice' : 'home';
  };
  const [tab, setTab] = useState<Tab>(initial);
  const [launch, setLaunch] = useState<PracticeLaunch | null>(() => (new URLSearchParams(location.search).get('go') === 'quick' ? { mode: 'quick' } : null));
  const [immersive, setImmersive] = useState(false); // masque la barre pendant une session

  useEffect(() => { if (consumeUpdatedFlag()) toast('Application mise à jour ✓'); }, [toast]);
  useEffect(() => { window.scrollTo(0, 0); }, [tab]);

  const go = (t: Tab, l?: PracticeLaunch) => { setLaunch(l ?? null); setTab(t); };

  return (
    <div className="flex min-h-full flex-col">
      {!immersive && (
        <header className="safe-top sticky top-0 z-30 border-b border-slate-200/70 bg-slate-50/85 backdrop-blur dark:border-white/5 dark:bg-[#0B1220]/85">
          <div className="safe-x mx-auto flex h-14 max-w-xl items-center justify-between px-4">
            <button onClick={() => go('home')} className="flex min-w-0 items-center gap-2.5" aria-label="Accueil">
              <img src="/logo.svg" alt="" className="size-9 shrink-0 rounded-xl" />
              <span className="truncate text-[17px] font-extrabold tracking-tight">LE PASSEUR <span className="text-[#D9081C] dark:text-red-400">Deutsch</span></span>
            </button>
            <button onClick={() => go('settings')} aria-label="Réglages" className={`-mr-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 ${tab === 'settings' ? 'text-brand-600' : 'text-slate-500'}`}>
              <SettingsIcon className="size-[22px]" />
            </button>
          </div>
        </header>
      )}
      <main className={`safe-x mx-auto w-full max-w-xl flex-1 px-4 ${immersive ? 'pt-4 pb-8 safe-top' : 'pt-4 pb-28'}`}>
        {tab === 'home' && <Home go={go} />}
        {tab === 'learn' && <Learn setImmersive={setImmersive} />}
        {tab === 'practice' && <Practice key={JSON.stringify(launch)} launch={launch} setImmersive={setImmersive} />}
        {tab === 'test' && <LevelTest setImmersive={setImmersive} go={go} />}
        {tab === 'stats' && <Stats />}
        {tab === 'settings' && <Settings />}
      </main>
      {!immersive && (
        <nav aria-label="Navigation principale" className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur dark:border-white/10 dark:bg-slate-950/95">
          <div className="safe-x mx-auto grid max-w-xl grid-cols-5">
            {NAV.map(({ k, label, Icon }) => (
              <button key={k} onClick={() => go(k)} aria-current={tab === k ? 'page' : undefined}
                className={`flex min-w-0 flex-col items-center gap-1 pt-2 pb-1.5 text-[11px] leading-none font-semibold transition ${tab === k ? 'text-brand-600 dark:text-accent-400' : 'text-slate-500'}`}>
                <span className={`grid h-8 w-14 place-items-center rounded-full transition ${tab === k ? 'bg-brand-50 dark:bg-slate-800' : ''}`}><Icon className="size-[22px]" strokeWidth={tab === k ? 2.4 : 2} /></span>
                <span className="max-w-full truncate">{label}</span>
              </button>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}
