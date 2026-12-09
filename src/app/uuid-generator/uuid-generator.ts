import { Component, computed, DestroyRef, HostListener, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DesignerHistory } from '../schema-designer/history.util';
import { copyToClipboard } from '../shared/clipboard';
import { ContextMenuItem, ContextMenuService } from '../shared/context-menu.service';
import { EditorPanelComponent } from '../shared/editor-panel';
import { formatBulkTokens } from './uuid-generator.util';
import { decodeUlidTimestampMs, decodeUuidV7TimestampMs, formatEpochReadable } from '../shared/smart-hover.util';
import { ToolActionsService } from '../shared/tool-actions.service';
import { buildSendToSubmenu } from '../shared/tool-context-menu';
import { HandoffTarget, readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  BulkTokenFormat,
  formatBracedToken,
  formatCsharpGuidParse,
  formatTokenAsHexBytes,
  generateAlnumToken,
  generateBase64UrlToken,
  generateHexToken,
  generateUlid,
  generateUuidV4,
  generateUuidV5,
  generateUuidV7,
  inspectUuidOrUlid,
  TokenFormat,
  UUID_NAMESPACES,
} from './uuid-generator.util';

export {
  generateAlnumToken,
  generateBase64UrlToken,
  generateHexToken,
  generateUlid,
  generateUuidV4,
  generateUuidV5,
  generateUuidV7,
  UUID_NAMESPACES,
};
export type { TokenFormat };

export interface GeneratedTokenItem {
  value: string;
  timeHint?: string;
}

@Component({
  selector: 'app-uuid-generator',
  imports: [MatCardModule, MatIconModule, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './uuid-generator.html',
  styleUrl: './uuid-generator.scss'
})
export class UuidGenerator implements OnInit {
  private readonly handoff = inject(ToolHandoffService, { optional: true });
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly history = new DesignerHistory<GeneratedTokenItem[]>(40);
  readonly historyTick = signal(0);
  readonly canUndo = computed(() => {
    this.historyTick();
    return this.history.canUndo;
  });
  readonly canRedo = computed(() => {
    this.historyTick();
    return this.history.canRedo;
  });

  readonly sendTargets: HandoffTarget[] = [
    { path: 'sql-in', label: 'SQL IN Clause', icon: 'playlist_add_check' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly format = signal<TokenFormat>('uuid');
  readonly bulkFormat = signal<BulkTokenFormat>('lines');
  readonly count = signal(5);
  readonly byteLength = signal(24);
  readonly uppercase = signal(false);
  readonly hyphens = signal(true);
  readonly v5Namespace = signal(UUID_NAMESPACES['DNS']);
  readonly v5Name = signal('api.example.com');
  readonly inspectInput = signal('');
  readonly items = signal<string[]>([]);
  readonly itemDetails = signal<GeneratedTokenItem[]>([]);
  readonly copiedIndex = signal<number | string | null>(null);

  readonly inspected = computed(() => {
    const info = inspectUuidOrUlid(this.inspectInput());
    if (!info) return null;
    const readable = info.timestampMs !== undefined ? formatEpochReadable(info.timestampMs) : null;
    return { ...info, readable };
  });

  readonly bulkPayload = computed(() => formatBulkTokens(this.items(), this.bulkFormat()));
  readonly bulkFilename = computed(() => {
    const f = this.bulkFormat();
    if (f === 'json') return `${this.format()}-tokens.json`;
    if (f === 'sql') return `${this.format()}-tokens.sql`;
    if (f === 'csharp') return `${this.format()}-tokens.cs`;
    return `${this.format()}-tokens.txt`;
  });

  readonly countPresets = [1, 5, 10, 25];
  readonly bulkFormats: { value: BulkTokenFormat; label: string }[] = [
    { value: 'lines', label: 'Lines' },
    { value: 'json', label: 'JSON' },
    { value: 'sql', label: 'SQL List' },
    { value: 'csharp', label: 'C# Array' },
  ];

  readonly formats: { value: TokenFormat; label: string }[] = [
    { value: 'uuid',      label: 'UUID v4' },
    { value: 'uuidv7',    label: 'UUID v7 (Time)' },
    { value: 'uuidv5',    label: 'UUID v5 (Name)' },
    { value: 'ulid',      label: 'ULID (Sortable)' },
    { value: 'hex',       label: 'Hex Token' },
    { value: 'base64url', label: 'Base64URL Secret' },
    { value: 'alnum',     label: 'Alphanumeric ID' },
  ];

  readonly namespacePresets = Object.entries(UUID_NAMESPACES).map(([label, uuid]) => ({ label, uuid }));
  readonly byteOptions = [16, 24, 32, 48, 64];

  constructor() {
    this.destroyRef.onDestroy(() => this.ctxMenu.close());
    this.toolActions.register(this.destroyRef, () => [
      { id: 'uuid-regen', label: 'UUID Gen: Regenerate Batch', icon: 'refresh', category: 'UUID / Token Gen', run: () => this.generate() },
      { id: 'uuid-copy-all', label: 'UUID Gen: Copy All Generated', icon: 'select_all', category: 'UUID / Token Gen', disabled: !this.items().length, run: () => void copyToClipboard(this.bulkPayload()) },
      { id: 'uuid-undo', label: 'UUID Gen: Undo', icon: 'undo', shortcut: 'Ctrl+Z', category: 'UUID / Token Gen', disabled: !this.canUndo(), run: () => this.undo() },
      { id: 'uuid-redo', label: 'UUID Gen: Redo', icon: 'redo', shortcut: 'Ctrl+Y', category: 'UUID / Token Gen', disabled: !this.canRedo(), run: () => this.redo() },
    ]);
    this.generate();
  }

  @HostListener('window:keydown', ['$event'])
  onUuidKeyDown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      if (event.shiftKey) this.redo();
      else this.undo();
    } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') {
      event.preventDefault();
      this.redo();
    }
  }

  ngOnInit(): void {
    const incoming = this.handoff?.consume('uuid');
    const sharedState = readShareState<{
      format?: TokenFormat;
      bulkFormat?: BulkTokenFormat;
      count?: number;
      byteLength?: number;
      uppercase?: boolean;
      hyphens?: boolean;
      v5Namespace?: string;
      v5Name?: string;
      inspectInput?: string;
    }>();
    if (sharedState?.format) this.format.set(sharedState.format);
    if (sharedState?.bulkFormat) this.bulkFormat.set(sharedState.bulkFormat);
    if (sharedState?.count) this.count.set(Math.max(1, Math.min(50, sharedState.count)));
    if (sharedState?.byteLength) this.byteLength.set(sharedState.byteLength);
    if (sharedState?.uppercase !== undefined) this.uppercase.set(sharedState.uppercase);
    if (sharedState?.hyphens !== undefined) this.hyphens.set(sharedState.hyphens);
    if (sharedState?.v5Namespace) this.v5Namespace.set(sharedState.v5Namespace);
    if (sharedState?.v5Name) this.v5Name.set(sharedState.v5Name);
    if (incoming) {
      this.inspectInput.set(incoming.trim());
    } else if (sharedState?.inspectInput) {
      this.inspectInput.set(sharedState.inspectInput);
    } else if (!sharedState) {
      const draftRaw = readToolDraft('uuid');
      if (draftRaw) {
        try {
          const parsed = JSON.parse(draftRaw) as {
            format?: TokenFormat;
            bulkFormat?: BulkTokenFormat;
            count?: number;
            byteLength?: number;
            uppercase?: boolean;
            hyphens?: boolean;
            inspectInput?: string;
            details?: GeneratedTokenItem[];
          };
          if (parsed.format) this.format.set(parsed.format);
          if (parsed.bulkFormat) this.bulkFormat.set(parsed.bulkFormat);
          if (parsed.count) this.count.set(Math.max(1, Math.min(50, parsed.count)));
          if (parsed.byteLength) this.byteLength.set(parsed.byteLength);
          if (parsed.uppercase !== undefined) this.uppercase.set(parsed.uppercase);
          if (parsed.hyphens !== undefined) this.hyphens.set(parsed.hyphens);
          if (parsed.inspectInput) this.inspectInput.set(parsed.inspectInput);
          if (Array.isArray(parsed.details) && parsed.details.length > 0) {
            this.itemDetails.set(parsed.details);
            this.items.set(parsed.details.map(d => d.value));
            return;
          }
        } catch {
          // Ignore invalid draft.
        }
      }
    }
    this.generate();
  }

  setFormat(fmt: TokenFormat): void {
    this.format.set(fmt);
    this.generate();
  }

  setBulkFormat(fmt: BulkTokenFormat): void {
    this.bulkFormat.set(fmt);
  }

  setCountPreset(val: number): void {
    this.count.set(val);
    this.generate();
  }

  onInspectInput(e: Event): void {
    this.inspectInput.set((e.target as HTMLInputElement).value);
  }

  inspectToken(val: string): void {
    this.inspectInput.set(val);
  }

  setCount(e: Event): void {
    const val = Math.max(1, Math.min(50, Number((e.target as HTMLInputElement).value) || 1));
    this.count.set(val);
    this.generate();
  }

  setByteLength(len: number): void {
    this.byteLength.set(len);
    this.generate();
  }

  onV5Namespace(e: Event): void {
    this.v5Namespace.set((e.target as HTMLInputElement).value);
    this.generate();
  }

  setV5Preset(uuid: string): void {
    this.v5Namespace.set(uuid);
    this.generate();
  }

  onV5Name(e: Event): void {
    this.v5Name.set((e.target as HTMLInputElement).value);
    this.generate();
  }

  toggleUppercase(): void {
    this.uppercase.set(!this.uppercase());
    this.generate();
  }

  toggleHyphens(): void {
    this.hyphens.set(!this.hyphens());
    this.generate();
  }

  generate(): void {
    void this.generateAsync();
  }

  private async generateAsync(): Promise<void> {
    const fmt = this.format();
    const n = this.count();
    const upper = this.uppercase();
    const hyph = this.hyphens();
    const len = this.byteLength();

    if (fmt === 'uuidv5') {
      const baseName = this.v5Name() || 'example';
      const ns = this.v5Namespace() || UUID_NAMESPACES['DNS'];
      const list = await Promise.all(
        Array.from({ length: n }, (_, i) =>
          generateUuidV5(ns, i === 0 ? baseName : `${baseName}:${i + 1}`, { uppercase: upper, hyphens: hyph })
        )
      );
      this.items.set(list);
      this.itemDetails.set(list.map(value => ({ value })));
      return;
    }

    const baseNow = Date.now();
    const details: GeneratedTokenItem[] = Array.from({ length: n }, (_, i) => {
      const ts = baseNow + i;
      let value: string;
      let timeHint: string | undefined;
      switch (fmt) {
        case 'uuid':
          value = generateUuidV4({ uppercase: upper, hyphens: hyph });
          break;
        case 'uuidv7': {
          value = generateUuidV7(ts, { uppercase: upper, hyphens: hyph });
          const ms = decodeUuidV7TimestampMs(value) ?? ts;
          timeHint = formatEpochReadable(ms).local;
          break;
        }
        case 'ulid': {
          value = generateUlid(ts, upper);
          const ms = decodeUlidTimestampMs(value) ?? ts;
          timeHint = formatEpochReadable(ms).local;
          break;
        }
        case 'hex':
          value = generateHexToken(len, upper);
          break;
        case 'base64url':
          value = generateBase64UrlToken(len);
          break;
        case 'alnum':
          value = generateAlnumToken(len);
          break;
      }
      return { value, timeHint };
    });

    this.items.set(details.map(d => d.value));
    this.itemDetails.set(details);
  }

  async copyOne(idx: number): Promise<void> {
    await this.copyIdxText(idx, this.items()[idx] ?? '');
  }

  async copyText(key: string, val: string): Promise<void> {
    if (await copyToClipboard(val)) {
      this.copiedIndex.set(key);
      setTimeout(() => this.copiedIndex.set(null), 1500);
    }
  }

  openItemContextMenu(event: MouseEvent, idx: number, item: GeneratedTokenItem): void {
    const fmt = this.format();
    const isUuid = fmt === 'uuid' || fmt === 'uuidv7' || fmt === 'uuidv5';
    const canInspect = isUuid || fmt === 'ulid';
    const canToggleCase = isUuid || fmt === 'ulid' || fmt === 'hex';
    const isAllUpper = item.value === item.value.toUpperCase();

    const items: ContextMenuItem[] = [
      {
        label: 'Copy Token',
        icon: 'content_copy',
        action: () => void this.copyIdxText(idx, item.value),
      },
      {
        label: 'Copy Formats',
        icon: 'data_object',
        children: [
          {
            label: 'Braced {...}',
            icon: 'data_object',
            action: () => void this.copyIdxText(idx, formatBracedToken(item.value)),
          },
          {
            label: 'C# Guid.Parse("...")',
            icon: 'code',
            disabled: !isUuid,
            disabledReason: 'Only UUID/GUID tokens can be parsed cleanly as System.Guid',
            action: () => void this.copyIdxText(idx, formatCsharpGuidParse(item.value)),
          },
          {
            label: 'Hex Bytes (0x...)',
            icon: 'memory',
            action: () => void this.copyIdxText(idx, formatTokenAsHexBytes(item.value)),
          },
          {
            label: 'JSON Quoted ("...")',
            icon: 'integration_instructions',
            action: () => void this.copyIdxText(idx, JSON.stringify(item.value)),
          },
          {
            label: "SQL Quoted ('...')",
            icon: 'storage',
            action: () => void this.copyIdxText(idx, `'${item.value.replaceAll("'", "''")}'`),
          },
        ],
      },
      { kind: 'separator' },
      {
        label: 'Regenerate Row',
        icon: 'refresh',
        disabled: fmt === 'uuidv5',
        disabledReason: 'UUID v5 is deterministic from namespace + name',
        action: () => this.regenerateRow(idx),
      },
      {
        label: isAllUpper ? 'Convert Row to lowercase' : 'Convert Row to UPPERCASE',
        icon: 'text_fields',
        disabled: !canToggleCase,
        disabledReason: 'Case folding applies to hex/UUID/ULID tokens without changing binary value',
        action: () => this.toggleRowCase(idx),
      },
      {
        label: 'Inspect UUID / ULID',
        icon: 'search',
        disabled: !canInspect,
        disabledReason: 'Only 128-bit UUID and 26-char ULID formats carry embedded metadata',
        action: () => this.inspectToken(item.value),
      },
      buildSendToSubmenu(this.handoff, this.sendTargets, () => this.bulkPayload()),
      { kind: 'separator' },
      {
        label: 'Copy All Generated Tokens',
        icon: 'select_all',
        action: () => void copyToClipboard(this.bulkPayload()),
      },
      {
        label: 'Remove Row',
        icon: 'delete_outline',
        shortcut: 'Del',
        danger: true,
        disabled: this.itemDetails().length <= 1,
        disabledReason: 'At least one generated token stays in the list',
        action: () => this.removeRow(idx),
      },
    ];

    this.ctxMenu.open(event, {
      title: `Token #${idx + 1}`,
      items,
    });
  }

  undo(): void {
    const prev = this.history.undo(this.itemDetails());
    if (prev) {
      this.itemDetails.set(prev);
      this.items.set(prev.map(d => d.value));
      this.historyTick.update(v => v + 1);
      this.persistDraft();
    }
  }

  redo(): void {
    const next = this.history.redo(this.itemDetails());
    if (next) {
      this.itemDetails.set(next);
      this.items.set(next.map(d => d.value));
      this.historyTick.update(v => v + 1);
      this.persistDraft();
    }
  }

  regenerateRow(idx: number): void {
    const fmt = this.format();
    if (fmt === 'uuidv5') return;
    const upper = this.uppercase();
    const hyph = this.hyphens();
    const len = this.byteLength();
    const ts = Date.now() + idx;
    let value: string;
    let timeHint: string | undefined;

    switch (fmt) {
      case 'uuid':
        value = generateUuidV4({ uppercase: upper, hyphens: hyph });
        break;
      case 'uuidv7': {
        value = generateUuidV7(ts, { uppercase: upper, hyphens: hyph });
        const ms = decodeUuidV7TimestampMs(value) ?? ts;
        timeHint = formatEpochReadable(ms).local;
        break;
      }
      case 'ulid': {
        value = generateUlid(ts, upper);
        const ms = decodeUlidTimestampMs(value) ?? ts;
        timeHint = formatEpochReadable(ms).local;
        break;
      }
      case 'hex':
        value = generateHexToken(len, upper);
        break;
      case 'base64url':
        value = generateBase64UrlToken(len);
        break;
      case 'alnum':
        value = generateAlnumToken(len);
        break;
    }

    this.history.push(this.itemDetails());
    this.historyTick.update(v => v + 1);
    const next = this.itemDetails().map((cur, i) => (i === idx ? { value, timeHint } : cur));
    this.itemDetails.set(next);
    this.items.set(next.map(d => d.value));
    this.persistDraft();
  }

  toggleRowCase(idx: number): void {
    const list = this.itemDetails();
    const cur = list[idx];
    if (!cur) return;
    this.history.push(list);
    this.historyTick.update(v => v + 1);
    const isUpper = cur.value === cur.value.toUpperCase();
    const nextVal = isUpper ? cur.value.toLowerCase() : cur.value.toUpperCase();
    const next = list.map((d, i) => (i === idx ? { ...d, value: nextVal } : d));
    this.itemDetails.set(next);
    this.items.set(next.map(d => d.value));
    this.persistDraft();
  }

  removeRow(idx: number): void {
    const list = this.itemDetails();
    if (list.length <= 1 || idx < 0 || idx >= list.length) return;
    this.history.push(list);
    this.historyTick.update(v => v + 1);
    const next = list.filter((_, i) => i !== idx);
    this.itemDetails.set(next);
    this.items.set(next.map(d => d.value));
    this.persistDraft();
  }

  private persistDraft(): void {
    saveToolDraft(
      'uuid',
      JSON.stringify({
        format: this.format(),
        bulkFormat: this.bulkFormat(),
        count: this.count(),
        byteLength: this.byteLength(),
        uppercase: this.uppercase(),
        hyphens: this.hyphens(),
        inspectInput: this.inspectInput(),
        details: this.itemDetails(),
      })
    );
  }

  private async copyIdxText(idx: number, val: string): Promise<void> {
    if (await copyToClipboard(val)) {
      this.copiedIndex.set(idx);
      setTimeout(() => {
        if (this.copiedIndex() === idx) this.copiedIndex.set(null);
      }, 1500);
    }
  }
}
