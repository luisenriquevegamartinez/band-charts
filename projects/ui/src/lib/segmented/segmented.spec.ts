import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Segmented } from './segmented';

@Component({
  imports: [Segmented],
  template: `<ui-segmented label="Theme" [options]="options" [(value)]="value" />`,
})
class Host {
  readonly options = [
    { value: 'system', label: 'System' },
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
  ];
  readonly value = signal('light');
}

describe('Segmented', () => {
  async function render() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    return { fixture, element, options: () => [...element.querySelectorAll<HTMLElement>('[role="option"]')] };
  }

  it('exposes a labelled listbox with the current value selected', async () => {
    const { element, options } = await render();
    const listbox = element.querySelector('[role="listbox"]') as HTMLElement;
    const labelId = listbox.getAttribute('aria-labelledby') as string;
    expect(element.querySelector(`#${labelId}`)?.textContent).toBe('Theme');
    expect(options().map((o) => o.getAttribute('aria-selected'))).toEqual(['false', 'true', 'false']);
  });

  it('selects on click', async () => {
    const { fixture, options } = await render();
    options()[2].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('dark');
  });

  it('moves and selects with the arrow keys (one tab stop)', async () => {
    const { fixture, options } = await render();
    expect(options().filter((o) => o.tabIndex === 0)).toHaveLength(1);
    options()[1].focus();
    options()[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('dark');
  });
});
