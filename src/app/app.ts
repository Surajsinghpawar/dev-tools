import { Component, computed, DestroyRef, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { filter } from 'rxjs';
import { APP_BUILD_DATE, APP_VERSION } from './app-version';
import { LineNumberManagerDirective } from './line-numbers/line-number-manager.directive';
import { LineNumberSettings } from './line-numbers/line-number-settings';
import { AppPreferencesService, clearAllSavedDrafts, RECENT_TOOLS_STORAGE_KEY, StartPageMode } from './shared/app-preferences';
import { getSafeStorage, onCopySuccess } from './shared/clipboard';
import { normalizeToolPath, readFavorites, toggleFavoritePath, writeFavorites } from './shared/favorites';
import { EditorAssistDirective } from './shared/editor-assist.directive';
import { TOOL_CATALOG, TOOL_CATEGORY_GROUPS, ToolGroupId, toolSupportsEditorPrefs } from './shared/tool-catalog';
import { onDraftSaved, isDraftMemoryEnabled, setDraftMemoryEnabled } from './shared/tool-handoff';
import { ToolGuideComponent } from './tool-guide/tool-guide';

@Component({
  selector: 'app-root',
  imports: [
    NgTemplateOutlet,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatIconModule,
    MatButtonModule,
    LineNumberManagerDirective,
    EditorAssistDirective,
    ToolGuideComponent
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  protected readonly title = signal('json-key-converter');
  readonly version = APP_VERSION;
  readonly buildDate = APP_BUILD_DATE;
  readonly groups = TOOL_CATEGORY_GROUPS;
  readonly allTabs = TOOL_CATALOG;
  readonly totalToolsCount = computed(() => this.allTabs.length);
  readonly versionSummary = computed(() => `v${this.version} · ${this.totalToolsCount()} tools · Updated ${this.buildDate}`);

  readonly isDark = signal(true);
  readonly sidebarOpen = signal(false);
  readonly sidebarCollapsed = signal(false);
  readonly sidebarCompact = signal(false);
  readonly favoritesOnly = signal(false);
  readonly toolQuery = signal('');
  readonly expandedGroups = signal<Record<ToolGroupId, boolean>>({
    json: true,
    sql: true,
    security: true,
    devops: true,
    text: true,
    frameworks: true,
  });

  @ViewChild('paletteInput') paletteInput?: ElementRef<HTMLInputElement>;
  readonly favoritePaths = signal<string[]>([]);
  readonly recentPaths = signal<string[]>([]);
  readonly paletteOpen = signal(false);
  readonly paletteQuery = signal('');
  readonly paletteIndex = signal(0);
  readonly rememberDrafts = signal(isDraftMemoryEnabled());
  readonly draftSavedRecently = signal(false);
  readonly draftStatusLabel = computed(() =>
    !this.rememberDrafts() ? 'Drafts off' : (this.draftSavedRecently() ? 'Draft saved' : 'Auto-save')
  );
  readonly copyToast = signal<{ id: number; meta: string; leaving: boolean } | null>(null);
  readonly prefs = inject(AppPreferencesService);
  readonly prefsOpen = signal(false);
  readonly draftsClearedNote = signal('');

  private draftSaveTimer: ReturnType<typeof setTimeout> | null = null;
  private draftsClearedTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lineNumberSettings = inject(LineNumberSettings);
  private lastCopyButton: { el: HTMLElement; time: number } | null = null;
  private toastLeaveTimer: ReturnType<typeof setTimeout> | null = null;
  private toastHideTimer: ReturnType<typeof setTimeout> | null = null;
  private toastCounter = 0;

  readonly currentPath = signal(this.pathFromUrl(this.router.url) || 'converter');
  readonly canonicalPath = computed(() => normalizeToolPath(this.currentPath()));
  readonly activeToolLabel = computed(() =>
    this.canonicalPath() === 'tools'
      ? 'All Tools'
      : (this.allTabs.find(tab => tab.path === this.canonicalPath())?.label ?? '')
  );

  readonly recentTabs = computed(() => {
    const byPath = new Map(this.allTabs.map(tab => [tab.path, tab]));
    return this.recentPaths()
      .map(path => byPath.get(path))
      .filter((tab): tab is NonNullable<typeof tab> => Boolean(tab));
  });

  readonly favoriteTabs = computed(() => {
    const byPath = new Map(this.allTabs.map(tab => [tab.path, tab]));
    return this.favoritePaths()
      .map(path => byPath.get(path))
      .filter((tab): tab is NonNullable<typeof tab> => Boolean(tab));
  });

  readonly paletteResults = computed(() => {
    const q = this.paletteQuery().trim().toLowerCase();
    const tabs = this.allTabs;
    if (!q) {
      const favSet = new Set(this.favoritePaths());
      const recentSet = new Set(this.recentPaths());
      return [
        ...this.favoriteTabs().map(t => ({ ...t, badge: 'Favorite' })),
        ...this.recentTabs().filter(t => !favSet.has(t.path)).map(t => ({ ...t, badge: 'Recent' })),
        ...tabs.filter(t => !favSet.has(t.path) && !recentSet.has(t.path)).map(t => ({ ...t, badge: t.category })),
      ];
    }
    return tabs
      .filter(t =>
        t.label.toLowerCase().includes(q) ||
        t.path.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.keywords.toLowerCase().includes(q)
      )
      .map(t => ({ ...t, badge: t.category }));
  });

  readonly filteredGroups = computed(() => {
    const favsOnly = this.favoritesOnly() && this.favoritePaths().length > 0;
    const favSet = favsOnly ? new Set(this.favoritePaths()) : null;
    const query = this.toolQuery().trim().toLowerCase();

    return this.groups
      .map(group => {
        const items = this.allTabs.filter(tab => {
          if (tab.group !== group.id) return false;
          if (favSet && !favSet.has(tab.path)) return false;
          if (!query) return true;
          return (
            tab.label.toLowerCase().includes(query) ||
            tab.path.toLowerCase().includes(query) ||
            tab.keywords.toLowerCase().includes(query)
          );
        });
        return { ...group, items };
      })
      .filter(sec => (!query && !favsOnly) || sec.items.length > 0);
  });

  readonly totalMatchingTools = computed(() =>
    this.filteredGroups().reduce((sum, g) => sum + g.items.length, 0)
  );

  readonly isCurrentFavorite = computed(() => this.favoritePaths().includes(this.canonicalPath()));
  readonly isToolRoute = computed(() => this.allTabs.some(t => t.path === this.canonicalPath()));

  readonly activeGroup = computed<ToolGroupId | ''>(() =>
    this.allTabs.find(t => t.path === this.canonicalPath())?.group ?? ''
  );

  readonly canToggleLineNumbers = computed(() =>
    toolSupportsEditorPrefs(this.canonicalPath())
  );
  readonly lineNumbersEnabled = computed(() => this.lineNumberSettings.isEnabled(this.currentPath()));
  readonly wrapEnabled = computed(() => this.lineNumberSettings.isWrapEnabled(this.currentPath()));

  readonly allGroupsExpanded = computed(() =>
    Object.values(this.expandedGroups()).some(Boolean)
  );

  constructor() {
    this.lineNumberSettings.setActiveTool(this.currentPath());
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => {
        const path = this.pathFromUrl(event.urlAfterRedirects);
        this.currentPath.set(path);
        this.lineNumberSettings.setActiveTool(path);
        const canonical = normalizeToolPath(path);
        this.recordRecent(canonical);
        this.expandGroupForPath(canonical);
      });
  }

  private pathFromUrl(url: string): string {
    return url.split(/[?#]/, 1)[0].replace(/^\/+|\/+$/g, '');
  }

  toggleTheme(): void {
    this.setTheme(!this.isDark(), true);
  }

  toggleLineNumbers(): void {
    this.lineNumberSettings.toggle(this.currentPath());
  }

  toggleWrap(): void {
    this.lineNumberSettings.toggleWrap(this.currentPath());
  }

  toggleRememberDrafts(): void {
    const next = !this.rememberDrafts();
    this.rememberDrafts.set(next);
    setDraftMemoryEnabled(next);
  }

  togglePrefsMenu(event: Event): void {
    event.stopPropagation();
    this.prefsOpen.update(v => !v);
  }

  closePrefsMenu(): void {
    this.prefsOpen.set(false);
  }

  setStartPage(mode: StartPageMode): void {
    this.prefs.setStartPage(mode);
  }

  toggleAutoLoadExamples(): void {
    this.prefs.setAutoLoadExamples(!this.prefs.autoLoadExamples());
  }

  toggleSmartTooltips(): void {
    this.prefs.setSmartTooltips(!this.prefs.smartTooltips());
  }

  clearAllDrafts(): void {
    const count = clearAllSavedDrafts();
    this.draftsClearedNote.set(count === 0 ? 'No saved drafts' : `Cleared ${count} draft${count === 1 ? '' : 's'}`);
    if (this.draftsClearedTimer) clearTimeout(this.draftsClearedTimer);
    this.draftsClearedTimer = setTimeout(() => this.draftsClearedNote.set(''), 2500);
  }

  toggleSidebar(): void {
    this.sidebarOpen.update(open => !open);
  }

  closeSidebar(): void {
    this.sidebarOpen.set(false);
  }

  onToolQueryInput(event: Event): void {
    this.toolQuery.set((event.target as HTMLInputElement).value);
  }

  clearToolQuery(): void {
    this.toolQuery.set('');
  }

  toggleSidebarCollapse(): void {
    const next = !this.sidebarCollapsed();
    this.sidebarCollapsed.set(next);
    getSafeStorage()?.setItem('dev-tools-sidebar-collapsed', String(next));
  }

  toggleSidebarCompact(): void {
    const next = !this.sidebarCompact();
    this.sidebarCompact.set(next);
    getSafeStorage()?.setItem('dev-tools-sidebar-compact', String(next));
  }

  toggleFavoritesOnly(): void {
    this.favoritesOnly.update(v => !v);
  }

  isGroupExpanded(id: ToolGroupId): boolean {
    if (this.toolQuery().trim() || this.favoritesOnly()) return true;
    return this.expandedGroups()[id] !== false;
  }

  toggleGroupExpanded(id: ToolGroupId): void {
    this.expandedGroups.update(prev => ({ ...prev, [id]: !prev[id] }));
    this.saveSectionState();
  }

  toggleAllGroups(): void {
    const next = !this.allGroupsExpanded();
    this.expandedGroups.set({
      json: next,
      sql: next,
      security: next,
      devops: next,
      text: next,
      frameworks: next,
    });
    this.saveSectionState();
  }

  private expandGroupForPath(canonical: string): void {
    const found = this.allTabs.find(t => t.path === canonical);
    if (found) {
      this.expandedGroups.update(prev => ({ ...prev, [found.group]: true }));
    }
    if (typeof window !== 'undefined') {
      setTimeout(() => {
        const activeEl = window.document.querySelector('.sidebar .nav-item.active') as HTMLElement | null;
        if (activeEl && typeof activeEl.scrollIntoView === 'function') {
          activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }, 40);
    }
  }

  openCommandPalette(): void {
    this.paletteQuery.set('');
    this.paletteIndex.set(0);
    this.paletteOpen.set(true);
    setTimeout(() => this.paletteInput?.nativeElement.focus(), 20);
  }

  closeCommandPalette(): void {
    this.paletteOpen.set(false);
  }

  onPaletteQuery(event: Event): void {
    this.paletteQuery.set((event.target as HTMLInputElement).value);
    this.paletteIndex.set(0);
  }

  onPaletteKeydown(event: KeyboardEvent): void {
    const results = this.paletteResults();
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeCommandPalette();
    } else if (event.key === 'ArrowDown' && results.length) {
      event.preventDefault();
      this.paletteIndex.update(idx => (idx + 1) % results.length);
    } else if (event.key === 'ArrowUp' && results.length) {
      event.preventDefault();
      this.paletteIndex.update(idx => (idx - 1 + results.length) % results.length);
    } else if (event.key === 'Enter' && results.length) {
      event.preventDefault();
      const chosen = results[this.paletteIndex()] ?? results[0];
      if (chosen) this.selectPaletteTool(chosen.path);
    }
  }

  selectPaletteTool(path: string): void {
    this.closeCommandPalette();
    this.closeSidebar();
    this.router.navigateByUrl('/' + path);
  }

  private recordRecent(path: string): void {
    if (!this.allTabs.some(t => t.path === path)) return;
    const next = [path, ...this.recentPaths().filter(p => p !== path)].slice(0, 5);
    this.recentPaths.set(next);
    try {
      getSafeStorage()?.setItem(RECENT_TOOLS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
  }

  isFavorite(path: string): boolean {
    return this.favoritePaths().includes(path);
  }

  toggleFavorite(path: string, event?: Event): void {
    event?.preventDefault();
    event?.stopPropagation();
    const next = toggleFavoritePath(this.favoritePaths(), path);
    this.favoritePaths.set(next);
    if (next.length === 0) this.favoritesOnly.set(false);
    writeFavorites(next);
  }

  private saveSectionState(): void {
    const storage = getSafeStorage();
    if (!storage) return;
    try {
      storage.setItem('dev-tools-sections-v2', JSON.stringify(this.expandedGroups()));
    } catch {
      // Ignore storage errors.
    }
  }

  private triggerCopyFeedback(length: number): void {
    this.clearToastTimers();
    const meta = length === 1 ? '1 char' : `${length.toLocaleString()} chars`;
    const id = ++this.toastCounter;
    this.copyToast.set({ id, meta, leaving: false });

    this.toastLeaveTimer = setTimeout(() => {
      this.copyToast.update(cur => (cur && cur.id === id ? { ...cur, leaving: true } : cur));
    }, 1650);
    this.toastHideTimer = setTimeout(() => {
      this.copyToast.update(cur => (cur && cur.id === id ? null : cur));
    }, 1900);

    if (this.lastCopyButton && Date.now() - this.lastCopyButton.time < 400) {
      const btn = this.lastCopyButton.el;
      btn.classList.remove('copy-pop');
      void btn.offsetWidth;
      btn.classList.add('copy-pop');
      setTimeout(() => btn.classList.remove('copy-pop'), 1800);
    }
  }

  private clearToastTimers(): void {
    if (this.toastLeaveTimer) { clearTimeout(this.toastLeaveTimer); this.toastLeaveTimer = null; }
    if (this.toastHideTimer) { clearTimeout(this.toastHideTimer); this.toastHideTimer = null; }
  }

  private setTheme(isDark: boolean, persist: boolean): void {
    this.isDark.set(isDark);
    if (typeof window !== 'undefined') {
      window.document.documentElement.classList.toggle('dark-theme', isDark);
      const themeColorMeta = window.document.querySelector('meta[name="theme-color"]');
      if (themeColorMeta) {
        themeColorMeta.setAttribute('content', isDark ? '#060811' : '#e8ebf0');
      }
      if (persist) {
        getSafeStorage()?.setItem('dev-tools-theme', isDark ? 'dark' : 'light');
      }
    }
  }

  async ngOnInit(): Promise<void> {
    if (typeof window !== 'undefined') {
      const storage = getSafeStorage();
      this.setTheme(storage?.getItem('dev-tools-theme') !== 'light', false);
      if (storage?.getItem('dev-tools-sidebar-collapsed') === 'true') this.sidebarCollapsed.set(true);
      if (storage?.getItem('dev-tools-sidebar-compact') === 'true') this.sidebarCompact.set(true);
      try {
        const rawSec = storage?.getItem('dev-tools-sections-v2');
        if (rawSec) {
          const s = JSON.parse(rawSec) as Partial<Record<ToolGroupId, boolean>>;
          this.expandedGroups.update(prev => ({
            json: typeof s.json === 'boolean' ? s.json : prev.json,
            sql: typeof s.sql === 'boolean' ? s.sql : prev.sql,
            security: typeof s.security === 'boolean' ? s.security : prev.security,
            devops: typeof s.devops === 'boolean' ? s.devops : prev.devops,
            text: typeof s.text === 'boolean' ? s.text : prev.text,
            frameworks: typeof s.frameworks === 'boolean' ? s.frameworks : prev.frameworks,
          }));
        }
      } catch {
        // Ignore malformed section state.
      }

      const validPaths = new Set(this.allTabs.map(tab => tab.path));
      this.favoritePaths.set(readFavorites(validPaths));
      this.expandGroupForPath(this.canonicalPath());
      try {
        const rawRecent = storage?.getItem(RECENT_TOOLS_STORAGE_KEY);
        if (rawRecent) {
          const parsed = JSON.parse(rawRecent);
          if (Array.isArray(parsed)) {
            this.recentPaths.set(
              parsed.map(p => normalizeToolPath(String(p))).filter(p => validPaths.has(p)).slice(0, 5)
            );
          }
        }
      } catch {
        // Ignore corrupt recent history.
      }

      const onDocClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement | null;
        const btn = target?.closest('.copy-btn, .mini-copy') as HTMLElement | null;
        if (btn) this.lastCopyButton = { el: btn, time: Date.now() };
        if (this.prefsOpen() && !target?.closest('.prefs-wrap')) {
          this.prefsOpen.set(false);
        }
      };
      const onGlobalKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape' && this.prefsOpen()) {
          this.prefsOpen.set(false);
        }
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          if (this.paletteOpen()) this.closeCommandPalette();
          else this.openCommandPalette();
          return;
        }
        if (event.altKey && !event.ctrlKey && !event.metaKey) {
          const key = event.key.toLowerCase();
          if (key === 'l' && this.canToggleLineNumbers()) { event.preventDefault(); this.toggleLineNumbers(); }
          else if (key === 'w' && this.canToggleLineNumbers()) { event.preventDefault(); this.toggleWrap(); }
          else if (key === 's') { event.preventDefault(); this.toggleRememberDrafts(); }
        }
      };
      window.document.addEventListener('click', onDocClick, true);
      window.document.addEventListener('keydown', onGlobalKey);
      const unsubCopy = onCopySuccess(({ length }) => this.triggerCopyFeedback(length));
      const unsubDraft = onDraftSaved(() => {
        this.draftSavedRecently.set(true);
        if (this.draftSaveTimer) clearTimeout(this.draftSaveTimer);
        this.draftSaveTimer = setTimeout(() => this.draftSavedRecently.set(false), 2200);
      });
      this.destroyRef.onDestroy(() => {
        window.document.removeEventListener('click', onDocClick, true);
        window.document.removeEventListener('keydown', onGlobalKey);
        unsubCopy();
        unsubDraft();
        if (this.draftSaveTimer) clearTimeout(this.draftSaveTimer);
        if (this.draftsClearedTimer) clearTimeout(this.draftsClearedTimer);
        this.clearToastTimers();
      });
    }
    if (typeof window !== 'undefined' && window.parent !== window) {
      try {
        const microsoftTeams = await import('@microsoft/teams-js');
        await microsoftTeams.app.initialize();
      } catch (error) {
        console.warn('Teams SDK initialization failed.', error);
      }
    }
  }
}
