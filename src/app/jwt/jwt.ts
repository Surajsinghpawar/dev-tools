import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';

@Component({
  selector: 'app-jwt-decoder',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  templateUrl: './jwt.html',
  styleUrl: './jwt.scss'
})
export class JwtDecoder {
  readonly token = signal('');
  readonly tokenSegments = signal({ header: '', payload: '', signature: '' });
  readonly signature = signal('');
  readonly headerJson = signal('');
  readonly payloadJson = signal('');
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
    this.headerJson.set(''); this.payloadJson.set('');
    if (!token) { this.error.set(''); return; }
    const parts = token.split('.');
    if (parts.length !== 3) { this.error.set('JWT must contain header, payload, and signature sections'); return; }
    try {
      const header = this.decodeJson(parts[0]);
      const payload = this.decodeJson(parts[1]);
      this.headerJson.set(header);
      this.payloadJson.set(payload);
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
}
