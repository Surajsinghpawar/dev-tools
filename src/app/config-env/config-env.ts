import { AfterViewInit, Component, computed, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { StackPreferencesService } from '../shared/stack-preferences';
import { copyToClipboard, insertPlainTextAtSelection } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { OutputActionsComponent } from '../shared/output-actions';
import { ToolShellComponent } from '../shared/tool-shell';
import { EditorPanelComponent } from '../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../syntax-highlight/syntax-highlight.pipe';
import { ConfigInputMode, ConfigOutputMode, convertConfig } from './config-env.util';

const SAMPLE_DOTNET_JSON = JSON.stringify({
  ConnectionStrings: {
    DefaultConnection: 'Server=localhost,1433;Database=AppDb;TrustServerCertificate=True;',
  },
  Jwt: { Issuer: 'https://auth.example.com', ExpiryMinutes: 60 },
  Cors: { Origins: ['http://localhost:4200', 'https://app.example.com'] },
}, null, 2);

const SAMPLE_SPRING_YAML = `server:
  port: 8080

spring:
  application:
    name: order-service
  datasource:
    url: jdbc:postgresql://localhost:5432/orders
    hikari:
      maximum-pool-size: 20

app:
  jwt:
    issuer: https://auth.acme.io
    ttl-seconds: 3600`;

const SAMPLE_PROPS = `server.port=8080
spring.application.name=order-service
spring.datasource.url=jdbc:postgresql://localhost:5432/orders
app.jwt.issuer=https://auth.acme.io
app.jwt.ttl-seconds=3600`;

const SAMPLE_ENV = `ConnectionStrings__DefaultConnection=Server=localhost,1433;Database=AppDb;TrustServerCertificate=True;
Jwt__Issuer=https://auth.example.com
Jwt__ExpiryMinutes=60
Cors__Origins__0=http://localhost:4200`;

@Component({
  selector: 'app-config-env',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, ToolShellComponent, EditorPanelComponent],
  templateUrl: './config-env.html',
  styleUrl: './config-env.scss',
})
export class ConfigEnvTool implements OnInit, AfterViewInit {
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly handoff = inject(ToolHandoffService);
  readonly stackPrefs = inject(StackPreferencesService);
  readonly showAllOutputs = signal(false);
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'yaml', label: 'YAML ↔ JSON', icon: 'swap_vert' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'schema', label: 'Schema Validator', icon: 'rule' },
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
  ];

  readonly inputMode = signal<ConfigInputMode>('json');
  readonly outputMode = signal<ConfigOutputMode>('env-dotnet');
  readonly quoteValues = signal(false);
  readonly maskSecrets = signal(false);
  readonly prefix = signal('app');
  readonly packageName = signal('com.example.config');
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  readonly outputs: Array<{ value: ConfigOutputMode; label: string }> = [
    { value: 'env-dotnet', label: '.env (.NET __)' },
    { value: 'env-docker', label: '.env (Docker _)' },
    { value: 'azure-json', label: 'Azure JSON' },
    { value: 'keyvault', label: 'Key Vault (--)' },
    { value: 'yaml', label: 'YAML' },
    { value: 'properties', label: '.properties' },
    { value: 'json', label: 'JSON' },
    { value: 'k8s-configmap', label: 'K8s ConfigMap' },
    { value: 'k8s-secret', label: 'K8s Secret' },
    { value: 'docker-compose', label: 'Compose env' },
    { value: 'spring-record', label: '@ConfigurationProperties' },
  ];

  private isConfigOutputAllowed(o: ConfigOutputMode): boolean {
    if (o === 'env-dotnet' || o === 'azure-json' || o === 'keyvault') {
      return this.stackPrefs.isStackSelected('dotnet') || this.stackPrefs.isLanguageAllowed('csharp');
    }
    if (o === 'properties' || o === 'spring-record') {
      return this.stackPrefs.isStackSelected('java') || this.stackPrefs.isFrameworkAllowed('spring') || this.stackPrefs.isLanguageAllowed('java');
    }
    return true;
  }

  readonly visibleOutputs = computed(() => {
    if (this.showAllOutputs()) return this.outputs;
    const allowed = this.outputs.filter(o => this.isConfigOutputAllowed(o.value) || o.value === this.outputMode());
    return allowed.length > 0 ? allowed : this.outputs;
  });

  readonly canExpandOutputs = computed(() =>
    this.stackPrefs.optionFilterMode() === 'soft' &&
    this.outputs.some(o => !this.isConfigOutputAllowed(o.value))
  );

  readonly inputLang = computed<SyntaxLanguage>(() => {
    const m = this.inputMode();
    if (m === 'json') return 'json';
    if (m === 'yaml') return 'yaml';
    return 'properties';
  });

  readonly outputLang = computed<SyntaxLanguage>(() => {
    const o = this.outputMode();
    if (o === 'json' || o === 'azure-json') return 'json';
    if (o === 'yaml' || o === 'k8s-configmap' || o === 'k8s-secret' || o === 'docker-compose') return 'yaml';
    if (o === 'spring-record') return 'java';
    return 'properties';
  });

  readonly outputFilename = computed(() => {
    const o = this.outputMode();
    if (o === 'yaml') return 'application.yml';
    if (o === 'k8s-configmap') return 'configmap.yaml';
    if (o === 'k8s-secret') return 'secret.yaml';
    if (o === 'docker-compose') return 'docker-compose.env.yml';
    if (o === 'properties') return 'application.properties';
    if (o === 'spring-record') return 'AppProperties.java';
    if (o === 'json') return 'appsettings.json';
    if (o === 'azure-json') return 'azure-appsettings.json';
    return '.env';
  });

  readonly shareSafeInput = computed(() => {
    const raw = this.rawInput();
    if (!this.maskSecrets() || !raw.trim()) return raw;
    try {
      return convertConfig(raw, this.inputMode(), this.inputMode() === 'yaml' ? 'yaml' : this.inputMode() === 'properties' ? 'properties' : this.inputMode() === 'env' ? 'env-dotnet' : 'json', {
        maskSecrets: true,
      });
    } catch {
      return '';
    }
  });

  ngOnInit(): void {
    const preset = this.route?.snapshot?.data?.['preset'];
    if (preset === 'spring') {
      this.inputMode.set('yaml');
      this.outputMode.set('properties');
    } else if (preset === 'dotnet') {
      this.inputMode.set('json');
      this.outputMode.set('env-dotnet');
    }
  }

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('config-env');
    const sharedState = readShareState<{
      inputMode?: ConfigInputMode;
      outputMode?: ConfigOutputMode;
      input?: string;
      prefix?: string;
      packageName?: string;
      quoteValues?: boolean;
      maskSecrets?: boolean;
    }>();
    if (sharedState?.inputMode) this.inputMode.set(sharedState.inputMode);
    if (sharedState?.outputMode) this.outputMode.set(sharedState.outputMode);
    if (typeof sharedState?.prefix === 'string') this.prefix.set(sharedState.prefix);
    if (typeof sharedState?.packageName === 'string') this.packageName.set(sharedState.packageName);
    if (typeof sharedState?.quoteValues === 'boolean') this.quoteValues.set(sharedState.quoteValues);
    if (typeof sharedState?.maskSecrets === 'boolean') this.maskSecrets.set(sharedState.maskSecrets);

    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.rawInput()) {
      const trimmed = initial.trimStart();
      if (incoming) {
        if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
          this.inputMode.set('json');
        } else if (/^[\w.-]+=/m.test(trimmed)) {
          this.inputMode.set(trimmed.includes('__') || /^[A-Z0-9_]+=/m.test(trimmed) ? 'env' : 'properties');
        } else {
          this.inputMode.set('yaml');
        }
      }
      this.rawInput.set(initial);
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = initial;
      this.convert();
    } else if (!this.rawInput() && shouldAutoLoadExample('config-env')) {
      this.loadExample(this.inputMode());
    }
  }

  setInputMode(m: ConfigInputMode): void {
    this.inputMode.set(m);
    if (m === 'yaml' && this.outputMode() === 'yaml') this.outputMode.set('properties');
    if (m === 'properties' && this.outputMode() === 'properties') this.outputMode.set('yaml');
    if (m === 'env' && this.outputMode() === 'env-dotnet') this.outputMode.set('json');
    this.convert();
  }

  setOutputMode(o: ConfigOutputMode): void {
    this.outputMode.set(o);
    this.convert();
  }

  readonly shareStateObj = computed(() => ({
    inputMode: this.inputMode(),
    outputMode: this.outputMode(),
    input: this.shareSafeInput(),
    prefix: this.prefix(),
    packageName: this.packageName(),
    quoteValues: this.quoteValues(),
    maskSecrets: this.maskSecrets(),
  }));

  onPanelPaste(text: string): void {
    this.rawInput.set(text);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = text;
    this.convert();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.onPanelPaste(payload.content);
  }

  loadDefaultExample(): void {
    this.loadExample(this.inputMode());
  }

  toggleQuoteValues(): void {
    this.quoteValues.update(v => !v);
    this.convert();
  }

  onPrefixInput(e: Event): void {
    this.prefix.set((e.target as HTMLInputElement).value);
    this.convert();
  }

  onPackageNameInput(e: Event): void {
    this.packageName.set((e.target as HTMLInputElement).value);
    this.convert();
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
    const el = e.target as HTMLElement;
    insertPlainTextAtSelection(el, text);
    setTimeout(() => {
      this.rawInput.set(el.innerText);
      this.convert();
    });
  }

  loadExample(kind: ConfigInputMode): void {
    this.inputMode.set(kind);
    const sample =
      kind === 'yaml'
        ? SAMPLE_SPRING_YAML
        : kind === 'properties'
          ? SAMPLE_PROPS
          : kind === 'env'
            ? SAMPLE_ENV
            : SAMPLE_DOTNET_JSON;
    this.rawInput.set(sample);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = sample;
    this.convert();
  }

  clear(): void {
    this.rawInput.set('');
    this.output.set('');
    this.error.set('');
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = '';
  }

  swap(): void {
    const out = this.output();
    if (!out) return;
    const o = this.outputMode();
    if (o === 'spring-record') return;
    const nextIn: ConfigInputMode = o === 'yaml' || o === 'docker-compose' || o === 'k8s-configmap' || o === 'k8s-secret' ? 'yaml' : o === 'properties' ? 'properties' : o === 'json' || o === 'azure-json' ? 'json' : 'env';
    this.inputMode.set(nextIn);
    this.outputMode.set(nextIn === 'json' ? 'env-dotnet' : nextIn === 'yaml' ? 'properties' : 'json');
    this.rawInput.set(out);
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = out;
    this.convert();
  }

  toggleMaskSecrets(): void {
    this.maskSecrets.update(v => !v);
    this.convert();
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  download(): void {
    if (!this.output()) return;
    downloadTextFile(this.outputFilename(), this.output());
  }

  convert(): void {
    const raw = this.rawInput();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      this.output.set(
        convertConfig(raw, this.inputMode(), this.outputMode(), {
          quoteValues: this.quoteValues(),
          prefix: this.prefix(),
          packageName: this.packageName(),
          maskSecrets: this.maskSecrets(),
        })
      );
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Unable to parse configuration');
      this.output.set('');
    }
  }
}
