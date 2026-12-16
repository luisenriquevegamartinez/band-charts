import { clampBpm, ReaderTempo } from './reader-tempo';

describe('ReaderTempo', () => {
  it('defaults to the suggested tempo', () => {
    const tempo = new ReaderTempo();
    tempo.suggest(104);
    expect(tempo.current()).toBe(104);
    expect(tempo.adjusted()).toBe(false);
    expect(tempo.percent()).toBe(100);
  });

  it('lets the reader slow down without changing the suggestion', () => {
    const tempo = new ReaderTempo();
    tempo.suggest(120);
    tempo.set(90);
    expect(tempo.current()).toBe(90);
    expect(tempo.suggested()).toBe(120);
    expect(tempo.adjusted()).toBe(true);
    expect(tempo.percent()).toBe(75);
  });

  it('goes back to the suggested tempo on reset', () => {
    const tempo = new ReaderTempo();
    tempo.suggest(100);
    tempo.set(70);
    tempo.reset();
    expect(tempo.current()).toBe(100);
    expect(tempo.adjusted()).toBe(false);
  });

  it('drops the adjustment when a new suggestion arrives', () => {
    const tempo = new ReaderTempo();
    tempo.suggest(100);
    tempo.set(80);
    tempo.suggest(132);
    expect(tempo.current()).toBe(132);
  });

  it('ignores invalid values and clamps to the playable range', () => {
    const tempo = new ReaderTempo();
    tempo.suggest(100);
    tempo.set(Number.NaN);
    expect(tempo.current()).toBe(100);
    tempo.set(5);
    expect(tempo.current()).toBe(30);
    expect(clampBpm(999)).toBe(300);
  });
});
