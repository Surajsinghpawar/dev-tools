import { describe, expect, it } from 'vitest';
import { FAVORITES_STORAGE_KEY, FavoritesService, normalizeToolPath, readFavorites, toggleFavoritePath, writeFavorites } from './favorites';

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
  const validPaths = new Set(['converter', 'encode', 'json-models', 'diff', 'text-format', 'sql-formatter', 'jwt']);

  it('toggles favorite paths while preserving insertion order and migrating legacy aliases', () => {
    let favs: string[] = [];
    favs = toggleFavoritePath(favs, 'sql-formatter');
    favs = toggleFavoritePath(favs, 'base64');
    expect(favs).toEqual(['sql-formatter', 'encode']);

    favs = toggleFavoritePath(favs, 'sql-formatter');
    expect(favs).toEqual(['encode']);

    favs = toggleFavoritePath(favs, '');
    expect(favs).toEqual(['encode']);
  });

  it('normalizes legacy routes and reads only valid, deduplicated favorite paths', () => {
    expect(normalizeToolPath('ts')).toBe('json-models');
    expect(normalizeToolPath('csharp')).toBe('json-models');
    expect(normalizeToolPath('text-diff')).toBe('diff');
    expect(normalizeToolPath('line-transformer')).toBe('text-format');
    expect(normalizeToolPath('url-encode')).toBe('encode');

    const validStore = createMemoryStorage({
      [FAVORITES_STORAGE_KEY]: JSON.stringify(['base64', 'url-encode', 'unknown', 123, 'ts', 'sql-formatter']),
    });
    expect(readFavorites(validPaths, validStore)).toEqual(['encode', 'json-models', 'sql-formatter']);

    const corruptStore = createMemoryStorage({ [FAVORITES_STORAGE_KEY]: '{bad json' });
    expect(readFavorites(validPaths, corruptStore)).toEqual([]);
  });

  it('writes favorite paths safely to storage', () => {
    const store = createMemoryStorage();
    writeFavorites(['jwt', 'converter'], store);
    expect(readFavorites(validPaths, store)).toEqual(['jwt', 'converter']);
  });

  it('keeps reactive FavoritesService state synced across toggles and alias paths', () => {
    const svc = new FavoritesService();
    const initialHasJwt = svc.isFavorite('jwt');
    svc.toggle('base64');
    expect(svc.isFavorite('encode')).toBe(true);
    expect(svc.favoritePaths()).toContain('encode');
    svc.toggle('encode');
    expect(svc.isFavorite('encode')).toBe(false);
    if (!initialHasJwt && svc.isFavorite('jwt')) svc.toggle('jwt');
  });
});
