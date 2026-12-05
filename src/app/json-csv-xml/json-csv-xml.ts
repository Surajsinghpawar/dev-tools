import { Component, computed, ElementRef, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';

type ConvertMode = 'json-to-csv' | 'csv-to-json' | 'json-to-xml' | 'xml-to-json';

const SAMPLES_CSV_XML: Record<ConvertMode, string> = {
  'json-to-csv': JSON.stringify([{ id: 1, name: 'Ada', role: 'Admin' }, { id: 2, name: 'Grace', role: 'Lead', note: 'COBOL' }], null, 2),
  'csv-to-json': `id,name,role\n1,Ada,Admin\n2,"Grace, H.",Lead`,
  'json-to-xml': JSON.stringify({ order: { id: 101, customer: 'Ada', paid: true } }, null, 2),
  'xml-to-json': `<order>\n  <id>101</id>\n  <customer>Ada</customer>\n  <paid>true</paid>\n</order>`,
};

function escapeCsvCell(value: unknown): string {
  const s = value === null || value === undefined
    ? ''
    : typeof value === 'object' ? JSON.stringify(value) : String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function jsonToCsv(raw: string): string {
  const json = JSON.parse(raw);
  const arr: any[] = Array.isArray(json) ? json : [json];
  if (!arr.length) return '';

  const headerSet = new Set<string>();
  for (const row of arr) {
    if (row && typeof row === 'object' && !Array.isArray(row)) {
      for (const k of Object.keys(row)) headerSet.add(k);
    }
  }
  const headers = Array.from(headerSet);
  if (!headers.length) {
    return ['value', ...arr.map(item => escapeCsvCell(item))].join('\n');
  }

  const rows = arr.map(row =>
    headers.map(h => (row && typeof row === 'object' ? escapeCsvCell(row[h]) : '')).join(',')
  );
  return [headers.map(h => escapeCsvCell(h)).join(','), ...rows].join('\n');
}

/** RFC-4180 compliant CSV parser supporting CRLF, escaped quotes, and quoted newlines. */
export function parseCsvRows(raw: string): string[][] {
  const input = raw.replace(/\r\n?/g, '\n');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  row.push(field);
  rows.push(row);

  while (rows.length > 0 && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') {
    rows.pop();
  }
  return rows;
}

export function csvToJson(raw: string): string {
  const rows = parseCsvRows(raw.trim());
  if (!rows.length) return '[]';
  const headers = rows[0].map(h => h.trim());
  const result = rows.slice(1).map(values => {
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => {
      if (h !== '__proto__' && h !== 'constructor' && h !== 'prototype') {
        obj[h] = values[i]?.trim() ?? '';
      }
    });
    return obj;
  });
  return JSON.stringify(result, null, 2);
}

function sanitizeXmlTag(tag: string): string {
  const cleaned = tag.replace(/[^A-Za-z0-9_.\-:]/g, '_');
  if (!cleaned) return 'item';
  return /^[A-Za-z_:]/.test(cleaned) ? cleaned : `_${cleaned}`;
}

function escapeXml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function objToXml(obj: unknown, tag: string, depth: number): string {
  const indent = '  '.repeat(depth);
  const safeTag = sanitizeXmlTag(tag);
  if (Array.isArray(obj)) {
    if (depth === 0) {
      if (!obj.length) return `${indent}<${safeTag} />`;
      const items = obj.map(item => objToXml(item, 'item', depth + 1)).join('\n');
      return `${indent}<${safeTag}>\n${items}\n${indent}</${safeTag}>`;
    }
    return obj.map(item => objToXml(item, safeTag, depth)).join('\n');
  }
  if (obj === null || typeof obj !== 'object') {
    return `${indent}<${safeTag}>${escapeXml(String(obj ?? ''))}</${safeTag}>`;
  }
  const entries = Object.entries(obj as Record<string, unknown>);
  if (!entries.length) return `${indent}<${safeTag} />`;
  const children = entries
    .map(([k, v]) => objToXml(v, k, depth + 1))
    .join('\n');
  return `${indent}<${safeTag}>\n${children}\n${indent}</${safeTag}>`;
}

export function jsonToXml(raw: string): string {
  const json = JSON.parse(raw);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${objToXml(json, 'root', 0)}`;
}

@Component({
  selector: 'app-json-csv-xml',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './json-csv-xml.html',
  styleUrl: './json-csv-xml.scss'
})
export class JsonCsvXml {
  readonly mode = signal<ConvertMode>('json-to-csv');
  readonly rawInput = signal('');
  readonly parseError = signal('');
  readonly output = signal('');
  readonly copied = signal(false);

  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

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
    this.rawInput.set('');
    if (this.inputPre?.nativeElement) {
      this.inputPre.nativeElement.innerText = '';
    }
  }

  loadExample(): void {
    const sample = SAMPLES_CSV_XML[this.mode()];
    this.inputRaw = sample;
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = sample;
    this.generate();
  }

  swap(): void {
    const out = this.output();
    if (!out) return;
    const inverse: Record<ConvertMode, ConvertMode> = {
      'json-to-csv': 'csv-to-json',
      'csv-to-json': 'json-to-csv',
      'json-to-xml': 'xml-to-json',
      'xml-to-json': 'json-to-xml',
    };
    this.mode.set(inverse[this.mode()]);
    this.inputRaw = out;
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = out;
    this.generate();
  }

  clear(): void {
    this.inputRaw = '';
    this.rawInput.set('');
    this.output.set('');
    this.parseError.set('');
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = '';
  }

  download(): void {
    const m = this.mode();
    const ext = m === 'json-to-csv' ? 'csv' : m === 'json-to-xml' ? 'xml' : 'json';
    downloadTextFile(`converted.${ext}`, this.output());
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private generate(): void {
    const raw = this.inputRaw;
    this.rawInput.set(raw);
    if (!raw.trim()) { this.output.set(''); this.parseError.set(''); return; }
    try {
      let result = '';
      switch (this.mode()) {
        case 'json-to-csv': result = jsonToCsv(raw); break;
        case 'csv-to-json': result = csvToJson(raw); break;
        case 'json-to-xml': result = jsonToXml(raw); break;
        case 'xml-to-json': result = this.xmlToJson(raw); break;
      }
      this.output.set(result);
      this.parseError.set('');
    } catch (e: any) {
      this.parseError.set(e.message ?? 'Conversion error');
      this.output.set('');
    }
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
      if (Object.hasOwn(result, child.tagName)) {
        if (!Array.isArray(result[child.tagName])) result[child.tagName] = [result[child.tagName]];
        result[child.tagName].push(val);
      } else {
        result[child.tagName] = val;
      }
    }
    return result;
  }
}
