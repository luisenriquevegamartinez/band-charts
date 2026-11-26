import { Accidental, mod12, PitchClass } from './pitch';

export type Mode = 'major' | 'minor';

export interface Key {
  readonly tonic: PitchClass;
  readonly mode: Mode;
}

export const SCALE_STEPS: Readonly<Record<Mode, readonly number[]>> = {
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
};

/** Relative-major tonics whose key signatures use flats (F, Bb, Eb, Ab, Db). */
const FLAT_MAJOR_TONICS = new Set<PitchClass>([5, 10, 3, 8, 1]);

export function keyAccidental(key: Key): Accidental {
  const relativeMajor = key.mode === 'major' ? key.tonic : mod12(key.tonic + 3);
  return FLAT_MAJOR_TONICS.has(relativeMajor) ? 'flat' : 'sharp';
}

export function keysEqual(a: Key, b: Key): boolean {
  return a.tonic === b.tonic && a.mode === b.mode;
}

export function relativeKey(key: Key): Key {
  return key.mode === 'major'
    ? { tonic: mod12(key.tonic + 9), mode: 'minor' }
    : { tonic: mod12(key.tonic + 3), mode: 'major' };
}

export function parallelKey(key: Key): Key {
  return { tonic: key.tonic, mode: key.mode === 'major' ? 'minor' : 'major' };
}

export function dominantKey(key: Key): Key {
  return { tonic: mod12(key.tonic + 7), mode: key.mode };
}

export function subdominantKey(key: Key): Key {
  return { tonic: mod12(key.tonic + 5), mode: key.mode };
}

export function transposeKey(key: Key, semitones: number): Key {
  return { tonic: mod12(key.tonic + semitones), mode: key.mode };
}
