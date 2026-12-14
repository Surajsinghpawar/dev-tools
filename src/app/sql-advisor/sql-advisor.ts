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
  analyzeSqlAdvisor,
  RecommendedIndex,
  SQL_ADVISOR_PRESETS,
  SqlAdvisorFinding,
  SqlFindingSeverity,
} from './sql-advisor.util';

export type AdvisorTab = 'findings' | 'indexes' | 'rewrite';
export type AdvisorSeverityFilter = 'all' | SqlFindingSeverity;

interface SqlAdvisorDraft {
  presetId: string;
  dialect: DbSqlDialect;
  ddl: string;
  sql: string;
}

@Component({
  selector: 'app-sql-advisor',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, CodeEditorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sql-advisor.html',
  styleUrl: './sql-advisor.scss',
})
export class SqlAdvisorTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly destroyRef = inject(DestroyRef);

  readonly presets = SQL_ADVISOR_PRESETS;
  readonly sendTargets: HandoffTarget[] = [
    { path: 'sql-playground', label: 'SQL Playground', icon: 'query_stats' },
    { path: 'sql-formatter', label: 'SQL Formatter', icon: 'format_align_left' },
    { path: 'sql-params', label: 'Param Binder', icon: 'tune' },
    { path: 'schema-designer', label: 'Schema Designer', icon: 'account_tree' },
  ];

  readonly selectedPresetId = signal(SQL_ADVISOR_PRESETS[0].id);
  readonly dialect = signal<DbSqlDialect>(SQL_ADVISOR_PRESETS[0].dialect);
  readonly ddlText = signal(SQL_ADVISOR_PRESETS[0].ddl);
  readonly sqlText = signal(SQL_ADVISOR_PRESETS[0].sql);

  readonly editorsCollapsed = signal(false);
  readonly activeTab = signal<AdvisorTab>('findings');
  readonly severityFilter = signal<AdvisorSeverityFilter>('all');
  readonly searchQuery = signal('');
  readonly statusMessage = signal('');

  readonly report = computed(() =>
    analyzeSqlAdvisor({
      ddl: this.ddlText(),
      sql: this.sqlText(),
      dialect: this.dialect(),
    })
  );

  readonly filteredFindings = computed(() => {
    const rep = this.report();
    const sev = this.severityFilter();
    const q = this.searchQuery().trim().toLowerCase();
    return rep.findings.filter(f => {
      if (sev !== 'all' && f.severity !== sev) return false;
      if (!q) return true;
      return (
        f.title.toLowerCase().includes(q) ||
        f.detail.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q) ||
        (f.snippet?.toLowerCase().includes(q) ?? false)
      );
    });
  });

  readonly scoreTone = computed<'safe' | 'warn' | 'critical'>(() => {
    const sc = this.report().healthScore;
    if (sc >= 80) return 'safe';
    if (sc >= 50) return 'warn';
    return 'critical';
  });

  constructor() {
    effect(() => {
      const draft: SqlAdvisorDraft = {
        presetId: this.selectedPresetId(),
        dialect: this.dialect(),
        ddl: this.ddlText(),
        sql: this.sqlText(),
      };
      saveToolDraft('sql-advisor', JSON.stringify(draft));
    });
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.ctxMenu.close());
    const raw = readToolDraft('sql-advisor');
    if (raw) {
      try {
        const d = JSON.parse(raw) as Partial<SqlAdvisorDraft>;
        if (typeof d.presetId === 'string') this.selectedPresetId.set(d.presetId);
        if (d.dialect) this.dialect.set(d.dialect);
        if (typeof d.ddl === 'string') this.ddlText.set(d.ddl);
        if (typeof d.sql === 'string') this.sqlText.set(d.sql);
      } catch {
        // ignore bad draft
      }
    }

    const incoming = this.handoff.consume('sql-advisor');
    if (incoming) {
      if (/\bCREATE\s+TABLE\b/i.test(incoming) && !/\bSELECT\b|\bUPDATE\b|\bDELETE\b|\bPROC/i.test(incoming)) {
        this.ddlText.set(incoming);
      } else {
        this.sqlText.set(incoming);
      }
      this.flashStatus('Loaded incoming handoff payload.');
    }

    this.toolActions.register(this.destroyRef, () => [
      { id: 'sa-copy-idx', label: 'Copy CREATE INDEX Script', icon: 'content_copy', run: () => void this.copyIndexScript() },
      { id: 'sa-copy-rw', label: 'Copy Suggested SQL Rewrite', icon: 'auto_fix_high', run: () => void this.copyRewriteScript() },
      { id: 'sa-reset', label: 'Reset to T-SQL Proc Preset', icon: 'restart_alt', run: () => this.loadPreset(SQL_ADVISOR_PRESETS[0].id) },
    ]);
  }

  loadPreset(id: string): void {
    const found = SQL_ADVISOR_PRESETS.find(p => p.id === id);
    if (!found) return;
    this.selectedPresetId.set(found.id);
    this.dialect.set(found.dialect);
    this.ddlText.set(found.ddl);
    this.sqlText.set(found.sql);
    this.severityFilter.set('all');
    this.searchQuery.set('');
    this.flashStatus(`Loaded "${found.label}".`);
  }

  async copySingleIndex(ddl: string): Promise<void> {
    await copyToClipboard(ddl);
    this.flashStatus('Copied CREATE INDEX statement.');
  }

  async copyIndexScript(): Promise<void> {
    await copyToClipboard(this.report().indexMigrationScript);
    this.flashStatus('Copied full index migration script.');
  }

  downloadIndexScript(): void {
    downloadTextFile(this.report().indexMigrationScript, `recommended-indexes-${this.dialect()}.sql`, 'text/sql');
    this.flashStatus(`Downloaded recommended-indexes-${this.dialect()}.sql.`);
  }

  async copyRewriteScript(): Promise<void> {
    await copyToClipboard(this.report().suggestedRewriteScript);
    this.flashStatus('Copied suggested SQL rewrite.');
  }

  applyRewriteToEditor(): void {
    this.sqlText.set(this.report().suggestedRewriteScript);
    this.flashStatus('Applied automatic SARGable/hygiene rewrites to Query editor.');
  }

  sendTo(target: HandoffTarget): void {
    const payload =
      target.path === 'schema-designer'
        ? this.ddlText()
        : this.activeTab() === 'indexes'
          ? this.report().indexMigrationScript
          : this.sqlText();
    this.handoff.send(target.path, payload, { from: 'sql-advisor' });
  }

  openFindingMenu(event: MouseEvent, f: SqlAdvisorFinding): void {
    this.ctxMenu.open(event, {
      title: `${f.severity.toUpperCase()} · Line ${f.line}`,
      items: [
        ...(f.snippet
          ? [
              {
                label: 'Copy Flagged Snippet',
                icon: 'content_copy',
                action: () => void copyToClipboard(f.snippet!),
              },
            ]
          : []),
        {
          label: 'Copy Fix Hint',
          icon: 'lightbulb',
          action: () => void copyToClipboard(f.fixHint),
        },
        ...(f.rewrittenExample
          ? [
              {
                label: 'Copy Rewritten Example',
                icon: 'auto_fix_high',
                action: () => void copyToClipboard(f.rewrittenExample!),
              },
            ]
          : []),
        {
          label: `Filter: ${f.severity.toUpperCase()} Only`,
          icon: 'filter_alt',
          checked: this.severityFilter() === f.severity,
          action: () => this.severityFilter.set(this.severityFilter() === f.severity ? 'all' : f.severity),
        },
        {
          label: 'Open SARGable Rewrite Tab',
          icon: 'auto_fix_high',
          action: () => this.activeTab.set('rewrite'),
        },
        { kind: 'separator' },
        buildSendToSubmenu(this.handoff, this.sendTargets, () => f.rewrittenExample || this.sqlText()),
      ],
    });
  }

  openIndexMenu(event: MouseEvent, ix: RecommendedIndex): void {
    this.ctxMenu.open(event, {
      title: ix.indexName,
      items: [
        {
          label: 'Copy CREATE INDEX DDL',
          icon: 'content_copy',
          action: () => void this.copySingleIndex(ix.ddl),
        },
        {
          label: 'Copy Full Migration Script',
          icon: 'library_add_check',
          action: () => void this.copyIndexScript(),
        },
        { kind: 'separator' },
        buildSendToSubmenu(this.handoff, this.sendTargets, () => ix.ddl),
      ],
    });
  }

  private flashStatus(msg: string): void {
    this.statusMessage.set(msg);
  }
}
