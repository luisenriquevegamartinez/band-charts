import { Component, computed, DOCUMENT, effect, ElementRef, inject, Injector, input, signal, untracked } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList } from '@angular/cdk/drag-drop';
import { Listbox, Option } from '@angular/aria/listbox';
import { Song, songDurationSeconds } from '@band-charts/music-theory';
import { ChartPlayer } from '@band-charts/playback';
import { Button, Card, Dialog, Icon } from '@band-charts/ui';
import { downloadBandChartsFile, fileSlug } from '../../shared/download';
import { focusMovedRow } from '../../shared/focus-moved-row';
import { formatLocalDate } from '../../shared/local-date';
import { arrangementSummary, formatDuration, formatSeconds, keyName } from '../../shared/music-labels';
import { NotationPreferences } from '../../shared/notation-preferences';
import { toSongFile } from '../../songs/data/song-file';
import { SongStore } from '../../songs/data/song-store';
import { SetlistStore } from '../data/setlist-store';

/** One performance: its details and the songs in playing order (the sheet the band reads on stage). */
@Component({
  selector: 'bc-setlist-detail',
  imports: [RouterLink, Button, Card, Dialog, Icon, CdkDropList, CdkDrag, CdkDragHandle, Listbox, Option],
  templateUrl: './setlist-detail.html',
  styleUrl: './setlist-detail.css',
})
export class SetlistDetail {
  /** Route parameter (`setlists/:id`). */
  readonly id = input.required<string>();

  protected readonly store = inject(SetlistStore);
  private readonly songStore = inject(SongStore);
  protected readonly player = inject(ChartPlayer);
  private readonly notation = inject(NotationPreferences).system;
  private readonly announcer = inject(LiveAnnouncer);
  private readonly document = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly injector = inject(Injector);

  protected readonly loaded = signal(false);
  protected readonly addOpen = signal(false);
  protected readonly toAdd = signal<string[]>([]);
  protected readonly playingId = signal<string | undefined>(undefined);
  protected readonly labels = {
    addHeading: $localize`:@@setlist.addHeading:Add songs`,
    addList: $localize`:@@setlist.addList:Songs in the library`,
  };

  protected readonly setlist = computed(() => this.store.find(this.id()));
  private readonly lang = computed(() => this.document.documentElement.lang || 'en');
  protected readonly dateText = computed(() => formatLocalDate(this.setlist()?.date ?? '', this.lang()));

  protected readonly rows = computed(() => {
    const setlist = this.setlist();
    if (!setlist) return [];
    const total = setlist.songIds.length;
    return setlist.songIds.flatMap((songId, index) => {
      const song = this.songStore.find(songId);
      if (!song) return [];
      const title = song.title;
      const step = index + 1;
      const keys = [...new Set(song.sections.map((s) => keyName(s.key, this.notation())))].join(', ');
      return [
        {
          song,
          index,
          meta: `${keys} · ${song.bpm} BPM · ${formatDuration(song)}`,
          arrangement: arrangementSummary(song),
          labels: {
            earlier: $localize`:@@setlist.moveEarlier:Move ${title}:TITLE:, song ${step}:STEP: of ${total}:TOTAL:, earlier`,
            later: $localize`:@@setlist.moveLater:Move ${title}:TITLE:, song ${step}:STEP: of ${total}:TOTAL:, later`,
            remove: $localize`:@@setlist.remove:Remove ${title}:TITLE: from this setlist`,
          },
        },
      ];
    });
  });

  protected readonly totals = computed(() => {
    const rows = this.rows();
    const seconds = rows.reduce((sum, row) => sum + songDurationSeconds(row.song), 0);
    const songs = rows.length === 1 ? $localize`:@@setlists.countOne:1 song` : $localize`:@@setlists.countMany:${rows.length}:COUNT: songs`;
    return $localize`:@@setlists.meta:${songs}:SONGS: · about ${formatSeconds(seconds)}:DURATION:`;
  });

  /** Library songs that are not in the setlist yet. */
  protected readonly available = computed(() => {
    const inSetlist = new Set(this.setlist()?.songIds ?? []);
    return this.songStore.songs().filter((song) => !inSetlist.has(song.id));
  });

  protected readonly addButtonLabel = computed(() => {
    const count = this.toAdd().length;
    if (count === 0) return $localize`:@@setlist.addNone:Add songs`;
    return count === 1 ? $localize`:@@setlist.addOne:Add 1 song` : $localize`:@@setlist.addMany:Add ${count}:COUNT: songs`;
  });

  protected readonly isPlaying = computed(() => this.player.status() !== 'stopped' && !this.player.metronomeOnly());

  constructor() {
    void Promise.all([this.store.load(), this.songStore.load()]).then(() => this.loaded.set(true));
    effect(() => {
      const name = this.setlist()?.name;
      if (name) untracked(() => this.title.setTitle(`${name} | Band Charts`));
    });
  }

  protected rename(value: string): void {
    const name = value.trim();
    if (name) void this.store.update(this.id(), (s) => ({ ...s, name }));
  }

  protected setDate(value: string): void {
    void this.store.update(this.id(), (s) => ({ ...s, date: value }));
  }

  protected setNotes(value: string): void {
    void this.store.update(this.id(), (s) => ({ ...s, notes: value }));
  }

  protected openAdd(): void {
    this.toAdd.set([]);
    this.addOpen.set(true);
  }

  protected async addSelected(): Promise<void> {
    const ids = this.toAdd();
    this.addOpen.set(false);
    if (ids.length === 0) return;
    await this.store.addSongs(this.id(), ids);
    this.announcer.announce(
      ids.length === 1
        ? $localize`:@@setlist.announce.addedOne:1 song added to the setlist`
        : $localize`:@@setlist.announce.addedMany:${ids.length}:COUNT: songs added to the setlist`,
    );
  }

  protected async move(from: number, to: number, title: string): Promise<void> {
    const songId = this.setlist()?.songIds[from];
    await this.store.moveSong(this.id(), from, to);
    if (songId) focusMovedRow(this.host, this.injector, songId, to < from ? 'earlier' : 'later');
    this.announcer.announce($localize`:@@setlist.announce.moved:${title}:TITLE: is now song ${to + 1}:STEP:`);
  }

  protected async remove(index: number, title: string): Promise<void> {
    await this.store.removeSongAt(this.id(), index);
    this.announcer.announce($localize`:@@setlist.announce.removed:${title}:TITLE: removed from the setlist`);
  }

  protected onDrop(event: CdkDragDrop<unknown>): void {
    const row = this.rows()[event.previousIndex];
    if (row && event.previousIndex !== event.currentIndex) void this.move(event.previousIndex, event.currentIndex, row.song.title);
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

  /** The setlist plus its songs, so the band can import the whole performance. */
  protected exportSetlist(): void {
    const setlist = this.setlist();
    if (!setlist) return;
    const songs = this.rows().map((row) => row.song);
    downloadBandChartsFile(this.document, toSongFile(songs, [setlist]), fileSlug(setlist.name, 'setlist'));
  }
}
