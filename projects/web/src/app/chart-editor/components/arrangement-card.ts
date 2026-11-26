import { Component, computed, ElementRef, inject, Injector, linkedSignal } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { MAX_REPEAT, MIN_REPEAT } from '@band-charts/music-theory';
import { ChartPlayer } from '@band-charts/playback';
import { Button, Card, ChoiceOption, Icon, Select } from '@band-charts/ui';
import { focusMovedRow } from '../../shared/focus-moved-row';
import { arrangementSummary, formatDuration, measureCount } from '../../shared/music-labels';
import { ChartEditorState } from '../chart-editor-state';

interface Row {
  readonly id: string;
  readonly name: string;
  readonly repeat: number;
  readonly labels: {
    readonly earlier: string;
    readonly later: string;
    readonly remove: string;
    readonly fewer: string;
    readonly more: string;
    readonly repeats: string;
  };
}

/**
 * The song's road map: which sections are played, in what order and how many
 * times (verse, chorus ×4, verse 2, chorus ×4, bridge...). Playback follows it.
 * Rows use plain buttons (not a listbox): the APG does not allow controls inside options.
 */
@Component({
  selector: 'bc-arrangement-card',
  imports: [Card, Button, Icon, Select, CdkDropList, CdkDrag, CdkDragHandle],
  template: `
    <ui-card>
      <section aria-labelledby="arrangement-heading" class="arrangement">
        <header>
          <h2 id="arrangement-heading" class="heading" i18n="@@arrangement.heading">Song arrangement</h2>
          <p class="summary">{{ summary() }}</p>
          <p class="meta">{{ totals() }}</p>
        </header>

        <ol class="steps" cdkDropList (cdkDropListDropped)="onDrop($event)">
          @for (row of rows(); track row.id; let index = $index, first = $first, last = $last) {
            <li
              class="step"
              cdkDrag
              [attr.data-row-key]="row.id"
              [class.current]="currentIndex() === index"
              [attr.aria-current]="currentIndex() === index ? 'step' : null"
            >
              <span class="handle" cdkDragHandle aria-hidden="true"><ui-icon name="drag" /></span>
              <span class="position" aria-hidden="true">{{ index + 1 }}</span>
              <span class="name">
                {{ row.name }}
                @if (currentIndex() === index) {
                  <span class="pass" i18n="@@arrangement.pass">pass {{ currentPass() }}/{{ row.repeat }}</span>
                }
              </span>
              <span class="repeat" role="group" [attr.aria-label]="row.labels.repeats">
                <button uiButton icon small variant="flat" type="button" [disabled]="row.repeat <= minRepeat" [attr.aria-label]="row.labels.fewer" (click)="setRepeat(row, row.repeat - 1)">
                  <ui-icon name="minus" />
                </button>
                <span class="times">×{{ row.repeat }}</span>
                <button uiButton icon small variant="flat" type="button" [disabled]="row.repeat >= maxRepeat" [attr.aria-label]="row.labels.more" (click)="setRepeat(row, row.repeat + 1)">
                  <ui-icon name="plus" />
                </button>
              </span>
              <span class="actions">
                <button uiButton icon small variant="flat" type="button" class="move-earlier" [disabled]="first" [attr.aria-label]="row.labels.earlier" (click)="move(index, index - 1)">
                  <ui-icon name="arrow-up" />
                </button>
                <button uiButton icon small variant="flat" type="button" class="move-later" [disabled]="last" [attr.aria-label]="row.labels.later" (click)="move(index, index + 1)">
                  <ui-icon name="arrow-down" />
                </button>
                <button uiButton icon small variant="flat" type="button" [attr.aria-label]="row.labels.remove" (click)="remove(row, index)">
                  <ui-icon name="close" />
                </button>
              </span>
            </li>
          }
        </ol>

        <div class="add">
          <ui-select class="picker" [label]="addLabel" [options]="sectionOptions()" [(value)]="toAdd" />
          <button uiButton type="button" (click)="add()"><ui-icon name="plus" /> <ng-container i18n="@@arrangement.add">Add to arrangement</ng-container></button>
          @if (state.arrangementIsCustom()) {
            <button uiButton variant="flat" type="button" (click)="reset()" i18n="@@arrangement.reset">Use section order</button>
          }
        </div>
        @if (!state.arrangementIsCustom()) {
          <p class="ui-hint" i18n="@@arrangement.defaultHint">Right now every section plays once, in order. Add steps or repeats to build the arrangement.</p>
        }
      </section>
    </ui-card>
  `,
  styles: `
    .arrangement {
      display: grid;
      gap: var(--ui-space-4);
    }
    .heading {
      font-size: 1.25rem;
    }
    .summary {
      margin: var(--ui-space-2) 0 0;
      font-weight: 700;
      overflow-wrap: anywhere;
    }
    .meta {
      margin: 0;
      color: var(--ui-muted);
      font-size: 0.875rem;
    }
    .steps {
      display: grid;
      gap: var(--ui-space-2);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .step {
      display: grid;
      grid-template-columns: auto auto minmax(0, 1fr) auto auto;
      align-items: center;
      gap: var(--ui-space-2);
      padding: var(--ui-space-1) var(--ui-space-2);
      border: 1px solid var(--ui-hairline);
      border-radius: var(--ui-radius-sm);
      background: var(--ui-surface);
      box-shadow: var(--ui-elevation-1);
    }
    .step.current {
      border: 2px solid var(--ui-accent);
      box-shadow: var(--ui-inset);
    }
    .handle {
      display: inline-flex;
      color: var(--ui-muted);
      cursor: grab;
      touch-action: none;
      -webkit-user-select: none;
      user-select: none;
    }
    .position {
      min-inline-size: 1.5rem;
      color: var(--ui-muted);
      font-size: 0.8125rem;
      font-variant-numeric: tabular-nums;
      text-align: end;
    }
    .name {
      display: flex;
      flex-wrap: wrap;
      align-items: baseline;
      gap: var(--ui-space-2);
      font-weight: 700;
    }
    .pass {
      color: var(--ui-accent);
      font-size: 0.8125rem;
    }
    .repeat,
    .actions {
      display: flex;
      align-items: center;
    }
    .times {
      min-inline-size: 2.5rem;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
      text-align: center;
    }
    .add {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-end;
      gap: var(--ui-space-2);
    }
    .picker {
      flex: 1 1 12rem;
    }
    @media (max-width: 34rem) {
      .step {
        grid-template-columns: auto auto minmax(0, 1fr);
      }
      .repeat,
      .actions {
        grid-column: 3;
      }
    }
    .cdk-drag-preview {
      border: 2px solid var(--ui-accent);
      box-shadow: var(--ui-elevation-2);
    }
    .cdk-drag-placeholder {
      opacity: 0.35;
    }
    @media (prefers-reduced-motion: no-preference) {
      .steps.cdk-drop-list-dragging .step:not(.cdk-drag-placeholder),
      .cdk-drag-animating {
        transition: transform 0.2s cubic-bezier(0, 0, 0.2, 1);
      }
    }
  `,
})
export class ArrangementCard {
  protected readonly state = inject(ChartEditorState);
  private readonly player = inject(ChartPlayer);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  protected readonly minRepeat = MIN_REPEAT;
  protected readonly maxRepeat = MAX_REPEAT;
  protected readonly addLabel = $localize`:@@arrangement.addLabel:Section to add`;

  private readonly sections = computed(() => this.state.song()?.sections ?? []);

  protected readonly sectionOptions = computed<ChoiceOption<string>[]>(() =>
    this.sections().map((section) => ({ value: section.id, label: section.name })),
  );
  protected readonly toAdd = linkedSignal(() => this.sections()[0]?.id ?? '');

  protected readonly rows = computed<Row[]>(() => {
    const entries = this.state.arrangement();
    const total = entries.length;
    return entries.map((entry, index) => {
      const name = this.sections().find((section) => section.id === entry.sectionId)?.name ?? '';
      const step = index + 1;
      return {
        id: entry.id,
        name,
        repeat: entry.repeat,
        labels: {
          earlier: $localize`:@@arrangement.moveEarlier:Move ${name}:NAME:, step ${step}:STEP: of ${total}:TOTAL:, earlier`,
          later: $localize`:@@arrangement.moveLater:Move ${name}:NAME:, step ${step}:STEP: of ${total}:TOTAL:, later`,
          remove: $localize`:@@arrangement.remove:Remove ${name}:NAME:, step ${step}:STEP: of ${total}:TOTAL:`,
          fewer: $localize`:@@arrangement.fewer:Fewer repeats of ${name}:NAME:, step ${step}:STEP:`,
          more: $localize`:@@arrangement.more:More repeats of ${name}:NAME:, step ${step}:STEP:`,
          repeats: $localize`:@@arrangement.repeats:Repeats of ${name}:NAME:, step ${step}:STEP: of ${total}:TOTAL:`,
        },
      };
    });
  });

  protected readonly summary = computed(() => {
    const song = this.state.song();
    return song ? arrangementSummary(song) : '';
  });

  protected readonly totals = computed(() => {
    const song = this.state.song();
    if (!song) return '';
    return $localize`:@@arrangement.totals:${measureCount(this.measuresPlayed())}:MEASURES: · about ${formatDuration(song)}:DURATION:`;
  });

  private readonly measuresPlayed = computed(() =>
    this.state.arrangement().reduce((sum, entry) => {
      const section = this.sections().find((s) => s.id === entry.sectionId);
      return sum + (section?.measures.length ?? 0) * entry.repeat;
    }, 0),
  );

  protected readonly currentIndex = computed(() => this.player.position()?.arrangementIndex);
  protected readonly currentPass = computed(() => this.player.position()?.pass ?? 1);

  protected setRepeat(row: Row, repeat: number): void {
    this.state.setRepeat(row.id, repeat);
    const now = this.state.arrangement().find((entry) => entry.id === row.id)?.repeat ?? repeat;
    this.announcer.announce($localize`:@@arrangement.announce.repeat:${row.name}:NAME: ×${now}:TIMES:`);
  }

  protected move(from: number, to: number): void {
    const row = this.rows()[from];
    const name = row?.name ?? '';
    this.state.moveInArrangement(from, to);
    if (row) focusMovedRow(this.host, this.injector, row.id, to < from ? 'earlier' : 'later');
    this.announcer.announce($localize`:@@arrangement.announce.moved:${name}:NAME: moved to step ${to + 1}:STEP:`);
  }

  protected remove(row: Row, index: number): void {
    this.state.removeFromArrangement(row.id);
    this.announcer.announce($localize`:@@arrangement.announce.removed:Step ${index + 1}:STEP:, ${row.name}:NAME:, removed`);
  }

  protected add(): void {
    const sectionId = this.toAdd();
    const name = this.sections().find((section) => section.id === sectionId)?.name;
    if (!name) return;
    this.state.addToArrangement(sectionId);
    this.announcer.announce($localize`:@@arrangement.announce.added:${name}:NAME: added as step ${this.state.arrangement().length}:STEP:`);
  }

  protected reset(): void {
    this.state.resetArrangement();
    this.announcer.announce($localize`:@@arrangement.announce.reset:Arrangement reset to the section order`);
  }

  protected onDrop(event: CdkDragDrop<unknown>): void {
    if (event.previousIndex !== event.currentIndex) this.move(event.previousIndex, event.currentIndex);
  }
}
