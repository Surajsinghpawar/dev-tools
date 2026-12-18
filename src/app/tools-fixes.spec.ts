import '@angular/compiler';
import { describe, expect, it, vi } from 'vitest';
import { computeLineDiff } from './diff-viewer/line-diff.util';
import { csvToJson, jsonToCsv, jsonToXml } from './json-csv-xml/json-csv-xml';
import { flattenJson, unflattenJson } from './json-flatten/json-flatten';
import { validateAgainstSchema } from './json-schema/json-schema';
import { generateCSharp, generateTypeScript } from './json-models/models-gen.util';
import { decodeBase64, decodeHtmlEntities, encodeBase64, encodeHtmlEntities } from './encode-hub/codecs.util';
import {
  computeDurationDiff,
  detectTimestampUnit,
  formatRelativeTime,
  parseDateStringInput,
  parseFlexibleDateOrEpoch,
  parseTimestampInput,
  toDotNetTicks,
  toSqlTimestampUtc,
} from './timestamp/timestamp';
import {
  detectTemporalSupport,
  getNativeTemporal,
  getZoneDayLengthHours,
  getZoneOffsetMinutes,
  isTemporalNative,
  nowEpochMs,
  temporalEngineLabel,
} from './timestamp/temporal-compat';
import {
  computeBusinessOverlapSummary,
  computeOverlapHours,
  detectMinuteDstStatus,
  detectZoneDstInfo,
  mergeSegments,
  resolveZonedWallTimeInstant,
} from './timestamp/dst-timeline.util';
import { generateUlid, generateUuidV4 } from './uuid-generator/uuid-generator';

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

  it('TS-01: detects timestamp units across s/ms/us/ns, overrides, negatives, and errors', () => {
    expect(detectTimestampUnit(1e11 - 1)).toBe('s');
    expect(detectTimestampUnit(1e11)).toBe('ms');
    expect(detectTimestampUnit(1e14 - 1)).toBe('ms');
    expect(detectTimestampUnit(1e14)).toBe('us');
    expect(detectTimestampUnit(9.99e16)).toBe('us');
    expect(detectTimestampUnit(1e17)).toBe('ns');

    const s = parseTimestampInput('1700000000', 'auto', 1700000000_000);
    expect(s.detectedUnit).toBe('s');
    expect(s.isoUtc).toBe('2023-11-14T22:13:20.000Z');

    const ms = parseTimestampInput('1700000000000', 'auto', 1700000000_000);
    expect(ms.detectedUnit).toBe('ms');
    expect(ms.isoUtc).toBe('2023-11-14T22:13:20.000Z');

    const us = parseTimestampInput('1700000000000000', 'auto', 1700000000_000);
    expect(us.detectedUnit).toBe('us');
    expect(us.isoUtc).toBe('2023-11-14T22:13:20.000Z');

    const ns = parseTimestampInput('1700000000000000000', 'auto', 1700000000_000);
    expect(ns.detectedUnit).toBe('ns');
    expect(ns.isoUtc).toBe('2023-11-14T22:13:20.000Z');

    const overridden = parseTimestampInput('1700000000', 'ms', 1700000000);
    expect(overridden.detectedUnit).toBe('ms');
    expect(overridden.epochMs).toBe(1700000000);
    expect(overridden.isoUtc).toBe('1970-01-20T16:13:20.000Z');

    const negative = parseTimestampInput('-86400', 'auto', 0);
    expect(negative.detectedUnit).toBe('s');
    expect(negative.isoUtc).toBe('1969-12-31T00:00:00.000Z');

    expect(() => parseTimestampInput('', 'auto')).toThrow('Enter a valid numeric timestamp');
    expect(() => parseTimestampInput('   ', 'auto')).toThrow('Enter a valid numeric timestamp');
    expect(() => parseTimestampInput('not-a-number', 'auto')).toThrow('Enter a valid numeric timestamp');
    expect(() => parseTimestampInput('1e16', 'ms')).toThrow('Timestamp is out of valid JS Date range');
  });

  it('TS-02: parses ISO UTC and offset date strings and rejects blank/unrecognized inputs', () => {
    const utc = parseDateStringInput('2023-11-14T22:13:20.000Z', 1700000000_000);
    expect(utc.detectedUnit).toBe('ms');
    expect(utc.epochSeconds).toBe(1700000000);
    expect(utc.isoUtc).toBe('2023-11-14T22:13:20.000Z');
    expect(utc.relative).toBe('just now');

    const withOffset = parseDateStringInput('2023-11-15T03:43:20+05:30', 1700000000_000);
    expect(withOffset.epochSeconds).toBe(1700000000);
    expect(withOffset.isoUtc).toBe('2023-11-14T22:13:20.000Z');

    expect(() => parseDateStringInput('   ')).toThrow('Enter an ISO / date string');
    expect(() => parseDateStringInput('definitely-not-a-date')).toThrow('Unrecognized date format');
  });

  it('TS-03: parses flexible numeric epoch and date string inputs', () => {
    expect(parseFlexibleDateOrEpoch('1700000000')).toBe(1700000000_000);
    expect(parseFlexibleDateOrEpoch('1700000000000')).toBe(1700000000_000);
    expect(parseFlexibleDateOrEpoch('-86400')).toBe(-86_400_000);
    expect(parseFlexibleDateOrEpoch('2023-11-14T22:13:20.000Z')).toBe(1700000000_000);
    expect(() => parseFlexibleDateOrEpoch('  ')).toThrow('Enter both T1 and T2 values');
  });

  it('TS-04: computes forward, reverse, same-instant, and mixed duration diffs', () => {
    const forward = computeDurationDiff('1700000000000', '1700090061250');
    expect(forward.direction).toBe('T2 is after T1');
    expect(forward.formatted).toBe('1d 1h 1m 1s 250ms');
    expect(forward.totalSeconds).toBe(90061);

    const reverse = computeDurationDiff('1700090061250', '1700000000000');
    expect(reverse.direction).toBe('T2 is before T1');
    expect(reverse.formatted).toBe('-1d 1h 1m 1s 250ms');
    expect(reverse.totalSeconds).toBe(-90061);

    const same = computeDurationDiff('1700000000', '1700000000');
    expect(same.direction).toBe('Same instant');
    expect(same.formatted).toBe('0s');
    expect(same.totalSeconds).toBe(0);

    const mixed = computeDurationDiff('1700000000', '2023-11-14T23:13:20.000Z');
    expect(mixed.direction).toBe('T2 is after T1');
    expect(mixed.formatted).toBe('1h 0m 0s');
    expect(mixed.totalSeconds).toBe(3600);
  });

  it('TS-05: formats epoch milliseconds as SQL UTC timestamp', () => {
    expect(toSqlTimestampUtc(1700000000_000)).toBe('2023-11-14 22:13:20.000');
  });

  it('TS-06: converts epoch milliseconds to .NET ticks', () => {
    expect(toDotNetTicks(0)).toBe('621355968000000000');
    expect(toDotNetTicks(1700000000_000)).toBe('638355968000000000');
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

  it('TS-13: formats relative time via Intl.RelativeTimeFormat with locale, fallback, and SSR safety', () => {
    const base = Date.UTC(2026, 5, 15, 12, 0, 0);

    // Preserve 'just now' for abs < 5s
    expect(formatRelativeTime(base, base, 'en')).toBe('just now');
    expect(formatRelativeTime(base - 4_000, base, 'en')).toBe('just now');
    expect(formatRelativeTime(base + 4_000, base, 'en')).toBe('just now');

    // English past/future seconds, minutes, hours, and numeric: 'auto' days
    expect(formatRelativeTime(base - 30_000, base, 'en')).toBe('30 seconds ago');
    expect(formatRelativeTime(base + 30_000, base, 'en')).toBe('in 30 seconds');
    expect(formatRelativeTime(base - 5 * 60_000, base, 'en')).toBe('5 minutes ago');
    expect(formatRelativeTime(base + 5 * 60_000, base, 'en')).toBe('in 5 minutes');
    expect(formatRelativeTime(base - 2 * 3_600_000, base, 'en')).toBe('2 hours ago');
    expect(formatRelativeTime(base + 2 * 3_600_000, base, 'en')).toBe('in 2 hours');
    expect(formatRelativeTime(base - 86_400_000, base, 'en')).toBe('yesterday');
    expect(formatRelativeTime(base + 86_400_000, base, 'en')).toBe('tomorrow');

    // Non-English locales
    expect(formatRelativeTime(base - 86_400_000, base, 'fr')).toBe('hier');
    expect(formatRelativeTime(base + 86_400_000, base, 'fr')).toBe('demain');
    expect(formatRelativeTime(base - 2 * 3_600_000, base, 'fr')).toBe('il y a 2 heures');
    expect(formatRelativeTime(base - 86_400_000, base, 'de')).toBe('gestern');

    // Invalid BCP-47 locale falls back safely to English
    expect(() => formatRelativeTime(base - 2 * 3_600_000, base, 'invalid_locale!!!')).not.toThrow();
    expect(formatRelativeTime(base - 2 * 3_600_000, base, 'invalid_locale!!!')).toBe('2 hours ago');

    // SSR-safe default when navigator is absent
    try {
      vi.stubGlobal('navigator', undefined);
      expect(formatRelativeTime(base - 2 * 3_600_000, base)).toBe('2 hours ago');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('TS-15: detects native Temporal safely, falls back cleanly, rejects malformed globals, and matches 2026 DST parity', () => {
    const hasRealTemporal = typeof (globalThis as Record<string, unknown>)['Temporal'] === 'object';
    const realSupport = detectTemporalSupport(globalThis);
    expect(isTemporalNative(globalThis)).toBe(hasRealTemporal);
    expect(realSupport.isNative).toBe(hasRealTemporal);
    expect(realSupport.label).toBe(hasRealTemporal ? 'Temporal' : 'Intl/Date');
    expect(temporalEngineLabel(globalThis)).toBe(hasRealTemporal ? 'Temporal' : 'Intl/Date');

    // Forced fallback when Temporal is absent
    const fallbackScope = {};
    expect(isTemporalNative(fallbackScope)).toBe(false);
    expect(detectTemporalSupport(fallbackScope)).toEqual({
      engine: 'intl-fallback',
      isNative: false,
      label: 'Intl/Date',
    });
    expect(Number.isFinite(nowEpochMs(fallbackScope))).toBe(true);

    // Malformed Temporal objects are rejected safely
    expect(getNativeTemporal({ Temporal: null })).toBeNull();
    expect(getNativeTemporal({ Temporal: {} })).toBeNull();
    expect(getNativeTemporal({ Temporal: { Now: { timeZoneId: () => 'UTC' }, Instant: { fromEpochMilliseconds: () => ({}) } } })).toBeNull();
    expect(getNativeTemporal({ Temporal: { Now: { instant: () => ({}), timeZoneId: () => 'UTC' }, Instant: {} } })).toBeNull();
    expect(isTemporalNative({ Temporal: { Now: { instant: () => ({}) } } })).toBe(false);

    // Mocked valid Temporal exercises native path
    const mockScope = {
      Temporal: {
        Now: {
          instant: () => ({
            epochMilliseconds: 1700000000123,
            toString: () => '2023-11-14T22:13:20.123Z',
            toZonedDateTimeISO: () => { throw new Error('unused'); },
          }),
          timeZoneId: () => 'UTC',
        },
        Instant: {
          fromEpochMilliseconds: (epochMs: number) => ({
            epochMilliseconds: epochMs,
            toString: () => 'mock',
            toZonedDateTimeISO: (zone: string) => ({
              year: 2026,
              month: 3,
              day: 8,
              hour: 12,
              minute: 0,
              second: 0,
              offset: zone === 'America/New_York' ? '-04:00' : '+00:00',
              offsetNanoseconds: zone === 'America/New_York' ? -240 * 60_000_000_000 : 0,
              hoursInDay: zone === 'America/New_York' ? 23 : 24,
              toString: () => 'mock-zdt',
            }),
          }),
        },
      },
    };
    expect(isTemporalNative(mockScope)).toBe(true);
    expect(temporalEngineLabel(mockScope)).toBe('Temporal');
    expect(nowEpochMs(mockScope)).toBe(1700000000123);
    expect(getZoneOffsetMinutes(Date.UTC(2026, 2, 8, 12), 'America/New_York', mockScope)).toBe(-240);
    expect(getZoneDayLengthHours(Date.UTC(2026, 2, 8, 12), 'America/New_York', mockScope)).toBe(23);

    // Offset and day-length parity across normal dates and 2026 DST transitions
    const samples: { epoch: number; zone: string; expectedDayHours: number; expectedOffsetMin: number }[] = [
      { epoch: Date.UTC(2026, 5, 15, 12), zone: 'America/New_York', expectedDayHours: 24, expectedOffsetMin: -240 },
      { epoch: Date.UTC(2026, 2, 8, 12), zone: 'America/New_York', expectedDayHours: 23, expectedOffsetMin: -240 },
      { epoch: Date.UTC(2026, 10, 1, 12), zone: 'America/New_York', expectedDayHours: 25, expectedOffsetMin: -300 },
      { epoch: Date.UTC(2026, 5, 15, 12), zone: 'Europe/London', expectedDayHours: 24, expectedOffsetMin: 60 },
      { epoch: Date.UTC(2026, 2, 29, 12), zone: 'Europe/London', expectedDayHours: 23, expectedOffsetMin: 60 },
      { epoch: Date.UTC(2026, 9, 25, 12), zone: 'Europe/London', expectedDayHours: 25, expectedOffsetMin: 0 },
    ];
    for (const sample of samples) {
      expect(getZoneDayLengthHours(sample.epoch, sample.zone, fallbackScope)).toBe(sample.expectedDayHours);
      expect(getZoneOffsetMinutes(sample.epoch, sample.zone, fallbackScope)).toBe(sample.expectedOffsetMin);
      if (hasRealTemporal) {
        expect(getZoneDayLengthHours(sample.epoch, sample.zone, globalThis)).toBe(
          getZoneDayLengthHours(sample.epoch, sample.zone, fallbackScope),
        );
        expect(getZoneOffsetMinutes(sample.epoch, sample.zone, globalThis)).toBe(
          getZoneOffsetMinutes(sample.epoch, sample.zone, fallbackScope),
        );
      }
    }
  });

  it('TS-12 / D-06: handles 2026 NY and London DST transitions, Europe/London oscillation fix, hemisphere DST, and minute status', () => {
    const fallbackScope = {};

    // America/New_York spring-forward: 2026-03-08 (23h day; 02:30 skipped → 03:30 EDT = 07:30Z)
    const nySpringNoon = Date.parse('2026-03-08T12:00:00.000Z');
    const nySpringInfo = detectZoneDstInfo(nySpringNoon, 'America/New_York', fallbackScope);
    expect(nySpringInfo.dayLengthHours).toBe(23);
    expect(nySpringInfo.transitionToday).toBe('spring-forward');
    expect(nySpringInfo.isDstActive).toBe(true);
    expect(nySpringInfo.badge?.kind).toBe('spring-forward');
    expect(nySpringInfo.badge?.label).toBe('DST +1h');
    const nySkipped = resolveZonedWallTimeInstant(2026, 3, 8, 2, 'America/New_York', 30);
    expect(nySkipped).toBe(Date.parse('2026-03-08T07:30:00.000Z'));
    expect(detectMinuteDstStatus(nySkipped, 'America/New_York', 2, 30, fallbackScope)).toBe('skipped');
    expect(detectMinuteDstStatus(nySkipped, 'America/New_York', 3, 30, fallbackScope)).toBe('normal');

    // America/New_York fall-back: 2026-11-01 (25h day; 01:30 ambiguous → 01:30 EDT = 05:30Z first occurrence)
    const nyFallNoon = Date.parse('2026-11-01T12:00:00.000Z');
    const nyFallInfo = detectZoneDstInfo(nyFallNoon, 'America/New_York', fallbackScope);
    expect(nyFallInfo.dayLengthHours).toBe(25);
    expect(nyFallInfo.transitionToday).toBe('fall-back');
    expect(nyFallInfo.isDstActive).toBe(false);
    expect(nyFallInfo.badge?.kind).toBe('fall-back');
    expect(nyFallInfo.badge?.label).toBe('DST -1h');
    const nyAmbiguous = resolveZonedWallTimeInstant(2026, 11, 1, 1, 'America/New_York', 30);
    expect(nyAmbiguous).toBe(Date.parse('2026-11-01T05:30:00.000Z'));
    expect(detectMinuteDstStatus(nyAmbiguous, 'America/New_York', 1, 30, fallbackScope)).toBe('ambiguous');

    // Europe/London spring-forward: 2026-03-29 (23h day; 01:30 oscillation resolves forward to 02:30 BST = 01:30Z)
    const londonSpringNoon = Date.parse('2026-03-29T12:00:00.000Z');
    const londonSpringInfo = detectZoneDstInfo(londonSpringNoon, 'Europe/London', fallbackScope);
    expect(londonSpringInfo.dayLengthHours).toBe(23);
    expect(londonSpringInfo.transitionToday).toBe('spring-forward');
    expect(londonSpringInfo.isDstActive).toBe(true);
    expect(londonSpringInfo.badge?.kind).toBe('spring-forward');
    expect(londonSpringInfo.badge?.label).toBe('DST +1h');
    const londonSkipped = resolveZonedWallTimeInstant(2026, 3, 29, 1, 'Europe/London', 30);
    expect(londonSkipped).toBe(Date.parse('2026-03-29T01:30:00.000Z'));
    expect(detectMinuteDstStatus(londonSkipped, 'Europe/London', 1, 30, fallbackScope)).toBe('skipped');

    // Europe/London fall-back: 2026-10-25 (25h day; 01:30 resolves to 01:30 GMT = 01:30Z)
    const londonFallNoon = Date.parse('2026-10-25T12:00:00.000Z');
    const londonFallInfo = detectZoneDstInfo(londonFallNoon, 'Europe/London', fallbackScope);
    expect(londonFallInfo.dayLengthHours).toBe(25);
    expect(londonFallInfo.transitionToday).toBe('fall-back');
    expect(londonFallInfo.isDstActive).toBe(false);
    expect(londonFallInfo.badge?.kind).toBe('fall-back');
    expect(londonFallInfo.badge?.label).toBe('DST -1h');
    const londonAmbiguous = resolveZonedWallTimeInstant(2026, 10, 25, 1, 'Europe/London', 30);
    expect(londonAmbiguous).toBe(Date.parse('2026-10-25T01:30:00.000Z'));
    expect(detectMinuteDstStatus(londonAmbiguous, 'Europe/London', 1, 30, fallbackScope)).toBe('ambiguous');

    // Non-transition winter/summer days across Northern & Southern hemispheres
    const janNoon = Date.parse('2026-01-15T12:00:00.000Z');
    const julNoon = Date.parse('2026-07-15T12:00:00.000Z');
    for (const zone of ['America/New_York', 'Europe/London']) {
      const winter = detectZoneDstInfo(janNoon, zone, fallbackScope);
      const summer = detectZoneDstInfo(julNoon, zone, fallbackScope);
      expect(winter).toEqual({ isDstActive: false, transitionToday: null, dayLengthHours: 24, badge: null });
      expect(summer).toEqual({ isDstActive: true, transitionToday: null, dayLengthHours: 24, badge: null });
    }
    expect(detectZoneDstInfo(janNoon, 'Australia/Sydney', fallbackScope).isDstActive).toBe(true);
    expect(detectZoneDstInfo(julNoon, 'Australia/Sydney', fallbackScope).isDstActive).toBe(false);
    expect(detectZoneDstInfo(janNoon, 'UTC', fallbackScope).isDstActive).toBe(false);
    expect(detectZoneDstInfo(julNoon, 'Asia/Tokyo', fallbackScope).isDstActive).toBe(false);
    expect(detectMinuteDstStatus(Date.parse('2026-01-15T15:00:00.000Z'), 'America/New_York', 10, 0, fallbackScope)).toBe('normal');
  });

  it('TS-14 / D-07: merges segments and computes accurate standard, night-shift, non-standard, and 23h/25h DST overlap labels', () => {
    // Segment merging & non-double-counted overlap hours
    expect(mergeSegments([])).toEqual([]);
    expect(mergeSegments([{ start: 2, end: 6 }, { start: 4, end: 8 }])).toEqual([{ start: 2, end: 8 }]);
    expect(mergeSegments([{ start: 0, end: 4 }, { start: 4, end: 8 }])).toEqual([{ start: 0, end: 8 }]);
    expect(mergeSegments([{ start: 22, end: 24 }, { start: 0, end: 6 }])).toEqual([
      { start: 0, end: 6 },
      { start: 22, end: 24 },
    ]);
    expect(computeOverlapHours([{ start: 2, end: 6 }, { start: 4, end: 8 }])).toBe(6);

    // Standard workday (09:00–17:00, 8h nominal)
    expect(computeBusinessOverlapSummary(true, [{ start: 9, end: 17 }], 8).label).toBe('Your local workday');
    const none = computeBusinessOverlapSummary(false, [], 8);
    expect(none).toMatchObject({ overlapHours: 0, overlapPct: 0, shortLabel: 'No overlap', label: 'No shared work hours' });
    const partial = computeBusinessOverlapSummary(false, [{ start: 9, end: 13 }], 8);
    expect(partial).toMatchObject({ overlapHours: 4, overlapPct: 50, shortLabel: '4h overlap', label: '4h shared workday overlap (50%)' });
    const full = computeBusinessOverlapSummary(false, [{ start: 9, end: 17 }], 8);
    expect(full).toMatchObject({ overlapHours: 8, overlapPct: 100, shortLabel: '8h overlap', label: 'Full workday overlap · 8h' });

    // Midnight-crossing night shift (22:00–06:00) on standard day across UTC and America/New_York
    const utcNightStart = resolveZonedWallTimeInstant(2026, 1, 15, 22, 'UTC', 0);
    const utcNightEnd = resolveZonedWallTimeInstant(2026, 1, 16, 6, 'UTC', 0);
    const nyNightStart = resolveZonedWallTimeInstant(2026, 1, 15, 22, 'America/New_York', 0);
    const nyNightEnd = resolveZonedWallTimeInstant(2026, 1, 16, 6, 'America/New_York', 0);
    expect((utcNightEnd - utcNightStart) / 3_600_000).toBe(8);
    expect((nyNightEnd - nyNightStart) / 3_600_000).toBe(8);
    const nightOverlapHours = Math.max(0, Math.min(utcNightEnd, nyNightEnd) - Math.max(utcNightStart, nyNightStart)) / 3_600_000;
    expect(nightOverlapHours).toBe(3);

    // Non-standard workweek inclusion/exclusion checks (Sun-Thu vs 7-day)
    const sunThu = [0, 1, 2, 3, 4];
    const sevenDay = [0, 1, 2, 3, 4, 5, 6];
    const sundayDay = new Date(Date.UTC(2026, 0, 18)).getUTCDay();
    const fridayDay = new Date(Date.UTC(2026, 0, 16)).getUTCDay();
    expect(sunThu.includes(sundayDay)).toBe(true);
    expect(sunThu.includes(fridayDay)).toBe(false);
    expect(sevenDay.includes(sundayDay) && sevenDay.includes(fridayDay)).toBe(true);

    // DST-length night shifts: America/New_York 22:00–06:00 on spring-forward (7h) & fall-back (9h)
    const nySpringStart = resolveZonedWallTimeInstant(2026, 3, 7, 22, 'America/New_York', 0);
    const nySpringEnd = resolveZonedWallTimeInstant(2026, 3, 8, 6, 'America/New_York', 0);
    const nySpringHours = (nySpringEnd - nySpringStart) / 3_600_000;
    expect(nySpringHours).toBe(7);
    const springSummary = computeBusinessOverlapSummary(false, [{ start: 0, end: nySpringHours }], 8);
    expect(springSummary.overlapPct).toBe(88);
    expect(springSummary.label).toBe('7h shared workday overlap (88%)');

    const nyFallStart = resolveZonedWallTimeInstant(2026, 10, 31, 22, 'America/New_York', 0);
    const nyFallEnd = resolveZonedWallTimeInstant(2026, 11, 1, 6, 'America/New_York', 0);
    const nyFallHours = (nyFallEnd - nyFallStart) / 3_600_000;
    expect(nyFallHours).toBe(9);
    const fallSummary = computeBusinessOverlapSummary(false, [{ start: 0, end: nyFallHours }], 8);
    expect(fallSummary.overlapPct).toBe(100);
    expect(fallSummary.label).toBe('Full workday overlap · 9h (DST day)');
  });
});
