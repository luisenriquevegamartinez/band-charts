import { afterNextRender, Component, computed, ElementRef, inject, Injector, input, output, viewChild } from '@angular/core';
import { Listbox, Option } from '@angular/aria/listbox';
import { CdkDrag, CdkDragDrop, CdkDropList } from '@angular/cdk/drag-drop';
import { formatChord, NotationSystem, Section } from '@band-charts/music-theory';
import { ChordLabel } from '../../shared/chord-label';
import { DragData, SlotListData } from '../drag-data';

export type MeasureKeyCommand = 'move-earlier' | 'move-later' | 'clear' | 'delete' | 'edit';

export interface SlotDrop {
  readonly target: SlotListData;
  readonly slotIndex: number;
  readonly data: DragData;
}

/**
 * The boxes of one section (|C|F|G|C|), as an APG Listbox: one tab stop,
 * arrow keys move between measures and select them. Pointer users can drag
 * measures and chords (long-press on touch); keyboard users get equivalent
 * shortcuts (Alt+Arrow moves, Delete clears, Enter edits).
 */
@Component({
  selector: 'bc-measure-grid',
  imports: [Listbox, Option, CdkDropList, CdkDrag, ChordLabel],
  template: `
    <div
      ngListbox
      class="grid"
      orientation="horizontal"
      selectionMode="explicit"
      focusMode="roving"
      (focusin)="onFocusIn($event)"
      [value]="selection()"
      (valueChange)="onSelect($event)"
      [attr.aria-label]="gridLabel()"
      [attr.aria-describedby]="hintId()"
      cdkDropList
      cdkDropListOrientation="mixed"
      [cdkDropListData]="section().id"
      [cdkDropListEnterPredicate]="acceptsMeasure"
      (cdkDropListDropped)="onMeasureDrop($event)"
    >
      @for (measure of section().measures; track measure.id; let index = $index) {
        <div
          ngOption
          class="measure"
          [id]="'measure-' + measure.id"
          [value]="measure.id"
          [label]="measureLabel(index)"
          [class.playing]="playingIndex() === index"
          [class.odd-meter]="measure.beats !== section().beats"
          cdkDrag
          [cdkDragData]="measureDrag(index)"
          [cdkDragStartDelay]="{ touch: 350, mouse: 0 }"
        >
          <span class="number" aria-hidden="true">{{ index + 1 }}</span>
          @if (measure.beats !== section().beats) {
            <span class="meter" aria-hidden="true">{{ measure.beats }}/{{ measure.beats === 6 ? 8 : 4 }}</span>
          }
          <span class="visually-hidden">{{ measureLabel(index) }}</span>
          <div
            class="slots"
            [id]="'slots-' + measure.id"
            [cdkDropListConnectedTo]="connectedSlots()"
            aria-hidden="true"
            cdkDropList
            cdkDropListOrientation="horizontal"
            [cdkDropListData]="slotList(index)"
            [cdkDropListEnterPredicate]="acceptsChord"
            (cdkDropListDropped)="onSlotDrop($event)"
          >
            @for (slot of measure.slots; track slot.id; let slotIndex = $index) {
              <span
                class="slot"
                [style.flex-grow]="slot.beats"
                cdkDrag
                [cdkDragData]="slotDrag(index, slotIndex)"
                [cdkDragStartDelay]="{ touch: 350, mouse: 0 }"
              >
                <span class="chord">{{ slot.chord | chordLabel: section().key : notation() }}</span>
                <span class="beats">
                  @for (beat of beatsArray(slot.beats); track $index) {
                    <span class="beat"></span>
                  }
                </span>
              </span>
            } @empty {
              <span class="empty">–</span>
            }
          </div>
        </div>
      }
    </div>
  `,
  styleUrl: './measure-grid.css',
})
export class MeasureGrid {
  readonly section = input.required<Section>();
  readonly notation = input.required<NotationSystem>();
  readonly selectedIndex = input<number | undefined>(undefined);
  readonly playingIndex = input<number | undefined>(undefined);
  readonly hintId = input<string>();
  /** Ids of every chord drop zone in the song (nested lists are not part of a cdkDropListGroup). */
  readonly connectedSlots = input<string[]>([]);

  readonly selectMeasure = output<number>();
  readonly command = output<{ command: MeasureKeyCommand; index: number }>();
  readonly moveMeasure = output<{ from: number; to: number }>();
  readonly slotDrop = output<SlotDrop>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly injector = inject(Injector);
  private readonly listbox = viewChild.required(Listbox);
  /** Measure ids are the option values: stable across reordering, unlike indexes. */
  protected readonly selection = computed(() => {
    const index = this.selectedIndex();
    const measure = index === undefined ? undefined : this.section().measures[index];
    return measure ? [measure.id] : [];
  });

  protected readonly gridLabel = computed(() => $localize`:@@grid.label:Measures of section ${this.section().name}:NAME:`);

  protected readonly acceptsMeasure = (drag: CdkDrag<DragData>) =>
    drag.data.kind === 'measure' && drag.data.sectionId === this.section().id;
  protected readonly acceptsChord = (drag: CdkDrag<DragData>) => drag.data.kind === 'chord' || drag.data.kind === 'slot';

  constructor() {
    // Capture phase, so these shortcuts run before the listbox's own arrow-key handling.
    afterNextRender(() => this.host.nativeElement.addEventListener('keydown', (event) => this.onKeydown(event), true));
  }

  protected measureLabel(index: number): string {
    const section = this.section();
    const measure = section.measures[index];
    const chords = measure.slots.map((slot) => formatChord(slot.chord, section.key, this.notation())).join(', ');
    const content = chords || $localize`:@@grid.noChord:no chord`;
    return measure.beats !== section.beats
      ? $localize`:@@grid.measureLabelMeter:Measure ${index + 1}:NUMBER:: ${content}:CHORDS:, ${measure.beats}:BEATS: beats`
      : $localize`:@@grid.measureLabel:Measure ${index + 1}:NUMBER:: ${content}:CHORDS:`;
  }

  protected measureDrag(index: number): DragData {
    return { kind: 'measure', sectionId: this.section().id, measureIndex: index };
  }

  protected slotDrag(measureIndex: number, slotIndex: number): DragData {
    return { kind: 'slot', sectionId: this.section().id, measureIndex, slotIndex };
  }

  protected slotList(measureIndex: number): SlotListData {
    return { sectionId: this.section().id, measureIndex };
  }

  protected beatsArray(beats: number): number[] {
    return Array.from({ length: beats }, (_, i) => i);
  }

  /**
   * Selection follows focus (APG listbox), implemented here instead of with the
   * listbox's "follow" mode: with several grids bound to one cursor, follow mode
   * auto-selected options and lagged behind focus. The cursor is the single
   * source of truth; the listbox only renders it.
   */
  protected onFocusIn(event: FocusEvent): void {
    const option = (event.target as HTMLElement).closest('.measure');
    const index = this.section().measures.findIndex((m) => `measure-${m.id}` === option?.id);
    if (index >= 0 && index !== this.selectedIndex()) this.selectMeasure.emit(index);
  }

  /** The listbox may toggle its own value (click, Space); put the cursor back. */
  protected onSelect(ids: string[]): void {
    const expected = this.selection();
    if (ids.length !== expected.length || ids[0] !== expected[0]) this.listbox().value.set(expected);
  }

  protected onMeasureDrop(event: CdkDragDrop<string, string, DragData>): void {
    if (event.item.data.kind !== 'measure' || event.previousIndex === event.currentIndex) return;
    this.moveMeasure.emit({ from: event.item.data.measureIndex, to: event.currentIndex });
  }

  protected onSlotDrop(event: CdkDragDrop<SlotListData, unknown, DragData>): void {
    this.slotDrop.emit({ target: event.container.data, slotIndex: event.currentIndex, data: event.item.data });
  }

  /**
   * Moves keyboard focus to the measure at `index` once the grid has re-rendered
   * (e.g. after a move). The measure is resolved after render, when the new
   * `section` input has arrived; resolving it now would hit the old order.
   */
  focusMeasure(index: number): void {
    afterNextRender(
      () => {
        const measure = this.section().measures[index];
        if (measure) this.host.nativeElement.querySelector<HTMLElement>(`#measure-${measure.id}`)?.focus();
      },
      { injector: this.injector },
    );
  }

  private onKeydown(event: KeyboardEvent): void {
    const index = this.selectedIndex();
    if (index === undefined || !(event.target as HTMLElement).closest('.measure')) return;
    let command: MeasureKeyCommand | undefined;
    if (event.altKey && event.key === 'ArrowLeft') command = 'move-earlier';
    else if (event.altKey && event.key === 'ArrowRight') command = 'move-later';
    else if (event.key === 'Delete' && event.shiftKey) command = 'delete';
    else if (event.key === 'Delete' || event.key === 'Backspace') command = 'clear';
    else if (event.key === 'Enter') command = 'edit';
    if (!command) return;
    event.preventDefault();
    event.stopPropagation();
    this.command.emit({ command, index });
  }
}
