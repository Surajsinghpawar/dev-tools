import { AfterViewInit, Component, computed, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { generateCSharp } from '../json-csharp/json-csharp';
import { generateTypeScript } from '../json-ts/json-ts';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { SendToMenuComponent } from '../shared/send-to';
import { HandoffTarget, ToolHandoffService } from '../shared/tool-handoff';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';

const SAMPLE_JSON = `{
  "orderId": "ord_1042",
  "customerName": "Ada Lovelace",
  "isPaid": true,
  "totalAmount": 149.95,
  "items": [
    { "sku": "BOOK-01", "qty": 2, "price": 49.95 },
    { "sku": "PEN-09", "qty": 1, "note": "Gift wrap" }
  ]
}`;

@Component({
  selector: 'app-json-models',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, SendToMenuComponent],
  standalone: true,
  templateUrl: './json-models.html',
  styleUrl: './json-models.scss'
})
export class JsonModelsTool implements OnInit, AfterViewInit {
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'ng-form', label: 'Reactive Form Gen', icon: 'dynamic_form' },
    { path: 'csharp-ts', label: 'C# ↔ TS DTO', icon: 'sync_alt' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
  ];

  readonly lang = signal<'typescript' | 'csharp'>('typescript');
  readonly rootName = signal('Root');
  readonly namespace = signal('MyApp.Models');
  readonly useTypeAlias = signal(false);
  readonly useRecord = signal(false);
  readonly jsonAttr = signal<'none' | 'stj' | 'newtonsoft'>('none');

  readonly parseError = signal('');
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly copied = signal(false);

  readonly syntaxLang = computed(() => this.lang());

  private jsonContent: unknown = null;
  private hasParsed = false;

  ngOnInit(): void {
    const langData = this.route?.snapshot?.data?.['lang'];
    if (langData === 'csharp' || langData === 'typescript') {
      this.lang.set(langData);
    }
  }

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('json-models');
    if (incoming && !this.rawInput()) {
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = incoming;
      this.process(incoming);
    }
  }

  setLang(lang: 'typescript' | 'csharp'): void {
    this.lang.set(lang);
    if (this.hasParsed) this.generate();
  }

  onInput(event: Event): void {
    const el = event.target as HTMLElement;
    setTimeout(() => this.process(el.innerText));
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    setTimeout(() => this.process((event.target as HTMLElement).innerText));
  }

  onNameInput(event: Event): void {
    this.rootName.set((event.target as HTMLInputElement).value);
    if (this.hasParsed) this.generate();
  }

  onNsInput(event: Event): void {
    this.namespace.set((event.target as HTMLInputElement).value);
    if (this.hasParsed) this.generate();
  }

  toggleTypeAlias(): void {
    this.useTypeAlias.update(v => !v);
    if (this.hasParsed) this.generate();
  }

  toggleRecord(): void {
    this.useRecord.update(v => !v);
    if (this.hasParsed) this.generate();
  }

  setJsonAttr(attr: 'none' | 'stj' | 'newtonsoft'): void {
    this.jsonAttr.set(attr);
    if (this.hasParsed) this.generate();
  }

  loadExample(): void {
    if (this.inputPre?.nativeElement) {
      this.inputPre.nativeElement.innerText = SAMPLE_JSON;
    }
    this.process(SAMPLE_JSON);
  }

  clear(): void {
    if (this.inputPre?.nativeElement) {
      this.inputPre.nativeElement.innerText = '';
    }
    this.process('');
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  download(): void {
    const ext = this.lang() === 'csharp' ? 'cs' : 'ts';
    const name = (this.rootName().trim() || 'Root').replace(/[^A-Za-z0-9_-]/g, '');
    downloadTextFile(`${name}.${ext}`, this.output());
  }

  private process(raw: string): void {
    this.rawInput.set(raw);
    if (!raw.trim()) {
      this.parseError.set('');
      this.output.set('');
      this.jsonContent = null;
      this.hasParsed = false;
      return;
    }
    try {
      this.jsonContent = JSON.parse(raw);
      this.hasParsed = true;
      this.parseError.set('');
      this.generate();
    } catch {
      this.parseError.set('Invalid JSON — please check your input.');
      this.output.set('');
      this.jsonContent = null;
      this.hasParsed = false;
    }
  }

  private generate(): void {
    const root = this.rootName() || 'Root';
    if (this.lang() === 'typescript') {
      this.output.set(generateTypeScript(this.jsonContent, root, this.useTypeAlias()));
    } else {
      this.output.set(
        generateCSharp(this.jsonContent, root, this.namespace(), {
          useRecord: this.useRecord(),
          jsonAttr: this.jsonAttr(),
        })
      );
    }
  }
}
