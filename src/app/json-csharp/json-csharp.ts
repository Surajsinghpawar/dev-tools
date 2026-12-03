import { Component, ElementRef, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';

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

  private jsonContent: any = null;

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
    if (this.jsonContent) this.generate();
  }

  onNsInput(event: Event): void {
    this.namespace.set((event.target as HTMLInputElement).value);
    if (this.jsonContent) this.generate();
  }

  async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.output());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  private process(raw: string): void {
    if (!raw.trim()) {
      this.parseError.set('');
      this.output.set('');
      this.jsonContent = null;
      return;
    }
    try {
      this.jsonContent = JSON.parse(raw);
      this.parseError.set('');
      this.generate();
    } catch {
      this.parseError.set('Invalid JSON — please check your input.');
      this.output.set('');
      this.jsonContent = null;
    }
  }

  private generate(): void {
    const classes: string[] = [];
    this.buildClass(this.jsonContent, this.rootName() || 'Root', classes);
    const ns = this.namespace();
    const body = classes.join('\n\n');
    this.output.set(ns ? `namespace ${ns};\n\n${body}` : body);
  }

  private buildClass(obj: any, name: string, classes: string[]): void {
    if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return;

    const lines: string[] = [`public class ${name}`, '{'];
    for (const [key, value] of Object.entries(obj)) {
      const propName = this.toPascal(key);
      const csType = this.inferType(value, propName, classes);
      lines.push(`    public ${csType} ${propName} { get; set; }`);
    }
    lines.push('}');
    classes.unshift(lines.join('\n'));
  }

  private inferType(value: any, keyName: string, classes: string[]): string {
    if (value === null) return 'object?';
    if (Array.isArray(value)) {
      if (value.length === 0) return 'List<object>';
      const itemType = this.inferType(value[0], `${keyName}Item`, classes);
      return `List<${itemType}>`;
    }
    if (typeof value === 'object') {
      this.buildClass(value, keyName, classes);
      return keyName;
    }
    switch (typeof value) {
      case 'string':  return 'string';
      case 'number':  return Number.isInteger(value) ? 'int' : 'double';
      case 'boolean': return 'bool';
      default:        return 'object';
    }
  }

  private toPascal(str: string): string {
    return str
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .split(/[\s_\-]+/)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join('');
  }
}
