import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  it('should create the app shell with Dev Tools title and top bar', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('.app-title')?.textContent).toContain('Dev Tools');
  });

  it('hides Lines/Wrap toggles on non-editor routes and opens preferences popover', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.currentPath.set('converter');
    fixture.detectChanges();
    expect(app.canToggleLineNumbers()).toBe(true);

    app.currentPath.set('uuid');
    fixture.detectChanges();
    expect(app.canToggleLineNumbers()).toBe(false);

    const prefsBtn = fixture.nativeElement.querySelector('.prefs-toggle') as HTMLButtonElement | null;
    expect(prefsBtn).toBeTruthy();
    prefsBtn?.click();
    fixture.detectChanges();
    expect(app.prefsOpen()).toBe(true);
    expect(fixture.nativeElement.querySelector('.prefs-popover')).toBeTruthy();
  });

  it('registers json-schema alias and wildcard fallback route', () => {
    expect(routes.some(r => r.path === 'json-schema')).toBe(true);
    expect(routes[routes.length - 1]?.path).toBe('**');
  });

  it('suppresses duplicate guide banner on tools landing page and syncs favorites with hub', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    app.currentPath.set('tools');
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.guide-card')).toBeNull();

    app.toggleFavorite('diff');
    expect(app.isFavorite('diff')).toBe(true);
    app.toggleFavorite('diff');
    expect(app.isFavorite('diff')).toBe(false);
  });
});
