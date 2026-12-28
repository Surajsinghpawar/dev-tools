import { Injectable, signal } from '@angular/core';
import { getSafeStorage } from './clipboard';
import { TOOL_NAV_ITEMS } from './tool-catalog-nav';

export const FAVORITES_STORAGE_KEY = 'dev-tools-favorites';

export type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

const PATH_ALIASES: Record<string, string> = {
  ts: 'json-models',
  csharp: 'json-models',
  'java-entity': 'json-models',
  'json-schema': 'schema',
  'text-diff': 'diff',
  'line-transformer': 'text-format',
  base64: 'encode',
  'url-encode': 'encode',
  'html-entities': 'encode',
  'curl-client': 'api-client',
  'openapi-client': 'api-client',
  'spring-client': 'api-client',
  'appsettings-env': 'config-env',
  'spring-config': 'config-env',
};

/** Maps legacy or consolidated alias routes to their canonical tool path. */
export function normalizeToolPath(path: string): string {
  return PATH_ALIASES[path] ?? path;
}

/** Reads and validates the ordered list of favorite tool paths from storage. */
export function readFavorites(
  validPaths: Set<string>,
  storage: StorageLike | null = getDefaultStorage()
): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(FAVORITES_STORAGE_KEY);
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
      }
    }
    return result;
  } catch {
    return [];
  }
}

/** Persists favorite tool paths cleanly, ignoring storage quota or sandbox errors. */
export function writeFavorites(
  paths: string[],
  storage: StorageLike | null = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(paths));
  } catch {
    // Ignore storage quota or private-mode errors.
  }
}

/** Toggles a canonical tool path inside the favorites array without mutating input. */
export function toggleFavoritePath(current: string[], path: string): string[] {
  const canonical = normalizeToolPath(path);
  if (!canonical) return [...current];
  return current.includes(canonical) ? current.filter(p => p !== canonical) : [...current, canonical];
}

function getDefaultStorage(): StorageLike | null {
  return getSafeStorage();
}

const VALID_TOOL_PATHS = new Set(TOOL_NAV_ITEMS.map(t => t.path));

/** Shared reactive favorites store synchronized between sidebar, top bar, and directory hub. */
@Injectable({ providedIn: 'root' })
export class FavoritesService {
  readonly favoritePaths = signal<string[]>(readFavorites(VALID_TOOL_PATHS));

  isFavorite(path: string): boolean {
    return this.favoritePaths().includes(normalizeToolPath(path));
  }

  toggle(path: string): string[] {
    const next = toggleFavoritePath(this.favoritePaths(), path);
    this.favoritePaths.set(next);
    writeFavorites(next);
    return next;
  }

  reload(): void {
    this.favoritePaths.set(readFavorites(VALID_TOOL_PATHS));
  }
}
