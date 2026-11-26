import { Component, computed, effect, inject, input, signal, untracked, viewChild } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDropListGroup } from '@angular/cdk/drag-drop';
import { form, FormField, max, min, required, submit } from '@angular/forms/signals';
import { Chord, formatChord, Key } from '@band-charts/music-theory';
import { ChartPlayer } from '@band-charts/playback';
import { Button, Card, Dialog, Icon, Segmented } from '@band-charts/ui';
import { keyName, NOTATION_OPTIONS } from '../shared/music-labels';
import { NotationPreferences } from '../shared/notation-preferences';
import { SongStore } from '../songs/data/song-store';
import { ChartEditorState } from './chart-editor-state';
import { ArrangementCard } from './components/arrangement-card';
import { HarmonyPanel } from './components/harmony-panel';
import { MeasureAction, MeasureInspector } from './components/measure-inspector';
import { SectionCard } from './components/section-card';
import { TransportBar } from './components/transport-bar';

/** Editor page (container): loads the song, wires state, player and the presentational pieces. */
@Component({
  selector: 'bc-chart-editor',
  imports: [RouterLink, CdkDropListGroup, FormField, Button, Card, Dialog, Icon, Segmented, SectionCard, ArrangementCard, HarmonyPanel, MeasureInspector, TransportBar],
  providers: [ChartEditorState],
  templateUrl: './chart-editor.html',
  styleUrl: './chart-editor.css',
  host: { '(document:keydown)': 'onGlobalKeydown($event)' },
})
export class ChartEditor {
  /** Route parameter (`songs/:id`), bound with withComponentInputBinding(). */
  readonly id = input.required<string>();

  protected readonly state = inject(ChartEditorState);
  protected readonly player = inject(ChartPlayer);
  protected readonly notation = inject(NotationPreferences).system;
  private readonly store = inject(SongStore);
  private readonly title = inject(Title);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly inspector = viewChild(MeasureInspector);

  protected readonly notations = NOTATION_OPTIONS;
  protected readonly notationLabel = $localize`:@@editor.notation:Chord notation`;
  protected readonly detailsHeading = $localize`:@@details.heading:Song details`;
  protected readonly notFound = signal(false);
  protected readonly detailsOpen = signal(false);

  /** Every measure's chord drop zone. Nested drop lists are not part of a cdkDropListGroup, so they are connected by id. */
  protected readonly dropTargets = computed(() =>
    (this.state.song()?.sections ?? []).flatMap((section) => section.measures.map((measure) => `slots-${measure.id}`)),
  );

  /** "Key: C major, A minor" for the transpose hint. */
  protected readonly songKeys = computed(() => {
    const keys = [...new Set((this.state.song()?.sections ?? []).map((s) => keyName(s.key, this.notation())))].join(', ');
    return $localize`:@@editor.songKeys:Key: ${keys}:KEYS:`;
  });

  protected readonly playingSection = computed(() => this.player.position()?.sectionIndex);
  protected readonly playingMeasure = computed(() => this.player.position()?.measureIndex);

  // Song details form (Signal Forms).
  protected readonly details = signal({ title: '', artist: '', bpm: 96, notes: '' });
  protected readonly detailsForm = form(this.details, (path) => {
    required(path.title, { message: $localize`:@@details.error.title:The song needs a title.` });
    min(path.bpm, 30, { message: $localize`:@@details.error.bpmMin:Use at least 30 BPM.` });
    max(path.bpm, 300, { message: $localize`:@@details.error.bpmMax:Use at most 300 BPM.` });
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => void this.open(id));
    });

    effect(() => {
      const song = this.state.song();
      if (song) this.title.setTitle(`${song.title} | Band Charts`);
    });

    // Keep the player's tempo in sync with the song.
    effect(() => {
      const bpm = this.state.song()?.bpm;
      if (bpm) untracked(() => this.player.bpm.set(bpm));
    });
  }

  private async open(id: string): Promise<void> {
    await this.store.load();
    const song = this.store.find(id);
    this.notFound.set(!song);
    if (song) this.state.load(song);
  }

  protected openDetails(): void {
    const song = this.state.song();
    if (!song) return;
    this.details.set({ title: song.title, artist: song.artist, bpm: song.bpm, notes: song.notes });
    this.detailsOpen.set(true);
  }

  protected saveDetails(event: Event): void {
    event.preventDefault();
    void submit(this.detailsForm, async () => {
      this.state.updateDetails(this.details());
      this.detailsOpen.set(false);
      this.announcer.announce($localize`:@@details.announce.saved:Song details saved`);
    });
  }

  protected place(chord: Chord): void {
    this.state.placeChord(chord);
    this.announceChord(chord);
  }

  protected modulate(key: Key): void {
    this.state.addSectionInKey(key);
    this.announcer.announce($localize`:@@editor.announce.sectionAdded:Section ${this.state.section()?.name}:NAME: added`);
  }

  protected setChords(chords: Chord[]): void {
    this.state.setMeasureChords(chords);
    this.announcer.announce(chords.length === 0 ? $localize`:@@editor.announce.cleared:Measure cleared` : $localize`:@@editor.announce.updated:Measure updated`);
  }

  protected onAction(action: MeasureAction): void {
    const cursor = this.state.cursor();
    const section = this.state.section();
    if (!cursor || !section) return;
    switch (action) {
      case 'move-earlier':
        this.state.moveMeasure(section.id, cursor.measureIndex, cursor.measureIndex - 1);
        break;
      case 'move-later':
        this.state.moveMeasure(section.id, cursor.measureIndex, cursor.measureIndex + 1);
        break;
      case 'add-after':
        this.state.addMeasureAfter();
        break;
      case 'duplicate':
        this.state.duplicateMeasure();
        break;
      case 'clear':
        this.state.clearMeasure();
        break;
      case 'delete':
        this.state.deleteMeasure();
        break;
      case 'split':
        this.state.splitAtCursor();
        break;
    }
    const now = this.state.cursor();
    this.announcer.announce(
      now
        ? $localize`:@@editor.announce.actionDone:Done. Measure ${now.measureIndex + 1}:MEASURE: of section ${this.state.section()?.name}:SECTION: selected`
        : $localize`:@@editor.announce.done:Done`,
    );
  }

  protected transposeSong(semitones: number): void {
    this.state.transposeSong(semitones);
    this.announcer.announce($localize`:@@editor.announce.transposed:Song transposed. ${this.songKeys()}:KEYS:`);
  }

  protected setBpm(bpm: number): void {
    this.state.setBpm(bpm);
  }

  protected undo(): void {
    if (!this.state.canUndo()) return;
    this.state.undo();
    this.announcer.announce($localize`:@@editor.announce.undone:Undone`);
  }

  protected onGlobalKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest('input, textarea, [contenteditable]')) return;
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !event.shiftKey) {
      event.preventDefault();
      this.undo();
    }
  }

  protected focusEntry(): void {
    this.inspector()?.focusEntry();
  }

  private announceChord(chord: Chord): void {
    const section = this.state.section();
    const cursor = this.state.cursor();
    if (!section || !cursor) return;
    this.announcer.announce(
      $localize`:@@editor.announce.placed:${formatChord(chord, section.key, this.notation())}:CHORD: placed in measure ${cursor.measureIndex + 1}:MEASURE:`,
    );
  }
}
