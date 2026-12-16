import { compingHits, rhythmComping } from './comping';
import { midiToFrequency, voiceChord } from './voicing';

describe('voiceChord', () => {
  it('stacks chord tones in close position above G3', () => {
    const { notes, bass } = voiceChord({ root: 0, quality: 'maj' });
    expect(notes).toEqual([55, 60, 64]);
    expect(bass).toBe(48);
  });

  it('keeps every note within the voicing range', () => {
    for (let root = 0; root < 12; root++) {
      const { notes, bass } = voiceChord({ root, quality: 'm7' });
      expect(Math.min(...notes)).toBeGreaterThanOrEqual(55);
      expect(Math.max(...notes)).toBeLessThan(67);
      expect(bass).toBeGreaterThanOrEqual(40);
      expect(bass).toBeLessThan(52);
    }
  });

  it('puts the slash bass in the bass voice', () => {
    expect(voiceChord({ root: 7, quality: 'maj', bass: 11 }).bass).toBe(47);
  });

  it('converts MIDI to frequency', () => {
    expect(midiToFrequency(69)).toBe(440);
  });
});

describe('compingHits', () => {
  it('keeps every hit inside the chord duration', () => {
    for (const pattern of ['straight', 'arpeggio', 'shuffle', 'swing', 'bossa'] as const) {
      for (const hit of compingHits(pattern, 4, 0)) expect(hit.at).toBeLessThan(4);
    }
  });

  it('comps on beats 2 and 4 in swing', () => {
    const chordBeats = compingHits('swing', 4, 0).filter((h) => h.part === 'chord').map((h) => h.at);
    expect(chordBeats).toEqual([1, 3]);
  });
});

describe('rhythmComping', () => {
  const pattern = { subdivision: 2, steps: ['accent', 'rest', 'hit', 'hit', 'rest', 'hit', 'hit', 'hit'] } as const;

  it('plays the chord on every hit of the pattern, with strum directions', () => {
    const chord = rhythmComping(pattern, 4, 0).filter((h) => h.part === 'chord');
    expect(chord.map((h) => h.at)).toEqual([0, 1, 1.5, 2.5, 3, 3.5]);
    expect(chord.map((h) => (h.part === 'chord' ? h.direction : undefined))).toEqual(['down', 'down', 'up', 'up', 'down', 'up']);
    expect(chord[0].velocity).toBeGreaterThan(chord[1].velocity);
  });

  it('keeps the bass on beats 1 and 3 and every hit inside the chord', () => {
    const hits = rhythmComping(pattern, 4, 0);
    expect(hits.filter((h) => h.part === 'bass').map((h) => h.at)).toEqual([0, 2]);
    for (const hit of hits) expect(hit.at + hit.length).toBeLessThanOrEqual(4);
  });
});
