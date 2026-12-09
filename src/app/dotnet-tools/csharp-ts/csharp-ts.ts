import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection, pasteFromClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { OutputActionsComponent } from '../../shared/output-actions';
import { ToolShellComponent } from '../../shared/tool-shell';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { csharpToTypeScript, typeScriptToCSharp } from './csharp-ts.util';

const SAMPLE_CS = `public record CreateOrderRequest(Guid CustomerId, List<OrderItemDto> Items, string? CouponCode);

public class OrderItemDto
{
    public int ProductId { get; set; }
    public string Sku { get; set; } = string.Empty;
    public decimal UnitPrice { get; set; }
    public int Quantity { get; set; }
    public Dictionary<string, string>? Attributes { get; set; }
}`;

const SAMPLE_TS = `export interface OrderSummary {
  orderId: string;
  customerName: string;
  totalAmount: number;
  isPaid: boolean;
  couponCode?: string;
  items: OrderItem[];
}`;

@Component({
  selector: 'app-csharp-ts',
  imports: [MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './csharp-ts.html',
  styleUrl: './csharp-ts.scss'
})
export class CsharpTsTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'ng-form', label: 'Reactive Form Gen', icon: 'dynamic_form' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
  ];

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('csharp-ts');
    const sharedState = readShareState<{
      direction?: 'cs-to-ts' | 'ts-to-cs';
      input?: string;
      camelCase?: boolean;
      nullableStyle?: 'optional' | 'union-null' | 'both';
      tsKind?: 'interface' | 'type';
      dateAsDate?: boolean;
      useRecords?: boolean;
      namespace?: string;
      numberType?: 'decimal' | 'int' | 'double';
      includeJsonPropertyName?: boolean;
    }>();
    if (sharedState?.direction) this.direction.set(sharedState.direction);
    if (sharedState?.camelCase !== undefined) this.camelCase.set(sharedState.camelCase);
    if (sharedState?.nullableStyle) this.nullableStyle.set(sharedState.nullableStyle);
    if (sharedState?.tsKind) this.tsKind.set(sharedState.tsKind);
    if (sharedState?.dateAsDate !== undefined) this.dateAsDate.set(sharedState.dateAsDate);
    if (sharedState?.useRecords !== undefined) this.useRecords.set(sharedState.useRecords);
    if (typeof sharedState?.namespace === 'string') this.namespace.set(sharedState.namespace);
    if (sharedState?.numberType) this.numberType.set(sharedState.numberType);
    if (sharedState?.includeJsonPropertyName !== undefined) {
      this.includeJsonPropertyName.set(sharedState.includeJsonPropertyName);
    }
    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.rawInput()) {
      if (incoming && /\b(?:export\s+)?(?:interface|type)\b/.test(incoming)) {
        this.direction.set('ts-to-cs');
      }
      this.rawInput.set(initial);
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = initial;
      this.convert();
    } else if (!this.rawInput() && shouldAutoLoadExample('csharp-ts')) {
      this.loadExample();
    }
  }

  readonly direction = signal<'cs-to-ts' | 'ts-to-cs'>('cs-to-ts');
  readonly camelCase = signal(true);
  readonly nullableStyle = signal<'optional' | 'union-null' | 'both'>('optional');
  readonly tsKind = signal<'interface' | 'type'>('interface');
  readonly dateAsDate = signal(false);
  readonly useRecords = signal(false);
  readonly namespace = signal('MyApp.Models');
  readonly numberType = signal<'decimal' | 'int' | 'double'>('decimal');
  readonly includeJsonPropertyName = signal(false);

  readonly rawInput = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  readonly inputLang = computed(() => this.direction() === 'cs-to-ts' ? 'csharp' : 'typescript');
  readonly outputLang = computed(() => this.direction() === 'cs-to-ts' ? 'typescript' : 'csharp');

  readonly shareStateObj = computed(() => ({
    direction: this.direction(),
    input: this.rawInput(),
    camelCase: this.camelCase(),
    nullableStyle: this.nullableStyle(),
    tsKind: this.tsKind(),
    dateAsDate: this.dateAsDate(),
    useRecords: this.useRecords(),
    namespace: this.namespace(),
    numberType: this.numberType(),
    includeJsonPropertyName: this.includeJsonPropertyName(),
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

  setDirection(dir: 'cs-to-ts' | 'ts-to-cs'): void {
    this.direction.set(dir);
    this.convert();
  }

  setNullableStyle(style: 'optional' | 'union-null' | 'both'): void {
    this.nullableStyle.set(style);
    this.convert();
  }

  toggleCamelCase(): void {
    this.camelCase.set(!this.camelCase());
    this.convert();
  }

  toggleRecords(): void {
    this.useRecords.set(!this.useRecords());
    this.convert();
  }

  setTsKind(kind: 'interface' | 'type'): void {
    this.tsKind.set(kind);
    this.convert();
  }

  toggleDateAsDate(): void {
    this.dateAsDate.update(v => !v);
    this.convert();
  }

  setNumberType(t: 'decimal' | 'int' | 'double'): void {
    this.numberType.set(t);
    this.convert();
  }

  toggleJsonPropertyName(): void {
    this.includeJsonPropertyName.update(v => !v);
    this.convert();
  }

  async paste(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.rawInput.set(text);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = text;
    this.convert();
  }

  onNsInput(e: Event): void {
    this.namespace.set((e.target as HTMLInputElement).value);
    this.convert();
  }

  swap(): void {
    const out = this.output();
    if (!out) return;
    const nextDir = this.direction() === 'cs-to-ts' ? 'ts-to-cs' : 'cs-to-ts';
    this.direction.set(nextDir);
    this.rawInput.set(out);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = out;
    this.convert();
  }

  loadExample(): void {
    const sample = this.direction() === 'cs-to-ts' ? SAMPLE_CS : SAMPLE_TS;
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

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  download(): void {
    if (!this.output()) return;
    const isTs = this.direction() === 'cs-to-ts';
    downloadTextFile(isTs ? 'models.ts' : 'Models.cs', this.output());
  }

  private convert(): void {
    const raw = this.rawInput();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      const result = this.direction() === 'cs-to-ts'
        ? csharpToTypeScript(raw, {
            camelCaseProps: this.camelCase(),
            nullableStyle: this.nullableStyle(),
            tsKind: this.tsKind(),
            dateAsDate: this.dateAsDate(),
          })
        : typeScriptToCSharp(raw, {
            useRecords: this.useRecords(),
            namespace: this.namespace(),
            numberType: this.numberType(),
            includeJsonPropertyName: this.includeJsonPropertyName(),
          });
      this.output.set(result);
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Conversion error');
      this.output.set('');
    }
  }
}
