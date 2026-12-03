import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: '\u00A0',
  copy: '\u00A9',
  reg: '\u00AE',
  trade: '\u2122',
  mdash: '\u2014',
  ndash: '\u2013',
  hellip: '\u2026',
  lsquo: '\u2018',
  rsquo: '\u2019',
  ldquo: '\u201C',
  rdquo: '\u201D',
  laquo: '\u00AB',
  raquo: '\u00BB',
  bull: '\u2022',
  middot: '\u00B7',
  times: '\u00D7',
  divide: '\u00F7',
  plusmn: '\u00B1',
  deg: '\u00B0',
  euro: '\u20AC',
  pound: '\u00A3',
  yen: '\u00A5',
  cent: '\u00A2',
  sect: '\u00A7',
  para: '\u00B6',
};

const BASIC_ESCAPE: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export function encodeHtmlEntities(text: string, encodeNonAscii = false): string {
  let out = '';
  for (const ch of text) {
    if (BASIC_ESCAPE[ch]) {
      out += BASIC_ESCAPE[ch];
    } else if (encodeNonAscii) {
      const code = ch.codePointAt(0)!;
      out += code > 127 ? `&#${code};` : ch;
    } else {
      out += ch;
    }
  }
  return out;
}

export function decodeHtmlEntities(text: string): string {
  return text.replace(/&(#x[0-9a-fA-F]+|#[0-9]+|[a-zA-Z]+);/g, (full, body: string) => {
    if (body.startsWith('#x') || body.startsWith('#X')) {
      const code = parseInt(body.slice(2), 16);
      if (Number.isFinite(code) && code >= 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff)) {
        return String.fromCodePoint(code);
      }
      return full;
    }
    if (body.startsWith('#')) {
      const code = parseInt(body.slice(1), 10);
      if (Number.isFinite(code) && code >= 0 && code <= 0x10ffff && (code < 0xd800 || code > 0xdfff)) {
        return String.fromCodePoint(code);
      }
      return full;
    }
    return NAMED_ENTITIES[body] ?? full;
  });
}

@Component({
  selector: 'app-html-entities',
  imports: [MatCardModule, MatIconModule],
  standalone: true,
  templateUrl: './html-entities.html',
  styleUrl: './html-entities.scss'
})
export class HtmlEntitiesTool {
  readonly mode = signal<'encode' | 'decode'>('encode');
  readonly encodeNonAscii = signal(false);
  readonly input = signal('');
  readonly output = signal('');
  readonly copied = signal(false);

  placeholder(): string {
    return this.mode() === 'encode'
      ? 'Paste HTML or text like <div class="card">A & B</div>...'
      : 'Paste escaped text like &lt;div&gt;A &amp; B&lt;/div&gt;...';
  }

  setMode(mode: 'encode' | 'decode'): void {
    this.mode.set(mode);
    this.process();
  }

  toggleNonAscii(): void {
    this.encodeNonAscii.set(!this.encodeNonAscii());
    this.process();
  }

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.process();
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private process(): void {
    const val = this.input();
    if (!val) {
      this.output.set('');
      return;
    }
    this.output.set(
      this.mode() === 'encode'
        ? encodeHtmlEntities(val, this.encodeNonAscii())
        : decodeHtmlEntities(val)
    );
  }
}
