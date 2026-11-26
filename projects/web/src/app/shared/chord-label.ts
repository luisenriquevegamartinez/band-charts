import { Pipe, PipeTransform } from '@angular/core';
import { Chord, formatChord, Key, NotationSystem } from '@band-charts/music-theory';
import { keyName } from './music-labels';

/** Renders a chord in the chosen notation: `{{ chord | chordLabel: key : system }}`. */
@Pipe({ name: 'chordLabel' })
export class ChordLabel implements PipeTransform {
  transform(chord: Chord, key: Key, system: NotationSystem): string {
    return formatChord(chord, key, system);
  }
}

/** Renders a translated key name: `{{ key | keyLabel: system }}`. */
@Pipe({ name: 'keyLabel' })
export class KeyLabel implements PipeTransform {
  transform(key: Key, system: NotationSystem): string {
    return keyName(key, system);
  }
}
