import { describe, expect, it } from 'vitest';
import { flattenJsonTree } from './shared/json-tree.util';
import { evaluateJsonPath } from './jsonpath/jsonpath.util';
import { generateMockDataset } from './mock-data/mock-data.util';
import { lintSql } from './sql-tools/sql-formatter.util';
import { convertSqlDialect } from './sql-tools/sql-dialect/sql-dialect.util';
import { convertStoredProcToDapper } from './sql-tools/sql-sp-dapper/sql-sp-dapper.util';
import { generateAngularForm } from './dotnet-tools/ng-form/ng-form.util';
import { generateAngularOpenApiClient } from './dotnet-tools/openapi-client/openapi-client.util';
import { evaluateContrast } from './color-contrast/color-contrast.util';
import { isIpInCidr, parseCidr } from './dotnet-tools/cidr/cidr.util';
import { buildSamplePemCertificate, parseCertificateOrJwk } from './cert-decoder/cert-decoder.util';

describe('new developer tools', () => {
  it('evaluates JSONPath wildcards, slices, recursive descent, and filter predicates', () => {
    const sample = {
      store: {
        books: [
          { title: 'Clean Arch', author: 'Martin', price: 34, inStock: true },
          { title: 'CLR C#', author: 'Richter', price: 50, inStock: true },
          { title: 'SQL Internals', author: 'Ben-Gan', price: 29, inStock: false },
        ],
      },
    };

    const titles = evaluateJsonPath(sample, '$.store.books[*].title');
    expect(titles.values).toEqual(['Clean Arch', 'CLR C#', 'SQL Internals']);
    expect(titles.paths).toEqual([
      '$.store.books[0].title',
      '$.store.books[1].title',
      '$.store.books[2].title',
    ]);

    const filtered = evaluateJsonPath(sample, '$.store.books[?(@.price < 40 && @.inStock == true)].title');
    expect(filtered.values).toEqual(['Clean Arch']);

    const authors = evaluateJsonPath(sample, '$..author');
    expect(authors.values).toEqual(['Martin', 'Richter', 'Ben-Gan']);

    const last = evaluateJsonPath(sample, '$.store.books[-1].title');
    expect(last.values).toEqual(['SQL Internals']);
  });

  it('generates mock datasets in JSON, SQL INSERT, C#, and CSV formats', () => {
    const csDto = `public class OrderRow {
      public Guid Id { get; set; }
      public string Email { get; set; }
      public decimal Amount { get; set; }
      public bool IsPaid { get; set; }
    }`;

    const sqlOut = generateMockDataset(csDto, 3, 'sql', 'orders', 'OrderRow');
    expect(sqlOut.rowCount).toBe(3);
    expect(sqlOut.sourceKind).toBe('C# DTO');
    expect(sqlOut.output).toContain('INSERT INTO orders (Id, Email, Amount, IsPaid)');
    expect(sqlOut.output).toContain('@example.com');

    const jsonOut = generateMockDataset(JSON.stringify({ id: 1, name: 'Test' }), 2, 'json');
    const arr = JSON.parse(jsonOut.output);
    expect(arr).toHaveLength(2);
  });

  it('translates SQL Server queries/DDL to PostgreSQL while leaving string literals intact', () => {
    const tsql = `SELECT TOP 10 [Id], ISNULL([Note], 'SELECT TOP 5 GETDATE()') AS [Note], GETDATE() AS [Now] FROM [dbo].[Orders] WITH (NOLOCK);`;
    const pg = convertSqlDialect(tsql, 'tsql', 'postgres', false);
    expect(pg.sql).toContain('LIMIT 10');
    expect(pg.sql).toContain('COALESCE("Note", \'SELECT TOP 5 GETDATE()\')');
    expect(pg.sql).toContain('NOW()');
    expect(pg.sql).not.toContain('NOLOCK');

    const ddl = `CREATE TABLE [Users] ([Id] UNIQUEIDENTIFIER NOT NULL, [Active] BIT NOT NULL);`;
    const pgDdl = convertSqlDialect(ddl, 'tsql', 'postgres', false);
    expect(pgDdl.sql).toContain('UUID');
    expect(pgDdl.sql).toContain('BOOLEAN');
  });

  it('lints dangerous SQL anti-patterns accurately', () => {
    const warnings = lintSql("UPDATE users SET active = 0; SELECT * FROM users WHERE name LIKE '%ada%' AND id NOT IN (SELECT uid FROM banned);");
    const rules = warnings.map(w => w.rule);
    expect(rules).toContain('update-no-where');
    expect(rules).toContain('select-star');
    expect(rules).toContain('leading-wildcard');
    expect(rules).toContain('not-in-subquery');

    const safe = lintSql("UPDATE users SET active = 0 WHERE id = 1; -- DELETE FROM users;");
    expect(safe).toEqual([]);
  });

  it('converts SQL Server stored procedure to Dapper C# repository and EXEC script', () => {
    const sp = `CREATE OR ALTER PROCEDURE [dbo].[usp_AddOrder]
      @UserId UNIQUEIDENTIFIER,
      @Amount DECIMAL(18, 2),
      @NewId INT OUTPUT
    AS
    BEGIN
      SELECT @NewId AS NewId FROM Orders;
    END`;

    const res = convertStoredProcToDapper(sp, 'CreatedOrder');
    expect(res.params).toHaveLength(3);
    expect(res.csharpCode).toContain('parameters.Add("@UserId", userId, DbType.Guid, ParameterDirection.Input);');
    expect(res.csharpCode).toContain('parameters.Add("@NewId", null, DbType.Int32, ParameterDirection.Output);');
    expect(res.csharpCode).toContain('public sealed record CreatedOrder(object? NewId);');
    expect(res.execScript).toContain('DECLARE @NewId INT;');
    expect(res.execScript).toContain('@NewId = @NewId OUTPUT');
  });

  it('generates typed Angular Reactive Forms from C# DataAnnotations DTO', () => {
    const cs = `public class SignupDto {
      [Required]
      [EmailAddress]
      public string Email { get; set; }

      [Range(18, 99)]
      public int Age { get; set; }
    }`;

    const res = generateAngularForm(cs, { formName: 'signupForm', useMaterial: true });
    expect(res.fieldCount).toBe(2);
    expect(res.ts).toContain('Validators.required');
    expect(res.ts).toContain('Validators.email');
    expect(res.ts).toContain('Validators.min(18), Validators.max(99)');
    expect(res.html).toContain('<form [formGroup]="signupForm"');
    expect(res.html).toContain('<mat-error>');
  });

  it('generates Angular HttpClient service & DTO interfaces from OpenAPI YAML/JSON', () => {
    const yamlSpec = `openapi: 3.0.3
servers:
  - url: https://api.test/v1
paths:
  /items/{id}:
    get:
      operationId: getItem
      parameters:
        - name: id
          in: path
          required: true
          schema:
            type: integer
        - name: includeDetails
          in: query
          schema:
            type: boolean
      responses:
        '200':
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ItemDto'
components:
  schemas:
    ItemDto:
      type: object
      required: [id, title]
      properties:
        id:
          type: integer
        title:
          type: string`;

    const res = generateAngularOpenApiClient(yamlSpec, 'ItemsApiService');
    expect(res.endpointCount).toBe(1);
    expect(res.modelCount).toBe(1);
    expect(res.models).toContain('export interface ItemDto');
    expect(res.service).toContain('export class ItemsApiService');
    expect(res.service).toContain('getItem(id: number, query?: { includeDetails?: boolean }): Observable<ItemDto>');
  });

  it('flattens and filters JSON tree rows cleanly', () => {
    const data = { user: { name: 'Ada', role: 'admin' }, count: 2 };
    const allRows = flattenJsonTree(data, new Set());
    expect(allRows.some(r => r.path === '$.user.name')).toBe(true);

    const collapsedRows = flattenJsonTree(data, new Set(['$.user']));
    expect(collapsedRows.some(r => r.path === '$.user.name')).toBe(false);

    const filteredRows = flattenJsonTree(data, new Set(['$.user']), 'ada');
    expect(filteredRows.some(r => r.path === '$.user.name' && r.matched)).toBe(true);
  });

  it('computes WCAG contrast ratios and HEX/RGB/HSL conversions', () => {
    const bw = evaluateContrast('#000000', '#ffffff');
    expect(bw.ratio).toBe(21);
    expect(bw.aaNormal && bw.aaaNormal).toBe(true);

    const hsl = evaluateContrast('hsl(0, 0%, 100%)', 'rgb(98, 100, 167)');
    expect(hsl.fgFormats.hex).toBe('#ffffff');
    expect(hsl.bgFormats.hex).toBe('#6264a7');
    expect(hsl.aaNormal).toBe(true);
  });

  it('calculates IPv4 CIDR ranges, masks, scopes, and containment', () => {
    const info = parseCidr('10.24.0.0/22');
    expect(info.network).toBe('10.24.0.0');
    expect(info.broadcast).toBe('10.24.3.255');
    expect(info.netmask).toBe('255.255.252.0');
    expect(info.usableHosts).toBe(1022);
    expect(info.scope).toBe('Private (RFC 1918)');
    expect(info.splitSubnets).toEqual(['10.24.0.0/23', '10.24.2.0/23']);

    expect(isIpInCidr('10.24.2.15', '10.24.0.0/22')).toBe(true);
    expect(isIpInCidr('10.24.4.1', '10.24.0.0/22')).toBe(false);
  });

  it('decodes PEM X.509 v3 certificates and JWK payloads', () => {
    const pem = buildSamplePemCertificate();
    const cert = parseCertificateOrJwk(pem);
    expect(cert.kind).toBe('x509');
    expect(cert.version).toBe('v3');
    expect(cert.validityStatus).toBe('valid');
    expect(cert.subject.some(s => s.key === 'CN' && s.value === 'api.devtools.local')).toBe(true);
    expect(cert.sans).toContain('DNS:api.devtools.local');
    expect(cert.sans).toContain('IP:127.0.0.1');

    const jwk = parseCertificateOrJwk(JSON.stringify({ kty: 'EC', crv: 'P-256', alg: 'ES256', kid: 'k1' }));
    expect(jwk.kind).toBe('jwk');
    expect(jwk.serialNumber).toBe('k1');
  });
});
