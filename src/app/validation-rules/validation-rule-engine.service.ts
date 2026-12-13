import { DestroyRef, Injectable } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormArray, FormGroup, ValidatorFn, Validators } from '@angular/forms';
import {
  detectRuleDiagnostics,
  evaluateValidationRules,
  FieldEffectiveState,
  parseArrayFieldPath,
  RuleDiagnostic,
  ValidationEvalResult,
  ValidationRuleDocument,
} from './validation-rules.util';

export interface FormRuleApplicationResult {
  evalResult: ValidationEvalResult;
  fieldStates: Record<string, FieldEffectiveState>;
  arrayRowStates?: Record<string, Array<Record<string, FieldEffectiveState>>>;
  hiddenFields: Record<string, boolean>;
  requiredFields: Record<string, boolean>;
  disabledFields: Record<string, boolean>;
  assignedValues: Record<string, unknown>;
  messages: Record<string, string[]>;
  diagnostics: RuleDiagnostic[];
}

/**
 * Generic Angular service to evaluate visual Validation Rule graphs against
 * plain objects or Angular Reactive `FormGroup` instances cleanly.
 */
@Injectable({ providedIn: 'root' })
export class ValidationRuleEngineService {
  private readonly baseValidators = new WeakMap<AbstractControl, ValidatorFn | null>();
  private readonly restoreValues = new WeakMap<AbstractControl, { value: unknown; resetOnFalse: boolean }>();

  /** Evaluates a ValidationRuleDocument against `values` and computes diagnostics. */
  evaluate(doc: ValidationRuleDocument, values: Record<string, unknown>): FormRuleApplicationResult {
    const evalResult = evaluateValidationRules({ ...doc, testValues: values });
    const diagnostics = detectRuleDiagnostics(doc, evalResult);
    const hiddenFields: Record<string, boolean> = {};
    const requiredFields: Record<string, boolean> = {};
    const disabledFields: Record<string, boolean> = {};
    const assignedValues: Record<string, unknown> = {};
    const messages: Record<string, string[]> = {};

    for (const [fid, st] of Object.entries(evalResult.fieldStates)) {
      hiddenFields[fid] = st.hidden;
      requiredFields[fid] = st.required;
      disabledFields[fid] = st.disabled;
      if (st.hasValueOverride) {
        assignedValues[fid] = st.assignedValue;
      }
      messages[fid] = st.messages;
    }

    return {
      evalResult,
      fieldStates: evalResult.fieldStates,
      ...(evalResult.arrayRowStates ? { arrayRowStates: evalResult.arrayRowStates } : {}),
      hiddenFields,
      requiredFields,
      disabledFields,
      assignedValues,
      messages,
      diagnostics,
    };
  }

  /**
   * Applies evaluated `required`, `disabled`, validators & value effects onto an Angular `FormGroup`
   * (including nested groups and `FormArray` wildcard paths like `items[*].discount`)
   * while preserving each control's original validators.
   */
  applyToFormGroup(form: FormGroup, doc: ValidationRuleDocument): FormRuleApplicationResult {
    const values = form.getRawValue() as Record<string, unknown>;
    const result = this.evaluate(doc, values);

    for (const [fieldId, st] of Object.entries(result.fieldStates)) {
      if (parseArrayFieldPath(fieldId)) continue;
      const ctrl = form.get(fieldId);
      if (ctrl) this.applyStateToControl(ctrl, st);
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
            if (ctrl) this.applyStateToControl(ctrl, st);
          }
        });
      }
    }

    return result;
  }

  private applyStateToControl(ctrl: AbstractControl, st: FieldEffectiveState): void {
    if (!this.baseValidators.has(ctrl)) {
      this.baseValidators.set(ctrl, ctrl.validator ?? null);
    }
    const base = this.baseValidators.get(ctrl) ?? null;

    if (st.hasValueOverride) {
      if (!this.restoreValues.has(ctrl)) {
        this.restoreValues.set(ctrl, { value: ctrl.value, resetOnFalse: Boolean(st.resetOnFalse) });
      }
      if (ctrl.value !== st.assignedValue) {
        ctrl.setValue(st.assignedValue, { emitEvent: false });
      }
    } else if (this.restoreValues.has(ctrl)) {
      const snap = this.restoreValues.get(ctrl)!;
      this.restoreValues.delete(ctrl);
      if (snap.resetOnFalse && ctrl.value !== snap.value) {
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
    if (st.required) fns.push(Validators.required);
    if (st.minValue !== undefined) fns.push(Validators.min(st.minValue));
    if (st.maxValue !== undefined) fns.push(Validators.max(st.maxValue));
    if (st.pattern) fns.push(Validators.pattern(st.pattern));
    if (st.customErrors.length > 0) {
      const errs = [...st.customErrors];
      fns.push(() => ({ validationRuleError: errs }));
    }
    ctrl.setValidators(fns.length > 0 ? Validators.compose(fns) : null);
    ctrl.updateValueAndValidity({ emitEvent: false });
  }

  /** Subscribes to `form.valueChanges` and re-applies validation rules automatically until destroyed. */
  watchFormGroup(
    form: FormGroup,
    doc: ValidationRuleDocument,
    destroyRef: DestroyRef,
    onUpdate?: (res: FormRuleApplicationResult) => void
  ): FormRuleApplicationResult {
    const initial = this.applyToFormGroup(form, doc);
    onUpdate?.(initial);
    form.valueChanges.pipe(takeUntilDestroyed(destroyRef)).subscribe(() => {
      onUpdate?.(this.applyToFormGroup(form, doc));
    });
    return initial;
  }
}
