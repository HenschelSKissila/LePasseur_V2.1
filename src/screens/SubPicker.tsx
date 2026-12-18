import { useStore } from '../store';
import { SUBDOMAINS, domainLabel, type DomainKey } from '../types';

/** Choix du sous-domaine (affiché seulement pour un domaine qui en a, ex. Medizin › Pflege, Technik › Elektrotechnik) */
export function SubPicker({ dom, value, onChange }: { dom: DomainKey; value: string; onChange: (sub: string) => void }) {
  const { lib } = useStore();
  const subs = lib.subdomainsOf(dom);
  if (dom === 'general' || subs.length < 2) return null;
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-bold uppercase tracking-wide text-slate-500">Sous-domaine</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Sous-domaine"
        className="card w-full px-4 py-3 font-semibold ring-1">
        <option value="all">Tout {domainLabel(dom)} ({lib.wordsFor(dom).length} mots)</option>
        {subs.map((s) => <option key={s.k} value={s.k}>{SUBDOMAINS[s.k] ?? s.k} ({s.n})</option>)}
      </select>
    </label>
  );
}
