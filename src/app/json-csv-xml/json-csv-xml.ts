import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { JsonTreeComponent } from '../shared/json-tree';
import { OutputCopyVariant } from '../shared/output-actions';
import { tryFixRelaxedJson } from '../shared/text-metrics.util';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { parseCsvRows } from '../shared/csv.util';

export { parseCsvRows } from '../shared/csv.util';

type ConvertMode = 'json-to-csv' | 'csv-to-json' | 'json-to-xml' | 'xml-to-json';

const SAMPLES_CSV_XML: Record<ConvertMode, string> = {
  'json-to-csv': JSON.stringify([{ id: 1, name: 'Ada', role: 'Admin' }, { id: 2, name: 'Grace', role: 'Lead', note: 'COBOL' }], null, 2),
  'csv-to-json': `id,name,role\n1,Ada,Admin\n2,"Grace, H.",Lead`,
  'json-to-xml': JSON.stringify({ order: { id: 101, customer: 'Ada', paid: true } }, null, 2),
  'xml-to-json': `<order>\n  <id>101</id>\n  <customer>Ada</customer>\n  <paid>true</paid>\n</order>`,
};

function escapeCsvCell(value: unknown, delimiter = ','): string {
  const s = value === null || value === undefined
    ? ''
    : typeof value === 'object' ? JSON.stringify(value) : String(value);
  return (s.includes(delimiter) || /[",\r\n]/.test(s)) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function jsonToCsv(raw: string, delimiter = ','): string {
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
    return ['value', ...arr.map(item => escapeCsvCell(item, delimiter))].join('\n');
  }

  const rows = arr.map(row =>
    headers.map(h => (row && typeof row === 'object' ? escapeCsvCell(row[h], delimiter) : '')).join(delimiter)
  );
  return [headers.map(h => escapeCsvCell(h, delimiter)).join(delimiter), ...rows].join('\n');
}

function inferCsvCellValue(val: string): unknown {
  if (val === 'true') return true;
  if (val === 'false') return false;
  if (val === 'null') return null;
  if (val !== '' && /^-?\d+(?:\.\d+)?$/.test(val)) return Number(val);
  return val;
}

export function csvToJson(raw: string, delimiter = ',', parseTypes = false): string {
  const rows = parseCsvRows(raw.trim(), delimiter);
  if (!rows.length) return '[]';
  const headers = rows[0].map(h => h.trim());
  const result = rows.slice(1).map(values => {
    const obj: Record<string, unknown> = {};
    headers.forEach((h, i) => {
      if (h !== '__proto__' && h !== 'constructor' && h !== 'prototype') {
        const cell = values[i]?.trim() ?? '';
        obj[h] = parseTypes ? inferCsvCellValue(cell) : cell;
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

export function jsonToXml(raw: string, rootTag = 'root'): string {
  const json = JSON.parse(raw);
  return `<?xml version="1.0" encoding="UTF-8"?>\n${objToXml(json, rootTag.trim() || 'root', 0)}`;
}

@Component({
  selector: 'app-json-csv-xml',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, JsonTreeComponent, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './json-csv-xml.html',
  styleUrl: './json-csv-xml.scss'
})
export class JsonCsvXml implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly viewMode = signal<'code' | 'tree'>('code');
  readonly csvDelimiter = signal<',' | ';' | '\t' | '|'>(',');
  readonly csvTyped = signal(false);
  readonly xmlRootTag = signal('root');
  readonly canFixJson = signal(false);
  readonly sendTargets: HandoffTarget[] = [
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'jsonpath', label: 'JSONPath Tester', icon: 'filter_alt' },
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
  ];

  readonly mode = signal<ConvertMode>('json-to-csv');
  readonly rawInput = signal('');
  readonly parseError = signal('');
  readonly output = signal('');
  readonly copied = signal(false);

  @ViewChild('inputPre') inputPre?: ElementRef<HTMLElement>;

  readonly outputFilename = computed(() => {
    const m = this.mode();
    const ext = m === 'json-to-csv' ? 'csv' : m === 'json-to-xml' ? 'xml' : 'json';
    return `converted.${ext}`;
  });

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('csv-xml');
    const sharedState = readShareState<{ mode?: ConvertMode; input?: string }>();
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.inputRaw) {
      if (incoming) {
        const t = incoming.trimStart();
        if (t.startsWith('<')) this.mode.set('xml-to-json');
        else if (!t.startsWith('{') && !t.startsWith('[')) this.mode.set('csv-to-json');
      }
      this.inputRaw = initial;
      if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = initial;
      this.generate();
    } else if (!this.inputRaw && shouldAutoLoadExample('csv-xml')) {
      this.loadExample();
    }
  }

  readonly modes: { value: ConvertMode; label: string }[] = [
    { value: 'json-to-csv', label: 'JSON → CSV' },
    { value: 'csv-to-json', label: 'CSV → JSON' },
    { value: 'json-to-xml', label: 'JSON → XML' },
    { value: 'xml-to-json', label: 'XML → JSON' },
  ];

  readonly tableCopyVariants: OutputCopyVariant[] = [
    {
      id: 'md-table',
      label: 'Copy as Markdown Table',
      icon: 'table_rows',
      getValue: () => this.buildMarkdownTable(),
    },
  ];

  buildMarkdownTable(): string {
    const m = this.mode();
    const rows =
      m === 'json-to-csv'
        ? parseCsvRows(this.output(), this.csvDelimiter())
        : m === 'csv-to-json'
          ? parseCsvRows(this.inputRaw.trim(), this.csvDelimiter())
          : [];
    if (rows.length === 0) return this.output();
    const esc = (cell: string) => cell.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
    const header = rows[0].map(esc);
    const sep = header.map(() => '---');
    const body = rows.slice(1).map(r => header.map((_, i) => esc(r[i] ?? '')));
    return [
      `| ${header.join(' | ')} |`,
      `| ${sep.join(' | ')} |`,
      ...body.map(r => `| ${r.join(' | ')} |`),
    ].join('\n');
  }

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

  onPanelPaste(text: string): void {
    this.inputRaw = text;
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = text;
    this.generate();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.onPanelPaste(payload.content);
  }

  onInput(event: Event): void {
    setTimeout(() => {
      this.inputRaw = (event.target as HTMLElement).innerText;
      this.generate();
    });
  }

  onPaste(event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    const el = event.target as HTMLElement;
    insertPlainTextAtSelection(el, text);
    setTimeout(() => {
      this.inputRaw = el.innerText;
      this.generate();
    });
  }

  setMode(m: ConvertMode): void {
    const prevIsJson = this.mode() === 'json-to-csv' || this.mode() === 'json-to-xml';
    const nextIsJson = m === 'json-to-csv' || m === 'json-to-xml';
    this.mode.set(m);
    if (prevIsJson && nextIsJson && this.inputRaw.trim()) {
      this.generate();
      return;
    }
    this.output.set('');
    this.parseError.set('');
    this.canFixJson.set(false);
    this.inputRaw = '';
    this.rawInput.set('');
    if (this.inputPre?.nativeElement) {
      this.inputPre.nativeElement.innerText = '';
    }
  }

  setCsvDelimiter(delim: ',' | ';' | '\t' | '|'): void {
    this.csvDelimiter.set(delim);
    if (this.inputRaw.trim()) this.generate();
  }

  toggleCsvTyped(): void {
    this.csvTyped.update(v => !v);
    if (this.inputRaw.trim()) this.generate();
  }

  onXmlRootInput(e: Event): void {
    this.xmlRootTag.set((e.target as HTMLInputElement).value);
    if (this.inputRaw.trim()) this.generate();
  }

  fixInputJson(): void {
    const fixed = tryFixRelaxedJson(this.inputRaw);
    if (fixed === null) return;
    this.inputRaw = fixed;
    if (this.inputPre?.nativeElement) this.inputPre.nativeElement.innerText = fixed;
    this.generate();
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
    if (!raw.trim()) { this.output.set(''); this.parseError.set(''); this.canFixJson.set(false); return; }
    try {
      let result = '';
      switch (this.mode()) {
        case 'json-to-csv': result = jsonToCsv(raw, this.csvDelimiter()); break;
        case 'csv-to-json': result = csvToJson(raw, this.csvDelimiter(), this.csvTyped()); break;
        case 'json-to-xml': result = jsonToXml(raw, this.xmlRootTag()); break;
        case 'xml-to-json': result = this.xmlToJson(raw); break;
      }
      this.output.set(result);
      this.parseError.set('');
      this.canFixJson.set(false);
    } catch (e: any) {
      this.parseError.set(e.message ?? 'Conversion error');
      const isJsonIn = this.mode() === 'json-to-csv' || this.mode() === 'json-to-xml';
      this.canFixJson.set(isJsonIn && tryFixRelaxedJson(raw) !== null);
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
