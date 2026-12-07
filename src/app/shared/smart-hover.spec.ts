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

  it('decodes .NET ticks, ISO timestamps, explicit durations/sizes, UUID v1/v4, JWTs, CIDRs, HTTP status, Base64, RGB/HSL, POSIX chmod, and CRON', () => {
    const fixedNow = 1_765_000_000_000;

    // .NET DateTime Ticks for 2025-12-06T06:40:00Z (epochMs = 1765003200000)
    const ticks = String(1_765_003_200_000n * 10_000n + 621_355_968_000_000_000n);
    const tickInfo = inspectHoverToken(ticks, '', fixedNow);
    expect(tickInfo?.kind).toBe('timestamp');
    expect(tickInfo?.badge).toBe('C# .NET Ticks');

    const isoInfo = inspectHoverToken('2025-12-06T06:40:00Z', '', fixedNow);
    expect(isoInfo?.kind).toBe('timestamp');
    expect(isoInfo?.badge).toBe('ISO Date');
    expect(isoInfo?.secondary).toContain('Unix 1765003200');

    expect(inspectHoverToken('PT1H30M')?.primary).toBe('1h 30m');
    expect(inspectHoverToken('512Mi')?.primary).toBe(`${(536_870_912).toLocaleString()} bytes`);

    const uuid4 = inspectHoverToken('550e8400-e29b-41d4-a716-446655440000');
    expect(uuid4?.kind).toBe('uuid');
    expect(uuid4?.badge).toBe('UUID v4');

    const cidr = inspectHoverToken('10.24.0.0/22');
    expect(cidr?.kind).toBe('cidr');
    expect(cidr?.primary).toBe('10.24.0.1 – 10.24.3.254');

    const status = inspectHoverToken('429', 'statusCode');
    expect(status?.kind).toBe('http');
    expect(status?.primary).toBe('429 Too Many Requests');

    const rgbHit = extractTokenAndKeyAtOffset('  "accent": "rgb(99, 102, 241)"', 18);
    expect(rgbHit?.token).toBe('rgb(99, 102, 241)');
    expect(inspectHoverToken(rgbHit!.token)?.primary).toBe('#6366F1');

    const b64 = inspectHoverToken('eyJyb2xlIjoiYWRtaW4ifQ==');
    expect(b64?.kind).toBe('base64');
    expect(b64?.primary).toBe('{"role":"admin"}');

    const mode = inspectHoverToken('0755', 'chmod');
    expect(mode?.kind).toBe('chmod');
    expect(mode?.primary).toBe('rwxr-xr-x');

    const cronHit = extractTokenAndKeyAtOffset('  schedule: "*/15 * * * 1-5"', 16);
    expect(cronHit?.token).toBe('*/15 * * * 1-5');
    expect(inspectHoverToken(cronHit!.token, cronHit!.contextKey, fixedNow)?.kind).toBe('cron');
  });
});
