import { ChangeDetectionStrategy, Component, computed, input, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import {
  FieldEffectiveState,
  formatFieldLabel,
  RuleFieldDef,
  RuleFieldType,
} from '../validation-rules/validation-rules.util';

@Component({
  selector: 'app-schema-field-panel',
  standalone: true,
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './schema-field-panel.scss',
  template: `
    <div class="sfp-panel">
      <div class="sfp-search-row">
        <input
          type="search"
          class="sfp-search-input"
          [value]="filterQuery()"
          (input)="filterQuery.set($any($event.target).value)"
          placeholder="Filter fields…"
          aria-label="Filter schema fields" />
        <button
          type="button"
          class="sfp-action-btn"
          (click)="addOpen.set(!addOpen())"
          aria-label="Add custom field"
          title="Add a new schema field">
          <mat-icon>add</mat-icon>
          <span>Field</span>
        </button>
      </div>
      <div class="sfp-sort-row">
        <span class="sfp-sort-count">{{ filteredFields().length }}/{{ fields().length }} fields</span>
        <select
          class="sfp-sort-select"
          [value]="sortMode()"
          (change)="sortMode.set($any($event.target).value)"
          aria-label="Sort schema fields"
          title="Sort schema fields">
          <option value="schema" [selected]="sortMode() === 'schema'">Sort: Schema</option>
          <option value="asc" [selected]="sortMode() === 'asc'">Sort: A → Z</option>
          <option value="desc" [selected]="sortMode() === 'desc'">Sort: Z → A</option>
          <option value="type" [selected]="sortMode() === 'type'">Sort: Type</option>
          <option value="required" [selected]="sortMode() === 'required'">Sort: Required first</option>
        </select>
      </div>

      @if (addOpen()) {
        <div class="sfp-add-drawer">
          <div class="sfp-add-grid">
            <input
              type="text"
              [value]="newFieldName()"
              (input)="newFieldName.set($any($event.target).value)"
              placeholder="fieldName or items[*].qty"
              aria-label="New field name" />
            <select
              [value]="newFieldType()"
              (change)="newFieldType.set($any($event.target).value)"
              aria-label="New field type">
              <option value="string">string</option>
              <option value="number">number</option>
              <option value="integer">integer</option>
              <option value="decimal">decimal</option>
              <option value="boolean">boolean</option>
              <option value="enum">enum</option>
              <option value="date">date</option>
              <option value="datetime">datetime</option>
              <option value="time">time</option>
              <option value="guid">guid</option>
              <option value="array">array</option>
              <option value="object">object</option>
            </select>
          </div>
          @if (newFieldType() === 'enum') {
            <input
              type="text"
              class="sfp-search-input"
              [value]="newFieldEnumCsv()"
              (input)="newFieldEnumCsv.set($any($event.target).value)"
              placeholder="Enum choices: basic, pro, enterprise"
              aria-label="Enum values comma separated" />
          }
          <label class="sfp-check-line">
            <input
              type="checkbox"
              [checked]="newFieldRequired()"
              (change)="newFieldRequired.set($any($event.target).checked)" />
            <span>Always required</span>
          </label>
          <div class="sfp-add-actions">
            <button type="button" class="sfp-action-btn" (click)="submitNewField()">Add to Schema</button>
            <button type="button" class="sfp-action-btn" (click)="addOpen.set(false)">Cancel</button>
          </div>
        </div>
      }

      <div class="sfp-list">
        @for (field of filteredFields(); track field.id) {
          @let eff = fieldStates()[field.id];
          <div
            class="sfp-row"
            draggable="true"
            [class.selected]="selectedFieldId() === field.id"
            [class.is-hidden]="eff?.hidden"
            [class.is-conflict]="eff?.conflict"
            title="Drag onto canvas to create a Condition or Target, or right-click for actions"
            (dragstart)="onFieldDragStart($event, field)"
            (contextmenu)="fieldContextMenu.emit({ event: $event, field })">
            <div class="sfp-row-head">
              <button
                type="button"
                class="sfp-select-btn"
                (click)="fieldSelected.emit(field.id)"
                [attr.title]="field.label + ' (' + field.name + ')'">
                <span class="sfp-type-badge">{{ field.type }}</span>
                <span class="sfp-name" [attr.title]="field.name">
                  {{ field.name }}@if (eff?.required ?? field.required) {<em class="sfp-req-star">*</em>}
                </span>
              </button>
              <button
                type="button"
                class="sfp-action-btn sfp-icon-btn"
                aria-label="Edit field"
                title="Edit field label, type & enum choices"
                (click)="startEditField(field)">
                <mat-icon>edit</mat-icon>
              </button>
              @if (fields().length > 1) {
                <button
                  type="button"
                  class="sfp-action-btn sfp-icon-btn danger"
                  aria-label="Remove field"
                  title="Remove field from schema"
                  (click)="removeField.emit(field.id)">
                  <mat-icon>close</mat-icon>
                </button>
              }
            </div>

            <div class="sfp-badges">
              <button
                type="button"
                class="sfp-chip sfp-req-btn"
                [class.req]="!!field.required || !!eff?.required"
                [attr.aria-pressed]="!!field.required"
                [attr.aria-label]="'Toggle required for ' + field.name"
                [title]="field.required ? 'Required — click to unhighlight and make optional' : eff?.required ? 'Required by active rule — click to pin always required' : 'Optional — click to mark Required'"
                (click)="toggleRequired(field, $event)">
                {{ eff?.required && !field.required ? 'Required (Rule)' : 'Required' }}
              </button>
              @if (field.enumValues?.length) {
                <span class="sfp-chip">enum({{ field.enumValues!.length }})</span>
              }
              @if (eff?.disabled) {
                <span class="sfp-chip dis">Disabled</span>
              }
              @if (eff?.readonly) {
                <span class="sfp-chip dis">Read-Only</span>
              }
              @if (eff?.hidden) {
                <span class="sfp-chip hid">Hidden</span>
              }
              @if (eff?.hasValueOverride) {
                <span class="sfp-chip req">Auto-Set</span>
              }
              @if (eff?.warnings?.length) {
                <span class="sfp-chip dis">Warn</span>
              }
              @if (eff?.conflict) {
                <span class="sfp-chip conflict">Conflict</span>
              }
            </div>

            @if (editingFieldId() === field.id) {
              <div class="sfp-edit-box">
                <div class="sfp-add-grid">
                  <input
                    type="text"
                    [value]="editLabel()"
                    (input)="editLabel.set($any($event.target).value)"
                    placeholder="Display label"
                    aria-label="Edit field label" />
                  <select
                    [value]="editType()"
                    (change)="editType.set($any($event.target).value)"
                    aria-label="Edit field type">
                    <option value="string">string</option>
                    <option value="number">number</option>
                    <option value="integer">integer</option>
                    <option value="decimal">decimal</option>
                    <option value="boolean">boolean</option>
                    <option value="enum">enum</option>
                    <option value="date">date</option>
                    <option value="datetime">datetime</option>
                    <option value="time">time</option>
                    <option value="guid">guid</option>
                    <option value="array">array</option>
                    <option value="object">object</option>
                  </select>
                </div>
                @if (editType() === 'enum') {
                  <input
                    type="text"
                    class="sfp-search-input"
                    [value]="editEnumCsv()"
                    (input)="editEnumCsv.set($any($event.target).value)"
                    placeholder="current, saving, business"
                    aria-label="Edit enum values comma separated" />
                }
                <label class="sfp-check-line">
                  <input
                    type="checkbox"
                    [checked]="editRequired()"
                    (change)="editRequired.set($any($event.target).checked)" />
                  <span>Always required</span>
                </label>
                <div class="sfp-add-actions">
                  <button type="button" class="sfp-action-btn" (click)="saveFieldEdit(field)">Save</button>
                  <button type="button" class="sfp-action-btn" (click)="editingFieldId.set(null)">Cancel</button>
                </div>
              </div>
            }

            <div class="sfp-row-actions">
              <button
                type="button"
                class="sfp-action-btn"
                (click)="addConditionForField.emit(field.id)"
                title="Add Condition block driven by this field">
                + Condition
              </button>
              <button
                type="button"
                class="sfp-action-btn"
                (click)="addTargetForField.emit(field.id)"
                title="Add Target block affected by rules">
                + Target
              </button>
            </div>
          </div>
        } @empty {
          <div class="sfp-empty">No matching fields. Add a field or import JSON / Schema.</div>
        }
      </div>
    </div>
  `,
})
export class SchemaFieldPanelComponent {
  readonly fields = input.required<readonly RuleFieldDef[]>();
  readonly fieldStates = input<Record<string, FieldEffectiveState>>({});
  readonly selectedFieldId = input<string | null>(null);

  readonly fieldSelected = output<string>();
  readonly addConditionForField = output<string>();
  readonly addTargetForField = output<string>();
  readonly createField = output<RuleFieldDef>();
  readonly updateField = output<RuleFieldDef>();
  readonly removeField = output<string>();
  readonly fieldContextMenu = output<{ event: MouseEvent; field: RuleFieldDef }>();
  readonly fieldDragStart = output<RuleFieldDef>();

  readonly filterQuery = signal('');
  readonly sortMode = signal<'schema' | 'asc' | 'desc' | 'type' | 'required'>('schema');
  readonly addOpen = signal(false);
  readonly newFieldName = signal('');
  readonly newFieldType = signal<RuleFieldType>('string');
  readonly newFieldEnumCsv = signal('');
  readonly newFieldRequired = signal(false);

  readonly editingFieldId = signal<string | null>(null);
  readonly editLabel = signal('');
  readonly editType = signal<RuleFieldType>('string');
  readonly editEnumCsv = signal('');
  readonly editRequired = signal(false);

  readonly filteredFields = computed(() => {
    const q = this.filterQuery().trim().toLowerCase();
    const all = this.fields();
    const filtered = !q
      ? all
      : all.filter(
          f =>
            f.name.toLowerCase().includes(q) ||
            f.label.toLowerCase().includes(q) ||
            f.type.toLowerCase().includes(q)
        );
    const mode = this.sortMode();
    if (mode === 'schema') return filtered;
    const states = this.fieldStates();
    return [...filtered].sort((a, b) => {
      if (mode === 'asc') return a.name.localeCompare(b.name);
      if (mode === 'desc') return b.name.localeCompare(a.name);
      if (mode === 'type') return a.type.localeCompare(b.type) || a.name.localeCompare(b.name);
      const reqA = Number(Boolean(states[a.id]?.required ?? a.required));
      const reqB = Number(Boolean(states[b.id]?.required ?? b.required));
      return reqB - reqA || a.name.localeCompare(b.name);
    });
  });

  toggleRequired(field: RuleFieldDef, event?: Event): void {
    event?.stopPropagation();
    this.fieldSelected.emit(field.id);
    this.updateField.emit({
      ...field,
      required: !field.required,
    });
  }

  onFieldDragStart(event: DragEvent, field: RuleFieldDef): void {
    this.fieldDragStart.emit(field);
    if (event.dataTransfer) {
      event.dataTransfer.setData('application/x-vr-field', field.id);
      event.dataTransfer.setData('text/plain', field.id);
      event.dataTransfer.effectAllowed = 'copy';
    }
  }

  submitNewField(): void {
    const rawName = this.newFieldName().trim();
    if (!rawName) return;
    const cleanId = rawName.replace(/\s+/g, '_');
    const type = this.newFieldType();
    const enums =
      type === 'enum'
        ? this.newFieldEnumCsv()
            .split(',')
            .map(s => s.trim())
            .filter(Boolean)
        : undefined;

    this.createField.emit({
      id: cleanId,
      name: cleanId,
      label: formatFieldLabel(cleanId),
      type,
      required: this.newFieldRequired(),
      enumValues: enums && enums.length > 0 ? enums : type === 'enum' ? ['optionA', 'optionB'] : undefined,
      defaultValue:
        type === 'boolean'
          ? false
          : type === 'number' || type === 'integer' || type === 'decimal'
            ? 0
            : type === 'array'
              ? []
              : type === 'object'
                ? {}
                : enums?.[0] ?? '',
    });

    this.newFieldName.set('');
    this.newFieldEnumCsv.set('');
    this.newFieldRequired.set(false);
    this.addOpen.set(false);
  }

  startEditField(field: RuleFieldDef): void {
    if (this.editingFieldId() === field.id) {
      this.editingFieldId.set(null);
      return;
    }
    this.editingFieldId.set(field.id);
    this.editLabel.set(field.label);
    this.editType.set(field.type);
    this.editEnumCsv.set(field.enumValues?.join(', ') ?? '');
    this.editRequired.set(Boolean(field.required));
  }

  saveFieldEdit(original: RuleFieldDef): void {
    const type = this.editType();
    const enums =
      type === 'enum'
        ? this.editEnumCsv()
            .split(',')
            .map(s => s.trim())
            .filter(Boolean)
        : undefined;

    this.updateField.emit({
      ...original,
      label: this.editLabel().trim() || original.label,
      type,
      required: this.editRequired(),
      enumValues: enums && enums.length > 0 ? enums : type === 'enum' ? ['optionA', 'optionB'] : undefined,
      defaultValue:
        type === 'boolean'
          ? original.defaultValue === true || original.defaultValue === 'true'
          : type === 'number' || type === 'integer' || type === 'decimal'
            ? typeof original.defaultValue === 'number'
              ? original.defaultValue
              : 0
            : enums?.[0] ?? (typeof original.defaultValue === 'string' ? original.defaultValue : ''),
    });
    this.editingFieldId.set(null);
  }
}
