import { Component, computed, DestroyRef, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { filter } from 'rxjs';
import { APP_BUILD_DATE, APP_VERSION } from './app-version';
import { LineNumberManagerDirective } from './line-numbers/line-number-manager.directive';
import { LineNumberSettings } from './line-numbers/line-number-settings';
import { onCopySuccess } from './shared/clipboard';
import { normalizeToolPath, readFavorites, toggleFavoritePath, writeFavorites } from './shared/favorites';
import { EditorAssistDirective } from './shared/editor-assist.directive';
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
  readonly totalToolsCount = computed(
    () => this.jsonTabs.length + this.textTabs.length + this.sqlTabs.length + this.dotnetTabs.length
  );
  readonly versionSummary = computed(() => `v${this.version} · ${this.totalToolsCount()} tools · Updated ${this.buildDate}`);
  readonly isDark = signal(true);
  readonly sidebarOpen = signal(false);
  readonly sidebarCollapsed = signal(false);
  readonly sidebarCompact = signal(false);
  readonly favoritesOnly = signal(false);
  readonly toolQuery = signal('');
  readonly favoritesExpanded = signal(true);
  readonly jsonExpanded = signal(true);
  readonly textExpanded = signal(true);
  readonly sqlExpanded = signal(true);
  readonly dotnetExpanded = signal(true);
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
  private draftSaveTimer: ReturnType<typeof setTimeout> | null = null;
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lineNumberSettings = inject(LineNumberSettings);
  private lastCopyButton: { el: HTMLElement; time: number } | null = null;
  private toastLeaveTimer: ReturnType<typeof setTimeout> | null = null;
  private toastHideTimer: ReturnType<typeof setTimeout> | null = null;
  private toastCounter = 0;

  readonly jsonTabs = [
    { path: 'converter',    icon: 'transform',         label: 'Key Converter',     keywords: 'pascal camel snake case json' },
    { path: 'diff',         icon: 'difference',        label: 'Diff Viewer',       keywords: 'json text compare lcs' },
    { path: 'schema',       icon: 'rule',              label: 'Schema Validator',  keywords: 'json schema validate' },
    { path: 'json-models',  icon: 'code',              label: 'JSON → Models',     keywords: 'typescript interface csharp class record' },
    { path: 'clean',        icon: 'cleaning_services', label: 'Clean JSON',        keywords: 'strip null empty sort minify' },
    { path: 'flatten',      icon: 'unfold_more',       label: 'Flatten',           keywords: 'unflatten dot separator' },
    { path: 'csv-xml',      icon: 'swap_horiz',        label: 'CSV / XML',         keywords: 'excel table xml json' },
    { path: 'yaml',         icon: 'swap_vert',         label: 'YAML ↔ JSON',       keywords: 'k8s docker config' },
    { path: 'query-string', icon: 'manage_search',     label: 'Query ↔ JSON',      keywords: 'url params query string' },
    { path: 'jsonpath',     icon: 'filter_alt',        label: 'JSONPath Tester',   keywords: 'jsonpath query filter jq find' },
    { path: 'mock-data',    icon: 'dataset',           label: 'Mock Data Seeder',  keywords: 'fake seed rows sql insert json' },
  ];

  readonly textTabs = [
    { path: 'text-format',  icon: 'format_list_bulleted', label: 'Text & Line Formatter', keywords: 'trim sort dedupe prefix suffix join' },
    { path: 'text-case',    icon: 'text_fields',          label: 'Case Converter',        keywords: 'upper lower camel snake kebab' },
    { path: 'encode',       icon: 'lock_open',            label: 'Encode / Decode',       keywords: 'base64 url html entities' },
    { path: 'jwt',          icon: 'token',                label: 'JWT Decoder',           keywords: 'token header payload exp' },
    { path: 'regex',        icon: 'search',               label: 'Regex Tester',          keywords: 'regexp match replace presets' },
    { path: 'hash',         icon: 'tag',                  label: 'Hash Generator',        keywords: 'sha256 sha384 sha512 hmac' },
    { path: 'lorem',        icon: 'article',              label: 'Lorem Ipsum',           keywords: 'placeholder text words' },
    { path: 'timestamp',    icon: 'schedule',             label: 'Timestamp',             keywords: 'unix epoch date iso timezone' },
    { path: 'uuid',           icon: 'key',           label: 'UUID / Token',      keywords: 'guid ulid hex random secret' },
    { path: 'color-contrast', icon: 'palette',       label: 'Color & Contrast',  keywords: 'hex rgb hsl wcag accessibility a11y' },
    { path: 'cert-decoder',   icon: 'verified_user', label: 'X.509 / PEM Cert',  keywords: 'ssl tls certificate x509 pem jwk thumbprint' },
  ];

  readonly sqlTabs = [
    { path: 'sql-formatter', icon: 'format_align_left',  label: 'SQL Formatter',      keywords: 'beautify minify tsql postgres mysql' },
    { path: 'sql-in',        icon: 'playlist_add_check', label: 'IN Clause Builder',  keywords: 'sql in not in values chunk' },
    { path: 'sql-insert',    icon: 'table_chart',        label: 'JSON → SQL / DDL',   keywords: 'create table insert update' },
    { path: 'sql-ddl-model', icon: 'code',               label: 'DDL → C# / TS',      keywords: 'create table entity model' },
    { path: 'sql-params',    icon: 'tune',               label: 'Param Binder',       keywords: 'bind parameter dapper sqlcommand' },
    { path: 'sql-conn',      icon: 'settings_ethernet',       label: 'Connection Strings', keywords: 'ado odbc jdbc uri sqlserver postgres' },
    { path: 'sql-dialect',   icon: 'translate',               label: 'SQL Dialect Conv',   keywords: 'tsql postgres mysql sqlite translate' },
    { path: 'sql-sp-dapper', icon: 'integration_instructions', label: 'SP → C# Dapper',    keywords: 'stored procedure dapper repository exec' },
  ];

  readonly dotnetTabs = [
    { path: 'csharp-ts',       icon: 'sync_alt',   label: 'C# ↔ TS DTO',          keywords: 'record class interface angular dotnet' },
    { path: 'appsettings-env', icon: 'settings',   label: 'appsettings ↔ Env',    keywords: 'docker azure keyvault env' },
    { path: 'curl-client',     icon: 'http',       label: 'cURL → HttpClient',    keywords: 'angular fetch http request' },
    { path: 'cron',            icon: 'schedule',   label: 'CRON Parser',          keywords: 'hangfire ncrontab schedule' },
    { path: 'enum-converter',  icon: 'list_alt',   label: 'Enum ↔ TS Options',    keywords: 'dropdown description display' },
    { path: 'log-unescape',   icon: 'bug_report',   label: 'Stack Trace / Unescape', keywords: 'serilog exception logs' },
    { path: 'ng-form',        icon: 'dynamic_form', label: 'Reactive Form Gen',      keywords: 'angular formgroup validators csharp dto' },
    { path: 'openapi-client', icon: 'api',          label: 'OpenAPI → Angular',      keywords: 'swagger openapi service httpclient' },
    { path: 'cidr',           icon: 'lan',          label: 'CIDR / IP Subnet',       keywords: 'ipv4 subnet netmask azure docker range' },
  ];

  readonly currentPath = signal(this.pathFromUrl(this.router.url) || 'converter');
  readonly canonicalPath = computed(() => normalizeToolPath(this.currentPath()));
  readonly activeToolLabel = computed(() =>
    this.allTabs().find(tab => tab.path === this.canonicalPath())?.label ?? ''
  );
  readonly allTabs = computed(() => [
    ...this.jsonTabs.map(t => ({ ...t, category: 'JSON Tools' })),
    ...this.textTabs.map(t => ({ ...t, category: 'Text Tools' })),
    ...this.sqlTabs.map(t => ({ ...t, category: 'SQL Tools' })),
    ...this.dotnetTabs.map(t => ({ ...t, category: 'Angular / .NET' })),
  ]);
  readonly recentTabs = computed(() => {
    const byPath = new Map(this.allTabs().map(tab => [tab.path, tab]));
    return this.recentPaths()
      .map(path => byPath.get(path))
      .filter((tab): tab is NonNullable<typeof tab> => Boolean(tab));
  });
  readonly paletteResults = computed(() => {
    const q = this.paletteQuery().trim().toLowerCase();
    const tabs = this.allTabs();
    if (!q) {
      const favSet = new Set(this.favoritePaths());
      const recentSet = new Set(this.recentPaths());
      const prioritized = [
        ...this.favoriteTabs().map(t => ({ ...t, badge: 'Favorite' })),
        ...this.recentTabs().filter(t => !favSet.has(t.path)).map(t => ({ ...t, badge: 'Recent' })),
        ...tabs.filter(t => !favSet.has(t.path) && !recentSet.has(t.path)).map(t => ({ ...t, badge: t.category })),
      ];
      return prioritized;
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
  readonly favoriteTabs = computed(() => {
    const byPath = new Map(this.allTabs().map(tab => [tab.path, tab]));
    return this.favoritePaths()
      .map(path => byPath.get(path))
      .filter((tab): tab is NonNullable<typeof tab> => Boolean(tab));
  });
  readonly filteredFavoriteTabs = computed(() => this.filterByQuery(this.favoriteTabs()));
  readonly filteredJsonTabs = computed(() => this.filterByQuery(this.jsonTabs));
  readonly filteredTextTabs = computed(() => this.filterByQuery(this.textTabs));
  readonly filteredSqlTabs = computed(() => this.filterByQuery(this.sqlTabs));
  readonly filteredDotnetTabs = computed(() => this.filterByQuery(this.dotnetTabs));
  readonly isCurrentFavorite = computed(() => this.favoritePaths().includes(this.canonicalPath()));
  readonly totalMatchingTools = computed(() =>
    this.filteredJsonTabs().length + this.filteredTextTabs().length +
    this.filteredSqlTabs().length + this.filteredDotnetTabs().length
  );
  readonly activeJsonTool = computed(() => this.jsonTabs.find(tab => tab.path === this.canonicalPath())?.label ?? 'Choose a tool');
  readonly activeTextTool = computed(() => this.textTabs.find(tab => tab.path === this.canonicalPath())?.label ?? 'Choose a tool');
  readonly activeGroup = computed(() => this.jsonTabs.some(tab => tab.path === this.canonicalPath()) ? 'json' :
    this.textTabs.some(tab => tab.path === this.canonicalPath()) ? 'text' :
      this.sqlTabs.some(tab => tab.path === this.canonicalPath()) ? 'sql' :
        this.dotnetTabs.some(tab => tab.path === this.canonicalPath()) ? 'dotnet' : '');
  readonly canToggleLineNumbers = computed(() =>
    this.allTabs().some(tab => tab.path === this.canonicalPath())
  );
  readonly lineNumbersEnabled = computed(() => this.lineNumberSettings.isEnabled(this.currentPath()));
  readonly wrapEnabled = computed(() => this.lineNumberSettings.isWrapEnabled(this.currentPath()));

  constructor() {
    this.lineNumberSettings.setActiveTool(this.currentPath());
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => {
        const path = this.pathFromUrl(event.urlAfterRedirects);
        this.currentPath.set(path);
        this.lineNumberSettings.setActiveTool(path);
        this.recordRecent(normalizeToolPath(path));
        this.expandGroupForPath(normalizeToolPath(path));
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
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('dev-tools-sidebar-collapsed', String(next));
    }
  }

  toggleSidebarCompact(): void {
    const next = !this.sidebarCompact();
    this.sidebarCompact.set(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('dev-tools-sidebar-compact', String(next));
    }
  }

  toggleFavoritesOnly(): void {
    this.favoritesOnly.update(v => !v);
  }

  private filterByQuery<T extends { label: string; path: string; keywords?: string }>(tabs: ReadonlyArray<T>): ReadonlyArray<T> {
    const favsOnly = this.favoritesOnly() && this.favoritePaths().length > 0;
    const favSet = favsOnly ? new Set(this.favoritePaths()) : null;
    const query = this.toolQuery().trim().toLowerCase();
    return tabs.filter(tab => {
      if (favSet && !favSet.has(tab.path)) return false;
      if (!query) return true;
      return (
        tab.label.toLowerCase().includes(query) ||
        tab.path.toLowerCase().includes(query) ||
        (tab.keywords?.toLowerCase().includes(query) ?? false)
      );
    });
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
    if (!this.allTabs().some(t => t.path === path)) return;
    const next = [path, ...this.recentPaths().filter(p => p !== path)].slice(0, 5);
    this.recentPaths.set(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('dev-tools-recent', JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
    }
  }

  toggleFavoritesExpanded(): void {
    this.favoritesExpanded.update(expanded => !expanded);
    this.saveSectionState();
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

  readonly allGroupsExpanded = computed(() =>
    this.jsonExpanded() || this.textExpanded() || this.sqlExpanded() || this.dotnetExpanded()
  );

  toggleAllGroups(): void {
    const next = !this.allGroupsExpanded();
    this.jsonExpanded.set(next);
    this.textExpanded.set(next);
    this.sqlExpanded.set(next);
    this.dotnetExpanded.set(next);
    this.saveSectionState();
  }

  private expandGroupForPath(canonical: string): void {
    if (this.jsonTabs.some(t => t.path === canonical)) this.jsonExpanded.set(true);
    else if (this.textTabs.some(t => t.path === canonical)) this.textExpanded.set(true);
    else if (this.sqlTabs.some(t => t.path === canonical)) this.sqlExpanded.set(true);
    else if (this.dotnetTabs.some(t => t.path === canonical)) this.dotnetExpanded.set(true);

    if (typeof window !== 'undefined') {
      setTimeout(() => {
        const activeEl = window.document.querySelector('.sidebar .nav-item.active') as HTMLElement | null;
        if (activeEl && typeof activeEl.scrollIntoView === 'function') {
          activeEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }, 40);
    }
  }

  toggleJsonExpanded(): void {
    this.jsonExpanded.update(expanded => !expanded);
    this.saveSectionState();
  }

  toggleTextExpanded(): void {
    this.textExpanded.update(expanded => !expanded);
    this.saveSectionState();
  }

  toggleSqlExpanded(): void {
    this.sqlExpanded.update(expanded => !expanded);
    this.saveSectionState();
  }

  toggleDotnetExpanded(): void {
    this.dotnetExpanded.update(expanded => !expanded);
    this.saveSectionState();
  }

  private saveSectionState(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem('dev-tools-sections', JSON.stringify({
        fav: this.favoritesExpanded(),
        json: this.jsonExpanded(),
        text: this.textExpanded(),
        sql: this.sqlExpanded(),
        dotnet: this.dotnetExpanded(),
      }));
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
    if (this.toastLeaveTimer) {
      clearTimeout(this.toastLeaveTimer);
      this.toastLeaveTimer = null;
    }
    if (this.toastHideTimer) {
      clearTimeout(this.toastHideTimer);
      this.toastHideTimer = null;
    }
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
        window.localStorage.setItem('dev-tools-theme', isDark ? 'dark' : 'light');
      }
    }
  }

  async ngOnInit(): Promise<void> {
    if (typeof window !== 'undefined') {
      this.setTheme(window.localStorage.getItem('dev-tools-theme') !== 'light', false);
      if (window.localStorage.getItem('dev-tools-sidebar-collapsed') === 'true') {
        this.sidebarCollapsed.set(true);
      }
      if (window.localStorage.getItem('dev-tools-sidebar-compact') === 'true') {
        this.sidebarCompact.set(true);
      }
      try {
        const rawSec = window.localStorage.getItem('dev-tools-sections');
        if (rawSec) {
          const s = JSON.parse(rawSec) as Record<string, unknown>;
          if (typeof s['fav'] === 'boolean') this.favoritesExpanded.set(s['fav']);
          if (typeof s['json'] === 'boolean') this.jsonExpanded.set(s['json']);
          if (typeof s['text'] === 'boolean') this.textExpanded.set(s['text']);
          if (typeof s['sql'] === 'boolean') this.sqlExpanded.set(s['sql']);
          if (typeof s['dotnet'] === 'boolean') this.dotnetExpanded.set(s['dotnet']);
        }
      } catch {
        // Ignore malformed section state.
      }
      const validPaths = new Set(this.allTabs().map(tab => tab.path));
      this.favoritePaths.set(readFavorites(validPaths));
      this.expandGroupForPath(this.canonicalPath());
      try {
        const rawRecent = window.localStorage.getItem('dev-tools-recent');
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
        if (btn) {
          this.lastCopyButton = { el: btn, time: Date.now() };
        }
      };
      const onGlobalKey = (event: KeyboardEvent) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
          event.preventDefault();
          if (this.paletteOpen()) this.closeCommandPalette();
          else this.openCommandPalette();
          return;
        }
        if (event.altKey && !event.ctrlKey && !event.metaKey) {
          const key = event.key.toLowerCase();
          if (key === 'l' && this.canToggleLineNumbers()) {
            event.preventDefault();
            this.toggleLineNumbers();
          } else if (key === 'w' && this.canToggleLineNumbers()) {
            event.preventDefault();
            this.toggleWrap();
          } else if (key === 's') {
            event.preventDefault();
            this.toggleRememberDrafts();
          }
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
