import { Component, ElementRef, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';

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

  private jsonContent: any = null;

  onInput(event: Event): void {
    // For paste events, read after a tick so DOM is updated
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
    const interfaces: string[] = [];
    this.buildInterface(this.jsonContent, this.rootName() || 'Root', interfaces);
    this.output.set(interfaces.join('\n\n'));
  }

  private buildInterface(obj: any, name: string, interfaces: string[]): void {
    if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return;

    const lines: string[] = [`export interface ${name} {`];
    for (const [key, value] of Object.entries(obj)) {
      const tsType = this.inferType(value, this.toPascal(key), interfaces);
      lines.push(`  ${key}: ${tsType};`);
    }
    lines.push('}');
    // unshift so nested interfaces appear before the parent
    interfaces.unshift(lines.join('\n'));
  }

  private inferType(value: any, keyName: string, interfaces: string[]): string {
    if (value === null) return 'null';
    if (Array.isArray(value)) {
      if (value.length === 0) return 'any[]';
      const itemType = this.inferType(value[0], `${keyName}Item`, interfaces);
      return `${itemType}[]`;
    }
    if (typeof value === 'object') {
      this.buildInterface(value, keyName, interfaces);
      return keyName;
    }
    return typeof value;
  }

  private toPascal(str: string): string {
    return str
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .split(/[\s_\-]+/)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join('');
  }
}
