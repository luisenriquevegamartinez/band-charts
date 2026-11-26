import { Chord, CHORD_QUALITIES, chordFamily } from './chord';
import { Key, keyAccidental } from './key';
import { Accidental, FLAT, letterName, mod12, SHARP, solfegeName } from './pitch';

export type NotationSystem = 'letter' | 'solfege' | 'roman' | 'nashville';

/** Notation ids; user-facing labels live in the app (they are translated). */
export const NOTATION_SYSTEMS: readonly NotationSystem[] = ['letter', 'solfege', 'roman', 'nashville'];

const DEGREE_NUMERALS = ['I', `${FLAT}II`, 'II', `${FLAT}III`, 'III', 'IV', `${FLAT}V`, 'V', `${FLAT}VI`, 'VI', `${FLAT}VII`, 'VII'];
const DEGREE_NUMBERS = ['1', `${FLAT}2`, '2', `${FLAT}3`, '3', '4', `${FLAT}5`, '5', `${FLAT}6`, '6', `${FLAT}7`, '7'];

function isLowerCaseFamily(chord: Chord): boolean {
  const family = chordFamily(chord);
  return family === 'minor' || family === 'diminished' || family === 'half-diminished';
}

function romanLabel(chord: Chord, key: Key): string {
  const numeral = DEGREE_NUMERALS[mod12(chord.root - key.tonic)];
  const cased = isLowerCaseFamily(chord) ? numeral.toLowerCase() : numeral;
  const bass = chord.bass === undefined ? '' : `/${DEGREE_NUMBERS[mod12(chord.bass - key.tonic)]}`;
  return `${cased}${CHORD_QUALITIES[chord.quality].romanSuffix}${bass}`;
}

const SUPERSCRIPT_DIGITS = ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹'];

/** Nashville charts raise extensions (5⁷) so they never read as part of the degree number. */
function superscriptDigits(text: string): string {
  return text.replace(/\d/g, (digit) => SUPERSCRIPT_DIGITS[Number(digit)]);
}

function nashvilleLabel(chord: Chord, key: Key): string {
  const degree = DEGREE_NUMBERS[mod12(chord.root - key.tonic)];
  const bass = chord.bass === undefined ? '' : `/${DEGREE_NUMBERS[mod12(chord.bass - key.tonic)]}`;
  return `${degree}${superscriptDigits(CHORD_QUALITIES[chord.quality].symbol)}${bass}`;
}

/**
 * Accidentals for notes outside the key follow their harmonic function:
 * ♭II, ♭III, ♭VI, ♭VII are flats; ♯IV and the raised 6th/7th of minor are sharps.
 */
const CHROMATIC_SPELLING: Readonly<Record<Key['mode'], Readonly<Record<number, Accidental>>>> = {
  major: { 1: 'flat', 3: 'flat', 6: 'sharp', 8: 'flat', 10: 'flat' },
  minor: { 1: 'flat', 4: 'sharp', 6: 'flat', 9: 'sharp', 11: 'sharp' },
};

/** Accidental to spell `pitch` with in `key`: the key signature for diatonic notes, the function otherwise. */
export function spellingFor(pitch: number, key: Key): Accidental {
  return CHROMATIC_SPELLING[key.mode][mod12(pitch - key.tonic)] ?? keyAccidental(key);
}

/** Renders a chord in the chosen notation. Roman and Nashville are relative to `key`. */
export function formatChord(chord: Chord, key: Key, system: NotationSystem): string {
  const symbol = CHORD_QUALITIES[chord.quality].symbol;
  switch (system) {
    case 'letter': {
      const bass = chord.bass === undefined ? '' : `/${letterName(chord.bass, spellingFor(chord.bass, key))}`;
      return `${letterName(chord.root, spellingFor(chord.root, key))}${symbol}${bass}`;
    }
    case 'solfege': {
      const bass = chord.bass === undefined ? '' : `/${solfegeName(chord.bass, spellingFor(chord.bass, key))}`;
      return `${solfegeName(chord.root, spellingFor(chord.root, key))}${symbol}${bass}`;
    }
    case 'roman':
      return romanLabel(chord, key);
    case 'nashville':
      return nashvilleLabel(chord, key);
  }
}

export type ModeNames = Readonly<Record<Key['mode'], string>>;

const ENGLISH_MODES: ModeNames = { major: 'major', minor: 'minor' };

/**
 * Key name for headers, e.g. "E♭ major" or "La minor". Roman/Nashville fall back to letters.
 * Pass translated `modeNames` from the UI layer.
 */
export function formatKey(key: Key, system: NotationSystem, modeNames: ModeNames = ENGLISH_MODES): string {
  const accidental = keyAccidental(key);
  const tonic = system === 'solfege' ? solfegeName(key.tonic, accidental) : letterName(key.tonic, accidental);
  return `${tonic} ${modeNames[key.mode]}`;
}

/** Plain ASCII version of a chord symbol, handy for text export. */
export function toAscii(label: string): string {
  return label.replaceAll(SHARP, '#').replaceAll(FLAT, 'b');
}
