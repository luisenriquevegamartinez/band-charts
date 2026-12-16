import { Component, computed, input } from '@angular/core';
import {
  bassBeats,
  RhythmPattern,
  rhythmForMeasure,
  RhythmStep,
  strumDirection,
} from '@band-charts/music-theory';
import { Instrument } from '@band-charts/playback';

interface StripRow {
  /** Short visible label, only for piano's two hands. */
  readonly label: string;
  readonly beats: StripStep[][];
  readonly showCounts: boolean;
}

interface StripStep {
  readonly symbol: string;
  readonly accent: boolean;
  readonly rest: boolean;
  readonly count: string;
}

/** Count syllables per step: "1 &" for eighths, "1 e & a" for sixteenths. */
const COUNTS: Record<number, readonly string[]> = {
  2: ['', $localize`:@@rhythm.count.and:&`],
  4: [
    '',
    $localize`:@@rhythm.count.e:e`,
    $localize`:@@rhythm.count.and:&`,
    $localize`:@@rhythm.count.a:a`,
  ],
};

/**
 * One measure of a rhythm pattern, drawn for the player's instrument: guitar
 * as strum arrows (↓ ↑), bass as rhythm slashes, and piano as two rows on the
 * same grid: right-hand chords on top, left-hand bass below. Accents are bold
 * with a ">" mark. Screen readers get the same pattern in words.
 */
@Component({
  selector: 'bc-rhythm-strip',
  template: `
    <p class="visually-hidden">{{ spoken() }}</p>
    <div class="rows" aria-hidden="true">
      @for (row of rows(); track $index) {
        <div class="row">
          @if (row.label) {
            <span class="hand">{{ row.label }}</span>
          }
          <div class="strip">
            @for (beat of row.beats; track $index) {
              <span class="beat">
                @for (step of beat; track $index) {
                  <span class="step" [class.accent]="step.accent" [class.rest]="step.rest">
                    <span class="mark">{{ step.accent ? '>' : '' }}</span>
                    <span class="symbol">{{ step.symbol }}</span>
                    @if (row.showCounts) {
                      <span class="count">{{ step.count }}</span>
                    }
                  </span>
                }
              </span>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
    }
    .rows {
      display: grid;
      gap: var(--ui-space-1);
    }
    .row {
      display: flex;
      align-items: end;
      gap: var(--ui-space-2);
    }
    .hand {
      min-inline-size: 2.25rem;
      padding-block-end: 0.2rem;
      color: var(--ui-muted);
      font-size: 0.75rem;
      font-weight: 700;
    }
    .strip {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ui-space-2);
    }
    .beat {
      display: flex;
      gap: 2px;
      padding-inline: var(--ui-space-1);
      border-inline-start: 2px solid var(--ui-hairline);
    }
    .step {
      display: grid;
      justify-items: center;
      min-inline-size: 1.5rem;
      line-height: 1.1;
    }
    .mark {
      block-size: 0.9rem;
      font-size: 0.75rem;
      font-weight: 700;
    }
    .symbol {
      font-size: 1.375rem;
    }
    .accent .symbol {
      font-weight: 800;
      color: var(--ui-accent);
    }
    .rest .symbol {
      color: var(--ui-muted);
    }
    .count {
      color: var(--ui-muted);
      font-size: 0.75rem;
      font-variant-numeric: tabular-nums;
    }
  `,
})
export class RhythmStrip {
  readonly pattern = input.required<RhythmPattern>();
  /** Beats in the measure the strip shows. */
  readonly beatsPerMeasure = input(4);
  readonly instrument = input<Instrument>('guitar');

  private readonly steps = computed(() => rhythmForMeasure(this.pattern(), this.beatsPerMeasure()));

  private readonly chordBeats = computed<StripStep[][]>(() => {
    const subdivision = this.pattern().subdivision;
    const guitar = this.instrument() === 'guitar';
    const counts = COUNTS[subdivision];
    const beats: StripStep[][] = [];
    this.steps().forEach((step, index) => {
      const position = index % subdivision;
      if (position === 0) beats.push([]);
      beats[beats.length - 1].push({
        symbol: symbolFor(step, index, guitar),
        accent: step === 'accent',
        rest: step === 'rest',
        count: position === 0 ? String(beats.length) : counts[position],
      });
    });
    return beats;
  });

  /** Piano left hand: one bass note on the bass beats, rests elsewhere. */
  private readonly bassRow = computed<StripStep[][]>(() => {
    const bass = new Set(bassBeats(this.beatsPerMeasure()));
    return this.chordBeats().map((beat, beatIndex) =>
      beat.map((step, position) => {
        const plays = position === 0 && bass.has(beatIndex);
        return { symbol: plays ? '/' : '·', accent: false, rest: !plays, count: step.count };
      }),
    );
  });

  protected readonly rows = computed<StripRow[]>(() => {
    if (this.instrument() !== 'piano') {
      return [{ label: '', beats: this.chordBeats(), showCounts: true }];
    }
    return [
      {
        label: $localize`:@@rhythm.hand.rightShort:R.H.`,
        beats: this.chordBeats(),
        showCounts: false,
      },
      {
        label: $localize`:@@rhythm.hand.leftShort:L.H.`,
        beats: this.bassRow(),
        showCounts: true,
      },
    ];
  });

  protected readonly spoken = computed(() => {
    const instrument = this.instrument();
    const guitar = instrument === 'guitar';
    const words = this.steps()
      .map((step, index) => spokenStep(step, index, guitar))
      .join(', ');
    if (guitar) return `${$localize`:@@rhythm.spoken.strum:Strum pattern`}: ${words}`;
    if (instrument !== 'piano')
      return `${$localize`:@@rhythm.spoken.rhythm:Rhythm pattern`}: ${words}`;
    const beats = bassBeats(this.beatsPerMeasure())
      .map((beat) => beat + 1)
      .join(', ');
    return (
      `${$localize`:@@rhythm.spoken.rightHand:Right hand`}: ${words}. ` +
      $localize`:@@rhythm.spoken.leftHand:Left hand: bass on beats ${beats}:BEATS:`
    );
  });
}

function symbolFor(step: RhythmStep, index: number, guitar: boolean): string {
  if (step === 'rest') return '·';
  if (!guitar) return '/';
  return strumDirection(index) === 'down' ? '↓' : '↑';
}

function spokenStep(step: RhythmStep, index: number, guitar: boolean): string {
  if (step === 'rest') return $localize`:@@rhythm.spoken.rest:rest`;
  const word = guitar
    ? strumDirection(index) === 'down'
      ? $localize`:@@rhythm.spoken.down:down`
      : $localize`:@@rhythm.spoken.up:up`
    : $localize`:@@rhythm.spoken.hit:hit`;
  return step === 'accent' ? $localize`:@@rhythm.spoken.accent:${word}:WORD: accented` : word;
}
