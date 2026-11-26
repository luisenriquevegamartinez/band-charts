import { Service } from '@angular/core';
import { LocalStorageCollection } from '../../shared/local-storage-collection';
import { isSetlist, Setlist } from './setlist.model';

/** Port for setlist persistence (same shape as SongRepository, so a remote adapter can replace it). */
@Service({ factory: () => new LocalStorageSetlistRepository() })
export abstract class SetlistRepository {
  abstract list(): Promise<Setlist[]>;
  abstract save(setlist: Setlist): Promise<void>;
  abstract remove(id: string): Promise<void>;
}

/** Browser-only adapter: setlists live in localStorage, per device. */
export class LocalStorageSetlistRepository implements SetlistRepository {
  private readonly collection = new LocalStorageCollection<Setlist>('band-charts:setlists', isSetlist);

  async list(): Promise<Setlist[]> {
    return this.collection.all();
  }

  async save(setlist: Setlist): Promise<void> {
    this.collection.put(setlist);
  }

  async remove(id: string): Promise<void> {
    this.collection.remove(id);
  }
}
