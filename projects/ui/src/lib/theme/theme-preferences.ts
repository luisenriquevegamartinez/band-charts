import { DOCUMENT, effect, inject, Service, signal } from '@angular/core';

export type ColorSchemePreference = 'system' | 'light' | 'dark';

export type AccentId = 'indigo' | 'teal' | 'coral' | 'amber' | 'violet' | 'green';

/** Closed accent palette. Every pair was checked for WCAG AA against the neumorphic surfaces. */
export const ACCENTS: readonly { readonly id: AccentId; readonly label: string; readonly light: string; readonly dark: string }[] = [
  { id: 'indigo', label: $localize`:@@ui.accent.indigo:Indigo`, light: '#3b4bc0', dark: '#a3afff' },
  { id: 'teal', label: $localize`:@@ui.accent.teal:Teal`, light: '#00655f', dark: '#5fd4c6' },
  { id: 'coral', label: $localize`:@@ui.accent.coral:Coral`, light: '#a5341b', dark: '#ff9f86' },
  { id: 'amber', label: $localize`:@@ui.accent.amber:Amber`, light: '#845400', dark: '#f2c14e' },
  { id: 'violet', label: $localize`:@@ui.accent.violet:Violet`, light: '#6c3cb4', dark: '#cdabff' },
  { id: 'green', label: $localize`:@@ui.accent.green:Green`, light: '#256a2a', dark: '#8edb8e' },
];

const SCHEME_KEY = 'color-scheme';
const ACCENT_KEY = 'accent';

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Storage blocked: the theme still applies for this session.
  }
}

function toScheme(value: string | null): ColorSchemePreference {
  return value === 'light' || value === 'dark' ? value : 'system';
}

function toAccent(value: string | null): AccentId {
  return ACCENTS.some((accent) => accent.id === value) ? (value as AccentId) : 'indigo';
}

/**
 * Light/dark/system preference and accent color. The scheme is applied through
 * `<meta name="color-scheme">`, which the stylesheet maps to `color-scheme`, so
 * CSS keeps working (following the system) even if this code never runs.
 */
@Service()
export class ThemePreferences {
  private readonly document = inject(DOCUMENT);

  readonly colorScheme = signal<ColorSchemePreference>(toScheme(read(SCHEME_KEY)));
  readonly accent = signal<AccentId>(toAccent(read(ACCENT_KEY)));

  constructor() {
    effect(() => {
      const scheme = this.colorScheme();
      write(SCHEME_KEY, scheme === 'system' ? null : scheme);
      const meta = this.document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
      if (meta) meta.content = scheme === 'system' ? 'light dark' : scheme;
    });

    effect(() => {
      const accent = this.accent();
      write(ACCENT_KEY, accent);
      this.document.documentElement.dataset['accent'] = accent;
    });

    // Keep several open tabs in sync.
    this.document.defaultView?.addEventListener('storage', (event) => {
      if (event.key === SCHEME_KEY) this.colorScheme.set(toScheme(event.newValue));
      if (event.key === ACCENT_KEY) this.accent.set(toAccent(event.newValue));
    });
  }
}
