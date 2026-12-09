import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection, pasteFromClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { OutputActionsComponent } from '../../shared/output-actions';
import { ToolShellComponent } from '../../shared/tool-shell';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { convertEnumCode, EnumTargetMode } from './enum-converter.util';

const SAMPLE_CS_ENUM = `public enum OrderStatus
{
    [Description("Pending Payment")]
    Pending = 0,
    [Description("In Processing")]
    Processing = 1,
    Shipped = 2,
    Delivered = 3,
    [Display(Name = "Cancelled by User")]
    Cancelled = 99
}`;

const SAMPLE_TS_ENUM = `export enum PaymentMethod {
  CreditCard = 1,
  BankTransfer = 2,
  CashOnDelivery = 3
}`;

@Component({
  selector: 'app-enum-converter',
  imports: [MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './enum-converter.html',
  styleUrl: './enum-converter.scss'
})
export class EnumConverterTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
  ];

  readonly mode = signal<EnumTargetMode>('ts-enum-options');
  readonly csNamespace = signal('MyApp.Enums');
  readonly jsonStringEnum = signal(false);
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('enum-converter');
    const sharedState = readShareState<{
      mode?: EnumTargetMode;
      input?: string;
      csNamespace?: string;
      jsonStringEnum?: boolean;
    }>();
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    if (typeof sharedState?.csNamespace === 'string') this.csNamespace.set(sharedState.csNamespace);
    if (typeof sharedState?.jsonStringEnum === 'boolean') this.jsonStringEnum.set(sharedState.jsonStringEnum);
    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.rawInput()) {
      if (incoming && /\bexport\s+(?:enum|type|const)\b/.test(incoming)) this.mode.set('ts-to-cs');
      this.rawInput.set(initial);
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = initial;
      this.convert();
    } else if (!this.rawInput() && shouldAutoLoadExample('enum-converter')) {
      this.loadExample();
    }
  }

  readonly modes: { value: EnumTargetMode; label: string }[] = [
    { value: 'ts-enum-options',  label: 'C# → TS Enum + Options' },
    { value: 'ts-union-options', label: 'C# → TS Union + Options' },
    { value: 'ts-as-const',      label: 'C# → TS as const' },
    { value: 'java-enum',        label: 'C# → Java Enum' },
    { value: 'ts-to-cs',         label: 'TS → C# Enum' },
  ];

  readonly inputLang = computed<SyntaxLanguage>(() => this.mode() === 'ts-to-cs' ? 'typescript' : 'csharp');
  readonly outputLang = computed<SyntaxLanguage>(() => {
    const m = this.mode();
    if (m === 'ts-to-cs') return 'csharp';
    if (m === 'java-enum') return 'java';
    return 'typescript';
  });

  readonly outputFilename = computed(() => {
    const m = this.mode();
    if (m === 'ts-to-cs') return 'Enums.cs';
    if (m === 'java-enum') return 'Enums.java';
    return 'enum-options.ts';
  });

  readonly shareStateObj = computed(() => ({
    mode: this.mode(),
    input: this.rawInput(),
    csNamespace: this.csNamespace(),
    jsonStringEnum: this.jsonStringEnum(),
  }));

  onPanelPaste(text: string): void {
    this.rawInput.set(text);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = text;
    this.convert();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.onPanelPaste(payload.content);
  }

  onInput(e: Event): void {
    const el = e.target as HTMLElement;
    setTimeout(() => {
      this.rawInput.set(el.innerText);
      this.convert();
    });
  }

  onPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    insertPlainTextAtSelection(e.target as HTMLElement, text);
    setTimeout(() => {
      this.rawInput.set((e.target as HTMLElement).innerText);
      this.convert();
    });
  }

  setMode(mode: EnumTargetMode): void {
    this.mode.set(mode);
    this.convert();
  }

  onNamespaceInput(e: Event): void {
    this.csNamespace.set((e.target as HTMLInputElement).value);
    this.convert();
  }

  toggleJsonStringEnum(): void {
    this.jsonStringEnum.update(v => !v);
    this.convert();
  }

  async paste(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.rawInput.set(text);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = text;
    this.convert();
  }

  loadExample(): void {
    const sample = this.mode() === 'ts-to-cs' ? SAMPLE_TS_ENUM : SAMPLE_CS_ENUM;
    this.rawInput.set(sample);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = sample;
    this.convert();
  }

  clear(): void {
    this.rawInput.set('');
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = '';
    this.output.set('');
    this.error.set('');
  }

  swap(): void {
    const out = this.output();
    if (!out) return;
    this.mode.set(this.mode() === 'ts-to-cs' ? 'ts-enum-options' : 'ts-to-cs');
    this.rawInput.set(out);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = out;
    this.convert();
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  download(): void {
    if (!this.output()) return;
    const m = this.mode();
    const fname = m === 'ts-to-cs' ? 'Enums.cs' : m === 'java-enum' ? 'Enums.java' : 'enum-options.ts';
    downloadTextFile(fname, this.output());
  }

  private convert(): void {
    const raw = this.rawInput();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      this.output.set(
        convertEnumCode(raw, this.mode(), {
          namespace: this.csNamespace(),
          jsonStringEnum: this.jsonStringEnum(),
        })
      );
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Enum parse error');
      this.output.set('');
    }
  }
}
