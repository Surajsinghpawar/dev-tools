import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-lorem-ipsum',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  templateUrl: './lorem.html',
  styleUrl: './lorem.scss'
})
export class LoremIpsum {
  readonly count = signal(3);
  readonly type = signal<'chars' | 'words' | 'sentences' | 'paragraphs'>('paragraphs');
  readonly output = signal('');
  readonly copied = signal(false);

  private readonly words = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur'.split(' ');

  setType(type: 'chars' | 'words' | 'sentences' | 'paragraphs'): void { this.type.set(type); this.generate(); }
  setCount(event: Event): void { this.count.set(Math.max(1, Math.min(1000, Number((event.target as HTMLInputElement).value) || 1))); }

  generate(): void {
    const count = this.count();
    if(this.type() === 'chars') {
      this.output.set(this.makeWords(count));
    } else if (this.type() === 'words') {
      this.output.set(this.makeWords(count));
    } else if (this.type() === 'sentences') {
      this.output.set(Array.from({ length: count }, (_, i) => this.makeWords(12 + i % 8) + '.').join(' '));
    } else {
      this.output.set(Array.from({ length: count }, (_, i) => Array.from({ length: 3 + i % 3 }, (_, j) => this.makeWords(10 + j % 7) + '.').join(' ')).join('\n\n'));
    }
  }

  async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.output());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  private makeWords(count: number): string {
    if(this.type() === 'chars') {
      const result = Array.from({ length: count }, () => this.words[Math.floor(Math.random() * this.words.length)]);
      if (result.length) result[0] = result[0].charAt(0).toUpperCase() + result[0].slice(1);
      return result.join(' ').substring(0, count);
    }
    const result = Array.from({ length: count }, () => this.words[Math.floor(Math.random() * this.words.length)]);
    if (result.length) result[0] = result[0].charAt(0).toUpperCase() + result[0].slice(1);
    return result.join(' ');
  }
}
