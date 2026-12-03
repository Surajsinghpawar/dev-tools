import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';

@Component({
  selector: 'app-json-flatten',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './json-flatten.html',
  styleUrl: './json-flatten.scss'
})
export class JsonFlatten {
  readonly mode = signal<'flatten' | 'unflatten'>('flatten');
  readonly separator = signal('.');
  readonly parseError = signal('');
  readonly output = signal('');
  readonly copied = signal(false);

  private jsonContent: any = null;

  onInput(event: Event): void {
    setTimeout(() => this.process((event.target as HTMLElement).innerText));
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    setTimeout(() => this.process((event.target as HTMLElement).innerText));
  }

  onSepInput(event: Event): void {
    this.separator.set((event.target as HTMLInputElement).value || '.');
    if (this.jsonContent) this.generate();
  }

  setMode(m: 'flatten' | 'unflatten'): void {
    this.mode.set(m);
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
    try {
      const result = this.mode() === 'flatten'
        ? this.flatten(this.jsonContent, '', this.separator())
        : this.unflatten(this.jsonContent, this.separator());
      this.output.set(JSON.stringify(result, null, 2));
      this.parseError.set('');
    } catch (e: any) {
      this.parseError.set(e.message ?? 'Conversion error');
      this.output.set('');
    }
  }

  private flatten(obj: any, prefix: string, sep: string): any {
    const result: any = {};
    for (const [key, value] of Object.entries(obj)) {
      const newKey = prefix ? `${prefix}${sep}${key}` : key;
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        Object.assign(result, this.flatten(value, newKey, sep));
      } else {
        result[newKey] = value;
      }
    }
    return result;
  }

  private unflatten(obj: any, sep: string): any {
    const result: any = {};
    for (const [key, value] of Object.entries(obj)) {
      const parts = key.split(sep);
      let current = result;
      for (let i = 0; i < parts.length - 1; i++) {
        if (!current[parts[i]]) current[parts[i]] = {};
        current = current[parts[i]];
      }
      current[parts[parts.length - 1]] = value;
    }
    return result;
  }
}
