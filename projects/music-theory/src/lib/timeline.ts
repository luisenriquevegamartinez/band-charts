import { Chord } from './chord';
import { Song } from './song';
import { CompingPattern, harmonyStyle } from './styles';

export interface TimelineEvent {
  readonly sectionIndex: number;
  readonly measureIndex: number;
  /** Beat (from the start of the song) where this chord starts. */
  readonly startBeat: number;
  readonly beats: number;
  /** Undefined for an empty measure (no chord). */
  readonly chord?: Chord;
  readonly measureBeats: number;
  readonly comping: CompingPattern;
}

export interface TimelineMeasure {
  readonly sectionIndex: number;
  readonly measureIndex: number;
  readonly startBeat: number;
  readonly beats: number;
}

export interface Timeline {
  readonly events: readonly TimelineEvent[];
  readonly measures: readonly TimelineMeasure[];
  readonly totalBeats: number;
}

/** Flattens a song (or a single section of it) into beat-positioned events for playback. */
export function buildTimeline(song: Song, onlySectionIndex?: number): Timeline {
  const events: TimelineEvent[] = [];
  const measures: TimelineMeasure[] = [];
  let beat = 0;

  song.sections.forEach((section, sectionIndex) => {
    if (onlySectionIndex !== undefined && onlySectionIndex !== sectionIndex) return;
    const comping = harmonyStyle(section.style).comping;
    section.measures.forEach((measure, measureIndex) => {
      measures.push({ sectionIndex, measureIndex, startBeat: beat, beats: measure.beats });
      if (measure.slots.length === 0) {
        events.push({ sectionIndex, measureIndex, startBeat: beat, beats: measure.beats, measureBeats: measure.beats, comping });
      }
      let slotBeat = beat;
      for (const slot of measure.slots) {
        events.push({ sectionIndex, measureIndex, startBeat: slotBeat, beats: slot.beats, chord: slot.chord, measureBeats: measure.beats, comping });
        slotBeat += slot.beats;
      }
      beat += measure.beats;
    });
  });

  return { events, measures, totalBeats: beat };
}
