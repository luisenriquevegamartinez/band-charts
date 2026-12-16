import { computed, signal } from '@angular/core';

export const MIN_BPM = 30;
export const MAX_BPM = 300;

export function clampBpm(value: number): number {
  return Math.round(Math.max(MIN_BPM, Math.min(MAX_BPM, value)));
}

/**
 * The tempo a reader plays at. The song's tempo (set in the editor) is the
 * suggestion and the default; the reader can slow down or speed up to practice
 * without changing the song. The adjustment lives only while the page is open.
 */
export class ReaderTempo {
  private readonly suggestedBpm = signal(96);
  private readonly override = signal<number | undefined>(undefined);

  readonly suggested = this.suggestedBpm.asReadonly();
  readonly current = computed(() => this.override() ?? this.suggestedBpm());
  readonly adjusted = computed(() => this.current() !== this.suggestedBpm());
  /** Current tempo as a percentage of the suggested one, e.g. 75 when practicing at 3/4 speed. */
  readonly percent = computed(() => Math.round((this.current() / this.suggestedBpm()) * 100));

  /** Starts from the song's tempo and drops any earlier adjustment. */
  suggest(bpm: number): void {
    this.suggestedBpm.set(clampBpm(bpm));
    this.override.set(undefined);
  }

  set(bpm: number): void {
    if (!Number.isFinite(bpm)) return;
    const value = clampBpm(bpm);
    this.override.set(value === this.suggestedBpm() ? undefined : value);
  }

  reset(): void {
    this.override.set(undefined);
  }
}
