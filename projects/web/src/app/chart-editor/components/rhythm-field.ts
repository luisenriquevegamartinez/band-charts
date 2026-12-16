import { Component, computed, input, linkedSignal, output } from '@angular/core';
import {
  formatRhythm,
  parseRhythm,
  RHYTHM_PRESETS,
  RhythmPattern,
  RhythmPresetId,
  sameRhythm,
  Subdivision,
} from '@band-charts/music-theory';
import { ChoiceOption, Segmented, Select } from '@band-charts/ui';
import { RhythmStrip } from '../../shared/rhythm-strip';

type RhythmChoice = 'none' | 'custom' | RhythmPresetId;

const PRESET_LABELS: Readonly<Record<RhythmPresetId, string>> = {
  pop: $localize`:@@rhythm.preset.pop:Pop / folk`,
  ballad: $localize`:@@rhythm.preset.ballad:Ballad`,
  rock: $localize`:@@rhythm.preset.rock:Rock (accents on 2 and 4)`,
  reggae: $localize`:@@rhythm.preset.reggae:Reggae (off-beats)`,
  waltz: $localize`:@@rhythm.preset.waltz:Waltz (3/4)`,
  funk: $localize`:@@rhythm.preset.funk:Funk (sixteenths)`,
};

/** Rhythm pattern editor for a section: a preset, or a pattern typed as "D-DU-UDU". */
@Component({
  selector: 'bc-rhythm-field',
  imports: [Select, Segmented, RhythmStrip],
  template: `
    <div class="field">
      <ui-select
        [label]="labels.rhythm"
        [options]="choices"
        [value]="choice()"
        (valueChange)="choose($event)"
      />
      @if (rhythm(); as pattern) {
        <ui-segmented
          [label]="labels.subdivision"
          [options]="subdivisions"
          [value]="subdivision()"
          (valueChange)="setSubdivision($event)"
        />
        <div>
          <label class="ui-label" [for]="idPrefix() + '-rhythm'" i18n="@@rhythm.pattern"
            >Pattern</label
          >
          <input
            #patternInput
            class="ui-input pattern"
            spellcheck="false"
            autocapitalize="characters"
            autocomplete="off"
            [id]="idPrefix() + '-rhythm'"
            [value]="text()"
            [attr.aria-invalid]="!!error()"
            [attr.aria-describedby]="idPrefix() + '-rhythm-hint ' + idPrefix() + '-rhythm-error'"
            (change)="apply(patternInput.value)"
          />
          <p class="ui-hint" [id]="idPrefix() + '-rhythm-hint'" i18n="@@rhythm.hint">
            D or x is a hit, - is a rest, X or > before a hit is an accent. Write whole beats; the
            arrows (down on the beat, up in between) come from the position.
          </p>
          <p class="error" [id]="idPrefix() + '-rhythm-error'">{{ error() }}</p>
        </div>
        <bc-rhythm-strip
          [pattern]="pattern"
          [beatsPerMeasure]="beatsPerMeasure()"
          instrument="guitar"
        />
      }
    </div>
  `,
  styles: `
    .field {
      display: grid;
      gap: var(--ui-space-3);
    }
    .pattern {
      font-family: 'Cascadia Mono Variable', ui-monospace, monospace;
      letter-spacing: 0.1em;
    }
    .error {
      margin: 0;
      color: var(--ui-danger);
      font-weight: 600;
    }
    .error:empty {
      display: none;
    }
  `,
})
export class RhythmField {
  readonly rhythm = input<RhythmPattern | undefined>();
  readonly beatsPerMeasure = input(4);
  readonly idPrefix = input.required<string>();
  readonly rhythmChange = output<RhythmPattern | undefined>();

  protected readonly labels = {
    rhythm: $localize`:@@rhythm.label:Rhythm`,
    subdivision: $localize`:@@rhythm.subdivision:Steps per beat`,
  };
  protected readonly choices: ChoiceOption<RhythmChoice>[] = [
    { value: 'none', label: $localize`:@@rhythm.none:Style default (no pattern)` },
    ...RHYTHM_PRESETS.map((preset) => ({ value: preset.id, label: PRESET_LABELS[preset.id] })),
    { value: 'custom', label: $localize`:@@rhythm.custom:Custom` },
  ];
  protected readonly subdivisions: ChoiceOption<Subdivision>[] = [
    { value: 2, label: $localize`:@@rhythm.eighths:Eighths (2)` },
    { value: 4, label: $localize`:@@rhythm.sixteenths:Sixteenths (4)` },
  ];

  protected readonly choice = computed<RhythmChoice>(() => {
    const rhythm = this.rhythm();
    if (!rhythm) return 'none';
    return RHYTHM_PRESETS.find((preset) => sameRhythm(preset.pattern, rhythm))?.id ?? 'custom';
  });
  protected readonly subdivision = computed<Subdivision>(() => this.rhythm()?.subdivision ?? 2);
  protected readonly text = linkedSignal(() => {
    const rhythm = this.rhythm();
    return rhythm ? formatRhythm(rhythm) : '';
  });
  protected readonly error = linkedSignal<RhythmPattern | undefined, string>({
    source: this.rhythm,
    computation: () => '',
  });

  protected choose(choice: RhythmChoice): void {
    if (choice === 'none') this.rhythmChange.emit(undefined);
    else if (choice === 'custom')
      this.rhythmChange.emit(this.rhythm() ?? RHYTHM_PRESETS[0].pattern);
    else this.rhythmChange.emit(RHYTHM_PRESETS.find((preset) => preset.id === choice)?.pattern);
  }

  protected setSubdivision(subdivision: Subdivision): void {
    this.apply(this.text(), subdivision);
  }

  protected apply(text: string, subdivision: Subdivision = this.subdivision()): void {
    this.text.set(text);
    const result = parseRhythm(text, subdivision);
    if ('pattern' in result) {
      this.error.set('');
      this.rhythmChange.emit(result.pattern);
      return;
    }
    switch (result.error) {
      case 'empty':
        this.error.set($localize`:@@rhythm.error.empty:Write at least one beat, for example D-DU.`);
        break;
      case 'invalid-token':
        this.error.set(
          $localize`:@@rhythm.error.token:"${result.token}:TOKEN:" is not a rhythm symbol. Use D, U, x, X, > or -.`,
        );
        break;
      case 'partial-beat':
        this.error.set(
          subdivision === 2
            ? $localize`:@@rhythm.error.beats2:Use whole beats: 2 symbols per beat with eighths.`
            : $localize`:@@rhythm.error.beats4:Use whole beats: 4 symbols per beat with sixteenths.`,
        );
        break;
    }
  }
}
