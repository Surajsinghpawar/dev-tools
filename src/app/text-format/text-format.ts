import { Component, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard, pasteFromClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';

const SAMPLE_LINES = `  apple
  banana
  apple
  cherry

  date  `;

@Component({
  selector: 'app-text-format',
  imports: [MatCardModule, MatIconModule],
  standalone: true,
  templateUrl: './text-format.html',
  styleUrl: './text-format.scss'
})
export class TextFormat implements OnInit {
  readonly scope = signal<'line' | 'word'>('line');
  readonly prefix = signal('');
  readonly suffix = signal('');
  readonly joinLines = signal(false);
  readonly joinSeparator = signal(', ');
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

  ngOnInit(): void {
    const loc = (globalThis.location?.hash || globalThis.location?.pathname || '');
    if (loc.includes('line-transformer')) {
      this.scope.set('word');
    }
  }

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.process();
  }

  setScope(scope: 'line' | 'word'): void {
    this.scope.set(scope);
    this.process();
  }

  onPrefix(e: Event): void {
    this.prefix.set((e.target as HTMLInputElement).value);
    this.process();
  }

  onSuffix(e: Event): void {
    this.suffix.set((e.target as HTMLInputElement).value);
    this.process();
  }

  toggleJoin(): void {
    this.joinLines.update(v => !v);
    this.process();
  }

  onJoinSeparator(e: Event): void {
    this.joinSeparator.set((e.target as HTMLInputElement).value);
    this.process();
  }

  toggle(key: keyof typeof this.options): void {
    (this.options[key] as ReturnType<typeof signal<boolean>>).set(
      !(this.options[key] as ReturnType<typeof signal<boolean>>)()
    );
    this.process();
  }

  loadExample(): void {
    this.input.set(SAMPLE_LINES);
    this.options.trimLeadingSpaces.set(true);
    this.options.trimTrailingSpaces.set(true);
    this.options.removeBlankLines.set(true);
    this.options.removeDuplicates.set(true);
    this.process();
  }

  async paste(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text !== null) {
      this.input.set(text);
      this.process();
    }
  }

  clear(): void {
    this.input.set('');
    this.output.set('');
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  download(): void {
    downloadTextFile('formatted-text.txt', this.output());
  }

  private process(): void {
    const raw = this.input();
    if (!raw) {
      this.output.set('');
      return;
    }

    let lines = raw.split('\n');
    if (this.options.trimLeadingSpaces()) lines = lines.map(l => l.trimStart());
    if (this.options.trimTrailingSpaces()) lines = lines.map(l => l.trimEnd());
    if (this.options.removeBlankLines()) lines = lines.filter(l => l.trim() !== '');

    const pre = this.prefix();
    const suf = this.suffix();

    if (this.scope() === 'word') {
      lines = lines.map(line => {
        let words = line.split(/\s+/).filter(Boolean);
        if (this.options.removeDuplicates()) words = [...new Set(words)];
        if (this.options.sortLines()) {
          words.sort((a, b) => this.options.sortDesc() ? b.localeCompare(a) : a.localeCompare(b));
        }
        if (this.options.reverseLines()) words.reverse();
        return words.map(word => `${pre}${word}${suf}`).join(' ');
      });
    } else {
      if (pre || suf) lines = lines.map(line => `${pre}${line}${suf}`);
      if (this.options.removeDuplicates()) lines = [...new Set(lines)];
      if (this.options.sortLines()) {
        lines = [...lines].sort((a, b) => this.options.sortDesc() ? b.localeCompare(a) : a.localeCompare(b));
      }
      if (this.options.reverseLines()) lines = [...lines].reverse();
    }

    if (this.joinLines()) {
      lines = [lines.join(this.joinSeparator())];
    }
    if (this.options.numberLines()) {
      lines = lines.map((l, i) => `${i + 1}. ${l}`);
    }
    this.output.set(lines.join('\n'));
  }
}
