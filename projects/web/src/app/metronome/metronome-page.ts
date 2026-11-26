import { Component, computed, inject, signal } from '@angular/core';
import { BeatsPerMeasure } from '@band-charts/music-theory';
import { ChartPlayer } from '@band-charts/playback';
import { Button, Card, Icon, Segmented } from '@band-charts/ui';
import { METER_OPTIONS } from '../shared/music-labels';

/** Standalone metronome for rehearsals, with tap tempo. */
@Component({
  selector: 'bc-metronome-page',
  imports: [Button, Card, Icon, Segmented],
  template: `
    <div class="page">
      <h1 tabindex="-1" id="page-title" i18n="@@metronome.heading">Metronome</h1>
      <ui-card class="panel">
        <p class="bpm" aria-hidden="true">
          <span class="value">{{ player.bpm() }}</span>
          <span class="unit">BPM</span>
        </p>

        <div class="dots" aria-hidden="true">
          @for (beat of dots(); track beat) {
            <span class="dot" [class.down]="beat === 0" [class.on]="running() && player.beatInMeasure() === beat"></span>
          }
        </div>

        <div class="tempo">
          <label class="ui-label" for="metronome-bpm" i18n="@@metronome.tempoLabel">Tempo: {{ player.bpm() }} beats per minute</label>
          <div class="tempo-row">
            <button uiButton icon type="button" aria-label="Slower" i18n-aria-label="@@common.slower" (click)="nudge(-1)"><ui-icon name="minus" /></button>
            <input id="metronome-bpm" type="range" min="30" max="300" step="1" [value]="player.bpm()" (input)="setBpm($any($event.target).valueAsNumber)" />
            <button uiButton icon type="button" aria-label="Faster" i18n-aria-label="@@common.faster" (click)="nudge(1)"><ui-icon name="plus" /></button>
          </div>
        </div>

        <ui-segmented [label]="beatsLabel" [options]="meters" [value]="beats()" (valueChange)="setBeats($event)" />

        <div class="actions">
          <button uiButton variant="accent" type="button" class="start" (click)="toggle()">
            <ui-icon [name]="running() ? 'stop' : 'play'" />
            @if (running()) {
              <ng-container i18n="@@metronome.stop">Stop</ng-container>
            } @else {
              <ng-container i18n="@@metronome.start">Start</ng-container>
            }
          </button>
          <button uiButton type="button" aria-describedby="tap-hint" (click)="tap()">
            <ui-icon name="metronome" /> <ng-container i18n="@@metronome.tap">Tap tempo</ng-container>
          </button>
        </div>
        <p id="tap-hint" class="ui-hint" i18n="@@metronome.tapHint">Tap at least twice in time with the music to set the tempo.</p>
        <p class="visually-hidden" aria-live="polite">{{ announcement() }}</p>
      </ui-card>
    </div>
  `,
  styles: `
    .page {
      display: grid;
      gap: var(--ui-space-4);
      max-inline-size: 36rem;
      margin-inline: auto;
      padding: var(--ui-space-4);
    }
    h1:focus {
      outline: none;
    }
    .panel {
      display: grid;
      gap: var(--ui-space-6);
    }
    .bpm {
      display: flex;
      align-items: baseline;
      justify-content: center;
      gap: var(--ui-space-2);
      margin: 0;
    }
    .value {
      font-size: clamp(3.5rem, 18vw, 6rem);
      font-weight: 800;
      line-height: 1;
      font-variant-numeric: tabular-nums;
    }
    .unit {
      color: var(--ui-muted);
      font-weight: 700;
    }
    .dots {
      display: flex;
      justify-content: center;
      gap: var(--ui-space-3);
    }
    .dot {
      inline-size: 1.25rem;
      block-size: 1.25rem;
      border: 2px solid var(--ui-border);
      border-radius: 50%;
      box-shadow: var(--ui-inset);
    }
    .dot.down {
      inline-size: 1.6rem;
      block-size: 1.6rem;
    }
    .dot.on {
      border-color: var(--ui-accent);
      background: var(--ui-accent);
    }
    .tempo-row {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: center;
      gap: var(--ui-space-2);
    }
    .tempo-row input {
      inline-size: 100%;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--ui-space-3);
    }
    .start {
      min-inline-size: 8rem;
    }
  `,
})
export class MetronomePage {
  protected readonly player = inject(ChartPlayer);
  protected readonly meters = METER_OPTIONS;
  protected readonly beatsLabel = $localize`:@@metronome.beatsLabel:Beats per measure`;
  protected readonly beats = signal<BeatsPerMeasure>(4);
  protected readonly announcement = signal('');
  protected readonly running = computed(() => this.player.metronomeOnly() && this.player.status() !== 'stopped');
  protected readonly dots = computed(() => Array.from({ length: this.beats() }, (_, i) => i));
  private taps: number[] = [];

  protected toggle(): void {
    if (this.running()) void this.player.stop();
    else void this.player.startMetronome(this.beats());
  }

  protected setBeats(beats: BeatsPerMeasure): void {
    this.beats.set(beats);
    if (this.running()) void this.player.startMetronome(beats);
  }

  protected nudge(delta: number): void {
    this.setBpm(this.player.bpm() + delta);
  }

  protected setBpm(value: number): void {
    if (Number.isFinite(value)) this.player.bpm.set(Math.round(Math.max(30, Math.min(300, value))));
  }

  /** Averages the intervals of the last taps (resets after a 2-second pause). */
  protected tap(): void {
    const now = performance.now();
    if (this.taps.length > 0 && now - (this.taps.at(-1) ?? 0) > 2000) this.taps = [];
    this.taps = [...this.taps.slice(-5), now];
    if (this.taps.length < 2) return;
    const intervals = this.taps.slice(1).map((t, i) => t - this.taps[i]);
    const average = intervals.reduce((sum, v) => sum + v, 0) / intervals.length;
    this.setBpm(60000 / average);
    this.announcement.set($localize`:@@metronome.announce.tempo:Tempo set to ${this.player.bpm()}:BPM: BPM`);
  }
}
