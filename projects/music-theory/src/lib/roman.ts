import { Chord, ChordQuality } from './chord';
import { Key } from './key';
import { mod12 } from './pitch';

/**
 * Roman numerals are written relative to the MAJOR scale of the tonic, so a
 * minor key reads i, ii°, ♭III, iv, v, ♭VI, ♭VII. One convention for both
 * modes keeps borrowed chords and modulations unambiguous.
 */
const NUMERAL_OFFSETS: Readonly<Record<string, number>> = {
  I: 0,
  II: 2,
  III: 4,
  IV: 5,
  V: 7,
  VI: 9,
  VII: 11,
};

const UPPER_QUALITIES: Readonly<Record<string, ChordQuality>> = {
  '': 'maj',
  '+': 'aug',
  '6': '6',
  '6/9': '69',
  add9: 'add9',
  sus2: 'sus2',
  sus4: 'sus4',
  '7': '7',
  '7sus4': '7sus4',
  maj7: 'maj7',
  '9': '9',
  maj9: 'maj9',
  '7b9': '7b9',
  '7#9': '7#9',
  '13': '13',
};

const LOWER_QUALITIES: Readonly<Record<string, ChordQuality>> = {
  '': 'min',
  '6': 'm6',
  '7': 'm7',
  '9': 'm9',
  '(maj7)': 'mMaj7',
  '°': 'dim',
  o: 'dim',
  '°7': 'dim7',
  o7: 'dim7',
  'ø': 'm7b5',
  'ø7': 'm7b5',
};

export interface RomanChord {
  /** Semitones above the tonic. */
  readonly offset: number;
  readonly quality: ChordQuality;
}

/** Parses tokens like "I", "ii7", "♭VII7", "#iv°7", "V7b9", "iiø7". */
export function parseRoman(token: string): RomanChord | undefined {
  const match = /^([b#♭♯]?)(VII|VI|IV|V|III|II|I|vii|vi|iv|v|iii|ii|i)(.*)$/.exec(token.trim());
  if (!match) return undefined;
  const [, accidental, numeral, rawSuffix] = match;
  const suffix = rawSuffix.replace(/♭/g, 'b').replace(/♯/g, '#');
  const upper = numeral === numeral.toUpperCase();
  const quality = (upper ? UPPER_QUALITIES : LOWER_QUALITIES)[suffix];
  if (!quality) return undefined;
  const shift = accidental === 'b' || accidental === '♭' ? -1 : accidental === '#' || accidental === '♯' ? 1 : 0;
  return { offset: mod12(NUMERAL_OFFSETS[numeral.toUpperCase()] + shift), quality };
}

export function romanToChord(token: string, key: Key): Chord {
  const roman = parseRoman(token);
  if (!roman) throw new Error(`Invalid roman numeral token: ${token}`);
  return { root: mod12(key.tonic + roman.offset), quality: roman.quality };
}
