import { Component, ElementRef, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { copyToClipboard } from '../shared/clipboard';

function toCSharpIdent(str: string, fallback = 'Property'): string {
  const cleaned = str
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9_\s\-]/g, ' ')
    .split(/[\s_\-]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  if (!cleaned) return fallback;
  return /^[A-Za-z_]/.test(cleaned) ? cleaned : `_${cleaned}`;
}

function isPlainObj(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export interface CSharpGenOptions {
  useRecord?: boolean;
  jsonAttr?: 'none' | 'stj' | 'newtonsoft';
}

/** Generates deduplicated C# POCO classes inspecting all array items. */
export function generateCSharp(json: unknown, rootName = 'Root', namespace = '', options: CSharpGenOptions = {}): string {
  const useRecord = Boolean(options.useRecord);
  const jsonAttr = options.jsonAttr ?? 'none';
  const classes: string[] = [];
  const usedNames = new Set<string>();

  const claimName = (desired: string): string => {
    const base = toCSharpIdent(desired, 'Model');
    if (!usedNames.has(base)) {
      usedNames.add(base);
      return base;
    }
    let idx = 2;
    while (usedNames.has(`${base}${idx}`)) idx++;
    const unique = `${base}${idx}`;
    usedNames.add(unique);
    return unique;
  };

  const buildMergedClass = (objects: Record<string, unknown>[], desiredName: string): string => {
    const name = claimName(desiredName);
    const keyCounts = new Map<string, number>();
    const keyValues = new Map<string, unknown[]>();
    for (const obj of objects) {
      for (const [k, v] of Object.entries(obj)) {
        keyCounts.set(k, (keyCounts.get(k) ?? 0) + 1);
        const list = keyValues.get(k);
        if (list) list.push(v);
        else keyValues.set(k, [v]);
      }
    }

    const decl = useRecord ? `public record ${name}` : `public class ${name}`;
    const lines: string[] = [decl, '{'];
    const usedProps = new Set<string>();
    for (const [key, values] of keyValues.entries()) {
      let propName = toCSharpIdent(key, 'Property');
      if (propName === name || usedProps.has(propName)) {
        let suffix = 2;
        while (propName === name || usedProps.has(`${propName}${suffix}`)) suffix++;
        propName = `${propName}${suffix}`;
      }
      usedProps.add(propName);

      const csType = inferCSharpType(values, propName);
      const missingInSome = (keyCounts.get(key) ?? 0) < objects.length;
      const finalType = missingInSome && !csType.endsWith('?') ? `${csType}?` : csType;
      if (jsonAttr === 'stj') {
        lines.push(`    [JsonPropertyName(${JSON.stringify(key)})]`);
      } else if (jsonAttr === 'newtonsoft') {
        lines.push(`    [JsonProperty(${JSON.stringify(key)})]`);
      }
      lines.push(`    public ${finalType} ${propName} { get; set; }`);
    }
    lines.push('}');
    classes.push(lines.join('\n'));
    return name;
  };

  const inferCSharpType = (values: unknown[], keyName: string): string => {
    const objectItems: Record<string, unknown>[] = [];
    const nestedArrayItems: unknown[] = [];
    let hasNull = false;
    let hasArray = false;
    const primitives = new Set<string>();

    for (const v of values) {
      if (v === null) hasNull = true;
      else if (Array.isArray(v)) {
        hasArray = true;
        nestedArrayItems.push(...v);
      } else if (isPlainObj(v)) {
        objectItems.push(v);
      } else if (typeof v === 'string') primitives.add('string');
      else if (typeof v === 'boolean') primitives.add('bool');
      else if (typeof v === 'number') primitives.add(Number.isInteger(v) ? 'int' : 'double');
      else primitives.add('object');
    }

    if (primitives.has('int') && primitives.has('double')) {
      primitives.delete('int');
    }

    const candidates: string[] = [...primitives];
    if (objectItems.length > 0) candidates.push(buildMergedClass(objectItems, keyName));
    if (hasArray) {
      const inner = nestedArrayItems.length > 0
        ? inferCSharpType(nestedArrayItems, `${keyName}Item`)
        : 'object';
      candidates.push(`List<${inner}>`);
    }

    if (candidates.length === 0) return 'object?';
    const baseType = candidates.length === 1 ? candidates[0] : 'object';
    return hasNull && !baseType.endsWith('?') ? `${baseType}?` : baseType;
  };

  const safeRoot = toCSharpIdent(rootName || 'Root', 'Root');
  if (isPlainObj(json)) {
    buildMergedClass([json], safeRoot);
  } else {
    const rootType = inferCSharpType([json], safeRoot);
    if (!classes.length) {
      classes.push(`// Top-level JSON type: ${rootType}`);
    }
  }

  const body = classes.join('\n\n');
  const usings: string[] = [];
  if (jsonAttr === 'stj') usings.push('using System.Text.Json.Serialization;');
  else if (jsonAttr === 'newtonsoft') usings.push('using Newtonsoft.Json;');
  const header = [usings.join('\n'), namespace ? `namespace ${namespace};` : ''].filter(Boolean).join('\n\n');
  return header ? `${header}\n\n${body}` : body;
}

@Component({
  selector: 'app-json-csharp',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './json-csharp.html',
  styleUrl: './json-csharp.scss'
})
export class JsonCsharp {
  @ViewChild('inputPre') inputPre!: ElementRef<HTMLElement>;

  readonly rootName = signal('Root');
  readonly namespace = signal('MyApp.Models');
  readonly parseError = signal('');
  readonly output = signal('');
  readonly copied = signal(false);

  private jsonContent: unknown = null;
  private hasParsed = false;

  onInput(event: Event): void {
    const el = event.target as HTMLElement;
    setTimeout(() => this.process(el.innerText));
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    setTimeout(() => this.process((event.target as HTMLElement).innerText));
  }

  onNameInput(event: Event): void {
    this.rootName.set((event.target as HTMLInputElement).value);
    if (this.hasParsed) this.generate();
  }

  onNsInput(event: Event): void {
    this.namespace.set((event.target as HTMLInputElement).value);
    if (this.hasParsed) this.generate();
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private process(raw: string): void {
    if (!raw.trim()) {
      this.parseError.set('');
      this.output.set('');
      this.jsonContent = null;
      this.hasParsed = false;
      return;
    }
    try {
      this.jsonContent = JSON.parse(raw);
      this.hasParsed = true;
      this.parseError.set('');
      this.generate();
    } catch {
      this.parseError.set('Invalid JSON — please check your input.');
      this.output.set('');
      this.jsonContent = null;
      this.hasParsed = false;
    }
  }

  private generate(): void {
    this.output.set(generateCSharp(this.jsonContent, this.rootName() || 'Root', this.namespace()));
  }
}
