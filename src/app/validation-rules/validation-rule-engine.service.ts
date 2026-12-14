import {
  AfterContentInit,
  ChangeDetectorRef,
  DestroyRef,
  Directive,
  ElementRef,
  forwardRef,
  Injectable,
  Input,
  OnChanges,
  Optional,
  Renderer2,
  signal,
  SimpleChanges,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  FormArray,
  FormGroup,
  NG_VALIDATORS,
  NgForm,
  ValidationErrors,
  Validator,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import {
  buildRuleDependencyMap,
  detectRuleDiagnostics,
  evaluateValidationRules,
  FieldEffectiveState,
  isBlankValue,
  isSafeRegexPattern,
  normalizeArrayItems,
  parseArrayFieldPath,
  parseDateTimeMs,
  parseDateYmdMs,
  parseLocaleNumber,
  parseTimeMs,
  readRuleFieldValue,
  RuleDiagnostic,
  RuleFieldDef,
  validateModel,
  ValidationEvalResult,
  ValidationModelError,
  ValidationModelResult,
  ValidationRuleDocument,
} from './validation-rules.util';

export interface FormRuleApplicationResult {
  evalResult: ValidationEvalResult;
  fieldStates: Record<string, FieldEffectiveState>;
  arrayRowStates?: Record<string, Array<Record<string, FieldEffectiveState>>>;
  hiddenFields: Record<string, boolean>;
  requiredFields: Record<string, boolean>;
  disabledFields: Record<string, boolean>;
  readonlyFields: Record<string, boolean>;
  assignedValues: Record<string, unknown>;
  messages: Record<string, string[]>;
  warnings: Record<string, string[]>;
  diagnostics: RuleDiagnostic[];
}

function valuesEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  try {
    return JSON.stringify(a) === JSON.stringify(b);
  } catch {
    return false;
  }
}

/**
 * Generic Angular service to evaluate visual Validation Rule graphs against
 * plain objects or Angular Reactive `FormGroup` instances cleanly.
 */
@Injectable({ providedIn: 'root' })
export class ValidationRuleEngineService {
  private readonly baseValidators = new WeakMap<AbstractControl, ValidatorFn | null>();
  private readonly restoreValues = new WeakMap<AbstractControl, { value: unknown; resetOnFalse: boolean }>();
  defaultRules?: ValidationRuleDocument;

  /** Registers a default ValidationRuleDocument so `validateModel(model)` can be called without passing rules each time. */
  setDefaultRules(doc: ValidationRuleDocument): void {
    this.defaultRules = doc;
  }

  /** Evaluates `model` against `rules` (or previously registered default rules) returning errors, fieldStates & assignedValues. */
  validateModel<T extends object = Record<string, unknown>>(model: T, rules?: ValidationRuleDocument): ValidationModelResult {
    const doc = rules ?? this.defaultRules;
    if (!doc) {
      throw new Error('No validation rules document provided to validateModel.');
    }
    return validateModel(doc, model);
  }

  /** Returns the trigger -> affected target field map used to scope control re-validation. */
  getDependencyMap(rules?: ValidationRuleDocument): Record<string, string[]> {
    const doc = rules ?? this.defaultRules;
    return doc ? buildRuleDependencyMap(doc) : {};
  }

  /** Evaluates a ValidationRuleDocument against `values` and computes diagnostics. */
  evaluate<T extends object = Record<string, unknown>>(doc: ValidationRuleDocument, values: T): FormRuleApplicationResult {
    const evalResult = evaluateValidationRules({ ...doc, testValues: values as Record<string, unknown> });
    const diagnostics = detectRuleDiagnostics(doc, evalResult);
    const hiddenFields: Record<string, boolean> = {};
    const requiredFields: Record<string, boolean> = {};
    const disabledFields: Record<string, boolean> = {};
    const readonlyFields: Record<string, boolean> = {};
    const assignedValues: Record<string, unknown> = {};
    const messages: Record<string, string[]> = {};
    const warnings: Record<string, string[]> = {};

    for (const [fid, st] of Object.entries(evalResult.fieldStates)) {
      hiddenFields[fid] = st.hidden;
      requiredFields[fid] = st.required;
      disabledFields[fid] = st.disabled;
      readonlyFields[fid] = st.readonly;
      if (st.hasValueOverride) {
        assignedValues[fid] = st.assignedValue;
      }
      messages[fid] = st.messages;
      warnings[fid] = st.warnings ?? [];
    }

    return {
      evalResult,
      fieldStates: evalResult.fieldStates,
      ...(evalResult.arrayRowStates ? { arrayRowStates: evalResult.arrayRowStates } : {}),
      hiddenFields,
      requiredFields,
      disabledFields,
      readonlyFields,
      assignedValues,
      messages,
      warnings,
      diagnostics,
    };
  }

  /** Resolves human-friendly error messages for a single control, combining active rule errors & Angular built-in validators cleanly. */
  getControlErrors(
    control: AbstractControl | null | undefined,
    fieldId: string,
    evalResult?: FormRuleApplicationResult | ValidationEvalResult | ValidationModelResult | null,
    rules: ValidationRuleDocument | undefined = this.defaultRules,
    rowIndex?: number
  ): string[] {
    const parsed = parseArrayFieldPath(fieldId);
    const st =
      rowIndex !== undefined && parsed
        ? evalResult?.arrayRowStates?.[parsed.arrayKey]?.[rowIndex]?.[fieldId]
        : evalResult?.fieldStates?.[fieldId];
    if (st?.hidden || st?.disabled) return [];

    const out: string[] = [];
    const seen = new Set<string>();
    const pushMsg = (m: string | undefined) => {
      const t = m?.trim();
      if (t && !seen.has(t)) {
        seen.add(t);
        out.push(t);
      }
    };

    const structured = (st as FieldEffectiveState | undefined)?.structuredErrors;
    const coveredKinds = new Set<string>(structured?.map(s => s.kind) ?? []);
    for (const s of structured ?? []) pushMsg(s.message);
    for (const v of (st as FieldEffectiveState | undefined)?.validationErrors ?? []) pushMsg(v);

    const fieldDef = rules?.fields.find(f => f.id === fieldId);
    const label = fieldDef?.label ?? fieldId;
    const errs = control?.errors;
    if (!errs) return out;

    for (const [key, val] of Object.entries(errs)) {
      if (key === 'vrErrors' || key === 'invalidPattern') continue;
      if (key === 'required') {
        if (!coveredKinds.has('required')) pushMsg(`${label} is required.`);
      } else if (key === 'email') {
        pushMsg(`${label} must be a valid email address.`);
      } else if (key === 'minlength') {
        if (!coveredKinds.has('minLength')) {
          if (val && typeof val === 'object') {
            const reqLen = (val as { requiredLength?: number }).requiredLength;
            pushMsg(`${label} must be at least ${reqLen ?? ''} characters.`);
          } else if (typeof val === 'string') {
            pushMsg(val);
          }
        }
      } else if (key === 'maxlength') {
        if (!coveredKinds.has('maxLength')) {
          if (val && typeof val === 'object') {
            const reqLen = (val as { requiredLength?: number }).requiredLength;
            pushMsg(`${label} must be at most ${reqLen ?? ''} characters.`);
          } else if (typeof val === 'string') {
            pushMsg(val);
          }
        }
      } else if (key === 'min') {
        if (!coveredKinds.has('min')) {
          if (val && typeof val === 'object') {
            const minVal = (val as { min?: unknown }).min;
            pushMsg(`${label} must be ≥ ${minVal ?? ''}.`);
          } else if (typeof val === 'string') {
            pushMsg(val);
          }
        }
      } else if (key === 'max') {
        if (!coveredKinds.has('max')) {
          if (val && typeof val === 'object') {
            const maxVal = (val as { max?: unknown }).max;
            pushMsg(`${label} must be ≤ ${maxVal ?? ''}.`);
          } else if (typeof val === 'string') {
            pushMsg(val);
          }
        }
      } else if (key === 'pattern') {
        if (!coveredKinds.has('pattern')) pushMsg(`${label} does not match the required pattern.`);
      } else if (key === 'validationRuleError') {
        if (Array.isArray(val)) val.forEach(item => pushMsg(String(item)));
        else if (typeof val === 'string') pushMsg(val);
      } else if (typeof val === 'string') {
        pushMsg(val);
      } else if (val) {
        pushMsg(`${label}: ${key}`);
      }
    }
    return out;
  }

  /** Returns the primary error message for a control, or `null` when valid / hidden / disabled. */
  getControlError(
    control: AbstractControl | null | undefined,
    fieldId: string,
    evalResult?: FormRuleApplicationResult | ValidationEvalResult | ValidationModelResult | null,
    rules: ValidationRuleDocument | undefined = this.defaultRules,
    rowIndex?: number
  ): string | null {
    return this.getControlErrors(control, fieldId, evalResult, rules, rowIndex)[0] ?? null;
  }

  /**
   * Applies evaluated `required`, `disabled`, validators & value effects onto an Angular `FormGroup`
   * (including nested groups and `FormArray` wildcard paths like `items[*].discount`)
   * while preserving each control's original validators.
   */
  applyToFormGroup(form: FormGroup, doc: ValidationRuleDocument | undefined = this.defaultRules): FormRuleApplicationResult {
    if (!doc) throw new Error('No validation rules document provided to applyToFormGroup.');
    const values = form.getRawValue() as Record<string, unknown>;
    const result = this.evaluate(doc, values);

    const fieldMap = new Map(doc.fields.map(f => [f.id, f]));

    for (const [fieldId, st] of Object.entries(result.fieldStates)) {
      if (parseArrayFieldPath(fieldId)) continue;
      const ctrl = form.get(fieldId);
      if (ctrl) this.applyStateToControl(ctrl, st, fieldMap.get(fieldId));
    }

    if (result.arrayRowStates) {
      for (const [arrayKey, rows] of Object.entries(result.arrayRowStates)) {
        const arrCtrl = form.get(arrayKey);
        if (!(arrCtrl instanceof FormArray)) continue;
        rows.forEach((rowStateMap, rowIdx) => {
          const rowGroup = arrCtrl.at(rowIdx);
          if (!rowGroup) return;
          for (const [fieldId, st] of Object.entries(rowStateMap)) {
            const parsed = parseArrayFieldPath(fieldId);
            if (!parsed) continue;
            const ctrl = rowGroup.get(parsed.itemPath);
            if (ctrl) this.applyStateToControl(ctrl, st, fieldMap.get(fieldId));
          }
        });
      }
    }

    return result;
  }

  private applyStateToControl(ctrl: AbstractControl, st: FieldEffectiveState, fieldDef?: RuleFieldDef): void {
    if (!this.baseValidators.has(ctrl)) {
      this.baseValidators.set(ctrl, ctrl.validator ?? null);
    }
    const base = this.baseValidators.get(ctrl) ?? null;

    if (st.hasValueOverride) {
      if (!this.restoreValues.has(ctrl)) {
        this.restoreValues.set(ctrl, { value: ctrl.value, resetOnFalse: Boolean(st.resetOnFalse) });
      }
      if (!valuesEqual(ctrl.value, st.assignedValue)) {
        ctrl.setValue(st.assignedValue, { emitEvent: false });
      }
    } else if (this.restoreValues.has(ctrl)) {
      const snap = this.restoreValues.get(ctrl)!;
      this.restoreValues.delete(ctrl);
      if (snap.resetOnFalse && !valuesEqual(ctrl.value, snap.value)) {
        ctrl.setValue(snap.value, { emitEvent: false });
      }
    }

    if (st.disabled) {
      if (ctrl.enabled) ctrl.disable({ emitEvent: false });
    } else {
      if (ctrl.disabled) ctrl.enable({ emitEvent: false });
    }

    const fns: ValidatorFn[] = [];
    if (base) fns.push(base);
    if (!st.hidden && !st.disabled) {
      if (st.required) {
        if (fieldDef?.type === 'boolean' && fieldDef.format === 'checkbox') {
          fns.push(Validators.requiredTrue);
        } else {
          fns.push((c: AbstractControl) => (isBlankValue(c.value, fieldDef?.type) ? { required: true } : null));
        }
      }
      if (st.minBound !== undefined || st.minValue !== undefined) {
        const bound = st.minBound ?? String(st.minValue);
        fns.push((c: AbstractControl) => {
          if (isBlankValue(c.value, fieldDef?.type)) return null;
          if (this.isBoundViolated(fieldDef, c.value, bound, 'min')) {
            return { min: { min: bound, actual: c.value } };
          }
          return null;
        });
      }
      if (st.maxBound !== undefined || st.maxValue !== undefined) {
        const bound = st.maxBound ?? String(st.maxValue);
        fns.push((c: AbstractControl) => {
          if (isBlankValue(c.value, fieldDef?.type)) return null;
          if (this.isBoundViolated(fieldDef, c.value, bound, 'max')) {
            return { max: { max: bound, actual: c.value } };
          }
          return null;
        });
      }
      if (st.minLength !== undefined) {
        const minLen = st.minLength;
        fns.push((c: AbstractControl) => {
          if (isBlankValue(c.value, fieldDef?.type)) return null;
          const isArr = fieldDef?.type === 'array' || Array.isArray(c.value);
          const actualLength = isArr ? normalizeArrayItems(c.value).length : String(c.value).length;
          return actualLength < minLen ? { minlength: { requiredLength: minLen, actualLength } } : null;
        });
      }
      if (st.maxLength !== undefined) {
        const maxLen = st.maxLength;
        fns.push((c: AbstractControl) => {
          if (isBlankValue(c.value, fieldDef?.type)) return null;
          const isArr = fieldDef?.type === 'array' || Array.isArray(c.value);
          const actualLength = isArr ? normalizeArrayItems(c.value).length : String(c.value).length;
          return actualLength > maxLen ? { maxlength: { requiredLength: maxLen, actualLength } } : null;
        });
      }
      const patternList = st.patterns?.length ? st.patterns : st.pattern ? [{ regex: st.pattern }] : [];
      for (const pat of patternList) {
        if (isSafeRegexPattern(pat.regex)) {
          fns.push(Validators.pattern(pat.regex));
        } else {
          fns.push(() => ({ invalidPattern: pat.regex }));
        }
      }
      if (st.customErrors.length > 0) {
        const errs = [...st.customErrors];
        fns.push(() => ({ validationRuleError: errs }));
      }
    }
    ctrl.setValidators(fns.length > 0 ? Validators.compose(fns) : null);
    ctrl.updateValueAndValidity({ emitEvent: false });
  }

  private isBoundViolated(
    field: RuleFieldDef | undefined,
    value: unknown,
    bound: string,
    mode: 'min' | 'max'
  ): boolean {
    const ft = field?.type;
    if (ft === 'date' || ft === 'datetime' || ft === 'time') {
      const a = ft === 'date' ? parseDateYmdMs(value) : ft === 'datetime' ? parseDateTimeMs(value) : parseTimeMs(value);
      const b = ft === 'date' ? parseDateYmdMs(bound) : ft === 'datetime' ? parseDateTimeMs(bound) : parseTimeMs(bound);
      if (a === null || b === null) return false;
      return mode === 'min' ? a < b : a > b;
    }
    const bNum = parseLocaleNumber(bound);
    if (bNum === null) return false;
    if (ft === 'string' || ft === 'guid') {
      const len = String(value).length;
      return mode === 'min' ? len < bNum : len > bNum;
    }
    if (ft === 'array') {
      const len = normalizeArrayItems(value).length;
      return mode === 'min' ? len < bNum : len > bNum;
    }
    const aNum = parseLocaleNumber(value);
    if (aNum === null) return false;
    return mode === 'min' ? aNum < bNum : aNum > bNum;
  }

  /** Subscribes to `form.valueChanges` and re-applies validation rules automatically until destroyed. */
  watchFormGroup(
    form: FormGroup,
    destroyRef: DestroyRef,
    onUpdate?: (res: FormRuleApplicationResult) => void
  ): FormRuleApplicationResult;
  watchFormGroup(
    form: FormGroup,
    doc: ValidationRuleDocument | undefined,
    destroyRef: DestroyRef,
    onUpdate?: (res: FormRuleApplicationResult) => void
  ): FormRuleApplicationResult;
  watchFormGroup(
    form: FormGroup,
    docOrDestroyRef: ValidationRuleDocument | DestroyRef | undefined,
    destroyRefOrOnUpdate?: DestroyRef | ((res: FormRuleApplicationResult) => void),
    onUpdate?: (res: FormRuleApplicationResult) => void
  ): FormRuleApplicationResult {
    const isDirectDestroy = docOrDestroyRef instanceof DestroyRef;
    const doc = isDirectDestroy ? this.defaultRules : (docOrDestroyRef ?? this.defaultRules);
    const destroyRef = isDirectDestroy ? docOrDestroyRef : (destroyRefOrOnUpdate as DestroyRef);
    const callback = isDirectDestroy
      ? (destroyRefOrOnUpdate as ((res: FormRuleApplicationResult) => void) | undefined)
      : onUpdate;
    if (!doc) throw new Error('No validation rules document provided to watchFormGroup.');
    const initial = this.applyToFormGroup(form, doc);
    callback?.(initial);
    form.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => {
      callback?.(this.applyToFormGroup(form, doc));
    });
    return initial;
  }
}

/**
 * Form-level directive for Angular template-driven (`NgForm` or standalone `ngModel`) validation rules.
 * Evaluates once per model change, maintains the dependency map so only affected controls
 * re-validate, and defers disabled/hidden updates to avoid `ExpressionChangedAfterItHasBeenCheckedError`.
 */
@Directive({
  selector: '[vrRules]',
  standalone: true,
  exportAs: 'vrForm',
})
export class VrFormRulesDirective implements AfterContentInit, OnChanges {
  private _rules?: ValidationRuleDocument;
  @Input('vrRules') set vrRulesInput(val: ValidationRuleDocument | '' | undefined) {
    this._rules = val && typeof val === 'object' ? val : this.engine.defaultRules;
  }
  get rules(): ValidationRuleDocument | undefined {
    return this._rules;
  }
  set rules(v: ValidationRuleDocument | undefined) {
    this._rules = v;
  }
  @Input('vrModel') model?: object;

  readonly result = signal<ValidationModelResult | null>(null);
  readonly fieldStates = signal<Record<string, FieldEffectiveState>>({});
  readonly synced = signal(0);
  evaluationCount = 0;

  private readonly fields = new Set<VrFieldRuleDirective>();
  private dependencyMap: Record<string, string[]> = {};
  private lastModelSnapshot: Record<string, unknown> = {};
  private lastSnapshotKey = '';
  private dispatchedSnapshot: Record<string, unknown> = {};
  private dispatchedKey = '';
  private microtaskQueued = false;

  constructor(
    @Optional() private readonly ngForm: NgForm | null,
    private readonly engine: ValidationRuleEngineService,
    private readonly destroyRef: DestroyRef
  ) {}

  ngAfterContentInit(): void {
    this.rebuildDependencyMap();
    this.evaluateOnce();
    if (this.ngForm?.valueChanges) {
      this.ngForm.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
        this.handleModelUpdate(false);
      });
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['vrRulesInput']) {
      this.rebuildDependencyMap();
      this.handleModelUpdate(true);
    } else if (changes['model']) {
      this.handleModelUpdate(false);
    }
  }

  registerField(field: VrFieldRuleDirective): void {
    this.fields.add(field);
    if (this.result()) {
      field.scheduleUiSync(this.getFieldState(field.fieldId, field.rowIndex));
    }
  }

  unregisterField(field: VrFieldRuleDirective): void {
    this.fields.delete(field);
  }

  /** Evaluates lazily if model changed since the last cached evaluation (at most once per snapshot). */
  ensureEvaluated(): ValidationModelResult | null {
    if (!this.rules) return null;
    const current = this.readCurrentModel();
    const key = this.safeSerialize(current);
    if (!this.result() || key !== this.lastSnapshotKey) {
      this.runEvaluation(current, key);
    }
    return this.result();
  }

  getErrorsForField(fieldId: string, rowIndex?: number): ValidationModelError[] {
    const res = this.ensureEvaluated();
    if (!res) return [];
    const key = this.resolveScopedKey(fieldId, rowIndex);
    return res.byField[key] ?? [];
  }

  getFieldState(fieldId: string, rowIndex?: number): FieldEffectiveState | undefined {
    const res = this.ensureEvaluated();
    if (!res) return undefined;
    const parsed = parseArrayFieldPath(fieldId);
    if (parsed && rowIndex !== undefined) {
      return res.arrayRowStates?.[parsed.arrayKey]?.[rowIndex]?.[fieldId];
    }
    return res.fieldStates[fieldId];
  }

  private rebuildDependencyMap(): void {
    this.dependencyMap = this.rules ? buildRuleDependencyMap(this.rules) : {};
  }

  private readCurrentModel(): Record<string, unknown> {
    if (this.model) return this.model as Record<string, unknown>;
    if (this.ngForm?.form) return this.ngForm.form.getRawValue() as Record<string, unknown>;
    const collected: Record<string, unknown> = {};
    for (const f of this.fields) {
      if (!f.fieldId) continue;
      const arr = parseArrayFieldPath(f.fieldId);
      if (arr && f.rowIndex !== undefined) {
        if (!Array.isArray(collected[arr.arrayKey])) collected[arr.arrayKey] = [];
        const rows = collected[arr.arrayKey] as Array<Record<string, unknown>>;
        if (!rows[f.rowIndex] || typeof rows[f.rowIndex] !== 'object') rows[f.rowIndex] = {};
        this.writeDotValue(rows[f.rowIndex], arr.itemPath, f.getControlValue());
      } else if (!arr) {
        this.writeDotValue(collected, f.fieldId, f.getControlValue());
      }
    }
    return collected;
  }

  private writeDotValue(target: Record<string, unknown>, path: string, val: unknown): void {
    const parts = path.split('.').filter(Boolean);
    let cur = target;
    for (let i = 0; i < parts.length - 1; i++) {
      const p = parts[i];
      if (!cur[p] || typeof cur[p] !== 'object') cur[p] = {};
      cur = cur[p] as Record<string, unknown>;
    }
    if (parts.length > 0) cur[parts[parts.length - 1]] = val;
  }

  /** Called from per-field `validate()` so standalone `[vrRules]` without `<form>`/`NgForm` propagates dependent updates once per model edit. */
  notifyStandaloneControlChange(sourceField?: VrFieldRuleDirective): void {
    if (!this.rules || this.ngForm) return;
    const current = this.readCurrentModel();
    const key = this.safeSerialize(current);
    if (key !== this.dispatchedKey) {
      this.handleModelUpdate(false, sourceField);
    }
  }

  private safeSerialize(val: unknown): string {
    try {
      return JSON.stringify(val);
    } catch {
      return String(Date.now());
    }
  }

  private evaluateOnce(): void {
    if (!this.rules) return;
    const current = this.readCurrentModel();
    const key = this.safeSerialize(current);
    this.runEvaluation(current, key);
    this.dispatchedKey = key;
    this.dispatchedSnapshot = this.cloneSnapshot(current);
    this.scheduleFieldSyncAll();
  }

  private handleModelUpdate(rulesChanged: boolean, sourceField?: VrFieldRuleDirective): void {
    if (!this.rules) return;
    const prev = this.dispatchedSnapshot;
    const current = this.readCurrentModel();
    const key = this.safeSerialize(current);
    if (!rulesChanged && key === this.dispatchedKey) return;

    const changedKeys = rulesChanged
      ? Array.from(new Set(this.rules.fields.map(f => f.id)))
      : this.collectChangedFieldIds(prev, current);

    if (rulesChanged || key !== this.lastSnapshotKey) {
      this.runEvaluation(current, key);
    }
    this.dispatchedKey = key;
    this.dispatchedSnapshot = this.cloneSnapshot(current);

    const affected = new Set<string>();
    for (const ck of changedKeys) {
      affected.add(ck);
      for (const dep of this.dependencyMap[ck] ?? []) {
        affected.add(dep);
      }
      const arrParsed = parseArrayFieldPath(ck);
      if (arrParsed) {
        for (const dep of this.dependencyMap[arrParsed.arrayKey] ?? []) {
          affected.add(dep);
        }
      }
    }

    this.scheduleFieldSyncAndValidation(rulesChanged ? null : affected, sourceField);
  }

  private runEvaluation(current: Record<string, unknown>, key: string): void {
    if (!this.rules) return;
    this.evaluationCount++;
    const res = this.engine.validateModel(current, this.rules);
    this.lastSnapshotKey = key;
    this.lastModelSnapshot = this.cloneSnapshot(current);
    this.result.set(res);
    this.fieldStates.set(res.fieldStates);
  }

  private cloneSnapshot(val: Record<string, unknown>): Record<string, unknown> {
    try {
      return JSON.parse(JSON.stringify(val)) as Record<string, unknown>;
    } catch {
      return { ...val };
    }
  }

  private collectChangedFieldIds(prev: Record<string, unknown>, cur: Record<string, unknown>): string[] {
    if (!this.rules) return [];
    const changed = new Set<string>();
    const arrayRootsChecked = new Set<string>();
    for (const f of this.rules.fields) {
      const arr = parseArrayFieldPath(f.id);
      if (arr && !arrayRootsChecked.has(arr.arrayKey)) {
        arrayRootsChecked.add(arr.arrayKey);
        const pa = readRuleFieldValue(prev, arr.arrayKey);
        const pb = readRuleFieldValue(cur, arr.arrayKey);
        if (this.safeSerialize(pa) !== this.safeSerialize(pb)) {
          changed.add(arr.arrayKey);
          changed.add(f.id);
        }
        continue;
      }
      const a = readRuleFieldValue(prev, f.id);
      const b = readRuleFieldValue(cur, f.id);
      if (this.safeSerialize(a) !== this.safeSerialize(b)) {
        changed.add(f.id);
      }
    }
    return Array.from(changed);
  }

  private resolveScopedKey(fieldId: string, rowIndex?: number): string {
    if (rowIndex === undefined) return fieldId;
    const parsed = parseArrayFieldPath(fieldId);
    return parsed ? `${parsed.arrayKey}[${rowIndex}].${parsed.itemPath}` : fieldId;
  }

  private scheduleFieldSyncAll(): void {
    if (this.microtaskQueued) return;
    this.microtaskQueued = true;
    queueMicrotask(() => {
      this.microtaskQueued = false;
      for (const field of this.fields) {
        field.syncStateDeferred(this.getFieldState(field.fieldId, field.rowIndex), false);
      }
      this.synced.update(v => v + 1);
    });
  }

  private scheduleFieldSyncAndValidation(affectedFields: Set<string> | null, skipRevalidateField?: VrFieldRuleDirective): void {
    queueMicrotask(() => {
      for (const field of this.fields) {
        const shouldRevalidate =
          field !== skipRevalidateField && (affectedFields === null || affectedFields.has(field.fieldId));
        field.syncStateDeferred(this.getFieldState(field.fieldId, field.rowIndex), shouldRevalidate);
      }
      this.synced.update(v => v + 1);
    });
  }
}

/**
 * Per-field directive connecting template-driven `ngModel` controls with `NG_VALIDATORS`
 * and deferred disabled/hidden DOM & FormControl state synchronization.
 */
@Directive({
  selector: '[ngModel][vrField], [ngModel][vrRuleField]',
  standalone: true,
  exportAs: 'vrField',
  providers: [
    {
      provide: NG_VALIDATORS,
      useExisting: forwardRef(() => VrFieldRuleDirective),
      multi: true,
    },
  ],
})
export class VrFieldRuleDirective implements Validator, OnChanges {
  @Input('vrField') set vrFieldInput(val: string) {
    if (val) this.fieldId = val;
  }
  @Input('vrRuleField') set vrRuleFieldInput(val: string) {
    if (val) this.fieldId = val;
  }
  @Input() vrRowIndex?: number;

  fieldId = '';
  readonly disabled = signal(false);
  readonly readonly = signal(false);
  readonly hidden = signal(false);
  readonly required = signal(false);
  readonly warnings = signal<string[]>([]);
  revalidationCount = 0;

  private onValidatorChange?: () => void;
  private controlRef: AbstractControl | null = null;
  private subscribedCtrl: AbstractControl | null = null;
  private restoreSnap?: { value: unknown; resetOnFalse: boolean };

  get rowIndex(): number | undefined {
    return this.vrRowIndex;
  }

  getControlValue(): unknown {
    return this.controlRef?.value;
  }

  constructor(
    @Optional() private readonly formDir: VrFormRulesDirective | null,
    private readonly el: ElementRef<HTMLElement>,
    private readonly renderer: Renderer2,
    private readonly cdr: ChangeDetectorRef,
    private readonly destroyRef: DestroyRef
  ) {
    this.destroyRef.onDestroy(() => {
      this.formDir?.unregisterField(this);
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if ((changes['vrFieldInput'] || changes['vrRuleFieldInput'] || changes['vrRowIndex']) && this.fieldId) {
      this.formDir?.registerField(this);
    }
  }

  validate(control: AbstractControl): ValidationErrors | null {
    this.controlRef = control;
    if (this.subscribedCtrl !== control) {
      this.subscribedCtrl = control;
      control.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => {
        queueMicrotask(() => this.formDir?.notifyStandaloneControlChange());
      });
    }
    if (!this.formDir || !this.fieldId) return null;
    this.revalidationCount++;
    const st = this.formDir.getFieldState(this.fieldId, this.vrRowIndex);
    if (st && (st.hidden || st.disabled)) return null;

    const errs = this.formDir.getErrorsForField(this.fieldId, this.vrRowIndex);
    if (errs.length === 0) return null;

    const out: ValidationErrors = {};
    const customMsgs: string[] = [];
    for (const err of errs) {
      if (err.kind === 'required') out['required'] = true;
      else if (err.kind === 'min') out['min'] = err.message;
      else if (err.kind === 'max') out['max'] = err.message;
      else if (err.kind === 'minLength') out['minlength'] = err.message;
      else if (err.kind === 'maxLength') out['maxlength'] = err.message;
      else if (err.kind === 'pattern') out['pattern'] = err.message;
      else customMsgs.push(err.message);
    }
    if (customMsgs.length > 0) {
      out['validationRuleError'] = customMsgs.length === 1 ? customMsgs[0] : customMsgs;
    }
    out['vrErrors'] = errs;
    return out;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
    if (this.fieldId) this.formDir?.registerField(this);
  }

  scheduleUiSync(st: FieldEffectiveState | undefined): void {
    queueMicrotask(() => this.syncStateDeferred(st, false));
  }

  syncStateDeferred(st: FieldEffectiveState | undefined, triggerRevalidate: boolean): void {
    if (!st) return;
    this.disabled.set(st.disabled);
    this.readonly.set(st.readonly);
    this.hidden.set(st.hidden);
    this.required.set(st.required);
    this.warnings.set(st.warnings ?? []);

    const host = this.el.nativeElement;
    this.renderer.setProperty(host, 'disabled', st.disabled);
    this.renderer.setProperty(host, 'readOnly', st.readonly);
    this.renderer.setProperty(host, 'hidden', st.hidden);
    if (st.readonly) {
      this.renderer.setAttribute(host, 'aria-readonly', 'true');
    } else {
      this.renderer.removeAttribute(host, 'aria-readonly');
    }
    if (st.hidden) {
      this.renderer.setAttribute(host, 'aria-hidden', 'true');
    } else {
      this.renderer.removeAttribute(host, 'aria-hidden');
    }

    const ctrl = this.controlRef;
    if (ctrl) {
      if (st.hasValueOverride) {
        if (!this.restoreSnap) {
          this.restoreSnap = { value: ctrl.value, resetOnFalse: Boolean(st.resetOnFalse) };
        }
        if (!valuesEqual(ctrl.value, st.assignedValue)) {
          ctrl.setValue(st.assignedValue, { emitEvent: false });
        }
      } else if (this.restoreSnap) {
        const snap = this.restoreSnap;
        this.restoreSnap = undefined;
        if (snap.resetOnFalse && !valuesEqual(ctrl.value, snap.value)) {
          ctrl.setValue(snap.value, { emitEvent: false });
        }
      }
      if (st.disabled && ctrl.enabled) {
        ctrl.disable({ emitEvent: false });
      } else if (!st.disabled && ctrl.disabled) {
        ctrl.enable({ emitEvent: false });
      }
      if (triggerRevalidate) {
        this.onValidatorChange?.();
        ctrl.updateValueAndValidity({ emitEvent: false });
      }
    } else if (triggerRevalidate) {
      this.onValidatorChange?.();
    }

    this.cdr.markForCheck();
  }
}
