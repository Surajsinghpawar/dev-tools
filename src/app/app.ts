import { Component, computed, DestroyRef, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { filter } from 'rxjs';
import { APP_BUILD_DATE, APP_VERSION } from './app-version';
import { LineNumberManagerDirective } from './line-numbers/line-number-manager.directive';
import { LineNumberSettings } from './line-numbers/line-number-settings';
import {
  AppPreferencesService,
  clearAllSavedDrafts,
  exportWorkspaceSettingsBundle,
  importWorkspaceSettingsBundle,
  resolveStartRoute,
  StartPageMode,
} from './shared/app-preferences';
import { getSafeStorage, onCopySuccess } from './shared/clipboard';
import { buildFeedbackIssueUrl, CHANGELOG_ENTRIES, REPO_URL } from './shared/changelog.data';
import { ContextMenuService } from './shared/context-menu.service';
import { downloadTextFile } from './shared/download';
import { FavoritesService, normalizeToolPath } from './shared/favorites';
import { EditorAssistDirective } from './shared/editor-assist.directive';
import { ToolActionsService } from './shared/tool-actions.service';
import { openToolNavContextMenu } from './shared/tool-context-menu';
import {
  getFuzzyHighlightSegments,
  HighlightSegment,
  scoreFuzzyToolMatch,
  TOOL_CATALOG,
  TOOL_CATEGORY_GROUPS,
  ToolCatalogEntry,
  ToolGroupId,
  toolSupportsEditorPrefs,
} from './shared/tool-catalog';
import { onDraftSaved, isDraftMemoryEnabled, setDraftMemoryEnabled } from './shared/tool-handoff';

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
  ],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  protected readonly title = signal('dev-tools');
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
    text: true,
    security: true,
    utilities: true,
    sql: true,
    dotnet: true,
  });

  @ViewChild('paletteInput') paletteInput?: ElementRef<HTMLInputElement>;
  private readonly favoritesService = inject(FavoritesService);
  readonly favoritePaths = this.favoritesService.favoritePaths;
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
  readonly toolActions = inject(ToolActionsService);
  readonly recentPaths = this.prefs.recentPaths;
  readonly pinnedPaths = this.prefs.pinnedPaths;
  readonly hiddenPaths = this.prefs.hiddenPaths;
  readonly prefsOpen = signal(false);
  readonly changelogOpen = signal(false);
  readonly changelogEntries = CHANGELOG_ENTRIES;
  readonly draftsClearedNote = signal('');
  readonly settingsNote = signal('');
  readonly swUpdateWorker = signal<ServiceWorker | null>(null);
  private previousFocusEl: HTMLElement | null = null;
  readonly feedbackUrl = computed(() => buildFeedbackIssueUrl(this.version, this.canonicalPath(), 'bug'));
  readonly featureRequestUrl = computed(() => buildFeedbackIssueUrl(this.version, this.canonicalPath(), 'feature'));
  readonly repoUrl = REPO_URL;

  private draftSaveTimer: ReturnType<typeof setTimeout> | null = null;
  private draftsClearedTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly lineNumberSettings = inject(LineNumberSettings);
  private lastCopyButton: { el: HTMLElement; time: number } | null = null;
  private toastLeaveTimer: ReturnType<typeof setTimeout> | null = null;
  private toastHideTimer: ReturnType<typeof setTimeout> | null = null;
  private toastCounter = 0;

  readonly currentPath = signal(this.pathFromUrl(this.router.url) || resolveStartRoute());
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
    const rawQ = this.paletteQuery();
    const q = rawQ.trim().toLowerCase();
    const tabs = this.allTabs;
    const actions = this.toolActions.getActiveActions();

    const hl = (label: string): HighlightSegment[] => getFuzzyHighlightSegments(label, rawQ);

    const matchedActions = actions
      .filter(a => !q || a.label.toLowerCase().includes(q) || (a.category ?? '').toLowerCase().includes(q))
      .map(a => ({
        kind: 'action' as const,
        section: 'Current Tool',
        key: `act:${a.id}`,
        path: '',
        icon: a.icon,
        label: a.label,
        segments: hl(a.label),
        badge: a.category ?? 'Current Tool',
        shortcut: a.shortcut,
        disabled: a.disabled,
        run: a.run,
      }));

    const quickActionDefs: Array<{
      id: string;
      icon: string;
      label: string;
      keywords: string;
      shortcut?: string;
      run: () => void;
    }> = [
      {
        id: 'qa-theme',
        icon: this.isDark() ? 'light_mode' : 'dark_mode',
        label: this.isDark() ? 'Switch to Light Theme' : 'Switch to Dark Theme',
        keywords: 'theme light dark mode appearance toggle',
        run: () => this.toggleTheme(),
      },
      {
        id: 'qa-autosave',
        icon: this.rememberDrafts() ? 'save' : 'save_as',
        label: this.rememberDrafts() ? 'Disable Auto-Save Drafts' : 'Enable Auto-Save Drafts',
        keywords: 'auto save drafts persist storage toggle',
        shortcut: 'Alt+S',
        run: () => this.toggleRememberDrafts(),
      },
      {
        id: 'qa-clear-drafts',
        icon: 'delete_sweep',
        label: 'Clear Saved Drafts',
        keywords: 'clear reset drafts cache storage delete',
        run: () => this.clearAllDrafts(),
      },
    ];
    if (this.canToggleLineNumbers()) {
      quickActionDefs.push(
        {
          id: 'qa-lines',
          icon: 'format_list_numbered',
          label: this.lineNumbersEnabled() ? 'Hide Line Numbers' : 'Show Line Numbers',
          keywords: 'line numbers gutter editor toggle',
          shortcut: 'Alt+L',
          run: () => this.toggleLineNumbers(),
        },
        {
          id: 'qa-wrap',
          icon: 'wrap_text',
          label: this.wrapEnabled() ? 'Disable Word Wrap' : 'Enable Word Wrap',
          keywords: 'word wrap scroll editor toggle',
          shortcut: 'Alt+W',
          run: () => this.toggleWrap(),
        }
      );
    }

    const matchedQuickActions = quickActionDefs
      .filter(qa => !q || qa.label.toLowerCase().includes(q) || qa.keywords.includes(q))
      .map(qa => ({
        kind: 'action' as const,
        section: 'Quick Actions',
        key: qa.id,
        path: '',
        icon: qa.icon,
        label: qa.label,
        segments: hl(qa.label),
        badge: 'Quick Action',
        shortcut: qa.shortcut,
        disabled: false,
        run: qa.run,
      }));

    let rawList;
    if (!q) {
      const favSet = new Set(this.favoritePaths());
      const recentSet = new Set(this.recentPaths());
      const favItems = this.favoriteTabs().map(t => ({
        kind: 'tool' as const,
        section: 'Favorites',
        key: t.path,
        ...t,
        segments: hl(t.label),
        badge: 'Favorite',
        shortcut: undefined,
        disabled: false,
        run: undefined,
      }));
      const recentItems = this.recentTabs()
        .filter(t => !favSet.has(t.path))
        .map(t => ({
          kind: 'tool' as const,
          section: 'Recent',
          key: t.path,
          ...t,
          segments: hl(t.label),
          badge: 'Recent',
          shortcut: undefined,
          disabled: false,
          run: undefined,
        }));
      const otherItems = tabs
        .filter(t => !favSet.has(t.path) && !recentSet.has(t.path))
        .map(t => ({
          kind: 'tool' as const,
          section: 'All Tools',
          key: t.path,
          ...t,
          segments: hl(t.label),
          badge: t.category,
          shortcut: undefined,
          disabled: false,
          run: undefined,
        }));
      rawList = [...matchedActions, ...favItems, ...recentItems, ...matchedQuickActions, ...otherItems];
    } else {
      const matchedTools = tabs
        .map(t => ({ tool: t, score: scoreFuzzyToolMatch(t, q) }))
        .filter(x => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map(x => ({
          kind: 'tool' as const,
          section: 'All Tools',
          key: x.tool.path,
          ...x.tool,
          segments: hl(x.tool.label),
          badge: x.tool.category,
          shortcut: undefined,
          disabled: false,
          run: undefined,
        }));
      rawList = [...matchedActions, ...matchedTools, ...matchedQuickActions];
    }

    let lastSection = '';
    return rawList.map(item => {
      const sectionHeader = item.section !== lastSection ? item.section : '';
      lastSection = item.section;
      return { ...item, sectionHeader };
    });
  });

  readonly filteredGroups = computed(() => {
    const favsOnly = this.favoritesOnly() && this.favoritePaths().length > 0;
    const favSet = favsOnly ? new Set(this.favoritePaths()) : null;
    const hiddenSet = new Set(this.hiddenPaths());
    const pinnedList = this.pinnedPaths();
    const pinRank = new Map(pinnedList.map((p, idx) => [p, idx]));
    const query = this.toolQuery().trim().toLowerCase();

    return this.groups
      .map(group => {
        const items = this.allTabs
          .filter(tab => {
            if (tab.group !== group.id) return false;
            if (!query && !favsOnly && hiddenSet.has(tab.path)) return false;
            if (favSet && !favSet.has(tab.path)) return false;
            if (!query) return true;
            return (
              tab.label.toLowerCase().includes(query) ||
              tab.path.toLowerCase().includes(query) ||
              tab.keywords.toLowerCase().includes(query)
            );
          })
          .sort((a, b) => {
            const ra = pinRank.get(a.path);
            const rb = pinRank.get(b.path);
            if (ra !== undefined && rb !== undefined) return ra - rb;
            if (ra !== undefined) return -1;
            if (rb !== undefined) return 1;
            return 0;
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
  readonly lineNumbersEnabled = computed(() => this.lineNumberSettings.isEnabled(this.canonicalPath()));
  readonly wrapEnabled = computed(() => this.lineNumberSettings.isWrapEnabled(this.canonicalPath()));

  readonly allGroupsExpanded = computed(() =>
    Object.values(this.expandedGroups()).some(Boolean)
  );

  constructor() {
    this.lineNumberSettings.setActiveTool(this.canonicalPath());
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => {
        this.ctxMenu.close();
        this.closeCommandPalette();
        this.closeSidebar();
        const path = this.pathFromUrl(event.urlAfterRedirects);
        this.currentPath.set(path);
        const canonical = normalizeToolPath(path);
        this.lineNumberSettings.setActiveTool(canonical);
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
    this.lineNumberSettings.toggle(this.canonicalPath());
  }

  toggleWrap(): void {
    this.lineNumberSettings.toggleWrap(this.canonicalPath());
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

  setDefaultIndent(indent: 2 | 4): void {
    this.prefs.setDefaultIndent(indent);
  }

  setDefaultLineEnding(eol: '\n' | '\r\n'): void {
    this.prefs.setDefaultLineEnding(eol);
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
      text: next,
      security: next,
      utilities: next,
      sql: next,
      dotnet: next,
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
      }, 60);
    }
  }

  openCommandPalette(): void {
    if (typeof document !== 'undefined' && document.activeElement instanceof HTMLElement) {
      this.previousFocusEl = document.activeElement;
    }
    this.paletteQuery.set('');
    this.paletteIndex.set(0);
    this.paletteOpen.set(true);
    setTimeout(() => this.paletteInput?.nativeElement.focus(), 20);
  }

  closeCommandPalette(): void {
    this.paletteOpen.set(false);
    const prev = this.previousFocusEl;
    this.previousFocusEl = null;
    if (prev && prev.isConnected) {
      setTimeout(() => prev.focus(), 0);
    }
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
      if (chosen) this.selectPaletteEntry(chosen);
    }
  }

  selectPaletteEntry(item: { kind: 'tool' | 'action'; path: string; disabled?: boolean; run?: () => void }): void {
    if (item.kind === 'action') {
      if (item.disabled) return;
      this.closeCommandPalette();
      item.run?.();
      return;
    }
    this.selectPaletteTool(item.path);
  }

  selectPaletteTool(path: string): void {
    this.closeCommandPalette();
    this.closeSidebar();
    this.router.navigateByUrl('/' + path);
  }

  private recordRecent(path: string): void {
    this.prefs.recordRecentTool(path);
  }

  isFavorite(path: string): boolean {
    return this.favoritesService.isFavorite(path);
  }

  toggleFavorite(path: string, event?: Event): void {
    event?.preventDefault();
    event?.stopPropagation();
    const next = this.favoritesService.toggle(path);
    if (next.length === 0) this.favoritesOnly.set(false);
  }

  isPinned(path: string): boolean {
    return this.prefs.isPinned(path);
  }

  unhideAllTools(): void {
    this.prefs.unhideAllTools();
  }

  exportSettingsBundle(): void {
    const json = exportWorkspaceSettingsBundle(true, undefined, {
      favorites: this.favoritePaths(),
      pinnedTools: this.pinnedPaths(),
      hiddenTools: this.hiddenPaths(),
      recentTools: this.recentPaths(),
    });
    downloadTextFile('dev-tools-settings.json', json, 'application/json;charset=utf-8');
    this.settingsNote.set('Settings exported');
    setTimeout(() => this.settingsNote.set(''), 2500);
  }

  onSettingsFilePicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const res = importWorkspaceSettingsBundle(String(reader.result ?? ''));
        this.prefs.reloadFromStorage();
        this.favoritesService.reload();
        if (res.bundle.theme === 'light' || res.bundle.theme === 'dark') {
          this.setTheme(res.bundle.theme === 'dark', false);
        }
        if (typeof res.bundle.rememberDrafts === 'boolean') {
          this.rememberDrafts.set(res.bundle.rememberDrafts);
        }
        this.settingsNote.set(`Imported settings (${res.draftsRestored} drafts)`);
      } catch (e) {
        this.settingsNote.set(e instanceof Error ? e.message : 'Invalid settings file');
      }
      setTimeout(() => this.settingsNote.set(''), 3000);
      input.value = '';
    };
    reader.readAsText(file);
  }

  openSidebarToolContextMenu(event: MouseEvent, tool: Pick<ToolCatalogEntry, 'label' | 'path' | 'icon'>): void {
    openToolNavContextMenu({
      event,
      ctxMenu: this.ctxMenu,
      router: this.router,
      tool,
      isFavorite: this.isFavorite(tool.path),
      onToggleFavorite: () => this.toggleFavorite(tool.path),
      isPinned: this.isPinned(tool.path),
      onTogglePin: () => this.prefs.togglePinTool(tool.path),
      onHideTool: () => this.prefs.toggleHideTool(tool.path),
      onOpenGuide: () => this.toolActions.requestOpenGuide(),
      onNavigate: () => this.closeSidebar(),
    });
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
          const s = JSON.parse(rawSec) as Partial<Record<ToolGroupId | 'devops' | 'frameworks', boolean>>;
          this.expandedGroups.update(prev => ({
            json: typeof s.json === 'boolean' ? s.json : prev.json,
            text: typeof s.text === 'boolean' ? s.text : prev.text,
            security: typeof s.security === 'boolean' ? s.security : prev.security,
            utilities: typeof s.utilities === 'boolean' ? s.utilities : prev.utilities,
            sql: typeof s.sql === 'boolean' ? s.sql : prev.sql,
            dotnet: typeof s.dotnet === 'boolean'
              ? s.dotnet
              : (typeof s.frameworks === 'boolean' ? s.frameworks : (typeof s.devops === 'boolean' ? s.devops : prev.dotnet)),
          }));
        }
      } catch {
        // Ignore malformed section state.
      }

      this.expandGroupForPath(this.canonicalPath());

      const onDocClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement | null;
        const btn = target?.closest('.copy-btn, .mini-copy') as HTMLElement | null;
        if (btn) this.lastCopyButton = { el: btn, time: Date.now() };
        if (this.prefsOpen() && !target?.closest('.prefs-wrap')) {
          this.prefsOpen.set(false);
        }
      };
      const onGlobalKey = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          if (this.changelogOpen()) {
            this.changelogOpen.set(false);
            return;
          }
          if (this.toolActions.shortcutSheetOpen()) {
            this.toolActions.closeShortcutSheet();
            return;
          }
          if (this.prefsOpen()) {
            this.prefsOpen.set(false);
            return;
          }
          if (this.sidebarOpen()) {
            this.closeSidebar();
            return;
          }
        }
        const target = event.target as HTMLElement | null;
        const inEditable = Boolean(
          target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT' || target.isContentEditable)
        );
        if (event.key === '?' && !event.ctrlKey && !event.metaKey && !event.altKey && !inEditable) {
          event.preventDefault();
          this.toolActions.toggleShortcutSheet();
          return;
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
      const onSwUpdate = (ev: Event) => {
        const detail = (ev as CustomEvent<ServiceWorker>).detail;
        if (detail) this.swUpdateWorker.set(detail);
      };
      window.addEventListener('dt-sw-update', onSwUpdate);
      window.document.addEventListener('click', onDocClick, true);
      window.document.addEventListener('keydown', onGlobalKey);
      const unsubCopy = onCopySuccess(({ length }) => this.triggerCopyFeedback(length));
      const unsubDraft = onDraftSaved(() => {
        this.draftSavedRecently.set(true);
        if (this.draftSaveTimer) clearTimeout(this.draftSaveTimer);
        this.draftSaveTimer = setTimeout(() => this.draftSavedRecently.set(false), 2200);
      });
      this.destroyRef.onDestroy(() => {
        this.ctxMenu.close();
        window.removeEventListener('dt-sw-update', onSwUpdate);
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

  reloadForUpdate(): void {
    const worker = this.swUpdateWorker();
    if (worker) {
      worker.postMessage({ type: 'SKIP_WAITING' });
    } else if (typeof window !== 'undefined') {
      window.location.reload();
    }
  }

  dismissSwUpdate(): void {
    this.swUpdateWorker.set(null);
  }
}
