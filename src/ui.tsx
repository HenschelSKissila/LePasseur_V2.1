import { useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { ImageOff, Volume2 } from 'lucide-react';
import { speak } from './speech';
import { useStore } from './store';

type BtnVariant = 'primary' | 'accent' | 'ghost' | 'soft' | 'danger';
const btnCls: Record<BtnVariant, string> = {
  primary: 'bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-900 shadow-sm',
  accent: 'bg-accent-500 text-slate-950 hover:bg-accent-400 shadow-sm',
  ghost: 'bg-transparent text-slate-700 ring-1 ring-slate-300 hover:bg-slate-100 dark:text-slate-200 dark:ring-slate-700 dark:hover:bg-slate-800',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-slate-800 dark:text-brand-200 dark:hover:bg-slate-700',
  danger: 'bg-red-600 text-white hover:bg-red-700',
};
export function Button({ variant = 'primary', className = '', size = 'md', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg' }) {
  const s = size === 'sm' ? 'px-3 py-2 text-sm' : size === 'lg' ? 'px-5 py-4 text-base' : 'px-4 py-3 text-[15px]';
  return <button {...p} className={`inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition disabled:opacity-40 ${s} ${btnCls[variant]} ${className}`} />;
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { k: T; label: ReactNode }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800">
      {options.map((o) => (
        <button key={o.k} role="radio" aria-checked={value === o.k} onClick={() => onChange(o.k)}
          className={`flex-1 rounded-xl px-2 py-2 text-sm font-semibold transition ${value === o.k ? 'bg-white text-brand-700 shadow-sm dark:bg-slate-950 dark:text-white' : 'text-slate-600 dark:text-slate-400'}`}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ on, children, onClick, title }: { on?: boolean; children: ReactNode; onClick?: () => void; title?: string }) {
  return (
    <button onClick={onClick} title={title} aria-pressed={on}
      className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${on ? 'bg-brand-600 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-700'}`}>
      {children}
    </button>
  );
}

export function Ring({ pct, size = 96, stroke = 10, children }: { pct: number; size?: number; stroke?: number; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct));
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} className="fill-none stroke-slate-200 dark:stroke-slate-800" />
        <circle cx={size / 2} cy={size / 2} r={r} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - p / 100)}
          className="fill-none stroke-accent-500 transition-[stroke-dashoffset] duration-700" />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

/** Mot allemand avec article coloré (der bleu / die rouge / das vert) */
export function GermanWord({ de, art, className = '' }: { de: string; art?: string; className?: string }) {
  const m = de.match(/^(der|die|das)\s+(.*)$/);
  const a = m?.[1] ?? (art && ['der', 'die', 'das'].includes(art) ? art : undefined);
  if (m) return <span className={className}><span className={`art-${m[1]} font-bold`}>{m[1]}</span> {m[2]}</span>;
  return <span className={className}>{a && !de.startsWith(a) ? <span className={`art-${a}`}>{de}</span> : de}</span>;
}

export function SpeakButton({ text, className = '', label = 'Écouter' }: { text: string; className?: string; label?: string }) {
  const { state } = useStore();
  return (
    <button onClick={(e) => { e.stopPropagation(); speak(text, state.voiceRate); }} aria-label={`${label} : ${text}`} title="Voix de synthèse allemande"
      className={`inline-grid size-11 place-items-center rounded-full bg-brand-50 text-brand-700 hover:bg-brand-100 dark:bg-slate-800 dark:text-brand-200 ${className}`}>
      <Volume2 className="size-5" />
    </button>
  );
}

export function Picture({ src, alt, credit, className = '' }: { src?: string; alt: string; credit?: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  const { state } = useStore();
  if (!src || !state.showImages) return null;
  if (failed) return (
    <div className={`grid place-items-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800 ${className}`}>
      <ImageOff className="size-8" aria-label="Image indisponible hors ligne" />
    </div>
  );
  return (
    <figure className={`relative overflow-hidden rounded-2xl bg-white ${className}`}>
      <img src={src} alt={alt} loading="lazy" decoding="async" onError={() => setFailed(true)} className="size-full object-contain p-2" />
      {credit && <figcaption className="absolute right-1.5 bottom-1 text-[9px] text-slate-400">{credit.includes('ARASAAC') ? '© ARASAAC' : 'Commons'}</figcaption>}
    </figure>
  );
}

export function Header({ title, sub, right }: { title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function ProgressBar({ value, className = '' }: { value: number; className?: string }) {
  return (
    <div className={`h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 ${className}`} role="progressbar" aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full bg-accent-500 transition-[width] duration-500" style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="card p-6 text-center text-slate-500 dark:text-slate-400">{children}</div>;
}
