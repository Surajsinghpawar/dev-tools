import { Injectable, signal } from '@angular/core';
import { getSafeStorage } from './clipboard';
import { normalizeToolPath } from './favorites';
import { TOOL_NAV_ITEMS } from './tool-catalog-nav';
import { isDraftMemoryEnabled } from './tool-handoff';

export type StartPageMode = 'resume' | 'hub' | 'converter';
export type ExperienceMode = 'essential' | 'all';

export const START_PAGE_STORAGE_KEY = 'dev-tools-start-page';
export const EXPERIENCE_MODE_STORAGE_KEY = 'dev-tools-experience-mode';
export const AUTO_GLOBAL_PASTE_KEY = 'dev-tools-auto-global-paste';
export const FIRST_VISIT_GUIDE_KEY = 'dev-tools-first-visit-guide';
export const AUTO_EXAMPLES_STORAGE_KEY = 'dev-tools-auto-examples';
export const SMART_TOOLTIPS_STORAGE_KEY = 'dev-tools-smart-tooltips';
export const RECENT_TOOLS_STORAGE_KEY = 'dev-tools-recent';
export const PINNED_TOOLS_STORAGE_KEY = 'dev-tools-pinned';
export const HIDDEN_TOOLS_STORAGE_KEY = 'dev-tools-hidden';
export const DEFAULT_INDENT_STORAGE_KEY = 'dev-tools-default-indent';
export const DEFAULT_EOL_STORAGE_KEY = 'dev-tools-default-eol';
export const USAGE_COUNTS_STORAGE_KEY = 'dev-tools-usage-counts';

export function readUsageCounts(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): Record<string, number> {
  try {
    const raw = storage?.getItem(USAGE_COUNTS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (VALID_TOOL_PATHS.has(k) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
        out[k] = Math.floor(v);
      }
    }
    return out;
  } catch {
    return {};
  }
}

export const LARGE_INPUT_WARN_CHARS = 200_000;
export const MAX_SAFE_INPUT_CHARS = 2_000_000;

export function checkInputSizeGuard(raw: string): { ok: boolean; warning?: string; error?: string } {
  if (raw.length > MAX_SAFE_INPUT_CHARS) {
    return {
      ok: false,
      error: `Input is ${(raw.length / 1_000_000).toFixed(2)} MB, exceeding the ${(MAX_SAFE_INPUT_CHARS / 1_000_000).toFixed(1)}M character browser safety limit. Split the file or reduce rows.`,
    };
  }
  if (raw.length >= LARGE_INPUT_WARN_CHARS) {
    return {
      ok: true,
      warning: `Large input (${raw.length.toLocaleString()} chars) — heavy parsing is offloaded to Web Workers where supported.`,
    };
  }
  return { ok: true };
}

export function getDefaultIndent(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): 2 | 4 {
  return storage?.getItem(DEFAULT_INDENT_STORAGE_KEY) === '4' ? 4 : 2;
}

export function getDefaultLineEnding(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): '\n' | '\r\n' {
  return storage?.getItem(DEFAULT_EOL_STORAGE_KEY) === 'crlf' ? '\r\n' : '\n';
}

const VALID_TOOL_PATHS = new Set(TOOL_NAV_ITEMS.map(t => t.path));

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

export function getExperienceMode(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): ExperienceMode {
  try {
    return storage?.getItem(EXPERIENCE_MODE_STORAGE_KEY) === 'essential' ? 'essential' : 'all';
  } catch {
    return 'all';
  }
}

export function setExperienceMode(mode: ExperienceMode, storage: Pick<Storage, 'setItem'> | null = getSafeStorage()): void {
  try {
    storage?.setItem(EXPERIENCE_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage errors.
  }
}

export function isAutoGlobalPasteEnabled(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): boolean {
  try {
    return storage?.getItem(AUTO_GLOBAL_PASTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function setAutoGlobalPasteEnabled(enabled: boolean, storage: Pick<Storage, 'setItem'> | null = getSafeStorage()): void {
  try {
    storage?.setItem(AUTO_GLOBAL_PASTE_KEY, String(enabled));
  } catch {
    // Ignore storage errors.
  }
}

export function isFirstVisitGuideEnabled(storage: Pick<Storage, 'getItem'> | null = getSafeStorage()): boolean {
  try {
    return storage?.getItem(FIRST_VISIT_GUIDE_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setFirstVisitGuideEnabled(enabled: boolean, storage: Pick<Storage, 'setItem'> | null = getSafeStorage()): void {
  try {
    storage?.setItem(FIRST_VISIT_GUIDE_KEY, String(enabled));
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

/** Reads a deduplicated canonical path list from local storage. */
export function readToolPathList(
  storageKey: string,
  validPaths: Set<string> = VALID_TOOL_PATHS,
  storage: Pick<Storage, 'getItem'> | null = getSafeStorage()
): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== 'string') continue;
      const canonical = normalizeToolPath(item.trim());
      if (validPaths.has(canonical) && !seen.has(canonical)) {
        seen.add(canonical);
        out.push(canonical);
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function writeToolPathList(
  storageKey: string,
  paths: string[],
  storage: Pick<Storage, 'setItem'> | null = getSafeStorage()
): void {
  try {
    storage?.setItem(storageKey, JSON.stringify(paths));
  } catch {
    // Ignore storage errors.
  }
}

export interface WorkspaceSettingsBundle {
  version: 1;
  exportedAt: string;
  theme?: string;
  startPageMode?: StartPageMode;
  autoLoadExamples?: boolean;
  smartTooltips?: boolean;
  rememberDrafts?: boolean;
  favorites?: string[];
  pinnedTools?: string[];
  hiddenTools?: string[];
  recentTools?: string[];
  defaultIndent?: 2 | 4;
  defaultLineEnding?: '\n' | '\r\n';
  sidebarCollapsed?: boolean;
  sidebarCompact?: boolean;
  expandedGroups?: Record<string, boolean>;
  stackProfile?: unknown;
  drafts?: Record<string, string>;
}

/** Exports workspace preferences, favorites, pins, hidden tools, and optional drafts to JSON. */
export function exportWorkspaceSettingsBundle(
  includeDrafts = true,
  storage: Storage | null = getSafeStorage(),
  overrides?: Partial<Pick<WorkspaceSettingsBundle, 'favorites' | 'pinnedTools' | 'hiddenTools' | 'recentTools'>>
): string {
  const favsFromStorage = readToolPathList('dev-tools-favorites', VALID_TOOL_PATHS, storage);
  const pinnedFromStorage = readToolPathList(PINNED_TOOLS_STORAGE_KEY, VALID_TOOL_PATHS, storage);
  const hiddenFromStorage = readToolPathList(HIDDEN_TOOLS_STORAGE_KEY, VALID_TOOL_PATHS, storage);
  const recentFromStorage = readRecentTools(VALID_TOOL_PATHS, storage);

  const bundle: WorkspaceSettingsBundle = {
    version: 1,
    exportedAt: new Date().toISOString(),
    theme: storage?.getItem('dev-tools-theme') ?? 'dark',
    startPageMode: getStartPageMode(storage),
    autoLoadExamples: isAutoLoadExamplesEnabled(storage),
    smartTooltips: isSmartTooltipsEnabled(storage),
    rememberDrafts: storage?.getItem('dev-tools-remember-drafts') !== 'false',
    favorites: favsFromStorage.length ? favsFromStorage : (overrides?.favorites ?? []),
    pinnedTools: pinnedFromStorage.length ? pinnedFromStorage : (overrides?.pinnedTools ?? []),
    hiddenTools: hiddenFromStorage.length ? hiddenFromStorage : (overrides?.hiddenTools ?? []),
    recentTools: recentFromStorage.length ? recentFromStorage : (overrides?.recentTools ?? []),
    defaultIndent: getDefaultIndent(storage),
    defaultLineEnding: getDefaultLineEnding(storage),
    sidebarCollapsed: storage?.getItem('dev-tools-sidebar-collapsed') === 'true',
    sidebarCompact: storage?.getItem('dev-tools-sidebar-compact') === 'true',
  };

  try {
    const rawStack = storage?.getItem('dev-tools-stack-profile');
    if (rawStack) bundle.stackProfile = JSON.parse(rawStack);
  } catch {
    // Ignore malformed stack profile.
  }

  try {
    const rawSec = storage?.getItem('dev-tools-sections-v2');
    if (rawSec) bundle.expandedGroups = JSON.parse(rawSec) as Record<string, boolean>;
  } catch {
    // Ignore malformed sections.
  }

  if (includeDrafts && storage && typeof storage.length === 'number') {
    const drafts: Record<string, string> = {};
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      if (k && (k.startsWith('dev-tools-draft:') || k.startsWith('dev-tools-edraft:'))) {
        const val = storage.getItem(k);
        if (val !== null) drafts[k] = val;
      }
    }
    bundle.drafts = drafts;
  }

  return JSON.stringify(bundle, null, 2);
}

/** Validates and imports a workspace settings bundle JSON into localStorage. */
export function importWorkspaceSettingsBundle(
  rawJson: string,
  storage: Storage | null = getSafeStorage()
): { draftsRestored: number; bundle: WorkspaceSettingsBundle } {
  const parsed = JSON.parse(rawJson) as WorkspaceSettingsBundle;
  if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) {
    throw new Error('Invalid workspace settings JSON (expected version: 1)');
  }
  if (storage) {
    if (parsed.theme === 'light' || parsed.theme === 'dark') storage.setItem('dev-tools-theme', parsed.theme);
    if (parsed.startPageMode) setStartPageMode(parsed.startPageMode, storage);
    if (typeof parsed.autoLoadExamples === 'boolean') setAutoLoadExamplesEnabled(parsed.autoLoadExamples, storage);
    if (typeof parsed.smartTooltips === 'boolean') setSmartTooltipsEnabled(parsed.smartTooltips, storage);
    if (typeof parsed.rememberDrafts === 'boolean') storage.setItem('dev-tools-remember-drafts', String(parsed.rememberDrafts));
    if (Array.isArray(parsed.favorites)) {
      const validFavs = parsed.favorites.map(p => normalizeToolPath(String(p))).filter(p => VALID_TOOL_PATHS.has(p));
      storage.setItem('dev-tools-favorites', JSON.stringify(Array.from(new Set(validFavs))));
    }
    if (Array.isArray(parsed.pinnedTools)) {
      const validPinned = parsed.pinnedTools.map(p => normalizeToolPath(String(p))).filter(p => VALID_TOOL_PATHS.has(p));
      writeToolPathList(PINNED_TOOLS_STORAGE_KEY, Array.from(new Set(validPinned)), storage);
    }
    if (Array.isArray(parsed.hiddenTools)) {
      const validHidden = parsed.hiddenTools.map(p => normalizeToolPath(String(p))).filter(p => VALID_TOOL_PATHS.has(p));
      writeToolPathList(HIDDEN_TOOLS_STORAGE_KEY, Array.from(new Set(validHidden)), storage);
    }
    if (Array.isArray(parsed.recentTools)) {
      const validRecent = parsed.recentTools.map(p => normalizeToolPath(String(p))).filter(p => VALID_TOOL_PATHS.has(p)).slice(0, 6);
      storage.setItem(RECENT_TOOLS_STORAGE_KEY, JSON.stringify(Array.from(new Set(validRecent))));
    }
    if (typeof parsed.sidebarCollapsed === 'boolean') storage.setItem('dev-tools-sidebar-collapsed', String(parsed.sidebarCollapsed));
    if (typeof parsed.sidebarCompact === 'boolean') storage.setItem('dev-tools-sidebar-compact', String(parsed.sidebarCompact));
    if (parsed.stackProfile && typeof parsed.stackProfile === 'object' && !Array.isArray(parsed.stackProfile)) {
      storage.setItem('dev-tools-stack-profile', JSON.stringify(parsed.stackProfile));
    }
    if (parsed.defaultIndent === 2 || parsed.defaultIndent === 4) storage.setItem(DEFAULT_INDENT_STORAGE_KEY, String(parsed.defaultIndent));
    if (parsed.defaultLineEnding === '\r\n' || parsed.defaultLineEnding === '\n') storage.setItem(DEFAULT_EOL_STORAGE_KEY, parsed.defaultLineEnding === '\r\n' ? 'crlf' : 'lf');
    if (parsed.expandedGroups && typeof parsed.expandedGroups === 'object') {
      storage.setItem('dev-tools-sections-v2', JSON.stringify(parsed.expandedGroups));
    }
  }

  let draftsRestored = 0;
  if (parsed.drafts && typeof parsed.drafts === 'object' && storage) {
    for (const [k, v] of Object.entries(parsed.drafts)) {
      if ((k.startsWith('dev-tools-draft:') || k.startsWith('dev-tools-edraft:')) && typeof v === 'string') {
        storage.setItem(k, v);
        draftsRestored++;
      }
    }
  }
  return { draftsRestored, bundle: parsed };
}

@Injectable({ providedIn: 'root' })
export class AppPreferencesService {
  readonly startPageMode = signal<StartPageMode>(getStartPageMode());
  readonly experienceMode = signal<ExperienceMode>(getExperienceMode());
  readonly autoOpenOnGlobalPaste = signal<boolean>(isAutoGlobalPasteEnabled());
  readonly firstVisitGuide = signal<boolean>(isFirstVisitGuideEnabled());
  readonly autoLoadExamples = signal<boolean>(isAutoLoadExamplesEnabled());
  readonly smartTooltips = signal<boolean>(isSmartTooltipsEnabled());
  readonly recentPaths = signal<string[]>(readRecentTools());
  readonly pinnedPaths = signal<string[]>(readToolPathList(PINNED_TOOLS_STORAGE_KEY));
  readonly hiddenPaths = signal<string[]>(readToolPathList(HIDDEN_TOOLS_STORAGE_KEY));
  readonly usageCounts = signal<Record<string, number>>(readUsageCounts());
  readonly defaultIndent = signal<2 | 4>(getDefaultIndent());
  readonly defaultLineEnding = signal<'\n' | '\r\n'>(getDefaultLineEnding());

  setExperienceMode(mode: ExperienceMode): void {
    this.experienceMode.set(mode);
    setExperienceMode(mode);
  }

  toggleExperienceMode(): void {
    this.setExperienceMode(this.experienceMode() === 'essential' ? 'all' : 'essential');
  }

  setAutoOpenOnGlobalPaste(enabled: boolean): void {
    this.autoOpenOnGlobalPaste.set(enabled);
    setAutoGlobalPasteEnabled(enabled);
  }

  setFirstVisitGuide(enabled: boolean): void {
    this.firstVisitGuide.set(enabled);
    setFirstVisitGuideEnabled(enabled);
  }

  setDefaultIndent(indent: 2 | 4): void {
    this.defaultIndent.set(indent);
    try { getSafeStorage()?.setItem(DEFAULT_INDENT_STORAGE_KEY, String(indent)); } catch {}
  }

  setDefaultLineEnding(eol: '\n' | '\r\n'): void {
    this.defaultLineEnding.set(eol);
    try { getSafeStorage()?.setItem(DEFAULT_EOL_STORAGE_KEY, eol === '\r\n' ? 'crlf' : 'lf'); } catch {}
  }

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

  isPinned(path: string): boolean {
    return this.pinnedPaths().includes(normalizeToolPath(path));
  }

  togglePinTool(path: string): void {
    const canonical = normalizeToolPath(path);
    if (!VALID_TOOL_PATHS.has(canonical)) return;
    const next = this.pinnedPaths().includes(canonical)
      ? this.pinnedPaths().filter(p => p !== canonical)
      : [canonical, ...this.pinnedPaths()];
    this.pinnedPaths.set(next);
    writeToolPathList(PINNED_TOOLS_STORAGE_KEY, next);
  }

  isHidden(path: string): boolean {
    return this.hiddenPaths().includes(normalizeToolPath(path));
  }

  toggleHideTool(path: string): void {
    const canonical = normalizeToolPath(path);
    if (!VALID_TOOL_PATHS.has(canonical)) return;
    const next = this.hiddenPaths().includes(canonical)
      ? this.hiddenPaths().filter(p => p !== canonical)
      : [...this.hiddenPaths(), canonical];
    this.hiddenPaths.set(next);
    writeToolPathList(HIDDEN_TOOLS_STORAGE_KEY, next);
  }

  unhideAllTools(): void {
    this.hiddenPaths.set([]);
    writeToolPathList(HIDDEN_TOOLS_STORAGE_KEY, []);
  }

  reloadFromStorage(): void {
    this.startPageMode.set(getStartPageMode());
    this.experienceMode.set(getExperienceMode());
    this.autoOpenOnGlobalPaste.set(isAutoGlobalPasteEnabled());
    this.firstVisitGuide.set(isFirstVisitGuideEnabled());
    this.autoLoadExamples.set(isAutoLoadExamplesEnabled());
    this.smartTooltips.set(isSmartTooltipsEnabled());
    this.recentPaths.set(readRecentTools());
    this.pinnedPaths.set(readToolPathList(PINNED_TOOLS_STORAGE_KEY));
    this.hiddenPaths.set(readToolPathList(HIDDEN_TOOLS_STORAGE_KEY));
    this.usageCounts.set(readUsageCounts());
    this.defaultIndent.set(getDefaultIndent());
    this.defaultLineEnding.set(getDefaultLineEnding());
  }

  recordRecentTool(path: string): void {
    const canonical = normalizeToolPath(path);
    if (!VALID_TOOL_PATHS.has(canonical)) return;
    const next = [canonical, ...this.recentPaths().filter(p => p !== canonical)].slice(0, 6);
    this.recentPaths.set(next);
    const nextCounts = { ...this.usageCounts(), [canonical]: (this.usageCounts()[canonical] ?? 0) + 1 };
    this.usageCounts.set(nextCounts);
    try {
      const storage = getSafeStorage();
      storage?.setItem(RECENT_TOOLS_STORAGE_KEY, JSON.stringify(next));
      storage?.setItem(USAGE_COUNTS_STORAGE_KEY, JSON.stringify(nextCounts));
    } catch {
      // Ignore storage errors.
    }
  }

  topUsedTools(limit = 5): Array<{ path: string; count: number }> {
    return Object.entries(this.usageCounts())
      .map(([path, count]) => ({ path, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, limit);
  }

  resetUsageCounts(): void {
    this.usageCounts.set({});
    try {
      getSafeStorage()?.removeItem(USAGE_COUNTS_STORAGE_KEY);
    } catch {
      // Ignore storage errors.
    }
  }
}
