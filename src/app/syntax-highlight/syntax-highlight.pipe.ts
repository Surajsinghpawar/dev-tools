import { Pipe, PipeTransform } from '@angular/core';

export type SyntaxLanguage = 'json' | 'typescript' | 'csharp';
export type SyntaxTokenType = 'key' | 'string' | 'number' | 'boolean' | 'null' | 'punctuation' | 'whitespace'
  | 'keyword' | 'type' | 'property' | 'comment' | 'identifier';

export interface SyntaxToken {
  text: string;
  type: SyntaxTokenType;
}

const TYPESCRIPT_KEYWORDS = new Set([
  'export', 'interface', 'type', 'extends', 'implements', 'readonly', 'public', 'private',
  'protected', 'static', 'class', 'enum', 'const', 'let', 'var', 'async', 'return'
]);
const CSHARP_KEYWORDS = new Set([
  'using', 'namespace', 'public', 'private', 'protected', 'internal', 'static', 'class',
  'struct', 'record', 'enum', 'partial', 'sealed', 'get', 'set', 'init', 'return', 'new',
  'readonly', 'required'
]);
const TYPESCRIPT_TYPES = new Set([
  'string', 'number', 'boolean', 'null', 'undefined', 'any', 'unknown', 'never', 'void',
  'object', 'Array', 'Promise'
]);
const CSHARP_TYPES = new Set([
  'string', 'bool', 'byte', 'char', 'decimal', 'double', 'float', 'int', 'long', 'object',
  'short', 'void', 'List'
]);

@Pipe({
  name: 'syntaxHighlight',
  standalone: true
})
export class SyntaxHighlightPipe implements PipeTransform {
  private readonly jsonPattern = /"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}\[\],:]/g;
  private readonly codePattern = /\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'|`(?:\\.|[^`\\])*`|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[A-Za-z_$][\w$]*|[{}()[\].,:;<>?=|&!+\-*\/%]/g;

  transform(source: string | null | undefined, language: SyntaxLanguage = 'json'): SyntaxToken[] {
    if (!source) return [];
    return language === 'json' ? this.tokenizeJson(source) : this.tokenizeCode(source, language);
  }

  private tokenizeJson(source: string): SyntaxToken[] {
    const tokens: SyntaxToken[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    this.jsonPattern.lastIndex = 0;

    while ((match = this.jsonPattern.exec(source)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ text: source.slice(lastIndex, match.index), type: 'whitespace' });
      }

      const value = match[0];
      let type: SyntaxTokenType;
      if (value.startsWith('"')) {
        type = source.slice(this.jsonPattern.lastIndex).trimStart().startsWith(':') ? 'key' : 'string';
      } else if (value === 'true' || value === 'false') {
        type = 'boolean';
      } else if (value === 'null') {
        type = 'null';
      } else if (/^-?\d/.test(value)) {
        type = 'number';
      } else {
        type = 'punctuation';
      }
      tokens.push({ text: value, type });
      lastIndex = this.jsonPattern.lastIndex;
    }

    if (lastIndex < source.length) {
      tokens.push({ text: source.slice(lastIndex), type: 'whitespace' });
    }
    return tokens;
  }

  private tokenizeCode(source: string, language: Exclude<SyntaxLanguage, 'json'>): SyntaxToken[] {
    const tokens: SyntaxToken[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    this.codePattern.lastIndex = 0;

    while ((match = this.codePattern.exec(source)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ text: source.slice(lastIndex, match.index), type: 'whitespace' });
      }

      const value = match[0];
      tokens.push({ text: value, type: this.classifyCodeToken(value, source, this.codePattern.lastIndex, language) });
      lastIndex = this.codePattern.lastIndex;
    }

    if (lastIndex < source.length) {
      tokens.push({ text: source.slice(lastIndex), type: 'whitespace' });
    }
    return tokens;
  }

  private classifyCodeToken(
    value: string,
    source: string,
    afterToken: number,
    language: Exclude<SyntaxLanguage, 'json'>
  ): SyntaxTokenType {
    if (value.startsWith('//') || value.startsWith('/*')) return 'comment';
    if (/^["'`]/.test(value)) return 'string';
    if (/^-?\d/.test(value)) return 'number';
    if (/^[{}()[\].,:;<>?=|&!+\-*\/%]$/.test(value)) return 'punctuation';

    const keywords = language === 'typescript' ? TYPESCRIPT_KEYWORDS : CSHARP_KEYWORDS;
    if (keywords.has(value)) return 'keyword';

    const types = language === 'typescript' ? TYPESCRIPT_TYPES : CSHARP_TYPES;
    if (types.has(value)) return 'type';

    const previous = tokensSignificantBefore(source, afterToken - value.length);
    if (previous && ['interface', 'type', 'class', 'struct', 'record', 'enum', 'namespace'].includes(previous)) {
      return 'type';
    }

    const rest = source.slice(afterToken);
    if (language === 'typescript' && /^\s*:/.test(rest)) return 'property';
    if (language === 'csharp' && /^\s*\{\s*(?:get|set|init)\b/.test(rest)) return 'property';
    if (/^[A-Z]/.test(value)) return 'type';
    return 'identifier';
  }
}

function tokensSignificantBefore(source: string, index: number): string {
  const preceding = source.slice(0, index).trimEnd();
  const match = /([A-Za-z_$][\w$]*)$/.exec(preceding);
  return match?.[1] ?? '';
}
