import { Component, effect, ElementRef, input, model, viewChild } from '@angular/core';
import { Button } from '../button/button';
import { Icon } from '../icon/icon';

let nextId = 0;

/**
 * Modal dialog on the native <dialog> element: showModal() makes the rest of
 * the page inert, traps focus and restores it on close, and Escape closes it.
 * On narrow screens it becomes a bottom sheet.
 */
@Component({
  selector: 'ui-dialog',
  imports: [Button, Icon],
  template: `
    <dialog #dialog class="dialog" closedby="any" [attr.aria-labelledby]="headingId" (close)="open.set(false)">
      <header class="header">
        <h2 class="heading" [id]="headingId">{{ heading() }}</h2>
        <button uiButton icon variant="flat" type="button" [attr.aria-label]="closeLabel" (click)="open.set(false)">
          <ui-icon name="close" />
        </button>
      </header>
      <div class="body">
        <ng-content />
      </div>
      <div class="actions">
        <ng-content select="[uiDialogActions]" />
      </div>
    </dialog>
  `,
  styles: `
    .dialog {
      inline-size: min(36rem, calc(100vw - 2rem));
      max-block-size: min(85dvh, 48rem);
      padding: 0;
      border: 1px solid var(--ui-hairline);
      border-radius: var(--ui-radius-lg);
      background: var(--ui-surface);
      box-shadow: var(--ui-elevation-2);
      color: var(--ui-text);
    }
    .dialog::backdrop {
      background: rgb(0 0 0 / 0.45);
    }
    .header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ui-space-2);
      padding: var(--ui-space-4) var(--ui-space-4) 0;
    }
    .heading {
      font-size: 1.25rem;
    }
    .body {
      padding: var(--ui-space-4);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--ui-space-2);
      padding: 0 var(--ui-space-4) var(--ui-space-4);
    }
    .actions:empty {
      display: none;
    }
    @media (max-width: 40rem) {
      .dialog {
        inline-size: 100%;
        max-inline-size: 100%;
        margin-block-end: 0;
        border-end-start-radius: 0;
        border-end-end-radius: 0;
        padding-block-end: env(safe-area-inset-bottom, 0px);
      }
    }
    @media (prefers-reduced-motion: no-preference) {
      .dialog[open] {
        animation: rise 0.2s ease-out;
      }
    }
    @keyframes rise {
      from {
        opacity: 0;
        translate: 0 1rem;
      }
    }
  `,
})
export class Dialog {
  readonly heading = input.required<string>();
  readonly open = model(false);

  protected readonly headingId = `ui-dialog-${nextId++}`;
  protected readonly closeLabel = $localize`:@@ui.dialog.close:Close`;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;
      if (this.open() && !element.open) element.showModal();
      if (!this.open() && element.open) element.close();
    });
  }
}
