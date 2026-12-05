import { Component, computed, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { buildShareUrl, readShareState } from '../shared/tool-handoff';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';

interface RegexMatch { value: string; index: number; groups: string[] }

const REGEX_PRESETS: { label: string; pattern: string; sample: string }[] = [
  { label: 'Email', pattern: '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}', sample: 'Contact ada@dev.io or grace.hopper@navy.mil for details.' },
  { label: 'UUID', pattern: '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', sample: 'Trace: 550e8400-e29b-41d4-a716-446655440000 and 123e4567-e89b-12d3-a456-426614174000' },
  { label: 'URL', pattern: 'https?:\\/\\/[^\\s/$.?#].[^\\s]*', sample: 'Docs at https://angular.dev/guide and http://localhost:4200/#/regex' },
  { label: 'IPv4', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', sample: 'Allowed hosts: 127.0.0.1, 10.0.24.5, 192.168.1.100' },
  { label: 'ISO Date', pattern: '\\d{4}-\\d{2}-\\d{2}', sample: 'Deploy dates: 2026-01-15 and 2026-12-05' },
];

@Component({
  selector: 'app-regex-tester',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  templateUrl: './regex.html',
  styleUrl: './regex.scss'
})
export class RegexTester implements OnInit {
  readonly presets = REGEX_PRESETS;
  readonly mode = signal<'match' | 'replace' | 'code'>('match');
  readonly codeTarget = signal<'ts' | 'csharp'>('ts');
  readonly pattern = signal('');
  readonly replacement = signal('');
  readonly text = signal('');
  readonly matches = signal<RegexMatch[]>([]);
  readonly replacedText = signal('');
  readonly error = signal('');
  readonly copied = signal(false);
  readonly shared = signal(false);
  readonly flags = signal({ g: true, i: false, m: false, s: false });

  readonly exportedCode = computed(() => {
    const p = this.pattern();
    if (!p) return '';
    const f = this.flags();
    const flagStr = `${f.g ? 'g' : ''}${f.i ? 'i' : ''}${f.m ? 'm' : ''}${f.s ? 's' : ''}`;
    if (this.codeTarget() === 'ts') {
      const escapedLit = p.replace(/\//g, '\\/');
      const rep = JSON.stringify(this.replacement() || '');
      return `// JavaScript / TypeScript\nconst regex = /${escapedLit}/${flagStr};\nconst matches = [...input.matchAll(new RegExp(${JSON.stringify(p)}, ${JSON.stringify(f.g ? flagStr : flagStr + 'g')}))];\nconst replaced = input.replace(regex, ${rep});`;
    }
    const opts: string[] = [];
    if (f.i) opts.push('RegexOptions.IgnoreCase');
    if (f.m) opts.push('RegexOptions.Multiline');
    if (f.s) opts.push('RegexOptions.Singleline');
    const optStr = opts.length ? `, ${opts.join(' | ')}` : '';
    const verbatim = p.replace(/"/g, '""');
    const repCs = (this.replacement() || '').replace(/"/g, '""');
    return `// C# (.NET)\nusing System.Text.RegularExpressions;\n\nvar regex = new Regex(@"${verbatim}"${optStr});\nvar matches = regex.Matches(input);\nvar replaced = regex.Replace(input, @"${repCs}");`;
  });

  ngOnInit(): void {
    const state = readShareState<{ pattern?: string; text?: string; replacement?: string; flags?: { g: boolean; i: boolean; m: boolean; s: boolean } }>();
    if (!state) return;
    if (state.flags) this.flags.set(state.flags);
    if (state.replacement) this.replacement.set(state.replacement);
    if (state.pattern) this.pattern.set(state.pattern);
    if (state.text) this.text.set(state.text);
    this.test();
  }

  async share(): Promise<void> {
    if (!this.pattern()) return;
    const url = buildShareUrl('regex', {
      pattern: this.pattern(),
      text: this.text(),
      replacement: this.replacement(),
      flags: this.flags(),
    });
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
    }
  }

  setMode(mode: 'match' | 'replace' | 'code'): void { this.mode.set(mode); this.test(); }
  onPattern(event: Event): void { this.pattern.set((event.target as HTMLInputElement).value); this.test(); }
  onReplacement(event: Event): void { this.replacement.set((event.target as HTMLInputElement).value); this.test(); }
  onText(event: Event): void { this.text.set((event.target as HTMLTextAreaElement).value); this.test(); }
  toggleFlag(flag: 'g' | 'i' | 'm' | 's'): void { this.flags.update(value => ({ ...value, [flag]: !value[flag] })); this.test(); }

  applyPreset(preset: { pattern: string; sample: string }): void {
    this.pattern.set(preset.pattern);
    if (!this.text()) this.text.set(preset.sample);
    this.test();
  }

  loadExample(): void {
    this.applyPreset(REGEX_PRESETS[0]);
    this.replacement.set('[email]');
  }

  clear(): void {
    this.pattern.set('');
    this.replacement.set('');
    this.text.set('');
    this.matches.set([]);
    this.replacedText.set('');
    this.error.set('');
  }

  async copy(): Promise<void> {
    const out = this.mode() === 'code'
      ? this.exportedCode()
      : this.mode() === 'replace'
        ? this.replacedText()
        : this.matches().map(m => m.value).join('\n');
    if (await copyToClipboard(out)) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private test(): void {
    const pattern = this.pattern();
    const text = this.text();
    if (!pattern || !text) {
      this.matches.set([]);
      this.replacedText.set('');
      this.error.set('');
      return;
    }
    try {
      const flagValue = Object.entries(this.flags())
        .filter(([, enabled]) => enabled)
        .map(([flag]) => flag)
        .join('');
      const regex = new RegExp(pattern, flagValue);
      const found: RegexMatch[] = [];
      if (regex.global) {
        let match: RegExpExecArray | null;
        while ((match = regex.exec(text)) !== null) {
          found.push({ value: match[0], index: match.index, groups: match.slice(1) });
          if (match[0].length === 0) {
            if (regex.lastIndex >= text.length) break;
            regex.lastIndex++;
          }
        }
      } else {
        const match = regex.exec(text);
        if (match) {
          found.push({ value: match[0], index: match.index, groups: match.slice(1) });
        }
      }
      this.matches.set(found);
      this.replacedText.set(text.replace(new RegExp(pattern, flagValue), this.replacement()));
      this.error.set('');
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'Invalid regular expression');
      this.matches.set([]);
      this.replacedText.set('');
    }
  }
}
