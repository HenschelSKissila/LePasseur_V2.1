import { registerSW } from 'virtual:pwa-register';

/**
 * Mise à jour automatique :
 *  1. au lancement, le service worker est enregistré et une vérification est faite immédiatement ;
 *  2. une nouvelle version est téléchargée en arrière-plan puis activée seule (registerType: autoUpdate) ;
 *  3. la page se recharge sur la nouvelle version — la progression (IndexedDB) n'est jamais touchée ;
 *  4. vérification aussi au retour au premier plan (iPhone/Android) et toutes les heures.
 * Hors ligne, l'app démarre sur la version en cache.
 */
const FLAG = 'lp-updated';
let updateSW: ((reload?: boolean) => Promise<void>) | undefined;
let registration: ServiceWorkerRegistration | undefined;

export function initPWA() {
  if (!('serviceWorker' in navigator) || import.meta.env.DEV) return;
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (hadController) sessionStorage.setItem(FLAG, '1');
  });
  // l'ancienne V2 gardait tout dans ce cache : devenu inutile, on le libère
  void caches.delete('lp-deutsch-v2').catch(() => {});
  updateSW = registerSW({
    immediate: true,
    onRegisteredSW(_url, reg) {
      if (!reg) return;
      registration = reg;
      void reg.update();
      setInterval(() => { if (navigator.onLine) void reg.update(); }, 60 * 60 * 1000);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible' && navigator.onLine) void reg.update();
      });
    },
  });
}

/** Vrai si l'app vient d'être mise à jour (à afficher une fois) */
export function consumeUpdatedFlag(): boolean {
  const v = sessionStorage.getItem(FLAG) === '1';
  sessionStorage.removeItem(FLAG);
  return v;
}

/** Vérification manuelle depuis les réglages */
export async function checkForUpdate(): Promise<'ok' | 'offline' | 'unsupported'> {
  if (!navigator.onLine) return 'offline';
  if (!registration) return 'unsupported';
  await registration.update();
  if (registration.waiting || registration.installing) await updateSW?.(true);
  return 'ok';
}
