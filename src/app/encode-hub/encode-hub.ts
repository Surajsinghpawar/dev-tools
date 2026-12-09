import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import {
  decodeBase64,
  decodeHex,
  decodeHtmlEntities,
  decodeUnicodeEscapes,
  encodeBase64,
  encodeHex,
  encodeHtmlEntities,
  encodeUnicodeEscapes,
} from './codecs.util';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { pasteFromClipboard } from '../shared/clipboard';
import { ToolShellComponent } from '../shared/tool-shell';
import { EditorPanelComponent } from '../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';

export type EncodeCodec = 'base64' | 'url' | 'html' | 'hex' | 'unicode';

const SAMPLES: Record<EncodeCodec, string> = {
  base64: 'https://api.example.com/v1/users?role=admin&name=Ada Lovelace 🚀',
  url: 'https://api.example.com/search?q=hello world & sort=desc#top',
  html: `<div class="card">5 > 2 & "Ada" said 'hi' 🚀</div>`,
  hex: 'DevTools UTF-8 → Hex 🚀',
  unicode: 'Hello "World" — Café 🚀',
};

@Component({
  selector: 'app-encode-hub',
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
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
  readonly urlFullUri = signal(false);
  readonly urlPlusSpace = signal(false);
  readonly hexUppercase = signal(false);
  readonly hexSpaced = signal(false);
  readonly unicodeEscapeAll = signal(false);
  readonly input = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly imageDimensions = signal('');

  readonly imagePreviewUri = computed(() => {
    if (this.codec() !== 'base64') return '';
    const out = this.output().trim();
    if (/^data:image\/[a-z0-9+.-]+;base64,/i.test(out)) return out;
    const raw = this.input().trim();
    if (this.mode() === 'decode') {
      if (/^data:image\/[a-z0-9+.-]+;base64,/i.test(raw)) return raw;
      if (raw.startsWith('/9j/')) return `data:image/jpeg;base64,${raw}`;
      if (raw.startsWith('iVBORw0KGgo')) return `data:image/png;base64,${raw}`;
      if (raw.startsWith('R0lGOD')) return `data:image/gif;base64,${raw}`;
      if (raw.startsWith('PHN2Zy')) return `data:image/svg+xml;base64,${raw}`;
      if (raw.startsWith('UklGR')) return `data:image/webp;base64,${raw}`;
    }
    return '';
  });

  onPreviewImageLoad(e: Event): void {
    const img = e.target as HTMLImageElement;
    if (img.naturalWidth && img.naturalHeight) {
      this.imageDimensions.set(`${img.naturalWidth} × ${img.naturalHeight} px`);
    }
  }

  ngOnInit(): void {
    const codecData = this.route?.snapshot?.data?.['codec'];
    if (codecData === 'base64' || codecData === 'url' || codecData === 'html' || codecData === 'hex' || codecData === 'unicode') {
      this.codec.set(codecData);
    }
    const incoming = this.handoff.consume('encode');
    const sharedState = readShareState<{
      input?: string;
      codec?: EncodeCodec;
      mode?: 'encode' | 'decode';
      urlSafe?: boolean;
      encodeNonAscii?: boolean;
      urlFullUri?: boolean;
      urlPlusSpace?: boolean;
      hexUppercase?: boolean;
      hexSpaced?: boolean;
      unicodeEscapeAll?: boolean;
    }>();
    if (sharedState?.codec) this.codec.set(sharedState.codec);
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    if (sharedState?.urlSafe !== undefined) this.urlSafe.set(sharedState.urlSafe);
    if (sharedState?.encodeNonAscii !== undefined) this.encodeNonAscii.set(sharedState.encodeNonAscii);
    if (sharedState?.urlFullUri !== undefined) this.urlFullUri.set(sharedState.urlFullUri);
    if (sharedState?.urlPlusSpace !== undefined) this.urlPlusSpace.set(sharedState.urlPlusSpace);
    if (sharedState?.hexUppercase !== undefined) this.hexUppercase.set(sharedState.hexUppercase);
    if (sharedState?.hexSpaced !== undefined) this.hexSpaced.set(sharedState.hexSpaced);
    if (sharedState?.unicodeEscapeAll !== undefined) this.unicodeEscapeAll.set(sharedState.unicodeEscapeAll);

    const initial = incoming ?? sharedState?.input ?? '';
    if (initial) {
      this.input.set(initial);
      this.process();
    } else if (shouldAutoLoadExample('encode')) {
      this.loadExample();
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

  toggleUrlFullUri(): void {
    this.urlFullUri.update(v => !v);
    this.process();
  }

  toggleUrlPlusSpace(): void {
    this.urlPlusSpace.update(v => !v);
    this.process();
  }

  toggleHexUppercase(): void {
    this.hexUppercase.update(v => !v);
    this.process();
  }

  toggleHexSpaced(): void {
    this.hexSpaced.update(v => !v);
    this.process();
  }

  toggleUnicodeEscapeAll(): void {
    this.unicodeEscapeAll.update(v => !v);
    this.process();
  }

  onPanelPaste(text: string): void {
    this.input.set(text);
    this.process();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.imageDimensions.set('');
    this.input.set(payload.content);
    this.process();
  }

  readonly shareStateObj = () => ({
    codec: this.codec(),
    mode: this.mode(),
    input: this.input(),
    urlSafe: this.urlSafe(),
    encodeNonAscii: this.encodeNonAscii(),
    urlFullUri: this.urlFullUri(),
    urlPlusSpace: this.urlPlusSpace(),
    hexUppercase: this.hexUppercase(),
    hexSpaced: this.hexSpaced(),
    unicodeEscapeAll: this.unicodeEscapeAll(),
  });

  onFileSelected(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) void this.loadBinaryAsDataUri(file);
    input.value = '';
  }

  onDropFile(e: DragEvent): void {
    const file = e.dataTransfer?.files?.[0];
    if (!file || this.codec() !== 'base64') return;
    e.preventDefault();
    e.stopPropagation();
    void this.loadBinaryAsDataUri(file);
  }

  private async loadBinaryAsDataUri(file: File): Promise<void> {
    this.imageDimensions.set('');
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let bin = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    const mime = file.type || 'application/octet-stream';
    this.codec.set('base64');
    this.mode.set('encode');
    this.input.set(`[File: ${file.name} (${bytes.length} bytes)]`);
    this.output.set(`data:${mime};base64,${btoa(bin)}`);
    this.error.set('');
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

  inputLabel(): string {
    const m = this.mode();
    switch (this.codec()) {
      case 'base64': return m === 'encode' ? 'Plain Text' : 'Base64 / Data URI Input';
      case 'url': return m === 'encode' ? 'Plain Text / URL' : 'Encoded URL';
      case 'hex': return m === 'encode' ? 'Plain Text' : 'Hexadecimal Input';
      case 'unicode': return m === 'encode' ? 'Plain Text' : 'Escaped \\uXXXX Text';
      default: return m === 'encode' ? 'Raw HTML / Text' : 'Escaped Entities';
    }
  }

  placeholderText(): string {
    const m = this.mode();
    switch (this.codec()) {
      case 'base64': return m === 'encode' ? 'Type text or drop any file here for Base64 / Data URI...' : 'Paste Base64 or data:...;base64,... string to decode...';
      case 'url': return m === 'encode' ? 'Paste text or a URL to encode...' : 'Paste percent-encoded string to decode...';
      case 'hex': return m === 'encode' ? 'Type text to convert to UTF-8 hex...' : 'Paste hex bytes (e.g. 48 65 6c 6c 6f or 0x...)';
      case 'unicode': return m === 'encode' ? 'Type Unicode text to escape as \\uXXXX...' : 'Paste \\uXXXX or \\u{1F680} escaped string...';
      default: return m === 'encode' ? 'Paste HTML or text like <div class="card">A & B</div>...' : 'Paste escaped text like &lt;div&gt;A &amp; B&lt;/div&gt;...';
    }
  }

  private process(): void {
    const val = this.input();
    if (!val.trim() && (this.codec() !== 'html' || !val)) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      const c = this.codec();
      const m = this.mode();
      if (c === 'base64') {
        if (m === 'encode') {
          this.output.set(encodeBase64(val, this.urlSafe()));
        } else {
          const stripped = val.trim().replace(/^data:[^;]+;base64,/i, '');
          this.output.set(decodeBase64(stripped));
        }
      } else if (c === 'url') {
        if (m === 'encode') {
          let encoded = this.urlFullUri() ? encodeURI(val) : encodeURIComponent(val);
          if (this.urlPlusSpace()) encoded = encoded.replace(/%20/g, '+');
          this.output.set(encoded);
        } else {
          const raw = this.urlPlusSpace() ? val.replace(/\+/g, '%20') : val;
          this.output.set(this.urlFullUri() ? decodeURI(raw) : decodeURIComponent(raw));
        }
      } else if (c === 'hex') {
        this.output.set(m === 'encode' ? encodeHex(val, this.hexUppercase(), this.hexSpaced()) : decodeHex(val));
      } else if (c === 'unicode') {
        this.output.set(m === 'encode' ? encodeUnicodeEscapes(val, this.unicodeEscapeAll()) : decodeUnicodeEscapes(val));
      } else {
        this.output.set(m === 'encode' ? encodeHtmlEntities(val, this.encodeNonAscii()) : decodeHtmlEntities(val));
      }
      this.error.set('');
    } catch (e: unknown) {
      if (this.codec() === 'hex' && e instanceof Error) {
        this.error.set(e.message);
      } else if (this.codec() === 'base64') {
        this.error.set(this.mode() === 'decode' ? 'Invalid Base64 string' : 'Base64 encoding error');
      } else {
        this.error.set('Malformed encoded input');
      }
      this.output.set('');
    }
  }
}
