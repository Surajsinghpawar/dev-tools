import { AfterViewInit, Component, computed, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { ToolHandoffService } from '../shared/tool-handoff';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { computeLineDiff, DiffLine } from '../text-diff/text-diff';

interface TableDiffRow {
  type: 'added' | 'removed' | 'changed' | 'same';
  key: string;
  left?: string;
  right?: string;
}

const SAMPLE_JSON_A = `{
  "service": "orders-api",
  "version": "1.2.0",
  "features": { "darkGlass": false, "retries": 3 },
  "tags": ["stable", "v1"]
}`;

const SAMPLE_JSON_B = `{
  "service": "orders-api",
  "version": "1.3.0",
  "features": { "darkGlass": true, "retries": 3, "cache": true },
  "tags": ["stable", "v2"]
}`;

const SAMPLE_TEXT_A = `server=localhost
port=5432
timeout=30
log_level=info`;

const SAMPLE_TEXT_B = `server=prod.db.internal
port=5432
ssl=require
log_level=warn`;

function sortJsonKeysDeep(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sortJsonKeysDeep);
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = sortJsonKeysDeep((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

@Component({
  selector: 'app-diff-viewer',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './diff-viewer.html',
  styleUrl: './diff-viewer.scss'
})
export class DiffViewerTool implements OnInit, AfterViewInit {
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('leftPre') leftPre?: ElementRef<HTMLElement>;
  @ViewChild('rightPre') rightPre?: ElementRef<HTMLElement>;

  readonly mode = signal<'json' | 'text'>('json');
  readonly leftRaw = signal('');
  readonly rightRaw = signal('');
  readonly leftError = signal('');
  readonly rightError = signal('');
  readonly viewMode = signal<'line' | 'table'>('line');
  readonly showSame = signal(true);
  readonly sortKeys = signal(true);
  readonly copied = signal(false);

  ngOnInit(): void {
    const modeData = this.route?.snapshot?.data?.['mode'];
    if (modeData === 'text' || modeData === 'json') {
      this.mode.set(modeData);
    }
  }

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('diff');
    if (incoming && !this.leftRaw()) {
      const t = incoming.trimStart();
      if (!t.startsWith('{') && !t.startsWith('[')) {
        this.mode.set('text');
      }
      if (this.leftPre?.nativeElement) this.leftPre.nativeElement.innerText = incoming;
      this.updateSide('left', incoming);
    }
  }

  private readonly parsedPair = computed<{ left: unknown; right: unknown } | null>(() => {
    if (this.mode() !== 'json') return null;
    const l = this.leftRaw();
    const r = this.rightRaw();
    if (!l.trim() || !r.trim()) return null;
    try {
      return { left: JSON.parse(l), right: JSON.parse(r) };
    } catch {
      return null;
    }
  });

  readonly lineDiff = computed<DiffLine[]>(() => {
    if (this.mode() === 'text') {
      return computeLineDiff(this.leftRaw(), this.rightRaw());
    }
    const pair = this.parsedPair();
    if (!pair) return [];
    const lObj = this.sortKeys() ? sortJsonKeysDeep(pair.left) : pair.left;
    const rObj = this.sortKeys() ? sortJsonKeysDeep(pair.right) : pair.right;
    return computeLineDiff(JSON.stringify(lObj, null, 2), JSON.stringify(rObj, null, 2));
  });

  readonly tableDiff = computed<TableDiffRow[]>(() => {
    const pair = this.parsedPair();
    if (!pair) return [];
    return this.diffObjects(pair.left, pair.right, '');
  });

  readonly stats = computed(() => {
    if (this.mode() === 'json' && this.viewMode() === 'table') {
      const d = this.tableDiff();
      return {
        added: d.filter(x => x.type === 'added').length,
        removed: d.filter(x => x.type === 'removed').length,
        changed: d.filter(x => x.type === 'changed').length,
        same: d.filter(x => x.type === 'same').length,
      };
    }
    const lines = this.lineDiff();
    return {
      added: lines.filter(x => x.type === 'added').length,
      removed: lines.filter(x => x.type === 'removed').length,
      changed: 0,
      same: lines.filter(x => x.type === 'same').length,
    };
  });

  readonly hasDifferences = computed(() => {
    const s = this.stats();
    return s.added > 0 || s.removed > 0 || s.changed > 0;
  });

  setMode(mode: 'json' | 'text'): void {
    this.mode.set(mode);
    if (mode === 'text') {
      this.leftError.set('');
      this.rightError.set('');
    } else {
      this.validateSide('left', this.leftRaw());
      this.validateSide('right', this.rightRaw());
    }
  }

  onPreInput(side: 'left' | 'right', event: Event): void {
    const el = event.target as HTMLElement;
    setTimeout(() => this.updateSide(side, el.innerText));
  }

  onPrePaste(side: 'left' | 'right', event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    const el = event.target as HTMLElement;
    setTimeout(() => this.updateSide(side, el.innerText));
  }

  onTextAreaInput(side: 'left' | 'right', event: Event): void {
    this.updateSide(side, (event.target as HTMLTextAreaElement).value);
  }

  loadExample(): void {
    const l = this.mode() === 'json' ? SAMPLE_JSON_A : SAMPLE_TEXT_A;
    const r = this.mode() === 'json' ? SAMPLE_JSON_B : SAMPLE_TEXT_B;
    this.setBothSides(l, r);
  }

  swap(): void {
    const l = this.leftRaw();
    const r = this.rightRaw();
    if (!l && !r) return;
    this.setBothSides(r, l);
  }

  clear(): void {
    this.setBothSides('', '');
  }

  async copyDiff(): Promise<void> {
    let text = '';
    if (this.mode() === 'json' && this.viewMode() === 'table') {
      text = this.tableDiff()
        .filter(row => this.showSame() || row.type !== 'same')
        .map(row => `[${row.type.toUpperCase()}] ${row.key}: ${row.left ?? '—'} -> ${row.right ?? '—'}`)
        .join('\n');
    } else {
      text = this.lineDiff()
        .filter(line => this.showSame() || line.type !== 'same')
        .map(line => `${line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '} ${line.text}`)
        .join('\n');
    }
    if (await copyToClipboard(text)) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private setBothSides(left: string, right: string): void {
    if (this.leftPre?.nativeElement) this.leftPre.nativeElement.innerText = left;
    if (this.rightPre?.nativeElement) this.rightPre.nativeElement.innerText = right;
    this.updateSide('left', left);
    this.updateSide('right', right);
  }

  private updateSide(side: 'left' | 'right', val: string): void {
    if (side === 'left') this.leftRaw.set(val);
    else this.rightRaw.set(val);
    this.validateSide(side, val);
  }

  private validateSide(side: 'left' | 'right', val: string): void {
    const errSig = side === 'left' ? this.leftError : this.rightError;
    if (this.mode() === 'text' || !val.trim()) {
      errSig.set('');
      return;
    }
    try {
      JSON.parse(val);
      errSig.set('');
    } catch {
      errSig.set('Invalid JSON');
    }
  }

  private diffObjects(left: any, right: any, prefix: string): TableDiffRow[] {
    if (
      left === null || right === null ||
      typeof left !== 'object' || typeof right !== 'object' ||
      Array.isArray(left) !== Array.isArray(right)
    ) {
      const lv = JSON.stringify(left);
      const rv = JSON.stringify(right);
      return [{ type: lv === rv ? 'same' : 'changed', key: prefix || '$', left: lv, right: rv }];
    }

    const lines: TableDiffRow[] = [];
    const allKeys = new Set([...Object.keys(left), ...Object.keys(right)]);

    for (const key of allKeys) {
      const fullKey = prefix ? `${prefix}.${key}` : key;
      const hasLeft = Object.hasOwn(left, key);
      const hasRight = Object.hasOwn(right, key);

      if (!hasLeft) {
        lines.push({ type: 'added', key: fullKey, right: JSON.stringify(right[key]) });
      } else if (!hasRight) {
        lines.push({ type: 'removed', key: fullKey, left: JSON.stringify(left[key]) });
      } else if (
        typeof left[key] === 'object' && left[key] !== null &&
        typeof right[key] === 'object' && right[key] !== null &&
        !Array.isArray(left[key]) && !Array.isArray(right[key])
      ) {
        lines.push(...this.diffObjects(left[key], right[key], fullKey));
      } else {
        const lv = JSON.stringify(left[key]);
        const rv = JSON.stringify(right[key]);
        lines.push({ type: lv === rv ? 'same' : 'changed', key: fullKey, left: lv, right: rv });
      }
    }
    return lines;
  }
}
