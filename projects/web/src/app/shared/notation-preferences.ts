import { effect, Service, signal } from '@angular/core';
import { NOTATION_SYSTEMS, NotationSystem } from '@band-charts/music-theory';

const STORAGE_KEY = 'notation';

function readNotation(): NotationSystem {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return NOTATION_SYSTEMS.includes(value as NotationSystem) ? (value as NotationSystem) : 'letter';
  } catch {
    return 'letter';
  }
}

/** How chords are displayed across the app: C / Do / I / 1. */
@Service()
export class NotationPreferences {
  readonly system = signal<NotationSystem>(readNotation());

  constructor() {
    effect(() => {
      try {
        localStorage.setItem(STORAGE_KEY, this.system());
      } catch {
        // Not persisted; still applies for this session.
      }
    });
  }
}
