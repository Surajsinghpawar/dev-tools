import { describe, expect, it } from 'vitest';
import { jsonToQueryString, parseQueryToJson } from './query-string.util';

describe('query-string.util', () => {
  it('parses full URLs with repeated keys and + decoded spaces', () => {
    const res = parseQueryToJson('https://api.example.com/items?q=hello+world&tag=a&tag=b#sec1');
    expect(res.baseUrl).toBe('https://api.example.com/items');
    expect(res.hash).toBe('#sec1');
    expect(res.object).toEqual({
      q: 'hello world',
      tag: ['a', 'b'],
    });
    expect(res.entries).toEqual([
      { key: 'q', value: 'hello world' },
      { key: 'tag', value: 'a' },
      { key: 'tag', value: 'b' },
    ]);
  });

  it('ignores prototype pollution keys when building JSON object', () => {
    const res = parseQueryToJson('?__proto__=bad&constructor=bad&safe=ok');
    expect(res.object).toEqual({ safe: 'ok' });
    expect(Object.prototype.hasOwnProperty.call(res.object, '__proto__')).toBe(false);
  });

  it('serializes JSON objects and array values back into query strings', () => {
    const url = jsonToQueryString(
      JSON.stringify({ q: 'angular signals', tag: ['ui', 'ts'], page: 2 }),
      'https://example.com/search'
    );
    expect(url).toBe('https://example.com/search?q=angular+signals&tag=ui&tag=ts&page=2');
  });

  it('throws on non-object JSON roots', () => {
    expect(() => jsonToQueryString('[1, 2, 3]')).toThrow(/object/i);
  });
});
