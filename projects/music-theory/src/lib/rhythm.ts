/**
 * Rhythm patterns: how the band plays each chord inside the measure.
 *
 * The pattern is instrument-neutral: a grid of steps (eighths or sixteenths),
 * each one a hit, an accented hit or a rest. Each instrument reads it its own
 * way: guitar as strum arrows (down on the beat, up between beats), piano and
 * bass as rhythm slashes.
 */

export type RhythmStep = 'hit' | 'accent' | 'rest';

/** Steps per beat: 2 = eighth notes, 4 = sixteenth notes. */
export type Subdivision = 2 | 4;

export const SUBDIVISIONS: readonly Subdivision[] = [2, 4];

export interface RhythmPattern {
  readonly subdivision: Subdivision;
  /** One or more whole beats of steps; the pattern repeats to fill each measure. */
  readonly steps: readonly RhythmStep[];
}

export type StrumDirection = 'down' | 'up';

export type RhythmPresetId = 'pop' | 'ballad' | 'rock' | 'reggae' | 'waltz' | 'funk';

export interface RhythmPreset {
  readonly id: RhythmPresetId;
  readonly pattern: RhythmPattern;
}

export type RhythmParseResult =
  | { readonly pattern: RhythmPattern }
  | { readonly error: 'empty' | 'invalid-token' | 'partial-beat'; readonly token?: string };

const HIT = new Set(['x', 'd', 'u']);
const REST = new Set(['-', '.', '_', '0']);
const IGNORED = /[\s|]/;

/**
 * Reads the usual strumming shorthand: "D-DU-UDU", "x-xx-xxx" or "D - D U".
 * D, U and x are hits (the direction comes from the position), "-" or "." is a
 * rest, X or a ">" before a hit is an accent. Spaces and bar lines are ignored.
 */
export function parseRhythm(text: string, subdivision: Subdivision = 2): RhythmParseResult {
  const steps: RhythmStep[] = [];
  let accentNext = false;
  for (const char of text) {
    if (IGNORED.test(char)) continue;
    if (char === '>') {
      accentNext = true;
      continue;
    }
    const lower = char.toLowerCase();
    if (HIT.has(lower)) {
      steps.push(accentNext || char === 'X' ? 'accent' : 'hit');
    } else if (REST.has(char)) {
      steps.push('rest');
    } else {
      return { error: 'invalid-token', token: char };
    }
    accentNext = false;
  }
  if (steps.length === 0) return { error: 'empty' };
  if (steps.length % subdivision !== 0) return { error: 'partial-beat' };
  return { pattern: { subdivision, steps } };
}

/** Guitar-style text for a pattern: "D-DU-UDU", with ">" before accents. */
export function formatRhythm(pattern: RhythmPattern): string {
  return pattern.steps
    .map((step, index) => {
      if (step === 'rest') return '-';
      const stroke = strumDirection(index) === 'down' ? 'D' : 'U';
      return step === 'accent' ? `>${stroke}` : stroke;
    })
    .join('');
}

/** Down on the beat and on every other step, up in between: the hand keeps moving. */
export function strumDirection(stepIndex: number): StrumDirection {
  return stepIndex % 2 === 0 ? 'down' : 'up';
}

/** The pattern's steps for one measure, repeating it (or cutting it) to fit `beats`. */
export function rhythmForMeasure(pattern: RhythmPattern, beats: number): RhythmStep[] {
  const length = beats * pattern.subdivision;
  return Array.from({ length }, (_, index) => pattern.steps[index % pattern.steps.length]);
}

export interface RhythmHit {
  /** Beat (relative to the chord start) where the hit sounds. */
  readonly at: number;
  /** Beats until the next hit or the end of the chord. */
  readonly length: number;
  readonly accent: boolean;
  readonly direction: StrumDirection;
}

/**
 * Hits for a chord that lasts `beats` beats and starts at `beatInMeasure`
 * inside its measure. The pattern is aligned to the measure, so a chord that
 * starts on beat 3 picks up the pattern from beat 3.
 */
export function rhythmHits(
  pattern: RhythmPattern,
  beats: number,
  beatInMeasure: number,
): RhythmHit[] {
  const stepLength = 1 / pattern.subdivision;
  const first = Math.round(beatInMeasure * pattern.subdivision);
  const count = Math.round(beats * pattern.subdivision);
  const hits: { at: number; accent: boolean; direction: StrumDirection }[] = [];
  for (let offset = 0; offset < count; offset++) {
    const index = first + offset;
    const step = pattern.steps[index % pattern.steps.length];
    if (step === 'rest') continue;
    hits.push({
      at: offset * stepLength,
      accent: step === 'accent',
      direction: strumDirection(index),
    });
  }
  return hits.map((hit, i) => ({ ...hit, length: (hits[i + 1]?.at ?? beats) - hit.at }));
}

/**
 * Beats where the bass (piano left hand) plays under a rhythm: the first beat
 * of the chord and every odd-numbered beat of the measure (1 and 3 in 4/4).
 * Values are offsets from the chord start, like {@link rhythmHits}.
 */
export function bassBeats(beats: number, beatInMeasure = 0): number[] {
  const result: number[] = [];
  for (let beat = 0; beat < beats; beat++) {
    if (beat === 0 || (beatInMeasure + beat) % 2 === 0) result.push(beat);
  }
  return result;
}

function preset(id: RhythmPresetId, text: string, subdivision: Subdivision = 2): RhythmPreset {
  const parsed = parseRhythm(text, subdivision);
  if (!('pattern' in parsed)) throw new Error(`Invalid rhythm preset ${id}`);
  return { id, pattern: parsed.pattern };
}

/** Common patterns to start from. Every one can be edited afterwards. */
export const RHYTHM_PRESETS: readonly RhythmPreset[] = [
  preset('pop', 'D-DU-UDU'),
  preset('ballad', 'D---D-DU'),
  preset('rock', 'DU>DUDU>DU'),
  preset('reggae', '-U-U-U-U'),
  preset('waltz', 'D-DUDU'),
  preset('funk', 'D-DU-UDU>D-DU-UD-', 4),
];

/** True when two patterns play the same steps at the same subdivision. */
export function sameRhythm(a: RhythmPattern | undefined, b: RhythmPattern | undefined): boolean {
  if (!a || !b) return a === b;
  return (
    a.subdivision === b.subdivision &&
    a.steps.length === b.steps.length &&
    a.steps.every((step, i) => step === b.steps[i])
  );
}

/** Structural check for data coming from storage or imported files. */
export function isRhythmPattern(value: unknown): value is RhythmPattern {
  if (typeof value !== 'object' || value === null) return false;
  const pattern = value as Partial<RhythmPattern>;
  return (
    (pattern.subdivision === 2 || pattern.subdivision === 4) &&
    Array.isArray(pattern.steps) &&
    pattern.steps.length > 0 &&
    pattern.steps.every((step) => step === 'hit' || step === 'accent' || step === 'rest')
  );
}
