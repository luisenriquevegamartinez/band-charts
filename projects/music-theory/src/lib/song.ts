import type { ArrangementEntry } from './arrangement';
import { Chord, transposeChord } from './chord';
import { Key, transposeKey } from './key';
import type { RhythmPattern } from './rhythm';
import { StyleId } from './styles';

export type BeatsPerMeasure = 2 | 3 | 4 | 6;

export const METERS: readonly { readonly beats: BeatsPerMeasure; readonly label: string }[] = [
  { beats: 2, label: '2/4' },
  { beats: 3, label: '3/4' },
  { beats: 4, label: '4/4' },
  { beats: 6, label: '6/8' },
];

export interface ChordSlot {
  readonly id: string;
  readonly chord: Chord;
  readonly beats: number;
}

/** One box of the chart. An empty measure means "no chord" (N.C.). */
export interface Measure {
  readonly id: string;
  readonly beats: BeatsPerMeasure;
  readonly slots: readonly ChordSlot[];
}

/** Key and harmony style live on the section, so both can change mid-song. */
export interface Section {
  readonly id: string;
  readonly name: string;
  readonly key: Key;
  readonly style: StyleId;
  readonly beats: BeatsPerMeasure;
  readonly measures: readonly Measure[];
  /** How the chords are played (strum or rhythm pattern). Undefined means the style's default accompaniment. */
  readonly rhythm?: RhythmPattern;
}

export interface Song {
  readonly id: string;
  readonly title: string;
  readonly artist: string;
  readonly bpm: number;
  readonly notes: string;
  readonly sections: readonly Section[];
  /** Play order with repeats (verse, chorus ×4...). Undefined means every section once, in order. */
  readonly arrangement?: readonly ArrangementEntry[];
  readonly updatedAt: number;
}

export type IdFactory = () => string;

export const randomId: IdFactory = () => crypto.randomUUID();

/** Splits `beats` among `count` chords as evenly as possible, longer slots first: (4, 3) → [2, 1, 1]. */
export function distributeBeats(beats: number, count: number): number[] {
  if (count <= 0) return [];
  const slots = Math.min(count, beats);
  const base = Math.floor(beats / slots);
  const extra = beats % slots;
  return Array.from({ length: slots }, (_, index) => base + (index < extra ? 1 : 0));
}

export function createMeasure(beats: BeatsPerMeasure, chords: readonly Chord[] = [], newId: IdFactory = randomId): Measure {
  const split = distributeBeats(beats, chords.length);
  return {
    id: newId(),
    beats,
    slots: split.map((slotBeats, index) => ({ id: newId(), chord: chords[index], beats: slotBeats })),
  };
}

/** Replaces the chords of a measure, keeping slot ids where possible. A measure holds at most one chord per beat. */
export function withChords(measure: Measure, chords: readonly Chord[], newId: IdFactory = randomId): Measure {
  const split = distributeBeats(measure.beats, chords.length);
  return {
    ...measure,
    slots: split.map((beats, index) => ({ id: measure.slots[index]?.id ?? newId(), chord: chords[index], beats })),
  };
}

export function measureChords(measure: Measure): Chord[] {
  return measure.slots.map((slot) => slot.chord);
}

export function canAddChord(measure: Measure): boolean {
  return measure.slots.length < measure.beats;
}

export function insertChord(measure: Measure, chord: Chord, index: number, newId: IdFactory = randomId): Measure {
  const chords = measureChords(measure);
  if (!canAddChord(measure)) {
    chords[Math.min(index, chords.length - 1)] = chord;
  } else {
    chords.splice(index, 0, chord);
  }
  return withChords(measure, chords, newId);
}

export function removeSlot(measure: Measure, slotId: string): Measure {
  return withChords(
    measure,
    measure.slots.filter((slot) => slot.id !== slotId).map((slot) => slot.chord),
  );
}

export function changeBeats(measure: Measure, beats: BeatsPerMeasure): Measure {
  return withChords({ ...measure, beats }, measureChords(measure).slice(0, beats));
}

export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  const copy = [...items];
  const [item] = copy.splice(from, 1);
  copy.splice(Math.max(0, Math.min(to, copy.length)), 0, item);
  return copy;
}

export function transposeSection(section: Section, semitones: number): Section {
  return {
    ...section,
    key: transposeKey(section.key, semitones),
    measures: section.measures.map((measure) => ({
      ...measure,
      slots: measure.slots.map((slot) => ({ ...slot, chord: transposeChord(slot.chord, semitones) })),
    })),
  };
}

/** Transposes every section (keys and chords) by the same interval. */
export function transposeSong(song: Song, semitones: number): Song {
  return { ...song, sections: song.sections.map((section) => transposeSection(section, semitones)) };
}

/** Splits a section in two at `measureIndex`; the new section inherits key and style. */
export function splitSection(song: Song, sectionId: string, measureIndex: number, newId: IdFactory = randomId): Song {
  const index = song.sections.findIndex((section) => section.id === sectionId);
  if (index < 0) return song;
  const section = song.sections[index];
  if (measureIndex <= 0 || measureIndex >= section.measures.length) return song;
  const head: Section = { ...section, measures: section.measures.slice(0, measureIndex) };
  const tail: Section = { ...section, id: newId(), name: nextSectionName(song), measures: section.measures.slice(measureIndex) };
  const sections = [...song.sections];
  sections.splice(index, 1, head, tail);
  // The second half follows the first one wherever it is played, with the same repeat.
  // Limitation: (A+B)×4 becomes A×4, B×4.
  const arrangement = song.arrangement?.flatMap((entry) =>
    entry.sectionId === section.id ? [entry, { id: newId(), sectionId: tail.id, repeat: entry.repeat }] : [entry],
  );
  return { ...song, sections, arrangement };
}

/** Next free letter name for a section: A, B, C... */
export function nextSectionName(song: Song): string {
  const used = new Set(song.sections.map((section) => section.name));
  for (let code = 65; code <= 90; code++) {
    const name = String.fromCharCode(code);
    if (!used.has(name)) return name;
  }
  return `Section ${song.sections.length + 1}`;
}

export function createSection(
  init: Pick<Section, 'name' | 'key' | 'style' | 'beats'>,
  measures = 4,
  newId: IdFactory = randomId,
): Section {
  return { id: newId(), ...init, measures: Array.from({ length: measures }, () => createMeasure(init.beats, [], newId)) };
}

export function createSong(title: string, newId: IdFactory = randomId, now = Date.now()): Song {
  return {
    id: newId(),
    title,
    artist: '',
    bpm: 96,
    notes: '',
    updatedAt: now,
    sections: [createSection({ name: 'A', key: { tonic: 0, mode: 'major' }, style: 'pop', beats: 4 }, 4, newId)],
  };
}

export function totalBeats(song: Song): number {
  return song.sections.reduce((sum, section) => sum + section.measures.reduce((acc, measure) => acc + measure.beats, 0), 0);
}
