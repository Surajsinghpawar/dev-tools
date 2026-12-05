import { AfterViewInit, Component, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { ToolHandoffService } from '../../shared/tool-handoff';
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
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  templateUrl: './ng-form.html',
  styleUrl: './ng-form.scss',
})
export class NgFormTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly outputMode = signal<NgFormOutputMode>('ts');
  readonly useMaterial = signal(true);
  readonly formName = signal('form');
  readonly rawInput = signal('');
  readonly tsOutput = signal('');
  readonly htmlOutput = signal('');
  readonly fieldCount = signal(0);
  readonly error = signal('');
  readonly copied = signal(false);

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('ng-form');
    if (incoming && !this.rawInput()) {
      this.rawInput.set(incoming);
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = incoming;
      this.run();
    }
  }

  inputLang(): 'json' | 'csharp' {
    return this.rawInput().trimStart().startsWith('{') ? 'json' : 'csharp';
  }

  activeOutput(): string {
    return this.outputMode() === 'ts' ? this.tsOutput() : this.htmlOutput();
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
    document.execCommand('insertText', false, text);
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
    downloadTextFile(this.outputMode() === 'ts' ? 'user-form.ts' : 'user-form.html', out);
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
      this.fieldCount.set(res.fieldCount);
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Unable to parse input');
      this.tsOutput.set('');
      this.htmlOutput.set('');
    }
  }
}
