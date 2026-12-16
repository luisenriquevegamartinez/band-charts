import { createSection, RHYTHM_PRESETS, Song } from '@band-charts/music-theory';
import { Setlist } from '../../setlists/data/setlist.model';
import { fromSongFile, isSong, toSongFile } from './song-file';

const song = (id: string, title: string): Song => ({ id, title, artist: '', bpm: 100, notes: '', updatedAt: 0, sections: [] });

describe('song file', () => {
  let counter = 0;
  const newId = () => `new-${++counter}`;

  it('round-trips songs and setlists, remapping setlist songs to the new ids', () => {
    const setlist: Setlist = { id: 'gig', name: 'Saturday', date: '2026-11-28', notes: '', songIds: ['a', 'missing', 'b'], updatedAt: 0 };
    const text = toSongFile([song('a', 'Opener'), song('b', 'Closer')], [setlist]);
    const imported = fromSongFile(text, 1, newId);

    const [opener, closer] = imported.songs;
    expect(imported.songs.map((s) => s.title)).toEqual(['Opener', 'Closer']);
    expect(opener.id).not.toBe('a');
    expect(imported.setlists).toHaveLength(1);
    // The unknown reference is dropped; order is kept.
    expect(imported.setlists[0].songIds).toEqual([opener.id, closer.id]);
    expect(imported.setlists[0].id).not.toBe('gig');
  });

  it('still reads version 1 files (songs only)', () => {
    const v1 = JSON.stringify({ format: 'band-charts', version: 1, songs: [song('x', 'Old file')] });
    const imported = fromSongFile(v1, 1, newId);
    expect(imported.songs.map((s) => s.title)).toEqual(['Old file']);
    expect(imported.setlists).toEqual([]);
  });

  it('rejects files without songs', () => {
    expect(() => fromSongFile('{"format":"band-charts","version":2,"songs":[]}')).toThrow();
  });

  it('keeps section rhythms and rejects malformed ones', () => {
    const section = createSection({ name: 'A', key: { tonic: 0, mode: 'major' }, style: 'pop', beats: 4 }, 1);
    const withRhythm = { ...song('r', 'Strummed'), sections: [{ ...section, rhythm: RHYTHM_PRESETS[0].pattern }] };
    const imported = fromSongFile(toSongFile([withRhythm]), 1, newId);
    expect(imported.songs[0].sections[0].rhythm).toEqual(RHYTHM_PRESETS[0].pattern);
    expect(isSong({ ...withRhythm, sections: [{ ...section, rhythm: { subdivision: 3, steps: [] } }] })).toBe(false);
  });
});
