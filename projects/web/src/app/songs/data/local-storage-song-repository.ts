import { Song } from '@band-charts/music-theory';
import { SongRepository } from './song-repository';
import { isSong } from './song-file';

const STORAGE_KEY = 'band-charts:songs';

/** Browser-only adapter: songs live in localStorage, per device. */
export class LocalStorageSongRepository implements SongRepository {
  private memory: Song[] | undefined;

  async list(): Promise<Song[]> {
    return [...this.readAll()];
  }

  async save(song: Song): Promise<void> {
    const songs = this.readAll().filter((existing) => existing.id !== song.id);
    this.writeAll([song, ...songs]);
  }

  async remove(id: string): Promise<void> {
    this.writeAll(this.readAll().filter((song) => song.id !== id));
  }

  private readAll(): Song[] {
    if (this.memory) return this.memory;
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
      this.memory = Array.isArray(parsed) ? parsed.filter(isSong) : [];
    } catch {
      this.memory = [];
    }
    return this.memory;
  }

  private writeAll(songs: Song[]): void {
    this.memory = songs;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(songs));
    } catch {
      // Storage full or blocked: changes stay in memory for this session.
    }
  }
}
