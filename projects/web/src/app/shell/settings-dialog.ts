import { Component, inject, model, signal } from '@angular/core';
import { Listbox, Option } from '@angular/aria/listbox';
import { ACCENTS, AccentId, Button, ChoiceOption, ColorSchemePreference, Dialog, Segmented, ThemePreferences } from '@band-charts/ui';
import { LocaleId, LOCALES, resolveLocale, switchLocale } from '../../locale';
import { NOTATION_OPTIONS } from '../shared/music-labels';
import { NotationPreferences } from '../shared/notation-preferences';

const SCHEMES: ChoiceOption<ColorSchemePreference>[] = [
  { value: 'system', label: $localize`:@@settings.theme.system:System` },
  { value: 'light', label: $localize`:@@settings.theme.light:Light` },
  { value: 'dark', label: $localize`:@@settings.theme.dark:Dark` },
];

/** App preferences: language, color scheme, accent color (closed palette) and chord notation. */
@Component({
  selector: 'bc-settings-dialog',
  imports: [Dialog, Segmented, Listbox, Option, Button],
  template: `
    <ui-dialog [heading]="heading" [(open)]="open">
      <div class="settings">
        <div>
          <ui-segmented [label]="languageLabel" [options]="languages" [value]="pendingLocale()" (valueChange)="pendingLocale.set($event)" />
          <p class="ui-hint" id="language-hint" i18n="@@settings.language.hint">Changing the language reloads the app. Your songs are kept.</p>
          @if (pendingLocale() !== locale) {
            <!-- Reloading is a change of context, so it needs an explicit action (WCAG 3.2.2). -->
            <button uiButton variant="accent" small type="button" class="apply" aria-describedby="language-hint" (click)="applyLocale()" i18n="@@settings.language.apply">Apply language</button>
          }
        </div>

        <ui-segmented [label]="themeLabel" [options]="schemes" [value]="theme.colorScheme()" (valueChange)="theme.colorScheme.set($event)" />

        <div>
          <span class="ui-label" id="accent-label" i18n="@@settings.accent.label">Accent color</span>
          <div
            ngListbox
            class="swatches"
            orientation="horizontal"
            selectionMode="follow"
            [wrap]="true"
            aria-labelledby="accent-label"
            [value]="[theme.accent()]"
            (valueChange)="setAccent($event)"
          >
            @for (accent of accents; track accent.id) {
              <div ngOption class="swatch" [value]="accent.id" [label]="accent.label">
                <span class="color" aria-hidden="true" [style.--light]="accent.light" [style.--dark]="accent.dark"></span>
                {{ accent.label }}
              </div>
            }
          </div>
          <p class="ui-hint" i18n="@@settings.accent.hint">Every accent is pre-checked for readable contrast in light and dark themes.</p>
        </div>

        <ui-segmented [label]="notationLabel" [options]="notations" [value]="notation.system()" (valueChange)="notation.system.set($event)" />
      </div>
      <button uiDialogActions uiButton variant="accent" type="button" (click)="open.set(false)" i18n="@@common.done">Done</button>
    </ui-dialog>
  `,
  styles: `
    .settings {
      display: grid;
      gap: var(--ui-space-6);
    }
    .apply {
      margin-block-start: var(--ui-space-2);
    }
    .swatches {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(7.5rem, 1fr));
      gap: var(--ui-space-2);
    }
    .swatch {
      display: flex;
      align-items: center;
      gap: var(--ui-space-2);
      min-block-size: var(--ui-target);
      padding: var(--ui-space-2) var(--ui-space-3);
      border: 1px solid var(--ui-hairline);
      border-radius: var(--ui-radius-sm);
      background: var(--ui-surface);
      box-shadow: var(--ui-elevation-1);
      font-weight: 600;
      cursor: pointer;
    }
    .swatch[aria-selected='true'] {
      border: 2px solid var(--ui-text);
      box-shadow: var(--ui-inset);
    }
    .swatch:focus-visible {
      outline: 3px solid var(--ui-accent);
      outline-offset: 2px;
    }
    .color {
      inline-size: 1.25rem;
      block-size: 1.25rem;
      border: 1px solid var(--ui-border);
      border-radius: 50%;
      background: light-dark(var(--light), var(--dark));
      forced-color-adjust: none;
    }
  `,
})
export class SettingsDialog {
  readonly open = model(false);

  protected readonly theme = inject(ThemePreferences);
  protected readonly notation = inject(NotationPreferences);
  protected readonly schemes = SCHEMES;
  protected readonly accents = ACCENTS;
  protected readonly notations = NOTATION_OPTIONS;
  protected readonly locale = resolveLocale();
  protected readonly pendingLocale = signal<LocaleId>(this.locale);
  /** Autonyms, each marked with its own language (WCAG 3.1.2). */
  protected readonly languages: ChoiceOption<LocaleId>[] = LOCALES.map((l) => ({ value: l.id, label: l.autonym, lang: l.id }));

  protected readonly heading = $localize`:@@settings.heading:Settings`;
  protected readonly languageLabel = $localize`:@@settings.language.label:Language`;
  protected readonly themeLabel = $localize`:@@settings.theme.label:Theme`;
  protected readonly notationLabel = $localize`:@@settings.notation.label:Chord notation`;

  protected setAccent(values: AccentId[]): void {
    if (values.length > 0) this.theme.accent.set(values[0]);
  }

  protected applyLocale(): void {
    switchLocale(this.pendingLocale());
  }
}
