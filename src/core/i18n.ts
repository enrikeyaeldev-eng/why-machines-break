export type Lang = 'en' | 'es';
/** A bilingual string. */
export type L = { en: string; es: string };

const KEY = 'wmb.lang';
let lang: Lang = 'en';
const listeners = new Set<(l: Lang) => void>();

export function initI18n(): void {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(KEY);
  } catch {
    /* private mode */
  }
  if (stored === 'en' || stored === 'es') lang = stored;
  else lang = (navigator.language || 'en').toLowerCase().startsWith('es') ? 'es' : 'en';
  document.documentElement.lang = lang;
}

export function getLang(): Lang {
  return lang;
}

export function setLang(l: Lang): void {
  if (l === lang) return;
  lang = l;
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* ignore */
  }
  document.documentElement.lang = l;
  listeners.forEach((fn) => fn(l));
}

export function onLangChange(fn: (l: Lang) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

/** Translate a bilingual string (plain strings pass through). */
export function tr(x: L | string | undefined | null): string {
  if (x == null) return '';
  if (typeof x === 'string') return x;
  return x[lang] ?? x.en;
}

/** Shorthand constructor. */
export const l = (en: string, es: string): L => ({ en, es });

/** Locale-aware number formatting. */
export function num(v: number, digits = 0): string {
  if (!isFinite(v)) return '—';
  return v.toLocaleString(lang === 'es' ? 'es-ES' : 'en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
    useGrouping: Math.abs(v) >= 10000 || (lang === 'en' && Math.abs(v) >= 1000),
  });
}

/** Simple template fill: fmt('{a} of {b}', {a: 1, b: 2}). */
export function fmt(s: string, vars: Record<string, string | number>): string {
  return s.replace(/\{(\w+)\}/g, (_, k) => (k in vars ? String(vars[k]) : `{${k}}`));
}
