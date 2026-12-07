import { SyntaxHighlightPipe } from './syntax-highlight.pipe';

describe('SyntaxHighlightPipe', () => {
  const pipe = new SyntaxHighlightPipe();

  it('distinguishes JSON keys, string values, numbers, and booleans', () => {
    const tokens = pipe.transform('{"name": "Ada", "age": 37, "active": true}');

    expect(tokens.filter(token => token.type === 'key').map(token => token.text)).toEqual([
      '"name"', '"age"', '"active"'
    ]);
    expect(tokens.some(token => token.text === '"Ada"' && token.type === 'string')).toBe(true);
    expect(tokens.some(token => token.text === '37' && token.type === 'number')).toBe(true);
    expect(tokens.some(token => token.text === 'true' && token.type === 'boolean')).toBe(true);
    expect(tokens.map(token => token.text).join('')).toBe('{"name": "Ada", "age": 37, "active": true}');
  });

  it('highlights TypeScript declarations and property types', () => {
    const tokens = pipe.transform('export interface User { name: string; }', 'typescript');

    expect(tokens.some(token => token.text === 'interface' && token.type === 'keyword')).toBe(true);
    expect(tokens.some(token => token.text === 'User' && token.type === 'type')).toBe(true);
    expect(tokens.some(token => token.text === 'name' && token.type === 'property')).toBe(true);
    expect(tokens.some(token => token.text === 'string' && token.type === 'type')).toBe(true);
  });

  it('highlights C# declarations and auto-properties', () => {
    const tokens = pipe.transform('public class User { public string Name { get; set; } }', 'csharp');

    expect(tokens.some(token => token.text === 'class' && token.type === 'keyword')).toBe(true);
    expect(tokens.some(token => token.text === 'User' && token.type === 'type')).toBe(true);
    expect(tokens.some(token => token.text === 'Name' && token.type === 'property')).toBe(true);
    expect(tokens.some(token => token.text === 'string' && token.type === 'type')).toBe(true);
  });

  it('highlights YAML, XML, Spring properties, and Java annotations', () => {
    const yaml = pipe.transform('server:\n  port: 8080 # http', 'yaml');
    expect(yaml.some(t => t.text === 'port' && t.type === 'key')).toBe(true);
    expect(yaml.some(t => t.text === '8080' && t.type === 'number')).toBe(true);
    expect(yaml.some(t => t.text.includes('# http') && t.type === 'comment')).toBe(true);

    const xml = pipe.transform('<dependency><artifactId>web</artifactId></dependency>', 'xml');
    expect(xml.some(t => t.text === 'dependency' && t.type === 'keyword')).toBe(true);

    const props = pipe.transform('app.timeout=${TIMEOUT:5000}', 'properties');
    expect(props.some(t => t.text === 'app.timeout' && t.type === 'key')).toBe(true);
    expect(props.some(t => t.text === '${TIMEOUT:5000}' && t.type === 'param')).toBe(true);

    const java = pipe.transform('@RestController public record User(String name) {}', 'java');
    expect(java.some(t => t.text === '@RestController' && t.type === 'param')).toBe(true);
    expect(java.some(t => t.text === 'record' && t.type === 'keyword')).toBe(true);
  });
});
