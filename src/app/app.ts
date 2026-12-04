import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { filter } from 'rxjs';
import { APP_BUILD_DATE, APP_VERSION } from './app-version';
import { LineNumberManagerDirective } from './line-numbers/line-number-manager.directive';
import { LineNumberSettings } from './line-numbers/line-number-settings';
import { ToolGuideComponent } from './tool-guide/tool-guide';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, MatButtonModule, LineNumberManagerDirective, ToolGuideComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  protected readonly title = signal('json-key-converter');
  readonly version = APP_VERSION;
  readonly buildDate = APP_BUILD_DATE;
  readonly totalToolsCount = computed(
    () => this.jsonTabs.length + this.textTabs.length + this.sqlTabs.length + this.dotnetTabs.length + this.shareTabs.length
  );
  readonly versionSummary = computed(() => `v${this.version} · ${this.totalToolsCount()} tools · Updated ${this.buildDate}`);
  readonly isDark = signal(false);
  readonly sidebarOpen = signal(false);
  readonly sidebarCollapsed = signal(false);
  readonly toolQuery = signal('');
  readonly jsonExpanded = signal(true);
  readonly textExpanded = signal(true);
  readonly sqlExpanded = signal(true);
  readonly dotnetExpanded = signal(true);
  readonly shareExpanded = signal(true);
  private readonly router = inject(Router);
  private readonly lineNumberSettings = inject(LineNumberSettings);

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

  readonly shareTabs = [
    { path: 'optical-share', icon: 'light_mode', label: 'Optical Share' },
  ];

  readonly currentPath = signal(this.pathFromUrl(this.router.url) || 'converter');
  readonly activeToolLabel = computed(() =>
    [...this.jsonTabs, ...this.textTabs, ...this.sqlTabs, ...this.dotnetTabs, ...this.shareTabs]
      .find(tab => tab.path === this.currentPath())?.label ?? ''
  );
  readonly filteredJsonTabs = computed(() => this.filterByQuery(this.jsonTabs));
  readonly filteredTextTabs = computed(() => this.filterByQuery(this.textTabs));
  readonly filteredSqlTabs = computed(() => this.filterByQuery(this.sqlTabs));
  readonly filteredDotnetTabs = computed(() => this.filterByQuery(this.dotnetTabs));
  readonly filteredShareTabs = computed(() => this.filterByQuery(this.shareTabs));
  readonly totalMatchingTools = computed(() =>
    this.filteredJsonTabs().length + this.filteredTextTabs().length +
    this.filteredSqlTabs().length + this.filteredDotnetTabs().length + this.filteredShareTabs().length
  );
  readonly activeJsonTool = computed(() => this.jsonTabs.find(tab => tab.path === this.currentPath())?.label ?? 'Choose a tool');
  readonly activeTextTool = computed(() => this.textTabs.find(tab => tab.path === this.currentPath())?.label ?? 'Choose a tool');
  readonly activeGroup = computed(() => this.jsonTabs.some(tab => tab.path === this.currentPath()) ? 'json' :
    this.textTabs.some(tab => tab.path === this.currentPath()) ? 'text' :
      this.sqlTabs.some(tab => tab.path === this.currentPath()) ? 'sql' :
        this.dotnetTabs.some(tab => tab.path === this.currentPath()) ? 'dotnet' :
          this.shareTabs.some(tab => tab.path === this.currentPath()) ? 'share' : '');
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

  toggleShareExpanded(): void {
    this.shareExpanded.update(expanded => !expanded);
  }

  private setTheme(isDark: boolean, persist: boolean): void {
    this.isDark.set(isDark);
    if (typeof window !== 'undefined') {
      window.document.documentElement.classList.toggle('dark-theme', isDark);
      if (persist) {
        window.localStorage.setItem('dev-tools-theme', isDark ? 'dark' : 'light');
      }
    }
  }

  async ngOnInit(): Promise<void> {
    if (typeof window !== 'undefined') {
      this.setTheme(window.localStorage.getItem('dev-tools-theme') === 'dark', false);
      if (window.localStorage.getItem('dev-tools-sidebar-collapsed') === 'true') {
        this.sidebarCollapsed.set(true);
      }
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
