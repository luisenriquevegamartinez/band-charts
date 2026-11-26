import { Service } from '@angular/core';
import { Song } from '@band-charts/music-theory';
import { LocalStorageSongRepository } from './local-storage-song-repository';

/**
 * Port for song persistence. The app only talks to this abstraction; the
 * default adapter keeps songs in the browser, and another adapter (a backend,
 * a Git repository) can be provided without touching features.
 * Async on purpose: remote adapters will need it.
 */
@Service({ factory: () => new LocalStorageSongRepository() })
export abstract class SongRepository {
  abstract list(): Promise<Song[]>;
  abstract save(song: Song): Promise<void>;
  abstract remove(id: string): Promise<void>;
}
