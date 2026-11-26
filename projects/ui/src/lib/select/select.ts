import { afterRenderEffect, Component, computed, input, model, signal, viewChild } from '@angular/core';
import { Combobox, ComboboxPopup, ComboboxWidget } from '@angular/aria/combobox';
import { Listbox, Option } from '@angular/aria/listbox';
import { OverlayModule } from '@angular/cdk/overlay';
import { ChoiceOption } from '../choice';
import { Icon } from '../icon/icon';

let nextId = 0;

/**
 * Select-only combobox (APG "Select-Only Combobox"), following the official
 * Angular Aria select example: ngCombobox trigger + ngListbox popup in a CDK
 * connected overlay.
 */
@Component({
  selector: 'ui-select',
  imports: [Combobox, ComboboxPopup, ComboboxWidget, Listbox, Option, OverlayModule, Icon],
  template: `
    <span class="ui-label" [id]="labelId">{{ label() }}</span>
    <div
      ngCombobox
      #combobox="ngCombobox"
      class="trigger"
      [(expanded)]="expanded"
      [preserveContent]="true"
      [attr.aria-labelledby]="labelId + ' ' + valueId"
      (keydown.alt.arrowdown)="openWithoutMoving($event)"
    >
      <span class="value" [id]="valueId">{{ selectedLabel() }}</span>
      <ui-icon name="chevron-down" class="chevron" />
    </div>

    <ng-template
      [cdkConnectedOverlay]="{ origin: combobox.element, usePopover: 'inline', matchWidth: true }"
      [cdkConnectedOverlayOpen]="expanded()"
    >
      <ng-template ngComboboxPopup [combobox]="combobox">
        <div class="ui-popup">
          <div
            #listbox="ngListbox"
            ngListbox
            ngComboboxWidget
            [tabindex]="-1"
            focusMode="activedescendant"
            selectionMode="explicit"
            [attr.aria-labelledby]="labelId"
            [value]="selection()"
            (valueChange)="choose($event)"
            [activeDescendant]="listbox.activeDescendant()"
            (click)="commit()"
            (keydown.enter)="commit()"
            (keydown.space)="commit()"
          >
            @for (option of options(); track option.value) {
              <div ngOption class="option" [value]="option.value" [label]="option.label" [attr.lang]="option.lang ?? null">
                <span class="text">
                  <span>{{ option.label }}</span>
                  @if (option.description) {
                    <span class="description">{{ option.description }}</span>
                  }
                </span>
                <ui-icon name="check" class="check" />
              </div>
            }
          </div>
        </div>
      </ng-template>
    </ng-template>
  `,
  styles: `
    :host {
      display: block;
      min-inline-size: 0;
    }
    .trigger {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ui-space-2);
      min-block-size: var(--ui-target);
      padding: var(--ui-space-2) var(--ui-space-3);
      border: 1px solid var(--ui-border);
      border-radius: var(--ui-radius-sm);
      background: var(--ui-surface);
      box-shadow: var(--ui-elevation-1);
      font-weight: 600;
      cursor: pointer;
      user-select: none;
    }
    .trigger[aria-expanded='true'] {
      box-shadow: var(--ui-inset);
    }
    .trigger[aria-expanded='true'] .chevron {
      rotate: 180deg;
    }
    .value {
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    .option {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--ui-space-2);
      min-block-size: var(--ui-target);
      padding: var(--ui-space-2) var(--ui-space-3);
      border-radius: var(--ui-radius-sm);
      cursor: pointer;
    }
    .option[data-active='true'] {
      outline: 2px solid var(--ui-accent);
      outline-offset: -2px;
    }
    .option:hover {
      background: var(--ui-sunken);
    }
    .option[aria-selected='true'] {
      color: var(--ui-accent);
      font-weight: 700;
    }
    .text {
      display: grid;
    }
    .description {
      color: var(--ui-muted);
      font-size: 0.8125rem;
      font-weight: 400;
    }
    .check {
      visibility: hidden;
    }
    .option[aria-selected='true'] .check {
      visibility: visible;
    }
    @media (prefers-reduced-motion: no-preference) {
      .chevron {
        transition: rotate 0.15s ease;
      }
    }
  `,
})
export class Select<T> {
  readonly label = input.required<string>();
  readonly options = input.required<readonly ChoiceOption<T>[]>();
  readonly value = model.required<T>();

  protected readonly expanded = signal(false);
  protected readonly labelId = `ui-select-${nextId}-label`;
  protected readonly valueId = `ui-select-${nextId++}-value`;
  protected readonly selection = computed(() => [this.value()]);
  protected readonly selectedLabel = computed(
    () => this.options().find((option) => option.value === this.value())?.label ?? '—',
  );
  private readonly listbox = viewChild(Listbox);

  constructor() {
    afterRenderEffect(() => this.listbox()?.scrollActiveItemIntoView());
  }

  protected choose(values: T[]): void {
    if (values.length > 0) this.value.set(values[0]);
  }

  /** APG select-only combobox: Alt+Down opens the listbox without changing the value. */
  protected openWithoutMoving(event: Event): void {
    if (this.expanded()) return;
    event.preventDefault();
    this.expanded.set(true);
  }

  protected commit(): void {
    this.expanded.set(false);
  }
}
