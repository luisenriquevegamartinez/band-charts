import { chordPitches, parseChord, transposeChord } from './chord';

describe('parseChord', () => {
  it.each([
    ['C', { root: 0, quality: 'maj' }],
    ['Am', { root: 9, quality: 'min' }],
    ['F#m7', { root: 6, quality: 'm7' }],
    ['Bbmaj7', { root: 10, quality: 'maj7' }],
    ['E♭7', { root: 3, quality: '7' }],
    ['Bm7b5', { root: 11, quality: 'm7b5' }],
    ['Cø7', { root: 0, quality: 'm7b5' }],
    ['G7b9', { root: 7, quality: '7b9' }],
    ['C6/9', { root: 0, quality: '69' }],
    ['D-7', { root: 2, quality: 'm7' }],
    ['CΔ7', { root: 0, quality: 'maj7' }],
  ])('reads %s', (text, expected) => {
    expect(parseChord(text)).toEqual(expected);
  });

  it('reads slash chords', () => {
    expect(parseChord('G/B')).toEqual({ root: 7, quality: 'maj', bass: 11 });
  });

  it('drops a slash bass equal to the root', () => {
    expect(parseChord('C/C')).toEqual({ root: 0, quality: 'maj' });
  });

  it('reads solfège roots', () => {
    expect(parseChord('Solm7')).toEqual({ root: 7, quality: 'm7' });
    expect(parseChord('Re7/Fa#')).toEqual({ root: 2, quality: '7', bass: 6 });
    expect(parseChord('Sib')).toEqual({ root: 10, quality: 'maj' });
  });

  it('distinguishes M7 from m7', () => {
    expect(parseChord('CM7')?.quality).toBe('maj7');
    expect(parseChord('Cm7')?.quality).toBe('m7');
  });

  it.each(['', 'H', 'Cxyz', 'C/', 'C/Q'])('rejects %j', (text) => {
    expect(parseChord(text)).toBeUndefined();
  });
});

describe('chord helpers', () => {
  it('lists chord tones', () => {
    expect(chordPitches({ root: 7, quality: '7' })).toEqual([7, 11, 2, 5]);
  });

  it('transposes root and bass', () => {
    expect(transposeChord({ root: 7, quality: 'maj', bass: 11 }, 5)).toEqual({ root: 0, quality: 'maj', bass: 4 });
  });
});
