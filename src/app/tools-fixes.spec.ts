import '@angular/compiler';
import { describe, expect, it } from 'vitest';
import { computeLineDiff } from './text-diff/text-diff';
import { csvToJson, jsonToCsv, jsonToXml } from './json-csv-xml/json-csv-xml';
import { flattenJson, unflattenJson } from './json-flatten/json-flatten';
import { validateAgainstSchema } from './json-schema/json-schema';
import { generateTypeScript } from './json-ts/json-ts';
import { generateCSharp } from './json-csharp/json-csharp';
import { decodeBase64, encodeBase64 } from './base64/base64';
import { parseDateStringInput, parseTimestampInput } from './timestamp/timestamp';
import { generateUlid, generateUuidV4 } from './uuid-generator/uuid-generator';
import { decodeHtmlEntities, encodeHtmlEntities } from './html-entities/html-entities';

describe('tool bug fixes and new utilities', () => {
  it('computes trimmed line diff cleanly', () => {
    const diff = computeLineDiff('a\nb\nc\nd', 'a\nx\nc\nd');
    expect(diff).toEqual([
      { type: 'same', text: 'a', lineA: 1, lineB: 1 },
      { type: 'removed', text: 'b', lineA: 2 },
      { type: 'added', text: 'x', lineB: 2 },
      { type: 'same', text: 'c', lineA: 3, lineB: 3 },
      { type: 'same', text: 'd', lineA: 4, lineB: 4 },
    ]);
  });

  it('handles union of keys in jsonToCsv and multiline CRLF cells in csvToJson', () => {
    const csv = jsonToCsv(JSON.stringify([{ 'a,b': 1 }, { 'a,b': 2, c: 'hi' }]));
    expect(csv).toBe('"a,b",c\n1,\n2,hi');

    const parsed = JSON.parse(csvToJson('name,bio\r\n"Alice","line1\r\nline2"\r\nBob,"hi ""dev"""\r\n'));
    expect(parsed).toEqual([
      { name: 'Alice', bio: 'line1\nline2' },
      { name: 'Bob', bio: 'hi "dev"' },
    ]);
  });

  it('sanitizes invalid XML tag names and self-closes empty objects', () => {
    const xml = jsonToXml(JSON.stringify({ '1st item': 'ok', empty: {} }));
    expect(xml).toContain('<_1st_item>ok</_1st_item>');
    expect(xml).toContain('<empty />');
  });

  it('guards prototype pollution in unflattenJson and preserves arrays in flattenJson', () => {
    const flat = flattenJson({ a: { b: [1, 2] }, c: null }, '.');
    expect(flat).toEqual({ 'a.b': [1, 2], c: null });

    const unflat = unflattenJson({ '__proto__.polluted': true, 'user.name': 'Ada' }, '.') as Record<string, unknown>;
    expect(unflat).toEqual({ user: { name: 'Ada' } });
    expect(({} as any).polluted).toBeUndefined();
  });

  it('validates integer, deep enum, and invalid regex safely in JSON schema validator', () => {
    const schema = {
      type: 'object',
      properties: {
        count: { type: 'integer' },
        meta: { enum: [{ role: 'admin' }, { role: 'user' }] },
        code: { type: 'string', pattern: '[invalid(' },
      },
    };
    expect(validateAgainstSchema({ count: 3.5, meta: { role: 'admin' } }, schema)).toEqual([
      '$.count: expected type "integer", got "number"',
    ]);
    expect(validateAgainstSchema({ count: 3, meta: { role: 'guest' } }, schema)).toHaveLength(1);
    const badRegexErrors = validateAgainstSchema({ count: 3, meta: { role: 'user' }, code: 'abc' }, schema);
    expect(badRegexErrors[0]).toContain('invalid schema pattern');
  });

  it('quotes invalid TS keys, merges array elements, and deduplicates interface names', () => {
    const ts = generateTypeScript({
      'first-name': 'Ada',
      users: [{ id: 1 }, { id: 2, nick: 'ada' }],
      user: { users: { name: 'nested' } },
    });
    expect(ts).toContain('"first-name": string;');
    expect(ts).toContain('nick?: string;');
    expect(ts).toContain('export interface UsersItem');
  });

  it('sanitizes C# identifiers and merges array item properties', () => {
    const cs = generateCSharp({ 'user-id': 10, items: [{ qty: 1 }, { qty: 2.5, note: 'hi' }] });
    expect(cs).toContain('public int UserId { get; set; }');
    expect(cs).toContain('public double Qty { get; set; }');
    expect(cs).toContain('public string? Note { get; set; }');
  });

  it('encodes and decodes UTF-8 Base64 including URL-safe mode', () => {
    const sample = 'Hello 世界 🚀?a=1&b=2';
    const std = encodeBase64(sample, false);
    expect(decodeBase64(std)).toBe(sample);
    const url = encodeBase64(sample, true);
    expect(url).not.toMatch(/[+/=]/);
    expect(decodeBase64(url)).toBe(sample);
  });

  it('parses Unix timestamps and ISO dates accurately', () => {
    const ts = parseTimestampInput('1700000000', 'auto', 1700000000_000);
    expect(ts.detectedUnit).toBe('s');
    expect(ts.isoUtc).toBe('2023-11-14T22:13:20.000Z');
    expect(ts.relative).toBe('just now');

    const dt = parseDateStringInput('2023-11-14T22:13:20.000Z');
    expect(dt.epochSeconds).toBe(1700000000);
  });

  it('generates valid UUID v4 and 26-char ULIDs', () => {
    const uuid = generateUuidV4({ uppercase: false, hyphens: true });
    expect(uuid).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    const ulid = generateUlid(1700000000000, true);
    expect(ulid).toMatch(/^[0-9A-HJKMNP-TV-Z]{26}$/);
  });

  it('encodes and decodes HTML entities cleanly', () => {
    const raw = `<div class="x">A & B 'ok' 🚀</div>`;
    const encoded = encodeHtmlEntities(raw, true);
    expect(encoded).toContain('&lt;div class=&quot;x&quot;&gt;');
    expect(encoded).toContain('&#39;ok&#39;');
    expect(decodeHtmlEntities(encoded)).toBe(raw);
    expect(decodeHtmlEntities('5 &times; 2 &mdash; &copy; 2026')).toBe('5 × 2 — © 2026');
  });

  it('supports TypeScript type aliases and C# records with JsonPropertyName attributes', () => {
    const tsType = generateTypeScript({ user_id: 1, role: 'admin' }, 'Account', true);
    expect(tsType).toContain('export type Account = {');
    expect(tsType).toContain('user_id: number;');

    const csRecord = generateCSharp({ user_id: 1, full_name: 'Ada' }, 'Account', 'App.Models', {
      useRecord: true,
      jsonAttr: 'stj',
    });
    expect(csRecord).toContain('using System.Text.Json.Serialization;');
    expect(csRecord).toContain('namespace App.Models;');
    expect(csRecord).toContain('[JsonPropertyName("user_id")]');
    expect(csRecord).toContain('public record Account');
  });
});
