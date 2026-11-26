import { computed, inject, Service, signal } from '@angular/core';
import { moveItem, randomId } from '@band-charts/music-theory';
import { Setlist } from './setlist.model';
import { SetlistRepository } from './setlist-repository';

/** Setlists: upcoming dates first, undated ones last. */
@Service()
export class SetlistStore {
  private readonly repository = inject(SetlistRepository);
  private readonly state = signal<readonly Setlist[]>([]);
  readonly loaded = signal(false);

  readonly setlists = computed(() =>
    [...this.state()].sort((a, b) => {
      if (a.date && b.date) return a.date.localeCompare(b.date);
      if (a.date || b.date) return a.date ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    }),
  );

  private loading?: Promise<void>;

  load(): Promise<void> {
    this.loading ??= this.repository.list().then((setlists) => {
      this.state.set(setlists);
      this.loaded.set(true);
    });
    return this.loading;
  }

  find(id: string): Setlist | undefined {
    return this.state().find((setlist) => setlist.id === id);
  }

  /** Setlists that include a song (to warn before deleting it). */
  containing(songId: string): Setlist[] {
    return this.state().filter((setlist) => setlist.songIds.includes(songId));
  }

  async create(name = $localize`:@@setlists.untitled:New setlist`): Promise<Setlist> {
    const setlist: Setlist = { id: randomId(), name, date: '', notes: '', songIds: [], updatedAt: Date.now() };
    await this.save(setlist);
    return setlist;
  }

  async save(setlist: Setlist): Promise<void> {
    const stamped = { ...setlist, updatedAt: Date.now() };
    this.state.update((all) => [stamped, ...all.filter((existing) => existing.id !== setlist.id)]);
    await this.repository.save(stamped);
  }

  async update(id: string, change: (setlist: Setlist) => Setlist): Promise<void> {
    const current = this.find(id);
    if (current) await this.save(change(current));
  }

  addSongs(id: string, songIds: readonly string[]): Promise<void> {
    return this.update(id, (s) => ({ ...s, songIds: [...s.songIds, ...songIds.filter((songId) => !s.songIds.includes(songId))] }));
  }

  removeSongAt(id: string, index: number): Promise<void> {
    return this.update(id, (s) => ({ ...s, songIds: s.songIds.filter((_, i) => i !== index) }));
  }

  moveSong(id: string, from: number, to: number): Promise<void> {
    return this.update(id, (s) => ({ ...s, songIds: moveItem(s.songIds, from, to) }));
  }

  async remove(id: string): Promise<void> {
    this.state.update((all) => all.filter((setlist) => setlist.id !== id));
    await this.repository.remove(id);
  }

  /** Keeps setlists consistent when a song is deleted. */
  async removeSongEverywhere(songId: string): Promise<void> {
    for (const setlist of this.containing(songId)) {
      await this.save({ ...setlist, songIds: setlist.songIds.filter((id) => id !== songId) });
    }
  }

  async importSetlists(setlists: readonly Setlist[]): Promise<void> {
    for (const setlist of setlists) await this.save(setlist);
  }
}
