import { routes } from './app.routes';
import { chmodToOctal, chmodToSymbolic, parseChmodOctal } from './chmod/chmod.util';
import { buildCssBoxShadow, buildCssGradient, pxToRem, remToPx } from './css-studio/css-studio.util';
import { generateDotnetEndpoints, SAMPLE_ENDPOINT_DTO } from './dotnet-tools/dotnet-endpoints/dotnet-endpoints.util';
import { formatSampleDateByPattern, translateDotnetToAngularDateFormat } from './dotnet-tools/date-format-tester/date-format-tester.util';
import { generateDtoValidationCode, SAMPLE_DTO_VALIDATOR_INPUT } from './dotnet-tools/dto-validator/dto-validator.util';
import { processLogOrString } from './dotnet-tools/log-unescape/log-unescape.util';
import { generateAngularForm } from './dotnet-tools/ng-form/ng-form.util';
import { generateAngularServiceFromCSharp, SAMPLE_CSHARP_CONTROLLER } from './dotnet-tools/ng-service-gen/ng-service-gen.util';
import { HTTP_STATUS_CODES } from './http-reference/http-reference.util';
import { validateInfraManifestYaml, SAMPLE_COMPOSE_YAML, SAMPLE_K8S_YAML } from './k8s-compose-validator/k8s-compose-validator.util';
import { generateTestRsaKeypairPem, signJwtRsa, toBase64UrlJson, verifyJwtToken } from './jwt/jwt.util';
import { parseMarkdownAst, renderMarkdownToSafeHtml, SAMPLE_MARKDOWN } from './markdown-preview/markdown-preview.util';
import { formatMarkupOrCss, MARKUP_SAMPLES } from './markup-formatter/markup-formatter.util';
import { convertByteSizes, formatIntegerBases, parseBigIntInBase } from './number-byte-converter/number-byte-converter.util';
import { analyzePasswordStrength, generateCryptoPassword, generatePassphrase } from './password-tool/password-tool.util';
import { generateQrSvg } from './qr-generator/qr-generator.util';
import { compareSemver, satisfiesSemverRange } from './semver/semver.util';
import { TOOL_CATALOG, TOOL_CATEGORY_GROUPS } from './shared/tool-catalog';
import { TOOL_GUIDES } from './tool-guide/tool-guides.data';
import { buildSqlCheatsheetCards } from './sql-tools/sql-cheatsheet/sql-cheatsheet.util';
import { ddlToModel } from './sql-tools/sql-ddl-model/sql-ddl-model.util';
import { lintSql } from './sql-tools/sql-formatter.util';
import { parseSqlExecutionPlanXml, SAMPLE_SQLPLAN_XML } from './sql-tools/sql-plan/sql-plan.util';
import { generateStoredProcedureCrud, SAMPLE_CRUD_DDL } from './sql-tools/sql-sp-crud/sql-sp-crud.util';
import { generateSqlFromStructuredInput, parseSqlInsertToRecords } from './sql-tools/sql-tools.util';
import { buildTypeComparisonSnippet, filterSqlTypeMatrix, SQL_TYPE_MATRIX } from './sql-tools/sql-type-mapper/sql-type-mapper.util';
import { optimizeSvg, SAMPLE_SVG } from './svg-optimizer/svg-optimizer.util';
import { analyzeTextMetrics } from './text-counter/text-counter.util';
import { buildOtpAuthUri, generateTotpCode } from './totp/totp.util';

describe('Part 6 Extensions & 22 New Tools', () => {
  it('registers all 63 catalog tools with unique icons, lazy routes, and guides', () => {
    expect(TOOL_CATALOG.length).toBeGreaterThanOrEqual(63);
    const icons = [...TOOL_CATEGORY_GROUPS.map(g => g.icon), ...TOOL_CATALOG.map(t => t.icon)];
    expect(new Set(icons).size).toBe(icons.length);

    const routePaths = new Set(routes.map(r => r.path));
    for (const tool of TOOL_CATALOG) {
      expect(routePaths.has(tool.path)).toBe(true);
      expect(TOOL_GUIDES[tool.path]).toBeTruthy();
    }
  });

  it('extends existing SQL, .NET, JWT, and Angular Form tools accurately', async () => {
    // 1. SQL -> JSON / CSV
    const sqlScript = `INSERT INTO users (id, name, score) VALUES (1, 'Ada', 99.5), (2, 'Grace O''Connor', NULL);`;
    const parsedRows = parseSqlInsertToRecords(sqlScript);
    expect(parsedRows.rows).toEqual([
      { id: 1, name: 'Ada', score: 99.5 },
      { id: 2, name: "Grace O'Connor", score: null },
    ]);
    const asCsv = generateSqlFromStructuredInput(sqlScript, {
      dialect: 'tsql', tableName: 'users', mode: 'to-csv', batchInsert: true,
    });
    expect(asCsv.sql).toContain("1,Ada,99.5");
    expect(asCsv.sql).toContain("2,Grace O'Connor,");

    // 2. SQL Query Advisor (non-SARGable + implicit conversion)
    const warnings = lintSql(`SELECT Id FROM dbo.Users WHERE YEAR(CreatedAt) = 2026 AND user_id = '42'`, 'tsql');
    expect(warnings.some(w => w.rule === 'non-sargable')).toBe(true);
    expect(warnings.some(w => w.rule === 'implicit-conversion')).toBe(true);

    // 3. EF Core Entity + DbContext scaffold
    const efOut = ddlToModel(`CREATE TABLE [dbo].[Orders] ([Id] INT NOT NULL PRIMARY KEY, [Code] NVARCHAR(40) NOT NULL);`, 'efcore-dbcontext');
    expect(efOut).toContain('public class AppDbContext');
    expect(efOut).toContain('.HasMaxLength(40)');

    // 4. String escaping (verbatim, raw, SQL, regex)
    expect(processLogOrString('a "b"', 'escape-csharp-verbatim').output).toBe('@"a ""b"""');
    expect(processLogOrString('line1', 'escape-csharp-raw').output).toContain('"""');
    expect(processLogOrString("O'Reilly", 'escape-sql').output).toBe("'O''Reilly'");
    expect(processLogOrString('a.b+c?', 'escape-regex').output).toBe('a\\.b\\+c\\?');

    // 5. JWT RS256 keypair sign + verify
    const pair = await generateTestRsaKeypairPem();
    const sigIn = `${toBase64UrlJson({ alg: 'RS256', typ: 'JWT' })}.${toBase64UrlJson({ sub: '123' })}`;
    const sig = await signJwtRsa(sigIn, pair.privatePem, 'RS256');
    expect(await verifyJwtToken(`${sigIn}.${sig}`, pair.publicPem)).toBe('valid');

    // 6. Angular Material Table & DataAnnotations [Phone]/[Compare]
    const ngOut = generateAngularForm(`public class SignupDto
{
    [Phone]
    public string Tel { get; set; }

    [Compare("Pass")]
    public string ConfirmPass { get; set; }
}`);
    expect(ngOut.ts).toContain('Validators.pattern');
    expect(ngOut.ts).toContain('confirmPass === pass');
    expect(ngOut.matTable).toContain('<table mat-table');
  });

  it('runs SQL/database new tool utilities accurately', () => {
    expect(filterSqlTypeMatrix('uniqueidentifier').length).toBe(1);
    const snip = buildTypeComparisonSnippet(SQL_TYPE_MATRIX[0], 'postgres', true);
    expect(snip).toContain('INTEGER NULL');

    const cheats = buildSqlCheatsheetCards('oracle');
    expect(cheats.some(c => c.snippet.includes('LISTAGG'))).toBe(true);

    const plan = parseSqlExecutionPlanXml(SAMPLE_SQLPLAN_XML);
    expect(plan.operators.length).toBeGreaterThanOrEqual(3);
    expect(plan.missingIndexes[0]?.createSql).toContain('CREATE NONCLUSTERED INDEX');

    const sp = generateStoredProcedureCrud(SAMPLE_CRUD_DDL, 'tsql');
    expect(sp).toContain('usp_Products_Insert');
    const pgSp = generateStoredProcedureCrud(SAMPLE_CRUD_DDL, 'postgres');
    expect(pgSp).toContain('fn_products_upsert');
  });

  it('runs .NET, Angular, Markup, and Text new tool utilities cleanly', () => {
    const fv = generateDtoValidationCode(SAMPLE_DTO_VALIDATOR_INPUT, 'fluent-validation');
    expect(fv).toContain('AbstractValidator<RegisterCustomerRequest>');
    expect(fv).toContain('.EmailAddress()');

    const minApi = generateDotnetEndpoints(SAMPLE_ENDPOINT_DTO, 'minimal', '/api/orders');
    expect(minApi).toContain('app.MapGroup("/api/orders")');

    const ngFmt = translateDotnetToAngularDateFormat('ddd, dd MMM yyyy hh:mm tt');
    expect(ngFmt).toBe('EEE, dd MMM yyyy hh:mm a');
    const sampleDate = new Date(Date.UTC(2026, 3, 15, 14, 7, 9));
    expect(formatSampleDateByPattern(sampleDate, 'yyyy-MM-dd', 'dotnet')).toBe('2026-04-15');

    const ngSvc = generateAngularServiceFromCSharp(SAMPLE_CSHARP_CONTROLLER);
    expect(ngSvc).toContain('export class OrdersService');
    expect(ngSvc).toContain('this.http.get<');

    expect(formatMarkupOrCss(MARKUP_SAMPLES.xml, 'xml', 'beautify')).toContain('\n');
    expect(formatMarkupOrCss(MARKUP_SAMPLES.css, 'css', 'minify')).not.toContain('\n');

    const textStats = analyzeTextMetrics('Hello world! Hello Angular.\n\nSecond paragraph.');
    expect(textStats.words).toBe(6);
    expect(textStats.paragraphs).toBe(2);

    expect(parseMarkdownAst(SAMPLE_MARKDOWN).length).toBeGreaterThan(3);
    expect(renderMarkdownToSafeHtml('[ok](javascript:alert(1))')).toContain('href="#"');
  });

  it('runs Encoding, Security, DevOps, and Frontend tool utilities cleanly', async () => {
    const val = parseBigIntInBase('0xFF', 16);
    expect(formatIntegerBases(val)[10]).toBe('255');
    expect(convertByteSizes(1, 'KiB').find(r => r.unit === 'B')?.value).toBe('1024');

    expect(HTTP_STATUS_CODES.some(s => s.code === 422)).toBe(true);

    // RFC 6238 test vector for SHA-1 at T=59s (secret ASCII "12345678901234567890" = GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ)
    const totp = await generateTotpCode('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', { timestampMs: 59_000, digits: 8 });
    expect(totp.code).toBe('94287082');
    expect(buildOtpAuthUri('ada@dev', 'DevTools', 'JBSWY3DPEHPK3PXP', 'SHA-1', 6, 30)).toContain('otpauth://totp/');

    const pwd = generateCryptoPassword({ length: 24, upper: true, lower: true, digits: true, symbols: true });
    expect(pwd.length).toBe(24);
    expect(analyzePasswordStrength(pwd).entropyBits).toBeGreaterThan(100);
    expect(generatePassphrase(5, '-').split('-').length).toBe(5);

    expect(compareSemver('2.4.0-rc.1', '2.4.0')).toBe(-1);
    expect(satisfiesSemverRange('2.4.1', '^2.2.0')).toBe(true);
    expect(satisfiesSemverRange('3.0.0', '^2.2.0')).toBe(false);

    const k8s = validateInfraManifestYaml(SAMPLE_K8S_YAML);
    expect(k8s.detectedKind).toBe('kubernetes');
    expect(k8s.issues.some(i => i.message.includes(':latest'))).toBe(true);
    expect(validateInfraManifestYaml(SAMPLE_COMPOSE_YAML).detectedKind).toBe('compose');

    const ch = parseChmodOctal('0755')!;
    expect(chmodToOctal(ch)).toBe('0755');
    expect(chmodToSymbolic(ch)).toBe('-rwxr-xr-x');

    const qr = generateQrSvg('https://angular.dev');
    expect(qr.version).toBeGreaterThanOrEqual(1);
    expect(qr.svg).toContain('<svg');

    expect(buildCssGradient({ gradType: 'linear', angle: 90, color1: '#000', color2: '#fff' })).toContain('90deg');
    expect(buildCssBoxShadow({ shadowX: 0, shadowY: 4, shadowBlur: 12, shadowSpread: 0, shadowOpacity: 0.2 })).toContain('4px 12px');
    expect(pxToRem(24, 16)).toBe(1.5);
    expect(remToPx(1.5, 16)).toBe(24);

    const svgRes = optimizeSvg(SAMPLE_SVG);
    expect(svgRes.afterBytes).toBeLessThan(svgRes.beforeBytes);
    expect(svgRes.optimized).not.toContain('<metadata>');
  });
});
