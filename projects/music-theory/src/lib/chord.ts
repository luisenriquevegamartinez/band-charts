import { mod12, PitchClass, readNote, transposePitch } from './pitch';

export type ChordQuality =
  | 'maj'
  | 'min'
  | 'dim'
  | 'aug'
  | 'sus2'
  | 'sus4'
  | '6'
  | 'm6'
  | '69'
  | 'add9'
  | '7'
  | '7sus4'
  | 'maj7'
  | 'm7'
  | 'mMaj7'
  | 'm7b5'
  | 'dim7'
  | '9'
  | 'maj9'
  | 'm9'
  | '7b9'
  | '7#9'
  | '13';

export type ChordFamily =
  | 'major'
  | 'minor'
  | 'dominant'
  | 'diminished'
  | 'half-diminished'
  | 'augmented'
  | 'suspended';

export interface Chord {
  readonly root: PitchClass;
  readonly quality: ChordQuality;
  /** Slash-chord bass note, when it differs from the root. */
  readonly bass?: PitchClass;
}

interface QualityInfo {
  /** Suffix after the root in letter/solfège notation (C + "m7"). */
  readonly symbol: string;
  /** Suffix after a roman numeral; minor-ness is carried by the numeral case. */
  readonly romanSuffix: string;
  readonly family: ChordFamily;
  /** Semitones above the root. */
  readonly intervals: readonly number[];
}

export const CHORD_QUALITIES: Readonly<Record<ChordQuality, QualityInfo>> = {
  maj: { symbol: '', romanSuffix: '', family: 'major', intervals: [0, 4, 7] },
  min: { symbol: 'm', romanSuffix: '', family: 'minor', intervals: [0, 3, 7] },
  dim: { symbol: '°', romanSuffix: '°', family: 'diminished', intervals: [0, 3, 6] },
  aug: { symbol: '+', romanSuffix: '+', family: 'augmented', intervals: [0, 4, 8] },
  sus2: { symbol: 'sus2', romanSuffix: 'sus2', family: 'suspended', intervals: [0, 2, 7] },
  sus4: { symbol: 'sus4', romanSuffix: 'sus4', family: 'suspended', intervals: [0, 5, 7] },
  '6': { symbol: '6', romanSuffix: '6', family: 'major', intervals: [0, 4, 7, 9] },
  m6: { symbol: 'm6', romanSuffix: '6', family: 'minor', intervals: [0, 3, 7, 9] },
  '69': { symbol: '6/9', romanSuffix: '6/9', family: 'major', intervals: [0, 4, 7, 9, 14] },
  add9: { symbol: 'add9', romanSuffix: 'add9', family: 'major', intervals: [0, 4, 7, 14] },
  '7': { symbol: '7', romanSuffix: '7', family: 'dominant', intervals: [0, 4, 7, 10] },
  '7sus4': { symbol: '7sus4', romanSuffix: '7sus4', family: 'dominant', intervals: [0, 5, 7, 10] },
  maj7: { symbol: 'maj7', romanSuffix: 'maj7', family: 'major', intervals: [0, 4, 7, 11] },
  m7: { symbol: 'm7', romanSuffix: '7', family: 'minor', intervals: [0, 3, 7, 10] },
  mMaj7: { symbol: 'm(maj7)', romanSuffix: '(maj7)', family: 'minor', intervals: [0, 3, 7, 11] },
  m7b5: { symbol: 'm7♭5', romanSuffix: 'ø7', family: 'half-diminished', intervals: [0, 3, 6, 10] },
  dim7: { symbol: '°7', romanSuffix: '°7', family: 'diminished', intervals: [0, 3, 6, 9] },
  '9': { symbol: '9', romanSuffix: '9', family: 'dominant', intervals: [0, 4, 7, 10, 14] },
  maj9: { symbol: 'maj9', romanSuffix: 'maj9', family: 'major', intervals: [0, 4, 7, 11, 14] },
  m9: { symbol: 'm9', romanSuffix: '9', family: 'minor', intervals: [0, 3, 7, 10, 14] },
  '7b9': { symbol: '7♭9', romanSuffix: '7♭9', family: 'dominant', intervals: [0, 4, 7, 10, 13] },
  '7#9': { symbol: '7♯9', romanSuffix: '7♯9', family: 'dominant', intervals: [0, 4, 7, 10, 15] },
  '13': { symbol: '13', romanSuffix: '13', family: 'dominant', intervals: [0, 4, 7, 10, 14, 21] },
};

/** Accepted spellings for each quality, normalized to ASCII (# and b). */
const QUALITY_ALIASES: Readonly<Record<string, ChordQuality>> = {
  '': 'maj',
  M: 'maj',
  maj: 'maj',
  m: 'min',
  min: 'min',
  '-': 'min',
  dim: 'dim',
  '°': 'dim',
  o: 'dim',
  aug: 'aug',
  '+': 'aug',
  sus2: 'sus2',
  sus4: 'sus4',
  sus: 'sus4',
  '6': '6',
  m6: 'm6',
  '-6': 'm6',
  '69': '69',
  '6/9': '69',
  add9: 'add9',
  '7': '7',
  '7sus4': '7sus4',
  '7sus': '7sus4',
  maj7: 'maj7',
  M7: 'maj7',
  'Δ': 'maj7',
  'Δ7': 'maj7',
  m7: 'm7',
  '-7': 'm7',
  min7: 'm7',
  mMaj7: 'mMaj7',
  mmaj7: 'mMaj7',
  'm(maj7)': 'mMaj7',
  m7b5: 'm7b5',
  'ø': 'm7b5',
  'ø7': 'm7b5',
  '-7b5': 'm7b5',
  dim7: 'dim7',
  '°7': 'dim7',
  o7: 'dim7',
  '9': '9',
  maj9: 'maj9',
  M9: 'maj9',
  m9: 'm9',
  '-9': 'm9',
  '7b9': '7b9',
  '7#9': '7#9',
  '13': '13',
};

function normalizeSuffix(suffix: string): string {
  return suffix.replace(/♭/g, 'b').replace(/♯/g, '#').replace(/\s+/g, '');
}

export function chordFamily(chord: Chord): ChordFamily {
  return CHORD_QUALITIES[chord.quality].family;
}

/**
 * Parses a chord symbol such as "C", "F#m7", "Bbmaj7", "G/B", "Solm7" or "Re7/Fa#".
 * Returns undefined when the text is not a recognizable chord.
 */
export function parseChord(text: string): Chord | undefined {
  const input = text.trim();
  const root = readNote(input);
  if (!root) return undefined;

  let rest = input.slice(root.length);
  let bass: PitchClass | undefined;
  const slash = rest.lastIndexOf('/');
  // "6/9" is a quality, not a slash chord.
  if (slash >= 0 && normalizeSuffix(rest) !== '6/9') {
    const bassNote = readNote(rest.slice(slash + 1));
    if (!bassNote || bassNote.length !== rest.length - slash - 1) return undefined;
    bass = bassNote.pitch;
    rest = rest.slice(0, slash);
  }

  const quality = QUALITY_ALIASES[normalizeSuffix(rest)];
  if (!quality) return undefined;
  return bass === undefined || bass === root.pitch ? { root: root.pitch, quality } : { root: root.pitch, quality, bass };
}

export function transposeChord(chord: Chord, semitones: number): Chord {
  const root = transposePitch(chord.root, semitones);
  return chord.bass === undefined
    ? { root, quality: chord.quality }
    : { root, quality: chord.quality, bass: transposePitch(chord.bass, semitones) };
}

export function chordsEqual(a: Chord, b: Chord): boolean {
  return a.root === b.root && a.quality === b.quality && a.bass === b.bass;
}

export function chordId(chord: Chord): string {
  return `${chord.root}:${chord.quality}:${chord.bass ?? ''}`;
}

/** Pitch classes that make up the chord, root first. */
export function chordPitches(chord: Chord): PitchClass[] {
  return CHORD_QUALITIES[chord.quality].intervals.map((interval) => mod12(chord.root + interval));
}

/** Semitone intervals above the root, including extensions above the octave. */
export function chordIntervals(chord: Chord): readonly number[] {
  return CHORD_QUALITIES[chord.quality].intervals;
}
