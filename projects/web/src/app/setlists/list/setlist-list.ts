import { Component, computed, DOCUMENT, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { LiveAnnouncer } from '@angular/cdk/a11y';
import { songDurationSeconds } from '@band-charts/music-theory';
import { Button, Card, Dialog, Icon } from '@band-charts/ui';
import { formatLocalDate } from '../../shared/local-date';
import { formatSeconds } from '../../shared/music-labels';
import { SongStore } from '../../songs/data/song-store';
import { Setlist } from '../data/setlist.model';
import { SetlistStore } from '../data/setlist-store';

/** Performances: groups of songs for a date ("Saturday at the club"). */
@Component({
  selector: 'bc-setlist-list',
  imports: [RouterLink, Button, Card, Dialog, Icon],
  template: `
    <div class="page">
      <header class="top">
        <h1 tabindex="-1" id="page-title" i18n="@@setlists.heading">Setlists</h1>
        <button uiButton variant="accent" type="button" (click)="create()">
          <ui-icon name="plus" /> <ng-container i18n="@@setlists.new">New setlist</ng-container>
        </button>
      </header>
      <p class="intro" i18n="@@setlists.intro">Group songs for a performance or a rehearsal, in the order you will play them.</p>

      @if (store.loaded()) {
        <ul class="list" role="list">
          @for (card of cards(); track card.setlist.id) {
            <li>
              <ui-card>
                <article [attr.aria-labelledby]="'setlist-' + card.setlist.id" class="card">
                  <h2 class="name" [id]="'setlist-' + card.setlist.id">
                    <a [routerLink]="['/setlists', card.setlist.id]">{{ card.setlist.name }}</a>
                  </h2>
                  @if (card.date) {
                    <p class="date">{{ card.date }}</p>
                  }
                  <p class="meta">{{ card.meta }}</p>
                  @if (card.setlist.notes) {
                    <p class="notes">{{ card.setlist.notes }}</p>
                  }
                  <div class="actions">
                    <a uiButton small [routerLink]="['/setlists', card.setlist.id]">
                      <ui-icon name="edit" /> <ng-container i18n="@@setlists.open">Open<span class="visually-hidden"> {{ card.setlist.name }}</span></ng-container>
                    </a>
                    <button uiButton small variant="flat" type="button" (click)="confirmDelete(card.setlist)">
                      <ui-icon name="trash" /> <ng-container i18n="@@setlists.delete">Delete<span class="visually-hidden"> {{ card.setlist.name }}</span></ng-container>
                    </button>
                  </div>
                </article>
              </ui-card>
            </li>
          } @empty {
            <li class="empty" i18n="@@setlists.empty">No setlists yet. Create one for your next performance.</li>
          }
        </ul>
      }
    </div>

    <ui-dialog [heading]="deleteHeading" [(open)]="deleteOpen">
      <p i18n="@@setlists.deleteConfirm">“{{ pendingDelete()?.name }}” will be deleted. Its songs stay in the library.</p>
      <button uiDialogActions uiButton type="button" (click)="deleteOpen.set(false)" i18n="@@common.cancel">Cancel</button>
      <button uiDialogActions uiButton variant="accent" type="button" (click)="deleteConfirmed()" i18n="@@setlists.deleteAction">Delete</button>
    </ui-dialog>
  `,
  styles: `
    .page {
      display: grid;
      gap: var(--ui-space-4);
      max-inline-size: 64rem;
      margin-inline: auto;
      padding: var(--ui-space-4);
    }
    .top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: var(--ui-space-3);
    }
    h1 {
      font-size: clamp(1.5rem, 5vw, 2.25rem);
    }
    h1:focus {
      outline: none;
    }
    .intro,
    .date,
    .meta,
    .notes,
    .empty {
      margin: 0;
      color: var(--ui-muted);
    }
    .date {
      color: var(--ui-text);
      font-weight: 600;
    }
    .list {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(min(100%, 20rem), 1fr));
      gap: var(--ui-space-4);
      margin: 0;
      padding: 0;
      list-style: none;
    }
    .card {
      display: grid;
      gap: var(--ui-space-2);
    }
    .name {
      font-size: 1.25rem;
    }
    .name a {
      color: inherit;
      text-decoration: none;
    }
    .name a:hover {
      color: var(--ui-accent);
      text-decoration: underline;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: var(--ui-space-2);
      margin-block-start: var(--ui-space-2);
    }
  `,
})
export class SetlistList implements OnInit {
  protected readonly store = inject(SetlistStore);
  private readonly songs = inject(SongStore);
  private readonly router = inject(Router);
  private readonly announcer = inject(LiveAnnouncer);
  private readonly document = inject(DOCUMENT);

  protected readonly pendingDelete = signal<Setlist | undefined>(undefined);
  protected readonly deleteOpen = signal(false);
  protected readonly deleteHeading = $localize`:@@setlists.deleteHeading:Delete setlist?`;

  protected readonly cards = computed(() =>
    this.store.setlists().map((setlist) => {
      const songs = setlist.songIds.flatMap((id) => this.songs.songs().filter((song) => song.id === id));
      const seconds = songs.reduce((sum, song) => sum + songDurationSeconds(song), 0);
      const count = songs.length;
      const songsText =
        count === 1 ? $localize`:@@setlists.countOne:1 song` : $localize`:@@setlists.countMany:${count}:COUNT: songs`;
      return {
        setlist,
        date: formatLocalDate(setlist.date, this.document.documentElement.lang || 'en'),
        meta: $localize`:@@setlists.meta:${songsText}:SONGS: · about ${formatSeconds(seconds)}:DURATION:`,
      };
    }),
  );

  ngOnInit(): void {
    void this.store.load();
    void this.songs.load();
  }

  protected async create(): Promise<void> {
    const setlist = await this.store.create();
    await this.router.navigate(['/setlists', setlist.id]);
  }

  protected confirmDelete(setlist: Setlist): void {
    this.pendingDelete.set(setlist);
    this.deleteOpen.set(true);
  }

  protected async deleteConfirmed(): Promise<void> {
    const setlist = this.pendingDelete();
    this.deleteOpen.set(false);
    if (!setlist) return;
    await this.store.remove(setlist.id);
    this.announcer.announce($localize`:@@setlists.announce.deleted:${setlist.name}:NAME: deleted`);
  }
}
