import { isRhythmPattern, randomId, Song } from '@band-charts/music-theory';
import { isSetlist, Setlist } from '../../setlists/data/setlist.model';

/**
 * Versioned envelope for exported files.
 * v1: songs only. v2: songs plus optional setlists that reference them by id.
 */
interface SongFile {
  readonly format: 'band-charts';
  readonly version: 1 | 2;
  readonly songs: readonly Song[];
  readonly setlists?: readonly Setlist[];
}

export interface ImportedFile {
  readonly songs: Song[];
  readonly setlists: Setlist[];
}

/** Structural check for data coming from storage or imported files. */
export function isSong(value: unknown): value is Song {
  if (typeof value !== 'object' || value === null) return false;
  const song = value as Partial<Song>;
  return (
    typeof song.id === 'string' &&
    typeof song.title === 'string' &&
    typeof song.bpm === 'number' &&
    Array.isArray(song.sections) &&
    song.sections.every(
      (section) =>
        typeof section?.id === 'string' &&
        typeof section.key?.tonic === 'number' &&
        Array.isArray(section.measures) &&
        (section.rhythm === undefined || isRhythmPattern(section.rhythm)) &&
        section.measures.every((measure: unknown) => Array.isArray((measure as { slots?: unknown } | null)?.slots)),
    ) &&
    (song.arrangement === undefined || Array.isArray(song.arrangement))
  );
}

export function toSongFile(songs: readonly Song[], setlists: readonly Setlist[] = []): string {
  const file: SongFile = { format: 'band-charts', version: 2, songs, ...(setlists.length > 0 ? { setlists } : {}) };
  return JSON.stringify(file, null, 2);
}

/**
 * Reads an exported file (v1 or v2). Everything gets new ids so imports never
 * overwrite local data; setlists are remapped to the new song ids, and
 * references to songs that are not in the file are dropped.
 */
export function fromSongFile(text: string, now = Date.now(), newId: () => string = randomId): ImportedFile {
  const parsed: unknown = JSON.parse(text);
  const envelope = parsed as Partial<SongFile> | null;
  const candidates = Array.isArray(parsed) ? parsed : envelope?.songs;
  if (!Array.isArray(candidates)) throw new Error($localize`:@@songFile.noSongs:This file does not contain songs.`);
  const valid = candidates.filter(isSong);
  if (valid.length === 0) throw new Error($localize`:@@songFile.noValidSongs:No valid songs were found in this file.`);

  const idMap = new Map<string, string>();
  const songs = valid.map((song) => {
    const id = newId();
    idMap.set(song.id, id);
    return { ...song, id, updatedAt: now, artist: song.artist ?? '', notes: song.notes ?? '' };
  });

  const rawSetlists = Array.isArray(parsed) ? [] : (envelope?.setlists ?? []);
  const setlists = (Array.isArray(rawSetlists) ? rawSetlists : []).filter(isSetlist).map((setlist) => ({
    ...setlist,
    id: newId(),
    notes: setlist.notes ?? '',
    updatedAt: now,
    songIds: setlist.songIds.flatMap((songId) => {
      const mapped = idMap.get(songId);
      return mapped ? [mapped] : [];
    }),
  }));

  return { songs, setlists };
}
