import { BeatsPerMeasure, Key, parseChartText, randomId, Section, Song, StyleId } from '@band-charts/music-theory';

function section(name: string, key: Key, style: StyleId, beats: BeatsPerMeasure, chart: string): Section {
  return { id: randomId(), name, key, style, beats, measures: parseChartText(chart, beats).measures };
}

const PRACTICE = $localize`:@@seed.artist:Practice`;

/** Generic practice progressions (no copyrighted songs) so the library is not empty on first run. */
export function seedSongs(now = Date.now()): Song[] {
  return [
    {
      id: randomId(),
      title: $localize`:@@seed.blues.title:Twelve-bar practice`,
      artist: PRACTICE,
      bpm: 104,
      notes: $localize`:@@seed.blues.notes:Classic 12-bar form. Try the Blues style suggestions on the last bar.`,
      updatedAt: now,
      sections: [section('A', { tonic: 9, mode: 'major' }, 'blues', 4, '|A7|D7|A7|A7|D7|D7|A7|A7|E7|D7|A7|E7|')],
    },
    {
      id: randomId(),
      title: $localize`:@@seed.pop.title:Four-chord loop`,
      artist: PRACTICE,
      bpm: 92,
      notes: $localize`:@@seed.pop.notes:Verse in G, chorus moves to the relative minor feel.`,
      updatedAt: now - 1,
      sections: [
        section($localize`:@@seed.pop.verse:Verse`, { tonic: 7, mode: 'major' }, 'pop', 4, '|G|D|Em|C|G|D|Em|C|'),
        section($localize`:@@seed.pop.chorus:Chorus`, { tonic: 7, mode: 'major' }, 'pop', 4, '|C|D|G|Em|C|D|G|G|'),
      ],
    },
    {
      id: randomId(),
      title: $localize`:@@seed.jazz.title:ii–V–I workout`,
      artist: PRACTICE,
      bpm: 120,
      notes: $localize`:@@seed.jazz.notes:Major ii–V–I, then the minor version. Switches key and style mid-song.`,
      updatedAt: now - 2,
      sections: [
        section('A', { tonic: 0, mode: 'major' }, 'jazz', 4, '|Dm7|G7|Cmaj7|Cmaj7|Dm7|G7|Cmaj7|A7|'),
        section('B', { tonic: 9, mode: 'minor' }, 'jazz', 4, '|Bm7b5|E7b9|Am7|Am7|Bm7b5|E7b9|Am7|E7b9|'),
      ],
    },
    {
      id: randomId(),
      title: $localize`:@@seed.bossa.title:Bossa sketch`,
      artist: PRACTICE,
      bpm: 132,
      notes: $localize`:@@seed.bossa.notes:I – II7 – ii – V with a tritone substitute at the end.`,
      updatedAt: now - 3,
      sections: [section('A', { tonic: 5, mode: 'major' }, 'bossa', 4, '|Fmaj7|Fmaj7|G7|G7|Gm7|C7|Fmaj7|Gb7|')],
    },
    {
      id: randomId(),
      title: $localize`:@@seed.waltz.title:Waltz in three`,
      artist: PRACTICE,
      bpm: 132,
      notes: $localize`:@@seed.waltz.notes:3/4 with two chords in some bars.`,
      updatedAt: now - 4,
      sections: [section('A', { tonic: 2, mode: 'major' }, 'classical', 3, '|D|G A|D|Bm|Em|A7|D|D|')],
    },
  ];
}
