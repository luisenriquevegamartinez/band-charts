import { booleanAttribute, Component, input } from '@angular/core';

export type ButtonVariant = 'raised' | 'accent' | 'flat';

/**
 * Neumorphic button applied to a native <button> or <a>, so keyboard and
 * screen-reader behavior stays native. Use `aria-pressed` for toggles: the
 * pressed state gets an accent fill, never just an inset shadow.
 */
@Component({
  selector: 'button[uiButton], a[uiButton]',
  template: '<ng-content />',
  styles: `
    :host {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--ui-space-2);
      min-block-size: var(--ui-target);
      min-inline-size: var(--ui-target);
      padding: var(--ui-space-2) var(--ui-space-4);
      border: 1px solid var(--ui-hairline);
      border-radius: var(--ui-pill);
      background: var(--ui-surface);
      box-shadow: var(--ui-elevation-1);
      color: var(--ui-text);
      font: inherit;
      font-weight: 600;
      line-height: 1.2;
      text-decoration: none;
      cursor: pointer;
      user-select: none;
      -webkit-tap-highlight-color: transparent;
      transition:
        box-shadow 0.15s ease,
        background-color 0.15s ease,
        color 0.15s ease;
    }
    :host(:hover) {
      background: var(--ui-raised);
    }
    :host(:active),
    :host([aria-pressed='true']),
    :host([aria-expanded='true']) {
      box-shadow: var(--ui-inset);
    }
    :host([aria-pressed='true']) {
      border-color: var(--ui-accent);
      background: var(--ui-accent);
      color: var(--ui-on-accent);
    }
    :host(.accent) {
      border-color: var(--ui-accent);
      background: var(--ui-accent);
      color: var(--ui-on-accent);
    }
    :host(.flat) {
      border-color: transparent;
      background: transparent;
      box-shadow: none;
    }
    :host(.flat:hover) {
      background: var(--ui-sunken);
    }
    :host(.icon) {
      padding: var(--ui-space-2);
    }
    :host(.small) {
      padding-block: var(--ui-space-1);
      font-size: 0.875rem;
    }
    :host(:disabled),
    :host([aria-disabled='true']) {
      cursor: not-allowed;
      opacity: 0.55;
      box-shadow: none;
    }
    @media (forced-colors: active) {
      :host {
        border-color: ButtonText;
      }
    }
  `,
  host: {
    '[class.accent]': "variant() === 'accent'",
    '[class.flat]': "variant() === 'flat'",
    '[class.icon]': 'icon()',
    '[class.small]': 'small()',
  },
})
export class Button {
  readonly variant = input<ButtonVariant>('raised');
  /** Square, icon-only button. Give it an aria-label. */
  readonly icon = input(false, { transform: booleanAttribute });
  readonly small = input(false, { transform: booleanAttribute });
}
