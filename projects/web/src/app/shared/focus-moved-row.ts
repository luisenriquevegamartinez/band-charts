import { afterNextRender, Injector } from '@angular/core';

/**
 * Keeps keyboard focus on a row's move button after the row moved.
 * Moving a DOM node blurs whatever was focused inside it, which would drop
 * keyboard and screen-reader users back at the top of the page. If the button
 * that was used is now disabled (the row reached an end), the opposite one gets focus.
 *
 * Rows need `data-row-key`, and their buttons the classes `move-earlier` / `move-later`.
 */
export function focusMovedRow(host: HTMLElement, injector: Injector, key: string, direction: 'earlier' | 'later'): void {
  afterNextRender(
    () => {
      const row = host.querySelector<HTMLElement>(`[data-row-key="${CSS.escape(key)}"]`);
      const preferred = row?.querySelector<HTMLButtonElement>(`.move-${direction}`);
      const fallback = row?.querySelector<HTMLButtonElement>(`.move-${direction === 'earlier' ? 'later' : 'earlier'}`);
      const target = preferred && !preferred.disabled ? preferred : fallback;
      target?.focus();
    },
    { injector },
  );
}
