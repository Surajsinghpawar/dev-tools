import { Component, computed, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { curlToCode, HttpClientTarget } from './curl-client.util';

const SAMPLE_CURL = `curl -X POST "https://api.example.com/v1/orders" \\
  -H "Authorization: Bearer eyJhbGciOi..." \\
  -H "Content-Type: application/json" \\
  -d '{"customerId":"cust_42","currency":"USD","items":[{"sku":"PRO-1","qty":2}]}'`;

@Component({
  selector: 'app-curl-client',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  standalone: true,
  templateUrl: './curl-client.html',
  styleUrl: './curl-client.scss'
})
export class CurlClientTool {
  readonly target = signal<HttpClientTarget>('angular');
  readonly input = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  readonly targets: { value: HttpClientTarget; label: string }[] = [
    { value: 'angular', label: 'Angular HttpClient' },
    { value: 'csharp',  label: 'C# HttpClient' },
    { value: 'dothttp', label: '.http File' },
    { value: 'fetch',   label: 'Fetch API' },
  ];

  readonly outputLang = computed<SyntaxLanguage>(() => {
    const t = this.target();
    if (t === 'csharp') return 'csharp';
    if (t === 'dothttp') return 'connstr';
    return 'typescript';
  });

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.convert();
  }

  setTarget(target: HttpClientTarget): void {
    this.target.set(target);
    this.convert();
  }

  loadExample(): void {
    this.input.set(SAMPLE_CURL);
    this.convert();
  }

  clear(): void {
    this.input.set('');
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
    const ext: Record<HttpClientTarget, string> = {
      angular: 'client.ts',
      csharp: 'ApiClient.cs',
      dothttp: 'request.http',
      fetch: 'request.js',
    };
    downloadTextFile(ext[this.target()], this.output());
  }

  private convert(): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      this.output.set(curlToCode(raw, this.target()));
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Invalid cURL command');
      this.output.set('');
    }
  }
}
