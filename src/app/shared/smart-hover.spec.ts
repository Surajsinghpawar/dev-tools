import {
  decodeUlidTimestampMs,
  decodeUuidV7TimestampMs,
  extractTokenAndKeyAtOffset,
  formatDurationMs,
  inspectHoverToken,
} from './smart-hover.util';

describe('smart-hover.util', () => {
  const fixedNow = 1_765_000_000_000; // fixed baseline

  it('decodes 10-digit seconds, fractional seconds, 13-digit ms, 16-digit us, and 19-digit ns timestamps', () => {
    const secInfo = inspectHoverToken('1765000000', '', fixedNow);
    expect(secInfo?.kind).toBe('timestamp');
    expect(secInfo?.badge).toBe('Epoch · sec');
    expect(secInfo?.secondary).toContain('2025-12-06');

    const floatSecInfo = inspectHoverToken('1765000000.25', '', fixedNow);
    expect(floatSecInfo?.kind).toBe('timestamp');
    expect(floatSecInfo?.badge).toBe('Epoch · sec');

    const msInfo = inspectHoverToken('1765000000000', '', fixedNow);
    expect(msInfo?.kind).toBe('timestamp');
    expect(msInfo?.badge).toBe('Epoch · ms');

    const usInfo = inspectHoverToken('1765000000000000', '', fixedNow);
    expect(usInfo?.kind).toBe('timestamp');
    expect(usInfo?.badge).toBe('Epoch · µs');

    const nsInfo = inspectHoverToken('1765000000000000000', '', fixedNow);
    expect(nsInfo?.kind).toBe('timestamp');
    expect(nsInfo?.badge).toBe('Epoch · ns');
  });

  it('ignores ordinary integers, ports, and phone numbers without timestamp/duration context', () => {
    expect(inspectHoverToken('42')).toBeNull();
    expect(inspectHoverToken('8080')).toBeNull();
    expect(inspectHoverToken('8005551234')).toBeNull();
  });

  it('decodes durations and byte sizes when preceded by matching field keys', () => {
    const ttl = inspectHoverToken('3665', 'ttl');
    expect(ttl?.kind).toBe('duration');
    expect(ttl?.primary).toBe('1h 1m 5s');

    const ms = inspectHoverToken('2500', 'timeoutMs');
    expect(ms?.kind).toBe('duration');
    expect(ms?.primary).toBe('2.5 s');

    const bytes = inspectHoverToken('1048576', 'contentLength');
    expect(bytes?.kind).toBe('bytes');
    expect(bytes?.primary).toBe('1.00 MB');

    expect(formatDurationMs(90_061_000)).toBe('1d 1h 1m');
  });

  it('decodes ULID and UUID v7 timestamps and hex colors', () => {
    // Valid ULID starting with 01... (epoch ms around 2024+)
    const ulid = '01J4E3Z8K0ABCDEFGHJKMNPQRS';
    expect(decodeUlidTimestampMs(ulid)).not.toBeNull();
    expect(inspectHoverToken(ulid)?.kind).toBe('ulid');

    const v7 = '01939e14-2c10-7abc-8def-1234567890ab';
    expect(decodeUuidV7TimestampMs(v7)).not.toBeNull();
    expect(inspectHoverToken(v7)?.kind).toBe('uuidv7');

    const hex = inspectHoverToken('#6366f1');
    expect(hex?.kind).toBe('color');
    expect(hex?.primary).toBe('rgb(99, 102, 241)');
  });

  it('extracts tokens and preceding keys accurately from JSON or property lines', () => {
    const line = '  "createdAt": 1765000000,';
    const hit = extractTokenAndKeyAtOffset(line, 18);
    expect(hit).toEqual({ token: '1765000000', contextKey: 'createdAt' });

    const propLine = 'spring.datasource.hikari.connection-timeout=5000';
    const propHit = extractTokenAndKeyAtOffset(propLine, 46);
    expect(propHit).toEqual({ token: '5000', contextKey: 'spring.datasource.hikari.connection-timeout' });
  });

  i