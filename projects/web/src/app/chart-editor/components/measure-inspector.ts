import { Component, computed, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { Toolbar, ToolbarWidget } from '@angular/aria/toolbar';
import { BeatsPerMeasure, Chord, Measure, NotationSystem, parseChord, Section } from '@band-charts/music-theory';
import { Button, Icon, Segmented } from '@band-charts/ui';
import { METER_OPTIONS } from '../../shared/music-labels';
import { ChordLabel } from '../../shared/chord-label';

export type MeasureAction = 'add-after' | 'duplicate' | 'clear' | 'delete' | 'move-earlier' | 'move-later' | 'split';

/**
 * Tools for the selected measure. Everything that can be done by dragging can
 * also be done here with buttons and the keyboard.
 */
@Component({
  selector: 'bc-measure-inspector',
  imports: [Toolbar, ToolbarWidget, Button, Icon, Segmented, ChordLabel],
  template: `
    <section aria-labelledby="inspector-heading" class="inspector">
      <h2 id="inspector-heading" class="heading" i18n="@@inspector.heading">Measure {{ index() + 1 }} · {{ section().name }}</h2>

      <form class="entry" (submit)="submitChords($event)">
        <label class="ui-label" for="chord-entry" i18n="@@inspector.entryLabel">Chords for this measure</label>
        <div class="entry-row">
          <input
            #entry
            id="chord-entry"
            class="ui-input"
            autocomplete="off"
            autocapitalize="off"
            spellcheck="false"
            enterkeyhint="done"
            aria-describedby="chord-entry-hint chord-entry-error"
            [attr.aria-invalid]="error() ? 'true' : null"
            [value]="draft()"
            (input)="draft.set(entry.value)"
          />
          <button uiButton variant="accent" type="submit" i18n="@@inspector.set">Set</button>
        </div>
        <p id="chord-entry-hint" class="ui-hint" i18n="@@inspector.entryHint">Separate chords with spaces: "C G7", "Am7 D7", "Do Sol7".</p>
        <p id="chord-entry-error" class="error" aria-live="polite">{{ error() }}</p>
      </form>

      @if (measure().slots.length > 0) {
        <ul class="slots" aria-label="Chords in this measure" i18n-aria-label="@@inspector.slots">
          @for (slot of measure().slots; track slot.id; let i = $index, first = $first, last = $last) {
            <li class="slot">
              <span class="slot-name">{{ slot.chord | chordLabel: section().key : notation() }}</span>
              <span class="slot-beats" i18n="@@inspector.beats">{slot.beats, plural, =1 {1 beat} other {{{ slot.beats }} beats}}</span>
              <span class="slot-actions">
                <button uiButton icon small variant="flat" type="button" [disabled]="first" [attr.aria-label]="slotLabel('earlier', slot.chord)" (click)="moveSlot.emit({ index: i, offset: -1 })">
                  <ui-icon name="arrow-left" />
                </button>
                <button uiButton icon small variant="flat" type="button" [disabled]="last" [attr.aria-label]="slotLabel('later', slot.chord)" (click)="moveSlot.emit({ index: i, offset: 1 })">
                  <ui-icon name="arrow-right" />
                </button>
                <button uiButton icon small variant="flat" type="button" [attr.aria-label]="slotLabel('remove', slot.chord)" (click)="removeSlot.emit(slot.id)">
                  <ui-icon name="close" />
                </button>
              </span>
            </li>
          }
        </ul>
      }

      <ui-segmented [label]="meterLabel" [options]="meters" [value]="measure().beats" (valueChange)="setBeats.emit($event)" />

      <div ngToolbar class="actions" aria-label="Measure actions" i18n-aria-label="@@inspector.actions" [wrap]="true">
        <button ngToolbarWidget uiButton small type="button" [disabled]="index() === 0" (click)="index() > 0 && action.emit('move-earlier')">
          <ui-icon name="arrow-left" /> <ng-container i18n="@@inspector.moveEarlier">Move earlier</ng-container>
        </button>
        <button ngToolbarWidget uiButton small type="button" [disabled]="index() === section().measures.length - 1" (click)="index() < section().measures.length - 1 && action.emit('move-later')">
          <ui-icon name="arrow-right" /> <ng-container i18n="@@inspector.moveLater">Move later</ng-container>
        </button>
        <button ngToolbarWidget uiButton small type="button" (click)="action.emit('add-after')"><ui-icon name="plus" /> <ng-container i18n="@@inspector.addAfter">Add after</ng-container></button>
        <button ngToolbarWidget uiButton small type="button" (click)="action.emit('duplicate')"><ui-icon name="copy" /> <ng-container i18n="@@inspector.duplicate">Duplicate</ng-container></button>
        <button ngToolbarWidget uiButton small type="button" [disabled]="index() === 0" (click)="index() > 0 && action.emit('split')"><ui-icon name="split" /> <ng-container i18n="@@inspector.split">New section here</ng-container></button>
        <button ngToolbarWidget uiButton small type="button" [disabled]="measure().slots.length === 0" (click)="measure().slots.length > 0 && action.emit('clear')"><ui-icon name="clear" /> <ng-container i18n="@@inspector.clear">Clear</ng-container></button>
        <button ngToolbarWidget uiButton small type="button" (click)="action.emit('delete')"><ui-icon name="trash" /> <ng-container i18n="@@inspector.delete">Delete</ng-container></button>
      </div>
      <p class="ui-hint" id="measure-shortcuts" i18n="@@inspector.shortcuts">
        Keyboard, on the measures: arrows select · Enter edits · Alt+arrows move · Delete clears · Shift+Delete removes.
      </p>
    </section>
  `,
  styles: `
    .inspector {
      display: grid;
      gap: var(--ui-space-4);
    }
    .heading {
      font-size: 1.0625rem;
    }
    .entry-row {
      display: flex;
      gap: var(--ui-space-2);
    }
    .error {
      min-block-size: 1.25rem;
      margin: 0;
      color: var(--ui-danger);
      font-size: 0.875rem;
      font-weight: 600;
    }
    .slots {
      display: grid;
      gap: var(--ui-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .slot {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto auto;
      align-items: center;
      gap: var(--ui-space-2);
      padding: var(--ui-space-1) var(--ui-space-1) var(--ui-space-1) var(--ui-space-3);
      border-radius: var(--ui-radius-sm);
      background: var(--ui-sunken);
      box-shadow: var(--ui-inset);
    }
    .slot-name {
      font-size: 1.125rem;
      font-weight: 700;
    }
    .slot-beats {
      color: var(--ui-muted);
      font-size: 0.8125rem;
    }
    .slot-actions {
      display: flex;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ui-space-2);
    }
  `,
})
export class MeasureInspector {
  readonly section = input.required<Section>();
  readonly measure = input.required<Measure>();
  readonly index = input.required<number>();
  readonly notation = input.required<NotationSystem>();

  readonly setChords = output<Chord[]>();
  readonly removeSlot = output<string>();
  readonly moveSlot = output<{ index: number; offset: number }>();
  readonly setBeats = output<BeatsPerMeasure>();
  readonly action = output<MeasureAction>();

  protected readonly meters = METER_OPTIONS;
  protected readonly meterLabel = $localize`:@@inspector.meter:Time signature of this measure`;
  protected readonly draft = signal('');
  protected readonly error = signal('');
  private readonly entry = viewChild.required<ElementRef<HTMLInputElement>>('entry');
  private readonly chordLabel = new ChordLabel();

  protected readonly maxChords = computed(() => this.measure().beats);

  focusEntry(): void {
    this.entry().nativeElement.focus();
  }

  protected slotLabel(action: 'earlier' | 'later' | 'remove', chord: Chord): string {
    const name = this.chordLabel.transform(chord, this.section().key, this.notation());
    switch (action) {
      case 'earlier':
        return $localize`:@@inspector.slotEarlier:Move ${name}:CHORD: earlier`;
      case 'later':
        return $localize`:@@inspector.slotLater:Move ${name}:CHORD: later`;
      case 'remove':
        return $localize`:@@inspector.slotRemove:Remove ${name}:CHORD:`;
    }
  }

  protected submitChords(event: Event): void {
    event.preventDefault();
    const tokens = this.draft().trim().split(/\s+/).filter(Boolean);
    const chords = tokens.map((token) => parseChord(token));
    const invalid = tokens.filter((_, i) => !chords[i]);
    if (invalid.length > 0) {
      this.error.set($localize`:@@inspector.error.notChord:Not a chord: ${invalid.join(', ')}:TOKENS:`);
      return;
    }
    if (tokens.length > this.maxChords()) {
      this.error.set($localize`:@@inspector.error.tooMany:This measure has ${this.maxChords()}:BEATS: beats, so it fits at most ${this.maxChords()}:MAX: chords.`);
      return;
    }
    this.error.set('');
    this.draft.set('');
    this.setChords.emit(chords as Chord[]);
  }
}
