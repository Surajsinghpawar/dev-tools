import { describe, expect, it } from 'vitest';
import { formatSqlExportString, formatSql } from './sql-tools/sql-formatter.util';
import { buildSqlInClause, generateSqlFromJson } from './sql-tools/sql-tools.util';
import { ddlToModel, parseCreateTableDdl } from './sql-tools/sql-ddl-model/sql-ddl-model.util';
import { defaultConnConfig, generateConnectionStrings } from './sql-tools/sql-conn/sql-conn.util';
import { convertSqlDialect } from './sql-tools/sql-dialect/sql-dialect.util';
import { convertStoredProcToDapper } from './sql-tools/sql-sp-dapper/sql-sp-dapper.util';
import { decodeHex, decodeUnicodeEscapes, encodeHex, encodeUnicodeEscapes } from './encode-hub/codecs.util';
import { formatBulkTokens, generateUuidV7, inspectUuidOrUlid } from './uuid-generator/uuid-generator.util';
import { computeDurationDiff, toDotNetTicks, toSqlTimestampUtc } from './timestamp/timestamp';
import { jsonToQueryString, parseQueryToJson } from './query-string/query-string.util';
import { convertConfig } from './config-env/config-env.util';
import { doCidrsOverlap, splitCidrSubnets, supernetCidr } from './dotnet-tools/cidr/cidr.util';
import { csharpToTypeScript, typeScriptToCSharp } from './dotnet-tools/csharp-ts/csharp-ts.util';
import { convertEnumCode } from './dotnet-tools/enum-converter/enum-converter.util';
import { convertMavenToVersionCatalog } from './java-tools/maven-gradle/maven-gradle.util';
import { generateSpringCode } from './java-tools/spring-client/spring-client.util';
import { suggestContrastForeground } from './color-contrast/color-contrast.util';
import { generateMockDataset } from './mock-data/mock-data.util';
import { generateAngularForm } from './dotnet-tools/ng-form/ng-form.util';
import { jsonToYaml, yamlToJson } from './yaml-converter/yaml.util';
import { processLogOrString } from './dotnet-tools/log-unescape/log-unescape.util';

describe('Tool Options & Validation Upgrades', () => {
  it('supports SQL Java text blocks, Python triple strings, compact batches, IN N-prefix/VALUES alias, and UPSERT/DELETE/snake_case', () => {
    expect(formatSqlExportString('SELECT 1', 'java-textblock')).toBe('"""\nSELECT 1\n"""');
    expect(formatSqlExportString('SELECT 1', 'python-triple')).toBe('"""\nSELECT 1\n"""');

    const compact = formatSql('SELECT 1;\nSELECT 2;', {
      keywordCase: 'upper',
      indent: '2',
      blankLinesBetweenStatements: false,
    });
    expect(compact).toBe('SELECT 1;\nSELECT 2;');

    const inUnicode = buildSqlInClause('alpha, beta', {
      valueMode: 'string',
      outputMode: 'in',
      multiline: false,
      deduplicate: true,
      unicodePrefix: true,
    });
    expect(inUnicode.sql).toBe("IN (N'alpha', N'beta')");

    const valuesAliased = buildSqlInClause('1, 2', {
      valueMode: 'number',
      outputMode: 'values',
      multiline: false,
      deduplicate: true,
      columnName: 'id',
      valuesAlias: 'v',
    });
    expect(valuesAliased.sql).toBe('(VALUES (1), (2)) AS v(id)');

    const upsertPg = generateSqlFromJson(
      JSON.stringify([{ userId: 7, fullName: 'Ada' }]),
      { dialect: 'postgres', tableName: 'users', mode: 'upsert', batchInsert: true, whereKey: 'userId', snakeCaseColumns: true }
    );
    expect(upsertPg).toContain('INSERT INTO "users" ("user_id", "full_name")');
    expect(upsertPg).toContain('ON CONFLICT ("user_id") DO UPDATE SET');
    expect(upsertPg).toContain('"full_name" = EXCLUDED."full_name"');

    const upsertTsql = generateSqlFromJson(
      JSON.stringify([{ id: 1, name: 'Bob' }]),
      { dialect: 'tsql', tableName: 'users', mode: 'upsert', batchInsert: true, whereKey: 'id' }
    );
    expect(upsertTsql).toContain('MERGE INTO [users] AS target');
    expect(upsertTsql).toContain('WHEN MATCHED THEN');
    expect(upsertTsql).toContain('WHEN NOT MATCHED THEN');

    const delBatch = generateSqlFromJson(
      JSON.stringify([{ id: 1 }, { id: 2 }]),
      { dialect: 'postgres', tableName: 'users', mode: 'delete', batchInsert: true, whereKey: 'id' }
    );
    expect(delBatch).toBe('DELETE FROM "users" WHERE "id" IN (1, 2);');

    const ddlGuard = generateSqlFromJson(
      JSON.stringify([{ orderId: 1 }]),
      { dialect: 'mysql', tableName: 'orders', mode: 'ddl', batchInsert: false, ifNotExists: true, snakeCaseColumns: true }
    );
    expect(ddlGuard).toContain('CREATE TABLE IF NOT EXISTS `orders`');
    expect(ddlGuard).toContain('`order_id` INT NOT NULL');
  });

  it('captures table-level PRIMARY KEY in DDL, generates C# records/EF annotations, masks conn secrets & Spring yml, converts Oracle SQL, and handles Dapper QueryMultiple', () => {
    const ddl = `CREATE TABLE orders (
      id BIGINT NOT NULL,
      order_code VARCHAR(32) NULL,
      CONSTRAINT pk_orders PRIMARY KEY (id)
    );`;
    const parsed = parseCreateTableDdl(ddl);
    expect(parsed.columns.find(c => c.name === 'id')?.isPrimaryKey).toBe(true);

    const csRec = ddlToModel(ddl, 'csharp-record', 'Shop.Models', { efAnnotations: true });
    expect(csRec).toContain('[Table("orders")]');
    expect(csRec).toContain('public record Orders');
    expect(csRec).toContain('[property: Key]');
    expect(csRec).toContain('[property: Column("order_code")]');

    const javaCustom = ddlToModel(ddl, 'java-jpa', 'com.acme.OrderDomain', { includeJackson: true });
    expect(javaCustom).toContain('package com.acme.OrderDomain;');
    expect(javaCustom).toContain('@JsonProperty("order_code")');

    const maskedFormats = generateConnectionStrings({ ...defaultConnConfig('postgres'), password: 'SuperSecretValue' }, true);
    expect(maskedFormats.find(f => f.id === 'uri')?.value).toContain('********');
    expect(maskedFormats.find(f => f.id === 'uri')?.value).not.toContain('SuperSecretValue');
    expect(maskedFormats.find(f => f.id === 'spring-yml')?.value).toContain('org.postgresql.Driver');

    const ora = convertSqlDialect(`SELECT TOP 10 [id], ISNULL([name], '') FROM [users] WHERE [active] = 1;`, 'tsql', 'oracle', false);
    expect(ora.sql).toContain('FETCH FIRST 10 ROWS ONLY');
    expect(ora.sql).toContain('NVL(');

    const spMulti = convertStoredProcToDapper(
      `CREATE PROCEDURE [dbo].[usp_GetOrder] @Id INT AS BEGIN SELECT @Id AS Id; SELECT 1 AS LineId; END`,
      'OrderRow',
      'queryMultiple'
    );
    expect(spMulti.repositoryClassName).toBe('GetOrderRepository');
    expect(spMulti.csharpCode).toContain('QueryMultipleAsync');
    expect(spMulti.csharpCode).toContain('grid.ReadAsync');
  });

  it('supports Hex/Unicode codecs, UUID/ULID inspection & bulk formats, and timestamp ticks/diff', () => {
    const hex = encodeHex('Hi 🚀', true, true);
    expect(hex).toBe('48 69 20 F0 9F 9A 80');
    expect(decodeHex(hex)).toBe('Hi 🚀');

    const uni = encodeUnicodeEscapes('Hi 🚀', false);
    expect(uni).toContain('\\u');
    expect(decodeUnicodeEscapes(uni)).toBe('Hi 🚀');

    const v7 = generateUuidV7(1765000000000);
    const inspected = inspectUuidOrUlid(v7);
    expect(inspected?.kind).toBe('UUID');
    expect(inspected?.version).toBe('v7');
    expect(inspected?.timestampMs).toBe(1765000000000);

    expect(formatBulkTokens(['a', 'b'], 'sql')).toBe("'a', 'b'");
    expect(formatBulkTokens(['a', 'b'], 'csharp')).toBe('new[] { "a", "b" }');

    expect(toSqlTimestampUtc(1700000000000)).toBe('2023-11-14 22:13:20.000');
    expect(toDotNetTicks(0)).toBe('621355968000000000');
    expect(computeDurationDiff('1700000000', '1700003661').formatted).toBe('1h 1m 1s');
  });

  it('supports QueryString options, Config K8s/Compose & masking, CIDR split/overlap, C#/Enum upgrades, TOML, Spring query params, YAML sort/indent, Mock TS, NgForm both, and Contrast fix', () => {
    const q = jsonToQueryString('{"z":"hello world","a":1,"empty":""}', 'https://api.dev/s', {
      sortKeys: true,
      skipEmpty: true,
      spaceAsPlus: false,
    });
    expect(q).toBe('https://api.dev/s?a=1&z=hello%20world');
    expect(JSON.parse(parseQueryToJson(q, { sortKeys: true }).json)).toEqual({ a: '1', z: 'hello world' });

    const k8sSec = convertConfig(JSON.stringify({ Database: { Password: 'p1', Host: 'db' } }), 'json', 'k8s-secret', { maskSecrets: true });
    expect(k8sSec).toContain('kind: Secret');
    expect(k8sSec).toContain('DATABASE_PASSWORD: "********"');

    const composeEnv = convertConfig('app:\n  port: 8080', 'yaml', 'docker-compose', { quoteValues: true });
    expect(composeEnv).toContain('- APP_PORT="8080"');

    expect(splitCidrSubnets('10.0.0.0/24', 2)).toEqual(['10.0.0.0/26', '10.0.0.64/26', '10.0.0.128/26', '10.0.0.192/26']);
    expect(supernetCidr('10.0.1.0/24')).toBe('10.0.0.0/23');
    expect(doCidrsOverlap('10.0.0.0/24', '10.0.0.128/25').overlap).toBe(true);
    expect(doCidrsOverlap('10.0.0.0/24', '10.0.1.0/24').overlap).toBe(false);

    const tsTypeOut = csharpToTypeScript('public class Item { public DateTime CreatedAt { get; set; } }', {
      camelCaseProps: true,
      nullableStyle: 'optional',
      tsKind: 'type',
      dateAsDate: true,
    });
    expect(tsTypeOut).toContain('export type Item = {');
    expect(tsTypeOut).toContain('createdAt: Date;');

    const csFromType = typeScriptToCSharp('export type Item = { count: number; };', {
      useRecords: true,
      namespace: 'App.Dto',
      numberType: 'int',
      includeJsonPropertyName: true,
    });
    expect(csFromType).toContain('[property: JsonPropertyName("count")] int Count');

    const asConst = convertEnumCode('public enum Role { Admin = 1, Guest = 2 }', 'ts-as-const');
    expect(asConst).toContain('as const;');
    const roundCs = convertEnumCode(asConst, 'ts-to-cs', { namespace: 'App.Enums', jsonStringEnum: true });
    expect(roundCs).toContain('[JsonConverter(typeof(JsonStringEnumConverter))]');
    const javaEnum = convertEnumCode('public enum Role { Admin = 1 }', 'java-enum');
    expect(javaEnum).toContain('ADMIN(1, "Admin");');

    const toml = convertMavenToVersionCatalog(`<dependencies><dependency><groupId>org.postgresql</groupId><artifactId>postgresql</artifactId><version>42.7.3</version></dependency></dependencies>`);
    expect(toml).toContain('[libraries]');
    expect(toml).toContain('postgresql = { module = "org.postgresql:postgresql", version = "42.7.3" }');

    const springCode = generateSpringCode('curl -X GET "https://api.dev/orders?status=open&page=1"', 'curl', 'restclient', 'com.acme.api');
    expect(springCode).toContain('.uri(uriBuilder -> uriBuilder.path("/orders").queryParam("status", status).queryParam("page", page).build())');

    const fixedHex = suggestContrastForeground('#999999', '#ffffff', 4.5);
    expect(fixedHex).toBeTruthy();

    const tsMock = generateMockDataset('export interface User { id: string; active: boolean; }', 2, 'typescript', 'usersFixture');
    expect(tsMock.sourceKind).toBe('TypeScript');
    expect(tsMock.output).toContain('export const usersFixture =');

    const ngForm = generateAngularForm('export interface Login { email: string; rememberMe: boolean; }', { useMaterial: false, formName: 'loginForm' });
    expect(ngForm.ts).toContain('readonly loginForm = this.fb.group');
    expect(ngForm.html).toContain('<input type="email" formControlName="email"');

    const sortedJson = yamlToJson('b: 2\na: 1', 4, true);
    expect(Object.keys(JSON.parse(sortedJson))).toEqual(['a', 'b']);
    expect(jsonToYaml('{"b":2,"a":1}', 4, true)).toBe('a: 1\nb: 2');

    const javaEsc = processLogOrString('line1\nline2', 'escape-java');
    expect(javaEsc.output).toBe('"line1\\nline2"');
  });
});
