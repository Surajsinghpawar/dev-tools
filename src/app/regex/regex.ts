import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { EditorPanelComponent } from '../shared/editor-panel';
import { OutputCopyVariant } from '../shared/output-actions';
import { buildShareUrl, HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../syntax-highlight/syntax-highlight.pipe';

interface RegexMatch {
  value: string;
  index: number;
  groups: string[];
  namedGroups: Array<{ key: string; value: string }>;
}

const REGEX_PRESETS: { label: string; pattern: string; sample: string }[] = [
  { label: 'Email', pattern: '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\\.[A-Za-z]{2,}', sample: 'Contact ada@dev.io or grace.hopper@navy.mil for details.' },
  { label: 'UUID', pattern: '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}', sample: 'Trace: 550e8400-e29b-41d4-a716-446655440000 and 123e4567-e89b-12d3-a456-426614174000' },
  { label: 'URL', pattern: 'https?:\\/\\/[^\\s/$.?#].[^\\s]*', sample: 'Docs at https://angular.dev/guide and http://localhost:4200/#/regex' },
  { label: 'IPv4', pattern: '\\b(?:\\d{1,3}\\.){3}\\d{1,3}\\b', sample: 'Allowed hosts: 127.0.0.1, 10.0.24.5, 192.168.1.100' },
  { label: 'Named Date', pattern: '(?<year>\\d{4})-(?<month>\\d{2})-(?<day>\\d{2})', sample: 'Deploy dates: 2026-01-15 and 2026-12-05' },
];

@Component({
  selector: 'app-regex-tester',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  templateUrl: './regex.html',
  styleUrl: './regex.scss'
})
export class RegexTester implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly presets = REGEX_PRESETS;
  readonly mode = signal<'match' | 'replace' | 'code'>('match');
  readonly matchView = signal<'list' | 'highlight'>('list');
  readonly codeTarget = signal<'ts' | 'csharp' | 'java'>('ts');
  readonly codeSyntax = computed<SyntaxLanguage>(() => this.codeTarget() === 'ts' ? 'typescript' : this.codeTarget() as SyntaxLanguage);
  readonly pattern = signal('');
  readonly replacement = signal('');
  readonly text = signal('');
  readonly matches = signal<RegexMatch[]>([]);
  readonly replacedText = signal('');
  readonly error = signal('');
  readonly copied = signal(false);
  readonly shared = signal(false);
  readonly flags = signal({ g: true, i: false, m: false, s: false, u: false });

  readonly sendTargets: HandoffTarget[] = [
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly matchesSummary = computed(() =>
    this.mode() === 'match' && this.matches().length
      ? `${this.matches().length} ${this.matches().length === 1 ? 'match' : 'matches'}`
      : ''
  );

  readonly regexCopyVariants: OutputCopyVariant[] = [
    { id: 'matches-json', label: 'Copy Matches as JSON', icon: 'data_object', action: () => void copyToClipboard(JSON.stringify(this.matches(), null, 2)) },
    { id: 'pattern-flags', label: 'Copy Pattern /Flags', icon: 'code', action: () => void copyToClipboard(`/${this.pattern()}/${Object.entries(this.flags()).filter(([, v]) => v).map(([k]) => k).join('')}`) },
  ];

  onPanelPaste(text: string): void {
    this.text.set(text);
    this.test();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.text.set(payload.content);
    this.test();
  }

  clearTestString(): void {
    this.text.set('');
    this.test();
  }

  readonly highlightedSegments = computed(() => {
    const raw = this.text();
    const list = this.matches();
    if (!raw || !list.length) return [{ text: raw, hit: false }];
    const sorted = [...list].filter(m => m.value.length > 0).sort((a, b) => a.index - b.index);
    const out: Array<{ text: string; hit: boolean }> = [];
    let cursor = 0;
    for (const m of sorted) {
      if (m.index < cursor) continue;
      if (m.index > cursor) out.push({ text: raw.slice(cursor, m.index), hit: false });
      out.push({ text: raw.slice(m.index, m.index + m.value.length), hit: true });
      cursor = m.index + m.value.length;
    }
    if (cursor < raw.length) out.push({ text: raw.slice(cursor), hit: false });
    return out;
  });

  readonly activePayload = computed(() => {
    if (this.mode() === 'code') return this.exportedCode();
    if (this.mode() === 'replace') return this.replacedText();
    return this.matches().map(m => m.value).join('\n');
  });

  readonly downloadFilename = computed(() => {
    if (this.mode() === 'code') {
      const ext = this.codeTarget() === 'java' ? 'java' : this.codeTarget() === 'csharp' ? 'cs' : 'ts';
      return `regex-snippet.${ext}`;
    }
    return this.mode() === 'replace' ? 'replaced.txt' : 'regex-matches.txt';
  });

  readonly exportedCode = computed(() => {
    const p = this.pattern();
    if (!p) return '';
    const f = this.flags();
    const flagStr = `${f.g ? 'g' : ''}${f.i ? 'i' : ''}${f.m ? 'm' : ''}${f.s ? 's' : ''}${f.u ? 'u' : ''}`;
    if (this.codeTarget() === 'ts') {
      const escapedLit = p.replace(/\//g, '\\/');
      const rep = JSON.stringify(this.replacement() || '');
      return `// JavaScript / TypeScript\nconst regex = /${escapedLit}/${flagStr};\nconst matches = [...input.matchAll(new RegExp(${JSON.stringify(p)}, ${JSON.stringify(f.g ? flagStr : flagStr + 'g')}))];\nconst replaced = input.replace(regex, ${rep});`;
    }
    if (this.codeTarget() === 'java') {
      const javaOpts: string[] = [];
      if (f.i) javaOpts.push('Pattern.CASE_INSENSITIVE');
      if (f.m) javaOpts.push('Pattern.MULTILINE');
      if (f.s) javaOpts.push('Pattern.DOTALL');
      const optArg = javaOpts.length ? `, ${javaOpts.join(' | ')}` : '';
      const escaped = JSON.stringify(p);
      const repJava = JSON.stringify(this.replacement() || '');
      return `// Java 21 (java.util.regex)\nimport java.util.regex.Matcher;\nimport java.util.regex.Pattern;\n\nPattern pattern = Pattern.compile(${escaped}${optArg});\nMatcher matcher = pattern.matcher(input);\nwhile (matcher.find()) {\n    String match = matcher.group();\n}\nString replaced = matcher.replace${f.g ? 'All' : 'First'}(${repJava});`;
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
    const incoming = this.handoff.consume('regex');
    const state = readShareState<{
      mode?: 'match' | 'replace' | 'code';
      codeTarget?: 'ts' | 'csharp' | 'java';
      pattern?: string;
      text?: string;
      replacement?: string;
      flags?: { g: boolean; i: boolean; m: boolean; s: boolean; u?: boolean };
    }>();
    if (incoming) {
      this.text.set(incoming);
      this.test();
      return;
    }
    if (state) {
      if (state.mode) this.mode.set(state.mode);
      if (state.codeTarget) this.codeTarget.set(state.codeTarget);
      if (state.flags) this.flags.set({ ...state.flags, u: Boolean(state.flags.u) });
      if (state.replacement) this.replacement.set(state.replacement);
      if (state.pattern) this.pattern.set(state.pattern);
      if (state.text) this.text.set(state.text);
      this.test();
    } else if (shouldAutoLoadExample('regex')) {
      this.loadExample();
    }
  }

  async share(): Promise<void> {
    if (!this.pattern()) return;
    const url = buildShareUrl('regex', {
      mode: this.mode(),
      codeTarget: this.codeTarget(),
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
  toggleFlag(flag: 'g' | 'i' | 'm' | 's' | 'u'): void { this.flags.update(value => ({ ...value, [flag]: !value[flag] })); this.test(); }

  applyPreset(preset: { pattern: string; sample: string }): void {
    this.pattern.set(preset.pattern);
    if (!this.text()) this.text.set(preset.sample);
    this.test();
  }

  loadExample(): void {
    this.applyPreset(REGEX_PRESETS[4]);
    this.replacement.set('$<day>/$<month>/$<year>');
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

  private toMatchEntry(match: RegExpExecArray): RegexMatch {
    const namedGroups = match.groups
      ? Object.entries(match.groups).map(([key, value]) => ({ key, value: value ?? '' }))
      : [];
    return {
      value: match[0],
      index: match.index,
      groups: match.slice(1).map(g => g ?? ''),
      namedGroups,
    };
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
          found.push(this.toMatchEntry(match));
          if (match[0].length === 0) {
            if (regex.lastIndex >= text.length) break;
            regex.lastIndex++;
          }
        }
      } else {
        const match = regex.exec(text);
        if (match) {
          found.push(this.toMatchEntry(match));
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
