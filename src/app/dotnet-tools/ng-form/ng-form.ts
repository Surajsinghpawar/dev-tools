import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { OutputCopyVariant } from '../../shared/output-actions';
import { ToolShellComponent } from '../../shared/tool-shell';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { generateAngularForm, NgFormOutputMode } from './ng-form.util';

const SAMPLE_CS_DTO = `public class CreateUserRequest
{
    [Required]
    [StringLength(80, MinimumLength = 2)]
    public string FullName { get; set; }

    [Required]
    [EmailAddress]
    public string Email { get; set; }

    [Range(18, 120)]
    public int Age { get; set; }

    public string? WebsiteUrl { get; set; }

    public bool AcceptTerms { get; set; }
}`;

const SAMPLE_JSON = JSON.stringify({
  fullName: 'Ada Lovelace',
  email: 'ada@example.com',
  age: 28,
  websiteUrl: 'https://dev.example.com',
  acceptTerms: true,
}, null, 2);

@Component({
  selector: 'app-ng-form',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, ToolShellComponent, EditorPanelComponent],
  templateUrl: './ng-form.html',
  styleUrl: './ng-form.scss',
})
export class NgFormTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
  ];

  readonly outputMode = signal<NgFormOutputMode>('ts');
  readonly useMaterial = signal(true);
  readonly formName = signal('form');
  readonly rawInput = signal('');
  readonly tsOutput = signal('');
  readonly htmlOutput = signal('');
  readonly matTableOutput = signal('');
  readonly fieldCount = signal(0);
  readonly error = signal('');
  readonly copied = signal(false);

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('ng-form');
    const sharedState = readShareState<{ outputMode?: NgFormOutputMode; useMaterial?: boolean; formName?: string; input?: string }>();
    if (sharedState?.outputMode) this.outputMode.set(sharedState.outputMode);
    if (typeof sharedState?.useMaterial === 'boolean') this.useMaterial.set(sharedState.useMaterial);
    if (typeof sharedState?.formName === 'string') this.formName.set(sharedState.formName);
    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.rawInput()) {
      this.rawInput.set(initial);
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = initial;
      this.run();
    } else if (!this.rawInput() && shouldAutoLoadExample('ng-form')) {
      this.loadExample('cs');
    }
  }

  inputLang(): 'json' | 'csharp' | 'typescript' {
    const t = this.rawInput().trimStart();
    if (t.startsWith('{') || t.startsWith('[')) return 'json';
    if (/\binterface\b|^\s*[A-Za-z_]\w*\??\s*:/m.test(t)) return 'typescript';
    return 'csharp';
  }

  readonly outputFilename = computed(() => {
    const m = this.outputMode();
    if (m === 'html') return 'user-form.html';
    if (m === 'mat-table') return 'data-table.html';
    return 'user-form.ts';
  });
  readonly ngFormCopyVariants: OutputCopyVariant[] = [
    { id: 'ts', label: 'Copy Component TS', icon: 'code', action: () => void copyToClipboard(this.tsOutput()) },
    { id: 'html', label: 'Copy Template HTML', icon: 'html', action: () => void copyToClipboard(this.htmlOutput()) },
  ];

  setOutputMode(mode: NgFormOutputMode): void {
    this.outputMode.set(mode);
  }

  loadDefaultExample(): void {
    this.loadExample('cs');
  }

  onPanelPaste(text: string): void {
    this.rawInput.set(text);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = text;
    this.run();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.onPanelPaste(payload.content);
  }

  activeOutput(): string {
    const m = this.outputMode();
    if (m === 'ts') return this.tsOutput();
    if (m === 'html') return this.htmlOutput();
    if (m === 'mat-table') return this.matTableOutput();
    if (!this.tsOutput() && !this.htmlOutput()) return '';
    return `// === Component TypeScript ===\n${this.tsOutput()}\n\n<!-- === Template HTML === -->\n${this.htmlOutput()}`;
  }

  onInput(e: Event): void {
    const el = e.target as HTMLElement;
    setTimeout(() => {
      this.rawInput.set(el.innerText);
      this.run();
    });
  }

  onPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    insertPlainTextAtSelection(e.target as HTMLElement, text);
    setTimeout(() => {
      this.rawInput.set((e.target as HTMLElement).innerText);
      this.run();
    });
  }

  onFormName(e: Event): void {
    this.formName.set((e.target as HTMLInputElement).value);
    this.run();
  }

  toggleMaterial(): void {
    this.useMaterial.update(v => !v);
    this.run();
  }

  loadExample(kind: 'cs' | 'json'): void {
    const sample = kind === 'cs' ? SAMPLE_CS_DTO : SAMPLE_JSON;
    this.rawInput.set(sample);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = sample;
    this.run();
  }

  clear(): void {
    this.rawInput.set('');
    this.tsOutput.set('');
    this.htmlOutput.set('');
    this.matTableOutput.set('');
    this.fieldCount.set(0);
    this.error.set('');
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = '';
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.activeOutput())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  download(): void {
    const out = this.activeOutput();
    if (!out) return;
    const m = this.outputMode();
    downloadTextFile(m === 'ts' ? 'user-form.ts' : m === 'mat-table' ? 'data-table.html' : 'user-form.html', out);
  }

  private run(): void {
    const raw = this.rawInput();
    if (!raw.trim()) {
      this.tsOutput.set('');
      this.htmlOutput.set('');
      this.fieldCount.set(0);
      this.error.set('');
      return;
    }
    try {
      const res = generateAngularForm(raw, { formName: this.formName(), useMaterial: this.useMaterial() });
      this.tsOutput.set(res.ts);
      this.htmlOutput.set(res.html);
      this.matTableOutput.set(res.matTable);
      this.fieldCount.set(res.fieldCount);
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Unable to parse input');
      this.tsOutput.set('');
      this.htmlOutput.set('');
      this.matTableOutput.set('');
    }
  }
}
