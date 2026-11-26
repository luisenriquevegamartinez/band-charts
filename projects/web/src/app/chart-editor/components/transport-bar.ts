import { afterNextRender, Component, computed, DestroyRef, DOCUMENT, ElementRef, inject, input, output, signal } from '@angular/core';
import { Toolbar, ToolbarWidget } from '@angular/aria/toolbar';
import { Song } from '@band-charts/music-theory';
import { ChartPlayer } from '@band-charts/playback';
import { Button, Dialog, Icon, Segmented } from '@band-charts/ui';
import { INSTRUMENT_OPTIONS } from '../../shared/music-labels';

/** Fixed playback bar: play/stop, tempo, metronome and loop, plus a dialog with the rest. */
@Component({
  selector: 'bc-transport-bar',
  imports: [Toolbar, ToolbarWidget, Button, Icon, Dialog, Segmented],
  template: `
    <div ngToolbar class="bar" aria-label="Playback" i18n-aria-label="@@transport.label" [wrap]="true">
      <button
        ngToolbarWidget
        uiButton
        variant="accent"
        type="button"
        class="play"
        (click)="togglePlay()"
      >
        <ui-icon [name]="playing() ? 'stop' : 'play'" />
        @if (playing()) {
          <ng-container i18n="@@transport.stop">Stop</ng-container>
        } @else {
          <ng-container i18n="@@transport.play">Play</ng-container>
        }
      </button>

      <div class="tempo" role="group" aria-labelledby="tempo-label">
        <span id="tempo-label" class="tempo-label" i18n="@@transport.bpm">BPM</span>
        <button ngToolbarWidget uiButton icon small variant="flat" type="button" aria-label="Slower" i18n-aria-label="@@common.slower" (click)="nudge(-4)">
          <ui-icon name="minus" />
        </button>
        <input
          class="ui-input bpm"
          type="number"
          inputmode="numeric"
          min="30"
          max="300"
          aria-labelledby="tempo-label"
          [value]="bpm()"
          (change)="setBpm($any($event.target).valueAsNumber)"
        />
        <button ngToolbarWidget uiButton icon small variant="flat" type="button" aria-label="Faster" i18n-aria-label="@@common.faster" (click)="nudge(4)">
          <ui-icon name="plus" />
        </button>
      </div>

      <button
        ngToolbarWidget
        uiButton
        icon
        type="button"
        aria-label="Metronome with the song" i18n-aria-label="@@transport.metronomeWithSong"
        [attr.aria-pressed]="player.metronome()"
        (click)="player.metronome.update((on) => !on)"
      >
        <ui-icon name="metronome" />
      </button>
      <button ngToolbarWidget uiButton small type="button" class="solo" (click)="toggleMetronomeOnly()">
        <ui-icon [name]="player.metronomeOnly() ? 'stop' : 'metronome'" />
        @if (player.metronomeOnly()) {
          <ng-container i18n="@@transport.stopMetronome">Stop metronome</ng-container>
        } @else {
          <ng-container i18n="@@transport.metronomeOnly">Metronome only</ng-container>
        }
      </button>
      <button
        ngToolbarWidget
        uiButton
        icon
        type="button"
        aria-label="Loop" i18n-aria-label="@@transport.loop"
        [attr.aria-pressed]="player.loop()"
        (click)="player.loop.update((on) => !on)"
      >
        <ui-icon name="loop" />
      </button>
      <button ngToolbarWidget uiButton icon type="button" aria-label="Playback options" i18n-aria-label="@@transport.options" (click)="optionsOpen.set(true)">
        <ui-icon name="settings" />
      </button>

      <span class="beats" aria-hidden="true">
        @for (beat of beatDots(); track $index) {
          <span class="dot" [class.on]="running() && player.beatInMeasure() === beat" [class.down]="beat === 0"></span>
        }
      </span>
    </div>

    <ui-dialog [heading]="labels.options" [(open)]="optionsOpen">
      <div class="options">
        <ui-segmented [label]="labels.sound" [options]="instruments" [value]="player.instrument()" (valueChange)="player.setInstrument($event)" />
        <label class="check">
          <input type="checkbox" [checked]="player.countIn()" (change)="player.countIn.set($any($event.target).checked)" />
          <ng-container i18n="@@transport.countIn">Count-in measure before playing</ng-container>
        </label>
        <div>
          <label class="ui-label" for="volume" i18n="@@transport.volume">Volume</label>
          <input id="volume" type="range" min="0" max="1" step="0.05" [value]="player.volume()" (input)="player.volume.set($any($event.target).valueAsNumber)" />
          <p class="ui-hint" i18n="@@transport.volumeHint">Applies the next time playback starts.</p>
        </div>
      </div>
      <button uiDialogActions uiButton variant="accent" type="button" (click)="optionsOpen.set(false)" i18n="@@common.done">Done</button>
    </ui-dialog>
  `,
  styles: `
    :host {
      position: fixed;
      inset-inline: 0;
      inset-block-end: 0;
      z-index: 10;
      padding: var(--ui-space-2) max(var(--ui-space-3), env(safe-area-inset-right, 0px))
        max(var(--ui-space-2), env(safe-area-inset-bottom, 0px)) max(var(--ui-space-3), env(safe-area-inset-left, 0px));
      border-block-start: 1px solid var(--ui-hairline);
      background: var(--ui-surface);
      box-shadow: 0 -6px 18px var(--ui-shade);
    }
    .bar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: center;
      gap: var(--ui-space-2);
      max-inline-size: 80rem;
      margin-inline: auto;
    }
    .play {
      min-inline-size: 6.5rem;
    }
    .tempo {
      display: flex;
      align-items: center;
      gap: var(--ui-space-1);
    }
    .tempo-label {
      color: var(--ui-muted);
      font-size: 0.75rem;
      font-weight: 700;
    }
    .bpm {
      inline-size: 4.25rem;
      text-align: center;
      font-variant-numeric: tabular-nums;
    }
    .beats {
      display: flex;
      gap: 6px;
      padding-inline: var(--ui-space-2);
    }
    .dot {
      inline-size: 10px;
      block-size: 10px;
      border: 1px solid var(--ui-border);
      border-radius: 50%;
    }
    .dot.on {
      border-color: var(--ui-accent);
      background: var(--ui-accent);
    }
    .dot.down {
      inline-size: 12px;
      block-size: 12px;
    }
    @media (max-width: 26rem) {
      .bar {
        gap: var(--ui-space-1);
      }
      .solo {
        padding-inline: var(--ui-space-2);
      }
      .play {
        min-inline-size: 0;
      }
      .tempo-label,
      .beats {
        display: none;
      }
      .bpm {
        inline-size: 3.5rem;
      }
    }
    .options {
      display: grid;
      gap: var(--ui-space-4);
    }
    .check {
      display: flex;
      align-items: center;
      gap: var(--ui-space-2);
      min-block-size: var(--ui-target);
    }
  `,
})
export class TransportBar {
  readonly song = input.required<Song>();
  readonly bpm = input.required<number>();
  readonly beatsPerMeasure = input(4);
  readonly bpmChange = output<number>();

  protected readonly player = inject(ChartPlayer);
  protected readonly optionsOpen = signal(false);
  protected readonly instruments = INSTRUMENT_OPTIONS;
  protected readonly labels = {
    options: $localize`:@@transport.optionsHeading:Playback options`,
    sound: $localize`:@@transport.sound:Sound`,
  };

  protected readonly playing = computed(() => this.player.status() !== 'stopped' && !this.player.metronomeOnly());
  /** Song or metronome-only: drives the beat dots. */
  protected readonly running = computed(() => this.player.status() !== 'stopped');

  constructor() {
    // Publish the bar's real height so the page can reserve that space and keep
    // focused elements from hiding behind it (WCAG 2.4.11), even when it wraps.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const root = inject(DOCUMENT).documentElement;
    const observer = new ResizeObserver(([entry]) =>
      root.style.setProperty('--ui-bottom-bar', `${Math.ceil(entry.borderBoxSize[0].blockSize)}px`),
    );
    afterNextRender(() => observer.observe(host));
    inject(DestroyRef).onDestroy(() => {
      observer.disconnect();
      root.style.removeProperty('--ui-bottom-bar');
    });
  }
  protected readonly beatDots = computed(() => Array.from({ length: this.beatsPerMeasure() }, (_, i) => i));

  protected togglePlay(): void {
    if (this.playing()) void this.player.stop();
    else void this.player.play(this.song());
  }

  protected toggleMetronomeOnly(): void {
    if (this.player.metronomeOnly()) void this.player.stop();
    else void this.player.startMetronome(this.beatsPerMeasure());
  }

  protected nudge(delta: number): void {
    this.setBpm(this.bpm() + delta);
  }

  protected setBpm(value: number): void {
    if (!Number.isFinite(value)) return;
    const bpm = Math.round(Math.max(30, Math.min(300, value)));
    this.player.bpm.set(bpm);
    this.bpmChange.emit(bpm);
  }
}
