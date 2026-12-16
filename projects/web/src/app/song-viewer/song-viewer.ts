import { Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { formatChord, METERS, Section } from '@band-charts/music-theory';
import { ChartPlayer } from '@band-charts/playback';
import { Button, Card, Icon, Segmented } from '@band-charts/ui';
import { ChordLabel } from '../shared/chord-label';
import {
  INSTRUMENT_OPTIONS,
  keyName,
  measureCount,
  NOTATION_OPTIONS,
} from '../shared/music-labels';
import { RhythmStrip } from '../shared/rhythm-strip';
import { NotationPreferences } from '../shared/notation-preferences';
import { SongStore } from '../songs/data/song-store';
import { TransportBar } from '../chart-editor/components/transport-bar';
import { ReaderTempo } from './reader-tempo';

/** Practice speeds offered as shortcuts, as a share of the suggested tempo. */
const PRACTICE_SPEEDS = [50, 75, 100] as const;

/**
 * Reading mode: the chart without editing tools. The song's tempo (set in the
 * editor) is suggested and used by default; the reader can change it to
 * practice, and the song itself never changes here.
 */
@Component({
  selector: 'bc-song-viewer',
  imports: [RouterLink, Button, Card, Icon, Segmented, ChordLabel, RhythmStrip, TransportBar],
  templateUrl: './song-viewer.html',
  styleUrl: './song-viewer.css',
})
export class SongViewer {
  /** Route parameter (`songs/:id/view`), bound with withComponentInputBinding(). */
  readonly id = input.required<string>();

  protected readonly player = inject(ChartPlayer);
  protected readonly notation = inject(NotationPreferences).system;
  private readonly store = inject(SongStore);
  private readonly title = inject(Title);
  private readonly announcer = inject(LiveAnnouncer);

  protected readonly tempo = new ReaderTempo();
  protected readonly notations = NOTATION_OPTIONS;
  protected readonly speeds = PRACTICE_SPEEDS;
  protected readonly notationLabel = $localize`:@@editor.notation:Chord notation`;
  protected readonly instruments = INSTRUMENT_OPTIONS;
  protected readonly instrumentLabel = $localize`:@@viewer.instrument:Your instrument`;
  protected readonly notFound = signal(false);

  protected readonly song = computed(() =>
    this.store.loaded() ? this.store.find(this.id()) : undefined,
  );
  protected readonly playingSection = computed(() => this.player.position()?.sectionIndex);
  protected readonly playingMeasure = computed(() => this.player.position()?.measureIndex);

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.open(id));
    });

    effect(() => {
      const song = this.song();
      if (song)
        this.title.setTitle(
          $localize`:@@viewer.pageTitle:${song.title}:TITLE: (reading) | Band Charts`,
        );
    });

    // A new song (or a tempo change saved in the editor) resets the suggestion.
    effect(() => {
      const bpm = this.song()?.bpm;
      if (bpm) untracked(() => this.tempo.suggest(bpm));
    });

    // The player always follows the reader's tempo.
    effect(() => {
      const bpm = this.tempo.current();
      untracked(() => this.player.bpm.set(bpm));
    });
  }

  private async open(id: string): Promise<void> {
    await this.store.load();
    this.notFound.set(!this.store.find(id));
  }

  protected setTempo(bpm: number): void {
    this.tempo.set(bpm);
  }

  protected setSpeed(percent: number): void {
    this.tempo.set((this.tempo.suggested() * percent) / 100);
    this.announcer.announce(
      $localize`:@@viewer.announce.tempo:Tempo set to ${this.tempo.current()}:BPM: BPM`,
    );
  }

  protected resetTempo(): void {
    this.tempo.reset();
    this.announcer.announce(
      $localize`:@@viewer.announce.reset:Back to the suggested tempo, ${this.tempo.current()}:BPM: BPM`,
    );
  }

  protected speedPressed(percent: number): boolean {
    return this.tempo.current() === Math.round((this.tempo.suggested() * percent) / 100);
  }

  protected speedLabel(percent: number): string {
    return percent === 100 ? $localize`:@@viewer.speedFull:Full speed` : `${percent}%`;
  }

  protected summary(section: Section): string {
    const meter = METERS.find((m) => m.beats === section.beats)?.label ?? '';
    return `${keyName(section.key, this.notation())} · ${meter} · ${measureCount(section.measures.length)}`;
  }

  protected measureLabel(section: Section, index: number): string {
    const measure = section.measures[index];
    const chords = measure.slots
      .map((slot) => formatChord(slot.chord, section.key, this.notation()))
      .join(', ');
    const content = chords || $localize`:@@grid.noChord:no chord`;
    return $localize`:@@grid.measureLabel:Measure ${index + 1}:NUMBER:: ${content}:CHORDS:`;
  }

  protected headingId(section: Section): string {
    return `view-section-${section.id}`;
  }
}
