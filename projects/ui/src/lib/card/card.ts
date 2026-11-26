import { Component, input } from '@angular/core';

export type CardElevation = 'raised' | 'flat' | 'inset';

/** Neumorphic surface. Purely presentational: put landmarks and headings inside it. */
@Component({
  selector: 'ui-card',
  template: '<ng-content />',
  styles: `
    :host {
      display: block;
      min-inline-size: 0;
      padding: var(--ui-space-4);
      border: 1px solid var(--ui-hairline);
      border-radius: var(--ui-radius-lg);
      background: var(--ui-surface);
      box-shadow: var(--ui-elevation-2);
    }
    :host(.flat) {
      box-shadow: none;
    }
    :host(.inset) {
      background: var(--ui-sunken);
      box-shadow: var(--ui-inset);
    }
    @media (max-width: 30rem) {
      :host {
        padding: var(--ui-space-3);
        border-radius: var(--ui-radius);
      }
    }
  `,
  host: {
    '[class.flat]': "elevation() === 'flat'",
    '[class.inset]': "elevation() === 'inset'",
  },
})
export class Card {
  readonly elevation = input<CardElevation>('raised');
}
