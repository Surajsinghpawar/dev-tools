import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { decodeBase64, encodeBase64 } from '../base64/base64';
import { decodeHtmlEntities, encodeHtmlEntities } from '../html-entities/html-entities';
import { copyToClipboard, pasteFromClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { SendToMenuComponent } from '../shared/send-to';
import { HandoffTarget, ToolHandoffService } from '../shared/tool-handoff';

export type EncodeCodec = 'base64' | 'url' | 'html';

const SAMPLES: Record<EncodeCodec, string> = {
  base64: 'https://api.example.com/v1/users?role=admin&name=Ada Lovelace 🚀',
  url: 'https://api.example.com/search?q=hello world & sort=desc#top',
  html: `<div class="card">5 > 2 & "Ada" said 'hi' 🚀</div>`,
};

@Component({
  selector: 'app-encode-hub',
  imports: [MatCardModule, MatIconModule, SendToMenuComponent],
  standalone: true,
  templateUrl: './encode-hub.html',
  styleUrl: './encode-hub.scss'
})
export class EncodeHubTool implements OnInit {
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly handoff = inject(ToolHandoffService);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'jwt', label: 'JWT Decoder', icon: 'token' },
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'log-unescape', label: 'Stack Trace / Logs', icon: 'bug_report' },
    { path: 'jsonpath', label: 'JSONPath Tester', icon: 'filter_alt' },
  ];

  readonly codec = signal<EncodeCodec>('base64');
  readonly mode = signal<'encode' | 'decode'>('encode');
  readonly urlSafe = signal(false);
  readonly encodeNonAscii = signal(false);
  readonly input = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  ngOnInit(): void {
    const codecData = this.route?.snapshot?.data?.['codec'];
    if (codecData === 'base64' || codecData === 'url' || codecData === 'html') {
      this.codec.set(codecData);
    }
    const incoming = this.handoff.consume('encode');
    if (incoming) {
      this.input.set(incoming);
      this.process();
    }
  }

  setCodec(codec: EncodeCodec): void {
    this.codec.set(codec);
    this.process();
  }

  setMode(mode: 'encode' | 'decode'): void {
    this.mode.set(mode);
    this.process();
  }

  toggleUrlSafe(): void {
    this.urlSafe.update(v => !v);
    this.process();
  }

  toggleNonAscii(): void {
    this.encodeNonAscii.update(v => !v);
    this.process();
  }

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.process();
  }

  loadExample(): void {
    this.mode.set('encode');
    this.input.set(SAMPLES[this.codec()]);
    this.process();
  }

  swap(): void {
    const out = this.output();
    if (!out) return;
    this.mode.set(this.mode() === 'encode' ? 'decode' : 'encode');
    this.input.set(out);
    this.process();
  }

  async paste(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text !== null) {
      this.input.set(text);
      this.process();
    }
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
    downloadTextFile(`${this.codec()}-${this.mode()}.txt`, this.output());
  }

  inputLabel(): string {
    if (this.codec() === 'base64') return this.mode() === 'encode' ? 'Plain Text' : 'Base64 Input';
    if (this.codec() === 'url') return this.mode() === 'encode' ? 'Plain Text / URL' : 'Encoded URL';
    return this.mode() === 'encode' ? 'Raw HTML / Text' : 'Escaped Entities';
  }

  placeholderText(): string {
    if (this.codec() === 'base64') return this.mode() === 'encode' ? 'Type or paste text to encode...' : 'Paste Base64 string to decode...';
    if (this.codec() === 'url') return this.mode() === 'encode' ? 'Paste text or a URL to encode...' : 'Paste percent-encoded string to decode...';
    return this.mode() === 'encode' ? 'Paste HTML or text like <div class="card">A & B</div>...' : 'Paste escaped text like &lt;div&gt;A &amp; B&lt;/div&gt;...';
  }

  private process(): void {
    const val = this.input();
    if (!val.trim() && (this.codec() !== 'html' || !val)) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      if (this.codec() === 'base64') {
        this.output.set(this.mode() === 'encode' ? encodeBase64(val, this.urlSafe()) : decodeBase64(val));
      } else if (this.codec() === 'url') {
        this.output.set(this.mode() === 'encode' ? encodeURIComponent(val) : decodeURIComponent(val));
      } else {
        this.output.set(this.mode() === 'encode' ? encodeHtmlEntities(val, this.encodeNonAscii()) : decodeHtmlEntities(val));
      }
      this.error.set('');
    } catch {
      const msg = this.codec() === 'base64'
        ? (this.mode() === 'decode' ? 'Invalid Base64 string' : 'Base64 encoding error')
        : 'Malformed percent-encoded input';
      this.error.set(msg);
      this.output.set('');
    }
  }
}
