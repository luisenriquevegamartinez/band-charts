import { Chord } from './chord';
import { Key } from './key';
import { formatChord } from './notation';
import { HARMONY_STYLES, harmonyStyle, styleVocabulary } from './styles';
import { suggestNextChords } from './suggestions';
import { parseRoman } from './roman';

const C_MAJOR: Key = { tonic: 0, mode: 'major' };
const A_MINOR: Key = { tonic: 9, mode: 'minor' };

const labels = (key: Key, chords: { chord: Chord }[]) => chords.map((s) => formatChord(s.chord, key, 'roman'));

describe('suggestNextChords', () => {
  it('offers opening chords when nothing is placed yet', () => {
    const result = suggestNextChords({ key: C_MAJOR, style: harmonyStyle('pop'), previous: [] });
    expect(labels(C_MAJOR, result).slice(0, 3)).toEqual(['I', 'vi', 'IV']);
    expect(result[0].kind).toBe('start');
  });

  it('follows the pop transition table', () => {
    const result = suggestNextChords({ key: C_MAJOR, style: harmonyStyle('pop'), previous: [{ root: 7, quality: 'maj' }] });
    expect(labels(C_MAJOR, result)[0]).toBe('I');
    expect(result[0].kind).toBe('progression');
  });

  it('resolves ii7 to V7 in jazz and offers the tritone substitute', () => {
    const result = suggestNextChords({ key: C_MAJOR, style: harmonyStyle('jazz'), previous: [{ root: 2, quality: 'm7' }] });
    const roman = labels(C_MAJOR, result);
    expect(roman[0]).toBe('V7');
    expect(roman).toContain('♭II7');
  });

  it('suggests secondary dominants that point at the suggested chords', () => {
    const result = suggestNextChords({ key: C_MAJOR, style: harmonyStyle('pop'), previous: [{ root: 0, quality: 'maj' }] });
    const secondary = result.filter((s) => s.kind === 'secondary-dominant');
    expect(secondary.length).toBeGreaterThan(0);
    for (const suggestion of secondary) {
      expect(suggestion.related).toBeDefined();
      expect((suggestion.chord.root - (suggestion.related?.root ?? 0) + 12) % 12).toBe(7);
    }
  });

  it('follows the 12-bar form in blues', () => {
    const result = suggestNextChords({ key: C_MAJOR, style: harmonyStyle('blues'), previous: [{ root: 0, quality: '7' }], position: 1 });
    expect(result[0].kind).toBe('form');
    expect(formatChord(result[0].chord, C_MAJOR, 'letter')).toBe('F7');
  });

  it('offers modulation pivots with their target key', () => {
    const result = suggestNextChords(
      { key: C_MAJOR, style: harmonyStyle('pop'), previous: [{ root: 0, quality: 'maj' }] },
      30,
    );
    // E7 is both V7/vi and the pivot to A minor: one suggestion carries both readings.
    const toRelative = result.find((s) => s.targetKey?.tonic === 9 && s.targetKey.mode === 'minor');
    expect(toRelative?.chord).toEqual({ root: 4, quality: '7' });
    const toSubdominant = result.find((s) => s.targetKey?.tonic === 5 && s.targetKey.mode === 'major');
    expect(toSubdominant?.chord).toEqual({ root: 0, quality: '7' });
  });

  it('works in minor keys', () => {
    const result = suggestNextChords({ key: A_MINOR, style: harmonyStyle('jazz'), previous: [{ root: 11, quality: 'm7b5' }] });
    expect(labels(A_MINOR, result)[0]).toBe('V7♭9');
  });

  it('falls back to the chord degree when the exact quality is unknown', () => {
    const result = suggestNextChords({ key: C_MAJOR, style: harmonyStyle('pop'), previous: [{ root: 7, quality: '9' }] });
    expect(labels(C_MAJOR, result)[0]).toBe('I');
  });

  it('never returns duplicates', () => {
    const result = suggestNextChords({ key: C_MAJOR, style: harmonyStyle('bossa'), previous: [{ root: 0, quality: 'maj7' }] }, 50);
    const ids = result.map((s) => `${s.chord.root}:${s.chord.quality}`);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('harmony styles', () => {
  it('only use valid roman tokens', () => {
    for (const style of HARMONY_STYLES) {
      for (const mode of ['major', 'minor'] as const) {
        for (const token of styleVocabulary(style, mode)) {
          expect(parseRoman(token), `${style.id}/${mode}: ${token}`).toBeDefined();
        }
      }
    }
  });
});
