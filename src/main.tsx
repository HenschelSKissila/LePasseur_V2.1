import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { App } from './App';
import { initPWA } from './pwa';
import { StoreProvider } from './store';

initPWA();

function Splash({ err }: { err?: string }) {
  return (
    <div className="grid min-h-full place-items-center p-8 text-center">
      <div>
        <img src="/logo.svg" alt="LE PASSEUR Deutsch" className={`mx-auto size-20 rounded-2xl ${err ? '' : 'animate-pulse'}`} />
        {err ? (
          <>
            <p className="mt-4 font-bold">Impossible de charger le vocabulaire</p>
            <p className="mt-1 text-sm text-slate-500">Vérifie ta connexion pour le tout premier lancement, puis réessaie.</p>
            <p className="mt-1 text-xs text-slate-400">{err}</p>
            <button onClick={() => location.reload()} className="mt-4 rounded-2xl bg-brand-600 px-5 py-3 font-semibold text-white">Réessayer</button>
          </>
        ) : <p className="mt-4 text-sm text-slate-500">Chargement du vocabulaire…</p>}
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider fallback={(err) => <Splash err={err} />}>
      <App />
    </StoreProvider>
  </StrictMode>,
);
