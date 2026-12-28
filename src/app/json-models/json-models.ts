import { AfterViewInit, Component, computed, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { generateCSharp, generateTypeScript } from './models-gen.util';
import { generateJavaModels, JavaModelStyle } from '../java-tools/java-entity/java-entity.util';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { CodeLang, StackPreferencesService } from '../shared/stack-preferences';
import { copyToClipboard, insertPlainTextAtSelection } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { formatJsonError, parseJsonWithLocation, tryFixRelaxedJson } from '../shared/text-metrics.util';
import { buildShareUrl, HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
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
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './json-models.html',
  styleUrl: './json-models.scss'
})
export class JsonModelsTool implements OnInit, AfterViewInit {
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly handoff = inject(ToolHandoffService);
  readonly stackPrefs = inject(StackPreferencesService);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly allLangs: ReadonlyArray<{ id: CodeLang; label: string }> = [
    { id: 'typescript', label: 'TypeScript' },
    { id: 'csharp', label: 'C#' },
    { id: 'java', label: 'Java 21 / JPA' },
  ];
  readonly showAllLangs = signal(false);
  readonly lang = signal<'typescript' | 'csharp' | 'java'>(this.stackPrefs.pickAllowedLanguage('typescript'));
  readonly visibleLangs = computed(() => {
    if (this.showAllLangs()) return this.allLangs;
    const allowed = this.allLangs.filter(l => this.stackPrefs.isLanguageAllowed(l.id) || l.id === this.lang());
    return allowed.length > 0 ? allowed : this.allLangs;
  });
  readonly canExpandLangs = computed(() =>
    this.stackPrefs.optionFilterMode() === 'soft' &&
    this.allLangs.some(l => !this.stackPrefs.isLanguageAllowed(l.id))
  );
  readonly rootName = signal('Root');
  readonly namespace = signal('MyApp.Models');
  readonly javaPackage = signal('com.example.model');
  readonly javaStyle = signal<JavaModelStyle>('record');
  readonly javaJackson = signal(true);
  readonly javaValidation = signal(true);
  readonly useTypeAlias = signal(false);
  readonly useRecord = signal(false);
  readonly jsonAttr = signal<'none' | 'stj' | 'newtonsoft'>('none');

  readonly parseError = signal('');
  readonly canFixJson = signal(false);
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly copied = signal(false);
  readonly shared = signal(false);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'ng-form', label: 'Reactive Form Gen', icon: 'dynamic_form' },
    { path: 'csharp-ts', label: 'C# ↔ TS DTO', icon: 'sync_alt' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
  ];

  readonly syntaxLang = computed(() => this.lang());
  readonly modelFilename = computed(() => {
    const ext = this.lang() === 'csharp' ? 'cs' : this.lang() === 'java' ? 'java' : 'ts';
    const name = (this.rootName().trim() || 'Root').replace(/[^A-Za-z0-9_-]/g, '');
    return `${name}.${ext}`;
  });
  readonly shareStateObj = computed(() => ({
    lang: this.lang(),
    rootName: this.rootName(),
    json: this.rawInput(),
  }));

  onPanelPaste(text: string): void {
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = text;
    this.process(text);
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = payload.content;
    this.process(payload.content);
  }

  formatInputJson(): void {
    if (!this.hasParsed || !this.inputPre?.nativeElement) return;
    const formatted = JSON.stringify(this.jsonContent, null, 2);
    this.inputPre.nativeElement.innerText = formatted;
    this.process(formatted);
  }

  private jsonContent: unknown = null;
  private hasParsed = false;

  ngOnInit(): void {
    const langData = this.route?.snapshot?.data?.['lang'];
    if (langData === 'csharp' || langData === 'typescript' || langData === 'java') {
      this.lang.set(langData);
    }
  }

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('json-models');
    const sharedState = readShareState<{ lang?: 'typescript' | 'csharp' | 'java'; rootName?: string; json?: string }>();
    if (sharedState?.lang) this.lang.set(sharedState.lang);
    if (typeof sharedState?.rootName === 'string') this.rootName.set(sharedState.rootName);
    const initial = incoming ?? sharedState?.json ?? '';
    if (initial && !this.rawInput()) {
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = initial;
      this.process(initial);
    } else if (!this.rawInput() && shouldAutoLoadExample('json-models')) {
      this.loadExample();
    }
  }

  async share(): Promise<void> {
    if (!this.rawInput().trim()) return;
    const url = buildShareUrl('json-models', this.shareStateObj());
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
    }
  }

  setLang(lang: 'typescript' | 'csharp' | 'java'): void {
    this.lang.set(lang);
    if (this.hasParsed) this.generate();
  }

  setJavaStyle(style: JavaModelStyle): void {
    this.javaStyle.set(style);
    if (this.hasParsed) this.generate();
  }

  onJavaPkgInput(event: Event): void {
    this.javaPackage.set((event.target as HTMLInputElement).value);
    if (this.hasParsed) this.generate();
  }

  toggleJavaJackson(): void {
    this.javaJackson.update(v => !v);
    if (this.hasParsed) this.generate();
  }

  toggleJavaValidation(): void {
    this.javaValidation.update(v => !v);
    if (this.hasParsed) this.generate();
  }

  onInput(event: Event): void {
    const el = event.target as HTMLElement;
    setTimeout(() => this.process(el.innerText));
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    const el = event.target as HTMLElement;
    insertPlainTextAtSelection(el, text);
    setTimeout(() => this.process(el.innerText));
  }

  fixInputJson(): void {
    const fixed = tryFixRelaxedJson(this.rawInput());
    if (fixed === null) return;
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = fixed;
    this.process(fixed);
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
    const ext = this.lang() === 'csharp' ? 'cs' : this.lang() === 'java' ? 'java' : 'ts';
    const name = (this.rootName().trim() || 'Root').replace(/[^A-Za-z0-9_-]/g, '');
    downloadTextFile(`${name}.${ext}`, this.output());
  }

  private process(raw: string): void {
    this.rawInput.set(raw);
    if (!raw.trim()) {
      this.parseError.set('');
      this.canFixJson.set(false);
      this.output.set('');
      this.jsonContent = null;
      this.hasParsed = false;
      return;
    }
    const parsed = parseJsonWithLocation(raw);
    if (parsed.ok) {
      this.jsonContent = parsed.value;
      this.hasParsed = true;
      this.parseError.set('');
      this.canFixJson.set(false);
      this.generate();
    } else {
      this.parseError.set(formatJsonError(parsed));
      this.canFixJson.set(tryFixRelaxedJson(raw) !== null);
      this.output.set('');
      this.jsonContent = null;
      this.hasParsed = false;
    }
  }

  private generate(): void {
    const root = this.rootName() || 'Root';
    if (this.lang() === 'typescript') {
      this.output.set(generateTypeScript(this.jsonContent, root, this.useTypeAlias()));
    } else if (this.lang() === 'csharp') {
      this.output.set(
        generateCSharp(this.jsonContent, root, this.namespace(), {
          useRecord: this.useRecord(),
          jsonAttr: this.jsonAttr(),
        })
      );
    } else {
      try {
        this.output.set(
          generateJavaModels(JSON.stringify(this.jsonContent), 'json', {
            packageName: this.javaPackage(),
            className: root,
            style: this.javaStyle(),
            includeJackson: this.javaJackson(),
            includeValidation: this.javaValidation(),
          })
        );
      } catch (e: unknown) {
        this.parseError.set(e instanceof Error ? e.message : 'Unable to generate Java model');
        this.output.set('');
      }
    }
  }
}
