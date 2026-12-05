import { Component, computed, ElementRef, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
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
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './enum-converter.html',
  styleUrl: './enum-converter.scss'
})
export class EnumConverterTool {
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly mode = signal<EnumTargetMode>('ts-enum-options');
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  readonly modes: { value: EnumTargetMode; label: string }[] = [
    { value: 'ts-enum-options',  label: 'C# → TS Enum + Options' },
    { value: 'ts-union-options', label: 'C# → TS Union + Options' },
    { value: 'ts-to-cs',         label: 'TS Enum → C# Enum' },
  ];

  readonly inputLang = computed(() => this.mode() === 'ts-to-cs' ? 'typescript' : 'csharp');
  readonly outputLang = computed(() => this.mode() === 'ts-to-cs' ? 'csharp' : 'typescript');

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

  setMode(mode: EnumTargetMode): void {
    this.mode.set(mode);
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
    downloadTextFile(this.mode() === 'ts-to-cs' ? 'Enum.cs' : 'enum-options.ts', this.output());
  }

  private convert(): void {
    const raw = this.rawInput();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      this.output.set(convertEnumCode(raw, this.mode()));
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Enum parse error');
      this.output.set('');
    }
  }
}
