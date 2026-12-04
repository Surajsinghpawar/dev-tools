import { describe, expect, it } from 'vitest';
import { FAVORITES_STORAGE_KEY, readFavorites, toggleFavoritePath, writeFavorites } from './favorites';

function createMemoryStorage(initial: Record<string, string> = {}) {
  const data = new Map<string, string>(Object.entries(initial));
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
    dump: () => Object.fromEntries(data),
  };
}

describe('favorites persistence helpers', () => {
  const validPaths = new Set(['converter', 'base64', 'sql-formatter', 'jwt']);

  it('toggles favorite paths while preserving insertion order', () => {
    let favs: string[] = [];
    favs = toggleFavoritePath(favs, 'sql-formatter');
    favs = toggleFavoritePath(favs, 'base64');
    expect(favs).toEqual(['sql-formatter', 'base64']);

    favs = toggleFavoritePath(favs, 'sql-formatter');
    expect(favs).toEqual(['base64']);

    favs = toggleFavoritePath(favs, '');
    expect(favs).toEqual(['base64']);
  });

  it('reads only valid, deduplicated favorite paths and ignores corrupt storage', () => {
    const validStore = createMemoryStorage({
      [FAVORITES_STORAGE_KEY]: JSON.stringify(['base64', 'unknown', 'base64', 123, 'sql-formatter']),
    });
    expect(readFavorites(validPaths, validStore)).toEqual(['base64', 'sql-formatter']);

    const corruptStore = createMemoryStorage({ [FAVORITES_STORAGE_KEY]: '{bad json' });
    expect(readFavorites(validPaths, corruptStore)).toEqual([]);
  });

  it('writes favorite paths safely to storage', () => {
    const store = createMemoryStorage();
    writeFavorites(['jwt', 'converter'], store);
    expect(readFavorites(validPaths, store)).toEqual(['jwt', 'converter']);
  });
});
