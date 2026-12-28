import { computed, Injectable, signal } from '@angular/core';
import { getSafeStorage } from './clipboard';
import type { SqlDialect } from '../sql-tools/sql-dialect.registry';
import { EXPERIENCE_MODE_STORAGE_KEY } from './app-preferences';

export type StackId =
  | 'core'
  | 'angular'
  | 'dotnet'
  | 'java'
  | 'sql'
  | 'devops'
  | 'design'
  | 'advanced';

export type CodeLang = 'typescript' | 'csharp' | 'java';

export type FrameworkTarget =
  | 'angular'
  | 'fetch'
  | 'dotnet-minimal'
  | 'dotnet-controller'
  | 'spring'
  | 'http-file';

export type OptionFilterMode = 'soft' | 'strict';

export type StackPresetId =
  | 'angular-dotnet-sql'
  | 'java-spring-postgres'
  | 'fullstack-web'
  | 'dba'
  | 'essentials'
  | 'all'
  | 'custom';

export interface StackOptionMeta<T extends string = string> {
  id: T;
  label: string;
  shortLabel?: string;
  description?: string;
}

export interface StackPresetMeta {
  id: Exclude<StackPresetId, 'custom'>;
  label: string;
  shortLabel: string;
  description: string;
  stacks: StackId[];
  sqlDialects: SqlDialect[];
  includeNoSql: boolean;
  languages: CodeLang[];
  frameworks: FrameworkTarget[];
}

export interface StackProfile {
  version: 1;
  configured: boolean;
  preset: StackPresetId;
  stacks: StackId[];
  sqlDialects: SqlDialect[];
  includeNoSql: boolean;
  languages: CodeLang[];
  frameworks: FrameworkTarget[];
  optionFilterMode: OptionFilterMode;
}

export const STACK_PROFILE_STORAGE_KEY = 'dev-tools-stack-profile';

export const ALL_STACK_IDS: StackId[] = [
  'core',
  'angular',
  'dotnet',
  'java',
  'sql',
  'devops',
  'design',
  'advanced',
];

export const ALL_SQL_DIALECTS: SqlDialect[] = [
  'tsql',
  'postgres',
  'mysql',
  'mariadb',
  'oracle',
  'sqlite',
  'snowflake',
  'bigquery',
];

export const ALL_CODE_LANGS: CodeLang[] = ['typescript', 'csharp', 'java'];

export const ALL_FRAMEWORK_TARGETS: FrameworkTarget[] = [
  'angular',
  'fetch',
  'dotnet-minimal',
  'dotnet-controller',
  'spring',
  'http-file',
];

export const STACK_OPTIONS: StackOptionMeta<StackId>[] = [
  { id: 'core', label: 'Core & Everyday', shortLabel: 'Core', description: 'JSON, Text, Regex, JWT, Hash, Encode, UUID, Timestamp, X-Ray' },
  { id: 'angular', label: 'Angular / Frontend', shortLabel: 'Angular', description: 'Reactive forms, HttpClient services, date pipes, UI tools' },
  { id: 'dotnet', label: '.NET / C#', shortLabel: '.NET', description: 'DTOs, EF Core / LINQ, Dapper, Minimal API, FluentValidation' },
  { id: 'java', label: 'Java / Spring', shortLabel: 'Java', description: 'Maven/Gradle, JPA/Lombok entities, Spring config & clients' },
  { id: 'sql', label: 'SQL & Databases', shortLabel: 'SQL', description: 'Formatter, ERD, DDL, CRUD, Playground, Index Advisor, Migrations' },
  { id: 'devops', label: 'DevOps & APIs', shortLabel: 'DevOps', description: 'API clients, Mock API, Contract Diff, K8s/Docker, Git, CIDR, Certs' },
  { id: 'design', label: 'UI / SVG / Design', shortLabel: 'Design', description: 'CSS tokens, SVG editor & optimizer, WCAG contrast, QR codes' },
  { id: 'advanced', label: 'Power Workbenches', shortLabel: 'Workbenches', description: 'Node Pipeline, Validation Rules, Data Shield, War Room, WebMCP' },
];

export const SQL_DIALECT_OPTIONS: StackOptionMeta<SqlDialect>[] = [
  { id: 'tsql', label: 'SQL Server', shortLabel: 'T-SQL' },
  { id: 'postgres', label: 'PostgreSQL', shortLabel: 'PG' },
  { id: 'mysql', label: 'MySQL', shortLabel: 'MySQL' },
  { id: 'mariadb', label: 'MariaDB', shortLabel: 'MariaDB' },
  { id: 'oracle', label: 'Oracle', shortLabel: 'Oracle' },
  { id: 'sqlite', label: 'SQLite', shortLabel: 'SQLite' },
  { id: 'snowflake', label: 'Snowflake', shortLabel: 'Snowflake' },
  { id: 'bigquery', label: 'BigQuery', shortLabel: 'BigQuery' },
];

export const CODE_LANG_OPTIONS: StackOptionMeta<CodeLang>[] = [
  { id: 'typescript', label: 'TypeScript', shortLabel: 'TS' },
  { id: 'csharp', label: 'C#', shortLabel: 'C#' },
  { id: 'java', label: 'Java', shortLabel: 'Java' },
];

export const FRAMEWORK_OPTIONS: StackOptionMeta<FrameworkTarget>[] = [
  { id: 'angular', label: 'Angular' },
  { id: 'fetch', label: 'Fetch / TS' },
  { id: 'dotnet-minimal', label: '.NET Minimal API' },
  { id: 'dotnet-controller', label: '.NET Controller' },
  { id: 'spring', label: 'Spring Boot' },
  { id: 'http-file', label: '.http / REST' },
];

export const STACK_PRESETS: StackPresetMeta[] = [
  {
    id: 'angular-dotnet-sql',
    label: 'Angular + .NET + SQL Server',
    shortLabel: 'Angular · .NET · SQL',
    description: 'Focused workspace for Angular, C#/.NET, and SQL Server (T-SQL) + everyday tools.',
    stacks: ['core', 'angular', 'dotnet', 'sql'],
    sqlDialects: ['tsql'],
    includeNoSql: false,
    languages: ['typescript', 'csharp'],
    frameworks: ['angular', 'dotnet-minimal', 'dotnet-controller', 'http-file'],
  },
  {
    id: 'java-spring-postgres',
    label: 'Java + Spring + PostgreSQL',
    shortLabel: 'Java · Spring · PG',
    description: 'Focused workspace for Java/Spring Boot, Maven/Gradle, and PostgreSQL + everyday tools.',
    stacks: ['core', 'java', 'sql', 'devops'],
    sqlDialects: ['postgres'],
    includeNoSql: false,
    languages: ['java'],
    frameworks: ['spring', 'http-file'],
  },
  {
    id: 'fullstack-web',
    label: 'Full-Stack Web (TS)',
    shortLabel: 'Web · TS',
    description: 'TypeScript, Angular/Frontend, APIs, DevOps, SQLite & PostgreSQL.',
    stacks: ['core', 'angular', 'devops', 'design'],
    sqlDialects: ['postgres', 'sqlite'],
    includeNoSql: true,
    languages: ['typescript'],
    frameworks: ['angular', 'fetch', 'http-file'],
  },
  {
    id: 'dba',
    label: 'DBA & Data',
    shortLabel: 'SQL & Data',
    description: 'All 16 SQL tools and all 8 SQL dialects + core JSON/CSV/YAML utilities.',
    stacks: ['core', 'sql'],
    sqlDialects: [...ALL_SQL_DIALECTS],
    includeNoSql: true,
    languages: ['csharp', 'typescript', 'java'],
    frameworks: [...ALL_FRAMEWORK_TARGETS],
  },
  {
    id: 'essentials',
    label: 'Everyday Essentials',
    shortLabel: 'Essentials',
    description: 'Clean set of everyday JSON, Text, Regex, Password, Color, QR & Git tools.',
    stacks: ['core'],
    sqlDialects: ['tsql', 'postgres'],
    includeNoSql: false,
    languages: ['typescript'],
    frameworks: ['fetch'],
  },
  {
    id: 'all',
    label: 'All 80 Tools',
    shortLabel: 'All Stacks',
    description: 'Show every tool, SQL dialect, language, and framework option.',
    stacks: [...ALL_STACK_IDS],
    sqlDialects: [...ALL_SQL_DIALECTS],
    includeNoSql: true,
    languages: [...ALL_CODE_LANGS],
    frameworks: [...ALL_FRAMEWORK_TARGETS],
  },
];

const DIALECT_ALIAS_MAP: Record<string, SqlDialect> = {
  tsql: 'tsql',
  sqlserver: 'tsql',
  mssql: 'tsql',
  postgres: 'postgres',
  postgresql: 'postgres',
  pg: 'postgres',
  mysql: 'mysql',
  mariadb: 'mariadb',
  oracle: 'oracle',
  plsql: 'oracle',
  sqlite: 'sqlite',
  snowflake: 'snowflake',
  bigquery: 'bigquery',
};

/** Maps tool-local dialect IDs (`sqlserver`, `postgresql`, etc.) to canonical `SqlDialect`. */
export function normalizeStackSqlDialect(id: string): SqlDialect | null {
  return DIALECT_ALIAS_MAP[id.trim().toLowerCase()] ?? null;
}

export function buildProfileFromPreset(
  presetId: Exclude<StackPresetId, 'custom'>,
  optionFilterMode: OptionFilterMode = 'soft',
  configured = true
): StackProfile {
  const preset = STACK_PRESETS.find(p => p.id === presetId) ?? STACK_PRESETS[STACK_PRESETS.length - 1];
  return {
    version: 1,
    configured,
    preset: preset.id,
    stacks: [...preset.stacks],
    sqlDialects: [...preset.sqlDialects],
    includeNoSql: preset.includeNoSql,
    languages: [...preset.languages],
    frameworks: [...preset.frameworks],
    optionFilterMode,
  };
}

function sanitizeArray<T extends string>(raw: unknown, allowed: readonly T[], fallback: readonly T[]): T[] {
  if (!Array.isArray(raw)) return [...fallback];
  const allowedSet = new Set<string>(allowed);
  const out: T[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && allowedSet.has(item) && !out.includes(item as T)) {
      out.push(item as T);
    }
  }
  return out.length > 0 ? out : [...fallback];
}

export function readStackProfile(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): StackProfile {
  try {
    const raw = storage?.getItem(STACK_PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StackProfile> | null;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const mode: OptionFilterMode = parsed.optionFilterMode === 'strict' ? 'strict' : 'soft';
        const validPreset =
          parsed.preset === 'custom' || STACK_PRESETS.some(p => p.id === parsed.preset)
            ? (parsed.preset as StackPresetId)
            : 'custom';
        return {
          version: 1,
          configured: Boolean(parsed.configured),
          preset: validPreset,
          stacks: sanitizeArray(parsed.stacks, ALL_STACK_IDS, ALL_STACK_IDS),
          sqlDialects: sanitizeArray(parsed.sqlDialects, ALL_SQL_DIALECTS, ALL_SQL_DIALECTS),
          includeNoSql: parsed.includeNoSql !== false,
          languages: sanitizeArray(parsed.languages, ALL_CODE_LANGS, ALL_CODE_LANGS),
          frameworks: sanitizeArray(parsed.frameworks, ALL_FRAMEWORK_TARGETS, ALL_FRAMEWORK_TARGETS),
          optionFilterMode: mode,
        };
      }
    }
    // One-time migration from legacy experienceMode
    const legacyMode = storage?.getItem(EXPERIENCE_MODE_STORAGE_KEY);
    if (legacyMode === 'essential') {
      return buildProfileFromPreset('essentials', 'soft', true);
    }
  } catch {
    // Ignore storage read / JSON parse errors.
  }
  return buildProfileFromPreset('all', 'soft', false);
}

function writeStackProfile(profile: StackProfile, storage: Pick<Storage, 'setItem'> | null = getSafeStorage()): void {
  try {
    storage?.setItem(STACK_PROFILE_STORAGE_KEY, JSON.stringify(profile));
    if (profile.preset === 'essentials') {
      storage?.setItem(EXPERIENCE_MODE_STORAGE_KEY, 'essential');
    } else if (profile.preset === 'all') {
      storage?.setItem(EXPERIENCE_MODE_STORAGE_KEY, 'all');
    }
  } catch {
    // Ignore storage quota / privacy mode errors.
  }
}

function detectMatchingPreset(profile: Pick<StackProfile, 'stacks' | 'sqlDialects' | 'includeNoSql' | 'languages' | 'frameworks'>): StackPresetId {
  const sameSet = <T extends string>(a: readonly T[], b: readonly T[]) =>
    a.length === b.length && a.every(v => b.includes(v));
  for (const preset of STACK_PRESETS) {
    if (
      preset.includeNoSql === profile.includeNoSql &&
      sameSet(preset.stacks, profile.stacks) &&
      sameSet(preset.sqlDialects, profile.sqlDialects) &&
      sameSet(preset.languages, profile.languages) &&
      sameSet(preset.frameworks, profile.frameworks)
    ) {
      return preset.id;
    }
  }
  return 'custom';
}

@Injectable({ providedIn: 'root' })
export class StackPreferencesService {
  readonly profile = signal<StackProfile>(readStackProfile());
  readonly pickerOpen = signal(false);

  openPicker(): void {
    this.pickerOpen.set(true);
  }

  closePicker(): void {
    this.pickerOpen.set(false);
  }

  readonly configured = computed(() => this.profile().configured);
  readonly preset = computed(() => this.profile().preset);
  readonly stacks = computed(() => this.profile().stacks);
  readonly sqlDialects = computed(() => this.profile().sqlDialects);
  readonly includeNoSql = computed(() => this.profile().includeNoSql);
  readonly languages = computed(() => this.profile().languages);
  readonly frameworks = computed(() => this.profile().frameworks);
  readonly optionFilterMode = computed(() => this.profile().optionFilterMode);

  readonly isFilteringTools = computed(() => this.profile().stacks.length < ALL_STACK_IDS.length);
  readonly isFilteringDialects = computed(() => this.profile().sqlDialects.length < ALL_SQL_DIALECTS.length);
  readonly isFilteringLanguages = computed(() => this.profile().languages.length < ALL_CODE_LANGS.length);
  readonly isFilteringFrameworks = computed(() => this.profile().frameworks.length < ALL_FRAMEWORK_TARGETS.length);

  readonly activePresetShortLabel = computed(() => {
    if (!this.profile().configured) {
      return 'Choose Stack';
    }
    const p = this.profile().preset;
    if (p === 'custom') {
      return `${this.profile().stacks.length} stacks`;
    }
    return STACK_PRESETS.find(m => m.id === p)?.shortLabel ?? 'All Stacks';
  });

  private commit(next: StackProfile): void {
    const normalized: StackProfile = {
      ...next,
      version: 1,
      preset: detectMatchingPreset(next),
    };
    this.profile.set(normalized);
    writeStackProfile(normalized);
  }

  applyPreset(presetId: Exclude<StackPresetId, 'custom'>): void {
    this.commit(buildProfileFromPreset(presetId, this.profile().optionFilterMode, true));
  }

  skipSetup(): void {
    this.commit(buildProfileFromPreset('all', this.profile().optionFilterMode, true));
  }

  resetToAll(): void {
    this.commit(buildProfileFromPreset('all', 'soft', true));
  }

  saveProfile(next: StackProfile): void {
    this.commit({ ...next, configured: true });
  }

  toggleStack(stackId: StackId): void {
    const cur = this.profile().stacks;
    if (cur.includes(stackId)) {
      if (cur.length <= 1) return; // Keep at least 1 stack active.
      this.commit({ ...this.profile(), configured: true, stacks: cur.filter(s => s !== stackId) });
    } else {
      this.commit({ ...this.profile(), configured: true, stacks: [...cur, stackId] });
    }
  }

  toggleSqlDialect(dialect: SqlDialect): void {
    const cur = this.profile().sqlDialects;
    if (cur.includes(dialect)) {
      if (cur.length <= 1) return; // Keep at least 1 dialect active.
      this.commit({ ...this.profile(), configured: true, sqlDialects: cur.filter(d => d !== dialect) });
    } else {
      this.commit({ ...this.profile(), configured: true, sqlDialects: [...cur, dialect] });
    }
  }

  setIncludeNoSql(include: boolean): void {
    this.commit({ ...this.profile(), configured: true, includeNoSql: include });
  }

  toggleLanguage(lang: CodeLang): void {
    const cur = this.profile().languages;
    if (cur.includes(lang)) {
      if (cur.length <= 1) return;
      this.commit({ ...this.profile(), configured: true, languages: cur.filter(l => l !== lang) });
    } else {
      this.commit({ ...this.profile(), configured: true, languages: [...cur, lang] });
    }
  }

  toggleFramework(fw: FrameworkTarget): void {
    const cur = this.profile().frameworks;
    if (cur.includes(fw)) {
      if (cur.length <= 1) return;
      this.commit({ ...this.profile(), configured: true, frameworks: cur.filter(f => f !== fw) });
    } else {
      this.commit({ ...this.profile(), configured: true, frameworks: [...cur, fw] });
    }
  }

  setOptionFilterMode(mode: OptionFilterMode): void {
    this.commit({ ...this.profile(), configured: true, optionFilterMode: mode });
  }

  reloadFromStorage(): void {
    this.profile.set(readStackProfile());
  }

  isStackSelected(stackId: StackId): boolean {
    return this.profile().stacks.includes(stackId);
  }

  isToolVisible(toolStacks: readonly StackId[] | undefined): boolean {
    if (!this.isFilteringTools()) return true;
    if (!toolStacks || toolStacks.length === 0) return true;
    const selected = this.profile().stacks;
    return toolStacks.some(s => selected.includes(s));
  }

  isDialectAllowed(dialectId: string): boolean {
    const canonical = normalizeStackSqlDialect(dialectId);
    if (!canonical) return this.profile().includeNoSql;
    return this.profile().sqlDialects.includes(canonical);
  }

  /** Filters a list of dialect IDs (supports aliases like `sqlserver` / `postgresql`). */
  filterDialects<T extends string>(all: readonly T[]): T[] {
    if (!this.isFilteringDialects() && this.profile().includeNoSql) return [...all];
    return all.filter(id => this.isDialectAllowed(id));
  }

  /** Returns the current dialect if allowed, otherwise the first allowed dialect from `all`. */
  pickAllowedDialect<T extends string>(current: T, all: readonly T[]): T {
    if (this.isDialectAllowed(current)) return current;
    const allowed = this.filterDialects(all);
    return allowed[0] ?? current;
  }

  isLanguageAllowed(lang: CodeLang): boolean {
    return !this.isFilteringLanguages() || this.profile().languages.includes(lang);
  }

  isFrameworkAllowed(framework: FrameworkTarget): boolean {
    return !this.isFilteringFrameworks() || this.profile().frameworks.includes(framework);
  }

  pickAllowedLanguage(current: CodeLang, all: readonly CodeLang[] = ALL_CODE_LANGS): CodeLang {
    if (this.isLanguageAllowed(current)) return current;
    const allowed = all.filter(l => this.isLanguageAllowed(l));
    return allowed[0] ?? current;
  }
}
