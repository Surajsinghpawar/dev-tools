import { Component, ElementRef, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { copyToClipboard } from '../shared/clipboard';

function toPascalIdent(str: string, fallback = 'Item'): string {
  const cleaned = str
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^A-Za-z0-9_$\s\-]/g, ' ')
    .split(/[\s_\-]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('');
  if (!cleaned) return fallback;
  return /^[A-Za-z_$]/.test(cleaned) ? cleaned : `_${cleaned}`;
}

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Generates deduplicated TypeScript interfaces with union & optional field inference. */
export function generateTypeScript(json: unknown, rootName = 'Root', useTypeAlias = false): string {
  const interfaces: string[] = [];
  const usedNames = new Set<string>();

  const claimName = (desired: string): string => {
    let candidate = toPascalIdent(desired, 'Model');
    if (!usedNames.has(candidate)) {
      usedNames.add(candidate);
      return candidate;
    }
    let idx = 2;
    while (usedNames.has(`${candidate}${idx}`)) idx++;
    const unique = `${candidate}${idx}`;
    usedNames.add(unique);
    return unique;
  };

  const buildMergedInterface = (objects: Record<string, unknown>[], desiredName: string): string => {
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

    const lines: string[] = [useTypeAlias ? `export type ${name} = {` : `export interface ${name} {`];
    for (const [key, values] of keyValues.entries()) {
      const optional = (keyCounts.get(key) ?? 0) < objects.length ? '?' : '';
      const propKey = /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(key) ? key : JSON.stringify(key);
      const tsType = inferUnionType(values, toPascalIdent(key));
      lines.push(`  ${propKey}${optional}: ${tsType};`);
    }
    lines.push(useTypeAlias ? '};' : '}');
    interfaces.push(lines.join('\n'));
    return name;
  };

  const inferUnionType = (values: unknown[], keyName: string): string => {
    const objectItems: Record<string, unknown>[] = [];
    const primitives = new Set<string>();
    const nestedArrayItems: unknown[] = [];
    let hasArray = false;

    for (const v of values) {
      if (v === null) primitives.add('null');
      else if (Array.isArray(v)) {
        hasArray = true;
        nestedArrayItems.push(...v);
      } else if (isPlainObject(v)) {
        objectItems.push(v);
      } else {
        primitives.add(typeof v);
      }
    }

    const parts: string[] = [...primitives];
    if (objectItems.length > 0) {
      parts.push(buildMergedInterface(objectItems, keyName));
    }
    if (hasArray) {
      if (nestedArrayItems.length === 0) {
        parts.push('unknown[]');
      } else {
        const inner = inferUnionType(nestedArrayItems, `${keyName}Item`);
        parts.push(inner.includes(' | ') ? `(${inner})[]` : `${inner}[]`);
      }
    }
    return parts.length ? parts.join(' | ') : 'unknown';
  };

  const safeRoot = toPascalIdent(rootName || 'Root', 'Root');
  if (isPlainObject(json)) {
    buildMergedInterface([json], safeRoot);
    return interfaces.join('\n\n');
  }

  const rootType = inferUnionType([json], `${safeRoot}Item`);
  interfaces.push(`export type ${safeRoot} = ${rootType};`);
  return interfaces.join('\n\n');
}

@Component({
  selector: 'app-json-ts',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './json-ts.html',
  styleUrl: './json-ts.scss'
})
export class JsonTs {
  @ViewChild('inputPre') inputPre!: ElementRef<HTMLElement>;

  readonly rootName = signal('Root');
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
    this.output.set(generateTypeScript(this.jsonContent, this.rootName() || 'Root'));
  }
}
