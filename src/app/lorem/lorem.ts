import { Component, computed, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { EditorPanelComponent } from '../shared/editor-panel';
import { HandoffTarget, readShareState } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';

type LoremFormat = 'plain' | 'html' | 'markdown' | 'json';

@Component({
  selector: 'app-lorem-ipsum',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, EditorPanelComponent],
  templateUrl: './lorem.html',
  styleUrl: './lorem.scss'
})
export class LoremIpsum implements OnInit {
  readonly count = signal(3);
  readonly type = signal<'chars' | 'words' | 'sentences' | 'paragraphs'>('paragraphs');
  readonly format = signal<LoremFormat>('plain');
  readonly startClassic = signal(true);
  readonly output = signal('');
  readonly copied = signal(false);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'encode', label: 'Encode / Decode', icon: 'lock_open' },
  ];

  readonly statsLabel = computed(() => {
    const out = this.output();
    if (!out) return '';
    const wc = out.trim().split(/\s+/).filter(Boolean).length;
    return `${wc} words · ${out.length} chars`;
  });

  readonly downloadFilename = computed(() => {
    const f = this.format();
    return f === 'html' ? 'lorem.html' : f === 'markdown' ? 'lorem.md' : f === 'json' ? 'lorem.json' : 'lorem.txt';
  });

  private readonly words = 'lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur'.split(' ');

  ngOnInit(): void {
    const shared = readShareState<{ count?: number; type?: 'chars' | 'words' | 'sentences' | 'paragraphs'; format?: LoremFormat; startClassic?: boolean }>();
    if (shared) {
      if (shared.type) this.type.set(shared.type);
      if (shared.format) this.format.set(shared.format);
      if (typeof shared.count === 'number') this.count.set(Math.max(1, Math.min(1000, shared.count)));
      if (typeof shared.startClassic === 'boolean') this.startClassic.set(shared.startClassic);
      this.generate();
    } else if (shouldAutoLoadExample('lorem')) {
      this.generate();
    }
  }

  setType(type: 'chars' | 'words' | 'sentences' | 'paragraphs'): void { this.type.set(type); this.generate(); }
  setFormat(fmt: LoremFormat): void { this.format.set(fmt); if (this.output()) this.generate(); }
  toggleClassic(): void { this.startClassic.update(v => !v); this.generate(); }
  setCount(event: Event): void {
    this.count.set(Math.max(1, Math.min(1000, Number((event.target as HTMLInputElement).value) || 1)));
    this.generate();
  }

  generate(): void {
    const count = this.count();
    let chunks: string[] = [];
    if (this.type() === 'chars') {
      const approxWords = Math.max(1, Math.ceil(count / 3));
      const str = this.makeWords(approxWords, this.startClassic()).slice(0, count);
      chunks = [str];
    } else if (this.type() === 'words') {
      chunks = [this.makeWords(count, this.startClassic())];
    } else if (this.type() === 'sentences') {
      chunks = Array.from({ length: count }, (_, i) => this.makeWords(12 + i % 8, i === 0 && this.startClassic()) + '.');
    } else {
      chunks = Array.from({ length: count }, (_, i) =>
        Array.from({ length: 3 + i % 3 }, (_, j) => this.makeWords(10 + j % 7, i === 0 && j === 0 && this.startClassic()) + '.').join(' ')
      );
    }

    const fmt = this.format();
    if (fmt === 'html') {
      this.output.set(chunks.map(c => `<p>${c}</p>`).join('\n'));
    } else if (fmt === 'json') {
      this.output.set(JSON.stringify(chunks, null, 2));
    } else if (fmt === 'markdown') {
      this.output.set(this.type() === 'paragraphs' ? chunks.join('\n\n') : chunks.map(c => `- ${c}`).join('\n'));
    } else {
      this.output.set(this.type() === 'sentences' ? chunks.join(' ') : chunks.join('\n\n'));
    }
  }

  clear(): void {
    this.output.set('');
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private makeWords(count: number, classicStart = false): string {
    const result = Array.from({ length: count }, (_, idx) => {
      if (classicStart && idx < 5) return this.words[idx];
      return this.words[Math.floor(Math.random() * this.words.length)];
    });
    if (result.length) result[0] = result[0].charAt(0).toUpperCase() + result[0].slice(1);
    return result.join(' ');
  }
}
