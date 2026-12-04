import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { filter } from 'rxjs';
import { APP_BUILD_DATE, APP_VERSION } from './app-version';
import { LineNumberManagerDirective } from './line-numbers/line-number-manager.directive';
import { LineNumberSettings } from './line-numbers/line-number-settings';
import { onCopySuccess } from './shared/clipboard';
import { readFavorites, toggleFavoritePath, writeFavorites } from './shared/favorites';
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
  readonly toolQuery = signal('');
  readonly favoritesExpanded = signal(true);
  readonly jsonExpanded = signal(true);
  readonly textExpanded = signal(true);
  readonly sqlExpanded = signal(true);
  readonly dotnetExpanded = signal(true);
  readonly favoritePaths = signal<string[]>([]);
  readonly copyToast = signal<{ id: number; meta: string; leaving: boolean } | null>(null);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly lineNumberSettings = inject(LineNumberSettings);
  private lastCopyButton: { el: HTMLElement; time: number } | null = null;
  private toastLeaveTimer: ReturnType<typeof setTimeout> | null = null;
  private toastHideTimer: ReturnType<typeof setTimeout> | null = null;
  private toastCounter = 0;

  readonly jsonTabs = [
    { path: 'converter', icon: 'transform',         label: 'Key Converter' },
    { path: 'diff',      icon: 'difference',        label: 'JSON Diff' },
    { path: 'schema',    icon: 'rule',              label: 'Schema Validator' },
    { path: 'ts',        icon: 'code',              label: 'JSON → TS' },
    { path: 'csharp',    icon: 'terminal',          label: 'JSON → C#' },
    { path: 'clean',     icon: 'cleaning_services', label: 'Clean JSON' },
    { path: 'flatten',      icon: 'unfold_more',       label: 'Flatten' },
    { path: 'csv-xml',      icon: 'swap_horiz',        label: 'CSV / XML' },
    { path: 'yaml',         icon: 'swap_vert',         label: 'YAML ↔ JSON' },
    { path: 'query-string', icon: 'manage_search',     label: 'Query ↔ JSON' },
  ];

  readonly textTabs = [
    { path: 'text-diff',              icon: 'difference',           label: 'Text Diff' },
    { path: 'text-case',              icon: 'text_fields',          label: 'Case Converter' },
    { path: 'text-format',            icon: 'format_list_bulleted', label: 'Text Formatter' },
    { path: 'base64',                 icon: 'lock_open',            label: 'Base64' },
    { path: 'url-encode',             icon: 'link',                 label: 'URL Encode' },
    { path: 'jwt',                    icon: 'token',                label: 'JWT Decoder' },
    { path: 'regex',                  icon: 'search',               label: 'Regex Tester' },
    { path: 'hash',                   icon: 'tag',                  label: 'Hash Generator' },
    { path: 'lorem',                  icon: 'article',              label: 'Lorem Ipsum' },
    { path: 'line-transformer',       icon: 'transform',            label: 'Line Transformer' },
    { path: 'timestamp',              icon: 'schedule',             label: 'Timestamp' },
    { path: 'uuid',                   icon: 'key',                  label: 'UUID / Token' },
    { path: 'html-entities',          icon: 'code_blocks',          label: 'HTML Entities' },
  ];

  readonly sqlTabs = [
    { path: 'sql-formatter', icon: 'format_align_left',  label: 'SQL Formatter' },
    { path: 'sql-in',        icon: 'playlist_add_check', label: 'IN Clause Builder' },
    { path: 'sql-insert',    icon: 'table_chart',        label: 'JSON → SQL / DDL' },
    { path: 'sql-ddl-model', icon: 'code',               label: 'DDL → C# / TS' },
    { path: 'sql-params',    icon: 'tune',               label: 'Param Binder' },
    { path: 'sql-conn',      icon: 'settings_ethernet',  label: 'Connection Strings' },
  ];

  readonly dotnetTabs = [
    { path: 'csharp-ts',       icon: 'sync_alt',   label: 'C# ↔ TS DTO' },
    { path: 'appsettings-env', icon: 'settings',   label: 'appsettings ↔ Env' },
    { path: 'curl-client',     icon: 'http',       label: 'cURL → HttpClient' },
    { path: 'cron',            icon: 'schedule',   label: 'CRON Parser' },
    { path: 'enum-converter',  icon: 'list_alt',   label: 'Enum ↔ TS Options' },
    { path: 'log-unescape',    icon: 'bug_report', label: 'Stack Trace / Unescape' },
  ];

  readonly currentPath = signal(this.pathFromUrl(this.router.url) || 'converter');
  readonly activeToolLabel = computed(() =>
    [...this.jsonTabs, ...this.textTabs, ...this.sqlTabs, ...this.dotnetTabs]
      .find(tab => tab.path === this.currentPath())?.label ?? ''
  );
  readonly allTabs = computed(() => [
    ...this.jsonTabs,
    ...this.textTabs,
    ...this.sqlTabs,
    ...this.dotnetTabs
  ]);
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
  readonly isCurrentFavorite = computed(() => this.favoritePaths().includes(this.currentPath()));
  readonly totalMatchingTools = computed(() =>
    this.filteredJsonTabs().length + this.filteredTextTabs().length +
    this.filteredSqlTabs().length + this.filteredDotnetTabs().length
  );
  readonly activeJsonTool = computed(() => this.jsonTabs.find(tab => tab.path === this.currentPath())?.label ?? 'Choose a tool');
  readonly activeTextTool = computed(() => this.textTabs.find(tab => tab.path === this.currentPath())?.label ?? 'Choose a tool');
  readonly activeGroup = computed(() => this.jsonTabs.some(tab => tab.path === this.currentPath()) ? 'json' :
    this.textTabs.some(tab => tab.path === this.currentPath()) ? 'text' :
      this.sqlTabs.some(tab => tab.path === this.currentPath()) ? 'sql' :
        this.dotnetTabs.some(tab => tab.path === this.currentPath()) ? 'dotnet' : '');
  readonly canToggleLineNumbers = computed(() =>
    this.jsonTabs.some(tab => tab.path === this.currentPath()) ||
    this.textTabs.some(tab => tab.path === this.currentPath()) ||
    this.sqlTabs.some(tab => tab.path === this.currentPath()) ||
    this.dotnetTabs.some(tab => tab.path === this.currentPath())
  );
  readonly lineNumbersEnabled = computed(() => this.lineNumberSettings.isEnabled(this.currentPath()));

  constructor() {
    this.lineNumberSettings.setActiveTool(this.currentPath());
    this.router.events.pipe(filter((event): event is NavigationEnd => event instanceof NavigationEnd))
      .subscribe(event => {
        const path = this.pathFromUrl(event.urlAfterRedirects);
        this.currentPath.set(path);
        this.lineNumberSettings.setActiveTool(path);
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

  private filterByQuery<T extends { label: string; path: string }>(tabs: ReadonlyArray<T>): ReadonlyArray<T> {
    const query = this.toolQuery().trim().toLowerCase();
    if (!query) {
      return tabs;
    }
    return tabs.filter(tab => tab.label.toLowerCase().includes(query) || tab.path.toLowerCase().includes(query));
  }

  toggleFavoritesExpanded(): void {
    this.favoritesExpanded.update(expanded => !expanded);
  }

  isFavorite(path: string): boolean {
    return this.favoritePaths().includes(path);
  }

  toggleFavorite(path: string, event?: Event): void {
    event?.preventDefault();
    event?.stopPropagation();
    const next = toggleFavoritePath(this.favoritePaths(), path);
    this.favoritePaths.set(next);
    writeFavorites(next);
  }

  toggleJsonExpanded(): void {
    this.jsonExpanded.update(expanded => !expanded);
  }

  toggleTextExpanded(): void {
    this.textExpanded.update(expanded => !expanded);
  }

  toggleSqlExpanded(): void {
    this.sqlExpanded.update(expanded => !expanded);
  }

  toggleDotnetExpanded(): void {
    this.dotnetExpanded.update(expanded => !expanded);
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
      const validPaths = new Set(this.allTabs().map(tab => tab.path));
      this.favoritePaths.set(readFavorites(validPaths));

      const onDocClick = (event: MouseEvent) => {
        const target = event.target as HTMLElement | null;
        const btn = target?.closest('.copy-btn, .mini-copy') as HTMLElement | null;
        if (btn) {
          this.lastCopyButton = { el: btn, time: Date.now() };
        }
      };
      window.document.addEventListener('click', onDocClick, true);
      const unsubCopy = onCopySuccess(({ length }) => this.triggerCopyFeedback(length));
      this.destroyRef.onDestroy(() => {
        window.document.removeEventListener('click', onDocClick, true);
        unsubCopy();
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
