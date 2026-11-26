import { compingHits } from './comping';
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
