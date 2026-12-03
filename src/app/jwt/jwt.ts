import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';

type JsonTokenType = 'key' | 'string' | 'number' | 'boolean' | 'null' | 'punctuation' | 'whitespace';

interface JsonToken {
  text: string;
  type: JsonTokenType;
}

@Component({
  selector: 'app-jwt-decoder',
  standalone: true,
  imports: [MatCardModule, MatIconModule],
  templateUrl: './jwt.html',
  styleUrl: './jwt.scss'
})
export class JwtDecoder {
  readonly token = signal('');
  readonly tokenSegments = signal({ header: '', payload: '', signature: '' });
  readonly signature = signal('');
  readonly headerTokens = signal<JsonToken[]>([]);
  readonly payloadTokens = signal<JsonToken[]>([]);
  readonly error = signal('');
  readonly previewScrollTop = signal(0);

  onInput(event: Event): void {
    const token = (event.target as HTMLTextAreaElement).value.trim();
    this.token.set(token);
    const [header = '', payload = '', ...signature] = token.split('.');
    this.tokenSegments.set({ header, payload, signature: signature.join('.') });
    this.decode(token);
  }

  syncPreviewScroll(event: Event): void {
    this.previewScrollTop.set((event.target as HTMLTextAreaElement).scrollTop);
  }

  private decode(token: string): void {
    this.signature.set('');
    this.headerTokens.set([]); this.payloadTokens.set([]);
    if (!token) { this.error.set(''); return; }
    const parts = token.split('.');
    if (parts.length !== 3) { this.error.set('JWT must contain header, payload, and signature sections'); return; }
    try {
      const header = this.decodeJson(parts[0]);
      const payload = this.decodeJson(parts[1]);
      this.headerTokens.set(this.tokenizeJson(header));
      this.payloadTokens.set(this.tokenizeJson(payload));
      this.signature.set(parts[2]);
      this.error.set('');
    } catch {
      this.error.set('Invalid JWT encoding or JSON');
    }
  }

  private decodeJson(value: string): string {
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + (4 - base64.length % 4) % 4, '=');
    const json = decodeURIComponent(Array.from(atob(padded), c =>
      '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''));
    return JSON.stringify(JSON.parse(json), null, 2);
  }

  private tokenizeJson(json: string): JsonToken[] {
    const tokenPattern = /"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}[\],:]/g;
    const tokens: JsonToken[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = tokenPattern.exec(json)) !== null) {
      if (match.index > lastIndex) {
        tokens.push({ text: json.slice(lastIndex, match.index), type: 'whitespace' });
      }

      const value = match[0];
      let type: JsonTokenType;
      if (value.startsWith('"')) {
        type = json.slice(tokenPattern.lastIndex).trimStart().startsWith(':') ? 'key' : 'string';
      } else if (value === 'true' || value === 'false') {
        type = 'boolean';
      } else if (value === 'null') {
        type = 'null';
      } else if (/^-?\d/.test(value)) {
        type = 'number';
      } else {
        type = 'punctuation';
      }

      tokens.push({ text: value, type });
      lastIndex = tokenPattern.lastIndex;
    }

    if (lastIndex < json.length) {
      tokens.push({ text: json.slice(lastIndex), type: 'whitespace' });
    }
    return tokens;
  }
}
