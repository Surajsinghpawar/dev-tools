import { Component, computed, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../../shared/clipboard';
import {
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
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  standalone: true,
  templateUrl: './sql-conn.html',
  styleUrl: './sql-conn.scss'
})
export class SqlConnectionBuilder {
  readonly config = signal<ConnConfig>(defaultConnConfig('sqlserver'));
  readonly showPassword = signal(false);
  readonly parseInput = signal('');
  readonly parseStatus = signal('');
  readonly copiedId = signal('');

  readonly providers: { value: ConnProvider; label: string }[] = [
    { value: 'sqlserver', label: 'SQL Server' },
    { value: 'postgres',  label: 'PostgreSQL' },
    { value: 'mysql',     label: 'MySQL / MariaDB' },
    { value: 'sqlite',    label: 'SQLite' },
    { value: 'oracle',    label: 'Oracle' },
    { value: 'mongodb',   label: 'MongoDB' },
    { value: 'redis',     label: 'Redis' },
  ];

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

  readonly formats = computed(() => generateConnectionStrings(this.config()));

  setProvider(provider: ConnProvider): void {
    const prev = this.config();
    const defaults = defaultConnConfig(provider);
    this.config.set({
      ...defaults,
      host: provider === 'sqlite' ? './app.db' : prev.provider === 'sqlite' ? 'localhost' : prev.host,
      database: provider === 'oracle' ? 'FREEPDB1' : provider === 'redis' ? '0' : prev.database || defaults.database,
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
