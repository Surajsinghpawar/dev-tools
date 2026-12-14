import { Component, DestroyRef, ViewChildren, QueryList, inject } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormArray, FormControl, FormGroup, FormsModule, NgModel, ReactiveFormsModule, Validators } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import {
  buildRuleDependencyMap,
  ConditionConfig,
  detectRuleDiagnostics,
  evaluateConditionBlock,
  evaluateValidationRules,
  isOperatorCompatible,
  isSafeRegexPattern,
  parseValidationDoc,
  RuleFieldDef,
  RuleFieldType,
  RuleOperator,
  serializeValidationDoc,
  validateModel,
  ValidationRuleDocument,
} from './validation-rules.util';
import {
  ValidationRuleEngineService,
  VrFieldRuleDirective,
  VrFormRulesDirective,
} from './validation-rule-engine.service';
import { generateAngularRuleServiceCode } from './validation-rules-export.util';

function makeDoc(
  fields: RuleFieldDef[],
  nodes: ValidationRuleDocument['nodes'],
  edges: ValidationRuleDocument['edges'],
  testValues: Record<string, unknown> = {}
): ValidationRuleDocument {
  return {
    version: 1,
    name: 'TestRules',
    fields,
    nodes,
    edges,
    testValues,
  };
}

describe('Validation Rules Matrix & Extended Semantics', () => {
  describe('1. Operator × Data Type matrix (match, no match, null, empty, boundary)', () => {
    const fieldTypes: Record<RuleFieldType, RuleFieldDef> = {
      string: { id: 'f', name: 'f', label: 'Text', type: 'string' },
      number: { id: 'f', name: 'f', label: 'Number', type: 'number' },
      integer: { id: 'f', name: 'f', label: 'Integer', type: 'integer' },
      decimal: { id: 'f', name: 'f', label: 'Decimal', type: 'decimal', format: 'currency', description: 'Money amount' },
      boolean: { id: 'f', name: 'f', label: 'Flag', type: 'boolean' },
      enum: { id: 'f', name: 'f', label: 'Tier', type: 'enum', enumValues: ['Basic', 'Pro', 'Enterprise'] },
      date: { id: 'f', name: 'f', label: 'Start Date', type: 'date' },
      datetime: { id: 'f', name: 'f', label: 'Created At', type: 'datetime' },
      time: { id: 'f', name: 'f', label: 'Cutoff Time', type: 'time' },
      guid: { id: 'f', name: 'f', label: 'Entity ID', type: 'guid', format: 'uuid' },
      array: { id: 'f', name: 'f', label: 'Tags', type: 'array' },
      object: { id: 'f', name: 'f', label: 'Metadata', type: 'object' },
    };

    interface OpMatrixCase {
      type: RuleFieldType;
      operator: RuleOperator;
      constant: string;
      matchVal: unknown;
      noMatchVal: unknown;
      emptyVal: unknown;
      boundaryVal?: { val: unknown; expected: boolean };
    }

    const validCases: OpMatrixCase[] = [
      // string
      { type: 'string', operator: 'equals', constant: 'VIP', matchVal: 'vip', noMatchVal: 'std', emptyVal: '', boundaryVal: { val: ' VIP ', expected: true } },
      { type: 'string', operator: 'notEquals', constant: 'VIP', matchVal: 'std', noMatchVal: 'VIP', emptyVal: '   ', boundaryVal: { val: null, expected: true } },
      { type: 'string', operator: 'in', constant: 'US, DE', matchVal: 'de', noMatchVal: 'FR', emptyVal: '' },
      { type: 'string', operator: 'notIn', constant: 'US, DE', matchVal: 'FR', noMatchVal: 'US', emptyVal: '' },
      { type: 'string', operator: 'contains', constant: 'pro', matchVal: 'MyProPlan', noMatchVal: 'Basic', emptyVal: '' },
      { type: 'string', operator: 'isEmpty', constant: '', matchVal: '   ', noMatchVal: '0', emptyVal: '', boundaryVal: { val: null, expected: true } },
      { type: 'string', operator: 'isNotEmpty', constant: '', matchVal: '0', noMatchVal: '', emptyVal: '' },
      { type: 'string', operator: 'matchesRegex', constant: '^ORD-[0-9]{3}$', matchVal: 'ORD-123', noMatchVal: 'ORD-12', emptyVal: '' },

      // number / integer / decimal
      { type: 'number', operator: 'equals', constant: '1,234.50', matchVal: 1234.5, noMatchVal: 1234, emptyVal: '', boundaryVal: { val: 0, expected: false } },
      { type: 'integer', operator: 'gt', constant: '10', matchVal: 11, noMatchVal: 10, emptyVal: '', boundaryVal: { val: 10, expected: false } },
      { type: 'integer', operator: 'gte', constant: '10', matchVal: 10, noMatchVal: 9, emptyVal: '' },
      { type: 'decimal', operator: 'lt', constant: '12,50', matchVal: 12.49, noMatchVal: 12.5, emptyVal: '', boundaryVal: { val: 0, expected: true } },
      { type: 'decimal', operator: 'lte', constant: '1.234,56', matchVal: '1234.56', noMatchVal: 1234.57, emptyVal: '' },
      { type: 'number', operator: 'in', constant: '"1,000", "2,500.50"', matchVal: 2500.5, noMatchVal: 500, emptyVal: '' },
      { type: 'number', operator: 'notIn', constant: '10, 20', matchVal: 0, noMatchVal: 10, emptyVal: '' },
      { type: 'decimal', operator: 'isEmpty', constant: '', matchVal: null, noMatchVal: 0, emptyVal: '' },

      // boolean
      { type: 'boolean', operator: 'equals', constant: 'true', matchVal: true, noMatchVal: false, emptyVal: '' },
      { type: 'boolean', operator: 'notEquals', constant: 'yes', matchVal: false, noMatchVal: true, emptyVal: null },
      { type: 'boolean', operator: 'isTrue', constant: '', matchVal: true, noMatchVal: false, emptyVal: '' },
      { type: 'boolean', operator: 'isFalse', constant: '', matchVal: false, noMatchVal: true, emptyVal: '' },
      { type: 'boolean', operator: 'isEmpty', constant: '', matchVal: null, noMatchVal: false, emptyVal: undefined },
      { type: 'boolean', operator: 'isNotEmpty', constant: '', matchVal: false, noMatchVal: null, emptyVal: '' },

      // enum
      { type: 'enum', operator: 'equals', constant: 'enterprise', matchVal: 'Enterprise', noMatchVal: 'Pro', emptyVal: '' },
      { type: 'enum', operator: 'in', constant: 'Pro, Enterprise', matchVal: 'pro', noMatchVal: 'Basic', emptyVal: '' },
      { type: 'enum', operator: 'notIn', constant: 'Basic', matchVal: 'Pro', noMatchVal: 'Basic', emptyVal: '' },
      { type: 'enum', operator: 'contains', constant: 'ent', matchVal: 'Enterprise', noMatchVal: 'Basic', emptyVal: '' },

      // date / datetime / time
      { type: 'date', operator: 'equals', constant: '2026-06-15', matchVal: '2026-06-15T23:59:59Z', noMatchVal: '2026-06-16', emptyVal: '' },
      { type: 'date', operator: 'gt', constant: '2026-06-15', matchVal: '2026-06-16', noMatchVal: '2026-06-15T20:00:00Z', emptyVal: '' },
      { type: 'date', operator: 'gte', constant: '2026-06-15', matchVal: '2026-06-15T00:00:00Z', noMatchVal: '2026-06-14', emptyVal: '' },
      { type: 'date', operator: 'lt', constant: '2026-06-15', matchVal: '2026-06-14', noMatchVal: '2026-06-15', emptyVal: '' },
      { type: 'date', operator: 'lte', constant: '2026-06-15', matchVal: '2026-06-15', noMatchVal: '2026-06-16', emptyVal: '' },
      { type: 'datetime', operator: 'gt', constant: '2026-06-15T10:00:00Z', matchVal: '2026-06-15T10:00:01Z', noMatchVal: '2026-06-15T10:00:00Z', emptyVal: '' },
      { type: 'time', operator: 'gte', constant: '09:30', matchVal: '09:30:00', noMatchVal: '09:29:59', emptyVal: '' },

      // guid
      { type: 'guid', operator: 'equals', constant: '{550E8400-E29B-41D4-A716-446655440000}', matchVal: '550e8400e29b41d4a716446655440000', noMatchVal: '00000000-0000-0000-0000-000000000000', emptyVal: '' },
      { type: 'guid', operator: 'matchesRegex', constant: '^550e', matchVal: '550e8400-e29b-41d4-a716-446655440000', noMatchVal: '111e8400-e29b-41d4-a716-446655440000', emptyVal: '' },

      // array (with -1 sentinel)
      { type: 'array', operator: 'isEmpty', constant: '', matchVal: [-1], noMatchVal: ['rush'], emptyVal: [], boundaryVal: { val: -1, expected: true } },
      { type: 'array', operator: 'contains', constant: 'rush', matchVal: [-1, 'rush'], noMatchVal: ['standard'], emptyVal: [] },
      { type: 'array', operator: 'in', constant: 'vip, bulk', matchVal: ['standard', 'vip'], noMatchVal: ['standard'], emptyVal: [-1] },
      { type: 'array', operator: 'notIn', constant: 'blocked', matchVal: ['vip'], noMatchVal: ['blocked'], emptyVal: [] },
      { type: 'array', operator: 'equals', constant: 'a, b', matchVal: ['a', 'b'], noMatchVal: ['a', 'c'], emptyVal: [] },

      // object
      { type: 'object', operator: 'isEmpty', constant: '', matchVal: {}, noMatchVal: { tier: 'gold' }, emptyVal: null },
      { type: 'object', operator: 'isNotEmpty', constant: '', matchVal: { a: 1 }, noMatchVal: {}, emptyVal: {} },
      { type: 'object', operator: 'contains', constant: 'tier', matchVal: { tier: 'gold' }, noMatchVal: { plan: 'free' }, emptyVal: {} },
      { type: 'object', operator: 'equals', constant: '{"a":1}', matchVal: { a: 1 }, noMatchVal: { a: 2 }, emptyVal: {} },
    ];

    it.each(validCases)('$type × $operator covers match, no-match, null, empty & boundary', c => {
      const def = fieldTypes[c.type];
      const cond: ConditionConfig = { fieldId: 'f', operator: c.operator, value: c.constant };
      expect(isOperatorCompatible(c.operator, c.type)).toBe(true);

      expect(evaluateConditionBlock(cond, { f: c.matchVal }, def).active).toBe(true);
      expect(evaluateConditionBlock(cond, { f: c.noMatchVal }, def).active).toBe(false);

      const nullActive = evaluateConditionBlock(cond, { f: null }, def).active;
      const expectedNull = c.operator === 'isEmpty' || c.operator === 'notEquals' || c.operator === 'notIn';
      expect(nullActive).toBe(expectedNull);

      if (c.operator !== 'isEmpty' && c.operator !== 'notEquals' && c.operator !== 'notIn') {
        expect(evaluateConditionBlock(cond, { f: c.emptyVal }, def).active).toBe(false);
      }
      if (c.boundaryVal) {
        expect(evaluateConditionBlock(cond, { f: c.boundaryVal.val }, def).active).toBe(c.boundaryVal.expected);
      }
    });

    it('rejects incompatible operators for field types and emits diagnostic warnings', () => {
      expect(isOperatorCompatible('gt', 'string')).toBe(false);
      expect(isOperatorCompatible('gt', 'boolean')).toBe(false);
      expect(isOperatorCompatible('isTrue', 'integer')).toBe(false);
      expect(isOperatorCompatible('matchesRegex', 'number')).toBe(false);

      expect(evaluateConditionBlock({ fieldId: 'f', operator: 'gt', value: '5' }, { f: '9' }, fieldTypes.string).active).toBe(false);
      expect(evaluateConditionBlock({ fieldId: 'f', operator: 'isTrue', value: '' }, { f: 1 }, fieldTypes.integer).active).toBe(false);
      expect(evaluateConditionBlock({ fieldId: 'f', operator: 'matchesRegex', value: '^1' }, { f: 12 }, fieldTypes.number).active).toBe(false);

      const badDoc = makeDoc(
        [fieldTypes.boolean],
        [{ id: 'c1', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'f', operator: 'gt', value: '1' } }],
        []
      );
      const diags = detectRuleDiagnostics(badDoc, evaluateValidationRules(badDoc));
      expect(diags.some(d => d.kind === 'invalid-operator')).toBe(true);
    });

    it('rejects unknown enum constants when enumValues are defined', () => {
      const def = fieldTypes.enum;
      expect(evaluateConditionBlock({ fieldId: 'f', operator: 'equals', value: 'UnknownTier' }, { f: 'UnknownTier' }, def).active).toBe(false);
    });
  });

  describe('2. Date, DateTime & Time across Date objects, yyyy-MM-dd strings & ISO strings', () => {
    const startField: RuleFieldDef = { id: 'startDate', name: 'startDate', label: 'Start Date', type: 'date' };
    const endField: RuleFieldDef = { id: 'endDate', name: 'endDate', label: 'End Date', type: 'date' };
    const startDtField: RuleFieldDef = { id: 'startAt', name: 'startAt', label: 'Start At', type: 'datetime' };
    const endDtField: RuleFieldDef = { id: 'endAt', name: 'endAt', label: 'End At', type: 'datetime' };

    const dateForms: Array<{ label: string; d15: unknown; d16: unknown; d15Alt: unknown }> = [
      { label: 'yyyy-MM-dd string', d15: '2026-07-15', d16: '2026-07-16', d15Alt: '2026-07-15' },
      { label: 'ISO string with time & offset', d15: '2026-07-15T23:59:59-07:00', d16: '2026-07-16T00:01:00+09:00', d15Alt: '2026-07-15T00:00:00Z' },
      { label: 'JS Date object', d15: new Date(2026, 6, 15, 21, 45), d16: new Date(2026, 6, 16, 1, 0), d15Alt: new Date('2026-07-15') },
    ];

    it.each(dateForms)('normalizes date type to YMD (ignoring time/TZ) with $label in constant and field modes', f => {
      // Constant comparison
      expect(evaluateConditionBlock({ fieldId: 'startDate', operator: 'equals', value: '2026-07-15' }, { startDate: f.d15 }, startField).active).toBe(true);
      expect(evaluateConditionBlock({ fieldId: 'startDate', operator: 'gt', value: '2026-07-15' }, { startDate: f.d15 }, startField).active).toBe(false);
      expect(evaluateConditionBlock({ fieldId: 'startDate', operator: 'gte', value: '2026-07-15' }, { startDate: f.d15 }, startField).active).toBe(true);
      expect(evaluateConditionBlock({ fieldId: 'startDate', operator: 'gt', value: '2026-07-15' }, { startDate: f.d16 }, startField).active).toBe(true);
      expect(evaluateConditionBlock({ fieldId: 'startDate', operator: 'lt', value: '2026-07-16' }, { startDate: f.d15 }, startField).active).toBe(true);
      expect(evaluateConditionBlock({ fieldId: 'startDate', operator: 'lte', value: '2026-07-15' }, { startDate: f.d15 }, startField).active).toBe(true);

      // Field comparison (endDate vs startDate)
      expect(evaluateConditionBlock(
        { fieldId: 'endDate', operator: 'equals', value: '', compareMode: 'field', compareFieldId: 'startDate' },
        { startDate: f.d15, endDate: f.d15Alt },
        endField
      ).active).toBe(true);
      expect(evaluateConditionBlock(
        { fieldId: 'endDate', operator: 'gt', value: '', compareMode: 'field', compareFieldId: 'startDate' },
        { startDate: f.d15, endDate: f.d16 },
        endField
      ).active).toBe(true);
      expect(evaluateConditionBlock(
        { fieldId: 'endDate', operator: 'lt', value: '', compareMode: 'field', compareFieldId: 'startDate' },
        { startDate: f.d16, endDate: f.d15 },
        endField
      ).active).toBe(true);
    });

    it('compares exact timestamps for datetime and rejects invalid calendar dates', () => {
      expect(evaluateConditionBlock(
        { fieldId: 'endAt', operator: 'equals', value: '', compareMode: 'field', compareFieldId: 'startAt' },
        { startAt: '2026-07-15T12:00:00Z', endAt: '2026-07-15T14:00:00+02:00' },
        endDtField
      ).active).toBe(true);

      expect(evaluateConditionBlock(
        { fieldId: 'startAt', operator: 'gt', value: '2026-07-15T11:59:59Z' },
        { startAt: new Date('2026-07-15T12:00:00Z') },
        startDtField
      ).active).toBe(true);

      // Invalid calendar date or malformed string -> false (except isEmpty/notEquals/notIn)
      expect(evaluateConditionBlock({ fieldId: 'startDate', operator: 'gt', value: '2026-01-01' }, { startDate: '2026-02-30' }, startField).active).toBe(false);
      expect(evaluateConditionBlock({ fieldId: 'startDate', operator: 'notEquals', value: '2026-01-01' }, { startDate: '2026-02-30' }, startField).active).toBe(true);
    });
  });

  describe('3. Graph Semantics, Min/Max by Type, Loop Pass Guard & Safe Regex', () => {
    it('supports lone Condition -> Effect without a Group, and evaluates empty AND group as false', () => {
      const doc = makeDoc(
        [
          { id: 'flag', name: 'flag', label: 'Flag', type: 'boolean', defaultValue: true },
          { id: 'note', name: 'note', label: 'Note', type: 'string', defaultValue: '' },
          { id: 'alt', name: 'alt', label: 'Alt', type: 'string', defaultValue: '' },
        ],
        [
          { id: 'c1', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'flag', operator: 'isTrue', value: '' } },
          { id: 'e1', kind: 'effect', x: 100, y: 0, effect: { effectType: 'required' } },
          { id: 't1', kind: 'target', x: 200, y: 0, target: { fieldId: 'note' } },
          { id: 'emptyAnd', kind: 'group', x: 0, y: 100, group: { combinator: 'AND', negate: false } },
          { id: 'e2', kind: 'effect', x: 100, y: 100, effect: { effectType: 'required' } },
          { id: 't2', kind: 'target', x: 200, y: 100, target: { fieldId: 'alt' } },
        ],
        [
          { id: 'x1', fromNodeId: 'c1', toNodeId: 'e1' },
          { id: 'x2', fromNodeId: 'e1', toNodeId: 't1' },
          { id: 'x3', fromNodeId: 'emptyAnd', toNodeId: 'e2' },
          { id: 'x4', fromNodeId: 'e2', toNodeId: 't2' },
        ],
        { flag: true, note: '', alt: '' }
      );

      const res = evaluateValidationRules(doc);
      expect(res.nodeStates['emptyAnd'].active).toBe(false);
      expect(res.fieldStates['note'].required).toBe(true);
      expect(res.fieldStates['alt'].required).toBe(false);
    });

    it('enforces type-aware min/max across number, string, array, and date', () => {
      const doc = makeDoc(
        [
          { id: 'trigger', name: 'trigger', label: 'Trigger', type: 'boolean', defaultValue: true },
          { id: 'qty', name: 'qty', label: 'Qty', type: 'integer' },
          { id: 'code', name: 'code', label: 'Code', type: 'string' },
          { id: 'tags', name: 'tags', label: 'Tags', type: 'array' },
          { id: 'due', name: 'due', label: 'Due Date', type: 'date' },
        ],
        [
          { id: 'c', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'trigger', operator: 'isTrue', value: '' } },
          { id: 'eQty', kind: 'effect', x: 100, y: 0, effect: { effectType: 'min', setValue: '5' } },
          { id: 'tQty', kind: 'target', x: 200, y: 0, target: { fieldId: 'qty' } },
          { id: 'eCode', kind: 'effect', x: 100, y: 50, effect: { effectType: 'min', setValue: '4' } },
          { id: 'tCode', kind: 'target', x: 200, y: 50, target: { fieldId: 'code' } },
          { id: 'eTags', kind: 'effect', x: 100, y: 100, effect: { effectType: 'max', setValue: '2' } },
          { id: 'tTags', kind: 'target', x: 200, y: 100, target: { fieldId: 'tags' } },
          { id: 'eDue', kind: 'effect', x: 100, y: 150, effect: { effectType: 'min', setValue: '2026-05-01' } },
          { id: 'tDue', kind: 'target', x: 200, y: 150, target: { fieldId: 'due' } },
        ],
        [
          { id: 'a1', fromNodeId: 'c', toNodeId: 'eQty' }, { id: 'b1', fromNodeId: 'eQty', toNodeId: 'tQty' },
          { id: 'a2', fromNodeId: 'c', toNodeId: 'eCode' }, { id: 'b2', fromNodeId: 'eCode', toNodeId: 'tCode' },
          { id: 'a3', fromNodeId: 'c', toNodeId: 'eTags' }, { id: 'b3', fromNodeId: 'eTags', toNodeId: 'tTags' },
          { id: 'a4', fromNodeId: 'c', toNodeId: 'eDue' }, { id: 'b4', fromNodeId: 'eDue', toNodeId: 'tDue' },
        ]
      );

      const fail = validateModel(doc, {
        trigger: true,
        qty: 3,
        code: 'AB',
        tags: ['a', 'b', 'c'],
        due: '2026-04-30T15:00:00Z',
      });
      expect(fail.isValid).toBe(false);
      expect(fail.byField['qty']?.[0].message).toContain('≥ 5');
      expect(fail.byField['code']?.[0].message).toContain('4 characters');
      expect(fail.byField['tags']?.[0].message).toContain('at most 2 items');
      expect(fail.byField['due']?.[0].message).toContain('2026-05-01');

      const pass = validateModel(doc, {
        trigger: true,
        qty: 5,
        code: 'ABCD',
        tags: ['a', 'b', -1],
        due: new Date('2026-05-01'),
      });
      expect(pass.isValid).toBe(true);
    });

    it('guards setValue/clearValue propagation loops with a pass limit and rejects unsafe ReDoS regexes', () => {
      // Alternating toggle loop: count starts 1 -> sets 2 -> if 2 sets 1 -> stops cleanly at MAX_EVAL_PASSES
      const loopDoc = makeDoc(
        [{ id: 'step', name: 'step', label: 'Step', type: 'integer' }],
        [
          { id: 'c1', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'step', operator: 'equals', value: '1' } },
          { id: 'e1', kind: 'effect', x: 100, y: 0, effect: { effectType: 'setValue', setValue: '2' } },
          { id: 't1', kind: 'target', x: 200, y: 0, target: { fieldId: 'step' } },
          { id: 'c2', kind: 'condition', x: 0, y: 100, condition: { fieldId: 'step', operator: 'equals', value: '2' } },
          { id: 'e2', kind: 'effect', x: 100, y: 100, effect: { effectType: 'setValue', setValue: '1' } },
          { id: 't2', kind: 'target', x: 200, y: 100, target: { fieldId: 'step' } },
        ],
        [
          { id: 'e_1', fromNodeId: 'c1', toNodeId: 'e1' }, { id: 'e_2', fromNodeId: 'e1', toNodeId: 't1' },
          { id: 'e_3', fromNodeId: 'c2', toNodeId: 'e2' }, { id: 'e_4', fromNodeId: 'e2', toNodeId: 't2' },
        ],
        { step: 1 }
      );
      const loopRes = evaluateValidationRules(loopDoc);
      expect(loopRes.passLimitReached).toBe(true);

      // ReDoS regex check
      expect(isSafeRegexPattern('(a+)+$')).toBe(false);
      expect(isSafeRegexPattern('(x*)*')).toBe(false);
      expect(isSafeRegexPattern('[unclosed')).toBe(false);
      expect(isSafeRegexPattern('^[A-Z]{2}-[0-9]+$')).toBe(true);

      const unsafeDoc = makeDoc(
        [{ id: 'code', name: 'code', label: 'Code', type: 'string', required: true }],
        [
          { id: 'c', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'code', operator: 'matchesRegex', value: '(a+)+' } },
          { id: 'e', kind: 'effect', x: 100, y: 0, effect: { effectType: 'pattern', setValue: '(b+)+' } },
          { id: 't', kind: 'target', x: 200, y: 0, target: { fieldId: 'code' } },
        ],
        [{ id: 'x1', fromNodeId: 'c', toNodeId: 'e' }, { id: 'x2', fromNodeId: 'e', toNodeId: 't' }],
        { code: 'aaaa' }
      );
      expect(() => evaluateValidationRules(unsafeDoc)).not.toThrow();
      const diags = detectRuleDiagnostics(unsafeDoc, evaluateValidationRules(unsafeDoc));
      expect(diags.some(d => d.kind === 'invalid-regex')).toBe(true);
    });
  });

  describe('4. validateModel with nested objects, array rows, placeholders, hidden/disabled skip & JSON compatibility', () => {
    const complexDoc: ValidationRuleDocument = {
      version: 1,
      name: 'ComplexOrder',
      fields: [
        { id: 'customer.country', name: 'customer.country', label: 'Country', type: 'string', format: 'iso-country', description: 'Billing ISO country' },
        { id: 'customer.vatId', name: 'customer.vatId', label: 'VAT ID', type: 'string' },
        { id: 'isPaid', name: 'isPaid', label: 'Paid', type: 'boolean', required: true },
        { id: 'zeroOk', name: 'zeroOk', label: 'Zero Discount', type: 'number', required: true },
        { id: 'hiddenSecret', name: 'hiddenSecret', label: 'Secret', type: 'string', required: true },
        { id: 'minDate', name: 'minDate', label: 'Min Date', type: 'date' },
        { id: 'shipDate', name: 'shipDate', label: 'Ship Date', type: 'date' },
        { id: 'items[*].qty', name: 'items[*].qty', label: 'Row Qty', type: 'integer' },
        { id: 'items[*].code', name: 'items[*].code', label: 'Promo Code', type: 'string' },
      ],
      nodes: [
        // Nested condition + several rules on VAT ID
        { id: 'cDe', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'customer.country', operator: 'equals', value: 'DE' } },
        { id: 'eVatReq', kind: 'effect', x: 100, y: 0, effect: { effectType: 'required', message: '{label} required for {otherLabel} ({value})' } },
        { id: 'eVatPat', kind: 'effect', x: 100, y: 50, effect: { effectType: 'pattern', setValue: '^DE\\d{9}$' } },
        { id: 'tVat', kind: 'target', x: 200, y: 20, target: { fieldId: 'customer.vatId' } },

        // Hidden skip check
        { id: 'eHide', kind: 'effect', x: 100, y: 120, effect: { effectType: 'hidden' } },
        { id: 'tHide', kind: 'target', x: 200, y: 120, target: { fieldId: 'hiddenSecret' } },

        // Cross-field date check with {otherLabel} & {label}
        { id: 'cDate', kind: 'condition', x: 0, y: 180, condition: { fieldId: 'shipDate', operator: 'lt', value: '', compareMode: 'field', compareFieldId: 'minDate' } },
        { id: 'eDate', kind: 'effect', x: 100, y: 180, effect: { effectType: 'customError', message: '{label} ({value}) precedes {otherLabel}' } },
        { id: 'tDate', kind: 'target', x: 200, y: 180, target: { fieldId: 'shipDate' } },

        // Array row rule: items[*].qty >= 5 requires items[*].code
        { id: 'cRow', kind: 'condition', x: 0, y: 250, condition: { fieldId: 'items[*].qty', operator: 'gte', value: '5' } },
        { id: 'eRowReq', kind: 'effect', x: 100, y: 250, effect: { effectType: 'required' } },
        { id: 'eRowMin', kind: 'effect', x: 100, y: 300, effect: { effectType: 'min', setValue: '3' } },
        { id: 'tRowCode', kind: 'target', x: 200, y: 270, target: { fieldId: 'items[*].code' } },
      ],
      edges: [
        { id: 'a1', fromNodeId: 'cDe', toNodeId: 'eVatReq' },
        { id: 'a2', fromNodeId: 'eVatReq', toNodeId: 'tVat' },
        { id: 'a3', fromNodeId: 'cDe', toNodeId: 'eVatPat' },
        { id: 'a4', fromNodeId: 'eVatPat', toNodeId: 'tVat' },
        { id: 'a5', fromNodeId: 'cDe', toNodeId: 'eHide' },
        { id: 'a6', fromNodeId: 'eHide', toNodeId: 'tHide' },
        { id: 'a7', fromNodeId: 'cDate', toNodeId: 'eDate' },
        { id: 'a8', fromNodeId: 'eDate', toNodeId: 'tDate' },
        { id: 'a9', fromNodeId: 'cRow', toNodeId: 'eRowReq' },
        { id: 'a10', fromNodeId: 'eRowReq', toNodeId: 'tRowCode' },
        { id: 'a11', fromNodeId: 'cRow', toNodeId: 'eRowMin' },
        { id: 'a12', fromNodeId: 'eRowMin', toNodeId: 'tRowCode' },
      ],
      testValues: {},
    };

    it('returns row-scoped errors, interpolates placeholders, allows 0 and false for required, and skips hidden fields', () => {
      const res = validateModel(complexDoc, {
        customer: { country: 'DE', vatId: 'BAD' },
        isPaid: false,
        zeroOk: 0,
        hiddenSecret: '',
        minDate: '2026-08-10',
        shipDate: '2026-08-05',
        items: [
          { qty: 1, code: '' },
          { qty: 6, code: '' },
          { qty: 8, code: 'X' },
        ],
      });

      expect(res.isValid).toBe(false);
      // isPaid = false & zeroOk = 0 MUST pass required!
      expect(res.byField['isPaid']).toBeUndefined();
      expect(res.byField['zeroOk']).toBeUndefined();
      // hiddenSecret is hidden when country == DE -> skipped!
      expect(res.byField['hiddenSecret']).toBeUndefined();
      expect(res.fieldStates['hiddenSecret'].hidden).toBe(true);

      // VAT ID failed pattern with generated default message
      expect(res.byField['customer.vatId']?.[0].kind).toBe('pattern');
      expect(res.byField['customer.vatId']?.[0].message).toContain('VAT ID');

      // Date cross-field interpolated {label}, {value}, {otherLabel}
      expect(res.byField['shipDate']?.[0].message).toBe('Ship Date (2026-08-05) precedes Min Date');

      // Array rows scoped independently: row 0 ok, row 1 required error, row 2 min error
      expect(res.byField['items[0].code']).toBeUndefined();
      expect(res.byField['items[1].code']?.[0].kind).toBe('required');
      expect(res.byField['items[1].code']?.[0].message).toBe('Promo Code is required.');
      expect(res.byField['items[2].code']?.[0].kind).toBe('min');
    });

    it('preserves format & description and still loads legacy JSON without those fields', () => {
      const serialized = serializeValidationDoc(complexDoc);
      const reloaded = parseValidationDoc(serialized);
      const countryField = reloaded.fields.find(f => f.id === 'customer.country');
      expect(countryField?.format).toBe('iso-country');
      expect(countryField?.description).toBe('Billing ISO country');

      const legacyJson = JSON.stringify({
        version: 1,
        name: 'Legacy',
        fields: [{ id: 'a', name: 'a', label: 'A', type: 'string' }],
        nodes: [{ id: 'n1', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'a', operator: 'isEmpty', value: '' } }],
        edges: [],
      });
      const legacy = parseValidationDoc(legacyJson);
      expect(legacy.fields[0].id).toBe('a');
      expect(legacy.fields[0].format).toBeUndefined();
    });
  });

  describe('5. Angular Reactive Forms, Template-Driven ngModel Directives & Codegen', () => {
    const templateDoc: ValidationRuleDocument = {
      version: 1,
      name: 'NgModelFormRules',
      fields: [
        { id: 'country', name: 'country', label: 'Country', type: 'string', defaultValue: 'US' },
        { id: 'vatId', name: 'vatId', label: 'VAT ID', type: 'string', defaultValue: '' },
        { id: 'notes', name: 'notes', label: 'Notes', type: 'string', defaultValue: '' },
        { id: 'lockedRef', name: 'lockedRef', label: 'Locked Ref', type: 'string', defaultValue: '' },
      ],
      nodes: [
        { id: 'cDe', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'country', operator: 'equals', value: 'DE' } },
        { id: 'eReq', kind: 'effect', x: 100, y: 0, effect: { effectType: 'required', message: 'VAT needed for EU' } },
        { id: 'eDis', kind: 'effect', x: 100, y: 50, effect: { effectType: 'disabled' } },
        { id: 'tVat', kind: 'target', x: 200, y: 0, target: { fieldId: 'vatId' } },
        { id: 'tLock', kind: 'target', x: 200, y: 50, target: { fieldId: 'lockedRef' } },
      ],
      edges: [
        { id: 'e1', fromNodeId: 'cDe', toNodeId: 'eReq' },
        { id: 'e2', fromNodeId: 'eReq', toNodeId: 'tVat' },
        { id: 'e3', fromNodeId: 'cDe', toNodeId: 'eDis' },
        { id: 'e4', fromNodeId: 'eDis', toNodeId: 'tLock' },
      ],
      testValues: {},
    };

    @Component({
      standalone: true,
      imports: [FormsModule, VrFormRulesDirective, VrFieldRuleDirective],
      template: `
        <form #f="ngForm" [vrRules]="doc">
          <input name="country" [(ngModel)]="model.country" [vrField]="'country'" />
          <input name="vatId" [(ngModel)]="model.vatId" [vrField]="'vatId'" />
          <input name="notes" [(ngModel)]="model.notes" [vrField]="'notes'" />
          <input name="lockedRef" [(ngModel)]="model.lockedRef" [vrField]="'lockedRef'" />
        </form>
      `,
    })
    class TestNgModelHostComponent {
      doc = templateDoc;
      model = { country: 'US', vatId: '', notes: '', lockedRef: 'ABC' };
      @ViewChildren(VrFieldRuleDirective) fieldDirs!: QueryList<VrFieldRuleDirective>;
    }

    it('uses getRawValue for disabled controls and passes DestroyRef in reactive watchFormGroup', () => {
      const engine = TestBed.inject(ValidationRuleEngineService);
      const reactiveDoc: ValidationRuleDocument = {
        ...templateDoc,
        nodes: [
          ...templateDoc.nodes,
          { id: 'cLock', kind: 'condition', x: 0, y: 120, condition: { fieldId: 'lockedRef', operator: 'equals', value: 'TRIGGER' } },
          { id: 'eNote', kind: 'effect', x: 100, y: 120, effect: { effectType: 'required' } },
          { id: 'tNote', kind: 'target', x: 200, y: 120, target: { fieldId: 'notes' } },
        ],
        edges: [
          ...templateDoc.edges,
          { id: 'e5', fromNodeId: 'cLock', toNodeId: 'eNote' },
          { id: 'e6', fromNodeId: 'eNote', toNodeId: 'tNote' },
        ],
      };

      const form = new FormGroup({
        country: new FormControl('DE'),
        vatId: new FormControl(''),
        notes: new FormControl(''),
        lockedRef: new FormControl({ value: 'TRIGGER', disabled: true }),
      });

      const fixture = TestBed.createComponent(TestNgModelHostComponent);
      const destroyRef = fixture.componentRef.injector.get(DestroyRef);
      const res = engine.watchFormGroup(form, reactiveDoc, destroyRef);

      expect(form.controls.lockedRef.disabled).toBe(true);
      // Condition reading disabled control `lockedRef === 'TRIGGER'` still works via getRawValue()!
      expect(res.requiredFields['notes']).toBe(true);
      expect(form.controls.notes.hasError('required')).toBe(true);
      expect(form.controls.vatId.hasError('required')).toBe(true);
    });

    it('evaluates template-driven ngModel once per change, scopes re-validation via dependency map & avoids ExpressionChanged', async () => {
      const fixture = TestBed.createComponent(TestNgModelHostComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      await Promise.resolve();
      fixture.detectChanges();

      const formDir = fixture.debugElement.children[0].injector.get(VrFormRulesDirective);
      const deps = buildRuleDependencyMap(templateDoc);
      expect(deps['country']).toContain('vatId');
      expect(deps['country']).not.toContain('notes');

      const vatDir = fixture.componentInstance.fieldDirs.find(d => d.fieldId === 'vatId')!;
      const notesDir = fixture.componentInstance.fieldDirs.find(d => d.fieldId === 'notes')!;

      const initEvalCount = formDir.evaluationCount;
      const vatBefore = vatDir.revalidationCount;
      const notesBefore = notesDir.revalidationCount;

      // Change `country` to 'DE' -> evaluates once, re-validates dependent `vatId`, does NOT touch unrelated `notes`
      const countryInput: HTMLInputElement = fixture.nativeElement.querySelector('input[name="country"]');
      countryInput.value = 'DE';
      countryInput.dispatchEvent(new Event('input'));
      await Promise.resolve();
      fixture.detectChanges();

      expect(formDir.evaluationCount - initEvalCount).toBe(1);
      expect(vatDir.revalidationCount).toBeGreaterThan(vatBefore);
      expect(notesDir.revalidationCount).toBe(notesBefore);
      expect(vatDir.required()).toBe(true);

      const lockInput: HTMLInputElement = fixture.nativeElement.querySelector('input[name="lockedRef"]');
      expect(lockInput.disabled).toBe(true);
    });

    it('generates self-contained Angular service + ngModel directives + validateModel + format/description', () => {
      const code = generateAngularRuleServiceCode(templateDoc, { serviceName: 'CheckoutRulesService' });
      expect(code).toContain('format?: string');
      expect(code).toContain('description?: string');
      expect(code).toContain('validateModel(');
      expect(code).toContain('buildDependencyMap(');
      expect(code).toContain('class VrFormRulesDirective');
      expect(code).toContain('class VrFieldRuleDirective');
      expect(code).toContain('NG_VALIDATORS');
      expect(code).toContain('form.getRawValue()');
      expect(code).toContain('takeUntilDestroyed(destroyRef)');
      expect(code).toContain("selector: '[vrRules]'");
      expect(code).toContain('readonly synced = signal(0)');
      expect(code).toContain('getControlErrors(');
      expect(code).toContain('getControlError(');
      expect(code).toContain('defaultRules');
    });

    it('supports standalone [vrRules] container without <form>/ngForm, synced signal, resetOnFalse & multi customError', async () => {
      const multiDoc: ValidationRuleDocument = {
        version: 1,
        name: 'StandaloneNgModelRules',
        fields: [
          { id: 'trigger', name: 'trigger', label: 'Trigger', type: 'boolean', defaultValue: false },
          { id: 'code', name: 'code', label: 'Code', type: 'string', defaultValue: 'INIT' },
        ],
        nodes: [
          { id: 'c1', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'trigger', operator: 'isTrue', value: '' } },
          { id: 'eErr1', kind: 'effect', x: 100, y: 0, effect: { effectType: 'customError', message: 'Error 1' } },
          { id: 'eErr2', kind: 'effect', x: 100, y: 50, effect: { effectType: 'customError', message: 'Error 2' } },
          { id: 'eSet', kind: 'effect', x: 100, y: 100, effect: { effectType: 'setValue', setValue: 'AUTO', resetOnFalse: true } },
          { id: 'tCode', kind: 'target', x: 200, y: 50, target: { fieldId: 'code' } },
        ],
        edges: [
          { id: 'w1', fromNodeId: 'c1', toNodeId: 'eErr1' },
          { id: 'w2', fromNodeId: 'eErr1', toNodeId: 'tCode' },
          { id: 'w3', fromNodeId: 'c1', toNodeId: 'eErr2' },
          { id: 'w4', fromNodeId: 'eErr2', toNodeId: 'tCode' },
          { id: 'w5', fromNodeId: 'c1', toNodeId: 'eSet' },
          { id: 'w6', fromNodeId: 'eSet', toNodeId: 'tCode' },
        ],
        testValues: { trigger: false, code: 'INIT' },
      };

      @Component({
        standalone: true,
        imports: [FormsModule, VrFormRulesDirective, VrFieldRuleDirective],
        template: `
          <div [vrRules]="doc" [vrModel]="model" #vrForm="vrForm">
            <input type="checkbox" [(ngModel)]="model.trigger" [vrField]="'trigger'" />
            <input type="text" [(ngModel)]="model.code" [vrField]="'code'" #codeNg="ngModel" />
          </div>
        `,
      })
      class StandaloneDivHostComponent {
        doc = multiDoc;
        model = { trigger: false, code: 'INIT' };
        @ViewChildren(VrFieldRuleDirective) fieldDirs!: QueryList<VrFieldRuleDirective>;
        @ViewChildren(NgModel) ngModels!: QueryList<NgModel>;
      }

      const fixture = TestBed.createComponent(StandaloneDivHostComponent);
      fixture.detectChanges();
      await fixture.whenStable();
      await Promise.resolve();
      fixture.detectChanges();

      const formDir = fixture.debugElement.children[0].injector.get(VrFormRulesDirective);
      const syncedBefore = formDir.synced();
      expect(syncedBefore).toBeGreaterThanOrEqual(1);

      // Activate trigger via checkbox ngModel without <form>/ngForm
      const cb: HTMLInputElement = fixture.nativeElement.querySelector('input[type="checkbox"]');
      cb.checked = true;
      cb.dispatchEvent(new Event('change'));
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      await Promise.resolve();

      expect(formDir.synced()).toBeGreaterThan(syncedBefore);
      const codeModel = fixture.componentInstance.ngModels.toArray()[1];
      expect(codeModel.control.value).toBe('AUTO');
      expect(codeModel.control.errors?.['validationRuleError']).toEqual(['Error 1', 'Error 2']);

      // Turn trigger off -> resetOnFalse restores 'INIT'
      cb.checked = false;
      cb.dispatchEvent(new Event('change'));
      await Promise.resolve();
      await Promise.resolve();
      fixture.detectChanges();
      await Promise.resolve();
      expect(codeModel.control.value).toBe('INIT');
    });

    it('getControlErrors and getControlError resolve rule errors, Angular built-in validators, hidden/disabled skip & rowIndex', () => {
      const engine = TestBed.inject(ValidationRuleEngineService);
      const ctrlDoc: ValidationRuleDocument = {
        version: 1,
        name: 'CtrlErrs',
        fields: [
          { id: 'email', name: 'email', label: 'Work Email', type: 'string', required: false },
          { id: 'secret', name: 'secret', label: 'Secret', type: 'string', required: true },
          { id: 'items[*].code', name: 'items[*].code', label: 'Row Code', type: 'string' },
        ],
        nodes: [
          { id: 'cHide', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'email', operator: 'equals', value: 'bad-email' } },
          { id: 'eHide', kind: 'effect', x: 100, y: 0, effect: { effectType: 'hidden' } },
          { id: 'tSec', kind: 'target', x: 200, y: 0, target: { fieldId: 'secret' } },
          { id: 'cRow', kind: 'condition', x: 0, y: 60, condition: { fieldId: 'items[*].code', operator: 'isEmpty', value: '' } },
          { id: 'eRow', kind: 'effect', x: 100, y: 60, effect: { effectType: 'customError', message: 'Provide {label}' } },
          { id: 'tRow', kind: 'target', x: 200, y: 60, target: { fieldId: 'items[*].code' } },
        ],
        edges: [
          { id: 'a1', fromNodeId: 'cHide', toNodeId: 'eHide' },
          { id: 'a2', fromNodeId: 'eHide', toNodeId: 'tSec' },
          { id: 'a3', fromNodeId: 'cRow', toNodeId: 'eRow' },
          { id: 'a4', fromNodeId: 'eRow', toNodeId: 'tRow' },
        ],
        testValues: {},
      };

      const form = new FormGroup({
        email: new FormControl('bad-email', [Validators.email, Validators.minLength(20)]),
        secret: new FormControl('', [Validators.required]),
        items: new FormArray([new FormGroup({ code: new FormControl('') }), new FormGroup({ code: new FormControl('OK') })]),
      });

      const res = engine.applyToFormGroup(form, ctrlDoc);
      const emailErrs = engine.getControlErrors(form.controls.email, 'email', res, ctrlDoc);
      expect(emailErrs).toContain('Work Email must be a valid email address.');
      expect(emailErrs).toContain('Work Email must be at least 20 characters.');
      expect(engine.getControlError(form.controls.email, 'email', res, ctrlDoc)).toBe(emailErrs[0]);

      // Hidden field -> []
      expect(engine.getControlErrors(form.controls.secret, 'secret', res, ctrlDoc)).toEqual([]);
      expect(engine.getControlError(form.controls.secret, 'secret', res, ctrlDoc)).toBeNull();

      // Array row-scoped resolution
      const row0Ctrl = form.controls.items.at(0).get('code');
      const row1Ctrl = form.controls.items.at(1).get('code');
      expect(engine.getControlError(row0Ctrl, 'items[*].code', res, ctrlDoc, 0)).toBe('Provide Row Code');
      expect(engine.getControlError(row1Ctrl, 'items[*].code', res, ctrlDoc, 1)).toBeNull();
    });

    it('accepts strictly typed TypeScript interfaces and class instances in validateModel, evaluate, and [vrModel]', async () => {
      interface ISignupModel {
        country: string;
        vatId: string;
        notes: string;
        lockedRef: string;
      }
      class SignupModelClass implements ISignupModel {
        country = 'DE';
        vatId = '';
        notes = '';
        lockedRef = 'ABC';
      }

      const engine = TestBed.inject(ValidationRuleEngineService);
      const ifaceModel: ISignupModel = { country: 'DE', vatId: '', notes: '', lockedRef: 'ABC' };
      const classModel = new SignupModelClass();

      const resIface = engine.validateModel(ifaceModel, templateDoc);
      const resClass = engine.validateModel(classModel, templateDoc);
      expect(resIface.isValid).toBe(false);
      expect(resIface.byField['vatId']?.[0].kind).toBe('required');
      expect(resClass.isValid).toBe(false);
      expect(resClass.byField['vatId']?.[0].kind).toBe('required');
      expect(engine.evaluate(templateDoc, classModel).disabledFields['lockedRef']).toBe(true);
    });

    it('supports new operators, effects (readonly, optional, minLength, maxLength, warning, elseEffectType), multi-bound composition & diagnostics', () => {
      const engine = TestBed.inject(ValidationRuleEngineService);
      const extDoc: ValidationRuleDocument = {
        version: 1,
        name: 'ExtendedRules',
        fields: [
          { id: 'code', name: 'code', label: 'Code', type: 'string', required: true },
          { id: 'notes', name: 'notes', label: 'Notes', type: 'string' },
          { id: 'score', name: 'score', label: 'Score', type: 'integer' },
          { id: 'tags', name: 'tags', label: 'Tags', type: 'array' },
          { id: 'limit', name: 'limit', label: 'Limit', type: 'integer' },
        ],
        nodes: [
          { id: 'c1', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'code', operator: 'startsWith', value: 'PRO-' } },
          { id: 'e1', kind: 'effect', x: 100, y: 0, effect: { effectType: 'optional', elseEffectType: 'readonly' } },
          { id: 't1', kind: 'target', x: 200, y: 0, target: { fieldId: 'code' } },

          { id: 'c2', kind: 'condition', x: 0, y: 60, condition: { fieldId: 'score', operator: 'between', value: '10..20' } },
          { id: 'e2', kind: 'effect', x: 100, y: 60, effect: { effectType: 'minLength', setValue: '4' } },
          { id: 'e3', kind: 'effect', x: 100, y: 120, effect: { effectType: 'warning', message: 'Check {label}' } },
          { id: 'e4', kind: 'effect', x: 100, y: 180, effect: { effectType: 'maxLength', setValue: '6' } },
          { id: 't2', kind: 'target', x: 200, y: 120, target: { fieldId: 'notes' } },

          { id: 'c3', kind: 'condition', x: 0, y: 240, condition: { fieldId: 'tags', operator: 'lengthGt', value: '1' } },
          { id: 'e5', kind: 'effect', x: 100, y: 240, effect: { effectType: 'min', setValue: '5' } },
          { id: 'e6', kind: 'effect', x: 100, y: 300, effect: { effectType: 'min', setValue: '12' } },
          { id: 't3', kind: 'target', x: 200, y: 270, target: { fieldId: 'limit' } },
        ],
        edges: [
          { id: 'x1', fromNodeId: 'c1', toNodeId: 'e1' }, { id: 'x2', fromNodeId: 'e1', toNodeId: 't1' },
          { id: 'x3', fromNodeId: 'c2', toNodeId: 'e2' }, { id: 'x4', fromNodeId: 'e2', toNodeId: 't2' },
          { id: 'x5', fromNodeId: 'c2', toNodeId: 'e3' }, { id: 'x6', fromNodeId: 'e3', toNodeId: 't2' },
          { id: 'x7', fromNodeId: 'c2', toNodeId: 'e4' }, { id: 'x8', fromNodeId: 'e4', toNodeId: 't2' },
          { id: 'x9', fromNodeId: 'c3', toNodeId: 'e5' }, { id: 'x10', fromNodeId: 'e5', toNodeId: 't3' },
          { id: 'x11', fromNodeId: 'c3', toNodeId: 'e6' }, { id: 'x12', fromNodeId: 'e6', toNodeId: 't3' },
        ],
        testValues: {},
      };

      const res1 = validateModel(extDoc, { code: 'PRO-1', notes: 'ab', score: 15, tags: ['a', 'b'], limit: 8 });
      expect(res1.fieldStates['code'].required).toBe(false);
      expect(res1.fieldStates['code'].readonly).toBe(false);
      expect(res1.byField['notes']?.[0].kind).toBe('minLength');
      expect(res1.fieldStates['notes'].warnings).toEqual(['Check Notes']);
      // Strictest min wins (12 > 5), so limit 8 fails min 12
      expect(res1.fieldStates['limit'].minValue).toBe(12);
      expect(res1.byField['limit']?.[0].kind).toBe('min');

      // When condition is false, elseEffectType sets readonly on code
      const res2 = engine.evaluate(extDoc, { code: '', notes: 'abcdefg', score: 15, tags: ['a'], limit: 15 });
      expect(res2.readonlyFields['code']).toBe(true);
      expect(res2.warnings['notes']).toEqual(['Check Notes']);

      // Additional operators: endsWith, notContains, lengthLt
      expect(evaluateConditionBlock({ fieldId: 'f', operator: 'endsWith', value: '.pdf' }, { f: 'doc.PDF' }, { id: 'f', name: 'f', label: 'File', type: 'string' }).active).toBe(true);
      expect(evaluateConditionBlock({ fieldId: 'f', operator: 'notContains', value: 'spam' }, { f: 'hello' }, { id: 'f', name: 'f', label: 'Msg', type: 'string' }).active).toBe(true);
      expect(evaluateConditionBlock({ fieldId: 'f', operator: 'lengthLt', value: '3' }, { f: ['a', 'b'] }, { id: 'f', name: 'f', label: 'Tags', type: 'array' }).active).toBe(true);

      // Diagnostics: pass-limit, min > max, compareFieldId field-cycle, unmapped-field
      const diagDoc: ValidationRuleDocument = {
        version: 1,
        name: 'DiagChecks',
        fields: [
          { id: 'a', name: 'a', label: 'A', type: 'integer' },
          { id: 'b', name: 'b', label: 'B', type: 'integer' },
        ],
        nodes: [
          { id: 'ca', kind: 'condition', x: 0, y: 0, condition: { fieldId: 'a', operator: 'gt', value: '', compareMode: 'field', compareFieldId: 'b' } },
          { id: 'ea1', kind: 'effect', x: 100, y: 0, effect: { effectType: 'min', setValue: '50' } },
          { id: 'ea2', kind: 'effect', x: 100, y: 40, effect: { effectType: 'max', setValue: '10' } },
          { id: 'tb', kind: 'target', x: 200, y: 20, target: { fieldId: 'b' } },
          { id: 'cmiss', kind: 'condition', x: 0, y: 100, condition: { fieldId: 'ghostField', operator: 'isEmpty', value: '' } },
        ],
        edges: [
          { id: 'e1', fromNodeId: 'ca', toNodeId: 'ea1' }, { id: 'e2', fromNodeId: 'ea1', toNodeId: 'tb' },
          { id: 'e3', fromNodeId: 'ca', toNodeId: 'ea2' }, { id: 'e4', fromNodeId: 'ea2', toNodeId: 'tb' },
        ],
        testValues: { a: 20, b: 10 },
      };
      const diags = detectRuleDiagnostics(diagDoc, { ...evaluateValidationRules(diagDoc), passLimitReached: true });
      expect(diags.some(d => d.kind === 'pass-limit')).toBe(true);
      expect(diags.some(d => d.kind === 'contradiction' && d.title.includes('min/max'))).toBe(true);
      expect(diags.some(d => d.kind === 'unmapped-field')).toBe(true);
      expect(diags.some(d => d.kind === 'self-dependency')).toBe(true);
    });
  });
});
