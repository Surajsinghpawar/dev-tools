import { Component, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, pasteFromClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { OutputActionsComponent } from '../shared/output-actions';
import { ToolShellComponent } from '../shared/tool-shell';
import { EditorPanelComponent } from '../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';

function safeInjectHandoff(): ToolHandoffService | null {
  try {
    return inject(ToolHandoffService, { optional: true });
  } catch {
    return null;
  }
}

const SAMPLE_LINES = `  apple
  banana
  apple
  cherry

  date  `;

@Component({
  selector: 'app-text-format',
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './text-format.html',
  styleUrl: './text-format.scss'
})
export class TextFormat implements OnInit {
  private readonly handoff = safeInjectHandoff();
  readonly sendTargets: HandoffTarget[] = [
    { path: 'sql-in', label: 'IN Clause Builder', icon: 'playlist_add_check' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'encode', label: 'Encode / Decode', icon: 'lock_open' },
    { path: 'hash', label: 'Hash & Checksum', icon: 'tag' },
    { path: 'regex', label: 'Regex Tester', icon: 'search' },
  ];

  readonly scope = signal<'line' | 'word'>('line');
  readonly prefix = signal('');
  readonly suffix = signal('');
  readonly joinLines = signal(false);
  readonly joinSeparator = signal(', ');
  readonly caseInsensitive = signal(false);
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
    const incoming = this.handoff?.consume('text-format') ?? null;
    const sharedState = readShareState<{
      input?: string;
      scope?: 'line' | 'word';
      prefix?: string;
      suffix?: string;
      joinLines?: boolean;
      joinSeparator?: string;
      caseInsensitive?: boolean;
    }>();
    if (sharedState?.scope) this.scope.set(sharedState.scope);
    if (typeof sharedState?.prefix === 'string') this.prefix.set(sharedState.prefix);
    if (typeof sharedState?.suffix === 'string') this.suffix.set(sharedState.suffix);
    if (typeof sharedState?.joinLines === 'boolean') this.joinLines.set(sharedState.joinLines);
    if (typeof sharedState?.joinSeparator === 'string') this.joinSeparator.set(sharedState.joinSeparator);
    if (typeof sharedState?.caseInsensitive === 'boolean') this.caseInsensitive.set(sharedState.caseInsensitive);

    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.input()) {
      this.input.set(initial);
      this.process();
    } else if (!this.input() && shouldAutoLoadExample('text-format')) {
      this.loadExample();
    }
  }

  toggleCaseInsensitive(): void {
    this.caseInsensitive.update(v => !v);
    this.process();
  }

  swapOutputToInput(): void {
    const out = this.output();
    if (!out) return;
    this.input.set(out);
    this.process();
  }

  onPanelPaste(text: string): void {
    this.input.set(text);
    this.process();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.onPanelPaste(payload.content);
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

    const cmp = (a: string, b: string) =>
      this.caseInsensitive()
        ? a.localeCompare(b, undefined, { sensitivity: 'base' })
        : a.localeCompare(b);
    const dedupe = (list: string[]) => {
      if (!this.caseInsensitive()) return [...new Set(list)];
      const seen = new Set<string>();
      return list.filter(item => {
        const k = item.toLowerCase();
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      });
    };

    if (this.scope() === 'word') {
      lines = lines.map(line => {
        let words = line.split(/\s+/).filter(Boolean);
        if (this.options.removeDuplicates()) words = dedupe(words);
        if (this.options.sortLines()) {
          words.sort((a, b) => this.options.sortDesc() ? cmp(b, a) : cmp(a, b));
        }
        if (this.options.reverseLines()) words.reverse();
        return words.map(word => `${pre}${word}${suf}`).join(' ');
      });
    } else {
      if (pre || suf) lines = lines.map(line => `${pre}${line}${suf}`);
      if (this.options.removeDuplicates()) lines = dedupe(lines);
      if (this.options.sortLines()) {
        lines = [...lines].sort((a, b) => this.options.sortDesc() ? cmp(b, a) : cmp(a, b));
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
