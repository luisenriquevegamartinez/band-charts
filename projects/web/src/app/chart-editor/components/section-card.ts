import { Component, computed, DOCUMENT, inject, input, signal, viewChild } from '@angular/core';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import {
  BeatsPerMeasure,
  formatChartText,
  letterName,
  METERS,
  Mode,
  NotationSystem,
  RhythmPattern,
  Section,
  solfegeName,
  StyleId,
} from '@band-charts/music-theory';
import { ChartPlayer } from '@band-charts/playback';
import { Button, Card, ChoiceOption, Dialog, Icon, Segmented, Select } from '@band-charts/ui';
import { keyName, measureCount, METER_OPTIONS, MODE_OPTIONS, SECTION_NAME_SUGGESTIONS, STYLE_OPTIONS, styleName } from '../../shared/music-labels';
import { ChartEditorState } from '../chart-editor-state';
import { MeasureGrid, MeasureKeyCommand, SlotDrop } from './measure-grid';
import { RhythmField } from './rhythm-field';
import { RhythmStrip } from '../../shared/rhythm-strip';

/** One section of the song: summary header, the measure grid and its settings dialogs. */
@Component({
  selector: 'bc-section-card',
  imports: [Card, Button, Icon, Dialog, Select, Segmented, MeasureGrid, RhythmField, RhythmStrip],
  template: `
    <ui-card>
      <section [attr.aria-labelledby]="headingId()">
        <header class="header">
          <div class="title">
            <h2 [id]="headingId()" class="name">{{ text().heading }}</h2>
            <p class="summary">{{ summary() }}</p>
          </div>
          <div class="tools">
            <button uiButton small type="button" [attr.aria-label]="text().play" (click)="playSection()">
              <ui-icon name="play" />
              <span class="label" i18n="@@section.play">Play</span>
            </button>
            <button uiButton small type="button" [attr.aria-label]="text().editText" (click)="openText()">
              <ui-icon name="text" />
              <span class="label" i18n="@@section.text">Text</span>
            </button>
            <button uiButton small type="button" [attr.aria-label]="text().settings" (click)="settingsOpen.set(true)">
              <ui-icon name="settings" />
              <span class="label" i18n="@@section.settings">Settings</span>
            </button>
          </div>
        </header>

        @if (section().rhythm; as rhythm) {
          <bc-rhythm-strip class="rhythm" [pattern]="rhythm" [beatsPerMeasure]="section().beats" [instrument]="instrument()" />
        }

        <bc-measure-grid
          [section]="section()"
          [notation]="notation()"
          [selectedIndex]="selectedIndex()"
          [playingIndex]="playingIndex()"
          hintId="measure-shortcuts"
          [connectedSlots]="dropTargets()"
          (selectMeasure)="state.select(section().id, $event)"
          (moveMeasure)="move($event.from, $event.to)"
          (command)="onCommand($event.command, $event.index)"
          (slotDrop)="onSlotDrop($event)"
        />

        @if (section().measures.length === 0) {
          <p class="empty" i18n="@@section.empty">This section has no measures yet.</p>
        }
        <button uiButton small variant="flat" type="button" class="add" (click)="addMeasure()">
          <ui-icon name="plus" /> <ng-container i18n="@@section.addMeasure">Add measure to section {{ section().name }}</ng-container>
        </button>
      </section>
    </ui-card>

    <ui-dialog [heading]="text().settingsHeading" [(open)]="settingsOpen">
      <div class="form">
        <div>
          <label class="ui-label" [for]="nameId()" i18n="@@section.name">Name</label>
          <input #name class="ui-input" [id]="nameId()" [value]="section().name" (change)="rename(name.value)" maxlength="24" [attr.list]="nameId() + '-suggestions'" autocomplete="off" />
          <datalist [id]="nameId() + '-suggestions'">
            @for (suggestion of nameSuggestions; track suggestion) {
              <option [value]="suggestion"></option>
            }
          </datalist>
        </div>
        <div class="row">
          <ui-select [label]="labels.key" [options]="tonics()" [value]="section().key.tonic" (valueChange)="setTonic($event)" />
          <ui-segmented [label]="labels.mode" [options]="modes" [value]="section().key.mode" (valueChange)="setMode($event)" />
        </div>
        <ui-select [label]="labels.rules" [options]="styles" [value]="section().style" (valueChange)="setStyle($event)" />
        <ui-segmented [label]="labels.meter" [options]="meters" [value]="section().beats" (valueChange)="setBeats($event)" />
        <bc-rhythm-field [idPrefix]="headingId()" [rhythm]="section().rhythm" [beatsPerMeasure]="section().beats" (rhythmChange)="setRhythm($event)" />
        <div>
          <span class="ui-label" [id]="transposeId()" i18n="@@section.transpose">Transpose chords and key</span>
          <div class="buttons" role="group" [attr.aria-labelledby]="transposeId()">
            <button uiButton small type="button" (click)="transpose(-1)"><ui-icon name="minus" /> <ng-container i18n="@@section.transposeDown">Half step down</ng-container></button>
            <button uiButton small type="button" (click)="transpose(1)"><ui-icon name="plus" /> <ng-container i18n="@@section.transposeUp">Half step up</ng-container></button>
          </div>
        </div>
        <div class="buttons" role="group" aria-label="Section actions" i18n-aria-label="@@section.actions">
          <button uiButton small type="button" [disabled]="index() === 0" (click)="moveSection(-1)"><ui-icon name="arrow-left" /> <ng-container i18n="@@section.moveEarlier">Move earlier</ng-container></button>
          <button uiButton small type="button" [disabled]="index() === total() - 1" (click)="moveSection(1)"><ui-icon name="arrow-right" /> <ng-container i18n="@@section.moveLater">Move later</ng-container></button>
          <button uiButton small type="button" (click)="duplicate()"><ui-icon name="copy" /> <ng-container i18n="@@section.duplicate">Duplicate</ng-container></button>
          <button uiButton small type="button" [disabled]="total() <= 1" (click)="remove()"><ui-icon name="trash" /> <ng-container i18n="@@section.delete">Delete section</ng-container></button>
        </div>
      </div>
      <button uiDialogActions uiButton variant="accent" type="button" (click)="settingsOpen.set(false)" i18n="@@common.done">Done</button>
    </ui-dialog>

    <ui-dialog [heading]="text().textHeading" [(open)]="textOpen">
      <form class="form" [id]="textFormId()" (submit)="applyText($event)">
        <label class="ui-label" [for]="textId()" i18n="@@section.chart">Chart</label>
        <textarea
          #chart
          class="ui-input"
          rows="5"
          spellcheck="false"
          autocapitalize="off"
          [id]="textId()"
          [attr.aria-describedby]="textHintId()"
          [value]="chartText()"
        ></textarea>
        <p class="ui-hint" [id]="textHintId()" i18n="@@section.chartHint">
          One box per measure: | C | Am F | G7 | % |. "%" repeats the previous measure, "-" leaves it empty. Plain "C F G C" also works.
        </p>
        @if (textError()) {
          <p class="error" role="alert">{{ textError() }}</p>
        }
      </form>
      <button uiDialogActions uiButton type="button" (click)="textOpen.set(false)" i18n="@@common.cancel">Cancel</button>
      <button uiDialogActions uiButton variant="accent" type="submit" [attr.form]="textFormId()" i18n="@@common.apply">Apply</button>
    </ui-dialog>
  `,
  styles: `
    :host {
      display: block;
    }
    .header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--ui-space-3);
      margin-block-end: var(--ui-space-3);
    }
    .name {
      font-size: 1.25rem;
    }
    .summary {
      margin: 0;
      color: var(--ui-muted);
      font-size: 0.875rem;
    }
    .tools,
    .buttons {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ui-space-2);
    }
    @media (max-width: 30rem) {
      .tools .label {
        position: absolute;
        clip-path: inset(50%);
        inline-size: 1px;
        block-size: 1px;
        overflow: hidden;
      }
    }
    .add {
      margin-block-start: var(--ui-space-2);
    }
    .rhythm {
      margin-block-end: var(--ui-space-3);
    }
    .empty {
      color: var(--ui-muted);
    }
    .form {
      display: grid;
      gap: var(--ui-space-4);
    }
    .row {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
      gap: var(--ui-space-4);
    }
    .error {
      margin: 0;
      color: var(--ui-danger);
      font-weight: 600;
    }
  `,
})
export class SectionCard {
  readonly section = input.required<Section>();
  readonly index = input.required<number>();
  readonly total = input.required<number>();
  readonly notation = input.required<NotationSystem>();
  readonly selectedIndex = input<number | undefined>();
  readonly playingIndex = input<number | undefined>();
  readonly dropTargets = input<string[]>([]);

  protected readonly state = inject(ChartEditorState);
  private readonly player = inject(ChartPlayer);
  protected readonly instrument = this.player.instrument;
  private readonly announcer = inject(LiveAnnouncer);
  private readonly document = inject(DOCUMENT);
  private readonly grid = viewChild.required(MeasureGrid);

  protected readonly settingsOpen = signal(false);
  protected readonly textOpen = signal(false);
  protected readonly textError = signal('');
  protected readonly chartText = signal('');

  protected readonly modes = MODE_OPTIONS;
  protected readonly nameSuggestions = SECTION_NAME_SUGGESTIONS;
  protected readonly meters = METER_OPTIONS;
  protected readonly styles = STYLE_OPTIONS;
  protected readonly labels = {
    key: $localize`:@@section.key:Key`,
    mode: $localize`:@@section.mode:Mode`,
    rules: $localize`:@@section.rules:Harmony rules`,
    meter: $localize`:@@section.meter:Time signature (all measures)`,
  };

  /** Texts that include the section name. Accessible names start with the visible label (WCAG 2.5.3). */
  protected readonly text = computed(() => {
    const name = this.section().name;
    return {
      heading: $localize`:@@section.heading:Section ${name}:NAME:`,
      play: $localize`:@@section.playLabel:Play section ${name}:NAME:`,
      editText: $localize`:@@section.textLabel:Text of section ${name}:NAME:`,
      settings: $localize`:@@section.settingsLabel:Settings for section ${name}:NAME:`,
      settingsHeading: $localize`:@@section.settingsHeading:Section ${name}:NAME: settings`,
      textHeading: $localize`:@@section.textHeading:Section ${name}:NAME: as text`,
    };
  });

  protected readonly headingId = computed(() => `section-${this.section().id}`);
  protected readonly nameId = computed(() => `${this.headingId()}-name`);
  protected readonly transposeId = computed(() => `${this.headingId()}-transpose`);
  protected readonly textId = computed(() => `${this.headingId()}-text`);
  protected readonly textHintId = computed(() => `${this.headingId()}-text-hint`);
  protected readonly textFormId = computed(() => `${this.headingId()}-text-form`);

  protected readonly tonics = computed<ChoiceOption<number>[]>(() => {
    const flats = this.section().key.mode === 'major' ? [1, 3, 5, 8, 10] : [0, 2, 5, 7, 10];
    return Array.from({ length: 12 }, (_, tonic) => {
      const accidental = flats.includes(tonic) ? 'flat' : 'sharp';
      const label = this.notation() === 'solfege' ? solfegeName(tonic, accidental) : letterName(tonic, accidental);
      return { value: tonic, label };
    });
  });

  protected readonly summary = computed(() => {
    const section = this.section();
    const meter = METERS.find((m) => m.beats === section.beats)?.label ?? '';
    const bars = section.measures.length;
    return `${keyName(section.key, this.notation())} · ${styleName(section.style)} · ${meter} · ${measureCount(bars)}`;
  });

  protected playSection(): void {
    const song = this.state.song();
    if (song) void this.player.play(song, { sectionIndex: this.index() });
  }

  protected openText(): void {
    this.chartText.set(formatChartText(this.section().measures, this.section().key, 'letter'));
    this.textError.set('');
    this.textOpen.set(true);
  }

  protected applyText(event: Event): void {
    event.preventDefault();
    const textarea = (event.target as HTMLFormElement).querySelector('textarea');
    const invalid = this.state.replaceFromText(this.section().id, textarea?.value ?? '');
    if (invalid.length > 0) {
      this.textError.set($localize`:@@section.textInvalid:Some tokens are not chords and were left empty: ${invalid.join(', ')}:TOKENS:`);
      return;
    }
    this.textOpen.set(false);
    this.announcer.announce($localize`:@@section.announce.fromText:Section ${this.section().name}:NAME: updated from text`);
  }

  protected addMeasure(): void {
    const section = this.section();
    this.state.select(section.id, Math.max(0, section.measures.length - 1));
    this.state.addMeasureAfter();
    this.grid().focusMeasure(this.section().measures.length - 1);
    this.announcer.announce($localize`:@@section.announce.measureAdded:Measure ${this.section().measures.length}:MEASURE: added`);
  }

  protected move(from: number, to: number): void {
    this.state.moveMeasure(this.section().id, from, to);
    this.grid().focusMeasure(to);
    this.announcer.announce($localize`:@@section.announce.moved:Measure moved to position ${to + 1}:POSITION:`);
  }

  protected onCommand(command: MeasureKeyCommand, index: number): void {
    const section = this.section();
    this.state.select(section.id, index);
    switch (command) {
      case 'move-earlier':
        if (index > 0) this.move(index, index - 1);
        break;
      case 'move-later':
        if (index < section.measures.length - 1) this.move(index, index + 1);
        break;
      case 'clear':
        this.state.clearMeasure();
        this.announcer.announce($localize`:@@section.announce.cleared:Measure ${index + 1}:MEASURE: cleared`);
        break;
      case 'delete':
        this.state.deleteMeasure();
        this.grid().focusMeasure(Math.min(index, this.section().measures.length - 1));
        this.announcer.announce($localize`:@@section.announce.deleted:Measure ${index + 1}:MEASURE: deleted`);
        break;
      case 'edit':
        this.document.getElementById('chord-entry')?.focus();
        break;
    }
  }

  protected onSlotDrop({ target, slotIndex, data }: SlotDrop): void {
    if (data.kind === 'chord') this.state.dropChord(target.sectionId, target.measureIndex, slotIndex, data.chord);
    if (data.kind === 'slot') {
      this.state.moveSlot(data, { sectionId: target.sectionId, measureIndex: target.measureIndex, slotIndex });
    }
  }

  protected rename(name: string): void {
    const trimmed = name.trim();
    if (trimmed) this.state.updateSectionFields(this.section().id, { name: trimmed });
  }

  protected setTonic(tonic: number): void {
    this.state.updateSectionFields(this.section().id, { key: { ...this.section().key, tonic } });
  }

  protected setMode(mode: Mode): void {
    this.state.updateSectionFields(this.section().id, { key: { ...this.section().key, mode } });
  }

  protected setStyle(style: StyleId): void {
    this.state.updateSectionFields(this.section().id, { style });
  }

  protected setRhythm(rhythm: RhythmPattern | undefined): void {
    this.state.updateSectionFields(this.section().id, { rhythm });
  }

  protected setBeats(beats: BeatsPerMeasure): void {
    this.state.setSectionBeats(this.section().id, beats);
  }

  protected transpose(semitones: number): void {
    this.state.transpose(this.section().id, semitones);
    this.announcer.announce(
      $localize`:@@section.announce.transposed:Section ${this.section().name}:NAME: is now in ${keyName(this.section().key, this.notation())}:KEY:`,
    );
  }

  protected moveSection(offset: number): void {
    this.state.moveSection(this.section().id, offset);
  }

  protected duplicate(): void {
    this.state.duplicateSection(this.section().id);
    this.settingsOpen.set(false);
    this.announcer.announce($localize`:@@section.announce.duplicated:Section ${this.section().name}:NAME: duplicated`);
  }

  protected remove(): void {
    const name = this.section().name;
    this.settingsOpen.set(false);
    this.state.deleteSection(this.section().id);
    this.announcer.announce($localize`:@@section.announce.sectionDeleted:Section ${name}:NAME: deleted`);
  }
}
