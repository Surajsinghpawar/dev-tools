import { describe, expect, it } from 'vitest';
import {
  AUTO_EXAMPLES_STORAGE_KEY,
  clearAllSavedDrafts,
  getStartPageMode,
  isAutoLoadExamplesEnabled,
  isSmartTooltipsEnabled,
  readRecentTools,
  RECENT_TOOLS_STORAGE_KEY,
  resolveStartRoute,
  setAutoLoadExamplesEnabled,
  setSmartTooltipsEnabled,
  setStartPageMode,
  shouldAutoLoadExample,
  SMART_TOOLTIPS_STORAGE_KEY,
  START_PAGE_STORAGE_KEY,
} from './app-preferences';
import { TOOL_CATALOG, toolSupportsEditorPrefs } from './tool-catalog';

function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

describe('Workspace Preferences & Editor Support', () => {
  const validPaths = new Set(TOOL_CATALOG.map(t => t.path));

  it('resolves smart start route based on start page mode and normalized recent history', () => {
    const empty = createMemoryStorage();
    expect(getStartPageMode(empty)).toBe('resume');
    expect(resolveStartRoute(validPaths, empty)).toBe('tools');

    setStartPageMode('converter', empty);
    expect(resolveStartRoute(validPaths, empty)).toBe('converter');

    setStartPageMode('hub', empty);
    expect(resolveStartRoute(validPaths, empty)).toBe('tools');

    const withAlias = createMemoryStorage({
      [START_PAGE_STORAGE_KEY]: 'resume',
      [RECENT_TOOLS_STORAGE_KEY]: JSON.stringify(['non-existent', 'spring-config', 'diff']),
    });
    expect(resolveStartRoute(validPaths, withAlias)).toBe('config-env');
  });

  it('respects auto-load examples preference and preserves existing drafts', () => {
    const mem = createMemoryStorage();
    expect(isAutoLoadExamplesEnabled(mem)).toBe(false);
    expect(shouldAutoLoadExample('maven-gradle', mem)).toBe(false);

    setAutoLoadExamplesEnabled(true, mem);
    expect(mem.getItem(AUTO_EXAMPLES_STORAGE_KEY)).toBe('true');
    expect(shouldAutoLoadExample('config-env', mem)).toBe(true);

    mem.setItem('dev-tools-edraft:config-env', JSON.stringify(['custom draft']));
    expect(shouldAutoLoadExample('config-env', mem)).toBe(false);

    // When draft auto-save is disabled, stale stored drafts do not block auto-examples.
    mem.setItem('dev-tools-remember-drafts', 'false');
    expect(shouldAutoLoadExample('config-env', mem)).toBe(true);
  });

  it('clears saved draft keys without deleting unrelated preferences', () => {
    const mem = createMemoryStorage({
      'dev-tools-draft:converter': '{"a":1}',
      'dev-tools-edraft:yaml': '["port: 80"]',
      'dev-tools-theme': 'dark',
      'dev-tools-favorites': '["diff"]',
    });
    expect(clearAllSavedDrafts(mem)).toBe(2);
    expect(mem.getItem('dev-tools-theme')).toBe('dark');
    expect(mem.getItem('dev-tools-favorites')).toBe('["diff"]');
    expect(mem.getItem('dev-tools-draft:converter')).toBeNull();
  });

  it('flags non-editor visual tools so Lines and Wrap toggles hide appropriately', () => {
    expect(toolSupportsEditorPrefs('uuid')).toBe(false);
    expect(toolSupportsEditorPrefs('timestamp')).toBe(false);
    expect(toolSupportsEditorPrefs('cidr')).toBe(false);
    expect(toolSupportsEditorPrefs('color-contrast')).toBe(false);

    expect(toolSupportsEditorPrefs('converter')).toBe(true);
    expect(toolSupportsEditorPrefs('diff')).toBe(true);
    expect(toolSupportsEditorPrefs('maven-gradle')).toBe(true);
    expect(toolSupportsEditorPrefs('config-env')).toBe(true);
    expect(toolSupportsEditorPrefs('tools')).toBe(false);
  });

  it('defaults smart tooltips to true and persists toggle changes', () => {
    const mem = createMemoryStorage();
    expect(isSmartTooltipsEnabled(mem)).toBe(true);

    setSmartTooltipsEnabled(false, mem);
    expect(mem.getItem(SMART_TOOLTIPS_STORAGE_KEY)).toBe('false');
    expect(isSmartTooltipsEnabled(mem)).toBe(false);

    setSmartTooltipsEnabled(true, mem);
    expect(mem.getItem(SMART_TOOLTIPS_STORAGE_KEY)).toBe('true');
    expect(isSmartTooltipsEnabled(mem)).toBe(true);
  });

  it('reads and deduplicates recent tools cleanly including alias normalization', () => {
    const mem = createMemoryStorage({
      [RECENT_TOOLS_STORAGE_KEY]: JSON.stringify(['spring-config', 'config-env', 'unknown', 'jwt']),
    });
    expect(readRecentTools(validPaths, mem)).toEqual(['config-env', 'jwt']);
  });
});
