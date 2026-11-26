import { Component, computed, DOCUMENT, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { formatChartText, Song } from '@band-charts/music-theory';
import { ChartPlayer } from '@band-charts/playback';
import { Button, Card, Dialog, Icon } from '@band-charts/ui';
import { SetlistStore } from '../../setlists/data/setlist-store';
import { downloadBandChartsFile, fileSlug } from '../../shared/download';
import { formatDuration, keyName, measureCount, styleName } from '../../shared/music-labels';
import { NotationPreferences } from '../../shared/notation-preferences';
import { fromSongFile, toSongFile } from '../data/song-file';
import { SongStore } from '../data/song-store';

/** The song dictionary: search, create, import/export and quick playback. */
@Component({
  selector: 'bc-song-library',
  imports: [RouterLink, Button, Card, Dialog, Icon],
  templateUrl: './song-library.html',
  styleUrl: './song-library.css',
})
export class SongLibrary implements OnInit {
  protected readonly store = inject(SongStore);
  protected readonly player = inject(ChartPlayer);
  private readonly setlists = inject(SetlistStore);
  private readonly notation = inject(NotationPreferences).system;
  private readonly router = inject(Router);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly document = inject(DOCUMENT);

  protected readonly query = signal('');
  protected readonly playingId = signal<string | undefined>(undefined);
  protected readonly pendingDelete = signal<Song | undefined>(undefined);
  protected readonly deleteOpen = signal(false);
  protected readonly importError = signal('');
  protected readonly deleteHeading = $localize`:@@library.deleteHeading:Delete song?`;

  /** Warns that deleting also removes the song from setlists. */
  protected readonly deleteSetlistNote = computed(() => {
    const song = this.pendingDelete();
    const count = song ? this.setlists.containing(song.id).length : 0;
    if (count === 0) return '';
    return count === 1
      ? $localize`:@@library.deleteSetlistsOne:It will also be removed from 1 setlist.`
      : $localize`:@@library.deleteSetlistsMany:It will also be removed from ${count}:COUNT: setlists.`;
  });

  protected readonly songs = computed(() => {
    const query = this.query().trim().toLowerCase();
    const songs = this.store.songs();
    return query ? songs.filter((s) => `${s.title} ${s.artist}`.toLowerCase().includes(query)) : songs;
  });

  protected readonly cards = computed(() =>
    this.songs().map((song) => {
      const first = song.sections[0];
      const keys = [...new Set(song.sections.map((s) => keyName(s.key, this.notation())))].join(', ');
      const styles = [...new Set(song.sections.map((s) => styleName(s.style)))].join(', ');
      const measures = song.sections.reduce((sum, s) => sum + s.measures.length, 0);
      return {
        song,
        meta: `${keys} · ${styles} · ${song.bpm} BPM · ${measureCount(measures)} · ${formatDuration(song)}`,
        preview: first ? formatChartText(first.measures.slice(0, 8), first.key, this.notation()) : '',
      };
    }),
  );

  protected readonly isPlaying = computed(() => this.player.status() !== 'stopped' && !this.player.metronomeOnly());

  ngOnInit(): void {
    void this.store.load();
    void this.setlists.load();
  }

  protected async create(): Promise<void> {
    const song = await this.store.create();
    await this.router.navigate(['/songs', song.id]);
  }

  protected togglePlay(song: Song): void {
    if (this.isPlaying() && this.playingId() === song.id) {
      void this.player.stop();
      return;
    }
    this.playingId.set(song.id);
    this.player.bpm.set(song.bpm);
    void this.player.play(song);
  }

  protected async duplicate(song: Song): Promise<void> {
    const copy = await this.store.duplicate(song.id);
    if (copy) this.announcer.announce($localize`:@@library.announce.duplicated:${copy.title}:TITLE: created`);
  }

  protected confirmDelete(song: Song): void {
    this.pendingDelete.set(song);
    this.deleteOpen.set(true);
  }

  protected async deleteConfirmed(): Promise<void> {
    const song = this.pendingDelete();
    this.deleteOpen.set(false);
    if (!song) return;
    await this.setlists.removeSongEverywhere(song.id);
    await this.store.remove(song.id);
    this.announcer.announce($localize`:@@library.announce.deleted:${song.title}:TITLE: deleted`);
  }

  protected exportSongs(songs: readonly Song[], name: string): void {
    downloadBandChartsFile(this.document, toSongFile(songs), name);
  }

  /** Every song and every setlist, so the whole band library can be shared in one file. */
  protected exportAll(): void {
    downloadBandChartsFile(this.document, toSongFile(this.store.songs(), this.setlists.setlists()), 'song-library');
  }

  protected async importFile(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    try {
      const { songs, setlists } = fromSongFile(await file.text());
      await this.store.importSongs(songs);
      await this.setlists.importSetlists(setlists);
      this.importError.set('');
      const songsText =
        songs.length === 1
          ? $localize`:@@library.announce.importedOne:1 song imported`
          : $localize`:@@library.announce.importedMany:${songs.length}:COUNT: songs imported`;
      const setlistsText =
        setlists.length === 0
          ? ''
          : setlists.length === 1
            ? $localize`:@@library.announce.importedSetlistOne:, plus 1 setlist`
            : $localize`:@@library.announce.importedSetlistMany:, plus ${setlists.length}:COUNT: setlists`;
      this.announcer.announce(songsText + setlistsText);
    } catch (error) {
      this.importError.set(error instanceof Error ? error.message : $localize`:@@library.importError:The file could not be read.`);
    }
  }

  protected fileName(song: Song): string {
    return fileSlug(song.title, 'song');
  }
}
