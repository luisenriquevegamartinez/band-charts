import { Chord, parseChord } from './chord';
import { Key } from './key';
import { formatChord, NotationSystem, toAscii } from './notation';
import { BeatsPerMeasure, createMeasure, IdFactory, Measure, measureChords, randomId } from './song';

export interface ChartParseResult {
  readonly measures: Measure[];
  /** Tokens that could not be read as chords. */
  readonly invalid: string[];
}

const REPEAT = new Set(['%', '/', '.']);
const NO_CHORD = new Set(['-', 'nc', 'n.c.', 'x']);

/**
 * Reads the boxed chart notation: "|C|F|G7|C|", "| Am G | F E7 |" or plain
 * "C F G C" (one chord per measure). "%" repeats the previous measure and "-"
 * or "N.C." leaves a measure without chords.
 */
export function parseChartText(text: string, beats: BeatsPerMeasure, newId: IdFactory = randomId): ChartParseResult {
  const boxed = text.includes('|');
  const cells = boxed
    ? text.split('|').map((cell) => cell.trim()).filter((cell) => cell.length > 0)
    : text.split(/\s+/).filter((cell) => cell.length > 0);

  const measures: Measure[] = [];
  const invalid: string[] = [];
  let previous: Chord[] = [];

  for (const cell of cells) {
    const tokens = cell.split(/\s+/);
    if (tokens.length === 1 && REPEAT.has(tokens[0])) {
      measures.push(createMeasure(beats, previous, newId));
      continue;
    }
    if (tokens.length === 1 && NO_CHORD.has(tokens[0].toLowerCase())) {
      previous = [];
      measures.push(createMeasure(beats, [], newId));
      continue;
    }
    const chords: Chord[] = [];
    for (const token of tokens) {
      const chord = parseChord(token);
      if (chord) chords.push(chord);
      else invalid.push(token);
    }
    previous = chords.slice(0, beats);
    measures.push(createMeasure(beats, previous, newId));
  }

  return { measures, invalid };
}

/** Writes measures back as "| C | F G | ... |", in any notation. */
export function formatChartText(measures: readonly Measure[], key: Key, system: NotationSystem = 'letter'): string {
  if (measures.length === 0) return '';
  const cells = measures.map((measure) => {
    const chords = measureChords(measure);
    return chords.length === 0 ? '-' : chords.map((chord) => toAscii(formatChord(chord, key, system))).join(' ');
  });
  return `| ${cells.join(' | ')} |`;
}
