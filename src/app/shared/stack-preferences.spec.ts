import { describe, expect, it } from 'vitest';
import {
  ALL_SQL_DIALECTS,
  ALL_STACK_IDS,
  buildProfileFromPreset,
  normalizeStackSqlDialect,
  readStackProfile,
  STACK_PROFILE_STORAGE_KEY,
  StackPreferencesService,
} from './stack-preferences';
import { TOOL_NAV_ITEMS } from './tool-catalog-nav';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
    },
  };
}

describe('stack-preferences', () => {
  it('tags every catalog tool with at least one valid stack id', () => {
    const valid = new Set<string>(ALL_STACK_IDS);
    expect(TOOL_NAV_ITEMS.length).toBe(80);
    for (const tool of TOOL_NAV_ITEMS) {
      expect(tool.stacks?.length ?? 0, `Tool ${tool.path} missing stacks`).toBeGreaterThan(0);
      for (const s of tool.stacks ?? []) {
        expect(valid.has(s), `Invalid stack '${s}' on ${tool.path}`).toBe(true);
      }
    }
  });

  it('normalizes tool-local dialect aliases cleanly', () => {
    expect(normalizeStackSqlDialect('sqlserver')).toBe('tsql');
    expect(normalizeStackSqlDialect('mssql')).toBe('tsql');
    expect(normalizeStackSqlDialect('postgresql')).toBe('postgres');
    expect(normalizeStackSqlDialect('plsql')).toBe('oracle');
    expect(normalizeStackSqlDialect('mongodb')).toBeNull();
  });

  it('migrates legacy essential experience mode when no stack profile exists', () => {
    const storage = createMemoryStorage({ 'dev-tools-experience-mode': 'essential' });
    const profile = readStackProfile(storage);
    expect(profile.configured).toBe(true);
    expect(profile.preset).toBe('essentials');
    expect(profile.stacks).toEqual(['core']);
  });

  it('restores saved profile and defaults safely when storage is empty or corrupt', () => {
    expect(readStackProfile(createMemoryStorage()).preset).toBe('all');
    expect(readStackProfile(createMemoryStorage()).configured).toBe(false);
    expect(readStackProfile(createMemoryStorage({ [STACK_PROFILE_STORAGE_KEY]: '{bad' })).preset).toBe('all');

    const saved = buildProfileFromPreset('angular-dotnet-sql', 'soft', true);
    const restored = readStackProfile(createMemoryStorage({ [STACK_PROFILE_STORAGE_KEY]: JSON.stringify(saved) }));
    expect(restored.preset).toBe('angular-dotnet-sql');
    expect(restored.sqlDialects).toEqual(['tsql']);
    expect(restored.includeNoSql).toBe(false);
  });

  it('filters tools and dialects and keeps at least one item selected', () => {
    const svc = new StackPreferencesService();
    svc.applyPreset('angular-dotnet-sql');

    expect(svc.isToolVisible(['dotnet'])).toBe(true);
    expect(svc.isToolVisible(['java'])).toBe(false);
    expect(svc.isToolVisible(['core', 'java'])).toBe(true);

    expect(svc.filterDialects(['sqlserver', 'postgresql', 'mysql'])).toEqual(['sqlserver']);
    expect(svc.pickAllowedDialect('mysql', ALL_SQL_DIALECTS)).toBe('tsql');
    expect(svc.isDialectAllowed('mongodb')).toBe(false);

    // Prevent unchecking the last SQL dialect
    svc.toggleSqlDialect('tsql');
    expect(svc.sqlDialects()).toEqual(['tsql']);

    // Adding a second dialect switches preset to custom
    svc.toggleSqlDialect('postgres');
    expect(svc.preset()).toBe('custom');
    expect(svc.sqlDialects()).toEqual(['tsql', 'postgres']);

    svc.resetToAll();
    expect(svc.preset()).toBe('all');
    expect(svc.isFilteringTools()).toBe(false);
    expect(svc.isFilteringDialects()).toBe(false);
  });

  it('filters languages and frameworks and falls back to an allowed language', () => {
    const svc = new StackPreferencesService();
    svc.applyPreset('java-spring-postgres');

    expect(svc.isLanguageAllowed('java')).toBe(true);
    expect(svc.isLanguageAllowed('typescript')).toBe(false);
    expect(svc.isLanguageAllowed('csharp')).toBe(false);
    expect(svc.pickAllowedLanguage('typescript')).toBe('java');

    expect(svc.isFrameworkAllowed('spring')).toBe(true);
    expect(svc.isFrameworkAllowed('http-file')).toBe(true);
    expect(svc.isFrameworkAllowed('angular')).toBe(false);
    expect(svc.isFrameworkAllowed('dotnet-minimal')).toBe(false);

    svc.toggleLanguage('java');
    expect(svc.languages()).toEqual(['java']);
  });
});
