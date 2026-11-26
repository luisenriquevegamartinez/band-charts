/** A pitch class: 0 = C, 1 = C#/Db ... 11 = B. */
export type PitchClass = number;

export type Accidental = 'sharp' | 'flat';

export const SHARP = '♯';
export const FLAT = '♭';

const LETTERS_SHARP = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const LETTERS_FLAT = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const SOLFEGE_SHARP = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
const SOLFEGE_FLAT = ['Do', 'Re♭', 'Re', 'Mi♭', 'Mi', 'Fa', 'Sol♭', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];

const NATURAL_LETTERS: Record<string, PitchClass> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const NATURAL_SOLFEGE: Record<string, PitchClass> = { do: 0, re: 2, mi: 4, fa: 5, sol: 7, la: 9, si: 11 };

export function mod12(value: number): PitchClass {
  return ((value % 12) + 12) % 12;
}

export function transposePitch(pitch: PitchClass, semitones: number): PitchClass {
  return mod12(pitch + semitones);
}

export function letterName(pitch: PitchClass, accidental: Accidental): string {
  return (accidental === 'flat' ? LETTERS_FLAT : LETTERS_SHARP)[mod12(pitch)];
}

export function solfegeName(pitch: PitchClass, accidental: Accidental): string {
  return (accidental === 'flat' ? SOLFEGE_FLAT : SOLFEGE_SHARP)[mod12(pitch)];
}

function accidentalOffset(symbol: string): number {
  if (symbol === '#' || symbol === SHARP) return 1;
  if (symbol === 'b' || symbol === FLAT) return -1;
  return 0;
}

export interface ParsedNote {
  readonly pitch: PitchClass;
  /** Number of characters consumed from the input. */
  readonly length: number;
}

/**
 * Reads a note name at the start of `input`: letters (C, F#, Bb) or
 * solfège (Do, Fa#, Sib). Returns undefined when no note is found.
 */
export function readNote(input: string): ParsedNote | undefined {
  const solfege = /^(do|re|mi|fa|sol|la|si)([#b♯♭]?)/i.exec(input);
  if (solfege) {
    const base = NATURAL_SOLFEGE[solfege[1].toLowerCase()];
    return { pitch: mod12(base + accidentalOffset(solfege[2])), length: solfege[0].length };
  }
  const letter = /^([A-Ga-g])([#b♯♭]?)/.exec(input);
  if (letter) {
    const base = NATURAL_LETTERS[letter[1].toUpperCase()];
    return { pitch: mod12(base + accidentalOffset(letter[2])), length: letter[0].length };
  }
  return undefined;
}

export function parseNote(input: string): PitchClass | undefined {
  const trimmed = input.trim();
  const note = readNote(trimmed);
  return note && note.length === trimmed.length ? note.pitch : undefined;
}
