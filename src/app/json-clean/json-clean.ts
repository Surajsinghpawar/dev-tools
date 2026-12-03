import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { copyToClipboard } from '../shared/clipboard';

@Component({
  selector: 'app-json-clean',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './json-clean.html',
  styleUrl: './json-clean.scss'
})
export class JsonClean {
  readonly parseError = signal('');
  readonly output = signal('');
  readonly copied = signal(false);
  readonly removeNulls = signal(true);
  readonly removeEmptyStrings = signal(true);
  readonly removeEmptyArrays = signal(true);
  readonly removeEmptyObjects = signal(true);

  private jsonContent: any = null;
  private hasParsed = false;

  onInput(event: Event): void {
    setTimeout(() => this.process((event.target as HTMLElement).innerText));
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    setTimeout(() => this.process((event.target as HTMLElement).innerText));
  }

  toggleOption(opt: 'removeNulls' | 'removeEmptyStrings' | 'removeEmptyArrays' | 'removeEmptyObjects'): void {
    this[opt].set(!this[opt]());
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
    this.output.set(JSON.stringify(this.clean(this.jsonContent), null, 2));
  }

  private clean(value: any): any {
    if (Array.isArray(value)) {
      return value.map(v => this.clean(v)).filter(v => !this.shouldRemove(v));
    }
    if (value && typeof value === 'object') {
      const result: any = {};
      for (const [k, v] of Object.entries(value)) {
        const cleaned = this.clean(v);
        if (!this.shouldRemove(cleaned)) result[k] = cleaned;
      }
      return result;
    }
    return value;
  }

  private shouldRemove(v: any): boolean {
    if (v === null && this.removeNulls()) return true;
    if (v === '' && this.removeEmptyStrings()) return true;
    if (Array.isArray(v) && v.length === 0 && this.removeEmptyArrays()) return true;
    if (v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length === 0 && this.removeEmptyObjects()) return true;
    return false;
  }
}
