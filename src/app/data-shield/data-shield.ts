import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DbSqlDialect } from '../schema-designer/db-schema.util';
import { copyToClipboard } from '../shared/clipboard';
import { CodeEditorComponent } from '../shared/code-editor';
import { ContextMenuService } from '../shared/context-menu.service';
import { downloadTextFile } from '../shared/download';
import { ToolActionsService } from '../shared/tool-actions.service';
import { buildSendToSubmenu } from '../shared/tool-context-menu';
import { HandoffTarget, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  DATA_SHIELD_PRESETS,
  DataShieldMode,
  DetectedPiiField,
  generateRelationalSeed,
  MaskingStrategy,
  scrubPayload,
  ScrubInputFormat,
  SeedExportFormat,
  SeedTableSummary,
} from './data-shield.util';

interface DataShieldDraft {
  mode: DataShieldMode;
  presetId: string;
  input: string;
  scrubFormat: ScrubInputFormat;
  defaultStrategy: MaskingStrategy;
  salt: string;
  rowsPerTable: number;
  seed: number;
  nullRatePercent: number;
  dialect: DbSqlDialect;
  seedFormat: SeedExportFormat;
}

@Component({
  selector: 'app-data-shield',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, CodeEditorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './data-shield.html',
  styleUrl: './data-shield.scss',
})
export class DataShieldTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly destroyRef = inject(DestroyRef);

  readonly presets = DATA_SHIELD_PRESETS;
  readonly strategies: Array<{ value: MaskingStrategy; label: string }> = [
    { value: 'pseudonymize', label: 'Pseudonymize (Consistent)' },
    { value: 'partial', label: 'Partial Mask (a***@b***)' },
    { value: 'synthetic', label: 'Synthetic Replacement' },
    { value: 'redact', label: 'Hard Redact ([REDACTED])' },
    { value: 'keep', label: 'Keep Unmasked' },
  ];

  readonly sendTargets: HandoffTarget[] = [
    { path: 'sql-playground', label: 'SQL Playground', icon: 'query_stats' },
    { path: 'mock-api', label: 'Mock API Studio', icon: 'waterfall_chart' },
    { path: 'war-room', label: 'P2P War Room', icon: 'podcasts' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly mode = signal<DataShieldMode>('scrub');
  readonly selectedPresetId = signal(DATA_SHIELD_PRESETS[0].id);
  readonly inputText = signal(DATA_SHIELD_PRESETS[0].input);
  readonly scrubFormat = signal<ScrubInputFormat>('auto');
  readonly defaultStrategy = signal<MaskingStrategy>('pseudonymize');
  readonly salt = signal('shield-prod-42');
  readonly fieldOverrides = signal<Record<string, MaskingStrategy>>({});

  readonly rowsPerTable = signal(5);
  readonly seedValue = signal(42);
  readonly nullRatePercent = signal(10);
  readonly dialect = signal<DbSqlDialect>('postgres');
  readonly seedFormat = signal<SeedExportFormat>('sql-insert');
  readonly statusMessage = signal('');

  readonly scrubReport = computed(() =>
    scrubPayload({
      input: this.inputText(),
      format: this.scrubFormat(),
      defaultStrategy: this.defaultStrategy(),
      salt: this.salt(),
      fieldOverrides: this.fieldOverrides(),
    })
  );

  readonly seedReport = computed(() =>
    generateRelationalSeed({
      ddl: this.inputText(),
      rowsPerTable: this.rowsPerTable(),
      seed: this.seedValue(),
      nullRatePercent: this.nullRatePercent(),
      dialect: this.dialect(),
      outputFormat: this.seedFormat(),
    })
  );

  readonly activeOutputText = computed(() =>
    this.mode() === 'scrub' ? this.scrubReport().sanitizedOutput : this.seedReport().outputCode
  );

  readonly inputLang = computed(() => {
    if (this.mode() === 'seed') return 'sql';
    const fmt = this.scrubReport().detectedFormat;
    if (fmt === 'json') return 'json';
    if (fmt === 'sql-insert') return 'sql';
    return 'plaintext';
  });

  readonly outputLang = computed(() => {
    if (this.mode() === 'scrub') return this.inputLang();
    const fmt = this.seedFormat();
    if (fmt === 'sql-insert') return 'sql';
    if (fmt === 'ef-core') return 'csharp';
    if (fmt === 'typescript') return 'typescript';
    return 'json';
  });

  readonly scoreTone = computed<'safe' | 'warn' | 'breaking'>(() => {
    const score = this.scrubReport().privacyScore;
    if (score >= 95) return 'safe';
    if (score >= 70) return 'warn';
    return 'breaking';
  });

  constructor() {
    effect(() => {
      const draft: DataShieldDraft = {
        mode: this.mode(),
        presetId: this.selectedPresetId(),
        input: this.inputText(),
        scrubFormat: this.scrubFormat(),
        defaultStrategy: this.defaultStrategy(),
        salt: this.salt(),
        rowsPerTable: this.rowsPerTable(),
        seed: this.seedValue(),
        nullRatePercent: this.nullRatePercent(),
        dialect: this.dialect(),
        seedFormat: this.seedFormat(),
      };
      saveToolDraft('data-shield', JSON.stringify(draft));
    });
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.ctxMenu.close());
    const rawDraft = readToolDraft('data-shield');
    if (rawDraft) {
      try {
        const d = JSON.parse(rawDraft) as Partial<DataShieldDraft>;
        if (d.mode === 'scrub' || d.mode === 'seed') this.mode.set(d.mode);
        if (typeof d.presetId === 'string') this.selectedPresetId.set(d.presetId);
        if (typeof d.input === 'string') this.inputText.set(d.input);
        if (d.scrubFormat) this.scrubFormat.set(d.scrubFormat);
        if (d.defaultStrategy) this.defaultStrategy.set(d.defaultStrategy);
        if (typeof d.salt === 'string') this.salt.set(d.salt);
        if (typeof d.rowsPerTable === 'number') this.rowsPerTable.set(d.rowsPerTable);
        if (typeof d.seed === 'number') this.seedValue.set(d.seed);
        if (typeof d.nullRatePercent === 'number') this.nullRatePercent.set(d.nullRatePercent);
        if (d.dialect) this.dialect.set(d.dialect);
        if (d.seedFormat) this.seedFormat.set(d.seedFormat);
      } catch {
        // ignore invalid local draft
      }
    }

    const incoming = this.handoff.consume('data-shield');
    if (incoming) {
      this.mode.set(/\bCREATE\s+TABLE\b/i.test(incoming) && !/\bINSERT\s+INTO\b/i.test(incoming) ? 'seed' : 'scrub');
      this.inputText.set(incoming);
      this.fieldOverrides.set({});
      this.flashStatus('Loaded incoming handoff payload.');
    }

    this.toolActions.register(this.destroyRef, () => [
      { id: 'ds-copy', label: 'Copy Sanitized / Seed Output', icon: 'content_copy', run: () => void this.copyOutput() },
      { id: 'ds-reroll', label: 'Rotate Salt / PRNG Seed', icon: 'casino', run: () => this.rotateSeed() },
      { id: 'ds-reset', label: 'Reset Overrides', icon: 'restart_alt', run: () => this.resetOverrides() },
    ]);
  }

  loadPreset(id: string): void {
    const found = DATA_SHIELD_PRESETS.find(p => p.id === id);
    if (!found) return;
    this.selectedPresetId.set(found.id);
    this.mode.set(found.mode);
    this.dialect.set(found.dialect);
    this.inputText.set(found.input);
    this.fieldOverrides.set({});
    this.scrubFormat.set('auto');
    this.flashStatus(`Loaded "${found.label}".`);
  }

  switchMode(next: DataShieldMode): void {
    this.mode.set(next);
    const curPreset = DATA_SHIELD_PRESETS.find(p => p.id === this.selectedPresetId());
    if (curPreset && curPreset.mode !== next) {
      const match = DATA_SHIELD_PRESETS.find(p => p.mode === next);
      if (match) {
        this.selectedPresetId.set(match.id);
        this.inputText.set(match.input);
        this.fieldOverrides.set({});
      }
    }
  }

  setFieldStrategy(key: string, strat: MaskingStrategy): void {
    this.fieldOverrides.update(cur => ({ ...cur, [key]: strat }));
  }

  resetOverrides(): void {
    this.fieldOverrides.set({});
    this.flashStatus('Cleared per-field masking overrides.');
  }

  rotateSeed(): void {
    if (this.mode() === 'scrub') {
      const nextNum = Math.floor(Math.random() * 9000) + 1000;
      this.salt.set(`shield-salt-${nextNum}`);
      this.flashStatus(`Rotated deterministic pseudonymization salt to shield-salt-${nextNum}.`);
    } else {
      const next = (this.seedValue() + 17) % 9999;
      this.seedValue.set(next || 1);
      this.flashStatus(`Updated seed to ${next || 1}.`);
    }
  }

  onFilePicked(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      this.inputText.set(content);
      this.fieldOverrides.set({});
      this.flashStatus(`Loaded ${file.name}.`);
    };
    reader.readAsText(file);
    if (input) input.value = '';
  }

  async copyOutput(): Promise<void> {
    await copyToClipboard(this.activeOutputText());
    this.flashStatus('Copied output to clipboard.');
  }

  downloadOutput(): void {
    const ext =
      this.mode() === 'scrub'
        ? this.scrubReport().detectedFormat === 'json'
          ? 'json'
          : this.scrubReport().detectedFormat === 'sql-insert'
            ? 'sql'
            : this.scrubReport().detectedFormat === 'csv'
              ? 'csv'
              : 'txt'
        : this.seedFormat() === 'sql-insert'
          ? 'sql'
          : this.seedFormat() === 'ef-core'
            ? 'cs'
            : this.seedFormat() === 'typescript'
              ? 'ts'
              : 'json';
    const prefix = this.mode() === 'scrub' ? 'sanitized-output' : 'relational-seed';
    downloadTextFile(this.activeOutputText(), `${prefix}.${ext}`, 'text/plain');
    this.flashStatus(`Downloaded ${prefix}.${ext}.`);
  }

  sendTo(target: HandoffTarget): void {
    this.handoff.send(target.path, this.activeOutputText(), { from: 'data-shield' });
  }

  openPiiFieldMenu(event: MouseEvent, field: DetectedPiiField): void {
    this.ctxMenu.open(event, {
      title: `${field.key} (${field.category.toUpperCase()})`,
      items: [
        {
          label: 'Masking Strategy',
          icon: 'enhanced_encryption',
          children: this.strategies.map(s => ({
            label: s.label,
            checked: field.strategy === s.value,
            action: () => {
              this.setFieldStrategy(field.key, s.value);
              this.flashStatus(`Set "${field.key}" strategy to ${s.label}.`);
            },
          })),
        },
        {
          label: 'Copy Masked Sample',
          icon: 'content_copy',
          action: () => void copyToClipboard(field.sampleMasked),
        },
        {
          label: 'Copy Field Key',
          icon: 'key',
          action: () => void copyToClipboard(field.key),
        },
        { kind: 'separator' },
        {
          label: 'Reset All Field Overrides',
          icon: 'restart_alt',
          action: () => this.resetOverrides(),
        },
        buildSendToSubmenu(this.handoff, this.sendTargets, () => this.activeOutputText()),
      ],
    });
  }

  openSeedTableMenu(event: MouseEvent, tbl: SeedTableSummary): void {
    this.ctxMenu.open(event, {
      title: `${tbl.name} (${tbl.rowCount} rows)`,
      items: [
        {
          label: 'Copy Generated Seed Output',
          icon: 'content_copy',
          action: () => void this.copyOutput(),
        },
        {
          label: 'Rotate PRNG Seed',
          icon: 'casino',
          action: () => this.rotateSeed(),
        },
        { kind: 'separator' },
        buildSendToSubmenu(this.handoff, this.sendTargets, () => this.activeOutputText()),
      ],
    });
  }

  private flashStatus(msg: string): void {
    this.statusMessage.set(msg);
  }
}
