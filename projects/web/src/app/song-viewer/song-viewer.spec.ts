import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import {
  createMeasure,
  createSong,
  parseChord,
  RHYTHM_PRESETS,
  Song,
} from '@band-charts/music-theory';
import { ChartPlayer } from '@band-charts/playback';
import { SongRepository } from '../songs/data/song-repository';
import { SongStore } from '../songs/data/song-store';
import { SongViewer } from './song-viewer';

class MemorySongRepository extends SongRepository {
  saves = 0;
  constructor(private readonly songs: Song[]) {
    super();
  }
  async list(): Promise<Song[]> {
    return [...this.songs];
  }
  async save(): Promise<void> {
    this.saves++;
  }
  async remove(): Promise<void> {}
}

function testSong(): Song {
  const base = createSong('Practice tune');
  const section = base.sections[0];
  const chords = ['C', 'Am', 'F', 'G7'].map((text) => parseChord(text)!);
  return {
    ...base,
    id: 'song-1',
    bpm: 120,
    sections: [
      {
        ...section,
        rhythm: RHYTHM_PRESETS[0].pattern,
        measures: chords.map((chord) => createMeasure(4, [chord])),
      },
    ],
  };
}

describe('SongViewer', () => {
  let repository: MemorySongRepository;

  beforeAll(() => {
    // jsdom has no ResizeObserver; the transport bar uses one to measure itself.
    globalThis.ResizeObserver ??= class {
      observe(): void {}
      unobserve(): void {}
      disconnect(): void {}
    } as unknown as typeof ResizeObserver;
  });

  beforeEach(async () => {
    localStorage.clear();
    repository = new MemorySongRepository([testSong()]);
    await TestBed.configureTestingModule({
      imports: [SongViewer],
      providers: [provideRouter([]), { provide: SongRepository, useValue: repository }],
    }).compileComponents();
  });

  async function render() {
    const fixture = TestBed.createComponent(SongViewer);
    fixture.componentRef.setInput('id', 'song-1');
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  function button(element: HTMLElement, text: string): HTMLButtonElement {
    const match = [...element.querySelectorAll<HTMLButtonElement>('button')].find(
      (b) => b.textContent?.trim() === text,
    );
    if (!match) throw new Error(`No button "${text}"`);
    return match;
  }

  it('shows the chart read-only with the song tempo as the suggestion', async () => {
    const { element } = await render();
    expect(element.querySelector('h1')?.textContent).toContain('Practice tune');
    expect(element.querySelectorAll('.measure').length).toBe(4);
    expect(element.querySelector('.grid')?.textContent).toContain('Am');
    expect(element.querySelector('.suggested')?.textContent).toContain('120 BPM');
    expect(element.querySelector('bc-measure-inspector, bc-harmony-panel')).toBeNull();
    expect(TestBed.inject(ChartPlayer).bpm()).toBe(120);
  });

  it('lets the reader practice slower without changing the song', async () => {
    const { fixture, element } = await render();
    button(element, '50%').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(TestBed.inject(ChartPlayer).bpm()).toBe(60);
    expect(element.querySelector('.current')?.textContent).toContain('60 BPM');
    expect(TestBed.inject(SongStore).find('song-1')?.bpm).toBe(120);
    expect(repository.saves).toBe(0);

    button(element, 'Use suggested tempo').click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(TestBed.inject(ChartPlayer).bpm()).toBe(120);
  });

  it('takes the tempo typed in the transport bar as the reader tempo', async () => {
    const { fixture, element } = await render();
    const input = element.querySelector<HTMLInputElement>('bc-transport-bar input.bpm')!;
    input.value = '90';
    input.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(TestBed.inject(ChartPlayer).bpm()).toBe(90);
    expect(TestBed.inject(SongStore).find('song-1')?.bpm).toBe(120);
    expect(repository.saves).toBe(0);
  });

  it('shows the section rhythm for the instrument the reader picks', async () => {
    const { fixture, element } = await render();
    const player = TestBed.inject(ChartPlayer);
    const symbols = () =>
      [...element.querySelectorAll('bc-rhythm-strip .symbol')]
        .map((node) => node.textContent?.trim())
        .join('');

    player.setInstrument('guitar');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(symbols()).toBe('↓·↓↑·↑↓↑');

    player.setInstrument('piano');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(symbols()).toBe('/·//·///' + '/···/···');
  });
});
