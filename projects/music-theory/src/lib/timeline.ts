import { effectiveArrangement } from './arrangement';
import { Chord } from './chord';
import { RhythmPattern } from './rhythm';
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
  /** Beat where this event's measure starts; unique per pass of a repeated section. */
  readonly measureStartBeat: number;
  readonly measureBeats: number;
  readonly comping: CompingPattern;
  /** The section's rhythm pattern, when it has one; it replaces the style's comping for chords. */
  readonly rhythm?: RhythmPattern;
}

export interface TimelineMeasure {
  readonly sectionIndex: number;
  readonly measureIndex: number;
  readonly startBeat: number;
  readonly beats: number;
  /** Position in the arrangement; undefined when a single section is played on its own. */
  readonly arrangementIndex?: number;
  /** 1-based pass of a repeated arrangement entry (chorus ×4 → 1..4). */
  readonly pass: number;
}

export interface Timeline {
  readonly events: readonly TimelineEvent[];
  readonly measures: readonly TimelineMeasure[];
  readonly totalBeats: number;
}

interface PlanStep {
  readonly sectionIndex: number;
  readonly repeat: number;
  readonly arrangementIndex?: number;
}

/**
 * Flattens a song into beat-positioned events for playback, following its
 * arrangement (repeats included). With `onlySectionIndex`, that section is
 * played once on its own (rehearsal loop).
 */
export function buildTimeline(song: Song, onlySectionIndex?: number): Timeline {
  const plan: PlanStep[] =
    onlySectionIndex !== undefined
      ? [{ sectionIndex: onlySectionIndex, repeat: 1 }]
      : effectiveArrangement(song).map((entry, arrangementIndex) => ({
          sectionIndex: song.sections.findIndex((section) => section.id === entry.sectionId),
          repeat: entry.repeat,
          arrangementIndex,
        }));

  const events: TimelineEvent[] = [];
  const measures: TimelineMeasure[] = [];
  let beat = 0;

  for (const step of plan) {
    const section = song.sections[step.sectionIndex];
    if (!section) continue;
    const comping = harmonyStyle(section.style).comping;
    for (let pass = 1; pass <= step.repeat; pass++) {
      section.measures.forEach((measure, measureIndex) => {
        const base = { sectionIndex: step.sectionIndex, measureIndex, measureStartBeat: beat, measureBeats: measure.beats, comping, rhythm: section.rhythm };
        measures.push({ sectionIndex: step.sectionIndex, measureIndex, startBeat: beat, beats: measure.beats, arrangementIndex: step.arrangementIndex, pass });
        if (measure.slots.length === 0) events.push({ ...base, startBeat: beat, beats: measure.beats });
        let slotBeat = beat;
        for (const slot of measure.slots) {
          events.push({ ...base, startBeat: slotBeat, beats: slot.beats, chord: slot.chord });
          slotBeat += slot.beats;
        }
        beat += measure.beats;
      });
    }
  }

  return { events, measures, totalBeats: beat };
}

/** Estimated length in seconds, from the same timeline playback uses. */
export function songDurationSeconds(song: Song): number {
  return (buildTimeline(song).totalBeats * 60) / Math.max(1, song.bpm);
}
