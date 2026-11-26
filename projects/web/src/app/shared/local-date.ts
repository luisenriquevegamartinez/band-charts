/**
 * Calendar dates stored as 'YYYY-MM-DD'. They are parsed as LOCAL dates:
 * `new Date('2026-11-28')` would be UTC midnight, which is still Friday in
 * the Americas.
 */
export function parseLocalDate(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** "Saturday, November 28, 2026" / "sábado, 28 de noviembre de 2026", in the page language. */
export function formatLocalDate(value: string, locale: string): string {
  const date = parseLocalDate(value);
  return date ? new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date) : '';
}
