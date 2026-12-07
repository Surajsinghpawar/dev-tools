import { inferJsonSchema, validateAgainstSchema } from './json-schema/json-schema.util';
import { toBase64Url, toBase64UrlJson, verifyJwtToken } from './jwt/jwt.util';
import { generateUuidV5, generateUuidV7, UUID_NAMESPACES } from './uuid-generator/uuid-generator.util';
import { processLogOrString } from './dotnet-tools/log-unescape/log-unescape.util';
import { parseCronExpression } from './dotnet-tools/cron-tool/cron.util';
import { detectApiInputKind, generateApiCode } from './api-client/api-client.util';
import { convertConfig } from './config-env/config-env.util';
import { ddlToModel } from './sql-tools/sql-ddl-model/sql-ddl-model.util';
import { normalizeToolPath } from './shared/favorites';
import { TOOL_CATALOG, TOOL_CATEGORY_GROUPS } from './shared/tool-catalog';

describe('Upgraded Core Tools', () => {
  it('validates $ref, format, uniqueItems, additionalProperties and infers schemas', () => {
    const schema = {
      $defs: { Email: { type: 'string', format: 'email' } },
      type: 'object',
      additionalProperties: false,
      required: ['email', 'tags'],
      properties: {
        email: { $ref: '#/$defs/Email' },
        tags: { type: 'array', minItems: 1, uniqueItems: true, items: { type: 'string' } },
      },
    };

    expect(validateAgainstSchema({ email: 'ada@dev.io', tags: ['a', 'b'] }, schema)).toEqual([]);
    const errs = validateAgainstSchema({ email: 'bad', tags: ['x', 'x'], extra: 1 }, schema);
    expect(errs.length).toBe(3);

    const inferred = inferJsonSchema({ id: '550e8400-e29b-41d4-a716-446655440000', email: 'a@b.io' });
    expect((inferred['properties'] as any).id.format).toBe('uuid');
    expect((inferred['properties'] as any).email.format).toBe('email');
  });

  it('verifies RS256 JWK signatures via Web Crypto', async () => {
    const kp = await crypto.subtle.generateKey(
      {
        name: 'RSASSA-PKCS1-v1_5',
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: 'SHA-256',
      },
      true,
      ['sign', 'verify']
    );
    const header = toBase64UrlJson({ alg: 'RS256', typ: 'JWT', kid: 'k1' });
    const payload = toBase64UrlJson({ sub: '42', iat: 1765000000 });
    const signingInput = `${header}.${payload}`;
    const sigBuf = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', kp.privateKey, new TextEncoder().encode(signingInput));
    const jwt = `${signingInput}.${toBase64Url(new Uint8Array(sigBuf))}`;

    const pubJwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
    const jwks = JSON.stringify({ keys: [{ ...pubJwk, kid: 'k1' }] });
    expect(await verifyJwtToken(jwt, jwks)).toBe('valid');
    expect(await verifyJwtToken(jwt + 'tamper', jwks)).toBe('invalid');
  });

  it('generates RFC 9562 UUID v7 and deterministic UUID v5', async () => {
    const v7 = generateUuidV7(1765000000000);
    expect(v7).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

    const a = await generateUuidV5(UUID_NAMESPACES['DNS'], 'example.org');
    const b = await generateUuidV5(UUID_NAMESPACES['DNS'], 'example.org');
    expect(a).toBe(b);
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-5[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });

  it('folds repetitive Spring/JDK stack frames when enabled and parses Spring @Scheduled macros', () => {
    const trace = [
      'java.lang.RuntimeException: boom',
      '\tat com.acme.OrderService.save(OrderService.java:12)',
      '\tat org.springframework.aop.Proxy.invoke(Proxy.java:10)',
      '\tat jdk.internal.reflect.Accessor.invoke(Accessor.java:20)',
      '\tat com.acme.Controller.post(Controller.java:44)',
    ].join('\n');
    const folded = processLogOrString(trace, 'unescape', { collapseFrameworkFrames: true });
    expect(folded.collapsedCount).toBe(2);
    expect(folded.output).toContain('2 framework / JDK frames folded');

    expect(parseCronExpression('@hourly').summary).toBeTruthy();
    expect(parseCronExpression('0 0 9 ? * MON-FRI').dialect).toBe('ncrontab6');
  });

  it('supports merged api-client, config-env, DDL Java JPA, aliases, and deduplicated tool catalog', () => {
    expect(detectApiInputKind('curl -X GET https://api.dev/items')).toBe('curl');
    expect(detectApiInputKind('openapi: 3.0.0\npaths: {}')).toBe('openapi');

    const oa = 'openapi: 3.0.0\nservers:\n  - url: https://api.dev\npaths:\n  /items:\n    get:\n      operationId: listItems\n      responses:\n        \'200\':\n          description: OK';
    expect(generateApiCode(oa, 'openapi', 'fetch').code).toContain('export async function listItems');
    expect(generateApiCode(oa, 'openapi', 'csharp').code).toContain('class ApiHttpClient');
    expect(generateApiCode(oa, 'openapi', 'dothttp').code).toContain('GET {{baseUrl}}/items');
    expect(generateApiCode(oa, 'openapi', 'spring-exchange').code).toContain('@GetExchange("/items")');

    const cfgJson = JSON.stringify({ App: { Name: 'Orders', Port: 8080 } });
    const yml = convertConfig(cfgJson, 'json', 'yaml');
    expect(yml).toContain('Port: 8080');
    const props = convertConfig(yml, 'yaml', 'properties');
    expect(props).toContain('App.Port=8080');
    const dockerEnv = convertConfig(props, 'properties', 'env-docker');
    expect(dockerEnv).toContain('APP_PORT=8080');

    const jpa = ddlToModel('CREATE TABLE orders (id BIGINT PRIMARY KEY, total DECIMAL(10,2) NOT NULL);', 'java-jpa', 'com.acme.orders');
    expect(jpa).toContain('@Entity');
    expect(jpa).toContain('@Table(name = "orders")');
    expect(jpa).toContain('BigDecimal total');

    expect(normalizeToolPath('java-entity')).toBe('json-models');
    expect(normalizeToolPath('curl-client')).toBe('api-client');
    expect(normalizeToolPath('openapi-client')).toBe('api-client');
    expect(normalizeToolPath('spring-client')).toBe('api-client');
    expect(normalizeToolPath('appsettings-env')).toBe('config-env');
    expect(normalizeToolPath('spring-config')).toBe('config-env');

    const paths = TOOL_CATALOG.map(t => t.path);
    expect(new Set(paths).size).toBe(paths.length);
    const groupIds = new Set(TOOL_CATEGORY_GROUPS.map(g => g.id));
    expect(TOOL_CATALOG.every(t => groupIds.has(t.group))).toBe(true);
  });
});
