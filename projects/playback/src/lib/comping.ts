import { CompingPattern, RhythmPattern, rhythmHits, StrumDirection } from '@band-charts/music-theory';

export type Hit =
  | { readonly part: 'bass'; readonly at: number; readonly length: number; readonly velocity: number; /** Semitones above the bass note. */ readonly interval: number }
  | { readonly part: 'chord'; readonly at: number; readonly length: number; readonly velocity: number; /** Strum direction, for guitar. Down when absent. */ readonly direction?: StrumDirection }
  | { readonly part: 'arpeggio'; readonly at: number; readonly length: number; readonly velocity: number; /** Index into the voicing, wraps around. */ readonly tone: number };

/** Swung eighth: the off-beat lands at 2/3 of the beat. */
const SWING = 2 / 3;
const BOOGIE = [0, 7, 9, 7];
const WALK = [0, 7, 12, 7];

/**
 * Accompaniment hits (in beats, relative to the chord start) for a chord that
 * lasts `beats` beats and starts at `beatInMeasure` inside its measure.
 */
export function compingHits(pattern: CompingPattern, beats: number, beatInMeasure: number): Hit[] {
  const hits: Hit[] = [];
  for (let beat = 0; beat < beats; beat++) {
    const absolute = beatInMeasure + beat;
    const downbeat = absolute === 0;
    switch (pattern) {
      case 'straight':
        if (beat === 0 || absolute % 2 === 0) hits.push({ part: 'bass', at: beat, length: 1, interval: 0, velocity: downbeat ? 0.9 : 0.7 });
        hits.push({ part: 'chord', at: beat, length: 0.9, velocity: downbeat ? 0.7 : 0.5 });
        break;
      case 'arpeggio':
        if (beat === 0) hits.push({ part: 'bass', at: 0, length: beats, interval: 0, velocity: 0.8 });
        hits.push({ part: 'arpeggio', at: beat, length: 0.5, tone: beat * 2, velocity: 0.55 });
        hits.push({ part: 'arpeggio', at: beat + 0.5, length: 0.5, tone: beat * 2 + 1, velocity: 0.45 });
        break;
      case 'shuffle':
        hits.push({ part: 'bass', at: beat, length: SWING, interval: BOOGIE[absolute % 4], velocity: 0.8 });
        hits.push({ part: 'chord', at: beat, length: SWING * 0.9, velocity: 0.5 });
        hits.push({ part: 'chord', at: beat + SWING, length: 1 - SWING, velocity: 0.35 });
        break;
      case 'swing':
        // Walking-style bass on every beat, comping on 2 and 4.
        hits.push({ part: 'bass', at: beat, length: 0.95, interval: WALK[absolute % 4], velocity: 0.75 });
        if (absolute % 2 === 1) hits.push({ part: 'chord', at: beat, length: 0.6, velocity: 0.5 });
        break;
      case 'bossa':
        // Bass on the beat and anticipating the next one; syncopated chord stabs.
        if (absolute % 2 === 0) hits.push({ part: 'bass', at: beat, length: 1.4, interval: 0, velocity: 0.8 });
        else hits.push({ part: 'bass', at: beat + 0.5, length: 0.5, interval: 7, velocity: 0.6 });
        hits.push({ part: 'chord', at: beat + (absolute % 2 === 0 ? 0 : 0.5), length: 0.4, velocity: 0.45 });
        break;
    }
  }
  return hits;
}

/**
 * Accompaniment for a section with its own rhythm pattern: the chord sounds on
 * every hit of the pattern (accents louder), with the bass on beats 1 and 3.
 */
export function rhythmComping(pattern: RhythmPattern, beats: number, beatInMeasure: number): Hit[] {
  const hits: Hit[] = [];
  for (let beat = 0; beat < beats; beat++) {
    const absolute = beatInMeasure + beat;
    if (beat === 0 || absolute % 2 === 0) {
      hits.push({ part: 'bass', at: beat, length: Math.min(2, beats - beat), interval: 0, velocity: absolute === 0 ? 0.85 : 0.7 });
    }
  }
  for (const hit of rhythmHits(pattern, beats, beatInMeasure)) {
    hits.push({
      part: 'chord',
      at: hit.at,
      length: hit.length * 0.9,
      velocity: hit.accent ? 0.75 : hit.direction === 'up' ? 0.42 : 0.52,
      direction: hit.direction,
    });
  }
  return hits.sort((a, b) => a.at - b.at);
}
