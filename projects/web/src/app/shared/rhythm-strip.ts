import { Component, computed, input } from '@angular/core';
import {
  RhythmPattern,
  rhythmForMeasure,
  RhythmStep,
  strumDirection,
} from '@band-charts/music-theory';
import { Instrument } from '@band-charts/playback';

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
 * as strum arrows (↓ ↑), piano and bass as rhythm slashes. Accents are bold
 * with a ">" mark. Screen readers get the same pattern in words.
 */
@Component({
  selector: 'bc-rhythm-strip',
  template: `
    <p class="visually-hidden">{{ spoken() }}</p>
    <div class="strip" aria-hidden="true">
      @for (beat of beats(); track $index) {
        <span class="beat">
          @for (step of beat; track $index) {
            <span class="step" [class.accent]="step.accent" [class.rest]="step.rest">
              <span class="mark">{{ step.accent ? '>' : '' }}</span>
              <span class="symbol">{{ step.symbol }}</span>
              <span class="count">{{ step.count }}</span>
            </span>
          }
        </span>
      }
    </div>
  `,
  styles: `
    :host {
      display: block;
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

  protected readonly beats = computed<StripStep[][]>(() => {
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

  protected readonly spoken = computed(() => {
    const guitar = this.instrument() === 'guitar';
    const words = this.steps().map((step, index) => spokenStep(step, index, guitar));
    const prefix = guitar
      ? $localize`:@@rhythm.spoken.strum:Strum pattern`
      : $localize`:@@rhythm.spoken.rhythm:Rhythm pattern`;
    return `${prefix}: ${words.join(', ')}`;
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
