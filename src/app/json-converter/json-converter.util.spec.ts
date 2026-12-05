import { describe, expect, it } from 'vitest';
import {
  computeEditorMetrics,
  convertJsonKeys,
  KeyConverterOptions,
  parseIgnoreList,
  parseJsonWithLocation,
  transformKey,
} from './json-converter.util';
import { WORKER_THRESHOLD_CHARS, runConversionAsync } from './json-converter-worker';
import { evaluateContrast } from '../color-contrast/color-contrast.util';

const DEFAULT_OPTS: KeyConverterOptions = {
  caseMode: 'pascal',
  deep: true,
  acronymMode: 'preserve',
  ignoreKeys: [],
};

describe('Key Converter utilities', () => {
  it('supports all 8 case modes including kebab, Train, dot, and Title Case', () => {
    expect(transformKey('first_name', 'pascal', 'normalize')).toBe('FirstName');
    expect(transformKey('first_name', 'camel', 'normalize')).toBe('firstName');
    expect(transformKey('FirstName', 'snake', 'normalize')).toBe('first_name');
    expect(transformKey('firstName', 'upper_snake', 'normalize')).toBe('FIRST_NAME');
    expect(transformKey('first_name', 'kebab', 'normalize')).toBe('first-name');
    expect(transformKey('first_name', 'train', 'normalize')).toBe('First-Name');
    expect(transformKey('firstName', 'dot', 'normalize')).toBe('first.name');
    expect(transformKey('first_name', 'title', 'normalize')).toBe('First Name');
  });

  it('handles acronyms in both preserve (UserID/apiURL) and normalize (UserId/ApiUrl) modes', () => {
    expect(transformKey('user_id', 'pascal', 'preserve')).toBe('UserID');
    expect(transformKey('user_id', 'pascal', 'normalize')).toBe('UserId');
    expect(transformKey('api_url', 'camel', 'preserve')).toBe('apiURL');
    expect(transformKey('api_url', 'camel', 'normalize')).toBe('apiUrl');
    expect(transformKey('XMLParser', 'pascal', 'preserve')).toBe('XMLParser');
    expect(transformKey('XMLParser', 'pascal', 'normalize')).toBe('XmlParser');
    // All-caps screaming snake words like MAX_RETRIES still normalize cleanly
    expect(transformKey('MAX_RETRIES', 'pascal', 'preserve')).toBe('MaxRetries');
  });

  it('detects key collisions accurately instead of hiding overwrites', () => {
    const res = convertJsonKeys(
      { user_id: 1, userId: 2, nested: { api_key: 'a', ApiKey: 'b' } },
      { ...DEFAULT_OPTS, caseMode: 'pascal', acronymMode: 'normalize' }
    );
    expect(res.collisions).toEqual([
      { path: '$.nested', targetKey: 'ApiKey', sourceKeys: ['api_key', 'ApiKey'] },
      { path: '$', targetKey: 'UserId', sourceKeys: ['user_id', 'userId'] },
    ]);
  });

  it('supports top-level only mode, ignore-list, root arrays, and renamed key flags', () => {
    const input = [
      { _id: 'k1', user_id: 42, FirstName: 'Ada', nested_obj: { sub_key: true } },
    ];
    const ignoreKeys = parseIgnoreList('_id, __v');
    const shallow = convertJsonKeys(input, {
      caseMode: 'camel',
      deep: false,
      acronymMode: 'preserve',
      ignoreKeys,
    });

    expect(shallow.converted).toEqual([
      { _id: 'k1', userID: 42, firstName: 'Ada', nestedObj: { sub_key: true } },
    ]);
    expect(shallow.ignoredCount).toBe(1);
    expect(shallow.renamedCount).toBe(3);
    expect(shallow.renamedKeyFlags).toEqual([false, true, true, true, false]);
  });

  it('parses JSON errors with line and column info and computes accurate editor metrics', () => {
    const bad = '{\n  "ok": true,\n  "bad": ,\n}';
    const err = parseJsonWithLocation(bad);
    expect(err.ok).toBe(false);
    if (!err.ok) {
      expect(err.line).toBeGreaterThanOrEqual(1);
      expect(err.column).toBeGreaterThanOrEqual(1);
      expect(err.message.length).toBeGreaterThan(3);
    }

    const metrics = computeEditorMetrics('{\n  "a": "é"\n}');
    expect(metrics.lines).toBe(3);
    expect(metrics.chars).toBe(14);
    expect(metrics.bytes).toBe(15); // UTF-8 'é' is 2 bytes
  });

  it('handles large root arrays via runConversionAsync fallback cleanly', async () => {
    const items = Array.from({ length: 2000 }, (_, idx) => ({
      user_id: idx,
      first_name: `User${idx}`,
    }));
    const raw = JSON.stringify(items);
    expect(raw.length).toBeGreaterThan(WORKER_THRESHOLD_CHARS);

    const res = await runConversionAsync(raw, items, { ...DEFAULT_OPTS, caseMode: 'kebab' });
    expect(res.renamedCount).toBe(4000);
    expect(res.collisions).toEqual([]);
    expect((res.converted as Record<string, unknown>[])[0]).toEqual({
      'user-id': 0,
      'first-name': 'User0',
    });
  });

  it('passes WCAG AA contrast (>= 4.5:1) on secondary text and placeholders in dark & light themes', () => {
    // Dark theme muted text (#b0bcd6) on dark card (#14192a) and placeholder (#94a2c4) on code bg (#090c18)
    expect(evaluateContrast('#b0bcd6', '#14192a').ratio).toBeGreaterThanOrEqual(4.5);
    expect(evaluateContrast('#94a2c4', '#090c18').ratio).toBeGreaterThanOrEqual(4.5);
    expect(evaluateContrast('#9aa7c7', '#0e1222').ratio).toBeGreaterThanOrEqual(4.5);
    // Light theme muted text (#475569) on white card (#ffffff) and code placeholder (#94a3b8) on dark code bg (#131726)
    expect(evaluateContrast('#475569', '#ffffff').ratio).toBeGreaterThanOrEqual(4.5);
    expect(evaluateContrast('#94a3b8', '#131726').ratio).toBeGreaterThanOrEqual(4.5);
  });
});
