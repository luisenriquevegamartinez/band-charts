import { TestBed } from '@angular/core/testing';
import { RHYTHM_PRESETS, RhythmPattern } from '@band-charts/music-theory';
import { RhythmField } from './rhythm-field';

describe('RhythmField', () => {
  function render(rhythm: RhythmPattern | undefined) {
    const fixture = TestBed.createComponent(RhythmField);
    fixture.componentRef.setInput('idPrefix', 'test');
    fixture.componentRef.setInput('rhythm', rhythm);
    const emitted: (RhythmPattern | undefined)[] = [];
    fixture.componentInstance.rhythmChange.subscribe((value) => emitted.push(value));
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement, emitted };
  }

  function type(element: HTMLElement, text: string): void {
    const input = element.querySelector<HTMLInputElement>('#test-rhythm')!;
    input.value = text;
    input.dispatchEvent(new Event('change'));
  }

  it('shows the pattern as text when the section has one', () => {
    const { element } = render(RHYTHM_PRESETS[0].pattern);
    expect(element.querySelector<HTMLInputElement>('#test-rhythm')?.value).toBe('D-DU-UDU');
  });

  it('emits a typed pattern', () => {
    const { element, emitted } = render(RHYTHM_PRESETS[0].pattern);
    type(element, 'D---D-DU');
    expect(emitted).toEqual([
      { subdivision: 2, steps: ['hit', 'rest', 'rest', 'rest', 'hit', 'rest', 'hit', 'hit'] },
    ]);
  });

  it('explains a typing mistake instead of saving it', () => {
    const { fixture, element, emitted } = render(RHYTHM_PRESETS[0].pattern);
    type(element, 'D-D');
    fixture.detectChanges();
    expect(emitted).toEqual([]);
    expect(element.querySelector('.error')?.textContent).toContain('whole beats');
  });
});
