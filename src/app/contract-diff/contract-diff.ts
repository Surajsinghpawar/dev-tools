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
import { copyToClipboard } from '../shared/clipboard';
import { CodeEditorComponent } from '../shared/code-editor';
import { ContextMenuService } from '../shared/context-menu.service';
import { downloadTextFile } from '../shared/download';
import { DbSqlDialect } from '../schema-designer/db-schema.util';
import { StackPreferencesService } from '../shared/stack-preferences';
import { ToolActionsService } from '../shared/tool-actions.service';
import { buildSendToSubmenu } from '../shared/tool-context-menu';
import { HandoffTarget, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { yamlToJson } from '../yaml-converter/yaml.util';
import {
  auditContractDiff,
  CONTRACT_PRESETS,
  ContractChangeItem,
  ContractFormatMode,
  ContractSeverity,
  DetectedContractFormat,
} from './contract-diff.util';

export type ContractOutputTab = 'matrix' | 'migrations' | 'changelog';
export type MigrationArtifactTab = 'sql' | 'ts' | 'csharp';
export type SeverityFilter = 'all' | ContractSeverity;

interface ContractDraftState {
  v1: string;
  v2: string;
  mode: ContractFormatMode;
  baseVersion: string;
  dialect: DbSqlDialect;
}

@Component({
  selector: 'app-contract-diff',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, CodeEditorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './contract-diff.html',
  styleUrl: './contract-diff.scss',
})
export class ContractDiffTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly destroyRef = inject(DestroyRef);

  readonly presets = CONTRACT_PRESETS;
  readonly sendTargets: HandoffTarget[] = [
    { path: 'diff', label: 'Line Diff', icon: 'difference' },
    { path: 'schema', label: 'Schema Validator', icon: 'rule' },
    { path: 'json-models', label: 'JSON -> TS / C#', icon: 'code_blocks' },
    { path: 'mock-api', label: 'Mock API Studio', icon: 'waterfall_chart' },
  ];

  readonly selectedPresetId = signal(CONTRACT_PRESETS[0].id);
  readonly mode = signal<ContractFormatMode>('auto');
  private readonly stackPrefs = inject(StackPreferencesService);
  readonly allDialects: ReadonlyArray<{ id: DbSqlDialect; label: string }> = [
    { id: 'postgres', label: 'PostgreSQL' },
    { id: 'tsql', label: 'SQL Server (T-SQL)' },
    { id: 'mysql', label: 'MySQL' },
    { id: 'sqlite', label: 'SQLite' },
  ];
  readonly showAllDialects = signal(false);
  readonly dialect = signal<DbSqlDialect>(this.stackPrefs.pickAllowedDialect('postgres', ['postgres', 'tsql', 'mysql', 'sqlite']));
  readonly visibleDialects = computed(() => {
    if (this.showAllDialects()) return this.allDialects;
    const allowed = this.allDialects.filter(d => this.stackPrefs.isDialectAllowed(d.id) || d.id === this.dialect());
    return allowed.length > 0 ? allowed : this.allDialects;
  });
  readonly canExpandDialects = computed(() =>
    this.stackPrefs.optionFilterMode() === 'soft' &&
    this.allDialects.some(d => !this.stackPrefs.isDialectAllowed(d.id))
  );
  readonly baseVersion = signal(CONTRACT_PRESETS[0].baseVersion);
  readonly v1Text = signal(CONTRACT_PRESETS[0].v1);
  readonly v2Text = signal(CONTRACT_PRESETS[0].v2);

  readonly editorsCollapsed = signal(false);
  readonly activeTab = signal<ContractOutputTab>('matrix');
  readonly migrationTab = signal<MigrationArtifactTab>('sql');
  readonly severityFilter = signal<SeverityFilter>('all');
  readonly searchQuery = signal('');
  readonly checkedChecklist = signal<Record<number, boolean>>({});
  readonly statusMessage = signal('');

  readonly report = computed(() =>
    auditContractDiff({
      v1: this.v1Text(),
      v2: this.v2Text(),
      mode: this.mode(),
      baseVersion: this.baseVersion(),
      dialect: this.dialect(),
    })
  );

  readonly filteredChanges = computed(() => {
    const rep = this.report();
    const sev = this.severityFilter();
    const q = this.searchQuery().trim().toLowerCase();
    return rep.changes.filter(item => {
      if (sev !== 'all' && item.severity !== sev) return false;
      if (!q) return true;
      return (
        item.path.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.scope.toLowerCase().includes(q)
      );
    });
  });

  readonly v1EditorLang = computed(() => this.langForFormat(this.report().detectedFormat, this.v1Text()));
  readonly v2EditorLang = computed(() => this.langForFormat(this.report().detectedFormat, this.v2Text()));

  readonly activeMigrationCode = computed(() => {
    const m = this.report().migrations;
    const tab = this.migrationTab();
    if (tab === 'sql') return m.sqlAlter;
    if (tab === 'ts') return m.tsAdapter;
    return m.csharpDto;
  });

  readonly activeMigrationLang = computed<'sql' | 'typescript' | 'csharp'>(() => {
    const tab = this.migrationTab();
    if (tab === 'sql') return 'sql';
    if (tab === 'ts') return 'typescript';
    return 'csharp';
  });

  readonly bumpBadgeTone = computed<'breaking' | 'safe' | 'warn' | 'info'>(() => {
    const bump = this.report().recommendedBump;
    if (bump === 'MAJOR') return 'breaking';
    if (bump === 'MINOR') return 'safe';
    if (bump === 'PATCH') return 'warn';
    return 'info';
  });

  constructor() {
    effect(() => {
      const draft: ContractDraftState = {
        v1: this.v1Text(),
        v2: this.v2Text(),
        mode: this.mode(),
        baseVersion: this.baseVersion(),
        dialect: this.dialect(),
      };
      saveToolDraft('contract-diff', JSON.stringify(draft));
    });
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.ctxMenu.close());
    const rawDraft = readToolDraft('contract-diff');
    if (rawDraft) {
      try {
        const draft = JSON.parse(rawDraft) as Partial<ContractDraftState>;
        if (typeof draft.v1 === 'string') this.v1Text.set(draft.v1);
        if (typeof draft.v2 === 'string') this.v2Text.set(draft.v2);
        if (draft.mode) this.mode.set(draft.mode);
        if (draft.baseVersion) this.baseVersion.set(draft.baseVersion);
        if (draft.dialect) this.dialect.set(draft.dialect);
      } catch {
        // ignore corrupted draft JSON
      }
    }

    const incoming = this.handoff.consume('contract-diff');
    const incomingMeta = this.handoff.consumeMeta<{ v2?: string }>('contract-diff');
    if (incoming) {
      this.v1Text.set(incoming);
      if (typeof incomingMeta?.v2 === 'string') {
        this.v2Text.set(incomingMeta.v2);
        this.flashStatus('Loaded v1 Baseline & v2 Candidate from handoff.');
      } else {
        this.flashStatus('Loaded handoff payload into v1 Baseline.');
      }
    }

    this.toolActions.register(this.destroyRef, () => [
      { id: 'cd-swap', label: 'Swap v1 Baseline & v2 Candidate', icon: 'swap_horiz', run: () => this.swapInputs() },
      { id: 'cd-format', label: 'Pretty-Print Contract Inputs', icon: 'format_align_left', run: () => this.formatBothInputs() },
      { id: 'cd-copy-md', label: 'Copy Changelog Markdown', icon: 'content_copy', run: () => void this.copyChangelog() },
      { id: 'cd-reset', label: 'Reset to OpenAPI Preset', icon: 'restart_alt', run: () => this.loadPreset(CONTRACT_PRESETS[0].id) },
    ]);
  }

  loadPreset(id: string): void {
    const found = CONTRACT_PRESETS.find(p => p.id === id);
    if (!found) return;
    this.selectedPresetId.set(found.id);
    this.mode.set('auto');
    this.baseVersion.set(found.baseVersion);
    this.dialect.set(found.dialect);
    this.v1Text.set(found.v1);
    this.v2Text.set(found.v2);
    this.severityFilter.set('all');
    this.searchQuery.set('');
    this.checkedChecklist.set({});
    if (found.format === 'sql-ddl') {
      this.migrationTab.set('sql');
    } else if (found.format === 'openapi') {
      this.migrationTab.set('ts');
    }
    this.flashStatus(`Loaded preset "${found.label}".`);
  }

  swapInputs(): void {
    const old1 = this.v1Text();
    this.v1Text.set(this.v2Text());
    this.v2Text.set(old1);
    this.flashStatus('Swapped v1 Baseline and v2 Candidate.');
  }

  clearInputs(): void {
    this.v1Text.set('');
    this.v2Text.set('');
    this.flashStatus('Cleared both contract editors.');
  }

  formatBothInputs(): void {
    const f1 = this.tryPrettyFormat(this.v1Text());
    const f2 = this.tryPrettyFormat(this.v2Text());
    this.v1Text.set(f1);
    this.v2Text.set(f2);
    this.flashStatus('Formatted JSON/JSON-convertible inputs.');
  }

  onFilePicked(side: 'v1' | 'v2', event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      if (side === 'v1') this.v1Text.set(content);
      else this.v2Text.set(content);
      this.flashStatus(`Loaded ${file.name} into ${side.toUpperCase()}.`);
    };
    reader.readAsText(file);
    if (input) input.value = '';
  }

  async copyMigration(): Promise<void> {
    await copyToClipboard(this.activeMigrationCode());
    this.flashStatus(`Copied ${this.migrationTab().toUpperCase()} migration output.`);
  }

  downloadMigration(): void {
    const tab = this.migrationTab();
    const ext = tab === 'sql' ? 'sql' : tab === 'ts' ? 'ts' : 'cs';
    const ver = this.report().recommendedVersion.replace(/[^A-Za-z0-9._-]/g, '_');
    downloadTextFile(`contract-migration-v${ver}.${ext}`, this.activeMigrationCode(), 'text/plain');
    this.flashStatus(`Downloaded contract-migration-v${ver}.${ext}.`);
  }

  async copyChangelog(): Promise<void> {
    await copyToClipboard(this.report().migrations.changelogMarkdown);
    this.flashStatus('Copied Markdown CHANGELOG.');
  }

  downloadChangelog(): void {
    const ver = this.report().recommendedVersion.replace(/[^A-Za-z0-9._-]/g, '_');
    downloadTextFile(`CHANGELOG-v${ver}.md`, this.report().migrations.changelogMarkdown, 'text/markdown');
    this.flashStatus(`Downloaded CHANGELOG-v${ver}.md.`);
  }

  toggleChecklistItem(index: number): void {
    this.checkedChecklist.update(cur => ({ ...cur, [index]: !cur[index] }));
  }

  sendTo(target: HandoffTarget): void {
    const payload =
      target.path === 'diff'
        ? this.v2Text()
        : this.activeTab() === 'migrations'
          ? this.activeMigrationCode()
          : this.v2Text();
    this.handoff.send(target.path, payload, { from: 'contract-diff' });
  }

  openFindingMenu(event: MouseEvent, item: ContractChangeItem): void {
    const summary = `[${item.severity.toUpperCase()}] ${item.path} — ${item.title}\n${item.detail}${item.remediation ? `\nRemediation: ${item.remediation}` : ''}`;
    this.ctxMenu.open(event, {
      title: `${item.severity.toUpperCase()} · ${item.path}`,
      items: [
        {
          label: 'Copy Contract Path',
          icon: 'content_copy',
          action: () => void copyToClipboard(item.path),
        },
        {
          label: 'Copy Finding & Remediation',
          icon: 'article',
          action: () => void copyToClipboard(summary),
        },
        {
          label: `Filter: ${item.severity.toUpperCase()} Only`,
          icon: 'filter_alt',
          checked: this.severityFilter() === item.severity,
          action: () => this.severityFilter.set(this.severityFilter() === item.severity ? 'all' : item.severity),
        },
        {
          label: 'Inspect Generated Migrations',
          icon: 'integration_instructions',
          action: () => this.activeTab.set('migrations'),
        },
        { kind: 'separator' },
        buildSendToSubmenu(this.handoff, this.sendTargets, () => this.activeMigrationCode() || this.v2Text()),
      ],
    });
  }

  formatLabel(fmt: DetectedContractFormat): string {
    if (fmt === 'openapi') return 'OpenAPI 3 / Swagger';
    if (fmt === 'sql-ddl') return 'SQL DDL Schema';
    if (fmt === 'json-sample') return 'JSON Sample (Inferred)';
    return 'JSON Schema';
  }

  private langForFormat(fmt: DetectedContractFormat, raw: string): string {
    if (fmt === 'sql-ddl') return 'sql';
    const trimmed = raw.trim();
    if (trimmed && !trimmed.startsWith('{') && !trimmed.startsWith('[')) {
      try {
        yamlToJson(trimmed);
        return 'yaml';
      } catch {
        return 'json';
      }
    }
    return 'json';
  }

  private tryPrettyFormat(raw: string): string {
    const t = raw.trim();
    if (!t) return raw;
    try {
      return JSON.stringify(JSON.parse(t), null, 2);
    } catch {
      return raw;
    }
  }

  private flashStatus(msg: string): void {
    this.statusMessage.set(msg);
  }
}
