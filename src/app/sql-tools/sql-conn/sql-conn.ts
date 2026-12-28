import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../../shared/clipboard';
import { OutputActionsComponent } from '../../shared/output-actions';
import { buildShareUrl, HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { StackPreferencesService } from '../../shared/stack-preferences';
import {
  CONN_DOTNET_PROVIDERS,
  ConnConfig,
  ConnProvider,
  DEFAULT_PORTS,
  defaultConnConfig,
  generateConnectionStrings,
  parseConnectionString,
  SqlAuthMode,
  SslOption,
} from './sql-conn.util';

@Component({
  selector: 'app-sql-conn',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, OutputActionsComponent, ToolShellComponent],
  standalone: true,
  templateUrl: './sql-conn.html',
  styleUrl: './sql-conn.scss'
})
export class SqlConnectionBuilder implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly stackPrefs = inject(StackPreferencesService);
  readonly showAllProviders = signal(false);

  readonly config = signal<ConnConfig>(defaultConnConfig('sqlserver'));
  readonly showPassword = signal(false);
  readonly maskOutputs = signal(true);
  readonly parseInput = signal('');
  readonly parseStatus = signal('');
  readonly copiedId = signal('');
  readonly shared = signal(false);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'config-env', label: 'Env & Config Conv', icon: 'settings_ethernet' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  ngOnInit(): void {
    const incoming = this.handoff.consume('sql-conn');
    const sharedState = readShareState<{ config?: Partial<ConnConfig>; maskOutputs?: boolean }>();
    if (sharedState?.maskOutputs !== undefined) this.maskOutputs.set(sharedState.maskOutputs);
    if (sharedState?.config) {
      const p = sharedState.config.provider ?? 'sqlserver';
      this.config.set({ ...defaultConnConfig(p), ...sharedState.config });
    }
    if (incoming) {
      this.parseInput.set(incoming);
      this.applyParse();
    }
  }

  readonly providers: { value: ConnProvider; label: string }[] = [
    { value: 'sqlserver', label: 'SQL Server' },
    { value: 'postgres',  label: 'PostgreSQL' },
    { value: 'mysql',     label: 'MySQL' },
    { value: 'mariadb',   label: 'MariaDB' },
    { value: 'oracle',    label: 'Oracle' },
    { value: 'sqlite',    label: 'SQLite' },
    { value: 'mongodb',   label: 'MongoDB' },
    { value: 'redis',     label: 'Redis' },
  ];

  readonly visibleProviders = computed(() => {
    const allowed = this.providers.filter(p => this.stackPrefs.isDialectAllowed(p.value) || p.value === this.config().provider);
    if (this.showAllProviders() || allowed.length === 0) return this.providers;
    return allowed;
  });

  readonly canToggleAllProviders = computed(() =>
    this.stackPrefs.optionFilterMode() === 'soft' &&
    this.providers.some(p => !this.stackPrefs.isDialectAllowed(p.value))
  );

  readonly dotnetProvider = computed(() => CONN_DOTNET_PROVIDERS[this.config().provider]);

  readonly authModes: { value: SqlAuthMode; label: string }[] = [
    { value: 'sql',     label: 'SQL Auth' },
    { value: 'windows', label: 'Windows Auth' },
    { value: 'azuread', label: 'Azure AD' },
  ];

  readonly sslOptions: { value: SslOption; label: string }[] = [
    { value: 'default',     label: 'Default' },
    { value: 'disable',     label: 'Disable' },
    { value: 'prefer',      label: 'Prefer' },
    { value: 'require',     label: 'Require' },
    { value: 'verify-full', label: 'Verify Full' },
  ];

  readonly formats = computed(() => generateConnectionStrings(this.config(), this.maskOutputs()));

  setProvider(provider: ConnProvider): void {
    const prev = this.config();
    const prevDefaults = defaultConnConfig(prev.provider);
    const nextDefaults = defaultConnConfig(provider);
    const keepUser = prev.username && prev.username !== prevDefaults.username;
    const keepDb = prev.database && prev.database !== prevDefaults.database;
    this.config.set({
      ...prev,
      ...nextDefaults,
      provider,
      host: provider === 'sqlite' ? './app.db' : prev.provider === 'sqlite' ? 'localhost' : prev.host,
      database: keepDb && provider !== 'redis' ? prev.database : nextDefaults.database,
      username: keepUser ? prev.username : nextDefaults.username || prev.username,
      password: prev.password,
      appName: prev.appName,
      extraParams: prev.extraParams,
      pooling: prev.pooling,
      minPool: prev.minPool,
      maxPool: prev.maxPool,
      timeout: prev.timeout,
      port: DEFAULT_PORTS[provider],
    });
  }

  patch(partial: Partial<ConnConfig>): void {
    this.config.update(c => ({ ...c, ...partial }));
  }

  onTextField(field: keyof ConnConfig, e: Event): void {
    this.patch({ [field]: (e.target as HTMLInputElement).value } as Partial<ConnConfig>);
  }

  onSelectSsl(e: Event): void {
    this.patch({ ssl: (e.target as HTMLSelectElement).value as SslOption });
  }

  toggleBool(field: 'trustCert' | 'pooling' | 'mars' | 'srv'): void {
    this.config.update(c => ({ ...c, [field]: !c[field] }));
  }

  toggleShowPassword(): void {
    this.showPassword.set(!this.showPassword());
  }

  toggleMaskOutputs(): void {
    this.maskOutputs.update(v => !v);
  }

  async shareConfig(): Promise<void> {
    const cfg = this.config();
    const safeCfg = this.maskOutputs() ? { ...cfg, password: '' } : cfg;
    const url = buildShareUrl('sql-conn', { config: safeCfg, maskOutputs: this.maskOutputs() });
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
    }
  }

  onParseInput(e: Event): void {
    this.parseInput.set((e.target as HTMLInputElement).value);
    this.parseStatus.set('');
  }

  loadExample(): void {
    this.setProvider('sqlserver');
    this.patch({
      host: 'sql.prod.internal',
      port: '1433',
      database: 'OrdersDb',
      username: 'app_service',
      password: 'StrongPassword!23',
      appName: 'OrdersApi',
      trustCert: true,
      mars: true,
    });
    this.parseInput.set('');
    this.parseStatus.set('Loaded sample SQL Server configuration.');
  }

  reset(): void {
    this.config.set(defaultConnConfig(this.config().provider));
    this.parseInput.set('');
    this.parseStatus.set('');
  }

  applyParse(): void {
    const raw = this.parseInput().trim();
    if (!raw) return;
    const parsed = parseConnectionString(raw);
    if (!parsed.provider) {
      this.parseStatus.set('Could not recognize connection string format.');
      return;
    }
    const base = defaultConnConfig(parsed.provider);
    this.config.set({ ...base, ...parsed });
    this.parseStatus.set(`Parsed as ${this.providers.find(p => p.value === parsed.provider)?.label}`);
  }

  async copyFormat(id: string, value: string): Promise<void> {
    if (await copyToClipboard(value)) {
      this.copiedId.set(id);
      setTimeout(() => this.copiedId.set(''), 1800);
    }
  }
}
