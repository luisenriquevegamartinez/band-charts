import {
  addArrangementEntry,
  appendSectionsToArrangement,
  effectiveArrangement,
  hasExplicitArrangement,
  MAX_REPEAT,
  moveArrangementEntry,
  pruneArrangement,
  removeArrangementEntry,
  resetArrangement,
  setArrangementRepeat,
} from './arrangement';
import { parseChartText } from './chart-text';
import { createSection, Song, splitSection } from './song';
import { buildTimeline, songDurationSeconds } from './timeline';

let counter = 0;
const newId = () => `id-${++counter}`;

/** Verse (2 measures of 4/4) and Chorus (1 measure of 3/4 with two chords). Each call makes new ids. */
function song(): Song {
  const verse = { ...createSection({ name: 'Verse', key: { tonic: 0, mode: 'major' }, style: 'pop', beats: 4 }, 0, newId), measures: parseChartText('|C|G|', 4, newId).measures };
  const chorus = { ...createSection({ name: 'Chorus', key: { tonic: 0, mode: 'major' }, style: 'pop', beats: 3 }, 0, newId), measures: parseChartText('|F G|', 3, newId).measures };
  return { id: 'song', title: 'Test', artist: '', bpm: 120, notes: '', updatedAt: 0, sections: [verse, chorus] };
}

const names = (s: Song) =>
  effectiveArrangement(s).map((e) => `${s.sections.find((x) => x.id === e.sectionId)?.name}×${e.repeat}`);

describe('arrangement', () => {
  it('defaults to every section once, in order', () => {
    const s = song();
    expect(hasExplicitArrangement(s)).toBe(false);
    expect(names(s)).toEqual(['Verse×1', 'Chorus×1']);
  });

  it('builds verse, chorus ×4, verse, chorus ×4', () => {
    let s = song();
    const [verse, chorus] = s.sections;
    s = setArrangementRepeat(s, effectiveArrangement(s)[1].id, 4);
    s = addArrangementEntry(s, verse.id, 1, newId);
    s = addArrangementEntry(s, chorus.id, 4, newId);
    expect(names(s)).toEqual(['Verse×1', 'Chorus×4', 'Verse×1', 'Chorus×4']);
  });

  it('clamps repeats', () => {
    const s = song();
    const id = effectiveArrangement(s)[0].id;
    expect(effectiveArrangement(setArrangementRepeat(s, id, 0))[0].repeat).toBe(1);
    expect(effectiveArrangement(setArrangementRepeat(s, id, 99))[0].repeat).toBe(MAX_REPEAT);
  });

  it('reorders and removes entries; removing the last one goes back to the default', () => {
    let s = song();
    s = moveArrangementEntry(s, 0, 1);
    expect(names(s)).toEqual(['Chorus×1', 'Verse×1']);
    for (const entry of effectiveArrangement(s)) s = removeArrangementEntry(s, entry.id);
    expect(s.arrangement).toBeUndefined();
    expect(names(s)).toEqual(['Verse×1', 'Chorus×1']);
  });

  it('resets to the section order', () => {
    const base = song();
    const s = addArrangementEntry(base, base.sections[0].id, 1, newId);
    expect(resetArrangement(s).arrangement).toBeUndefined();
  });

  it('ignores and prunes entries of deleted sections', () => {
    const base = song();
    let s = addArrangementEntry(base, base.sections[1].id, 2, newId);
    s = { ...s, sections: s.sections.slice(0, 1) };
    expect(names(s)).toEqual(['Verse×1']);
    expect(pruneArrangement(s).arrangement?.map((e) => e.sectionId)).toEqual([s.sections[0].id]);
  });

  it('appends new sections only to an explicit arrangement', () => {
    const base = song();
    expect(appendSectionsToArrangement(base, [base.sections[0].id], newId).arrangement).toBeUndefined();
    const explicit = setArrangementRepeat(base, effectiveArrangement(base)[0].id, 2);
    expect(names(appendSectionsToArrangement(explicit, [base.sections[0].id], newId))).toEqual(['Verse×2', 'Chorus×1', 'Verse×1']);
  });

  it('inserts the second half of a split section after each of its entries', () => {
    const base = song();
    let s = setArrangementRepeat(base, effectiveArrangement(base)[0].id, 2);
    s = splitSection(s, s.sections[0].id, 1, newId);
    expect(effectiveArrangement(s).map((e) => [s.sections.findIndex((x) => x.id === e.sectionId), e.repeat])).toEqual([
      [0, 2],
      [1, 2],
      [2, 1],
    ]);
  });
});

describe('timeline with an arrangement', () => {
  it('plays repeats with their own measure starts (chorus ×4)', () => {
    let s = song();
    s = setArrangementRepeat(s, effectiveArrangement(s)[1].id, 4);
    const timeline = buildTimeline(s);

    // Verse: 2 × 4 beats, chorus: 4 passes × 3 beats.
    expect(timeline.totalBeats).toBe(8 + 12);
    const chorusPasses = timeline.measures.filter((m) => m.sectionIndex === 1).map((m) => [m.pass, m.startBeat, m.arrangementIndex]);
    expect(chorusPasses).toEqual([
      [1, 8, 1],
      [2, 11, 1],
      [3, 14, 1],
      [4, 17, 1],
    ]);
    for (const event of timeline.events) {
      expect(event.startBeat - event.measureStartBeat).toBeGreaterThanOrEqual(0);
      expect(event.startBeat - event.measureStartBeat).toBeLessThan(event.measureBeats);
    }
  });

  it('plays a single section once, without the arrangement', () => {
    const base = song();
    const s = setArrangementRepeat(base, effectiveArrangement(base)[1].id, 4);
    const timeline = buildTimeline(s, 1);
    expect(timeline.totalBeats).toBe(3);
    expect(timeline.measures[0].arrangementIndex).toBeUndefined();
  });

  it('estimates the duration from the same timeline', () => {
    // 20 beats at 120 BPM = 10 seconds.
    const base = song();
    const s = setArrangementRepeat(base, effectiveArrangement(base)[1].id, 4);
    expect(songDurationSeconds(s)).toBe(10);
  });
});
