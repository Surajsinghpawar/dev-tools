import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';

type CaseType = 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant';

@Component({
  selector: 'app-text-case',
  imports: [MatCardModule, MatIconModule],
  standalone: true,
  templateUrl: './text-case.html',
  styleUrl: './text-case.scss'
})
export class TextCase {
  readonly input = signal('');
  readonly copied = signal<CaseType | null>(null);

  readonly cases: { type: CaseType; label: string; example: string }[] = [
    { type: 'upper',    label: 'UPPER CASE',    example: 'HELLO WORLD' },
    { type: 'lower',    label: 'lower case',    example: 'hello world' },
    { type: 'title',    label: 'Title Case',    example: 'Hello World' },
    { type: 'sentence', label: 'Sentence case', example: 'Hello world' },
    { type: 'camel',    label: 'camelCase',     example: 'helloWorld' },
    { type: 'pascal',   label: 'PascalCase',    example: 'HelloWorld' },
    { type: 'snake',    label: 'snake_case',    example: 'hello_world' },
    { type: 'kebab',    label: 'kebab-case',    example: 'hello-world' },
    { type: 'constant', label: 'CONSTANT_CASE', example: 'HELLO_WORLD' },
  ];

  onInput(e: Event): void { this.input.set((e.target as HTMLTextAreaElement).value); }
  loadExample(): void { this.input.set('customer_order_summary_v2'); }
  clear(): void { this.input.set(''); }

  convert(type: CaseType): string {
    const text = this.input();
    if (!text) return '';
    switch (type) {
      case 'upper':    return text.toUpperCase();
      case 'lower':    return text.toLowerCase();
      case 'title':    return text.replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
      case 'sentence':
        return text
          .toLowerCase()
          .replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, m => m.toUpperCase());
      case 'camel':    return this.toWords(text).map((w, i) => i === 0 ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
      case 'pascal':   return this.toWords(text).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
      case 'snake':    return this.toWords(text).map(w => w.toLowerCase()).join('_');
      case 'kebab':    return this.toWords(text).map(w => w.toLowerCase()).join('-');
      case 'constant': return this.toWords(text).map(w => w.toUpperCase()).join('_');
    }
  }

  async copy(type: CaseType): Promise<void> {
    if (await copyToClipboard(this.convert(type))) {
      this.copied.set(type);
      setTimeout(() => this.copied.set(null), 2000);
    }
  }

  private toWords(text: string): string[] {
    return text
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[\s_\-\/\.\,]+/)
      .filter(Boolean);
  }
}
