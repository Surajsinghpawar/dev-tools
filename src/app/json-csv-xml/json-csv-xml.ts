import { Component, computed, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';

type ConvertMode = 'json-to-csv' | 'csv-to-json' | 'json-to-xml' | 'xml-to-json';

@Component({
  selector: 'app-json-csv-xml',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './json-csv-xml.html',
  styleUrl: './json-csv-xml.scss'
})
export class JsonCsvXml {
  readonly mode = signal<ConvertMode>('json-to-csv');
  readonly parseError = signal('');
  readonly output = signal('');
  readonly copied = signal(false);

  readonly modes: { value: ConvertMode; label: string }[] = [
    { value: 'json-to-csv', label: 'JSON → CSV' },
    { value: 'csv-to-json', label: 'CSV → JSON' },
    { value: 'json-to-xml', label: 'JSON → XML' },
    { value: 'xml-to-json', label: 'XML → JSON' },
  ];

  readonly inputLabel = computed(() => {
    const m = this.mode();
    if (m === 'json-to-csv' || m === 'json-to-xml') return 'JSON Input';
    if (m === 'csv-to-json') return 'CSV Input';
    return 'XML Input';
  });

  readonly outputLabel = computed(() => {
    const m = this.mode();
    if (m === 'json-to-csv') return 'CSV Output';
    if (m === 'csv-to-json') return 'JSON Output';
    if (m === 'json-to-xml') return 'XML Output';
    return 'JSON Output';
  });

  private inputRaw = '';

  onInput(event: Event): void {
    setTimeout(() => {
      this.inputRaw = (event.target as HTMLElement).innerText;
      this.generate();
    });
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    setTimeout(() => {
      this.inputRaw = (event.target as HTMLElement).innerText;
      this.generate();
    });
  }

  setMode(m: ConvertMode): void {
    this.mode.set(m);
    this.output.set('');
    this.parseError.set('');
    this.inputRaw = '';
  }

  async copy(): Promise<void> {
    await navigator.clipboard.writeText(this.output());
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  private generate(): void {
    const raw = this.inputRaw;
    if (!raw.trim()) { this.output.set(''); this.parseError.set(''); return; }
    try {
      let result = '';
      switch (this.mode()) {
        case 'json-to-csv': result = this.jsonToCsv(raw); break;
        case 'csv-to-json': result = this.csvToJson(raw); break;
        case 'json-to-xml': result = this.jsonToXml(raw); break;
        case 'xml-to-json': result = this.xmlToJson(raw); break;
      }
      this.output.set(result);
      this.parseError.set('');
    } catch (e: any) {
      this.parseError.set(e.message ?? 'Conversion error');
      this.output.set('');
    }
  }

  private jsonToCsv(raw: string): string {
    const json = JSON.parse(raw);
    const arr = Array.isArray(json) ? json : [json];
    if (!arr.length) return '';
    const headers = Object.keys(arr[0]);
    const rows = arr.map((row: any) =>
      headers.map(h => {
        const v = row[h] ?? '';
        const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
        return s.includes(',') || s.includes('"') || s.includes('\n')
          ? `"${s.replace(/"/g, '""')}"` : s;
      }).join(',')
    );
    return [headers.join(','), ...rows].join('\n');
  }

  private csvToJson(raw: string): string {
    const lines = raw.trim().split('\n');
    const headers = lines[0].split(',').map(h => h.trim());
    const result = lines.slice(1).map(line => {
      const values = this.parseCsvLine(line);
      const obj: any = {};
      headers.forEach((h, i) => { obj[h] = values[i]?.trim() ?? ''; });
      return obj;
    });
    return JSON.stringify(result, null, 2);
  }

  private parseCsvLine(line: string): string[] {
    const result: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      if (line[i] === '"') {
        if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
        else inQuotes = !inQuotes;
      } else if (line[i] === ',' && !inQuotes) {
        result.push(current); current = '';
      } else {
        current += line[i];
      }
    }
    result.push(current);
    return result;
  }

  private jsonToXml(raw: string): string {
    const json = JSON.parse(raw);
    return `<?xml version="1.0" encoding="UTF-8"?>\n${this.objToXml(json, 'root', 0)}`;
  }

  private objToXml(obj: any, tag: string, depth: number): string {
    const indent = '  '.repeat(depth);
    if (Array.isArray(obj)) {
      return obj.map(item => this.objToXml(item, tag, depth)).join('\n');
    }
    if (obj === null || typeof obj !== 'object') {
      return `${indent}<${tag}>${this.escapeXml(String(obj ?? ''))}</${tag}>`;
    }
    const children = Object.entries(obj)
      .map(([k, v]) => this.objToXml(v, k, depth + 1))
      .join('\n');
    return `${indent}<${tag}>\n${children}\n${indent}</${tag}>`;
  }

  private escapeXml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  private xmlToJson(raw: string): string {
    const parser = new DOMParser();
    const doc = parser.parseFromString(raw, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('Invalid XML');
    return JSON.stringify(this.nodeToObj(doc.documentElement), null, 2);
  }

  private nodeToObj(node: Element): any {
    if (!node.children.length) return node.textContent?.trim() ?? '';
    const result: any = {};
    for (const child of Array.from(node.children)) {
      const val = this.nodeToObj(child);
      if (result[child.tagName] !== undefined) {
        if (!Array.isArray(result[child.tagName])) result[child.tagName] = [result[child.tagName]];
        result[child.tagName].push(val);
      } else {
        result[child.tagName] = val;
      }
    }
    return result;
  }
}
