import { formatChartText, parseChartText } from './chart-text';
import { Key } from './key';
import {
  changeBeats,
  createMeasure,
  createSong,
  distributeBeats,
  insertChord,
  measureChords,
  moveItem,
  splitSection,
  transposeSection,
  transposeSong,
} from './song';
import { buildTimeline } from './timeline';

let counter = 0;
const newId = () => `id-${++counter}`;
const C_MAJOR: Key = { tonic: 0, mode: 'major' };

describe('distributeBeats', () => {
  it.each([
    [4, 1, [4]],
    [4, 2, [2, 2]],
    [4, 3, [2, 1, 1]],
    [3, 2, [2, 1]],
    [6, 2, [3, 3]],
    [2, 5, [1, 1]],
    [4, 0, []],
  ])('splits %i beats among %i chords', (beats, count, expected) => {
    expect(distributeBeats(beats, count)).toEqual(expected);
  });
});

describe('measure operations', () => {
  it('inserts a chord and redistributes beats', () => {
    const measure = insertChord(createMeasure(4, [{ root: 0, quality: 'maj' }], newId), { root: 7, quality: '7' }, 1, newId);
    expect(measure.slots.map((s) => s.beats)).toEqual([2, 2]);
    expect(measureChords(measure)[1]).toEqual({ root: 7, quality: '7' });
  });

  it('replaces instead of overflowing a full measure', () => {
    const full = createMeasure(2, [{ root: 0, quality: 'maj' }, { root: 5, quality: 'maj' }], newId);
    const result = insertChord(full, { root: 7, quality: 'maj' }, 5, newId);
    expect(result.slots).toHaveLength(2);
    expect(measureChords(result)[1].root).toBe(7);
  });

  it('drops chords that no longer fit when the meter shrinks', () => {
    const measure = createMeasure(4, [{ root: 0, quality: 'maj' }, { root: 5, quality: 'maj' }, { root: 7, quality: 'maj' }], newId);
    expect(changeBeats(measure, 2).slots.map((s) => s.beats)).toEqual([1, 1]);
  });

  it('moves items', () => {
    expect(moveItem(['a', 'b', 'c'], 0, 2)).toEqual(['b', 'c', 'a']);
  });
});

describe('section operations', () => {
  it('transposes the key and every chord', () => {
    const song = createSong('Test', newId, 0);
    const section = { ...song.sections[0], measures: parseChartText('|C|G/B|', 4, newId).measures };
    const up = transposeSection(section, 2);
    expect(up.key.tonic).toBe(2);
    expect(formatChartText(up.measures, up.key)).toBe('| D | A/C# |');
  });

  it('transposes the whole song, every section by the same interval', () => {
    const base = createSong('Test', newId, 0);
    const verse = { ...base.sections[0], measures: parseChartText('|C|F|', 4, newId).measures };
    const bridge = { ...verse, id: 'bridge', key: { tonic: 9, mode: 'minor' as const }, measures: parseChartText('|Am|E7|', 4, newId).measures };
    const down = transposeSong({ ...base, sections: [verse, bridge] }, -2);
    expect(down.sections.map((s) => [s.key.tonic, formatChartText(s.measures, s.key)])).toEqual([
      [10, '| B♭ | E♭ |'.replaceAll('♭', 'b')],
      [7, '| Gm | D7 |'],
    ]);
  });

  it('splits a section so the second half can change key or style', () => {
    const song = createSong('Test', newId, 0);
    const split = splitSection(song, song.sections[0].id, 2, newId);
    expect(split.sections.map((s) => [s.name, s.measures.length])).toEqual([['A', 2], ['B', 2]]);
  });
});

describe('chart text', () => {
  it('reads boxed notation with several chords per box', () => {
    const { measures, invalid } = parseChartText('| C | Am  F | G7 | % |', 4, newId);
    expect(invalid).toEqual([]);
    expect(formatChartText(measures, C_MAJOR)).toBe('| C | Am F | G7 | G7 |');
    expect(measures[1].slots.map((s) => s.beats)).toEqual([2, 2]);
  });

  it('reads plain space-separated chords as one per measure', () => {
    expect(formatChartText(parseChartText('C F G C', 3, newId).measures, C_MAJOR)).toBe('| C | F | G | C |');
  });

  it('keeps empty measures and reports unknown tokens', () => {
    const { measures, invalid } = parseChartText('|C|-|Xyz|', 4, newId);
    expect(formatChartText(measures, C_MAJOR)).toBe('| C | - | - |');
    expect(invalid).toEqual(['Xyz']);
  });

  it('exports in other notations', () => {
    const { measures } = parseChartText('|C|F|G|C|', 4, newId);
    expect(formatChartText(measures, C_MAJOR, 'roman')).toBe('| I | IV | V | I |');
  });
});

describe('buildTimeline', () => {
  it('positions chords on beats across sections', () => {
    const song = createSong('Test', newId, 0);
    const measures = parseChartText('| C G | F |', 4, newId).measures;
    const withChords = { ...song, sections: [{ ...song.sections[0], measures }] };
    const timeline = buildTimeline(withChords);
    expect(timeline.totalBeats).toBe(8);
    expect(timeline.events.map((e) => [e.startBeat, e.beats])).toEqual([[0, 2], [2, 2], [4, 4]]);
  });
});
