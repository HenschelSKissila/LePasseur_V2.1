/** Générateur pseudo-aléatoire à graine (mulberry32) : tests reproductibles par identifiant de tentative. */
export function rng(seed: number) {
  let a = seed >>> 0;
  const next = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    int: (n: number) => Math.floor(next() * n),
    pick<T>(arr: readonly T[]): T { return arr[Math.floor(next() * arr.length)]; },
    shuffle<T>(arr: readonly T[]): T[] {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; }
      return a2;
    },
  };
}
export type Rng = ReturnType<typeof rng>;

export const randomSeed = () => (Math.random() * 2 ** 31) >>> 0;

/** Normalisation pour comparer deux libellés (anti-doublon des options) */
export function norm(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)/g, ' ')
    .replace(/^(der|die|das|der\/die|le|la|les|l'|un|une|se|s')\s+/g, '')
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9ß' ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Ensemble des sens d'un mot, normalisés (pour l'anti-synonyme) */
export function senseSet(fr: string[]): Set<string> {
  const s = new Set<string>();
  for (const f of fr) {
    const n = norm(f);
    if (n) s.add(n);
  }
  return s;
}
export function sharesSense(a: Set<string>, b: Set<string>): boolean {
  for (const x of a) if (b.has(x)) return true;
  return false;
}

/** Comparaison d'une saisie : tolère majuscules, espaces, ae/oe/ue/ss pour ä/ö/ü/ß (variantes documentées) */
export function typingKey(s: string): string {
  return s
    .trim()
    .toLowerCase()
    .replace(/[.!?,;:]+$/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
}
export function typingMatches(input: string, accept: string[]): boolean {
  const k = typingKey(input);
  if (!k) return false;
  return accept.some((a) => typingKey(a) === k);
}

export function escapeRe(s: string) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

export const arasaacUrl = (id: number, size: 300 | 500 = 300) => `https://static.arasaac.org/pictograms/${id}/${id}_${size}.png`;
