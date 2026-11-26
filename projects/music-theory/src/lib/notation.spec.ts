import { Chord } from './chord';
import { Key } from './key';
import { formatChord, formatKey } from './notation';
import { parseRoman, romanToChord } from './roman';

const C_MAJOR: Key = { tonic: 0, mode: 'major' };
const A_MINOR: Key = { tonic: 9, mode: 'minor' };
const F_MAJOR: Key = { tonic: 5, mode: 'major' };

const progression: Chord[] = [
  { root: 0, quality: 'maj' },
  { root: 9, quality: 'm7' },
  { root: 5, quality: 'maj7' },
  { root: 7, quality: '7' },
];

describe('formatChord', () => {
  it('renders letters', () => {
    expect(progression.map((c) => formatChord(c, C_MAJOR, 'letter'))).toEqual(['C', 'Am7', 'Fmaj7', 'G7']);
  });

  it('renders solfège', () => {
    expect(progression.map((c) => formatChord(c, C_MAJOR, 'solfege'))).toEqual(['Do', 'Lam7', 'Famaj7', 'Sol7']);
  });

  it('renders roman numerals relative to the key', () => {
    expect(progression.map((c) => formatChord(c, C_MAJOR, 'roman'))).toEqual(['I', 'vi7', 'IVmaj7', 'V7']);
  });

  it('renders Nashville numbers', () => {
    expect(progression.map((c) => formatChord(c, C_MAJOR, 'nashville'))).toEqual(['1', '6m⁷', '4maj⁷', '5⁷']);
  });

  it('spells flats in flat keys', () => {
    expect(formatChord({ root: 10, quality: 'maj' }, F_MAJOR, 'letter')).toBe('B♭');
    expect(formatChord({ root: 10, quality: 'maj' }, C_MAJOR, 'letter')).toBe('B♭');
  });

  it('spells chromatic chords by function', () => {
    expect(formatChord({ root: 1, quality: '7' }, C_MAJOR, 'letter')).toBe('D♭7');
    expect(formatChord({ root: 6, quality: 'dim7' }, C_MAJOR, 'letter')).toBe('F♯°7');
    expect(formatChord({ root: 8, quality: 'dim' }, A_MINOR, 'letter')).toBe('G♯°');
    expect(formatChord({ root: 1, quality: 'maj' }, { tonic: 4, mode: 'major' }, 'letter')).toBe('C♯');
  });

  it('uses major-scale numerals in minor keys', () => {
    const chords: Chord[] = [
      { root: 9, quality: 'min' },
      { root: 11, quality: 'dim' },
      { root: 0, quality: 'maj' },
      { root: 5, quality: 'maj' },
      { root: 7, quality: 'maj' },
      { root: 4, quality: '7' },
    ];
    expect(chords.map((c) => formatChord(c, A_MINOR, 'roman'))).toEqual(['i', 'ii°', '♭III', '♭VI', '♭VII', 'V7']);
  });

  it('marks half-diminished chords', () => {
    expect(formatChord({ root: 11, quality: 'm7b5' }, A_MINOR, 'roman')).toBe('iiø7');
  });

  it('renders slash chords with the bass degree', () => {
    expect(formatChord({ root: 7, quality: 'maj', bass: 11 }, C_MAJOR, 'roman')).toBe('V/7');
    expect(formatChord({ root: 7, quality: 'maj', bass: 11 }, C_MAJOR, 'letter')).toBe('G/B');
  });

  it('names keys', () => {
    expect(formatKey(A_MINOR, 'solfege')).toBe('La minor');
    expect(formatKey({ tonic: 3, mode: 'major' }, 'letter')).toBe('E♭ major');
  });
});

describe('roman tokens', () => {
  it.each([
    ['I', 0, 'maj'],
    ['ii7', 2, 'm7'],
    ['bVII7', 10, '7'],
    ['#iv°7', 6, 'dim7'],
    ['iiø7', 2, 'm7b5'],
    ['V7b9', 7, '7b9'],
    ['bIIImaj7', 3, 'maj7'],
    ['iv6', 5, 'm6'],
  ])('parses %s', (token, offset, quality) => {
    expect(parseRoman(token)).toEqual({ offset, quality });
  });

  it('resolves tokens in a key', () => {
    expect(romanToChord('V7', { tonic: 2, mode: 'major' })).toEqual({ root: 9, quality: '7' });
  });
});
