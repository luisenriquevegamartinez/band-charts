import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('renders the landmarks and a skip link', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('header')).toBeTruthy();
    expect(element.querySelector('nav[aria-label="Primary"]')).toBeTruthy();
    expect(element.querySelector('main#main')).toBeTruthy();
    expect(element.querySelector('.skip-link')?.textContent).toContain('Skip to content');
  });
});
