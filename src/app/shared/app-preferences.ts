import { Injectable, signal } from '@angular/core';
import { getSafeStorage } from './clipboard';
import { normalizeToolPath } from './favorites';
import { TOOL_CATALOG } from './tool-catalog';
import { isDraftMemoryEnabled } from './tool-handoff';

export type StartPageMode = 'resume' | 'hub' | 'converter';

export const START_PAGE_STORAGE_KEY = 'dev-tools-start-page';
export const AUTO_EXAMPLES_STORAGE_KEY = 'dev-tools-auto-examples';
export const SMART_TOOLTIPS_STORAGE_KEY = 'dev-tools-smart-tooltips';
export const RECENT_TOOLS_STORAGE_KEY = 'dev-tools-recent';

const VALID_TOOL_PATHS = new Set(TOOL_CATALOG.map(t => t.path));

/** Reads the preferred start-page behavior when visiting '/'. */
export function getStartPageMode(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): StartPageMode {
  try {
    const raw = storage?.getItem(START_PAGE_STORAGE_KEY);
    if (raw === 'hub' || raw === 'converter' || raw === 'resume') return raw;
  } catch {
    // Ignore storage access failures.
  }
  return 'resume';
}

/** Persists the preferred start-page behavior. */
export function setStartPageMode(mode: StartPageMode, storage: Pick<Storage, 'setItem'> | null = getSafeStorage()): void {
  try {
    storage?.setItem(START_PAGE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors.
  }
}

/** Resolves the initial redirect route path (without leading slash) for '/'. */
export function resolveStartRoute(
  validPaths: Set<string> = VALID_TOOL_PATHS,
  storage: Pick<Storage, 'getItem'> | null = getSafeStorage()
): string {
  const mode = getStartPageMode(storage);
  if (mode === 'converter') return 'converter';
  if (mode === 'hub') return 'tools';

  try {
    const rawRecent = storage?.getItem(RECENT_TOOLS_STORAGE_KEY);
    if (rawRecent) {
      const parsed = JSON.parse(rawRecent);
      if (Array.isArray(parsed)) {
        for (const entry of parsed) {
          if (typeof entry !== 'string') continue;
          const canonical = normalizeToolPath(entry.trim());
          if (validPaths.has(canonical)) return canonical;
        }
      }
    }
  } catch {
    // Ignore corrupt recent list.
  }
  return 'tools';
}

/** Returns whether tools should auto-populate example data on first open when no draft/handoff exists. */
export function isAutoLoadExamplesEnabled(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): boolean {
  try {
    return storage?.getItem(AUTO_EXAMPLES_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

/** Persists the auto-load examples preference. */
export function setAutoLoadExamplesEnabled(enabled: boolean, storage: Pick<Storage, 'setItem'> | null = getSafeStorage()): void {
  try {
    storage?.setItem(AUTO_EXAMPLES_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage errors.
  }
}

/** Returns true only when Auto-load examples is enabled and the tool has no saved draft waiting to restore. */
export function shouldAutoLoadExample(toolPath: string, storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): boolean {
  if (!isAutoLoadExamplesEnabled(storage)) return false;
  const canonical = normalizeToolPath(toolPath);
  if (!storage) return true;
  try {
    const draftsEnabled = storage.getItem('dev-tools-remember-drafts') !== 'false' && isDraftMemoryEnabled();
    if (draftsEnabled && (storage.getItem('dev-tools-edraft:' + canonical) || storage.getItem('dev-tools-draft:' + canonical))) {
      return false;
    }
  } catch {
    // Ignore storage errors.
  }
  return true;
}

/** Clears all per-tool input drafts saved in localStorage and returns how many keys were removed. */
export function clearAllSavedDrafts(storage: Storage | null = getSafeStorage()): number {
  if (!storage || typeof storage.length !== 'number') return 0;
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && (key.startsWith('dev-tools-draft:') || key.startsWith('dev-tools-edraft:'))) {
        toRemove.push(key);
      }
    }
    for (const key of toRemove) {
      storage.removeItem(key);
    }
    return toRemove.length;
  } catch {
    return 0;
  }
}

/** Returns whether smart hover tooltips are enabled (defaults to true). */
export function isSmartTooltipsEnabled(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): boolean {
  try {
    return storage?.getItem(SMART_TOOLTIPS_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

/** Persists the smart tooltips preference. */
export function setSmartTooltipsEnabled(enabled: boolean, storage: Pick<Storage, 'setItem'> | null = getSafeStorage()): void {
  try {
    storage?.setItem(SMART_TOOLTIPS_STORAGE_KEY, String(enabled));
  } catch {
    // Ignore storage errors.
  }
}

/** Reads and validates recently used canonical tool paths from storage. */
export function readRecentTools(
  validPaths: Set<string> = VALID_TOOL_PATHS,
  storage: Pick<Storage, 'getItem'> | null = getSafeStorage()
): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(RECENT_TOOLS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const canonical = normalizeToolPath(item.trim());
      if (validPaths.has(canonical) && !seen.has(canonical)) {
        seen.add(canonical);
        result.push(canonical);
        if (result.length >= 6) break;
      }
    }
    return result;
  } catch {
    return [];
  }
}

@Injectable({ providedIn: 'root' })
export class AppPreferencesService {
  readonly startPageMode = signal<StartPageMode>(getStartPageMode());
  readonly autoLoadExamples = signal<boolean>(isAutoLoadExamplesEnabled());
  readonly smartTooltips = signal<boolean>(isSmartTooltipsEnabled());
  readonly recentPaths = signal<string[]>(readRecentTools());

  setStartPage(mode: StartPageMode): void {
    this.startPageMode.set(mode);
    setStartPageMode(mode);
  }

  setAutoLoadExamples(enabled: boolean): void {
    this.autoLoadExamples.set(enabled);
    setAutoLoadExamplesEnabled(enabled);
  }

  setSmartTooltips(enabled: boolean): void {
    this.smartTooltips.set(enabled);
    setSmartTooltipsEnabled(enabled);
  }

  recordRecentTool(path: string): void {
    const canonical = normalizeToolPath(path);
    if (!VALID_TOOL_PATHS.has(canonical)) return;
    const next = [canonical, ...this.recentPaths().filter(p => p !== canonical)].slice(0, 6);
    this.recentPaths.set(next);
    try {
      getSafeStorage()?.setItem(RECENT_TOOLS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors.
    }
  }
}
