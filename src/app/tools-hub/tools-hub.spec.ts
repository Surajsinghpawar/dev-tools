import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AppPreferencesService } from '../shared/app-preferences';
import { FavoritesService } from '../shared/favorites';
import { ToolsHubComponent } from './tools-hub';

describe('ToolsHubComponent', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ToolsHubComponent],
      providers: [provideRouter([])],
    }).compileComponents();
  });

  it('filters tools cleanly, shows quick jump for recent tools, and resets starred filter when empty', () => {
    const prefs = TestBed.inject(AppPreferencesService);
    const favs = TestBed.inject(FavoritesService);
    prefs.recordRecentTool('jwt');

    const fixture = TestBed.createComponent(ToolsHubComponent);
    const hub = fixture.componentInstance;
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.hub-header-card')?.textContent).toContain(`${hub.tools.length} Tools`);
    expect(el.querySelector('.hub-resume-btn')?.textContent).toContain('Resume JWT Decoder');
    expect(el.querySelector('.hub-quick-card')).toBeTruthy();

    hub.toggleFavorite('jwt', new Event('click'));
    hub.selectedGroup.set('starred');
    fixture.detectChanges();
    expect(hub.filteredSections().length).toBe(1);

    // Unstarring the last starred tool exits empty starred view back to 'all'.
    hub.toggleFavorite('jwt', new Event('click'));
    expect(favs.isFavorite('jwt')).toBe(false);
    expect(hub.selectedGroup()).toBe('all');

    hub.query.set('spring boot');
    fixture.detectChanges();
    expect(hub.totalShown()).toBeGreaterThan(0);
  });
});
