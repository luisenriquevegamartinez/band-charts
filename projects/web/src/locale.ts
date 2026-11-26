/** Languages the app ships with. English is the source language. */
export const LOCALES = [
  { id: 'en', autonym: 'English' },
  { id: 'es', autonym: 'Español' },
] as const;

export type LocaleId = (typeof LOCALES)[number]['id'];

const STORAGE_KEY = 'locale';

function isLocale(value: string | null | undefined): value is LocaleId {
  return LOCALES.some((locale) => locale.id === value);
}

/** Saved choice first, then the browser language, then English. */
export function resolveLocale(): LocaleId {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (isLocale(saved)) return saved;
  } catch {
    // Storage blocked: use the browser language.
  }
  const browser = navigator.language?.slice(0, 2).toLowerCase();
  return isLocale(browser) ? browser : 'en';
}

/** Saves the choice and reloads, since translations are applied at startup. */
export function switchLocale(locale: LocaleId): void {
  try {
    localStorage.setItem(STORAGE_KEY, locale);
  } catch {
    // Without storage the choice cannot survive the reload.
    return;
  }
  location.reload();
}
