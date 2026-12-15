import { AfterViewInit, Component, computed, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { SendToMenuComponent } from '../shared/send-to';
import { formatJsonError, parseJsonWithLocation, tryFixRelaxedJson } from '../shared/text-metrics.util';
import { buildShareUrl, HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { inferJsonSchema, SchemaValidationResult, validateAgainstSchema } from './json-schema.util';

export { inferJsonSchema, validateAgainstSchema };
export type { SchemaValidationResult };

interface SchemaDraftInfo {
  label: string;
  message: string;
  unsupported: boolean;
}

const SAMPLE_DATA = JSON.stringify({
  id: '550e8400-e29b-41d4-a716-446655440000',
  name: 'Ada Lovelace',
  email: 'ada@analytical.io',
  age: 36,
  roles: ['admin', 'editor'],
}, null, 2);

const SAMPLE_SCHEMA = JSON.stringify({
  $schema: 'https://json-schema.org/draft/2020-12/schema',
  type: 'object',
  required: ['id', 'name', 'email', 'age'],
  additionalProperties: false,
  properties: {
    id: { type: 'string', format: 'uuid' },
    name: { type: 'string', minLength: 2 },
    email: { type: 'string', format: 'email' },
    age: { type: 'integer', minimum: 18 },
    roles: { type: 'array', minItems: 1, uniqueItems: true, items: { type: 'string', enum: ['admin', 'editor', 'viewer'] } },
  },
}, null, 2);

@Component({
  selector: 'app-json-schema',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightInputDirective, SendToMenuComponent, ToolShellComponent, EditorPanelComponent],
  templateUrl: './json-schema.html',
  styleUrl: './json-schema.scss'
})
export class JsonSchema implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);

  @ViewChild('dataPre') dataPre?: ElementRef<HTMLElement>;
  @ViewChild('schemaPre') schemaPre?: ElementRef<HTMLElement>;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'json-schema-designer', label: 'JSON Schema Designer', icon: 'schema' },
    { path: 'converter', label: 'Key Converter', icon: 'swap_horiz' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
  ];

  readonly jsonRaw = signal('');
  readonly schemaRaw = signal('');
  readonly schemaDraftInfo = computed<SchemaDraftInfo>(() => {
    const raw = this.schemaRaw().trim();
    if (!raw) return { label: 'Draft not set', message: 'Paste a JSON Schema to inspect its declared draft.', unsupported: false };
    try {
      const parsed: unknown = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { label: 'Draft unavailable', message: 'The schema must be a JSON object.', unsupported: false };
      }
      const uri = (parsed as Record<string, unknown>)['$schema'];
      if (typeof uri !== 'string' || !uri.trim()) {
        return {
          label: 'Draft not declared',
          message: 'No $schema URI is declared. Validation uses the common Draft-07 / 2020-12 keyword subset.',
          unsupported: false,
        };
      }
      if (/\/draft\/2020-12\/schema(?:#)?$/i.test(uri)) {
        return { label: 'Draft 2020-12 · subset', message: 'Draft 2020-12 declared. This validator implements a practical subset of the specification.', unsupported: false };
      }
      if (/\/draft-07\/schema(?:#)?$/i.test(uri)) {
        return { label: 'Draft-07 · subset', message: 'Draft-07 declared. This validator implements a practical subset of the specification.', unsupported: false };
      }
      return {
        label: 'Unrecognized draft',
        message: `Declared schema URI "${uri}" is not one of the supported drafts. Results use the Draft-07 / 2020-12 keyword subset and may differ from that dialect.`,
        unsupported: true,
      };
    } catch {
      return { label: 'Draft unavailable', message: 'Fix the schema JSON to inspect its declared draft.', unsupported: false };
    }
  });
  readonly jsonError = signal('');
  readonly schemaError = signal('');
  readonly jsonFixable = signal(false);
  readonly schemaFixable = signal(false);
  readonly result = signal<SchemaValidationResult | null>(null);
  readonly hasReferenceErrors = computed(() => this.result()?.errors.some(error => error.includes('$ref')) ?? false);
  readonly copiedErrors = signal(false);
  readonly copiedData = signal(false);
  readonly copiedSchema = signal(false);
  readonly shared = signal(false);

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('schema');
    const sharedState = readShareState<{ data?: string; schema?: string }>();
    if (incoming) {
      this.setEditorText('json', incoming);
    } else if (sharedState?.data || sharedState?.schema) {
      if (sharedState.data) this.setEditorText('json', sharedState.data);
      if (sharedState.schema) this.setEditorText('schema', sharedState.schema);
      if (sharedState.data && sharedState.schema) this.validate();
    } else if (shouldAutoLoadExample('schema')) {
      this.loadExample();
    }
  }

  async copySide(which: 'json' | 'schema'): Promise<void> {
    const text = which === 'json' ? this.jsonRaw() : this.schemaRaw();
    if (!text) return;
    if (await copyToClipboard(text)) {
      const sig = which === 'json' ? this.copiedData : this.copiedSchema;
      sig.set(true);
      setTimeout(() => sig.set(false), 1800);
    }
  }

  downloadSide(which: 'json' | 'schema'): void {
    const text = which === 'json' ? this.jsonRaw() : this.schemaRaw();
    if (!text) return;
    downloadTextFile(which === 'json' ? 'data.json' : 'schema.json', text, 'application/json;charset=utf-8');
  }

  async share(): Promise<void> {
    if (!this.jsonRaw() && !this.schemaRaw()) return;
    const url = buildShareUrl('schema', { data: this.jsonRaw(), schema: this.schemaRaw() });
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
    }
  }

  clearAll(): void {
    this.setEditorText('json', '');
    this.setEditorText('schema', '');
  }

  onPanelPaste(which: 'json' | 'schema', text: string): void {
    this.setEditorText(which, text);
  }

  onPanelFileLoad(which: 'json' | 'schema', payload: { filename: string; content: string }): void {
    this.setEditorText(which, payload.content);
  }

  private setEditorText(which: 'json' | 'schema', text: string): void {
    const ref = which === 'json' ? this.dataPre : this.schemaPre;
    if (ref?.nativeElement) {
      ref.nativeElement.textContent = text;
    }
    this.updateState(which, text);
  }

  onInput(which: 'json' | 'schema', event: Event): void {
    this.updateState(which, (event.target as HTMLElement).innerText);
  }

  onPaste(which: 'json' | 'schema', event: ClipboardEvent): void {
    event.preventDefault();
    const text = event.clipboardData?.getData('text/plain') ?? '';
    const el = event.target as HTMLElement;
    insertPlainTextAtSelection(el, text);
    setTimeout(() => this.updateState(which, el.innerText));
  }

  private updateState(which: 'json' | 'schema', raw: string): void {
    const errorSig = which === 'json' ? this.jsonError : this.schemaError;
    const rawSig = which === 'json' ? this.jsonRaw : this.schemaRaw;
    const fixSig = which === 'json' ? this.jsonFixable : this.schemaFixable;

    rawSig.set(raw);
    this.result.set(null);

    if (!raw.trim()) {
      errorSig.set('');
      fixSig.set(false);
      return;
    }

    const parsed = parseJsonWithLocation(raw);
    if (parsed.ok) {
      errorSig.set('');
      fixSig.set(false);
      if (which === 'schema' && (typeof parsed.value !== 'object' || parsed.value === null || Array.isArray(parsed.value))) {
        errorSig.set('Schema must be a JSON object.');
      }
    } else {
      errorSig.set(formatJsonError(parsed));
      fixSig.set(tryFixRelaxedJson(raw) !== null);
    }
  }

  fixJson(which: 'json' | 'schema'): void {
    const raw = which === 'json' ? this.jsonRaw() : this.schemaRaw();
    const fixed = tryFixRelaxedJson(raw);
    if (fixed !== null) {
      this.setEditorText(which, fixed);
    }
  }

  formatSide(which: 'json' | 'schema'): void {
    const raw = which === 'json' ? this.jsonRaw() : this.schemaRaw();
    const parsed = parseJsonWithLocation(raw);
    if (parsed.ok) {
      this.setEditorText(which, JSON.stringify(parsed.value, null, 2));
    }
  }

  inferSchemaFromData(): void {
    const parsed = parseJsonWithLocation(this.jsonRaw());
    if (!parsed.ok) return;
    const schema = inferJsonSchema(parsed.value);
    this.setEditorText('schema', JSON.stringify(schema, null, 2));
    this.validate();
  }

  canValidate(): boolean {
    return !!this.jsonRaw().trim() && !!this.schemaRaw().trim() && !this.jsonError() && !this.schemaError();
  }

  validate(): void {
    if (!this.canValidate()) return;
    try {
      const data = JSON.parse(this.jsonRaw());
      const schema = JSON.parse(this.schemaRaw()) as Record<string, unknown>;
      const errors = validateAgainstSchema(data, schema);
      this.result.set({ valid: errors.length === 0, errors });
    } catch (e) {
      this.result.set({ valid: false, errors: [e instanceof Error ? e.message : 'Validation failed'] });
    }
  }

  async copyErrors(): Promise<void> {
    const res = this.result();
    if (!res || res.valid) return;
    if (await copyToClipboard(res.errors.join('\n'))) {
      this.copiedErrors.set(true);
      setTimeout(() => this.copiedErrors.set(false), 2000);
    }
  }

  loadExample(): void {
    this.setEditorText('json', SAMPLE_DATA);
    this.setEditorText('schema', SAMPLE_SCHEMA);
    this.validate();
  }

  clear(which: 'json' | 'schema'): void {
    this.setEditorText(which, '');
  }
}
