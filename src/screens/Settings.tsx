import { useState } from 'react';
import { Cloud, Download, Info, RefreshCw, Upload } from 'lucide-react';
import { db } from '../db';
import { parseBackup } from '../migrate';
import { checkForUpdate } from '../pwa';
import { canSpeak, speak } from '../speech';
import { useStore } from '../store';
import { newSyncCode, syncNow } from '../sync';
import { Button, Header, Segmented } from '../ui';

export function Settings() {
  const store = useStore();
  const { lib, state, update, progress, replaceAll, resetAll, toast, version } = store;
  const [box, setBox] = useState('');
  const [code, setCode] = useState(state.syncCode ?? '');
  const [busy, setBusy] = useState(false);

  const doImport = async (text: string) => {
    try {
      const res = parseBackup(JSON.parse(text.trim()), lib);
      const merged = new Map(progress);
      for (const p of res.progress) { const old = merged.get(p.key); if (!old || old.box <= p.box) merged.set(p.key, p); }
      await replaceAll([...merged.values()], { ...res.state, xp: Math.max(state.xp, res.state.xp ?? 0), imported: res.kind });
      toast(`Import ${res.kind.toUpperCase()} : ${res.progress.length} fiches reprises ✓`);
      setBox('');
    } catch (e) { toast(e instanceof Error ? e.message : 'JSON invalide'); }
  };
  const exportData = async () => {
    const data = JSON.stringify({ v: 3, exportedAt: new Date().toISOString(), state, progress: await db.progress.toArray() });
    setBox(data);
    const blob = new Blob([data], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `lepasseur-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(a.href);
    toast('Sauvegarde exportée ✓');
  };
  const sync = async () => {
    if (!code.trim()) return;
    setBusy(true);
    try { const r = await syncNow(store, code.trim()); toast(r); } catch (e) { toast(e instanceof Error ? e.message : 'Synchronisation impossible'); }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <Header title="Réglages" />
      <section className="card space-y-4 p-4">
        <div><h3 className="mb-2 font-bold">Apparence</h3>
          <Segmented label="Thème" value={state.theme} onChange={(t) => update({ theme: t })} options={[{ k: 'auto', label: 'Auto' }, { k: 'light', label: 'Clair' }, { k: 'dark', label: 'Sombre' }]} /></div>
        <div><h3 className="mb-2 font-bold">Objectif quotidien</h3>
          <Segmented label="Objectif" value={String(state.dailyGoal)} onChange={(v) => update({ dailyGoal: Number(v) })} options={[10, 20, 30, 50, 100].map((n) => ({ k: String(n), label: String(n) }))} /></div>
        <div><h3 className="mb-2 font-bold">Voix allemande <span className="text-xs font-normal text-slate-500">(synthèse de l’appareil)</span></h3>
          <div className="flex items-center gap-3">
            <input type="range" min={0.6} max={1.2} step={0.1} value={state.voiceRate} onChange={(e) => update({ voiceRate: Number(e.target.value) })} className="flex-1 accent-brand-600" aria-label="Vitesse de la voix" />
            <Button size="sm" variant="soft" onClick={() => speak('Guten Tag! Wie geht es Ihnen?', state.voiceRate)} disabled={!canSpeak()}>Tester</Button>
          </div></div>
        <label className="flex items-center justify-between gap-3 font-semibold">Afficher les images
          <input type="checkbox" checked={state.showImages} onChange={(e) => update({ showImages: e.target.checked })} className="size-5 accent-brand-600" /></label>
      </section>

      <section className="card space-y-3 p-4">
        <h3 className="flex items-center gap-2 font-bold"><Cloud className="size-5" /> Synchronisation entre appareils</h3>
        <p className="text-sm text-slate-500">Un code secret relie ton téléphone et ton ordinateur. Garde-le pour toi : il suffit à retrouver ta progression.</p>
        <div className="flex gap-2">
          <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="Code de synchronisation" aria-label="Code de synchronisation" className="card min-w-0 flex-1 px-3 py-2.5 font-mono ring-1" />
          <Button size="sm" variant="ghost" onClick={() => setCode(newSyncCode())}>Nouveau</Button>
        </div>
        <Button className="w-full" onClick={sync} disabled={busy || code.trim().length < 10}><RefreshCw className={`size-4 ${busy ? 'animate-spin' : ''}`} /> Synchroniser</Button>
        {state.lastSync && <p className="text-xs text-slate-500">Dernière synchronisation : {new Date(state.lastSync).toLocaleString('fr-FR')}</p>}
      </section>

      <section className="card space-y-3 p-4">
        <h3 className="font-bold">Sauvegarde · import V1 / V2</h3>
        <p className="text-sm text-slate-500">Colle une sauvegarde V1 (<code>lp_a1_v1</code>), V2 (<code>lp_deutsch_v2</code>) ou V3, ou choisis un fichier. Les anciens identifiants sont convertis automatiquement.</p>
        <textarea value={box} onChange={(e) => setBox(e.target.value)} placeholder="Colle ici le JSON de sauvegarde…" aria-label="Sauvegarde JSON" className="card min-h-20 w-full p-3 font-mono text-xs ring-1" />
        <div className="grid grid-cols-3 gap-2">
          <Button size="sm" variant="ghost" onClick={exportData}><Download className="size-4" /> Exporter</Button>
          <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-2xl px-3 py-2 text-sm font-semibold ring-1 ring-slate-300 dark:ring-slate-700"><Upload className="size-4" /> Fichier
            <input type="file" accept="application/json,.json,.txt" className="hidden" onChange={async (e) => { const f = e.target.files?.[0]; if (f) await doImport(await f.text()); e.target.value = ''; }} /></label>
          <Button size="sm" onClick={() => doImport(box)} disabled={!box.trim()}>Importer</Button>
        </div>
      </section>

      <section className="card space-y-2 p-4 text-sm">
        <h3 className="flex items-center gap-2 font-bold"><Info className="size-5" /> Crédits et licences</h3>
        <p><b>Pictogrammes</b> : Sergio Palao, propriété du Gouvernement d’Aragon — <a className="text-brand-600 underline" href="https://arasaac.org" target="_blank" rel="noopener">ARASAAC</a>, licence <a className="text-brand-600 underline" href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.fr" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>. Usage personnel, non commercial.</p>
        <p><b>Icônes</b> : Lucide (ISC). <b>Voix</b> : synthèse vocale de l’appareil (pas un enregistrement natif).</p>
        <p><b>Vocabulaire et phrases</b> : base LE PASSEUR, phrases révisées en 2026.</p>
        <p><a className="text-brand-600 underline" href="/data/media-licenses.json" target="_blank" rel="noopener">Registre complet des médias et licences</a> ({lib.words.filter((w) => w.img).length} images).</p>
      </section>

      <section className="card space-y-3 p-4 text-sm">
        <h3 className="font-bold">À propos</h3>
        <p>LE PASSEUR Deutsch · version 3.0 · données du {new Date(version.version).toLocaleDateString('fr-FR')}</p>
        <p className="text-slate-500">{lib.words.length.toLocaleString('fr-FR')} mots · {lib.exprs.length.toLocaleString('fr-FR')} expressions · mise à jour automatique au lancement.</p>
        <Button size="sm" variant="soft" onClick={async () => { const r = await checkForUpdate(); toast(r === 'offline' ? 'Hors ligne : vérification impossible' : r === 'unsupported' ? 'Mises à jour gérées par le navigateur' : 'Application à jour ✓'); }}><RefreshCw className="size-4" /> Vérifier les mises à jour</Button>
        <p className="text-slate-500">Contact : <a className="underline" href="mailto:contact@lepasseur.de">contact@lepasseur.de</a> · <a className="underline" href="https://www.lepasseur.de" target="_blank" rel="noopener">lepasseur.de</a></p>
      </section>

      <section className="card space-y-2 p-4">
        <h3 className="font-bold">Réinitialiser</h3>
        <p className="text-sm text-slate-500">Efface la progression de cette version (V3) sur cet appareil. Exporte d’abord une sauvegarde si besoin.</p>
        <Button variant="danger" size="sm" onClick={async () => { if (confirm('Effacer toute la progression de cet appareil ? Cette action est définitive.')) { await resetAll(); toast('Progression réinitialisée'); } }}>Réinitialiser la progression</Button>
      </section>
    </div>
  );
}
