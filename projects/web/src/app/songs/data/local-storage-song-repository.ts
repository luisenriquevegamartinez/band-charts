import { Song } from '@band-charts/music-theory';
import { LocalStorageCollection } from '../../shared/local-storage-collection';
import { isSong } from './song-file';
import { SongRepository } from './song-repository';

/** Browser-only adapter: songs live in localStorage, per device. */
export class LocalStorageSongRepository implements SongRepository {
  private readonly collection = new LocalStorageCollection<Song>('band-charts:songs', isSong);

  async list(): Promise<Song[]> {
    return this.collection.all();
  }

  async save(song: Song): Promise<void> {
    this.collection.put(song);
  }

  async remove(id: string): Promise<void> {
    this.collection.remove(id);
  }
}
