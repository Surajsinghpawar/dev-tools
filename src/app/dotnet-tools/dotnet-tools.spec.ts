import { describe, expect, it } from 'vitest';
import { csharpToTypeScript, typeScriptToCSharp } from './csharp-ts/csharp-ts.util';
import { appsettingsToEnv, envToAppsettings } from './appsettings-env/appsettings-env.util';
import { curlToCode, parseCurlCommand } from './curl-client/curl-client.util';
import { parseCronExpression } from './cron-tool/cron.util';
import { convertEnumCode } from './enum-converter/enum-converter.util';
import { processLogOrString } from './log-unescape/log-unescape.util';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';

describe('dotnet & angular tools', () => {
  it('converts C# classes/records to TypeScript interfaces and back', () => {
    const cs = `
      public record CreateUserReq(Guid Id, List<string> Roles, string? Bio);
      public class OrderDto {
        [JsonPropertyName("order_total")]
        public decimal Total { get; set; }
        public DateTimeOffset? PaidAt { get; set; }
        public Dictionary<string, int> Meta { get; set; }
      }
    `;
    const ts = csharpToTypeScript(cs, { camelCaseProps: true, nullableStyle: 'optional' });
    expect(ts).toContain('export interface CreateUserReq');
    expect(ts).toContain('id: string;');
    expect(ts).toContain('roles: string[];');
    expect(ts).toContain('bio?: string;');
    expect(ts).toContain('order_total: number;');
    expect(ts).toContain('paidAt?: string;');
    expect(ts).toContain('meta: Record<string, number>;');

    const roundTrip = typeScriptToCSharp(
      `export interface UserDto { id: string; count?: number; tags: string[]; }`,
      { useRecords: false, namespace: 'App.Dtos' }
    );
    expect(roundTrip).toContain('namespace App.Dtos;');
    expect(roundTrip).toContain('public string Id { get; set; }');
    expect(roundTrip).toContain('public decimal? Count { get; set; }');
    expect(roundTrip).toContain('public List<string> Tags { get; set; }');
  });

  it('handles C# classes with public fields, expression properties, enums, [JsonIgnore], tuples, nested classes, and TS class reverse', () => {
    const complexCs = `
      namespace Billing;
      public enum InvoiceStatus { Draft = 0, Paid = 1 }
      public class InvoiceDto<T> where T : class
      {
          public int Id;
          public readonly string Number = "INV-1";
          public byte[] PdfBytes { get; set; } = [];
          public (string Code, decimal Amount) Summary { get; set; }
          public string DisplayLabel => $"{Number}";
          [JsonIgnore] public string InternalSecret { get; set; }
          public class LineItem {
              public string Sku { get; set; }
          }
      }
    `;
    const ts = csharpToTypeScript(complexCs, { camelCaseProps: true, nullableStyle: 'optional' });
    expect(ts).toContain('export enum InvoiceStatus');
    expect(ts).toContain('export interface InvoiceDto<T>');
    expect(ts).toContain('id: number;');
    expect(ts).toContain('number: string;');
    expect(ts).toContain('pdfBytes: string;');
    expect(ts).toContain('summary: { code: string; amount: number };');
    expect(ts).toContain('displayLabel: string;');
    expect(ts).not.toContain('internalSecret');
    expect(ts).toContain('export interface LineItem');

    const csFromClass = typeScriptToCSharp(
      `export class CustomerClass { readonly id!: string; total: number = 0; }`,
      { useRecords: false, namespace: '' }
    );
    expect(csFromClass).toContain('public class CustomerClass');
    expect(csFromClass).toContain('public string Id { get; set; }');
    expect(csFromClass).toContain('public decimal Total { get; set; }');
  });

  it('converts appsettings.json to .NET __ env vars, Azure JSON, and back', () => {
    const json = JSON.stringify({
      ConnectionStrings: { Default: 'Server=.;Database=App;' },
      Cors: { Origins: ['https://a.com', 'https://b.com'] },
    });
    const env = appsettingsToEnv(json, 'dotenv');
    expect(env).toContain('ConnectionStrings__Default="Server=.;Database=App;"');
    expect(env).toContain('Cors__Origins__1=https://b.com');

    const rebuilt = JSON.parse(envToAppsettings(env));
    expect(rebuilt.ConnectionStrings.Default).toBe('Server=.;Database=App;');
    expect(rebuilt.Cors.Origins).toEqual(['https://a.com', 'https://b.com']);
  });

  it('parses cURL and emits Angular HttpClient, C# HttpClient, and .http', () => {
    const curl = `curl -X POST "https://api.test/orders" -H "Authorization: Bearer tok" -d '{"qty":2}'`;
    const req = parseCurlCommand(curl);
    expect(req.method).toBe('POST');
    expect(req.isJson).toBe(true);

    expect(curlToCode(curl, 'angular')).toContain('this.http.post<unknown>("https://api.test/orders"');
    expect(curlToCode(curl, 'csharp')).toContain('new HttpRequestMessage(HttpMethod.Post, "https://api.test/orders")');
    expect(curlToCode(curl, 'dothttp')).toContain('POST https://api.test/orders');
  });

  it('parses 5-field standard and 6-field .NET NCrontab expressions and computes next runs', () => {
    const std = parseCronExpression('30 9 * * 1-5', new Date('2026-01-05T08:00:00Z'), 3);
    expect(std.dialect).toBe('standard5');
    expect(std.nextRuns).toHaveLength(3);
    expect(std.nextRuns[0].utc).toBe('2026-01-05T09:30:00.000Z');

    const dot = parseCronExpression('*/15 * * * * *', new Date('2026-01-05T08:00:00Z'), 2);
    expect(dot.dialect).toBe('ncrontab6');
    expect(dot.nextRuns[0].utc).toBe('2026-01-05T08:00:15.000Z');
  });

  it('converts C# enum with [Description] to Angular TS enum + options and back', () => {
    const csEnum = `public enum Status { [Description("Open Case")] Open = 1, Closed = 2 }`;
    const tsOut = convertEnumCode(csEnum, 'ts-enum-options');
    expect(tsOut).toContain('export enum Status');
    expect(tsOut).toContain('{ value: Status.Open, label: "Open Case" }');

    const csOut = convertEnumCode(`export enum Role { Admin = 1, User = 2 }`, 'ts-to-cs');
    expect(csOut).toContain('public enum Role');
    expect(csOut).toContain('Admin = 1,');
  });

  it('unescapes Serilog JSON exceptions into readable stack frames', () => {
    const payload = JSON.stringify({
      Level: 'Error',
      RenderedMessage: 'Boom',
      Exception: 'System.Exception: fail\r\n   at App.Run() in C:\\src\\App.cs:line 84\r\n   at Program.Main()',
      TraceId: '4bf92f3577b34da6',
    });
    const res = processLogOrString(payload, 'unescape');
    expect(res.frameCount).toBe(2);
    expect(res.output).toContain('[Exception]\nSystem.Exception: fail\n   at App.Run() in C:\\src\\App.cs:line 84');

    const pipe = new SyntaxHighlightPipe();
    const tokens = pipe.transform(res.output, 'stacktrace');
    expect(tokens.map(t => t.text).join('')).toBe(res.output);
    expect(tokens.some(t => t.type === 'keyword' && t.text === 'Exception')).toBe(true);
    expect(tokens.some(t => t.type === 'error' && t.text === 'System.Exception')).toBe(true);
    expect(tokens.some(t => t.type === 'function' && t.text === 'Run')).toBe(true);
    expect(tokens.some(t => t.type === 'string' && t.text === 'C:\\src\\App.cs')).toBe(true);
    expect(tokens.some(t => t.type === 'number' && t.text === '84')).toBe(true);
    expect(tokens.some(t => t.type === 'param' && t.text === '4bf92f3577b34da6')).toBe(true);
  });
});
