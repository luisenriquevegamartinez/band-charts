import { Chord, chordFamily, chordId, CHORD_QUALITIES } from './chord';
import { dominantKey, Key, parallelKey, relativeKey, subdominantKey } from './key';
import { mod12 } from './pitch';
import { parseRoman, romanToChord } from './roman';
import { HarmonyStyle, LeapKind, StyleRules } from './styles';

export type SuggestionKind = 'start' | 'progression' | 'form' | LeapKind;

export interface ChordSuggestion {
  readonly chord: Chord;
  /** Relative strength from 0 to 1; suggestions are sorted by it. */
  readonly weight: number;
  readonly kind: SuggestionKind;
  /** The chord this suggestion resolves to or substitutes (secondary dominants, tritone subs). */
  readonly related?: Chord;
  /** Set on modulation suggestions: the key this chord pivots towards. */
  readonly targetKey?: Key;
}

export interface SuggestionContext {
  readonly key: Key;
  readonly style: HarmonyStyle;
  /** Chords already placed before the insertion point, oldest first. */
  readonly previous: readonly Chord[];
  /** Zero-based measure index (within the section) where the next chord goes. */
  readonly position?: number;
}

const LEAP_WEIGHT: Readonly<Record<LeapKind, number>> = {
  'secondary-dominant': 0.45,
  'tritone-sub': 0.4,
  borrowed: 0.3,
  modulation: 0.25,
};

const BORROWED_TOKENS: Readonly<Record<Key['mode'], readonly string[]>> = {
  major: ['iv', 'bVII', 'bVI', 'bIII'],
  minor: ['IV', 'V7'],
};

/**
 * Finds the transitions that follow `chord`: an exact quality match first, then the
 * same chord family on the same degree, then any chord on the same degree.
 */
function transitionsFrom(chord: Chord, rules: StyleRules, key: Key): { token: string; weight: number }[] {
  const offset = mod12(chord.root - key.tonic);
  const family = chordFamily(chord);
  let best: { score: number; targets: readonly (readonly [string, number])[] } | undefined;

  for (const [from, targets] of Object.entries(rules.transitions)) {
    const roman = parseRoman(from);
    if (!roman || roman.offset !== offset) continue;
    const score =
      roman.quality === chord.quality ? 1 : CHORD_QUALITIES[roman.quality].family === family ? 0.85 : 0.6;
    if (!best || score > best.score) best = { score, targets };
  }

  if (!best) return [];
  const score = best.score;
  return best.targets.map(([token, weight]) => ({ token, weight: weight * score }));
}

class SuggestionPool {
  private readonly byId = new Map<string, ChordSuggestion>();

  add(suggestion: ChordSuggestion): void {
    const id = chordId(suggestion.chord);
    const existing = this.byId.get(id);
    if (!existing || existing.weight < suggestion.weight) this.byId.set(id, suggestion);
  }

  /** Adds a modulation target to a suggestion already in the pool (e.g. V7/vi also pivots to the relative minor). */
  addTargetKey(chord: Chord, targetKey: Key): void {
    const id = chordId(chord);
    const existing = this.byId.get(id);
    if (existing && !existing.targetKey) this.byId.set(id, { ...existing, targetKey });
  }

  has(chord: Chord): boolean {
    return this.byId.has(chordId(chord));
  }

  sorted(): ChordSuggestion[] {
    return [...this.byId.values()].sort((a, b) => b.weight - a.weight);
  }
}

/**
 * Suggests what can come next, given the chords so far, the section key and
 * its harmony style. Returns diatonic moves from the style's transition table,
 * the next chord of a fixed form (12-bar blues) and "leaps": secondary
 * dominants, tritone substitutions, borrowed chords and modulation pivots.
 */
export function suggestNextChords(context: SuggestionContext, limit = 10): ChordSuggestion[] {
  const { key, style, previous, position } = context;
  const rules = style.rules[key.mode];
  const pool = new SuggestionPool();
  const last = previous.at(-1);

  if (rules.form && position !== undefined) {
    const token = rules.form[position % rules.form.length];
    pool.add({ chord: romanToChord(token, key), weight: 1, kind: 'form' });
  }

  if (!last) {
    rules.start.forEach((token, index) => {
      pool.add({ chord: romanToChord(token, key), weight: 0.9 - index * 0.1, kind: 'start' });
    });
  } else {
    for (const { token, weight } of transitionsFrom(last, rules, key)) {
      pool.add({ chord: romanToChord(token, key), weight, kind: 'progression' });
    }
  }

  const base = pool.sorted();
  const leaps = new Set(style.leaps);

  if (leaps.has('secondary-dominant')) {
    for (const target of base.slice(0, 4)) {
      const family = chordFamily(target.chord);
      const isTonic = mod12(target.chord.root - key.tonic) === 0;
      if (isTonic || family === 'diminished' || family === 'half-diminished') continue;
      const dominant: Chord = { root: mod12(target.chord.root + 7), quality: '7' };
      if (!pool.has(dominant)) {
        pool.add({ chord: dominant, weight: LEAP_WEIGHT['secondary-dominant'] * target.weight, kind: 'secondary-dominant', related: target.chord });
      }
    }
  }

  if (leaps.has('tritone-sub')) {
    for (const dominant of base.filter((s) => chordFamily(s.chord) === 'dominant').slice(0, 2)) {
      const substitute: Chord = { root: mod12(dominant.chord.root + 6), quality: '7' };
      if (!pool.has(substitute)) {
        pool.add({ chord: substitute, weight: LEAP_WEIGHT['tritone-sub'] * dominant.weight, kind: 'tritone-sub', related: dominant.chord });
      }
    }
  }

  if (leaps.has('borrowed') && last) {
    const parallel = parallelKey(key);
    for (const token of BORROWED_TOKENS[key.mode]) {
      const chord = romanToChord(token, key);
      if (!pool.has(chord)) pool.add({ chord, weight: LEAP_WEIGHT.borrowed, kind: 'borrowed', targetKey: parallel });
    }
  }

  if (leaps.has('modulation') && last) {
    [relativeKey(key), dominantKey(key), subdominantKey(key)].forEach((targetKey, index) => {
      const pivot: Chord = { root: mod12(targetKey.tonic + 7), quality: '7' };
      const tonic: Chord = { root: targetKey.tonic, quality: targetKey.mode === 'major' ? 'maj' : 'min' };
      if (pool.has(pivot)) {
        pool.addTargetKey(pivot, targetKey);
      } else {
        pool.add({ chord: pivot, weight: LEAP_WEIGHT.modulation - index * 0.03, kind: 'modulation', related: tonic, targetKey });
      }
    });
  }

  return pool.sorted().slice(0, limit);
}
