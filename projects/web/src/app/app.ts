import { Component, DOCUMENT, ElementRef, inject, signal, viewChild } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { Button, Icon, ThemePreferences } from '@band-charts/ui';
import { SettingsDialog } from './shell/settings-dialog';

@Component({
  selector: 'bc-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Button, Icon, SettingsDialog],
  template: `
    <a class="skip-link" href="#main" (click)="skipToMain($event)" i18n="@@shell.skip">Skip to content</a>
    <header class="app-header">
      <a routerLink="/" class="brand">
        <ui-icon name="music" />
        <span i18n="@@shell.brand">Band Charts</span>
      </a>
      <nav aria-label="Primary" i18n-aria-label="@@shell.nav.label">
        <a routerLink="/" routerLinkActive="active" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }" i18n="@@shell.nav.library">Library</a>
        <a routerLink="/setlists" routerLinkActive="active" ariaCurrentWhenActive="page" i18n="@@shell.nav.setlists">Setlists</a>
        <a routerLink="/metronome" routerLinkActive="active" ariaCurrentWhenActive="page" i18n="@@shell.nav.metronome">Metronome</a>
      </nav>
      <button uiButton icon variant="flat" type="button" aria-label="Settings" i18n-aria-label="@@shell.settings" (click)="settingsOpen.set(true)">
        <ui-icon name="settings" />
      </button>
    </header>
    <main #main id="main" tabindex="-1">
      <router-outlet />
    </main>
    <bc-settings-dialog [(open)]="settingsOpen" />
  `,
  styles: `
    :host {
      display: block;
      padding-block-end: calc(var(--ui-bottom-bar, 0px) + 2rem);
    }
    .skip-link {
      position: fixed;
      inset-block-start: var(--ui-space-2);
      inset-inline-start: var(--ui-space-2);
      z-index: 100;
      padding: var(--ui-space-2) var(--ui-space-4);
      border-radius: var(--ui-radius-sm);
      background: var(--ui-accent);
      color: var(--ui-on-accent);
      font-weight: 700;
      translate: 0 -200%;
    }
    .skip-link:focus-visible {
      translate: 0 0;
    }
    .app-header {
      display: flex;
      align-items: center;
      gap: var(--ui-space-4);
      max-inline-size: 80rem;
      margin-inline: auto;
      padding: max(var(--ui-space-3), env(safe-area-inset-top, 0px)) var(--ui-space-4) var(--ui-space-2);
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: var(--ui-space-2);
      min-block-size: var(--ui-target);
      color: var(--ui-text);
      font-size: 1.125rem;
      font-weight: 800;
      text-decoration: none;
    }
    .brand ui-icon {
      color: var(--ui-accent);
    }
    nav {
      display: flex;
      flex: 1;
      flex-wrap: wrap;
      gap: var(--ui-space-1);
    }
    /* Narrow screens: brand and settings on the first row, navigation on its own row. */
    @media (max-width: 40rem) {
      .app-header {
        flex-wrap: wrap;
        justify-content: space-between;
        row-gap: var(--ui-space-1);
      }
      nav {
        order: 3;
        flex-basis: 100%;
      }
    }
    nav a {
      display: inline-flex;
      align-items: center;
      min-block-size: var(--ui-target);
      padding-inline: var(--ui-space-3);
      border-radius: var(--ui-pill);
      color: var(--ui-muted);
      font-weight: 600;
      text-decoration: none;
    }
    nav a.active {
      color: var(--ui-text);
      box-shadow: var(--ui-inset);
      text-decoration: underline;
      text-decoration-color: var(--ui-accent);
      text-decoration-thickness: 2px;
      text-underline-offset: 4px;
    }
    main:focus {
      outline: none;
    }
  `,
})
export class App {
  // Applies the saved theme and accent on startup.
  private readonly theme = inject(ThemePreferences);
  protected readonly settingsOpen = signal(false);
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');
  private readonly document = inject(DOCUMENT);
  private navigated = false;

  constructor() {
    // SPA navigation: move focus to the new page's heading so screen readers announce it.
    inject(Router)
      .events.pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => {
        if (!this.navigated) {
          this.navigated = true;
          return;
        }
        setTimeout(() => (this.document.getElementById('page-title') ?? this.main().nativeElement).focus({ preventScroll: false }));
      });
  }

  protected skipToMain(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
