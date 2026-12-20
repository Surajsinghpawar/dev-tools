import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormArray, FormControl, FormGroup, Validators } from '@angular/forms';
import { provideRouter } from '@angular/router';
import { describe, expect, it } from 'vitest';
import { ValidationRuleEngineService } from './validation-rule-engine.service';
import { ValidationRulesTool } from './validation-rules';
import {
  generateAngularRuleServiceCode,
  generateRuleSpecCode,
  generateServerValidatorCode,
  generateValidationSqlScript,
  importRulesFromDbOrJson,
} from './validation-rules-export.util';
import { importFieldsFromDdlOrJson, importFieldsFromJsonOrSchema } from './validation-rules-import.util';
import {
  autoLayoutValidationGraph,
  buildPlainEnglishRuleList,
  buildRuleTableRows,
  BUILTIN_VALIDATION_PRESETS,
  canConnectRuleNodes,
  createQuickRuleTriplet,
  detectRuleDiagnostics,
  diffValidationRuleDocs,
  duplicateRuleChain,
  evaluateValidationRules,
  parseQuickRuleSentence,
  parseValidationDoc,
  serializeValidationDoc,
} from './validation-rules.util';

describe('Visual Validation Rule Designer', () => {
  async function waitForCodegen(
    fixture: ComponentFixture<ValidationRulesTool>,
    comp: ValidationRulesTool,
  ): Promise<void> {
    fixture.detectChanges();
    const deadline = Date.now() + 5000;
    while (comp.codegenPending() && Date.now() < deadline) {
      await fixture.whenStable();
      if (comp.codegenPending()) {
        await new Promise(resolve => setTimeout(resolve, 10));
      }
    }
    if (comp.codegenPending()) {
      throw new Error('Timed out waiting for lazy codegen to finish');
    }
    fixture.detectChanges();
  }

  it('evaluates nested AND/OR groups across multiple driving fields and drives target required/disabled/hidden states', () => {
    const doc = structuredClone(BUILTIN_VALIDATION_PRESETS[0].doc);

    const eval1 = evaluateValidationRules(doc);
    expect(eval1.fieldStates['vatNumber'].required).toBe(true);
    expect(eval1.fieldStates['promoCode'].hidden).toBe(true);
    expect(eval1.fieldStates['poNumber'].disabled).toBe(false);
    expect(eval1.nodeStates['g_or'].active).toBe(true);
    expect(eval1.nodeStates['g_and'].active).toBe(true);

    doc.testValues['accountType'] = 'personal';
    doc.testValues['billingCountry'] = 'US';
    doc.testValues['orderTotal'] = 250;
    doc.testValues['taxExempt'] = true;

    const eval2 = evaluateValidationRules(doc);
    expect(eval2.fieldStates['vatNumber'].required).toBe(false);
    expect(eval2.fieldStates['promoCode'].hidden).toBe(false);
    expect(eval2.fieldStates['poNumber'].disabled).toBe(true);
  });

  it('detects contradictory required+hidden effects, field dependency cycles, and graph cycles', () => {
    const conflictDoc = structuredClone(BUILTIN_VALIDATION_PRESETS.find(p => p.id === 'conflict-cycle-demo')!.doc);
    const evalRes = evaluateValidationRules(conflictDoc);
    const diags = detectRuleDiagnostics(conflictDoc, evalRes);

    expect(diags.some(d => d.kind === 'contradiction' && d.severity === 'error')).toBe(true);
    expect(diags.some(d => d.kind === 'field-cycle' && d.severity === 'error')).toBe(true);

    const loopDoc = structuredClone(BUILTIN_VALIDATION_PRESETS[0].doc);
    expect(canConnectRuleNodes(loopDoc.nodes, loopDoc.edges, 'g_and', 'g_or', false).ok).toBe(false);
    loopDoc.edges.push({ id: 'cyc', fromNodeId: 'g_and', toNodeId: 'g_or' });
    const loopDiags = detectRuleDiagnostics(loopDoc);
    expect(loopDiags.some(d => d.kind === 'graph-cycle')).toBe(true);
  });

  it('builds plain-English rule sentences, table rows, auto-layout, and round-trips JSON + schema fields', () => {
    const doc = structuredClone(BUILTIN_VALIDATION_PRESETS[0].doc);
    const evalRes = evaluateValidationRules(doc);
    const diags = detectRuleDiagnostics(doc, evalRes);

    const english = buildPlainEnglishRuleList(doc, evalRes);
    expect(english.length).toBe(3);
    expect(english[0].sentence).toContain('When ');

    const rows = buildRuleTableRows(doc, evalRes, diags);
    expect(rows.length).toBe(3);
    expect(rows.some(r => r.targetFieldId === 'vatNumber' && r.effectType === 'required' && r.active)).toBe(true);

    const laidOut = autoLayoutValidationGraph(doc);
    const targetNode = laidOut.nodes.find(n => n.id === 't_vat')!;
    const condNode = laidOut.nodes.find(n => n.id === 'c1')!;
    expect(targetNode.x).toBeGreaterThan(condNode.x);

    const serialized = serializeValidationDoc(laidOut);
    const reparsed = parseValidationDoc(serialized);
    expect(reparsed.nodes.length).toBe(laidOut.nodes.length);
    expect(reparsed.edges.length).toBe(laidOut.edges.length);

    const imported = importFieldsFromJsonOrSchema('{"company": "Acme", "seats": 50, "verified": true}');
    expect(imported.fields.map(f => f.id)).toEqual(['company', 'seats', 'verified']);
    expect(imported.testValues['seats']).toBe(50);
  });

  it('generates multi-dialect SQL DDL and dynamic INSERT/UPDATE queries directly from the visual graph', () => {
    const doc = structuredClone(BUILTIN_VALIDATION_PRESETS[0].doc);
    doc.name = "O'Brien Tax Rules";

    const sqlServer = generateValidationSqlScript(doc, { dialect: 'sqlserver', mode: 'full' });
    expect(sqlServer).toContain('CREATE TABLE dbo.vr_rule_sets');
    expect(sqlServer).toContain('CREATE TABLE dbo.vr_rule_blocks');
    expect(sqlServer).toContain('CREATE TABLE dbo.vr_rule_edges');
    expect(sqlServer).toContain('CREATE TABLE dbo.vr_compiled_rules');
    expect(sqlServer).toContain('MERGE INTO dbo.vr_rule_blocks');
    expect(sqlServer).toContain("O''Brien Tax Rules");
    expect(sqlServer).toContain("'e_req_vat'");

    const postgres = generateValidationSqlScript(doc, { dialect: 'postgresql', mode: 'upsert' });
    expect(postgres).not.toContain('CREATE TABLE');
    expect(postgres).toContain('INSERT INTO vr_rule_blocks');
    expect(postgres).toContain('ON CONFLICT (rule_set_key, block_id) DO UPDATE');
    expect(postgres).toContain('::jsonb');

    const mysql = generateValidationSqlScript(doc, { dialect: 'mysql', mode: 'full' });
    expect(mysql).toContain('CREATE TABLE IF NOT EXISTS vr_compiled_rules');
    expect(mysql).toContain('ON DUPLICATE KEY UPDATE');

    // Stored Procedure / Function mode supporting 1, multiple, or all active rules
    const spSqlServer = generateValidationSqlScript(doc, { dialect: 'sqlserver', mode: 'sp' });
    expect(spSqlServer).toContain('CREATE OR ALTER PROCEDURE dbo.usp_GetValidationRules');
    expect(spSqlServer).toContain('STRING_SPLIT(@RuleSetKeys');
    expect(spSqlServer).toContain("EXEC dbo.usp_GetValidationRules @RuleSetKeys = 'o-brien-tax-rules'");

    const spPostgres = generateValidationSqlScript(doc, { dialect: 'postgresql', mode: 'sp' });
    expect(spPostgres).toContain('CREATE OR REPLACE FUNCTION fn_get_validation_rules');
    expect(spPostgres).toContain('ANY(p_rule_set_keys)');

    const spMysql = generateValidationSqlScript(doc, { dialect: 'mysql', mode: 'sp' });
    expect(spMysql).toContain('CREATE PROCEDURE sp_get_validation_rules');
    expect(spMysql).toContain('FIND_IN_SET(rs.rule_set_key');
  });

  it('injects ValidationRuleEngineService to enforce required/disabled/hidden rules on Angular FormGroup and generates exportable TS service code', () => {
    const service = TestBed.inject(ValidationRuleEngineService);
    const doc = structuredClone(BUILTIN_VALIDATION_PRESETS[0].doc);

    const form = new FormGroup({
      accountType: new FormControl('enterprise', { nonNullable: true }),
      billingCountry: new FormControl('DE', { nonNullable: true }),
      orderTotal: new FormControl(2500, { nonNullable: true }),
      taxExempt: new FormControl(false, { nonNullable: true }),
      vatNumber: new FormControl(''),
      poNumber: new FormControl('', Validators.minLength(3)),
      promoCode: new FormControl(''),
    });

    // Enterprise + DE + taxExempt=false -> vatNumber becomes dynamically required, promoCode hidden, poNumber enabled
    const r1 = service.applyToFormGroup(form, doc);
    expect(r1.requiredFields['vatNumber']).toBe(true);
    expect(form.get('vatNumber')!.invalid).toBe(true);
    expect(r1.hiddenFields['promoCode']).toBe(true);
    expect(form.get('poNumber')!.disabled).toBe(false);

    // Switch to personal + taxExempt=true -> vatNumber no longer required (valid empty), poNumber disabled
    form.patchValue({ accountType: 'personal', billingCountry: 'US', orderTotal: 100, taxExempt: true });
    const r2 = service.applyToFormGroup(form, doc);
    expect(r2.requiredFields['vatNumber']).toBe(false);
    expect(form.get('vatNumber')!.valid).toBe(true);
    expect(r2.disabledFields['poNumber']).toBe(true);
    expect(form.get('poNumber')!.disabled).toBe(true);

    // Verify self-contained downloadable Angular service output
    const tsCode = generateAngularRuleServiceCode(doc, { serviceName: 'OrderFormRuleService', includePresetRules: true });
    expect(tsCode).toContain("@Injectable({ providedIn: 'root' })");
    expect(tsCode).toContain('export class OrderFormRuleService');
    expect(tsCode).toContain('DEFAULT_VALIDATION_RULE_SET');
    expect(tsCode).toContain('applyToFormGroup(');
    expect(tsCode).toContain('watchFormGroup(');
    expect(tsCode).toContain("'setValue' | 'clearValue'");

    // Verify Account Current/Saving preset with setValue on taxExempt
    const acctDoc = structuredClone(BUILTIN_VALIDATION_PRESETS.find(p => p.id === 'account-tax-exempt')!.doc);
    const acctForm = new FormGroup({
      accountType: new FormControl('saving', { nonNullable: true }),
      billingCountry: new FormControl(''),
      orderTotal: new FormControl<number | string>(500),
      taxExempt: new FormControl(false, { nonNullable: true }),
    });
    const rAcct1 = service.applyToFormGroup(acctForm, acctDoc);
    expect(rAcct1.assignedValues['taxExempt']).toBe(true);
    expect(acctForm.get('taxExempt')!.value).toBe(true);
    expect(rAcct1.requiredFields['billingCountry']).toBe(false);

    // Switch accountType to 'current' & clear orderTotal -> billingCountry required & taxExempt no longer overridden
    acctForm.patchValue({ accountType: 'current', orderTotal: '', taxExempt: false });
    const rAcct2 = service.applyToFormGroup(acctForm, acctDoc);
    expect(rAcct2.requiredFields['billingCountry']).toBe(true);
    expect(acctForm.get('billingCountry')!.invalid).toBe(true);
    expect(rAcct2.assignedValues['taxExempt']).toBeUndefined();

    // Check effect_value appears in generated SQL & SP for setValue rules
    const acctSql = generateValidationSqlScript(acctDoc, { dialect: 'sqlserver', mode: 'full' });
    expect(acctSql).toContain('effect_value');
    expect(acctSql).toContain("'setValue'");
  });

  it('renders improved ValidationRulesTool UI with collapsible panels, SQL DB view, Angular service view, undo/redo, and live test', async () => {
    await TestBed.configureTestingModule({
      imports: [ValidationRulesTool],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(ValidationRulesTool);
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;

    expect(el.querySelectorAll('.sfp-row').length).toBeGreaterThanOrEqual(5);
    expect(el.querySelectorAll('.vr-node').length).toBeGreaterThanOrEqual(5);

    const initialNodes = comp.doc().nodes.length;
    comp.addBlock('condition', { fieldId: 'orderTotal' });
    fixture.detectChanges();
    expect(comp.doc().nodes.length).toBe(initialNodes + 1);
    expect(comp.canUndo()).toBe(true);

    comp.undo();
    fixture.detectChanges();
    expect(comp.doc().nodes.length).toBe(initialNodes);
    expect(comp.canRedo()).toBe(true);

    comp.redo();
    fixture.detectChanges();
    expect(comp.doc().nodes.length).toBe(initialNodes + 1);

    // Collapsible panels expand canvas room
    comp.fieldsCollapsed.set(true);
    comp.inspectorCollapsed.set(true);
    fixture.detectChanges();
    expect(el.querySelector('.vr-fields-card')).toBeNull();
    expect(el.querySelector('.vr-right-card')).toBeNull();
    comp.fieldsCollapsed.set(false);
    comp.inspectorCollapsed.set(false);

    // Table view
    comp.centerView.set('table');
    fixture.detectChanges();
    expect(el.querySelectorAll('.vr-table tbody tr').length).toBeGreaterThanOrEqual(3);

    // SQL DB view updates dynamically (Full & Stored Procedure)
    comp.centerView.set('sql');
    await waitForCodegen(fixture, comp);
    expect(comp.generatedSqlScript()).toContain('CREATE TABLE dbo.vr_rule_sets');
    comp.sqlMode.set('sp');
    await waitForCodegen(fixture, comp);
    expect(comp.generatedSqlScript()).toContain('CREATE OR ALTER PROCEDURE dbo.usp_GetValidationRules');

    // Angular Service view renders exportable class
    comp.centerView.set('angular');
    await waitForCodegen(fixture, comp);
    expect(comp.generatedAngularService()).toContain('export class DynamicValidationRuleService');

    // Live test updates evaluation
    comp.rightTab.set('test');
    const accountField = comp.doc().fields.find(f => f.id === 'accountType')!;
    comp.setTestValue(accountField, 'personal');
    fixture.detectChanges();
    expect(comp.evalResult().fieldStates['promoCode'].hidden).toBe(false);

    // Right-click Canvas context menu opens with block & view actions
    comp.centerView.set('canvas');
    fixture.detectChanges();
    const vp = el.querySelector('.vr-canvas-viewport') as HTMLElement;
    vp.dispatchEvent(new MouseEvent('contextmenu', { clientX: 250, clientY: 220, bubbles: true, cancelable: true }));
    expect(document.body.textContent).toContain('Add Condition Block Here');
    expect(document.body.textContent).toContain('Open SQL Schema & Upsert Query');

    // Right-click Block context menu opens block-specific actions
    const firstNodeEl = el.querySelector('.vr-node') as HTMLElement;
    firstNodeEl.dispatchEvent(new MouseEvent('contextmenu', { clientX: 260, clientY: 230, bubbles: true, cancelable: true }));
    expect(document.body.textContent).toContain('Duplicate Block');

    // Duplicate & disconnect helpers work cleanly
    const countBeforeDup = comp.doc().nodes.length;
    comp.duplicateNode(comp.doc().nodes[0].id);
    expect(comp.doc().nodes.length).toBe(countBeforeDup + 1);

    // Inline field update updates enum options cleanly
    const targetAccountField = comp.doc().fields.find(f => f.id === 'accountType')!;
    comp.updateField({
      ...targetAccountField,
      enumValues: ['current', 'saving', 'business'],
    });
    fixture.detectChanges();
    expect(comp.doc().fields.find(f => f.id === 'accountType')!.enumValues).toEqual(['current', 'saving', 'business']);
  });

  it('supports 1-click Quick Rule builder, plain-English parsing, inline table edits, rule cloning, auto-effect wiring & test scenarios', async () => {
    const presetDoc = BUILTIN_VALIDATION_PRESETS.find(p => p.id === 'account-tax-exempt')!.doc;
    const parsedReq = parseQuickRuleSentence('billingCountry is required when accountType is current', presetDoc.fields);
    expect(parsedReq.ok).toBe(true);
    expect(parsedReq.spec?.sourceFieldId).toBe('accountType');
    expect(parsedReq.spec?.targetFieldId).toBe('billingCountry');
    expect(parsedReq.spec?.effectType).toBe('required');
    expect(parsedReq.spec?.value).toBe('current');

    const parsedSet = parseQuickRuleSentence('orderTotal has value tax exempt if accountType is saving', presetDoc.fields);
    expect(parsedSet.ok).toBe(true);
    expect(parsedSet.spec?.effectType).toBe('setValue');
    expect(parsedSet.spec?.setValue).toBe('tax exempt');

    const added = createQuickRuleTriplet(structuredClone(presetDoc), parsedReq.spec!, (() => {
      let n = 1;
      return () => `q_${n++}`;
    })());
    expect(added.doc.nodes.length).toBe(presetDoc.nodes.length + 3);
    expect(added.doc.edges.length).toBe(presetDoc.edges.length + 2);

    const cloned = duplicateRuleChain(added.doc, added.ids.effectId, (() => {
      let n = 100;
      return () => `d_${n++}`;
    })());
    expect(cloned.doc.nodes.length).toBe(added.doc.nodes.length + 3);

    await TestBed.configureTestingModule({
      imports: [ValidationRulesTool],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(ValidationRulesTool);
    fixture.detectChanges();
    const comp = fixture.componentInstance;

    // Auto-inserts Effect when wiring Condition directly into Target
    const cond = comp.doc().nodes.find(n => n.kind === 'condition')!;
    const tgt = comp.doc().nodes.find(n => n.kind === 'target')!;
    const beforeNodes = comp.doc().nodes.length;
    comp.startWiring(cond.id, new MouseEvent('click'));
    comp.completeWiring(tgt.id, new MouseEvent('click'));
    expect(comp.doc().nodes.length).toBe(beforeNodes + 1);
    expect(comp.wireFeedback()).toContain('Auto-inserted a Required effect block');

    // Quick rule drawer UI builds from plain English
    comp.toggleQuickRuleBar();
    comp.quickEnglishText.set('billingCountry is required when accountType is enterprise');
    comp.buildFromEnglishSentence();
    expect(comp.doc().nodes.length).toBe(beforeNodes + 4);

    // Inline table condition update works cleanly
    const row = comp.tableRows().find(r => r.isSingleCondition && r.primaryConditionNodeId);
    expect(row).toBeTruthy();
    comp.updateConditionNodeById(row!.primaryConditionNodeId!, { value: 'personal' });
    expect(comp.doc().nodes.find(n => n.id === row!.primaryConditionNodeId)!.condition!.value).toBe('personal');

    // Saved test scenarios work in Live Test
    comp.rightTab.set('test');
    comp.newScenarioName.set('Enterprise Case');
    comp.saveCurrentScenario();
    expect(comp.savedScenarios().length).toBe(1);
    comp.resetTestValues();
    comp.applyScenario(comp.savedScenarios()[0].values);
    expect(comp.savedScenarios()[0].name).toBe('Enterprise Case');

    // Server & Spec tab renders backend validator & unit test suite
    comp.centerView.set('server');
    await waitForCodegen(fixture, comp);
    expect(comp.generatedServerOrSpecCode()).toContain('validate');
    comp.serverTarget.set('csharp');
    await waitForCodegen(fixture, comp);
    expect(comp.generatedServerOrSpecCode()).toContain('IValidatableObject');
    comp.serverTarget.set('spec');
    await waitForCodegen(fixture, comp);
    expect(comp.generatedServerOrSpecCode()).toContain("describe('");
  });

  it('supports cross-field comparison, min/max/pattern/customError validators, priority/mute, resetOnFalse & server/DB round-trip', () => {
    const engine = new ValidationRuleEngineService();
    const doc = structuredClone(BUILTIN_VALIDATION_PRESETS[0].doc);

    // Clear default rules to isolate cross-field + validator + priority/resetOnFalse checks
    doc.fields = [
      { id: 'startTotal', name: 'startTotal', label: 'Start Total', type: 'number', defaultValue: 100 },
      { id: 'endTotal', name: 'endTotal', label: 'End Total', type: 'number', defaultValue: 50 },
      { id: 'promoCode', name: 'promoCode', label: 'Promo Code', type: 'string', defaultValue: '' },
    ];
    doc.nodes = [
      { id: 'cf1', kind: 'condition', x: 20, y: 20, condition: { fieldId: 'endTotal', operator: 'lt', value: '', compareMode: 'field', compareFieldId: 'startTotal' } },
      { id: 'ef1', kind: 'effect', x: 300, y: 20, effect: { effectType: 'customError', message: 'End Total cannot be less than Start Total', enabled: true, priority: 200 } },
      { id: 'tg1', kind: 'target', x: 600, y: 20, target: { fieldId: 'endTotal' } },

      { id: 'cf2', kind: 'condition', x: 20, y: 180, condition: { fieldId: 'startTotal', operator: 'gte', value: '100' } },
      { id: 'ef2', kind: 'effect', x: 300, y: 180, effect: { effectType: 'min', setValue: '200', enabled: true, priority: 100 } },
      { id: 'ef3', kind: 'effect', x: 300, y: 300, effect: { effectType: 'setValue', setValue: 'VIP-AUTO', resetOnFalse: true, onlyIfEmpty: true, enabled: true, priority: 50 } },
      { id: 'tg2', kind: 'target', x: 600, y: 300, target: { fieldId: 'promoCode' } },
    ];
    doc.edges = [
      { id: 'x1', fromNodeId: 'cf1', toNodeId: 'ef1' },
      { id: 'x2', fromNodeId: 'ef1', toNodeId: 'tg1' },
      { id: 'x3', fromNodeId: 'cf2', toNodeId: 'ef2' },
      { id: 'x4', fromNodeId: 'ef2', toNodeId: 'tg1' },
      { id: 'x5', fromNodeId: 'cf2', toNodeId: 'ef3' },
      { id: 'x6', fromNodeId: 'ef3', toNodeId: 'tg2' },
    ];
    doc.testValues = { startTotal: 100, endTotal: 50, promoCode: '' };

    const evalRes = evaluateValidationRules(doc);
    expect(evalRes.fieldStates['endTotal'].customErrors).toContain('End Total cannot be less than Start Total');
    expect(evalRes.fieldStates['endTotal'].minValue).toBe(200);
    expect(evalRes.fieldStates['endTotal'].validationErrors.length).toBeGreaterThanOrEqual(2);
    expect(evalRes.fieldStates['promoCode'].assignedValue).toBe('VIP-AUTO');

    // Verify Mute toggles off customError
    doc.nodes[1].effect!.enabled = false;
    const mutedEval = evaluateValidationRules(doc);
    expect(mutedEval.fieldStates['endTotal'].customErrors.length).toBe(0);

    // Verify Reactive Form Validators + resetOnFalse restoration
    const form = new FormGroup({
      startTotal: new FormControl<number | string>(100),
      endTotal: new FormControl<number | string>(50),
      promoCode: new FormControl(''),
    });
    engine.applyToFormGroup(form, doc);
    expect(form.get('endTotal')!.invalid).toBe(true);
    expect(form.get('promoCode')!.value).toBe('VIP-AUTO');

    form.patchValue({ startTotal: 10, endTotal: 250 });
    engine.applyToFormGroup(form, doc);
    expect(form.get('endTotal')!.valid).toBe(true);
    expect(form.get('promoCode')!.value).toBe(''); // restored by resetOnFalse

    // Verify Server Validator & Spec exports + DB row import round-trip
    expect(generateServerValidatorCode(doc, { target: 'csharp', className: 'Invoice' })).toContain('public class InvoiceRequest');
    expect(generateServerValidatorCode(doc, { target: 'typescript', className: 'Invoice' })).toContain('validateInvoiceOnServer');
    expect(generateRuleSpecCode(doc, [{ name: 'Default', values: doc.testValues }])).toContain('evaluates saved scenario');

    const dbPayload = JSON.stringify({
      ruleSetName: 'From Stored Proc',
      rules: [
        { condition_field: 'accountType', operator: 'equals', compare_value: 'current', target_field: 'billingCountry', effect_type: 'required', enabled: true, priority: 150 },
      ],
    });
    const imp = importRulesFromDbOrJson(dbPayload);
    expect(imp.ok).toBe(true);
    expect(imp.doc!.name).toBe('From Stored Proc');
    expect(imp.doc!.nodes.length).toBe(3);
  });

  it('supports dynamic C# condition codegen, SQL metadata parity, rich .spec assertions, DDL import, FormArray rows & version diffing', async () => {
    const doc = structuredClone(BUILTIN_VALIDATION_PRESETS[0].doc);
    // Add cross-field + min + customError + scenario persistence
    doc.fields.push({ id: 'minOrder', name: 'minOrder', label: 'Min Order', type: 'number', defaultValue: 500 });
    doc.nodes.push(
      { id: 'c_cmp', kind: 'condition', x: 20, y: 700, condition: { fieldId: 'orderTotal', operator: 'lt', value: '', compareMode: 'field', compareFieldId: 'minOrder' } },
      { id: 'e_err', kind: 'effect', x: 300, y: 700, effect: { effectType: 'customError', setValue: 'Order below min', message: 'Order below min threshold', enabled: true, priority: 45, resetOnFalse: true } },
      { id: 'e_min', kind: 'effect', x: 300, y: 820, effect: { effectType: 'min', setValue: '100', enabled: false, priority: 80 } },
      { id: 't_ord', kind: 'target', x: 600, y: 700, target: { fieldId: 'orderTotal' } }
    );
    doc.edges.push(
      { id: 'ed_cmp1', fromNodeId: 'c_cmp', toNodeId: 'e_err' },
      { id: 'ed_cmp2', fromNodeId: 'e_err', toNodeId: 't_ord' },
      { id: 'ed_min1', fromNodeId: 'c_cmp', toNodeId: 'e_min' },
      { id: 'ed_min2', fromNodeId: 'e_min', toNodeId: 't_ord' }
    );
    doc.scenarios = [
      { id: 'sc_low', name: 'Below Min Order', values: { ...doc.testValues, orderTotal: 250, minOrder: 500 } },
    ];

    // 1. Dynamic C# validator emits real expressions + FluentValidation variant + muted rule comments
    const csCode = generateServerValidatorCode(doc, { target: 'csharp', className: 'OrderCheck', csharpStyle: 'fluent' });
    expect(csCode).toContain('CompareDec(dto.OrderTotal, dto.MinOrder) < 0');
    expect(csCode).toContain('Order below min threshold');
    expect(csCode).toContain('// [MUTED Prio 80]');
    expect(csCode).toContain('public class OrderCheckFluentValidator');

    // 2. SQL parity for compare_mode, compare_field_id, priority, is_enabled, scenarios_json, effect_value on customError/min
    const sqlFull = generateValidationSqlScript(doc, { dialect: 'sqlserver', mode: 'full' });
    expect(sqlFull).toContain('compare_mode');
    expect(sqlFull).toContain('compare_field_id');
    expect(sqlFull).toContain('is_enabled');
    expect(sqlFull).toContain('scenarios_json');
    expect(sqlFull).toContain("'Order below min'");
    expect(sqlFull).toContain('45, 1'); // priority 45, is_active = 1
    expect(sqlFull).toContain('80, 0'); // muted min rule is_active = 0

    // 3. Rich .spec.ts output includes hiddenFields, requiredFields & custom error assertions
    const specOut = generateRuleSpecCode(doc, doc.scenarios);
    expect(specOut).toContain("expect(res.requiredFields[\"vatNumber\"]).toBe(true)");
    expect(specOut).toContain("expect(res.hiddenFields[\"promoCode\"]).toBe(true)");
    expect(specOut).toContain("errors?.['validationRuleError']");

    // 4. JSON round-trip preserves scenarios & SQL DDL import parses table columns cleanly
    const reparsed = parseValidationDoc(serializeValidationDoc(doc));
    expect(reparsed.scenarios?.length).toBe(1);
    expect(reparsed.nodes.find(n => n.id === 'c_cmp')?.condition?.compareFieldId).toBe('minOrder');
    expect(reparsed.nodes.find(n => n.id === 'e_err')?.effect?.priority).toBe(45);
    expect(reparsed.nodes.find(n => n.id === 'e_min')?.effect?.enabled).toBe(false);

    const ddlImported = importFieldsFromDdlOrJson(`
      CREATE TABLE dbo.Invoices (
        invoiceNumber NVARCHAR(50) NOT NULL,
        totalAmount DECIMAL(12,2) NOT NULL,
        isRush BIT DEFAULT 'false',
        issueDate DATE NULL
      );
    `);
    expect(ddlImported.sourceKind).toBe('sql-ddl');
    expect(ddlImported.fields.find(f => f.id === 'invoiceNumber')?.required).toBe(true);
    expect(ddlImported.fields.find(f => f.id === 'totalAmount')?.type).toBe('number');
    expect(ddlImported.fields.find(f => f.id === 'isRush')?.type).toBe('boolean');
    expect(ddlImported.fields.find(f => f.id === 'issueDate')?.type).toBe('date');

    // 5. FormArray wildcard row evaluation & FormGroup enforcement
    const engine = new ValidationRuleEngineService();
    const arrDoc: typeof doc = {
      version: 1,
      name: 'Line Item Rules',
      fields: [
        { id: 'items[*].qty', name: 'items[*].qty', label: 'Qty', type: 'number', defaultValue: 1 },
        { id: 'items[*].discountCode', name: 'items[*].discountCode', label: 'Discount Code', type: 'string', defaultValue: '' },
      ],
      nodes: [
        { id: 'ac', kind: 'condition', x: 20, y: 20, condition: { fieldId: 'items[*].qty', operator: 'gte', value: '10' } },
        { id: 'ae', kind: 'effect', x: 300, y: 20, effect: { effectType: 'required', enabled: true, priority: 100 } },
        { id: 'at', kind: 'target', x: 600, y: 20, target: { fieldId: 'items[*].discountCode' } },
      ],
      edges: [
        { id: 'a1', fromNodeId: 'ac', toNodeId: 'ae' },
        { id: 'a2', fromNodeId: 'ae', toNodeId: 'at' },
      ],
      testValues: {},
    };
    const arrForm = new FormGroup({
      items: new FormArray([
        new FormGroup({ qty: new FormControl(12), discountCode: new FormControl('') }),
        new FormGroup({ qty: new FormControl(2), discountCode: new FormControl('') }),
      ]),
    });
    const arrRes = engine.applyToFormGroup(arrForm, arrDoc);
    expect(arrRes.arrayRowStates?.['items']?.[0]?.['items[*].discountCode']?.required).toBe(true);
    expect(arrRes.arrayRowStates?.['items']?.[1]?.['items[*].discountCode']?.required).toBe(false);
    expect((arrForm.get('items') as FormArray).at(0).get('discountCode')!.invalid).toBe(true);
    expect((arrForm.get('items') as FormArray).at(1).get('discountCode')!.valid).toBe(true);

    // 6. Rule version diff flags newly added tightening rule as breaking
    const v1 = structuredClone(BUILTIN_VALIDATION_PRESETS[0].doc);
    const diff = diffValidationRuleDocs(v1, doc);
    expect(diff.breakingCount).toBeGreaterThanOrEqual(1);
    expect(diff.items.some(i => i.severity === 'breaking' && i.target === 'orderTotal')).toBe(true);

    // 7. Canvas renders priority/mute badges & click toggles mute
    await TestBed.configureTestingModule({
      imports: [ValidationRulesTool],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(ValidationRulesTool);
    fixture.detectChanges();
    const comp = fixture.componentInstance;
    const el = fixture.nativeElement as HTMLElement;
    const prioChip = el.querySelector('.vr-node-prio-chip') as HTMLButtonElement;
    expect(prioChip).toBeTruthy();
    prioChip.click();
    fixture.detectChanges();
    expect(el.querySelectorAll('.vr-node.state-muted').length).toBeGreaterThanOrEqual(1);

    // 8. Compound AND/OR plain-English Quick Rule parsing wires Group + multiple Conditions
    const acctFields = BUILTIN_VALIDATION_PRESETS.find(p => p.id === 'account-tax-exempt')!.doc.fields;
    const compoundParsed = parseQuickRuleSentence(
      'taxExempt has value true when accountType is saving and orderTotal is not empty',
      acctFields
    );
    expect(compoundParsed.ok).toBe(true);
    expect(compoundParsed.spec?.additionalConditions?.length).toBe(1);
    expect(compoundParsed.spec?.combinator).toBe('AND');
    const compoundDoc = createQuickRuleTriplet(structuredClone(doc), compoundParsed.spec!, (() => {
      let n = 1;
      return () => `cmp_${n++}`;
    })());
    expect(compoundDoc.ids.groupId).toBeTruthy();

    // 9. Self-contained TypeScript server validator & Postgres DB graph import round-trip
    const tsServer = generateServerValidatorCode(doc, { target: 'typescript', className: 'OrderCheck' });
    expect(tsServer).not.toContain('./validation-rules.util');
    expect(tsServer).toContain('export function validateOrderCheckOnServer');

    const pgGraphPayload = JSON.stringify([
      {
        rule_set_key: 'demo-rules',
        name: 'Postgres Graph Set',
        schema_fields_json: doc.fields,
        blocks: doc.nodes.map(n => ({
          id: n.id,
          kind: n.kind,
          fieldId: n.condition?.fieldId ?? n.target?.fieldId,
          operator: n.condition?.operator,
          value: n.condition?.value,
          compareMode: n.condition?.compareMode,
          compareFieldId: n.condition?.compareFieldId,
          combinator: n.group?.combinator,
          negate: n.group?.negate,
          effectType: n.effect?.effectType,
          setValue: n.effect?.setValue,
          message: n.effect?.message,
          enabled: n.effect?.enabled,
          priority: n.effect?.priority,
          x: n.x,
          y: n.y,
        })),
        edges: doc.edges,
      },
    ]);
    const pgRestored = importRulesFromDbOrJson(pgGraphPayload);
    expect(pgRestored.ok).toBe(true);
    expect(pgRestored.doc!.nodes.some(n => n.kind === 'group')).toBe(true);
    expect(pgRestored.doc!.nodes.find(n => n.id === 'e_min')?.effect?.enabled).toBe(false);

    // 10. Showcase preset loads FormArray Live Test rows & computes form validity summary
    comp.loadPreset('order-line-items');
    fixture.detectChanges();
    expect(comp.arrayFieldGroups().length).toBe(1);
    expect(comp.getArrayTestRows('items').length).toBe(2);
    expect(comp.liveValidationSummary().valid).toBe(false);
    expect(comp.selectedChainIds().nodes.size).toBeGreaterThanOrEqual(2);
  });

  it('imports fields across TypeScript, C#, Java, Go, Python, GraphQL, Prisma, Zod, YAML, OpenAPI, CSV, and plain lists', async () => {
    // 1. User-reported TypeScript interface Root
    const tsSingle = importFieldsFromDdlOrJson(`
export interface Root {
  orderId: string;
  customerName: string;
  isPaid: boolean;
  totalAmount: number;
  items: ItemsItem[];
}
    `);
    expect(tsSingle.sourceKind).toBe('typescript');
    expect(tsSingle.fields.map(f => [f.id, f.type])).toEqual([
      ['orderId', 'string'],
      ['customerName', 'string'],
      ['isPaid', 'boolean'],
      ['totalAmount', 'number'],
      ['items', 'array'],
    ]);

    // 2. Multi-interface TypeScript with nested object + array element flattening + union enum + optional
    const tsNested = importFieldsFromDdlOrJson(`
export interface Root {
  orderId: string;
  status: 'draft' | 'paid' | 'shipped';
  notes?: string;
  shipping: Address;
  items: ItemsItem[];
}
export interface Address {
  city: string;
  zip: string;
}
export interface ItemsItem {
  sku: string;
  qty: number;
}
    `);
    expect(tsNested.sourceKind).toBe('typescript');
    expect(tsNested.fields.find(f => f.id === 'status')?.enumValues).toEqual(['draft', 'paid', 'shipped']);
    expect(tsNested.fields.find(f => f.id === 'notes')?.required).toBe(false);
    expect(tsNested.fields.some(f => f.id === 'shipping.city')).toBe(true);
    expect(tsNested.fields.some(f => f.id === 'items[*].sku')).toBe(true);
    expect(tsNested.fields.find(f => f.id === 'items[*].qty')?.type).toBe('number');

    // 3. C# class + DataAnnotations + enum + positional record
    const csharpRes = importFieldsFromDdlOrJson(`
public enum OrderTier { Standard, Enterprise }
public class OrderRequest {
  [Required] public string OrderId { get; set; }
  [EmailAddress] public string? CustomerEmail { get; set; }
  public bool IsPaid { get; set; }
  public decimal TotalAmount { get; set; }
  public OrderTier Tier { get; set; }
  public List<OrderLine> Items { get; set; }
}
public record OrderLine(string Sku, int Qty);
    `);
    expect(csharpRes.sourceKind).toBe('csharp');
    expect(csharpRes.fields.find(f => f.id === 'CustomerEmail')?.format).toBe('email');
    expect(csharpRes.fields.find(f => f.id === 'IsPaid')?.type).toBe('boolean');
    expect(csharpRes.fields.find(f => f.id === 'TotalAmount')?.type).toBe('number');
    expect(csharpRes.fields.find(f => f.id === 'Tier')?.enumValues).toEqual(['Standard', 'Enterprise']);
    expect(csharpRes.fields.find(f => f.id === 'Items[*].Qty')?.type).toBe('integer');

    // 4. Java class + Bean Validation + Java record
    const javaRes = importFieldsFromDdlOrJson(`
import java.math.BigDecimal;
import java.util.List;
public class RootOrder {
  @NotBlank private String orderId;
  @Email private String customerEmail;
  private boolean isPaid;
  private BigDecimal totalAmount;
  private List<String> tags;
}
    `);
    expect(javaRes.sourceKind).toBe('java');
    expect(javaRes.fields.map(f => [f.id, f.type])).toEqual([
      ['orderId', 'string'],
      ['customerEmail', 'string'],
      ['isPaid', 'boolean'],
      ['totalAmount', 'number'],
      ['tags', 'array'],
    ]);
    expect(javaRes.fields.find(f => f.id === 'customerEmail')?.format).toBe('email');

    // 5. Go struct, Python Pydantic, GraphQL SDL, Prisma, Zod, YAML, CSV, plain list
    expect(importFieldsFromDdlOrJson(`type Order struct {\n  OrderId string \`json:"orderId"\`\n  Total float64 \`json:"total"\`\n  Paid bool \`json:"paid"\`\n  Items []Item \`json:"items"\`\n}`).sourceKind).toBe('go');
    expect(importFieldsFromDdlOrJson(`class Order(BaseModel):\n    order_id: str\n    total: float\n    is_paid: bool\n    count: int = 1`).sourceKind).toBe('python');
    expect(importFieldsFromDdlOrJson(`enum Status { OPEN PAID }\ntype Order {\n  id: ID!\n  total: Float!\n  status: Status\n}`).sourceKind).toBe('graphql');
    expect(importFieldsFromDdlOrJson(`model Order {\n  id Int @id @default(autoincrement())\n  email String\n  total Decimal\n  paid Boolean\n}`).sourceKind).toBe('prisma');
    expect(importFieldsFromDdlOrJson(`const Order = z.object({ orderId: z.string(), total: z.number(), paid: z.boolean().optional(), role: z.enum(['a','b']) });`).sourceKind).toBe('zod');
    expect(importFieldsFromDdlOrJson(`orderId: ORD-1\ntotal: 49.5\nisPaid: true`).sourceKind).toBe('yaml');
    expect(importFieldsFromDdlOrJson(`orderId,customerName,isPaid,totalAmount\nORD-1,Alice,true,99.5`).sourceKind).toBe('csv');
    expect(importFieldsFromDdlOrJson(`orderId: string\nisPaid?: boolean`).sourceKind).toBe('field-list');

    // 6. Component UI applyFieldsJsonImport loads TypeScript fields cleanly
    await TestBed.configureTestingModule({
      imports: [ValidationRulesTool],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(ValidationRulesTool);
    const comp = fixture.componentInstance;
    comp.openIoDrawer('import-fields');
    comp.importText.set(`export interface Root {\n  orderId: string;\n  totalAmount: number;\n  isPaid: boolean;\n}`);
    await comp.previewImport();
    await comp.applyFieldsJsonImport();
    fixture.detectChanges();
    expect(comp.importError()).toBe('');
    expect(comp.copyNote()).toContain('TypeScript field(s)');
    expect(comp.doc().fields.map(f => f.id)).toEqual(['orderId', 'totalAmount', 'isPaid']);
    expect(comp.doc().nodes).toEqual([]);
    expect(comp.doc().edges).toEqual([]);
    expect(comp.doc().testValues).toEqual({ orderId: '', totalAmount: 0, isPaid: false });

    // 7. Partial schema re-import preserves overlapping rules & flags unmapped fields instead of wiping
    comp.loadPreset('account-tax-exempt');
    fixture.detectChanges();
    const ruleCountBefore = comp.doc().nodes.length;
    comp.openIoDrawer('import-fields');
    comp.importText.set(`export interface PartialAccount {\n  accountType: 'current' | 'saving';\n  orderTotal: number;\n  taxExempt: boolean;\n}`);
    await comp.previewImport();
    await comp.applyFieldsJsonImport();
    fixture.detectChanges();
    expect(comp.doc().nodes.length).toBe(ruleCountBefore);
    expect(comp.diagnostics().some(d => d.kind === 'unmapped-field' && d.fieldIds.includes('billingCountry'))).toBe(true);

    // 8. Extended plain-English Quick Rule parsing + SQL/TS/C# export parity
    const extFields = [
      { id: 'promoCode', name: 'promoCode', label: 'Promo Code', type: 'string' as const },
      { id: 'score', name: 'score', label: 'Score', type: 'integer' as const },
    ];
    const parsedBetween = parseQuickRuleSentence('promoCode is read-only when score between 10 and 20', extFields);
    expect(parsedBetween.ok).toBe(true);
    expect(parsedBetween.spec?.operator).toBe('between');
    expect(parsedBetween.spec?.value).toBe('10..20');
    expect(parsedBetween.spec?.effectType).toBe('readonly');

    const sqlWithElse = generateValidationSqlScript(comp.doc(), { dialect: 'postgresql', mode: 'full' });
    expect(sqlWithElse).toContain('else_effect_type');
    const tsServerOut = generateServerValidatorCode(comp.doc(), { target: 'typescript', className: 'PartialAcct' });
    expect(tsServerOut).toContain('readonlyFields');
    expect(tsServerOut).toContain('parseServerArrayPath');

    // 9. Easy rule design UI: pattern templates, multi-condition Quick Rule + Else, Table +Cond/+Row, inline group toggle, Focus/Search, Live Test click-to-rule & 1-click Audit fixes
    comp.loadPreset('enterprise-checkout');
    fixture.detectChanges();
    const beforePatCount = comp.doc().nodes.length;
    comp.insertRulePattern('show-hide-else');
    fixture.detectChanges();
    expect(comp.doc().nodes.length).toBe(beforePatCount + 3);

    // Multi-condition Quick Rule with Else branch
    comp.toggleQuickRuleBar();
    comp.addQuickExtraCondition();
    comp.quickCombinator.set('OR');
    comp.quickElseEffectType.set('hidden');
    comp.addQuickRule();
    fixture.detectChanges();
    expect(comp.doc().nodes.some(n => n.kind === 'group' && n.group?.combinator === 'OR')).toBe(true);
    expect(comp.doc().nodes.some(n => n.kind === 'effect' && n.effect?.elseEffectType === 'hidden')).toBe(true);

    // Table View: + New Rule Row and + Cond wraps single condition in AND group
    comp.centerView.set('table');
    fixture.detectChanges();
    const rowsBefore = comp.tableRows().length;
    comp.addDefaultTableRule();
    fixture.detectChanges();
    expect(comp.tableRows().length).toBe(rowsBefore + 1);
    const singleRow = comp.tableRows().find(r => r.isSingleCondition)!;
    comp.addConditionToRule(singleRow.effectNodeId);
    fixture.detectChanges();
    expect(comp.tableRows().find(r => r.effectNodeId === singleRow.effectNodeId)?.isSingleCondition).toBe(false);

    // Canvas: inline group toggle, Focus Chain & Search match dimming
    comp.centerView.set('canvas');
    fixture.detectChanges();
    const grpNode = comp.doc().nodes.find(n => n.kind === 'group')!;
    const origComb = grpNode.group!.combinator;
    comp.toggleGroupCombinatorInline(grpNode.id, new MouseEvent('click'));
    expect(comp.doc().nodes.find(n => n.id === grpNode.id)!.group!.combinator).not.toBe(origComb);
    comp.toggleGroupNegateInline(grpNode.id, new MouseEvent('click'));
    expect(comp.doc().nodes.find(n => n.id === grpNode.id)!.group!.negate).toBe(true);

    comp.focusChainOnly.set(true);
    comp.canvasSearch.set('vat');
    fixture.detectChanges();
    const el = fixture.nativeElement as HTMLElement;
    expect(comp.searchMatchNodeIds()?.size).toBeGreaterThan(0);
    expect(el.querySelectorAll('.vr-node.dimmed').length).toBeGreaterThan(0);
    comp.focusChainOnly.set(false);
    comp.canvasSearch.set('');

    // Live Test click-to-rule & + Rule shortcut
    comp.focusRuleForTargetField('vatNumber', 'required');
    expect(comp.selectedNode()?.kind).toBe('effect');
    comp.openQuickRuleForField('poNumber');
    expect(comp.quickRuleOpen()).toBe(true);
    expect(comp.quickTargetFieldId()).toBe('poNumber');

    // Audit 1-click fixes: mute conflicting & remap unmapped field
    comp.loadPreset('conflict-cycle-demo');
    fixture.detectChanges();
    const conflictDiag = comp.diagnostics().find(d => d.kind === 'contradiction')!;
    expect(conflictDiag).toBeTruthy();
    comp.muteConflictingEffect(conflictDiag);
    fixture.detectChanges();
    expect(comp.diagnostics().some(d => d.kind === 'contradiction' && d.severity === 'error')).toBe(false);

    comp.openIoDrawer('import-fields');
    comp.importText.set(`export interface PartialDemo {\n  employmentType: string;\n  requiresSecurityReview: boolean;\n}`);
    await comp.previewImport();
    await comp.applyFieldsJsonImport();
    fixture.detectChanges();
    expect(comp.diagnostics().some(d => d.kind === 'unmapped-field' && d.fieldIds.includes('agencyName'))).toBe(true);
    comp.remapMissingField('agencyName', 'employmentType');
    fixture.detectChanges();
    expect(comp.diagnostics().some(d => d.kind === 'unmapped-field' && d.fieldIds.includes('agencyName'))).toBe(false);
  });

  it('toggles field required on 1 click, sorts Schema Fields, keeps condition operator gt selected, supports canvas compare-to-field, and provides search+sort field pickers', async () => {
    await TestBed.configureTestingModule({
      imports: [ValidationRulesTool],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(ValidationRulesTool);
    const comp = fixture.componentInstance;
    comp.loadPreset('enterprise-checkout');
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;

    // 1. Schema Fields: single clickable Required pill (highlighted when required, unhighlighted on click) & sort options
    const orderTotalToggle = hostEl.querySelector('button[aria-label="Toggle required for orderTotal"]') as HTMLButtonElement;
    expect(orderTotalToggle).toBeTruthy();
    expect(orderTotalToggle.textContent?.trim()).toBe('Required');
    expect(orderTotalToggle.classList.contains('req')).toBe(false);
    expect(comp.doc().fields.find(f => f.id === 'orderTotal')?.required).toBeFalsy();
    orderTotalToggle.click();
    fixture.detectChanges();
    expect(comp.doc().fields.find(f => f.id === 'orderTotal')?.required).toBe(true);
    expect(orderTotalToggle.classList.contains('req')).toBe(true);
    orderTotalToggle.click();
    fixture.detectChanges();
    expect(comp.doc().fields.find(f => f.id === 'orderTotal')?.required).toBe(false);
    expect(orderTotalToggle.classList.contains('req')).toBe(false);

    const sortSel = hostEl.querySelector('.sfp-sort-select') as HTMLSelectElement;
    sortSel.value = 'asc';
    sortSel.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    const sortedNames = Array.from(hostEl.querySelectorAll('.sfp-name')).map(el => el.textContent?.replace('*', '').trim() ?? '');
    expect(sortedNames[0]).toBe('accountType');

    // 2. Conditional block preserves previously selected "greater than" (gt) across deselect/reselect
    const numCond = comp.doc().nodes.find(n => n.kind === 'condition' && n.condition?.fieldId === 'orderTotal')!;
    expect(numCond).toBeTruthy();
    comp.selectNode(numCond.id);
    comp.updateConditionNodeById(numCond.id, { operator: 'gt', value: '500' });
    fixture.detectChanges();

    // Deselect by selecting another node, then re-select the condition node to remount inline editor
    const otherNode = comp.doc().nodes.find(n => n.id !== numCond.id)!;
    comp.selectNode(otherNode.id);
    fixture.detectChanges();
    comp.selectNode(numCond.id);
    fixture.detectChanges();

    const inlineOpSelect = hostEl.querySelector('select[aria-label="Quick edit condition operator"]') as HTMLSelectElement;
    expect(inlineOpSelect).toBeTruthy();
    expect(inlineOpSelect.value).toBe('gt');

    const inspectorOpSelect = hostEl.querySelector('.vr-inspector-box select') as HTMLSelectElement;
    expect(inspectorOpSelect).toBeTruthy();
    expect(inspectorOpSelect.value).toBe('gt');

    // 3. Conditional block on Canvas has Compare to Other Field toggle & picker
    const inlineFieldBtn = Array.from(hostEl.querySelectorAll('.vr-node-cmp-toggle button')).find(
      b => b.textContent?.trim() === 'Field'
    ) as HTMLButtonElement;
    expect(inlineFieldBtn).toBeTruthy();
    inlineFieldBtn.click();
    fixture.detectChanges();
    const updatedCond = comp.doc().nodes.find(n => n.id === numCond.id)!.condition!;
    expect(updatedCond.compareMode).toBe('field');
    expect(updatedCond.compareFieldId).toBeTruthy();
    expect(updatedCond.compareFieldId).not.toBe('orderTotal');
    expect(hostEl.querySelector('app-field-select[ariaLabel="Condition compare target field"]')).toBeTruthy();

    // 4. Searchable & sortable FieldSelectComponent opens overlay, filters, sorts, and selects field
    const compareTrigger = hostEl.querySelector('app-field-select[ariaLabel="Condition compare target field"] .vr-fs-trigger') as HTMLButtonElement;
    compareTrigger.click();
    fixture.detectChanges();

    const searchInput = document.body.querySelector('.vr-fs-menu .vr-fs-search') as HTMLInputElement;
    expect(searchInput).toBeTruthy();
    searchInput.value = 'vat';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    const options = Array.from(document.body.querySelectorAll('.vr-fs-menu .vr-fs-opt')) as HTMLButtonElement[];
    expect(options.length).toBe(1);
    options[0].click();
    fixture.detectChanges();
    expect(comp.doc().nodes.find(n => n.id === numCond.id)!.condition!.compareFieldId).toBe('vatNumber');

    // 5. Priority allows 0 cleanly without resetting to 100
    const effNode = comp.doc().nodes.find(n => n.kind === 'effect')!;
    comp.updateEffectPriority(effNode.id, '0');
    expect(comp.doc().nodes.find(n => n.id === effNode.id)!.effect!.priority).toBe(0);
  });

  async function createToolFixture(): Promise<{
    fixture: ComponentFixture<ValidationRulesTool>;
    comp: ValidationRulesTool;
    hostEl: HTMLElement;
  }> {
    await TestBed.configureTestingModule({
      imports: [ValidationRulesTool],
      providers: [provideRouter([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(ValidationRulesTool);
    const comp = fixture.componentInstance;
    comp.loadPreset('enterprise-checkout');
    fixture.detectChanges();
    await fixture.whenStable();
    return { fixture, comp, hostEl: fixture.nativeElement as HTMLElement };
  }

  it('P1-02: does not hijack Ctrl+F, Cmd+F, or Alt+F and still toggles fullscreen on bare f / Esc', async () => {
    const { fixture, comp } = await createToolFixture();
    expect(comp.isFullscreen()).toBe(false);

    for (const init of [
      { key: 'f', ctrlKey: true },
      { key: 'f', metaKey: true },
      { key: 'f', altKey: true },
    ]) {
      window.dispatchEvent(new KeyboardEvent('keydown', { ...init, bubbles: true, cancelable: true }));
      fixture.detectChanges();
      expect(comp.isFullscreen()).toBe(false);
    }

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(comp.isFullscreen()).toBe(true);

    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(comp.isFullscreen()).toBe(false);
  });

  it('P1-03: scopes Delete and Backspace node removal strictly to focus inside .vr-canvas-viewport', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();
    const initialCount = comp.doc().nodes.length;
    const firstNode = comp.doc().nodes[0];
    comp.selectNode(firstNode.id);
    fixture.detectChanges();

    const outsideBtn = hostEl.querySelector('button[aria-label="Undo"]') as HTMLButtonElement;
    expect(outsideBtn).toBeTruthy();
    outsideBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }));
    outsideBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(comp.doc().nodes.length).toBe(initialCount);

    const viewport = hostEl.querySelector('.vr-canvas-viewport') as HTMLElement;
    expect(viewport).toBeTruthy();
    viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(comp.doc().nodes.length).toBe(initialCount - 1);
  });

  it('P1-04: traps Tab focus inside pendingDelete alertdialog and restores focus to trigger on Escape', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();
    comp.centerView.set('table');
    fixture.detectChanges();

    const effectNode = comp.doc().nodes.find(n => n.kind === 'effect')!;
    const deleteBtns = Array.from(hostEl.querySelectorAll('.vr-table button')).filter(
      b => b.textContent?.trim() === 'Delete'
    ) as HTMLButtonElement[];
    expect(deleteBtns.length).toBeGreaterThan(0);
    const triggerBtn = deleteBtns[0];
    triggerBtn.focus();
    expect(document.activeElement).toBe(triggerBtn);

    comp.requestDeleteRule(effectNode.id);
    fixture.detectChanges();
    await fixture.whenStable();

    const dialog = hostEl.querySelector('.vr-confirm-dialog[role="alertdialog"][aria-modal="true"]') as HTMLElement;
    expect(dialog).toBeTruthy();
    expect(dialog.contains(document.activeElement)).toBe(true);

    const dialogBtns = Array.from(dialog.querySelectorAll('button')) as HTMLButtonElement[];
    expect(dialogBtns.length).toBe(2);

    // Shift+Tab from first wraps to last
    dialogBtns[0].focus();
    const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true });
    dialogBtns[0].dispatchEvent(shiftTab);
    expect(shiftTab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(dialogBtns[1]);

    // Tab from last wraps to first
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    dialogBtns[1].dispatchEvent(tab);
    expect(tab.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(dialogBtns[0]);

    // Escape closes and restores focus to trigger button
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(comp.pendingDelete()).toBeNull();
    expect(document.activeElement).toBe(triggerBtn);
  });

  it('P1-05: makes canvas .vr-node blocks focusable/selectable via keyboard and anchors Shift+F10 context menu to node rect', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();
    const nodeEls = Array.from(hostEl.querySelectorAll('.vr-node')) as HTMLElement[];
    expect(nodeEls.length).toBeGreaterThanOrEqual(2);

    for (const el of nodeEls) {
      expect(el.getAttribute('tabindex')).toBe('0');
      expect(el.getAttribute('role')).toBe('group');
      expect((el.getAttribute('aria-label') ?? '').trim().length).toBeGreaterThan(0);
      expect((el.getAttribute('data-node-id') ?? '').trim().length).toBeGreaterThan(0);
    }

    const secondEl = nodeEls[1];
    const secondId = secondEl.getAttribute('data-node-id')!;
    secondEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(comp.selectedNodeId()).toBe(secondId);

    if (nodeEls.length > 2) {
      const thirdEl = nodeEls[2];
      const thirdId = thirdEl.getAttribute('data-node-id')!;
      thirdEl.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
      fixture.detectChanges();
      expect(comp.selectedNodeId()).toBe(thirdId);
    }

    const activeEl = hostEl.querySelector(`.vr-node[data-node-id="${comp.selectedNodeId()}"]`) as HTMLElement;
    const origRect = activeEl.getBoundingClientRect;
    activeEl.getBoundingClientRect = () =>
      ({ left: 150, top: 220, right: 390, bottom: 320, width: 240, height: 100, x: 150, y: 220, toJSON: () => ({}) }) as DOMRect;
    try {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true }));
      fixture.detectChanges();
      const menuEl = document.body.querySelector('.app-ctx-menu') as HTMLElement | null;
      expect(menuEl).toBeTruthy();
      const leftPx = parseFloat(menuEl!.style.left);
      const topPx = parseFloat(menuEl!.style.top);
      expect(leftPx).not.toBe(420);
      expect(topPx).not.toBe(280);
      expect(Math.abs(leftPx - 166)).toBeLessThanOrEqual(4);
      expect(Math.abs(topPx - 236)).toBeLessThanOrEqual(4);
    } finally {
      activeEl.getBoundingClientRect = origRect;
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    }
  });

  it('P1-06 & P2-10: FieldSelectComponent implements valid ARIA combobox/listbox hierarchy, keyboard nav, sort aria-pressed, empty state sibling, and focus return', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();
    comp.rightTab.set('inspector');
    const condNode = comp.doc().nodes.find(n => n.kind === 'condition')!;
    comp.selectNode(condNode.id);
    fixture.detectChanges();

    const trigger = hostEl.querySelector('app-field-select .vr-fs-trigger') as HTMLButtonElement;
    expect(trigger).toBeTruthy();
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');

    trigger.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const menu = document.body.querySelector('.vr-fs-menu') as HTMLElement;
    const listbox = document.body.querySelector('.vr-fs-list') as HTMLElement;
    const searchInput = document.body.querySelector('.vr-fs-search') as HTMLInputElement;
    expect(menu).toBeTruthy();
    expect(menu.getAttribute('role')).not.toBe('listbox');
    expect(listbox.getAttribute('role')).toBe('listbox');
    expect(listbox.id).toBeTruthy();
    expect(trigger.getAttribute('aria-controls')).toBe(listbox.id);

    expect(searchInput.getAttribute('role')).toBe('combobox');
    expect(searchInput.getAttribute('aria-autocomplete')).toBe('list');
    expect(searchInput.getAttribute('aria-controls')).toBe(listbox.id);

    const optEls = Array.from(listbox.querySelectorAll('button')) as HTMLButtonElement[];
    expect(optEls.length).toBeGreaterThan(1);
    const optIds = new Set(optEls.map(o => o.id));
    expect(optIds.size).toBe(optEls.length);
    for (const child of Array.from(listbox.children)) {
      expect(child.getAttribute('role')).toBe('option');
    }

    // Keyboard nav: End -> Home -> ArrowDown -> ArrowUp
    searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(searchInput.getAttribute('aria-activedescendant')).toBe(optEls[optEls.length - 1].id);

    searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(searchInput.getAttribute('aria-activedescendant')).toBe(optEls[0].id);

    searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(searchInput.getAttribute('aria-activedescendant')).toBe(optEls[1].id);

    searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(searchInput.getAttribute('aria-activedescendant')).toBe(optEls[0].id);

    // Sort buttons expose aria-pressed
    const sortBtns = Array.from(menu.querySelectorAll('.vr-fs-sort-btn')) as HTMLButtonElement[];
    expect(sortBtns.map(b => b.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false', 'false']);
    sortBtns[1].click();
    fixture.detectChanges();
    expect(sortBtns.map(b => b.getAttribute('aria-pressed'))).toEqual(['false', 'true', 'false', 'false']);

    // Empty state is a role="status" sibling outside role="listbox" with working Clear search
    searchInput.value = '___no_such_field_xyz___';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(listbox.children.length).toBe(0);
    expect(listbox.querySelector('.vr-fs-empty')).toBeNull();
    const emptyEl = menu.querySelector('.vr-fs-empty[role="status"]') as HTMLElement;
    expect(emptyEl).toBeTruthy();
    const clearBtn = emptyEl.querySelector('button') as HTMLButtonElement;
    expect(clearBtn).toBeTruthy();
    clearBtn.click();
    fixture.detectChanges();
    expect(menu.querySelector('.vr-fs-empty')).toBeNull();
    expect(listbox.children.length).toBeGreaterThan(0);

    // Pick via Enter restores focus to trigger
    searchInput.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(document.activeElement).toBe(trigger);
  });

  it('P2-03 & P1-07: uses colspan="8" on table empty row and labels every Live Test FormArray control', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();

    // P2-03: table empty state colspan="8"
    comp.centerView.set('table');
    comp.tableSearch.set('__no_match_zz__');
    fixture.detectChanges();
    const emptyTd = hostEl.querySelector('.vr-empty-td') as HTMLTableCellElement;
    expect(emptyTd).toBeTruthy();
    expect(emptyTd.getAttribute('colspan')).toBe('8');

    // P1-07: Live Test FormArray controls have matching label[for] or non-empty aria-label
    comp.addField({ id: 'items[].name', name: 'items[].name', label: 'Item Name', type: 'string' });
    comp.addField({ id: 'items[].taxable', name: 'items[].taxable', label: 'Taxable', type: 'boolean' });
    comp.addField({ id: 'items[].category', name: 'items[].category', label: 'Category', type: 'enum', enumValues: ['goods', 'service'] });
    comp.addArrayTestRow('items');
    comp.rightTab.set('test');
    fixture.detectChanges();

    const rowCard = hostEl.querySelector('.vr-array-row-card') as HTMLElement;
    expect(rowCard).toBeTruthy();
    const controls = Array.from(rowCard.querySelectorAll('input, select')) as HTMLElement[];
    expect(controls.length).toBeGreaterThanOrEqual(3);
    for (const ctrl of controls) {
      const ariaLabel = (ctrl.getAttribute('aria-label') ?? '').trim();
      const id = ctrl.getAttribute('id');
      const hasForLabel = Boolean(id && Array.from(rowCard.querySelectorAll('label')).some(l => l.getAttribute('for') === id));
      expect(hasForLabel || ariaLabel.length > 0).toBe(true);
    }
  });

  it('D-01: auto-focuses Quick Rule input, applies example chips with live preview without auto-commit, and flags invalid text', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();
    const initialNodes = comp.doc().nodes.length;

    comp.toggleQuickRuleBar();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const quickInput = hostEl.querySelector('#quickEnglishInput') as HTMLInputElement;
    expect(quickInput).toBeTruthy();
    expect(document.activeElement).toBe(quickInput);

    const chips = Array.from(hostEl.querySelectorAll('.vr-quick-example-chip')) as HTMLButtonElement[];
    expect(chips.length).toBeGreaterThanOrEqual(3);

    const expectedExample = comp.quickRuleExamples()[0].text;
    chips[0].click();
    fixture.detectChanges();

    expect(comp.quickEnglishText()).toBe(expectedExample);
    expect(comp.quickEnglishPreview()?.ok).toBe(true);
    const previewEl = hostEl.querySelector('.vr-quick-preview') as HTMLElement;
    expect(previewEl).toBeTruthy();
    expect(previewEl.classList.contains('invalid')).toBe(false);
    expect(comp.doc().nodes.length).toBe(initialNodes);

    comp.quickEnglishText.set('completely unparseable gibberish rule %%%');
    fixture.detectChanges();
    const invalidPreview = hostEl.querySelector('.vr-quick-preview.invalid') as HTMLElement;
    expect(invalidPreview).toBeTruthy();
    expect(invalidPreview.textContent?.trim().length).toBeGreaterThan(0);
  });

  it('D-02: renders enum and boolean value pickers in Quick Rule extra conditions and expanded compound table rows', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();

    // Quick Rule extra condition pickers
    comp.toggleQuickRuleBar();
    comp.addQuickExtraCondition();
    comp.updateQuickExtraCondition(0, { sourceFieldId: 'accountType', operator: 'equals' });
    fixture.detectChanges();

    const enumSelect = hostEl.querySelector('select[aria-label="Extra condition value"]') as HTMLSelectElement;
    expect(enumSelect).toBeTruthy();
    const enumOpts = Array.from(enumSelect.querySelectorAll('option')).map(o => o.value);
    expect(enumOpts).toEqual(['personal', 'business', 'enterprise']);

    comp.updateQuickExtraCondition(0, { sourceFieldId: 'taxExempt', operator: 'equals' });
    fixture.detectChanges();

    const boolSelect = hostEl.querySelector('select[aria-label="Extra condition value"]') as HTMLSelectElement;
    expect(boolSelect).toBeTruthy();
    const boolOpts = Array.from(boolSelect.querySelectorAll('option')).map(o => o.value);
    expect(boolOpts).toEqual(['true', 'false']);

    // Expanded compound table row: switch c1 from 'in' to 'equals' while leaving c2 as 'in'
    comp.toggleQuickRuleBar();
    comp.centerView.set('table');
    fixture.detectChanges();

    const compoundRow = comp.tableRows().find(r => r.effectNodeId === 'e_req_vat')!;
    expect(compoundRow).toBeTruthy();
    comp.toggleTableRowExpand(compoundRow.id);
    comp.updateConditionNodeById('c1', { operator: 'equals', value: 'enterprise' });
    fixture.detectChanges();

    const compoundList = hostEl.querySelector('.vr-table-compound-list') as HTMLElement;
    expect(compoundList).toBeTruthy();
    const valueControls = Array.from(compoundList.querySelectorAll('[aria-label="Compound condition value"]')) as HTMLElement[];
    expect(valueControls.length).toBeGreaterThanOrEqual(2);
    expect(valueControls[0].tagName).toBe('SELECT');
    expect(valueControls[1].tagName).toBe('INPUT');
    expect((valueControls[1] as HTMLInputElement).type).toBe('text');
  });

  it('D-03: validates regex/ReDoS syntax inline and rejects invalid or decimal priorities with blur sync', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();
    comp.rightTab.set('inspector');

    // Condition matchesRegex syntax + ReDoS validation
    const condNode = comp.doc().nodes.find(n => n.kind === 'condition' && n.condition?.fieldId === 'vatNumber')
      ?? comp.doc().nodes.find(n => n.kind === 'condition')!;
    comp.selectNode(condNode.id);
    comp.updateSelectedCondition({ fieldId: 'vatNumber', operator: 'matchesRegex', value: '[unclosed' });
    fixture.detectChanges();

    let condErr = hostEl.querySelector('.vr-inline-err[role="alert"]') as HTMLElement;
    expect(condErr).toBeTruthy();
    let condInput = hostEl.querySelector('.vr-inspector-box input[aria-invalid="true"]') as HTMLInputElement;
    expect(condInput).toBeTruthy();

    comp.updateSelectedCondition({ value: '(a+)+$' });
    fixture.detectChanges();
    condErr = hostEl.querySelector('.vr-inline-err[role="alert"]') as HTMLElement;
    expect(condErr).toBeTruthy();
    expect(condErr.textContent?.toLowerCase()).toContain('unsafe');

    comp.updateSelectedCondition({ value: '^[A-Z]+$' });
    fixture.detectChanges();
    expect(hostEl.querySelector('.vr-inline-err[role="alert"]')).toBeNull();

    // Effect priority validation: blank, negative, too large, and decimal rejected + blur restores display
    const effNode = comp.doc().nodes.find(n => n.kind === 'effect')!;
    comp.selectNode(effNode.id);
    comp.updateEffectPriority(effNode.id, '120');
    fixture.detectChanges();
    expect(comp.doc().nodes.find(n => n.id === effNode.id)!.effect!.priority).toBe(120);

    const prioInput = hostEl.querySelector('.vr-inspector-box .vr-prio-input') as HTMLInputElement;
    expect(prioInput).toBeTruthy();

    for (const badVal of ['', '-1', '10000', '12.5']) {
      prioInput.value = badVal;
      prioInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      const prioErr = hostEl.querySelector('.vr-inline-err[role="alert"]') as HTMLElement;
      expect(prioErr).toBeTruthy();
      expect(prioInput.getAttribute('aria-invalid')).toBe('true');
      expect(comp.doc().nodes.find(n => n.id === effNode.id)!.effect!.priority).toBe(120);

      prioInput.dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      expect(prioInput.value).toBe('120');
    }

    prioInput.value = '250';
    prioInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(comp.doc().nodes.find(n => n.id === effNode.id)!.effect!.priority).toBe(250);
    expect(hostEl.querySelector('.vr-inline-err[role="alert"]')).toBeNull();
  });

  it('D-04 & D-05: shows live table filter counts, wire-disconnect undo toast, and keyboard-shortcuts legend', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();

    // D-05: Keyboard shortcuts legend inside help <details>
    const legend = hostEl.querySelector('details.vr-term-help .vr-shortcut-legend') as HTMLElement;
    expect(legend).toBeTruthy();
    const legendText = legend.textContent ?? '';
    expect(legendText).toContain('Ctrl/Cmd+Z');
    expect(legendText).toContain('Delete');
    expect(legendText).toContain('Shift+F10');
    expect(legendText).toContain('f');

    // D-05: Disconnecting a wire triggers undo toast and undo restores it
    const edgeCountBefore = comp.doc().edges.length;
    const wireBtn = hostEl.querySelector('.vr-edge-del') as HTMLButtonElement | null;
    const wirePath = hostEl.querySelector('.vr-wire') as SVGPathElement | null;
    expect(wireBtn || wirePath).toBeTruthy();
    if (wireBtn) {
      wireBtn.click();
    } else {
      wirePath!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    }
    fixture.detectChanges();

    expect(comp.doc().edges.length).toBe(edgeCountBefore - 1);
    expect(comp.copyNote()).toBe('Disconnected wire — Ctrl+Z to undo');
    comp.undo();
    fixture.detectChanges();
    expect(comp.doc().edges.length).toBe(edgeCountBefore);

    // D-04: Table status tabs display live counts and update when muting a rule
    comp.centerView.set('table');
    fixture.detectChanges();

    const getTabTexts = () =>
      Array.from(hostEl.querySelectorAll('.vr-table-toolbar [role="tab"]')).map(el => el.textContent?.trim() ?? '');

    const c1 = comp.tableFilterCounts();
    expect(getTabTexts()).toEqual([
      `All (${c1.all})`,
      `True (${c1.active})`,
      `Muted (${c1.muted})`,
      `Audit (${c1.warnings})`,
    ]);

    const effNode = comp.doc().nodes.find(n => n.kind === 'effect')!;
    comp.updateEffectNode(effNode.id, { enabled: false });
    fixture.detectChanges();

    const c2 = comp.tableFilterCounts();
    expect(c2.muted).toBe(c1.muted + 1);
    expect(getTabTexts()).toEqual([
      `All (${c2.all})`,
      `True (${c2.active})`,
      `Muted (${c2.muted})`,
      `Audit (${c2.warnings})`,
    ]);
  });

  it('D-06: styles muted table pills distinctly and avoids NG0956 warnings during repeated import previews', async () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    try {
      const { fixture, comp, hostEl } = await createToolFixture();
      comp.centerView.set('table');
      fixture.detectChanges();

      const effNode = comp.doc().nodes.find(n => n.kind === 'effect')!;
      comp.updateEffectNode(effNode.id, { enabled: false });
      fixture.detectChanges();

      const pills = Array.from(hostEl.querySelectorAll('.vr-live-pill')) as HTMLElement[];
      const mutedPill = pills.find(p => p.textContent?.trim() === 'MUTED');
      expect(mutedPill).toBeTruthy();
      expect(mutedPill!.classList.contains('muted')).toBe(true);
      expect(mutedPill!.classList.contains('on')).toBe(false);

      comp.openIoDrawer('import-fields');
      comp.importText.set(`export interface Alpha {\n  orderId: string;\n  amount: number;\n}`);
      await comp.previewImport();
      fixture.detectChanges();

      comp.importText.set(`export interface Beta {\n  customerEmail: string;\n  isVip: boolean;\n  tier: 'gold' | 'silver';\n}`);
      await comp.previewImport();
      fixture.detectChanges();

      const allMessages = [...warnSpy.mock.calls, ...logSpy.mock.calls].flat().map(String);
      expect(allMessages.some(m => m.includes('NG0956'))).toBe(false);
    } finally {
      warnSpy.mockRestore();
      logSpy.mockRestore();
    }
  });

  it('cycles selection and DOM focus across canvas nodes with [, ], and Alt+Arrow and resets zoom via readout button', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();
    const nodes = comp.doc().nodes;
    expect(nodes.length).toBeGreaterThanOrEqual(2);

    const nodeEls = Array.from(hostEl.querySelectorAll<HTMLElement>('.vr-node[data-node-id]'));
    expect(nodeEls.length).toBe(nodes.length);

    nodeEls[0].focus();
    nodeEls[0].dispatchEvent(new KeyboardEvent('keydown', { key: ']', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(comp.selectedNodeId()).toBe(nodes[1].id);
    expect(document.activeElement).toBe(nodeEls[1]);

    nodeEls[1].dispatchEvent(new KeyboardEvent('keydown', { key: '[', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(comp.selectedNodeId()).toBe(nodes[0].id);
    expect(document.activeElement).toBe(nodeEls[0]);

    nodeEls[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(comp.selectedNodeId()).toBe(nodes[1].id);
    expect(document.activeElement).toBe(nodeEls[1]);

    comp.adjustZoom(0.2);
    fixture.detectChanges();
    expect(comp.zoom()).not.toBe(1);
    const zoomBtn = hostEl.querySelector<HTMLButtonElement>('button.vr-zoom-pct');
    expect(zoomBtn).toBeTruthy();
    zoomBtn!.click();
    fixture.detectChanges();
    expect(comp.zoom()).toBe(1);
  });

  it('supports mobile pane switcher, resizable panel handles, grouped Effect inspector, and aria-keyshortcuts', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();

    // aria-keyshortcuts on Undo / Redo / Full Screen
    expect(hostEl.querySelector('button[aria-label="Undo"]')?.getAttribute('aria-keyshortcuts')).toContain('Control+Z');
    expect(hostEl.querySelector('button[aria-label="Redo"]')?.getAttribute('aria-keyshortcuts')).toContain('Control+Y');
    expect(hostEl.querySelector('button[aria-keyshortcuts="f"]')).toBeTruthy();

    // Mobile pane switcher
    const paneTabs = Array.from(hostEl.querySelectorAll<HTMLButtonElement>('.vr-mobile-pane-tabs [role="tab"]'));
    expect(paneTabs.length).toBe(3);
    paneTabs[0].click();
    fixture.detectChanges();
    expect(comp.mobilePane()).toBe('fields');
    expect(hostEl.querySelector('.vr-workspace')?.classList.contains('mp-fields')).toBe(true);

    // Resize handles + keyboard adjust + clamp
    const leftHandle = hostEl.querySelector<HTMLElement>('.vr-resize-left');
    expect(leftHandle).toBeTruthy();
    leftHandle!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(comp.leftPanelWidth()).toBe(252);
    leftHandle!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    expect(comp.leftPanelWidth()).toBeNull();

    // Grouped Effect inspector sections + Plain-English <details>
    const effNode = comp.doc().nodes.find(n => n.kind === 'effect')!;
    comp.selectNode(effNode.id);
    comp.rightTab.set('inspector');
    fixture.detectChanges();
    expect(hostEl.querySelectorAll('.vr-insp-section').length).toBe(3);
    expect(hostEl.querySelector('details.vr-rules-english-list')).toBeTruthy();

    // State badge includes redundant icon
    const badgeText = hostEl.querySelector('.vr-state-badge')?.textContent?.trim() ?? '';
    expect(/[✓✕⚠⏸○]/.test(badgeText)).toBe(true);
  });

  it('supports rule packs, tags, boundary scenario generation, Zod/Yup/JSON Schema export, keyboard wire delete, and palette More menu', async () => {
    const { fixture, comp, hostEl } = await createToolFixture();

    // Live summary strip + palette More toggle
    expect(hostEl.querySelector('.vr-summary-strip')?.textContent).toContain('active');
    const moreBtn = Array.from(hostEl.querySelectorAll<HTMLButtonElement>('.vr-add-chip')).find(b => b.textContent?.includes('More'));
    expect(moreBtn).toBeTruthy();
    moreBtn!.click();
    fixture.detectChanges();
    expect(comp.paletteMoreOpen()).toBe(true);
    expect(hostEl.textContent).toContain('+ Disabled');

    // Field impact strip
    const firstFieldId = comp.doc().fields[0].id;
    comp.selectedFieldId.set(firstFieldId);
    fixture.detectChanges();
    expect(hostEl.querySelector('.vr-impact-strip')?.textContent).toContain('impacts');

    // Rule Pack + Tag + Mute Tag group
    const nodesBefore = comp.doc().nodes.length;
    comp.applyRulePack('date-range');
    fixture.detectChanges();
    expect(comp.doc().nodes.length).toBeGreaterThan(nodesBefore);
    expect(comp.docTags()).toContain('range');
    comp.muteTagGroup('range');
    fixture.detectChanges();
    const taggedEffect = comp.doc().nodes.find(n => n.kind === 'effect' && (n.effect?.tags ?? []).includes('range'))!;
    expect(taggedEffect.effect?.enabled).toBe(false);

    // Auto-generate boundary scenarios
    const scenBefore = comp.savedScenarios().length;
    comp.autoGenerateScenarios();
    fixture.detectChanges();
    expect(comp.savedScenarios().length).toBeGreaterThan(scenBefore);

    // Zod / Yup / JSON Schema export
    comp.centerView.set('server');
    comp.serverTarget.set('zod');
    fixture.detectChanges();
    expect(comp.generatedServerOrSpecCode()).toContain('z.object(');
    comp.serverTarget.set('yup');
    fixture.detectChanges();
    expect(comp.generatedServerOrSpecCode()).toContain('Yup.object(');
    comp.serverTarget.set('json-schema');
    fixture.detectChanges();
    expect(comp.generatedServerOrSpecCode()).toContain('draft/2020-12/schema');

    // Keyboard wire disconnect via Delete key
    const edgesBefore = comp.doc().edges.length;
    comp.onWireKeyDown(comp.doc().edges[0].id, new KeyboardEvent('keydown', { key: 'Delete', cancelable: true }));
    fixture.detectChanges();
    expect(comp.doc().edges.length).toBe(edgesBefore - 1);

    // Visual rule diff detects change vs baseline
    expect(comp.visualRuleDiff().length).toBeGreaterThan(0);

    // Saved local library save / load / delete
    comp.newLibraryName.set('My Saved Set');
    comp.saveCurrentToLibrary();
    expect(comp.savedLibrary().some(e => e.name === 'My Saved Set')).toBe(true);
    comp.deleteFromLibrary(comp.savedLibrary()[0].id);
  });
});
