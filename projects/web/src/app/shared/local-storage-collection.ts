/**
 * A list of records kept in localStorage under one key, with an in-memory copy.
 * Records that fail `isValid` (old or corrupted data) are dropped on read.
 */
export class LocalStorageCollection<T extends { readonly id: string }> {
  private memory: T[] | undefined;

  constructor(
    private readonly key: string,
    private readonly isValid: (value: unknown) => value is T,
  ) {}

  all(): T[] {
    if (this.memory) return [...this.memory];
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(this.key) ?? '[]');
      this.memory = Array.isArray(parsed) ? parsed.filter(this.isValid) : [];
    } catch {
      this.memory = [];
    }
    return [...this.memory];
  }

  put(record: T): void {
    this.write([record, ...this.all().filter((existing) => existing.id !== record.id)]);
  }

  remove(id: string): void {
    this.write(this.all().filter((record) => record.id !== id));
  }

  private write(records: T[]): void {
    this.memory = records;
    try {
      localStorage.setItem(this.key, JSON.stringify(records));
    } catch {
      // Storage full or blocked: changes stay in memory for this session.
    }
  }
}
