import { computed, inject, Service, signal } from '@angular/core';
import {
  addArrangementEntry,
  appendSectionsToArrangement,
  BeatsPerMeasure,
  canAddChord,
  changeBeats,
  Chord,
  createMeasure,
  createSection,
  harmonyStyle,
  insertChord,
  Key,
  Measure,
  measureChords,
  moveItem,
  nextSectionName,
  parseChartText,
  randomId,
  removeSlot,
  Section,
  Song,
  splitSection,
  suggestNextChords,
  transposeSection,
  transposeSong,
  withChords,
  effectiveArrangement,
  moveArrangementEntry,
  pruneArrangement,
  removeArrangementEntry,
  resetArrangement,
  setArrangementRepeat,
  hasExplicitArrangement,
} from '@band-charts/music-theory';
import { SongStore } from '../songs/data/song-store';

export interface Cursor {
  readonly sectionId: string;
  readonly measureIndex: number;
}

const HISTORY_LIMIT = 100;

/**
 * Editing state for one song: the draft, the cursor (selected measure) and an
 * undo history. Every change is saved right away through SongStore.
 * Provided by the editor page, so each open song gets its own instance.
 */
@Service({ autoProvided: false })
export class ChartEditorState {
  private readonly store = inject(SongStore);

  readonly song = signal<Song | undefined>(undefined);
  readonly cursor = signal<Cursor | undefined>(undefined);
  private readonly history = signal<readonly Song[]>([]);
  readonly canUndo = computed(() => this.history().length > 0);

  readonly section = computed(() => {
    const song = this.song();
    const cursor = this.cursor();
    return song?.sections.find((s) => s.id === cursor?.sectionId) ?? song?.sections[0];
  });
  readonly sectionIndex = computed(() => this.song()?.sections.findIndex((s) => s.id === this.section()?.id) ?? -1);
  readonly measure = computed<Measure | undefined>(() => {
    const cursor = this.cursor();
    return cursor ? this.section()?.measures[cursor.measureIndex] : undefined;
  });

  /** Where the next placed chord goes: the selected measure if empty, else the one after it. */
  private readonly insertionIndex = computed(() => {
    const cursor = this.cursor();
    const measure = this.measure();
    if (!cursor) return this.section()?.measures.length ?? 0;
    return measure && measure.slots.length === 0 ? cursor.measureIndex : cursor.measureIndex + 1;
  });

  readonly suggestions = computed(() => {
    const section = this.section();
    if (!section) return [];
    const previous = section.measures.slice(0, this.insertionIndex()).flatMap(measureChords);
    return suggestNextChords({ key: section.key, style: harmonyStyle(section.style), previous, position: this.insertionIndex() }, 12);
  });

  load(song: Song): void {
    this.song.set(song);
    this.history.set([]);
    const first = song.sections[0];
    this.cursor.set(first && first.measures.length > 0 ? { sectionId: first.id, measureIndex: 0 } : undefined);
  }

  select(sectionId: string, measureIndex: number): void {
    this.cursor.set({ sectionId, measureIndex });
  }

  undo(): void {
    const history = this.history();
    const previous = history.at(-1);
    if (!previous) return;
    this.history.set(history.slice(0, -1));
    this.song.set(previous);
    this.clampCursor();
    void this.store.save(previous);
  }

  // Song-level edits

  updateDetails(details: Pick<Song, 'title' | 'artist' | 'bpm' | 'notes'>): void {
    this.update((song) => ({ ...song, ...details }));
  }

  /** Moves every section (keys and chords) by the same interval. */
  transposeSong(semitones: number): void {
    this.update((song) => transposeSong(song, semitones));
  }

  setBpm(bpm: number): void {
    this.update((song) => ({ ...song, bpm: Math.round(Math.max(30, Math.min(300, bpm))) }));
  }

  // Placing chords

  /** Fast entry: fills the selected measure if empty, otherwise the next one (adding it if needed). */
  placeChord(chord: Chord): void {
    const section = this.section();
    if (!section) return;
    const index = this.insertionIndex();
    this.updateSection(section.id, (s) => {
      const measures = [...s.measures];
      const target = measures[index];
      if (target && target.slots.length === 0) measures[index] = withChords(target, [chord]);
      else measures.splice(index, 0, createMeasure(s.beats, [chord]));
      return { ...s, measures };
    });
    this.cursor.set({ sectionId: section.id, measureIndex: index });
  }

  /** Adds a chord inside the selected measure (two chords per bar, etc.). */
  addChordToMeasure(chord: Chord): boolean {
    const cursor = this.cursor();
    const measure = this.measure();
    if (!cursor || !measure || !canAddChord(measure)) return false;
    this.updateMeasure(cursor.sectionId, cursor.measureIndex, (m) => insertChord(m, chord, m.slots.length));
    return true;
  }

  setMeasureChords(chords: readonly Chord[]): void {
    const cursor = this.cursor();
    if (!cursor) return;
    this.updateMeasure(cursor.sectionId, cursor.measureIndex, (m) => withChords(m, chords.slice(0, m.beats)));
  }

  dropChord(sectionId: string, measureIndex: number, slotIndex: number, chord: Chord): void {
    this.updateMeasure(sectionId, measureIndex, (m) => insertChord(m, chord, slotIndex));
    this.cursor.set({ sectionId, measureIndex });
  }

  moveSlot(from: { sectionId: string; measureIndex: number; slotIndex: number }, to: { sectionId: string; measureIndex: number; slotIndex: number }): void {
    const song = this.song();
    const source = song?.sections.find((s) => s.id === from.sectionId)?.measures[from.measureIndex];
    const slot = source?.slots[from.slotIndex];
    if (!slot) return;
    if (from.sectionId === to.sectionId && from.measureIndex === to.measureIndex) {
      this.updateMeasure(from.sectionId, from.measureIndex, (m) => withChords(m, moveItem(measureChords(m), from.slotIndex, to.slotIndex)));
      return;
    }
    this.update((current) => {
      let next = current;
      next = mapMeasure(next, from.sectionId, from.measureIndex, (m) => removeSlot(m, slot.id));
      next = mapMeasure(next, to.sectionId, to.measureIndex, (m) => insertChord(m, slot.chord, to.slotIndex));
      return next;
    });
    this.cursor.set({ sectionId: to.sectionId, measureIndex: to.measureIndex });
  }

  removeSlot(slotId: string): void {
    const cursor = this.cursor();
    if (cursor) this.updateMeasure(cursor.sectionId, cursor.measureIndex, (m) => removeSlot(m, slotId));
  }

  moveSlotWithin(slotIndex: number, offset: number): void {
    const cursor = this.cursor();
    if (!cursor) return;
    this.updateMeasure(cursor.sectionId, cursor.measureIndex, (m) =>
      withChords(m, moveItem(measureChords(m), slotIndex, slotIndex + offset)),
    );
  }

  // Measures

  setMeasureBeats(beats: BeatsPerMeasure): void {
    const cursor = this.cursor();
    if (cursor) this.updateMeasure(cursor.sectionId, cursor.measureIndex, (m) => changeBeats(m, beats));
  }

  clearMeasure(): void {
    this.setMeasureChords([]);
  }

  addMeasureAfter(): void {
    const section = this.section();
    if (!section) return;
    const index = (this.cursor()?.measureIndex ?? section.measures.length - 1) + 1;
    this.updateSection(section.id, (s) => {
      const measures = [...s.measures];
      measures.splice(index, 0, createMeasure(s.beats));
      return { ...s, measures };
    });
    this.cursor.set({ sectionId: section.id, measureIndex: index });
  }

  duplicateMeasure(): void {
    const cursor = this.cursor();
    const measure = this.measure();
    if (!cursor || !measure) return;
    this.updateSection(cursor.sectionId, (s) => {
      const measures = [...s.measures];
      measures.splice(cursor.measureIndex + 1, 0, createMeasure(measure.beats, measureChords(measure)));
      return { ...s, measures };
    });
    this.cursor.set({ ...cursor, measureIndex: cursor.measureIndex + 1 });
  }

  deleteMeasure(): void {
    const cursor = this.cursor();
    if (!cursor) return;
    this.updateSection(cursor.sectionId, (s) => ({ ...s, measures: s.measures.filter((_, i) => i !== cursor.measureIndex) }));
    this.clampCursor();
  }

  moveMeasure(sectionId: string, from: number, to: number): void {
    const section = this.song()?.sections.find((s) => s.id === sectionId);
    if (!section || to < 0 || to >= section.measures.length || from === to) return;
    this.updateSection(sectionId, (s) => ({ ...s, measures: moveItem(s.measures, from, to) }));
    this.cursor.set({ sectionId, measureIndex: to });
  }

  // Sections

  addSection(): void {
    const song = this.song();
    const last = song?.sections.at(-1);
    if (!song) return;
    const section = createSection({
      name: nextSectionName(song),
      key: last?.key ?? { tonic: 0, mode: 'major' },
      style: last?.style ?? 'pop',
      beats: last?.beats ?? 4,
    });
    this.update((s) => appendSectionsToArrangement({ ...s, sections: [...s.sections, section] }, [section.id]));
    this.cursor.set({ sectionId: section.id, measureIndex: 0 });
  }

  /** Starts a new section in another key right after the current one (from a modulation suggestion). */
  addSectionInKey(key: Key): void {
    const song = this.song();
    const current = this.section();
    if (!song || !current) return;
    const section = createSection({ name: nextSectionName(song), key, style: current.style, beats: current.beats });
    this.update((s) => {
      const sections = [...s.sections];
      sections.splice(this.sectionIndex() + 1, 0, section);
      return appendSectionsToArrangement({ ...s, sections }, [section.id]);
    });
    this.cursor.set({ sectionId: section.id, measureIndex: 0 });
  }

  updateSectionFields(sectionId: string, fields: Partial<Pick<Section, 'name' | 'key' | 'style' | 'rhythm'>>): void {
    this.updateSection(sectionId, (s) => ({ ...s, ...fields }));
  }

  setSectionBeats(sectionId: string, beats: BeatsPerMeasure): void {
    this.updateSection(sectionId, (s) => ({ ...s, beats, measures: s.measures.map((m) => changeBeats(m, beats)) }));
  }

  transpose(sectionId: string, semitones: number): void {
    this.updateSection(sectionId, (s) => transposeSection(s, semitones));
  }

  replaceFromText(sectionId: string, text: string): string[] {
    const section = this.song()?.sections.find((s) => s.id === sectionId);
    if (!section) return [];
    const { measures, invalid } = parseChartText(text, section.beats);
    this.updateSection(sectionId, (s) => ({ ...s, measures }));
    this.cursor.set(measures.length > 0 ? { sectionId, measureIndex: 0 } : undefined);
    return invalid;
  }

  splitAtCursor(): void {
    const cursor = this.cursor();
    if (!cursor) return;
    this.update((song) => splitSection(song, cursor.sectionId, cursor.measureIndex));
    const tail = this.song()?.sections[this.sectionIndex() + 1];
    if (tail) this.cursor.set({ sectionId: tail.id, measureIndex: 0 });
  }

  moveSection(sectionId: string, offset: number): void {
    const song = this.song();
    const index = song?.sections.findIndex((s) => s.id === sectionId) ?? -1;
    if (!song || index < 0) return;
    this.update((s) => ({ ...s, sections: moveItem(s.sections, index, index + offset) }));
  }

  duplicateSection(sectionId: string): void {
    const song = this.song();
    const index = song?.sections.findIndex((s) => s.id === sectionId) ?? -1;
    if (!song || index < 0) return;
    const original = song.sections[index];
    const copy: Section = {
      ...original,
      id: randomId(),
      name: nextSectionName(song),
      measures: original.measures.map((m) => createMeasure(m.beats, measureChords(m))),
    };
    this.update((s) => {
      const sections = [...s.sections];
      sections.splice(index + 1, 0, copy);
      return appendSectionsToArrangement({ ...s, sections }, [copy.id]);
    });
  }

  deleteSection(sectionId: string): void {
    if ((this.song()?.sections.length ?? 0) <= 1) return;
    this.update((s) => pruneArrangement({ ...s, sections: s.sections.filter((section) => section.id !== sectionId) }));
    this.clampCursor();
  }

  // Arrangement (play order with repeats)

  readonly arrangement = computed(() => {
    const song = this.song();
    return song ? effectiveArrangement(song) : [];
  });
  readonly arrangementIsCustom = computed(() => {
    const song = this.song();
    return song ? hasExplicitArrangement(song) : false;
  });

  addToArrangement(sectionId: string, repeat = 1): void {
    this.update((song) => addArrangementEntry(song, sectionId, repeat));
  }

  removeFromArrangement(entryId: string): void {
    this.update((song) => removeArrangementEntry(song, entryId));
  }

  setRepeat(entryId: string, repeat: number): void {
    this.update((song) => setArrangementRepeat(song, entryId, repeat));
  }

  moveInArrangement(from: number, to: number): void {
    this.update((song) => moveArrangementEntry(song, from, to));
  }

  resetArrangement(): void {
    this.update((song) => resetArrangement(song));
  }

  // Internals

  private update(change: (song: Song) => Song): void {
    const current = this.song();
    if (!current) return;
    const next = change(current);
    if (next === current) return;
    this.history.update((history) => [...history.slice(-HISTORY_LIMIT + 1), current]);
    this.song.set(next);
    void this.store.save(next);
  }

  private updateSection(sectionId: string, change: (section: Section) => Section): void {
    this.update((song) => ({ ...song, sections: song.sections.map((s) => (s.id === sectionId ? change(s) : s)) }));
  }

  private updateMeasure(sectionId: string, measureIndex: number, change: (measure: Measure) => Measure): void {
    this.update((song) => mapMeasure(song, sectionId, measureIndex, change));
  }

  private clampCursor(): void {
    const song = this.song();
    const cursor = this.cursor();
    const section = song?.sections.find((s) => s.id === cursor?.sectionId) ?? song?.sections[0];
    if (!section || section.measures.length === 0) {
      this.cursor.set(undefined);
      return;
    }
    const index = Math.min(cursor?.measureIndex ?? 0, section.measures.length - 1);
    this.cursor.set({ sectionId: section.id, measureIndex: index });
  }
}

function mapMeasure(song: Song, sectionId: string, measureIndex: number, change: (measure: Measure) => Measure): Song {
  return {
    ...song,
    sections: song.sections.map((section) =>
      section.id !== sectionId
        ? section
        : { ...section, measures: section.measures.map((m, i) => (i === measureIndex ? change(m) : m)) },
    ),
  };
}
