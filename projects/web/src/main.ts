/// <reference types="@angular/localize" />

import { loadTranslations } from '@angular/localize';
import { resolveLocale } from './locale';

/**
 * Runtime i18n: one build, translations loaded before any app module is
 * imported. Module-level `$localize` strings (route titles, option lists) are
 * evaluated on import, so the app is loaded with a dynamic import afterwards.
 */
async function main(): Promise<void> {
  const locale = resolveLocale();
  document.documentElement.lang = locale;

  if (locale !== 'en') {
    try {
      const url = new URL(`i18n/messages.${locale}.json`, document.baseURI);
      const file = (await (await fetch(url)).json()) as { translations: Record<string, string> };
      loadTranslations(file.translations);
    } catch (error) {
      // Fall back to the English source text rather than failing to start.
      console.error('Could not load translations', error);
      document.documentElement.lang = 'en';
    }
  }

  const { bootstrap } = await import('./bootstrap');
  await bootstrap();
}

main().catch((error) => console.error(error));
