export const FAVORITES_STORAGE_KEY = 'dev-tools-favorites';

const PATH_ALIASES: Record<string, string> = {
  ts: 'json-models',
  csharp: 'json-models',
  'text-diff': 'diff',
  'line-transformer': 'text-format',
  base64: 'encode',
  'url-encode': 'encode',
  'html-entities': 'encode',
};

/** Maps legacy alias routes to their consolidated canonical sidebar path. */
export function normalizeToolPath(path: string): string {
  return PATH_ALIASES[path] ?? path;
}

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
      if (typeof item !== 'string') continue;
      const canonical = normalizeToolPath(item);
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
  const canonical = normalizeToolPath(path);
  if (!canonical) return [...current];
  return current.includes(canonical) ? current.filter(p => p !== canonical) : [...current, canonical];
}

function getDefaultStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}
