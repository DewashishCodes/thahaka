import { LOCALES, setLocale, type Locale } from '@thahaka/shared/strings';

const KEY = 'thahaka.locale';

/** Applies the saved language (English by default) before the first render. */
export function initLocale(): Locale {
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    /* storage blocked: English */
  }
  const l = (LOCALES.find((x) => x.id === saved)?.id ?? 'en') as Locale;
  setLocale(l);
  document.documentElement.lang = l === 'hi' ? 'hi' : 'en';
  return l;
}

/** Saves the language and reloads, so every screen and voice prompt switches together. */
export function changeLocale(l: Locale): void {
  try {
    localStorage.setItem(KEY, l);
  } catch {
    /* ignore */
  }
  window.location.reload();
}
