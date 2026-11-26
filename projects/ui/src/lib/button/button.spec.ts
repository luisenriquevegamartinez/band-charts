import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Button } from './button';

@Component({
  imports: [Button],
  template: `
    <button uiButton type="button">Raised</button>
    <button uiButton variant="accent" small type="button">Accent</button>
    <button uiButton icon type="button" aria-label="Settings">⚙</button>
  `,
})
class Host {}

describe('Button', () => {
  it('stays a native button and reflects its variants as classes', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const [raised, accent, icon] = [...(fixture.nativeElement as HTMLElement).querySelectorAll('button')];
    expect(raised.tagName).toBe('BUTTON');
    expect(raised.className).not.toContain('accent');
    expect(accent.classList).toContain('accent');
    expect(accent.classList).toContain('small');
    expect(icon.classList).toContain('icon');
    expect(icon.getAttribute('aria-label')).toBe('Settings');
  });
});
