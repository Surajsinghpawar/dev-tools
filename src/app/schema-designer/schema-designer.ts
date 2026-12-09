import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { getSafeStorage } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { notifyDraftSaved, readShareStateAsync } from '../shared/tool-handoff';
import { DbErdDesignerComponent } from './db-erd-designer';
import { ToolShellComponent } from '../shared/tool-shell';
import { createSampleDbSchema, DbSchemaModel, DbSqlDialect, DbTable, parseSqlDdlToSchema } from './db-schema.util';
import { JsonSchemaDesignerComponent } from './json-schema-designer';
import {
  buildJsonSchemaObject,
  createSampleJsonSchemaDoc,
  dbTableToJsonSchemaDoc,
  generateSamplePayloadFromNode,
  JsonSchemaDocument,
  jsonSchemaDocToDbModel,
  parseJsonSchemaOrDataToDoc,
} from './json-schema-designer.util';
import { SchemaSnapshot } from './schema-exports.util';
import { ToolHandoffService } from '../shared/tool-handoff';
import { SqlDialectService } from '../sql-tools/sql-dialect.service';

function hasHashState(): boolean {
  return typeof window !== 'undefined' && window.location.hash.includes('?');
}

export type SchemaDesignerMode = 'sql' | 'json';

const SCHEMA_AUTOSAVE_PREF_KEY = 'dev-tools-schema-autosave';
const DB_DRAFT_KEY = 'dev-tools-draft:schema-designer';
const JSON_DRAFT_KEY = 'dev-tools-draft:json-schema-designer';

function readAutoSavePref(): boolean {
  try {
    return getSafeStorage()?.getItem(SCHEMA_AUTOSAVE_PREF_KEY) !== 'false';
  } catch {
    return true;
  }
}

function formatSavedClock(ts = Date.now()): string {
  try {
    return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return 'just now';
  }
}

@Component({
  selector: 'app-schema-designer',
  standalone: true,
  imports: [MatIconModule, DbErdDesignerComponent, JsonSchemaDesignerComponent, ToolShellComponent],
  templateUrl: './schema-designer.html',
  styleUrl: './schema-designer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchemaDesignerTool implements OnInit {
  private readonly route = inject(ActivatedRoute, { optional: true });
  private readonly handoff = inject(ToolHandoffService);
  private readonly dialectService = inject(SqlDialectService);
  private readonly destroyRef = inject(DestroyRef);

  readonly mode = signal<SchemaDesignerMode>('sql');
  readonly dialect = signal<DbSqlDialect>(this.dialectService.dialect());
  readonly dbModel = signal<DbSchemaModel>(createSampleDbSchema());
  readonly snapshots = signal<SchemaSnapshot[]>([]);
  readonly jsonDoc = signal<JsonSchemaDocument>(createSampleJsonSchemaDoc());
  readonly bridgeNote = signal('');
  readonly autoSaveEnabled = signal<boolean>(readAutoSavePref());
  readonly autoSaveStatus = signal<string>('Ready');
  readonly hasUnsavedChanges = signal<boolean>(false);

  private initialized = false;
  private dirtyPending = false;
  private noteTimer: ReturnType<typeof setTimeout> | null = null;
  private saveTimer: ReturnType<typeof setTimeout> | null = null;

  constructor() {
    effect(() => {
      const db = this.dbModel();
      const d = this.dialect();
      const snaps = this.snapshots();
      const jsonDoc = this.jsonDoc();
      this.mode();
      if (!this.initialized) return;
      this.dirtyPending = true;
      this.hasUnsavedChanges.set(true);
      if (!this.autoSaveEnabled()) {
        this.autoSaveStatus.set('Paused (unsaved)');
        return;
      }
      this.autoSaveStatus.set('Saving…');
      if (this.saveTimer) clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => {
        this.saveTimer = null;
        this.persistSchemas(d, db, snaps, jsonDoc);
      }, 180);
    });

    this.destroyRef.onDestroy(() => {
      if (this.noteTimer) clearTimeout(this.noteTimer);
      if (this.saveTimer) {
        clearTimeout(this.saveTimer);
        this.saveTimer = null;
      }
      if (this.initialized && this.autoSaveEnabled() && this.dirtyPending) {
        this.persistSchemas(this.dialect(), this.dbModel(), this.snapshots(), this.jsonDoc());
      }
    });
  }

  async ngOnInit(): Promise<void> {
    const routeMode = this.route?.snapshot.data?.['mode'] as SchemaDesignerMode | undefined;
    if (routeMode === 'sql' || routeMode === 'json') {
      this.mode.set(routeMode);
    }

    const storage = getSafeStorage();
    const savedDbRaw = this.autoSaveEnabled() ? storage?.getItem(DB_DRAFT_KEY) ?? null : null;
    let restoredAt: number | undefined;
    if (savedDbRaw) {
      try {
        const parsed = JSON.parse(savedDbRaw) as {
          dialect?: DbSqlDialect;
          db?: DbSchemaModel;
          snapshots?: SchemaSnapshot[];
          savedAt?: number;
        };
        if (parsed.dialect) this.dialect.set(parsed.dialect);
        if (parsed.db?.tables && Array.isArray(parsed.db.tables)) {
          this.dbModel.set(parsed.db);
          if (parsed.savedAt) restoredAt = parsed.savedAt;
        }
        if (Array.isArray(parsed.snapshots)) {
          this.snapshots.set(parsed.snapshots);
        }
      } catch {
        // Ignore corrupt draft
      }
    }

    const savedJsonRaw = this.autoSaveEnabled() ? storage?.getItem(JSON_DRAFT_KEY) ?? null : null;
    if (savedJsonRaw) {
      try {
        const parsed = JSON.parse(savedJsonRaw) as { jsonDoc?: JsonSchemaDocument; savedAt?: number };
        if (parsed.jsonDoc?.root) {
          this.jsonDoc.set(parsed.jsonDoc);
          if (parsed.savedAt && (!restoredAt || parsed.savedAt > restoredAt)) {
            restoredAt = parsed.savedAt;
          }
        }
      } catch {
        // Ignore corrupt draft
      }
    }

    if (!hasHashState()) {
      this.initialized = true;
    }

    const shared = await readShareStateAsync<{
      mode?: SchemaDesignerMode;
      dialect?: DbSqlDialect;
      db?: DbSchemaModel;
      jsonDoc?: JsonSchemaDocument;
    }>();
    if (shared) {
      if (shared.mode === 'sql' || shared.mode === 'json') this.mode.set(shared.mode);
      if (shared.dialect) this.dialect.set(shared.dialect);
      if (shared.db?.tables) this.dbModel.set(shared.db);
      if (shared.jsonDoc?.root) this.jsonDoc.set(shared.jsonDoc);
    }

    const incomingSql = this.handoff.consume('schema-designer');
    const incomingJson = this.handoff.consume('json-schema-designer');
    const incoming = incomingJson ?? incomingSql;
    if (incoming) {
      const trimmed = incoming.trim();
      if (trimmed.startsWith('{') || trimmed.startsWith('[')) {
        try {
          const { doc } = parseJsonSchemaOrDataToDoc(trimmed);
          this.jsonDoc.set(doc);
          this.mode.set('json');
        } catch {
          // Ignore invalid JSON handoff
        }
      } else if (/CREATE\s+TABLE/i.test(trimmed)) {
        try {
          this.dbModel.set(parseSqlDdlToSchema(trimmed));
          this.mode.set('sql');
        } catch {
          // Ignore invalid DDL handoff
        }
      }
    }

    this.initialized = true;
    if (restoredAt) {
      this.autoSaveStatus.set(`Restored ${formatSavedClock(restoredAt)}`);
    } else {
      this.autoSaveStatus.set(this.autoSaveEnabled() ? 'Auto-save ready' : 'Auto-save paused');
    }
  }

  toggleAutoSave(): void {
    const next = !this.autoSaveEnabled();
    this.autoSaveEnabled.set(next);
    try {
      getSafeStorage()?.setItem(SCHEMA_AUTOSAVE_PREF_KEY, String(next));
    } catch {
      // Ignore storage errors
    }
    if (next) {
      this.saveNow();
    } else {
      if (this.saveTimer) {
        clearTimeout(this.saveTimer);
        this.saveTimer = null;
      }
      this.autoSaveStatus.set(this.hasUnsavedChanges() ? 'Paused (unsaved)' : 'Auto-save paused');
    }
  }

  saveNow(): void {
    if (this.saveTimer) {
      clearTimeout(this.saveTimer);
      this.saveTimer = null;
    }
    this.persistSchemas(this.dialect(), this.dbModel(), this.snapshots(), this.jsonDoc());
  }

  private persistSchemas(
    dialect: DbSqlDialect,
    db: DbSchemaModel,
    snapshots: SchemaSnapshot[],
    jsonDoc: JsonSchemaDocument
  ): void {
    const storage = getSafeStorage();
    if (!storage) return;
    const savedAt = Date.now();
    try {
      storage.setItem(DB_DRAFT_KEY, JSON.stringify({ dialect, db, snapshots, savedAt }));
      storage.setItem(JSON_DRAFT_KEY, JSON.stringify({ jsonDoc, savedAt }));
      notifyDraftSaved();
      this.dirtyPending = false;
      this.hasUnsavedChanges.set(false);
      this.autoSaveStatus.set(`Saved ${formatSavedClock(savedAt)}`);
    } catch {
      this.autoSaveStatus.set('Storage quota full');
    }
  }

  setMode(next: SchemaDesignerMode): void {
    this.mode.set(next);
  }

  onConvertTableToJsonSchema(table: DbTable): void {
    const converted = dbTableToJsonSchemaDoc(table, this.dbModel());
    this.jsonDoc.set(converted);
    this.mode.set('json');
    this.showBridgeNote(`Converted SQL table "${table.name}" into JSON Schema (with FK $defs & readOnly mapping)`);
  }

  onConvertJsonSchemaToDb(doc: JsonSchemaDocument): void {
    const converted = jsonSchemaDocToDbModel(doc);
    this.dbModel.set(converted);
    this.mode.set('sql');
    this.showBridgeNote(`Converted JSON Schema "${doc.title || 'Root'}" into ${converted.tables.length} relational table(s)`);
  }

  private showBridgeNote(msg: string): void {
    this.bridgeNote.set(msg);
    if (this.noteTimer) clearTimeout(this.noteTimer);
    this.noteTimer = setTimeout(() => this.bridgeNote.set(''), 3500);
  }

  exportProjectWorkspace(): void {
    const doc = this.jsonDoc();
    const payload = JSON.stringify({
      kind: 'dev-tools-workspace',
      version: 1,
      exportedAt: new Date().toISOString(),
      dialect: this.dialect(),
      dbModel: this.dbModel(),
      snapshots: this.snapshots(),
      jsonDoc: doc,
      schemaObject: buildJsonSchemaObject(doc),
      samplePayload: generateSamplePayloadFromNode(doc.root, 0, doc.defs),
    }, null, 2);
    downloadTextFile('project.workspace.json', payload, 'application/json;charset=utf-8');
    this.showBridgeNote('Exported unified project workspace (ERD + JSON Schema + Sample JSON)');
  }

  onWorkspaceFilePicked(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result ?? '')) as {
          kind?: string;
          dialect?: DbSqlDialect;
          dbModel?: DbSchemaModel;
          snapshots?: SchemaSnapshot[];
          jsonDoc?: JsonSchemaDocument;
        };
        if (parsed.kind !== 'dev-tools-workspace' || !parsed.dbModel?.tables || !parsed.jsonDoc?.root) {
          throw new Error('Expected a valid .workspace.json file with dbModel and jsonDoc');
        }
        if (parsed.dialect) this.dialect.set(parsed.dialect);
        this.dbModel.set(parsed.dbModel);
        if (Array.isArray(parsed.snapshots)) this.snapshots.set(parsed.snapshots);
        this.jsonDoc.set(parsed.jsonDoc);
        this.showBridgeNote('Imported project workspace (ERD + JSON Schema + Snapshots)');
      } catch (e) {
        this.showBridgeNote(e instanceof Error ? e.message : 'Invalid workspace JSON');
      }
      input.value = '';
    };
    reader.readAsText(file);
  }
}
