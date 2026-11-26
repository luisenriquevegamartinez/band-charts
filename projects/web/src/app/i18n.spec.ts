import source from '../locale/messages.json';
import spanish from '../../public/i18n/messages.es.json';

/**
 * Runtime translations fail silently: a missing id shows the English text and
 * only logs a warning. These checks keep every locale complete and consistent.
 * Regenerate the source with `ng extract-i18n web --format json --output-path projects/web/src/locale`.
 */
const LOCALES: Record<string, { translations: Record<string, string> }> = { es: spanish };

/** `{$NAME}` placeholders plus ICU expression variables (`{VAR_PLURAL, ...}`, `{INTERPOLATION}`). */
function placeholders(message: string): string[] {
  const named = message.match(/\{\$[A-Z0-9_]+\}/g) ?? [];
  const icu = message.match(/\{(VAR_[A-Z0-9_]+|INTERPOLATION(?:_\d+)?)[,}]/g) ?? [];
  return [...named, ...icu.map((token) => token.slice(0, -1))].sort();
}

describe('translations', () => {
  const sourceIds = Object.keys(source.translations).sort();

  for (const [locale, file] of Object.entries(LOCALES)) {
    describe(locale, () => {
      it('has exactly the source ids', () => {
        expect(Object.keys(file.translations).sort()).toEqual(sourceIds);
      });

      it('keeps every placeholder of the source message', () => {
        const mismatches = sourceIds.filter(
          (id) => JSON.stringify(placeholders(file.translations[id] ?? '')) !== JSON.stringify(placeholders(source.translations[id as keyof typeof source.translations])),
        );
        expect(mismatches).toEqual([]);
      });

      it('has no empty translations', () => {
        expect(Object.entries(file.translations).filter(([, text]) => text.trim() === '').map(([id]) => id)).toEqual([]);
      });
    });
  }
});
