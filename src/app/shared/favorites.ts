export const FAVORITES_STORAGE_KEY = 'dev-tools-favorites';

/** Reads saved favorite tool paths from storage, keeping only valid known paths. */
export function readFavorites(
  validPaths: ReadonlySet<string>,
  storage: Pick<Storage, 'getItem'> | null | undefined = getDefaultStorage()
): string[] {
  if (!storage) return [];
  try {
    const raw = storage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const result: string[] = [];
    for (const item of parsed) {
      if (typeof item === 'string' && validPaths.has(item) && !seen.has(item)) {
        seen.add(item);
        result.push(item);
      }
    }
    return result;
  } catch {
    return [];
  }
}

/** Persists favorite tool paths to storage safely. */
export function writeFavorites(
  paths: readonly string[],
  storage: Pick<Storage, 'setItem'> | null | undefined = getDefaultStorage()
): void {
  if (!storage) return;
  try {
    storage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(paths));
  } catch {
    // Ignore storage quota or private browsing errors.
  }
}

/** Toggles a tool path in the favorite list, preserving insertion order. */
export function toggleFavoritePath(current: readonly string[], path: string): string[] {
  if (!path) return [...current];
  return current.includes(path) ? current.filter(p => p !== path) : [...current, path];
}

function getDefaultStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}
