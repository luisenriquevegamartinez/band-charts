import { Component, computed, input, model } from '@angular/core';
import { Listbox, Option } from '@angular/aria/listbox';
import { ChoiceOption } from '../choice';

let nextId = 0;

/**
 * Single-choice segmented control. Built on the APG Listbox pattern via
 * Angular Aria: one tab stop, arrow keys move and select, Home/End jump.
 */
@Component({
  selector: 'ui-segmented',
  imports: [Listbox, Option],
  template: `
    @if (showLabel()) {
      <span class="ui-label" [id]="labelId">{{ label() }}</span>
    }
    <div
      ngListbox
      class="track"
      orientation="horizontal"
      selectionMode="follow"
      [wrap]="true"
      [value]="selection()"
      (valueChange)="choose($event)"
      [attr.aria-labelledby]="showLabel() ? labelId : null"
      [attr.aria-label]="showLabel() ? null : label()"
    >
      @for (option of options(); track option.value) {
        <div ngOption class="segment" [value]="option.value" [label]="option.label" [attr.lang]="option.lang ?? null">{{ option.label }}</div>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
      min-inline-size: 0;
    }
    .track {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ui-space-1);
      padding: var(--ui-space-1);
      border: 1px solid var(--ui-hairline);
      border-radius: var(--ui-radius);
      background: var(--ui-sunken);
      box-shadow: var(--ui-inset);
    }
    .segment {
      display: inline-flex;
      flex: 1 1 auto;
      align-items: center;
      justify-content: center;
      min-block-size: var(--ui-target);
      min-inline-size: var(--ui-target);
      padding: var(--ui-space-1) var(--ui-space-3);
      border: 1px solid transparent;
      border-radius: calc(var(--ui-radius) - 4px);
      color: var(--ui-muted);
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
      user-select: none;
    }
    .segment:hover {
      color: var(--ui-text);
    }
    .segment[aria-selected='true'] {
      border-color: var(--ui-accent);
      background: var(--ui-accent);
      box-shadow: var(--ui-elevation-1);
      color: var(--ui-on-accent);
    }
    .segment:focus-visible {
      outline: 3px solid var(--ui-accent);
      outline-offset: 2px;
    }
    @media (forced-colors: active) {
      .segment[aria-selected='true'] {
        border-color: Highlight;
      }
    }
  `,
})
export class Segmented<T> {
  readonly label = input.required<string>();
  /** Show the label above the control; when false it is only exposed to assistive tech. */
  readonly showLabel = input(true);
  readonly options = input.required<readonly ChoiceOption<T>[]>();
  readonly value = model.required<T>();

  protected readonly labelId = `ui-segmented-${nextId++}`;
  protected readonly selection = computed(() => [this.value()]);

  protected choose(values: T[]): void {
    if (values.length > 0 && values[0] !== this.value()) this.value.set(values[0]);
  }
}
