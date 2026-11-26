import { Chord, chordIntervals, mod12 } from '@band-charts/music-theory';

export interface Voicing {
  /** MIDI note for the bass line. */
  readonly bass: number;
  /** MIDI notes for the chord, in close position. */
  readonly notes: readonly number[];
}

/** Lowest note allowed for the chord voicing (G3), so the harmony sits in the middle register. */
const VOICING_FLOOR = 55;
/** Lowest bass note (E2). */
const BASS_FLOOR = 40;

/**
 * Builds a close-position voicing: chord tones stacked within one octave above
 * G3, extensions (9ths, 13ths) on top, plus a bass note between E2 and D#3.
 */
export function voiceChord(chord: Chord): Voicing {
  const rootMidi = VOICING_FLOOR + mod12(chord.root - VOICING_FLOOR);
  const notes = chordIntervals(chord).map((interval) => {
    const note = rootMidi + (interval % 12);
    const placed = note >= VOICING_FLOOR + 12 ? note - 12 : note;
    return interval >= 12 ? placed + 12 : placed;
  });
  const bassPitch = chord.bass ?? chord.root;
  return { bass: BASS_FLOOR + mod12(bassPitch - BASS_FLOOR), notes: [...new Set(notes)].sort((a, b) => a - b) };
}

/** Wider, guitar-like spread: root and fifth low, close voicing on top, root doubled above. */
export function guitarVoicing(voicing: Voicing): number[] {
  const low = voicing.bass + 12;
  const notes = [low, low + 7, ...voicing.notes, voicing.notes[0] + 12];
  return [...new Set(notes)].sort((a, b) => a - b);
}

export function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}
