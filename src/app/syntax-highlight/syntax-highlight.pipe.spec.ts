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
});
