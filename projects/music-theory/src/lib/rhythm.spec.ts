import { createSong } from './song';
import { buildTimeline } from './timeline';
import {
  bassBeats,
  formatRhythm,
  isRhythmPattern,
  parseRhythm,
  RHYTHM_PRESETS,
  rhythmForMeasure,
  rhythmHits,
  RhythmPattern,
  strumDirection,
} from './rhythm';

function pattern(text: string, subdivision: 2 | 4 = 2): RhythmPattern {
  const result = parseRhythm(text, subdivision);
  if (!('pattern' in result)) throw new Error(`Could not parse ${text}`);
  return result.pattern;
}

describe('parseRhythm', () => {
  it('reads strumming shorthand, ignoring spaces and bar lines', () => {
    expect(pattern('D - DU | -U DU').steps).toEqual([
      'hit',
      'rest',
      'hit',
      'hit',
      'rest',
      'hit',
      'hit',
      'hit',
    ]);
  });

  it('reads accents written as X or with ">"', () => {
    expect(pattern('X-x>U').steps).toEqual(['accent', 'rest', 'hit', 'accent']);
  });

  it('rejects unknown symbols, empty text and partial beats', () => {
    expect(parseRhythm('D-Q-')).toEqual({ error: 'invalid-token', token: 'Q' });
    expect(parseRhythm('  ')).toEqual({ error: 'empty' });
    expect(parseRhythm('D-D')).toEqual({ error: 'partial-beat' });
    expect(parseRhythm('D-DU-U', 4)).toEqual({ error: 'partial-beat' });
  });
});

describe('formatRhythm', () => {
  it('writes directions from the position, so the text round-trips', () => {
    const text = 'D-DU-UDU';
    expect(formatRhythm(pattern(text))).toBe(text);
    expect(formatRhythm(pattern('x-xx>xx'))).toBe('D-DU>DU');
  });
});

describe('strumDirection', () => {
  it('strums down on even steps and up on odd ones', () => {
    expect([0, 1, 2, 3].map(strumDirection)).toEqual(['down', 'up', 'down', 'up']);
  });
});

describe('rhythmForMeasure', () => {
  it('repeats a one-beat pattern across the measure and cuts a long one', () => {
    expect(rhythmForMeasure(pattern('DU'), 3)).toEqual(['hit', 'hit', 'hit', 'hit', 'hit', 'hit']);
    expect(rhythmForMeasure(pattern('D-DU-UDU'), 2)).toEqual(['hit', 'rest', 'hit', 'hit']);
  });
});

describe('rhythmHits', () => {
  it('places hits in beats with lengths up to the next hit', () => {
    const hits = rhythmHits(pattern('D---D-DU'), 4, 0);
    expect(hits.map((h) => h.at)).toEqual([0, 2, 3, 3.5]);
    expect(hits.map((h) => h.length)).toEqual([2, 1, 0.5, 0.5]);
    expect(hits.map((h) => h.direction)).toEqual(['down', 'down', 'down', 'up']);
  });

  it('follows the measure when a chord starts mid-measure', () => {
    const hits = rhythmHits(pattern('D-DU-UDU'), 2, 2);
    // Steps 4..7 of the pattern: - U D U
    expect(hits.map((h) => [h.at, h.direction])).toEqual([
      [0.5, 'up'],
      [1, 'down'],
      [1.5, 'up'],
    ]);
  });

  it('marks accents and works with sixteenths', () => {
    const hits = rhythmHits(pattern('>Dx--', 4), 1, 0);
    expect(hits).toEqual([
      { at: 0, length: 0.25, accent: true, direction: 'down' },
      { at: 0.25, length: 0.75, accent: false, direction: 'up' },
    ]);
  });
});

describe('presets and validation', () => {
  it('every preset is valid and fills whole beats', () => {
    for (const preset of RHYTHM_PRESETS) {
      expect(isRhythmPattern(preset.pattern)).toBe(true);
      expect(preset.pattern.steps.length % preset.pattern.subdivision).toBe(0);
    }
  });

  it('rejects malformed patterns', () => {
    expect(isRhythmPattern({ subdivision: 3, steps: ['hit'] })).toBe(false);
    expect(isRhythmPattern({ subdivision: 2, steps: ['boom'] })).toBe(false);
    expect(isRhythmPattern({ subdivision: 2, steps: [] })).toBe(false);
  });
});

describe('timeline', () => {
  it('passes the section rhythm on to playback events', () => {
    const song = createSong('Strum');
    const rhythm = RHYTHM_PRESETS[1].pattern;
    const withRhythm = { ...song, sections: [{ ...song.sections[0], rhythm }] };
    expect(buildTimeline(withRhythm).events.every((event) => event.rhythm === rhythm)).toBe(true);
    expect(buildTimeline(song).events.every((event) => event.rhythm === undefined)).toBe(true);
  });
});

describe('bassBeats', () => {
  it('plays on beats 1 and 3 of a 4/4 measure', () => {
    expect(bassBeats(4)).toEqual([0, 2]);
  });

  it('always plays on the chord start, then on odd-numbered beats', () => {
    expect(bassBeats(2, 1)).toEqual([0, 1]);
    expect(bassBeats(3)).toEqual([0, 2]);
  });
});
