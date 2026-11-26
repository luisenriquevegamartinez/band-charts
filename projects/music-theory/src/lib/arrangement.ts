import { IdFactory, moveItem, randomId, Song } from './song';

/** One step of the song's road map: play `sectionId` `repeat` times. */
export interface ArrangementEntry {
  readonly id: string;
  readonly sectionId: string;
  readonly repeat: number;
}

export const MIN_REPEAT = 1;
export const MAX_REPEAT = 16;

function clampRepeat(repeat: number): number {
  return Math.round(Math.max(MIN_REPEAT, Math.min(MAX_REPEAT, repeat)));
}

/** Stable id for the implicit "every section once, in order" entries. */
function defaultEntryId(sectionId: string): string {
  return `section:${sectionId}`;
}

export function hasExplicitArrangement(song: Song): boolean {
  return effectiveArrangementOf(song.arrangement, song) !== undefined;
}

function effectiveArrangementOf(entries: Song['arrangement'], song: Song): ArrangementEntry[] | undefined {
  const ids = new Set(song.sections.map((section) => section.id));
  const valid = (entries ?? []).filter((entry) => ids.has(entry.sectionId));
  return valid.length > 0 ? valid : undefined;
}

/**
 * The order in which sections are played, with repeats. Entries pointing at
 * deleted sections are ignored; without an explicit arrangement every section
 * plays once, in order.
 */
export function effectiveArrangement(song: Song): ArrangementEntry[] {
  return (
    effectiveArrangementOf(song.arrangement, song) ??
    song.sections.map((section) => ({ id: defaultEntryId(section.id), sectionId: section.id, repeat: 1 }))
  );
}

/** Stores the arrangement; an empty one goes back to "every section once". */
function withArrangement(song: Song, entries: readonly ArrangementEntry[]): Song {
  return { ...song, arrangement: entries.length > 0 ? entries : undefined };
}

export function addArrangementEntry(song: Song, sectionId: string, repeat = 1, newId: IdFactory = randomId): Song {
  if (!song.sections.some((section) => section.id === sectionId)) return song;
  return withArrangement(song, [...effectiveArrangement(song), { id: newId(), sectionId, repeat: clampRepeat(repeat) }]);
}

export function removeArrangementEntry(song: Song, entryId: string): Song {
  return withArrangement(
    song,
    effectiveArrangement(song).filter((entry) => entry.id !== entryId),
  );
}

export function setArrangementRepeat(song: Song, entryId: string, repeat: number): Song {
  return withArrangement(
    song,
    effectiveArrangement(song).map((entry) => (entry.id === entryId ? { ...entry, repeat: clampRepeat(repeat) } : entry)),
  );
}

export function moveArrangementEntry(song: Song, from: number, to: number): Song {
  const entries = effectiveArrangement(song);
  if (from === to || from < 0 || from >= entries.length || to < 0 || to >= entries.length) return song;
  return withArrangement(song, moveItem(entries, from, to));
}

/** Back to "every section once, in order". */
export function resetArrangement(song: Song): Song {
  return { ...song, arrangement: undefined };
}

/** Keeps an explicit arrangement in sync after sections are added: new sections are appended. */
export function appendSectionsToArrangement(song: Song, sectionIds: readonly string[], newId: IdFactory = randomId): Song {
  if (!hasExplicitArrangement(song)) return song;
  return withArrangement(song, [
    ...effectiveArrangement(song),
    ...sectionIds.map((sectionId) => ({ id: newId(), sectionId, repeat: 1 })),
  ]);
}

/** Drops the entries of sections that no longer exist. */
export function pruneArrangement(song: Song): Song {
  return song.arrangement ? withArrangement(song, effectiveArrangementOf(song.arrangement, song) ?? []) : song;
}
