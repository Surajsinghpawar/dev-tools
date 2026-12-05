import { Component, computed, ElementRef, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { appsettingsToEnv, EnvOutputFormat, envToAppsettings } from './appsettings-env.util';

const SAMPLE_JSON = JSON.stringify({
  ConnectionStrings: {
    DefaultConnection: 'Server=localhost,1433;Database=AppDb;User Id=sa;Password=Pass!;TrustServerCertificate=True;',
  },
  Jwt: {
    Issuer: 'https://auth.example.com',
    ExpiryMinutes: 60,
  },
  Cors: {
    Origins: ['http://localhost:4200', 'https://app.example.com'],
  },
}, null, 2);

const SAMPLE_ENV = `ConnectionStrings__DefaultConnection=Server=localhost,1433;Database=AppDb;TrustServerCertificate=True;
Jwt__Issuer=https://auth.example.com
Jwt__ExpiryMinutes=60
Cors__Origins__0=http://localhost:4200
Cors__Origins__1=https://app.example.com`;

@Component({
  selector: 'app-appsettings-env',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './appsettings-env.html',
  styleUrl: './appsettings-env.scss'
})
export class AppsettingsEnvTool {
  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly direction = signal<'json-to-env' | 'env-to-json'>('json-to-env');
  readonly envFormat = signal<EnvOutputFormat>('dotenv');
  readonly quoteValues = signal(false);
  readonly rawInput = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  readonly inputLang = computed(() => this.direction() === 'json-to-env' ? 'json' : 'connstr');
  readonly outputLang = computed(() => {
    if (this.direction() === 'env-to-json' || this.envFormat() === 'azure-json') return 'json';
    return 'connstr';
  });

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

  setDirection(dir: 'json-to-env' | 'env-to-json'): void {
    this.direction.set(dir);
    this.convert();
  }

  setEnvFormat(fmt: EnvOutputFormat): void {
    this.envFormat.set(fmt);
    this.convert();
  }

  toggleQuote(): void {
    this.quoteValues.set(!this.quoteValues());
    this.convert();
  }

  loadExample(): void {
    const sample = this.direction() === 'json-to-env' ? SAMPLE_JSON : SAMPLE_ENV;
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
    this.direction.set(this.direction() === 'json-to-env' ? 'env-to-json' : 'json-to-env');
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
    const isJson = this.outputLang() === 'json';
    downloadTextFile(isJson ? 'appsettings.json' : '.env', this.output(), isJson ? 'application/json' : 'text/plain;charset=utf-8');
  }

  private convert(): void {
    const raw = this.rawInput();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      const result = this.direction() === 'json-to-env'
        ? appsettingsToEnv(raw, this.envFormat(), this.quoteValues())
        : envToAppsettings(raw);
      this.output.set(result);
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Conversion error');
      this.output.set('');
    }
  }
}
