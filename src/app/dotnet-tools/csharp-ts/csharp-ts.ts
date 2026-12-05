import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { ToolHandoffService } from '../../shared/tool-handoff';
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
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './csharp-ts.html',
  styleUrl: './csharp-ts.scss'
})
export class CsharpTsTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('csharp-ts');
    if (incoming && !this.rawInput()) {
      if (/\b(?:export\s+)?interface\b/.test(incoming)) {
        this.direction.set('ts-to-cs');
      }
      this.rawInput.set(incoming);
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = incoming;
      this.convert();
    }
  }

  readonly direction = signal<'cs-to-ts' | 'ts-to-cs'>('cs-to-ts');
  readonly camelCase = signal(true);
  readonly nullableStyle = signal<'optional' | 'union-null' | 'both'>('optional');
  readonly useRecords = signal(false);
  readonly namespace = signal('MyApp.Models');

  readonly rawInput = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  readonly inputLang = computed(() => this.direction() === 'cs-to-ts' ? 'csharp' : 'typescript');
  readonly outputLang = computed(() => this.direction() === 'cs-to-ts' ? 'typescript' : 'csharp');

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
    document.execCommand('insertText', false, text);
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
        ? csharpToTypeScript(raw, { camelCaseProps: this.camelCase(), nullableStyle: this.nullableStyle() })
        : typeScriptToCSharp(raw, { useRecords: this.useRecords(), namespace: this.namespace() });
      this.output.set(result);
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Conversion error');
      this.output.set('');
    }
  }
}
