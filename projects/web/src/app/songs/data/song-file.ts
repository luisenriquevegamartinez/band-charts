import { randomId, Song } from '@band-charts/music-theory';

/** Versioned envelope for exported song files, so the format can evolve. */
interface SongFile {
  readonly format: 'band-charts';
  readonly version: 1;
  readonly songs: readonly Song[];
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
        section.measures.every((measure: unknown) => Array.isArray((measure as { slots?: unknown } | null)?.slots)),
    )
  );
}

export function toSongFile(songs: readonly Song[]): string {
  const file: SongFile = { format: 'band-charts', version: 1, songs };
  return JSON.stringify(file, null, 2);
}

/** Reads an exported file. Imported songs get new ids so they never overwrite local ones. */
export function fromSongFile(text: string, now = Date.now()): Song[] {
  const parsed: unknown = JSON.parse(text);
  const candidates = Array.isArray(parsed) ? parsed : (parsed as Partial<SongFile>)?.songs;
  if (!Array.isArray(candidates)) throw new Error($localize`:@@songFile.noSongs:This file does not contain songs.`);
  const songs = candidates.filter(isSong);
  if (songs.length === 0) throw new Error($localize`:@@songFile.noValidSongs:No valid songs were found in this file.`);
  return songs.map((song) => ({ ...song, id: randomId(), updatedAt: now, artist: song.artist ?? '', notes: song.notes ?? '' }));
}
