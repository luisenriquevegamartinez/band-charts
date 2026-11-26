import { computed, inject, Service, signal } from '@angular/core';
import { createSong, randomId, Song } from '@band-charts/music-theory';
import { seedSongs } from './seed-songs';
import { SongRepository } from './song-repository';

const SEEDED_KEY = 'band-charts:seeded';

/** The song dictionary: signal state in front of the SongRepository port. */
@Service()
export class SongStore {
  private readonly repository = inject(SongRepository);

  private readonly state = signal<readonly Song[]>([]);
  readonly loaded = signal(false);
  readonly songs = computed(() => [...this.state()].sort((a, b) => b.updatedAt - a.updatedAt));

  private loading?: Promise<void>;

  /** Loads once; seeds a few practice charts the very first time. */
  load(): Promise<void> {
    this.loading ??= this.repository.list().then(async (songs) => {
      if (songs.length === 0 && !this.wasSeeded()) {
        songs = seedSongs();
        await Promise.all(songs.map((song) => this.repository.save(song)));
        this.markSeeded();
      }
      this.state.set(songs);
      this.loaded.set(true);
    });
    return this.loading;
  }

  find(id: string): Song | undefined {
    return this.state().find((song) => song.id === id);
  }

  async create(title = $localize`:@@songs.untitled:Untitled song`): Promise<Song> {
    const song = createSong(title);
    await this.save(song);
    return song;
  }

  async save(song: Song): Promise<void> {
    const stamped = { ...song, updatedAt: Date.now() };
    this.state.update((songs) => [stamped, ...songs.filter((existing) => existing.id !== song.id)]);
    await this.repository.save(stamped);
  }

  async duplicate(id: string): Promise<Song | undefined> {
    const original = this.find(id);
    if (!original) return undefined;
    const copy: Song = { ...original, id: randomId(), title: $localize`:@@songs.copyTitle:${original.title}:TITLE: (copy)` };
    await this.save(copy);
    return copy;
  }

  async remove(id: string): Promise<void> {
    this.state.update((songs) => songs.filter((song) => song.id !== id));
    await this.repository.remove(id);
  }

  async importSongs(songs: readonly Song[]): Promise<void> {
    for (const song of songs) await this.save(song);
  }

  private wasSeeded(): boolean {
    try {
      return localStorage.getItem(SEEDED_KEY) === '1';
    } catch {
      return false;
    }
  }

  private markSeeded(): void {
    try {
      localStorage.setItem(SEEDED_KEY, '1');
    } catch {
      // Ignore: worst case the samples are offered again.
    }
  }
}
