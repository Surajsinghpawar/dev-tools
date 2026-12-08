import { describe, expect, it } from 'vitest';
import { detectApiInputKind, generateApiCode } from './api-client/api-client.util';
import { buildSamplePemCertificate, computeDerThumbprints, parseCertificateOrJwk } from './cert-decoder/cert-decoder.util';
import { evaluateContrast, formatColorFormats, parseColor, suggestContrastForeground } from './color-contrast/color-contrast.util';
import { convertConfig } from './config-env/config-env.util';
import {
  decodeBase64,
  decodeHex,
  decodeHtmlEntities,
  decodeUnicodeEscapes,
  encodeBase64,
  encodeHex,
  encodeHtmlEntities,
  encodeUnicodeEscapes,
} from './encode-hub/codecs.util';
import { generateCSharp, generateTypeScript } from './json-models/models-gen.util';
import { validateAgainstSchema } from './json-schema/json-schema.util';
import { evaluateJsonPath } from './jsonpath/jsonpath.util';
import { createSampleJwt, signJwtHmac, verifyJwtToken } from './jwt/jwt.util';
import { generateMockDataset } from './mock-data/mock-data.util';
import { formatJsonError, parseJsonWithLocation, repairRelaxedJson, sortKeysDeep } from './shared/text-metrics.util';

describe('Core *.util.ts Coverage Suite', () => {
  it('jwt.util signs HS256 JWTs and verifies valid/invalid secrets accurately', async () => {
    const sample = createSampleJwt();
    expect(sample.split('.').length).toBe(3);

    const headerB64 = btoa(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const payloadB64 = btoa(JSON.stringify({ sub: '42', role: 'admin' })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const sig = await signJwtHmac(`${headerB64}.${payloadB64}`, 'super-secret-key', 'HS256');
    const token = `${headerB64}.${payloadB64}.${sig}`;

    expect(await verifyJwtToken(token, 'super-secret-key')).toBe('valid');
    expect(await verifyJwtToken(token, 'wrong-secret')).toBe('invalid');
  });

  it('cert-decoder.util parses sample X.509 PEM certificates and computes SHA-256 thumbprint', async () => {
    const pem = buildSamplePemCertificate();
    const parsed = parseCertificateOrJwk(pem);
    expect(parsed.subject.length).toBeGreaterThan(0);
    expect(parsed.serialNumber).toBeTruthy();

    if (parsed.derBytes) {
      const thumbs = await computeDerThumbprints(parsed.derBytes);
      expect(thumbs.sha256.length).toBeGreaterThan(20);
    }
  });

  it('color-contrast.util computes WCAG contrast ratios and accessible color suggestions', () => {
    const fg = parseColor('#1e293b')!;
    expect(fg.r).toBe(30);
    expect(formatColorFormats(fg).hex.toLowerCase()).toBe('#1e293b');

    const contrast = evaluateContrast('#0f172a', '#ffffff');
    expect(contrast.aaNormal).toBe(true);
    expect(contrast.aaaNormal).toBe(true);
    expect(contrast.ratio).toBeGreaterThan(10);

    const low = evaluateContrast('#cbd5e1', '#ffffff');
    expect(low.aaNormal).toBe(false);
    const fixedFg = suggestContrastForeground('#cbd5e1', '#ffffff', 4.5);
    expect(fixedFg).toBeTruthy();
    if (fixedFg) {
      expect(evaluateContrast(fixedFg, '#ffffff').aaNormal).toBe(true);
    }
  });

  it('encode-hub/codecs.util round-trips Base64, URL-safe Base64, HTML entities, Hex, and Unicode escapes', () => {
    const sample = 'Hello <Dev Tools> & Café € 🚀';
    const b64 = encodeBase64(sample, false);
    expect(decodeBase64(b64)).toBe(sample);
    const b64Url = encodeBase64(sample, true);
    expect(b64Url).not.toContain('+');
    expect(decodeBase64(b64Url)).toBe(sample);

    const html = encodeHtmlEntities('<script>"alert"</script>');
    expect(decodeHtmlEntities(html)).toBe('<script>"alert"</script>');

    const hex = encodeHex('ABC', true, true);
    expect(hex).toBe('41 42 43');
    expect(decodeHex(hex)).toBe('ABC');

    const uni = encodeUnicodeEscapes('Hi 🚀', false);
    expect(decodeUnicodeEscapes(uni)).toBe('Hi 🚀');
  });

  it('jsonpath.util evaluates filters, wildcards, recursive descent, and slices', () => {
    const data = {
      store: {
        books: [
          { title: 'Clean Code', price: 30, inStock: true },
          { title: 'DDD', price: 50, inStock: false },
          { title: 'Refactoring', price: 42, inStock: true },
        ],
      },
    };
    const inStock = evaluateJsonPath(data, '$.store.books[?(@.inStock == true)].title');
    expect(inStock.values).toEqual(['Clean Code', 'Refactoring']);
    expect(inStock.paths).toEqual(['$.store.books[0].title', '$.store.books[2].title']);

    const allPrices = evaluateJsonPath(data, '$..price');
    expect(allPrices.values).toEqual([30, 50, 42]);
  });

  it('mock-data.util and models-gen.util generate typed outputs and seeded rows consistently', () => {
    const jsonSrc = JSON.stringify({ id: 1, email: 'ada@example.com', active: true });
    const mockSql = generateMockDataset(jsonSrc, 3, 'sql', 'users', 'UserDto', 7);
    expect(mockSql.rowCount).toBe(3);
    expect(mockSql.output).toContain('INSERT INTO users');

    const ts = generateTypeScript({ userId: 1, roles: ['admin'], profile: { verified: true } }, 'Account');
    expect(ts).toContain('export interface Account');
    expect(ts).toContain('userId: number;');

    const cs = generateCSharp({ userId: 1, fullName: 'Ada' }, 'Account', 'App.Models', { useRecord: true });
    expect(cs).toContain('namespace App.Models');
    expect(cs).toContain('Account');
  });

  it('api-client.util and config-env.util handle cURL/OpenAPI codegen and config translation with masking', () => {
    const curl = `curl -X POST 'https://api.example.com/v1/users' -H 'Content-Type: application/json' -d '{"name":"Ada"}'`;
    expect(detectApiInputKind(curl)).toBe('curl');
    const fetchCode = generateApiCode(curl, 'curl', 'fetch');
    expect(fetchCode.code).toContain('fetch(');
    expect(fetchCode.code).toContain('POST');

    const cfgJson = JSON.stringify({ Server: { Port: 8080 }, Auth: { ApiKey: 'secret123' } });
    const envOut = convertConfig(cfgJson, 'json', 'env-docker', { maskSecrets: true });
    expect(envOut).toContain('SERVER_PORT=8080');
    expect(envOut).not.toContain('secret123');
    const dotnetEnvOut = convertConfig(cfgJson, 'json', 'env-dotnet', { maskSecrets: true });
    expect(dotnetEnvOut).toContain('Server__Port=8080');
  });

  it('text-metrics.util & json-schema.util report exact parse locations and schema validation errors', () => {
    const badJson = '{\n  "ok": true,\n  "broken": \n}';
    const errRes = parseJsonWithLocation(badJson);
    expect(errRes.ok).toBe(false);
    if (!errRes.ok) {
      expect(errRes.line).toBeGreaterThanOrEqual(3);
      expect(formatJsonError(errRes)).toContain('Ln');
    }

    const repaired = repairRelaxedJson("{ name: 'Ada', tags: ['a', 'b',], }");
    expect(JSON.parse(repaired)).toEqual({ name: 'Ada', tags: ['a', 'b'] });
    expect(Object.keys(sortKeysDeep({ z: 1, a: 2 }) as Record<string, unknown>)).toEqual(['a', 'z']);

    const schemaErrs = validateAgainstSchema({ age: -5 }, {
      type: 'object',
      required: ['id', 'age'],
      properties: { id: { type: 'string' }, age: { type: 'integer', minimum: 0 } },
    });
    expect(schemaErrs.length).toBeGreaterThanOrEqual(2);
  });
});
