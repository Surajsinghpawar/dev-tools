import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { OutputActionsComponent } from '../shared/output-actions';
import { ToolShellComponent } from '../shared/tool-shell';
import { EditorPanelComponent } from '../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';

type CaseType = 'upper' | 'lower' | 'title' | 'sentence' | 'camel' | 'pascal' | 'snake' | 'kebab' | 'constant' | 'dot' | 'train';

@Component({
  selector: 'app-text-case',
  imports: [MatCardModule, MatIconModule, OutputActionsComponent, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './text-case.html',
  styleUrl: './text-case.scss'
})
export class TextCase implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly input = signal('');
  readonly lineByLine = signal(true);
  readonly activeAllFormat = signal<CaseType>('camel');
  readonly copied = signal<CaseType | null>(null);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
    { path: 'sql-in', label: 'IN Clause Builder', icon: 'playlist_add_check' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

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
    { type: 'dot',      label: 'dot.case',      example: 'hello.world' },
    { type: 'train',    label: 'Train-Case',    example: 'Hello-World' },
  ];

  readonly allCasesText = computed(() => {
    if (!this.input()) return '';
    return this.cases.map(c => `# ${c.label}\n${this.convert(c.type)}`).join('\n\n');
  });

  ngOnInit(): void {
    const incoming = this.handoff.consume('text-case');
    const sharedState = readShareState<{ input?: string; lineByLine?: boolean }>();
    if (typeof sharedState?.lineByLine === 'boolean') this.lineByLine.set(sharedState.lineByLine);
    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.input()) {
      this.input.set(initial);
    } else if (!this.input() && shouldAutoLoadExample('text-case')) {
      this.loadExample();
    }
  }

  onPanelPaste(text: string): void { this.input.set(text); }
  onPanelFileLoad(payload: { filename: string; content: string }): void { this.input.set(payload.content); }

  onInput(e: Event): void { this.input.set((e.target as HTMLTextAreaElement).value); }
  toggleLineByLine(): void { this.lineByLine.update(v => !v); }
  loadExample(): void { this.input.set('customer_order_summary_v2\nshipping_address_line1\npayment_status_code'); }
  clear(): void { this.input.set(''); }

  convert(type: CaseType): string {
    const text = this.input();
    if (!text) return '';
    if (this.lineByLine() && text.includes('\n')) {
      return text.split(/\r?\n/).map(line => line.trim() ? this.convertSingle(line, type) : '').join('\n');
    }
    return this.convertSingle(text, type);
  }

  private convertSingle(text: string, type: CaseType): string {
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
      case 'dot':      return this.toWords(text).map(w => w.toLowerCase()).join('.');
      case 'train':    return this.toWords(text).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('-');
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
