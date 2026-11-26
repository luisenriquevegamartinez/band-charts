import { Component, input, output } from '@angular/core';
import { Toolbar, ToolbarWidget } from '@angular/aria/toolbar';
import { CdkDrag, CdkDropList } from '@angular/cdk/drag-drop';
import { Chord, chordId, formatChord, Key, NotationSystem } from '@band-charts/music-theory';
import { ChordLabel } from '../../shared/chord-label';
import { DragData } from '../drag-data';

export interface ChordChip {
  readonly chord: Chord;
  /** Short visible caption under the chord, e.g. "V7/vi" or "→ A minor". */
  readonly caption?: string;
  /** Extra context for screen readers, appended to the accessible name. */
  readonly description?: string;
  readonly emphasis?: boolean;
}

/**
 * A row of chord buttons (APG Toolbar: one tab stop, arrow keys between
 * chips). Activating a chip places the chord; pointer users can also drag a
 * chip onto any measure.
 */
@Component({
  selector: 'bc-chord-chips',
  imports: [Toolbar, ToolbarWidget, CdkDropList, CdkDrag, ChordLabel],
  template: `
    <div
      ngToolbar
      class="chips"
      [wrap]="true"
      [attr.aria-label]="label()"
      cdkDropList
      cdkDropListSortingDisabled
      [cdkDropListConnectedTo]="connectedTo()"
      [cdkDropListEnterPredicate]="never"
    >
      @for (chip of chips(); track trackChip(chip)) {
        <button
          ngToolbarWidget
          type="button"
          class="chip"
          [class.emphasis]="chip.emphasis"
          [attr.aria-label]="accessibleName(chip)"
          cdkDrag
          [cdkDragData]="dragData(chip)"
          [cdkDragStartDelay]="{ touch: 350, mouse: 0 }"
          (click)="pick.emit(chip.chord)"
        >
          <span class="name">{{ chip.chord | chordLabel: key() : notation() }}</span>
          @if (chip.caption) {
            <span class="caption">{{ chip.caption }}</span>
          }
        </button>
      } @empty {
        <p class="empty">{{ emptyText() }}</p>
      }
    </div>
  `,
  styles: `
    .chips {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ui-space-2);
    }
    .chip {
      display: inline-flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-block-size: var(--ui-target);
      min-inline-size: 3.25rem;
      padding: var(--ui-space-1) var(--ui-space-3);
      border: 1px solid var(--ui-hairline);
      border-radius: var(--ui-radius-sm);
      background: var(--ui-surface);
      box-shadow: var(--ui-elevation-1);
      color: var(--ui-text);
      font: inherit;
      cursor: pointer;
      touch-action: manipulation;
    }
    .chip:hover {
      background: var(--ui-raised);
    }
    .chip:active {
      box-shadow: var(--ui-inset);
    }
    .chip.emphasis {
      border: 2px solid var(--ui-accent);
    }
    .chip:focus-visible {
      outline: 3px solid var(--ui-accent);
      outline-offset: 2px;
    }
    .name {
      font-size: 1.0625rem;
      font-weight: 700;
      line-height: 1.2;
    }
    .caption {
      color: var(--ui-muted);
      font-size: 0.75rem;
      line-height: 1.2;
    }
    .empty {
      margin: 0;
      color: var(--ui-muted);
    }
    .cdk-drag-preview {
      border: 2px solid var(--ui-accent);
      box-shadow: var(--ui-elevation-2);
    }
    @media (forced-colors: active) {
      .chip {
        border-color: ButtonText;
      }
    }
  `,
})
export class ChordChips {
  readonly label = input.required<string>();
  readonly chips = input.required<readonly ChordChip[]>();
  readonly key = input.required<Key>();
  readonly notation = input.required<NotationSystem>();
  readonly emptyText = input($localize`:@@chips.empty:No chords.`);
  /** Drop zones a chip can be dragged onto (the measures' chord lists). */
  readonly connectedTo = input<string[]>([]);

  readonly pick = output<Chord>();

  protected readonly never = () => false;

  protected trackChip(chip: ChordChip): string {
    return chordId(chip.chord);
  }

  protected dragData(chip: ChordChip): DragData {
    return { kind: 'chord', chord: chip.chord };
  }

  /** Starts with the visible text (WCAG 2.5.3 Label in Name), then adds context. */
  protected accessibleName(chip: ChordChip): string | null {
    if (!chip.description) return null;
    const visible = [formatChord(chip.chord, this.key(), this.notation()), chip.caption].filter(Boolean).join(' ');
    return `${visible}, ${chip.description}`;
  }
}
