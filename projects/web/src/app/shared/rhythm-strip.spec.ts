import { TestBed } from '@angular/core/testing';
import { parseRhythm, RhythmPattern } from '@band-charts/music-theory';
import { RhythmStrip } from './rhythm-strip';

function pattern(text: string, subdivision: 2 | 4 = 2): RhythmPattern {
  const result = parseRhythm(text, subdivision);
  if (!('pattern' in result)) throw new Error(text);
  return result.pattern;
}

describe('RhythmStrip', () => {
  function render(rhythm: RhythmPattern, instrument: 'guitar' | 'piano' | 'bass', beats = 4) {
    const fixture = TestBed.createComponent(RhythmStrip);
    fixture.componentRef.setInput('pattern', rhythm);
    fixture.componentRef.setInput('instrument', instrument);
    fixture.componentRef.setInput('beatsPerMeasure', beats);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const symbols = [...element.querySelectorAll('.symbol')]
      .map((node) => node.textContent?.trim())
      .join('');
    return { element, symbols };
  }

  it('draws strum arrows for guitar, grouped by beat', () => {
    const { element, symbols } = render(pattern('D-DU-UDU'), 'guitar');
    expect(symbols).toBe('↓·↓↑·↑↓↑');
    expect(element.querySelectorAll('.beat').length).toBe(4);
    expect(element.querySelector('.visually-hidden')?.textContent).toContain(
      'Strum pattern: down, rest, down, up',
    );
  });

  it('draws slashes for bass and marks accents', () => {
    const { element, symbols } = render(pattern('x-X-'), 'bass', 2);
    expect(symbols).toBe('/·/·');
    expect(element.querySelectorAll('.row').length).toBe(1);
    expect(element.querySelectorAll('.accent').length).toBe(1);
    expect(element.querySelector('.visually-hidden')?.textContent).toContain('hit accented');
  });

  it('draws piano as two rows: chords on top, bass on beats 1 and 3 below', () => {
    const { element } = render(pattern('D-DU-UDU'), 'piano');
    const rows = [...element.querySelectorAll('.row')];
    expect(rows.length).toBe(2);
    const symbolsOf = (row: Element) =>
      [...row.querySelectorAll('.symbol')].map((node) => node.textContent?.trim()).join('');
    expect(symbolsOf(rows[0])).toBe('/·//·///');
    expect(symbolsOf(rows[1])).toBe('/···/···');
    expect(rows[0].querySelectorAll('.count').length).toBe(0);
    expect(rows[1].querySelectorAll('.count').length).toBe(8);
    expect(element.querySelector('.visually-hidden')?.textContent).toContain(
      'Left hand: bass on beats 1, 3',
    );
  });

  it('counts sixteenths as 1 e & a', () => {
    const { element } = render(pattern('DUDU', 4), 'guitar', 1);
    expect([...element.querySelectorAll('.count')].map((node) => node.textContent?.trim())).toEqual(
      ['1', 'e', '&', 'a'],
    );
  });
});
