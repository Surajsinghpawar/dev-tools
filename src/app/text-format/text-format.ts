import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';

@Component({
  selector: 'app-text-format',
  imports: [MatCardModule, MatIconModule],
  standalone: true,
  templateUrl: './text-format.html',
  styleUrl: './text-format.scss'
})
export class TextFormat {
  readonly input = signal('');
  readonly output = signal('');
  readonly copied = signal(false);

  readonly options = {
    trimTrailingSpaces: signal(true),
    trimLeadingSpaces: signal(false),
    removeBlankLines: signal(false),
    removeDuplicates: signal(false),
    sortLines: signal(false),
    sortDesc: signal(false),
    reverseLines: signal(false),
    numberLines: signal(false),
  };

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.process();
  }

  toggle(key: keyof typeof this.options): void {
    (this.options[key] as ReturnType<typeof signal<boolean>>).set(
      !(this.options[key] as ReturnType<typeof signal<boolean>>)()
    );
    this.process();
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private process(): void {
    let lines = this.input().split('\n');
    if (this.options.trimLeadingSpaces()) lines = lines.map(l => l.trimStart());
    if (this.options.trimTrailingSpaces()) lines = lines.map(l => l.trimEnd());
    if (this.options.removeBlankLines()) lines = lines.filter(l => l.trim() !== '');
    if (this.options.removeDuplicates()) lines = [...new Set(lines)];
    if (this.options.sortLines()) lines = [...lines].sort((a, b) => this.options.sortDesc() ? b.localeCompare(a) : a.localeCompare(b));
    if (this.options.reverseLines()) lines = [...lines].reverse();
    if (this.options.numberLines()) lines = lines.map((l, i) => `${i + 1}. ${l}`);
    this.output.set(lines.join('\n'));
  }
}
