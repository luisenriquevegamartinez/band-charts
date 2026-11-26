/** A group of songs for a performance ("Saturday at the club"), in playing order. */
export interface Setlist {
  readonly id: string;
  readonly name: string;
  /** Local calendar date as YYYY-MM-DD, or '' when not set. */
  readonly date: string;
  readonly notes: string;
  readonly songIds: readonly string[];
  readonly updatedAt: number;
}

export function isSetlist(value: unknown): value is Setlist {
  if (typeof value !== 'object' || value === null) return false;
  const setlist = value as Partial<Setlist>;
  return (
    typeof setlist.id === 'string' &&
    typeof setlist.name === 'string' &&
    typeof setlist.date === 'string' &&
    Array.isArray(setlist.songIds) &&
    setlist.songIds.every((id) => typeof id === 'string')
  );
}
