import {
  buildPlainEnglishExpression,
  buildPlainEnglishRuleList,
  evaluateValidationRules,
  parseArrayFieldPath,
  RuleEffectKind,
  RuleFieldDef,
  serializeValidationDoc,
  ValidationRuleDocument,
} from './validation-rules.util';
import { slugifyRuleSetKey } from './validation-rules-names.util';
import { buildConditionAst, CompiledAstNode } from './validation-rules-export-shared';


/**
 * Compiles C# boolean expressions from the visual condition AST and generates
 * runnable .NET validation code (`IValidatableObject` or `FluentValidation`).
 */
function toCSharpPropName(rawId: string): string {
  const cleaned = rawId
    .replace(/\[\*\]/g, 'Item')
    .replace(/[^a-zA-Z0-9]+(.)/g, (_, c: string) => c.toUpperCase())
    .replace(/[^a-zA-Z0-9]/g, '');
  const base = cleaned || 'Field';
  const safe = /^[0-9]/.test(base) ? `Field${base}` : base;
  return safe.charAt(0).toUpperCase() + safe.slice(1);
}

function csStr(value: string | undefined | null): string {
  return JSON.stringify(value ?? '');
}

function astToCSharpExpr(
  ast: CompiledAstNode,
  propByFieldId: Map<string, string>,
  fieldById: Map<string, RuleFieldDef>
): string {
  if (ast.kind === 'unwired') return 'false';
  if (ast.kind === 'group') {
    const children = (ast.children ?? []).map(c => astToCSharpExpr(c, propByFieldId, fieldById));
    if (children.length === 0) return 'false';
    const joiner = ast.combinator === 'AND' ? ' && ' : ' || ';
    const inner = children.length === 1 ? children[0] : `(${children.join(joiner)})`;
    return ast.negate ? `!(${inner})` : inner;
  }

  const fid = ast.fieldId ?? '';
  const prop = propByFieldId.get(fid) ?? toCSharpPropName(fid);
  const lhs = `dto.${prop}`;
  const isFieldCmp = ast.compareMode === 'field' && Boolean(ast.compareFieldId);
  const rhsProp = isFieldCmp ? (propByFieldId.get(ast.compareFieldId!) ?? toCSharpPropName(ast.compareFieldId!)) : '';
  const rhsExpr = isFieldCmp ? `dto.${rhsProp}` : csStr(ast.value);
  const fType = fieldById.get(fid)?.type;

  switch (ast.operator) {
    case 'isEmpty':
      return `IsBlank(${lhs})`;
    case 'isNotEmpty':
      return `!IsBlank(${lhs})`;
    case 'isTrue':
      return `EqualsTrue(${lhs})`;
    case 'isFalse':
      return `!EqualsTrue(${lhs})`;
    case 'equals':
      return fType === 'number' || fType === 'integer' || fType === 'decimal'
        ? `CompareDec(${lhs}, ${rhsExpr}) == 0`
        : fType === 'date' || fType === 'datetime'
          ? `CompareDate(${lhs}, ${rhsExpr}) == 0`
          : `TextEq(${lhs}, ${rhsExpr})`;
    case 'notEquals':
      return fType === 'number' || fType === 'integer' || fType === 'decimal'
        ? `CompareDec(${lhs}, ${rhsExpr}) != 0`
        : fType === 'date' || fType === 'datetime'
          ? `CompareDate(${lhs}, ${rhsExpr}) != 0`
          : `!TextEq(${lhs}, ${rhsExpr})`;
    case 'in':
      return `MatchesList(${lhs}, ${rhsExpr})`;
    case 'notIn':
      return `!MatchesList(${lhs}, ${rhsExpr})`;
    case 'contains':
      return `ContainsText(${lhs}, ${rhsExpr})`;
    case 'notContains':
      return `!ContainsText(${lhs}, ${rhsExpr})`;
    case 'startsWith':
      return `StartsText(${lhs}, ${rhsExpr})`;
    case 'endsWith':
      return `EndsText(${lhs}, ${rhsExpr})`;
    case 'gt':
      return fType === 'date' || fType === 'datetime' ? `CompareDate(${lhs}, ${rhsExpr}) > 0` : `CompareDec(${lhs}, ${rhsExpr}) > 0`;
    case 'gte':
      return fType === 'date' || fType === 'datetime' ? `CompareDate(${lhs}, ${rhsExpr}) >= 0` : `CompareDec(${lhs}, ${rhsExpr}) >= 0`;
    case 'lt':
      return fType === 'date' || fType === 'datetime' ? `CompareDate(${lhs}, ${rhsExpr}) < 0` : `CompareDec(${lhs}, ${rhsExpr}) < 0`;
    case 'lte':
      return fType === 'date' || fType === 'datetime' ? `CompareDate(${lhs}, ${rhsExpr}) <= 0` : `CompareDec(${lhs}, ${rhsExpr}) <= 0`;
    case 'between':
      return fType === 'date' || fType === 'datetime' ? `IsBetweenDate(${lhs}, ${rhsExpr})` : `IsBetweenDec(${lhs}, ${rhsExpr})`;
    case 'lengthGt':
      return `(!IsBlank(${lhs}) && GetLen(${lhs}) > ParseIntSafe(${rhsExpr}))`;
    case 'lengthLt':
      return `(!IsBlank(${lhs}) && GetLen(${lhs}) < ParseIntSafe(${rhsExpr}))`;
    case 'matchesRegex':
      return `(!IsBlank(${lhs}) && Regex.IsMatch(${lhs}?.ToString() ?? "", ${rhsExpr}))`;
    default:
      return 'false';
  }
}

/** Exports matching backend validators in C# (.NET IValidatableObject or FluentValidation) or Node/TypeScript. */
export function generateServerValidatorCode(
  doc: ValidationRuleDocument,
  options: { target: 'csharp' | 'typescript'; className?: string; csharpStyle?: 'validatable' | 'fluent' }
): string {
  const summaries = buildPlainEnglishRuleList(doc);
  const baseName = (options.className || slugifyRuleSetKey(doc.name).replace(/[^A-Za-z0-9]/g, '') || 'OrderPayload');
  const pascal = baseName.charAt(0).toUpperCase() + baseName.slice(1);

  if (options.target === 'csharp') {
    const fieldById = new Map(doc.fields.map(f => [f.id, f]));
    const propByFieldId = new Map<string, string>();
    const usedProps = new Set<string>();
    for (const f of doc.fields) {
      let prop = toCSharpPropName(f.id);
      if (usedProps.has(prop)) prop = `${prop}${usedProps.size + 1}`;
      usedProps.add(prop);
      propByFieldId.set(f.id, prop);
    }

    const props = doc.fields
      .map(f => {
        const csType =
          f.type === 'boolean'
            ? 'bool?'
            : f.type === 'integer'
              ? 'long?'
              : f.type === 'number' || f.type === 'decimal'
                ? 'decimal?'
                : f.type === 'date' || f.type === 'datetime'
                  ? 'DateTime?'
                  : f.type === 'guid'
                    ? 'Guid?'
                    : f.type === 'array'
                      ? 'List<string>?'
                      : 'string?';
        return `    public ${csType} ${propByFieldId.get(f.id)} { get; set; }`;
      })
      .join('\n');

    const rulesComments = summaries
      .map((s, i) => `        // Rule ${i + 1}: ${s.sentence}`)
      .join('\n');

    const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
    const wiredRules: Array<{
      index: number;
      priority: number;
      enabled: boolean;
      effectType: RuleEffectKind;
      setValue: string;
      message: string;
      onlyIfEmpty: boolean;
      elseEffectType?: RuleEffectKind;
      elseSetValue: string;
      elseMessage: string;
      targetFieldId: string;
      targetLabel: string;
      targetProp: string;
      condExpr: string;
      sentence: string;
    }> = [];

    let rIdx = 0;
    for (const edge of doc.edges) {
      const eff = nodeById.get(edge.fromNodeId);
      const tgt = nodeById.get(edge.toNodeId);
      if (!eff || eff.kind !== 'effect' || !eff.effect || !tgt || tgt.kind !== 'target' || !tgt.target) continue;
      const ast = buildConditionAst(eff.id, doc);
      const condExpr = astToCSharpExpr(ast, propByFieldId, fieldById);
      const fid = tgt.target.fieldId;
      const tLabel = fieldById.get(fid)?.label ?? fid;
      const targetProp = propByFieldId.get(fid) ?? toCSharpPropName(fid);
      const condEnglish = buildPlainEnglishExpression(eff.id, doc);
      wiredRules.push({
        index: rIdx++,
        priority: eff.effect.priority ?? 100,
        enabled: eff.effect.enabled !== false,
        effectType: eff.effect.effectType,
        setValue: eff.effect.setValue ?? '',
        message: eff.effect.message?.trim() ?? '',
        onlyIfEmpty: Boolean(eff.effect.onlyIfEmpty),
        elseEffectType: eff.effect.elseEffectType,
        elseSetValue: eff.effect.elseSetValue ?? '',
        elseMessage: eff.effect.elseMessage?.trim() ?? '',
        targetFieldId: fid,
        targetLabel: tLabel,
        targetProp,
        condExpr,
        sentence: `When ${condEnglish} -> ${eff.effect.effectType} ${tLabel}`,
      });
    }
    wiredRules.sort((a, b) => a.priority - b.priority || a.index - b.index);

    const visibilityLines: string[] = [];
    const valueLines: string[] = [];
    const validationLines: string[] = [];

    const emitCSharpAction = (
      effType: RuleEffectKind,
      effVal: string,
      effMsg: string,
      onlyIfEmpty: boolean,
      r: (typeof wiredRules)[number],
      condVar: string,
      condCheck: string
    ) => {
      const tf = fieldById.get(r.targetFieldId);
      if (effType === 'hidden') {
        visibilityLines.push(`        if (${condCheck}) hiddenFields.Add(${csStr(r.targetFieldId)}); // ${r.sentence}`);
      } else if (effType === 'disabled') {
        visibilityLines.push(`        if (${condCheck}) disabledFields.Add(${csStr(r.targetFieldId)}); // ${r.sentence}`);
      } else if (effType === 'readonly') {
        visibilityLines.push(`        if (${condCheck}) readonlyFields.Add(${csStr(r.targetFieldId)}); // ${r.sentence}`);
      } else if (effType === 'optional') {
        visibilityLines.push(`        if (${condCheck}) optionalFields.Add(${csStr(r.targetFieldId)}); // ${r.sentence}`);
      } else if (effType === 'setValue') {
        const lit = tf?.type === 'boolean'
          ? (effVal.trim().toLowerCase() === 'true' ? 'true' : 'false')
          : tf?.type === 'integer'
            ? `${Math.trunc(Number(effVal) || 0)}L`
            : tf?.type === 'number' || tf?.type === 'decimal'
              ? `${Number(effVal) || 0}m`
              : csStr(effVal);
        const guard = onlyIfEmpty ? `(${condCheck}) && IsBlank(dto.${r.targetProp})` : condCheck;
        valueLines.push(`        // [Prio ${r.priority}] ${r.sentence}\n        if (${guard}) dto.${r.targetProp} = ${lit};`);
      } else if (effType === 'clearValue') {
        valueLines.push(`        // [Prio ${r.priority}] ${r.sentence}\n        if (${condCheck}) dto.${r.targetProp} = null;`);
      } else if (effType === 'required') {
        const msg = effMsg || `${r.targetLabel} is required.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !optionalFields.Contains(${csStr(r.targetFieldId)}) && IsBlank(dto.${r.targetProp}))\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'min') {
        const minNum = Number(effVal);
        const minLit = Number.isFinite(minNum) ? `${minNum}m` : '0m';
        const msg = effMsg || `${r.targetLabel} must be >= ${Number.isFinite(minNum) ? minNum : 0}.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && CompareDec(dto.${r.targetProp}, ${minLit}) < 0)\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'max') {
        const maxNum = Number(effVal);
        const maxLit = Number.isFinite(maxNum) ? `${maxNum}m` : '0m';
        const msg = effMsg || `${r.targetLabel} must be <= ${Number.isFinite(maxNum) ? maxNum : 0}.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && CompareDec(dto.${r.targetProp}, ${maxLit}) > 0)\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'minLength') {
        const minLen = Math.max(0, Math.trunc(Number(effVal) || 0));
        const msg = effMsg || `${r.targetLabel} must have at least ${minLen} characters/items.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && GetLen(dto.${r.targetProp}) < ${minLen})\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'maxLength') {
        const maxLen = Math.max(0, Math.trunc(Number(effVal) || 0));
        const msg = effMsg || `${r.targetLabel} must have at most ${maxLen} characters/items.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && GetLen(dto.${r.targetProp}) > ${maxLen})\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'pattern') {
        const msg = effMsg || `${r.targetLabel} does not match pattern /${effVal}/.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}) && !IsBlank(dto.${r.targetProp}) && !Regex.IsMatch(dto.${r.targetProp}?.ToString() ?? "", ${csStr(effVal)}))\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'customError') {
        const msg = effMsg || effVal || `Validation failed for ${r.targetLabel}.`;
        validationLines.push(
          `        // [Prio ${r.priority}] ${r.sentence}\n        if ((${condCheck}) && !hiddenFields.Contains(${csStr(r.targetFieldId)}) && !disabledFields.Contains(${csStr(r.targetFieldId)}))\n        {\n            errors.Add(new ValidationResult(${csStr(msg)}, new[] { ${csStr(r.targetFieldId)} }));\n        }`
        );
      } else if (effType === 'warning') {
        const msg = effMsg || effVal || `Check ${r.targetLabel}.`;
        validationLines.push(
          `        // [Prio ${r.priority} WARNING] ${r.sentence}: if (${condCheck}) -> ${csStr(msg)}`
        );
      }
      void condVar;
    };

    for (const r of wiredRules) {
      const condVar = `cond_${r.index}`;
      if (!r.enabled) {
        validationLines.push(`        // [MUTED Prio ${r.priority}] ${r.sentence}`);
        continue;
      }
      emitCSharpAction(r.effectType, r.setValue, r.message, r.onlyIfEmpty, r, condVar, r.condExpr);
      if (r.elseEffectType) {
        emitCSharpAction(r.elseEffectType, r.elseSetValue, r.elseMessage, r.onlyIfEmpty, r, `${condVar}_else`, `!(${r.condExpr})`);
      }
    }

    const fluentRules = wiredRules
      .filter(r => r.enabled && ['required', 'min', 'max', 'pattern', 'customError'].includes(r.effectType))
      .map(r => {
        if (r.effectType === 'required') {
          return `        RuleFor(x => x.${r.targetProp}).NotEmpty().WithMessage(${csStr(r.message || `${r.targetLabel} is required.`)}).When(dto => ${r.condExpr});`;
        }
        if (r.effectType === 'min') {
          const minNum = Number(r.setValue);
          const minLit = Number.isFinite(minNum) ? `${minNum}m` : '0m';
          return `        RuleFor(x => x.${r.targetProp}).Must(v => v == null || CompareDec(v, ${minLit}) >= 0).WithMessage(${csStr(r.message || `${r.targetLabel} must be >= ${Number.isFinite(minNum) ? minNum : 0}.`)}).When(dto => ${r.condExpr});`;
        }
        if (r.effectType === 'max') {
          const maxNum = Number(r.setValue);
          const maxLit = Number.isFinite(maxNum) ? `${maxNum}m` : '0m';
          return `        RuleFor(x => x.${r.targetProp}).Must(v => v == null || CompareDec(v, ${maxLit}) <= 0).WithMessage(${csStr(r.message || `${r.targetLabel} must be <= ${Number.isFinite(maxNum) ? maxNum : 0}.`)}).When(dto => ${r.condExpr});`;
        }
        if (r.effectType === 'pattern') {
          return `        RuleFor(x => x.${r.targetProp} == null ? "" : x.${r.targetProp}.ToString()).Matches(${csStr(r.setValue)}).WithMessage(${csStr(r.message || `${r.targetLabel} format is invalid.`)}).When(dto => (${r.condExpr}) && dto.${r.targetProp} != null);`;
        }
        if (r.effectType === 'customError') {
          return `        RuleFor(x => x.${r.targetProp}).Must(_ => false).WithMessage(${csStr(r.message || r.setValue || 'Validation failed')}).When(dto => ${r.condExpr});`;
        }
        return `        // ${r.effectType} (${r.setValue}) on ${r.targetProp}`;
      })
      .join('\n');

    const fluentBlock = options.csharpStyle === 'fluent'
      ? `
// FluentValidation variant (requires FluentValidation NuGet package)
public class ${pascal}FluentValidator : FluentValidation.AbstractValidator<${pascal}Request>
{
    public ${pascal}FluentValidator()
    {
${fluentRules || '        // Add rules in the designer to emit FluentValidation constraints.'}
    }
}
`
      : '';

    return `using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Linq;
using System.Text.RegularExpressions;

public class ${pascal}Request : IValidatableObject
{
${props}

    public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    {
${rulesComments || '        // No wired rules yet.'}
        return ${pascal}ServerValidator.Validate(this);
    }
}

public static class ${pascal}ServerValidator
{
    public static List<ValidationResult> Validate(${pascal}Request dto)
    {
        var errors = new List<ValidationResult>();
        var hiddenFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var disabledFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var readonlyFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var optionalFields = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        // 1. Dynamic value overrides (sorted by rule priority, multi-pass)
        for (int pass = 0; pass < 3; pass++)
        {
${valueLines.join('\n') || '            // No setValue / clearValue rules'}
        }

        // 2. Dynamic visibility / lock tracking
${visibilityLines.join('\n') || '        // No hidden / disabled / readonly / optional rules'}

        // 3. Baseline required checks
${doc.fields
  .filter(f => f.required)
  .map(f => {
    const pName = propByFieldId.get(f.id) ?? toCSharpPropName(f.id);
    return `        if (!hiddenFields.Contains(${csStr(f.id)}) && !disabledFields.Contains(${csStr(f.id)}) && !optionalFields.Contains(${csStr(f.id)}) && IsBlank(dto.${pName})) errors.Add(new ValidationResult(${csStr(`${f.label} is required.`)}, new[] { ${csStr(f.id)} }));`;
  })
  .join('\n') || '        // Optional baseline fields'}

        // 4. Compiled visual rules (required, min, max, minLength, maxLength, pattern, customError)
${validationLines.join('\n\n') || '        // No wired validation rules'}

        return errors;
    }

    private static bool IsBlank(object? v) => v == null || (v is System.Collections.ICollection col ? col.Count == 0 : string.IsNullOrWhiteSpace(v.ToString()));
    private static bool EqualsTrue(object? v) => v is bool b ? b : string.Equals(v?.ToString(), "true", StringComparison.OrdinalIgnoreCase);
    private static bool TextEq(object? a, object? b) => string.Equals((a?.ToString() ?? "").Trim(), (b?.ToString() ?? "").Trim(), StringComparison.OrdinalIgnoreCase);
    private static bool ContainsText(object? haystack, object? needle)
    {
        var n = (needle?.ToString() ?? "").Trim();
        return n.Length > 0 && (haystack?.ToString() ?? "").IndexOf(n, StringComparison.OrdinalIgnoreCase) >= 0;
    }
    private static bool StartsText(object? haystack, object? needle)
    {
        var n = (needle?.ToString() ?? "").Trim();
        return n.Length > 0 && (haystack?.ToString() ?? "").Trim().StartsWith(n, StringComparison.OrdinalIgnoreCase);
    }
    private static bool EndsText(object? haystack, object? needle)
    {
        var n = (needle?.ToString() ?? "").Trim();
        return n.Length > 0 && (haystack?.ToString() ?? "").Trim().EndsWith(n, StringComparison.OrdinalIgnoreCase);
    }
    private static int GetLen(object? v) => v is System.Collections.ICollection col ? col.Count : (v?.ToString() ?? "").Length;
    private static int ParseIntSafe(object? v) => int.TryParse(v?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var i) ? i : 0;
    private static bool MatchesList(object? actual, object? csv)
    {
        var a = (actual?.ToString() ?? "").Trim();
        return (csv?.ToString() ?? "").Split(',').Any(x => string.Equals(x.Trim(), a, StringComparison.OrdinalIgnoreCase));
    }
    private static int CompareDec(object? left, object? right)
    {
        if (decimal.TryParse(left?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var d1) &&
            decimal.TryParse(right?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var d2))
            return d1.CompareTo(d2);
        return -1;
    }
    private static int CompareDate(object? left, object? right)
    {
        var d1 = left is DateTime dt1 ? dt1 : DateTime.TryParse(left?.ToString(), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var p1) ? p1 : (DateTime?)null;
        var d2 = right is DateTime dt2 ? dt2 : DateTime.TryParse(right?.ToString(), CultureInfo.InvariantCulture, DateTimeStyles.AssumeUniversal, out var p2) ? p2 : (DateTime?)null;
        if (d1.HasValue && d2.HasValue) return d1.Value.CompareTo(d2.Value);
        return -1;
    }
    private static bool IsBetweenDec(object? left, object? range)
    {
        var parts = (range?.ToString() ?? "").Split(new[] { "..", "," }, StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length < 2) return false;
        if (decimal.TryParse(left?.ToString(), NumberStyles.Any, CultureInfo.InvariantCulture, out var v) &&
            decimal.TryParse(parts[0].Trim(), NumberStyles.Any, CultureInfo.InvariantCulture, out var lo) &&
            decimal.TryParse(parts[1].Trim(), NumberStyles.Any, CultureInfo.InvariantCulture, out var hi))
            return v >= Math.Min(lo, hi) && v <= Math.Max(lo, hi);
        return false;
    }
    private static bool IsBetweenDate(object? left, object? range)
    {
        var parts = (range?.ToString() ?? "").Split(new[] { "..", "," }, StringSplitOptions.RemoveEmptyEntries);
        if (parts.Length < 2) return false;
        return CompareDate(left, parts[0].Trim()) >= 0 && CompareDate(left, parts[1].Trim()) <= 0;
    }
}
${fluentBlock}`;
  }

  // Self-contained zero-dependency TypeScript server validator (drop-in for Node, Express, Fastify, NestJS, Edge Workers)
  const constPrefix = baseName.replace(/[^A-Za-z0-9_]/g, '').toUpperCase() || 'RULE_SET';
  return `/* Self-contained backend validator generated for: ${doc.name} (zero external imports) */
export type ServerRuleFieldType =
  | 'string'
  | 'number'
  | 'integer'
  | 'decimal'
  | 'boolean'
  | 'enum'
  | 'date'
  | 'datetime'
  | 'time'
  | 'guid'
  | 'array'
  | 'object';

export interface ServerRuleFieldDef {
  id: string;
  label: string;
  type: ServerRuleFieldType;
  format?: string;
  required?: boolean;
  enumValues?: string[];
}

export interface ServerValidationRuleDocument {
  version: number;
  name: string;
  fields: ServerRuleFieldDef[];
  nodes: Array<{
    id: string;
    kind: 'condition' | 'group' | 'effect' | 'target';
    condition?: { fieldId: string; operator: string; value: string; compareMode?: 'constant' | 'field'; compareFieldId?: string };
    group?: { combinator: 'AND' | 'OR'; negate?: boolean };
    effect?: {
      effectType: string;
      setValue?: string;
      message?: string;
      enabled?: boolean;
      priority?: number;
      onlyIfEmpty?: boolean;
      elseEffectType?: string;
      elseSetValue?: string;
      elseMessage?: string;
    };
    target?: { fieldId: string };
  }>;
  edges: Array<{ id: string; fromNodeId: string; toNodeId: string }>;
}

export const ${constPrefix}_RULE_DOC: ServerValidationRuleDocument = ${serializeValidationDoc(doc)};

export interface ServerValidationResponse {
  valid: boolean;
  fieldErrors: Record<string, string[]>;
  warnings: Record<string, string[]>;
  hiddenFields: string[];
  disabledFields: string[];
  readonlyFields: string[];
  effectivePayload: Record<string, unknown>;
}

const SERVER_MAX_PASSES = 6;
const SERVER_MAX_REGEX_LEN = 512;

function isSafeServerRegex(pattern: string): boolean {
  if (typeof pattern !== 'string' || pattern.length === 0 || pattern.length > SERVER_MAX_REGEX_LEN) return false;
  let inClass = false;
  const groupQuant: boolean[] = [];
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '\\\\') { i++; continue; }
    if (ch === '[' && !inClass) { inClass = true; continue; }
    if (ch === ']' && inClass) { inClass = false; continue; }
    if (inClass) continue;
    if (ch === '(') { groupQuant.push(false); continue; }
    if (ch === ')') {
      const inner = groupQuant.pop() ?? false;
      const nxt = pattern[i + 1] ?? '';
      if (nxt === '+' || nxt === '*' || nxt === '{') {
        if (inner) return false;
        if (groupQuant.length > 0) groupQuant[groupQuant.length - 1] = true;
      }
      continue;
    }
    if ((ch === '+' || ch === '*' || ch === '{') && groupQuant.length > 0) groupQuant[groupQuant.length - 1] = true;
  }
  try { new RegExp(pattern); return true; } catch { return false; }
}

function parseServerLocaleNumber(val: unknown): number | null {
  if (typeof val === 'number') return Number.isFinite(val) ? val : null;
  if (typeof val !== 'string') return null;
  let s = val.trim().replace(/[\\s\\u00A0\\u202F']/g, '');
  if (!s) return null;
  const sign = /^[+-]/.exec(s)?.[0] ?? '';
  if (sign) s = s.slice(1);
  if (!s) return null;
  const ld = s.lastIndexOf('.'), lc = s.lastIndexOf(',');
  if (ld !== -1 && lc !== -1) s = lc > ld ? s.replace(/\\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc !== -1) {
    const commas = (s.match(/,/g) || []).length;
    if (commas > 1) { if (!/^\\d{1,3}(,\\d{3})+$/.test(s)) return null; s = s.replace(/,/g, ''); }
    else if (/^[1-9]\\d{0,2},\\d{3}$/.test(s)) s = s.replace(',', '');
    else s = s.replace(',', '.');
  } else if (ld !== -1 && (s.match(/\\./g) || []).length > 1) {
    if (!/^\\d{1,3}(\\.\\d{3})+$/.test(s)) return null;
    s = s.replace(/\\./g, '');
  }
  if (!/^(?:\\d+\\.?\\d*|\\.\\d+)(?:[eE][+-]?\\d+)?$/.test(s)) return null;
  const n = Number(sign + s);
  return Number.isFinite(n) ? n : null;
}

function parseServerDateYmdMs(val: unknown): number | null {
  if (val instanceof Date) {
    if (Number.isNaN(val.getTime())) return null;
    if (val.getUTCHours() === 0 && val.getUTCMinutes() === 0 && val.getUTCSeconds() === 0 && val.getUTCMilliseconds() === 0 && (val.getHours() !== 0 || val.getMinutes() !== 0)) {
      return Date.UTC(val.getUTCFullYear(), val.getUTCMonth(), val.getUTCDate());
    }
    return Date.UTC(val.getFullYear(), val.getMonth(), val.getDate());
  }
  if (typeof val !== 'string') return null;
  const m = /^(\\d{4})-(\\d{2})-(\\d{2})(?:$|[T\\s])/.exec(val.trim());
  if (!m) return null;
  const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d ? dt.getTime() : null;
}

function parseServerDateTimeMs(val: unknown): number | null {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : val.getTime();
  if (typeof val !== 'string') return null;
  const s = val.trim();
  if (!s) return null;
  if (/^\\d{4}-\\d{2}-\\d{2}$/.test(s)) return parseServerDateYmdMs(s);
  const iso = /^(\\d{4})-(\\d{2})-(\\d{2})(?:T|\\s)(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,9}))?)?(Z|[+-]\\d{2}:?\\d{2})?$/.exec(s);
  if (!iso || parseServerDateYmdMs(\`\${iso[1]}-\${iso[2]}-\${iso[3]}\`) === null) return null;
  if (Number(iso[4]) > 23 || Number(iso[5]) > 59 || Number(iso[6] ?? '0') > 59) return null;
  const p = Date.parse(s.includes(' ') ? s.replace(' ', 'T') : s);
  return Number.isFinite(p) ? p : null;
}

function parseServerTimeMs(val: unknown): number | null {
  if (val instanceof Date) return Number.isNaN(val.getTime()) ? null : ((val.getHours() * 60 + val.getMinutes()) * 60 + val.getSeconds()) * 1000 + val.getMilliseconds();
  if (typeof val !== 'string') return null;
  const s = val.trim();
  const bare = /^(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3})\\d*)?)?$/.exec(s);
  const iso = /^(?:\\d{4}-\\d{2}-\\d{2}(?:T|\\s))(\\d{2}):(\\d{2})(?::(\\d{2})(?:\\.(\\d{1,3})\\d*)?)?(?:Z|[+-]\\d{2}:?\\d{2})?$/.exec(s);
  const m = bare ?? iso;
  if (!m) return null;
  const hh = Number(m[1]), mm = Number(m[2]), ss = Number(m[3] ?? '0'), ms = Number((m[4] ?? '0').padEnd(3, '0'));
  return hh > 23 || mm > 59 || ss > 59 ? null : ((hh * 60 + mm) * 60 + ss) * 1000 + ms;
}

function parseServerBool(val: unknown): boolean | null {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1 ? true : val === 0 ? false : null;
  if (typeof val !== 'string') return null;
  const t = val.trim().toLowerCase();
  return t === 'true' || t === '1' || t === 'yes' || t === 'on' ? true : t === 'false' || t === '0' || t === 'no' || t === 'off' ? false : null;
}

function normalizeServerGuid(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const c = val.trim().replace(/^[{(\\s]+|[})\\s]+$/g, '');
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(c)) return c.toLowerCase();
  if (/^[0-9a-f]{32}$/i.test(c)) {
    const h = c.toLowerCase();
    return \`\${h.slice(0, 8)}-\${h.slice(8, 12)}-\${h.slice(12, 16)}-\${h.slice(16, 20)}-\${h.slice(20)}\`;
  }
  return null;
}

function parseServerList(raw: string): string[] {
  const s = (raw ?? '').trim();
  if (!s) return [];
  if (s.startsWith('[') && s.endsWith(']')) {
    try { const p = JSON.parse(s); if (Array.isArray(p)) return p.map(x => String(x).trim()).filter(Boolean); } catch { /* fallback */ }
  }
  const items: string[] = [];
  let cur = '', quote: string | null = null;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if ((ch === '"' || ch === "'") && s[i - 1] !== '\\\\') {
      if (quote === ch) quote = null; else if (!quote) quote = ch; else cur += ch;
      continue;
    }
    if (!quote && (ch === ',' || ch === ';' || ch === '|')) { if (cur.trim()) items.push(cur.trim()); cur = ''; continue; }
    cur += ch;
  }
  if (cur.trim()) items.push(cur.trim());
  return items;
}

function normalizeServerArray(val: unknown): unknown[] {
  if (val === undefined || val === null || val === -1 || val === '-1') return [];
  if (Array.isArray(val)) return val.filter(v => v !== -1 && v !== '-1');
  if (typeof val === 'string') {
    const t = val.trim();
    if (!t) return [];
    if (t.startsWith('[') && t.endsWith(']')) {
      try { const p = JSON.parse(t); if (Array.isArray(p)) return p.filter(v => v !== -1 && v !== '-1'); } catch { /* fallback */ }
    }
    return parseServerList(t).filter(v => v !== '-1');
  }
  return [val];
}

function isServerBlank(val: unknown, ft?: ServerRuleFieldType): boolean {
  if (val === undefined || val === null) return true;
  if (ft === 'boolean') return typeof val === 'boolean' ? false : typeof val === 'string' ? val.trim() === '' : typeof val === 'number' ? !Number.isFinite(val) : false;
  if (ft === 'number' || ft === 'integer' || ft === 'decimal') return typeof val === 'number' ? !Number.isFinite(val) : typeof val === 'string' ? val.trim() === '' : false;
  if (ft === 'array' || Array.isArray(val)) return normalizeServerArray(val).length === 0;
  if (ft === 'object') {
    if (typeof val === 'string') return val.trim() === '' || val.trim() === '{}';
    if (typeof val === 'object' && !(val instanceof Date)) return Object.keys(val as object).length === 0;
  }
  if (val instanceof Date) return Number.isNaN(val.getTime());
  if (typeof val === 'number') return !Number.isFinite(val);
  if (typeof val === 'boolean') return false;
  if (typeof val === 'string') return val.trim() === '';
  if (typeof val === 'object') return Object.keys(val as object).length === 0;
  return false;
}

function serverToNumeric(val: unknown, ft?: ServerRuleFieldType): number | null {
  if (ft === 'date') return parseServerDateYmdMs(val);
  if (ft === 'datetime') return parseServerDateTimeMs(val);
  if (ft === 'time') return parseServerTimeMs(val);
  return parseServerLocaleNumber(val);
}

function parseServerComparable(raw: unknown, field: ServerRuleFieldDef | undefined, isConstant: boolean): { ok: boolean; empty: boolean; kind: string; val: unknown } {
  const ft = field?.type;
  if (isServerBlank(raw, ft)) return { ok: false, empty: true, kind: 'string', val: null };
  if (ft === 'date') { const m = parseServerDateYmdMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
  if (ft === 'datetime') { const m = parseServerDateTimeMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
  if (ft === 'time') { const m = parseServerTimeMs(raw); return { ok: m !== null, empty: false, kind: 'number', val: m }; }
  if (ft === 'number' || ft === 'integer' || ft === 'decimal') { const n = parseServerLocaleNumber(raw); return { ok: n !== null, empty: false, kind: 'number', val: n }; }
  if (ft === 'boolean') { const b = parseServerBool(raw); return { ok: b !== null, empty: false, kind: 'boolean', val: b }; }
  if (ft === 'guid') { const g = normalizeServerGuid(String(raw)); return { ok: g !== null, empty: false, kind: 'guid', val: g }; }
  if (ft === 'enum') {
    const s = String(raw).trim();
    if (isConstant && field?.enumValues?.length) {
      const m = field.enumValues.find(c => c.toLowerCase() === s.toLowerCase());
      return m !== undefined ? { ok: true, empty: false, kind: 'enum', val: m.toLowerCase() } : { ok: false, empty: false, kind: 'enum', val: null };
    }
    return { ok: true, empty: false, kind: 'enum', val: s.toLowerCase() };
  }
  if (ft === 'array') {
    const items = normalizeServerArray(raw);
    return items.length > 0 ? { ok: true, empty: false, kind: 'array', val: items.map(x => String(x).trim().toLowerCase()) } : { ok: false, empty: true, kind: 'array', val: [] };
  }
  if (ft === 'object') {
    if (typeof raw === 'object' && !Array.isArray(raw) && !(raw instanceof Date)) return { ok: Object.keys(raw as object).length > 0, empty: false, kind: 'object', val: raw };
    if (typeof raw === 'string') {
      try { const p = JSON.parse(raw); if (p && typeof p === 'object' && !Array.isArray(p)) return { ok: Object.keys(p).length > 0, empty: false, kind: 'object', val: p }; } catch { return { ok: false, empty: false, kind: 'object', val: null }; }
    }
    return { ok: false, empty: false, kind: 'object', val: null };
  }
  return { ok: true, empty: false, kind: 'string', val: String(raw).trim().toLowerCase() };
}

function readServerPath(obj: Record<string, unknown>, fieldId: string): unknown {
  if (fieldId in obj) return obj[fieldId];
  if (!fieldId.includes('.')) return undefined;
  let cur: unknown = obj;
  for (const part of fieldId.split('.').filter(Boolean)) {
    if (!cur || typeof cur !== 'object' || !(part in cur)) return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

function parseServerArrayPath(fieldId: string): { arrayKey: string; itemPath: string } | null {
  const m = fieldId.match(/^([A-Za-z0-9_$.-]+?)\\[\\*\\]\\.(.+)$/);
  return m ? { arrayKey: m[1], itemPath: m[2] } : null;
}

function formatServerMsg(tpl: string | undefined, fallback: string, ctx: { label: string; value?: string; otherLabel?: string }): string {
  const raw = tpl && tpl.trim() ? tpl.trim() : fallback;
  return raw.replace(/\\{label\\}/g, ctx.label).replace(/\\{value\\}/g, ctx.value ?? '').replace(/\\{otherLabel\\}/g, ctx.otherLabel ?? '');
}

function evalServerCondition(
  cond: NonNullable<ServerValidationRuleDocument['nodes'][number]['condition']>,
  values: Record<string, unknown>,
  field?: ServerRuleFieldDef,
  compareField?: ServerRuleFieldDef
): boolean {
  const actual = readServerPath(values, cond.fieldId);
  const isFieldCmp = cond.compareMode === 'field' && Boolean(cond.compareFieldId);
  const targetField = isFieldCmp ? (compareField ?? field) : field;
  const targetRaw = isFieldCmp ? readServerPath(values, cond.compareFieldId!) : (cond.value ?? '');
  const expected = targetRaw === undefined || targetRaw === null ? '' : String(targetRaw);
  const actualBlank = isServerBlank(actual, field?.type);

  switch (cond.operator) {
    case 'isEmpty': return actualBlank;
    case 'isNotEmpty': return !actualBlank;
    case 'isTrue': return parseServerBool(actual) === true;
    case 'isFalse': return parseServerBool(actual) === false;
    case 'equals':
    case 'notEquals': {
      const pa = parseServerComparable(actual, field, false);
      const pt = parseServerComparable(targetRaw, targetField, !isFieldCmp);
      let eq = false;
      if (pa.ok && pt.ok) {
        if (pa.kind === 'array' && Array.isArray(pa.val) && Array.isArray(pt.val)) {
          const a = pa.val as string[], b = pt.val as string[];
          eq = a.length === b.length && a.every((v, i) => v === b[i]);
        } else if (pa.kind === 'object') eq = JSON.stringify(pa.val) === JSON.stringify(pt.val);
        else eq = pa.val === pt.val;
      }
      return cond.operator === 'equals' ? eq : !(pa.empty && pt.empty) && !eq;
    }
    case 'in':
    case 'notIn': {
      const rawList = Array.isArray(targetRaw) ? targetRaw.map(String) : parseServerList(expected);
      const choices = rawList.map(c => parseServerComparable(c, targetField, !isFieldCmp)).filter(c => c.ok);
      const pa = parseServerComparable(actual, field, false);
      let hit = false;
      if (pa.ok && choices.length > 0) {
        if (field?.type === 'array' && Array.isArray(pa.val)) {
          const flat = choices.flatMap(pc => (Array.isArray(pc.val) ? pc.val : [String(pc.val)]));
          hit = (pa.val as string[]).some(x => flat.includes(x));
        } else hit = choices.some(pc => pc.val === pa.val);
      }
      return cond.operator === 'in' ? hit : !hit;
    }
    case 'contains':
    case 'notContains': {
      if (isServerBlank(targetRaw)) return false;
      if (actualBlank) return cond.operator === 'notContains';
      const needle = expected.trim().toLowerCase();
      let has = false;
      if (field?.type === 'array' || Array.isArray(actual)) has = normalizeServerArray(actual).some(i => String(i).trim().toLowerCase().includes(needle));
      else if (field?.type === 'object' && typeof actual === 'object' && actual !== null) has = Object.keys(actual as object).some(k => k.toLowerCase() === needle) || JSON.stringify(actual).toLowerCase().includes(needle);
      else has = String(actual).trim().toLowerCase().includes(needle);
      return cond.operator === 'contains' ? has : !has;
    }
    case 'startsWith':
    case 'endsWith': {
      if (actualBlank || isServerBlank(targetRaw)) return false;
      const hay = String(actual).trim().toLowerCase(), needle = expected.trim().toLowerCase();
      return needle.length > 0 && (cond.operator === 'startsWith' ? hay.startsWith(needle) : hay.endsWith(needle));
    }
    case 'gt':
    case 'gte':
    case 'lt':
    case 'lte': {
      if (field?.type === 'boolean') return false;
      const ft = field?.type === 'date' || field?.type === 'datetime' || field?.type === 'time' ? field.type : 'number';
      const tft = targetField?.type === 'date' || targetField?.type === 'datetime' || targetField?.type === 'time' ? targetField.type : ft;
      const a = serverToNumeric(actual, ft), b = serverToNumeric(targetRaw, tft);
      if (a === null || b === null) return false;
      return cond.operator === 'gt' ? a > b : cond.operator === 'gte' ? a >= b : cond.operator === 'lt' ? a < b : a <= b;
    }
    case 'between': {
      if (field?.type === 'boolean') return false;
      const ft = field?.type === 'date' || field?.type === 'datetime' || field?.type === 'time' ? field.type : 'number';
      const s = expected.trim();
      const parts = Array.isArray(targetRaw) ? targetRaw : s.includes('..') ? s.split('..').map(p => p.trim()).filter(Boolean) : /\\s+to\\s+/i.test(s) ? s.split(/\\s+to\\s+/i).map(p => p.trim()).filter(Boolean) : parseServerList(s);
      if (parts.length < 2) return false;
      const a = serverToNumeric(actual, ft), b1 = serverToNumeric(parts[0], ft), b2 = serverToNumeric(parts[1], ft);
      if (a === null || b1 === null || b2 === null) return false;
      return a >= Math.min(b1, b2) && a <= Math.max(b1, b2);
    }
    case 'lengthGt':
    case 'lengthLt': {
      if (actualBlank) return false;
      const len = field?.type === 'array' || Array.isArray(actual) ? normalizeServerArray(actual).length : String(actual).length;
      const tgtLen = parseServerLocaleNumber(targetRaw);
      if (tgtLen === null) return false;
      return cond.operator === 'lengthGt' ? len > tgtLen : len < tgtLen;
    }
    case 'matchesRegex':
      return !actualBlank && isSafeServerRegex(expected) && new RegExp(expected).test(String(actual));
    default: return false;
  }
}

function evalServerMap(
  doc: ServerValidationRuleDocument,
  baseValues: Record<string, unknown>,
  fieldById: Map<string, ServerRuleFieldDef>,
  nodeById: Map<string, ServerValidationRuleDocument['nodes'][number]>,
  incoming: Map<string, string[]>
) {
  let effectiveValues: Record<string, unknown> = { ...baseValues };
  const hiddenSet = new Set<string>();
  const disabledSet = new Set<string>();
  const readonlySet = new Set<string>();
  const requiredSet = new Set<string>();
  const minByField = new Map<string, { bound: string; msg?: string }>();
  const maxByField = new Map<string, { bound: string; msg?: string }>();
  const minLenByField = new Map<string, { len: number; msg?: string }>();
  const maxLenByField = new Map<string, { len: number; msg?: string }>();
  const patternsByField = new Map<string, Array<{ regex: string; message?: string }>>();
  const customErrorsByField = new Map<string, Array<{ raw: string; otherLabel: string }>>();
  const warningsByField = new Map<string, string[]>();
  const reqMessages = new Map<string, string>();
  const otherLabelByField = new Map<string, string>();

  const resolveOtherLabel = (effId: string, tgtFid: string, seen = new Set<string>()): string => {
    const collect = (nid: string): ServerValidationRuleDocument['nodes'] => {
      if (seen.has(nid)) return [];
      seen.add(nid);
      const nd = nodeById.get(nid);
      if (!nd) return [];
      if (nd.kind === 'condition') return [nd];
      return (incoming.get(nid) ?? []).flatMap(pid => collect(pid));
    };
    const conds = collect(effId);
    for (const c of conds) if (c.condition?.compareMode === 'field' && c.condition.compareFieldId) return fieldById.get(c.condition.compareFieldId)?.label ?? c.condition.compareFieldId;
    for (const c of conds) { const s = c.condition?.fieldId; if (s && s !== tgtFid) return fieldById.get(s)?.label ?? s; }
    const first = conds[0]?.condition?.fieldId;
    return first ? (fieldById.get(first)?.label ?? first) : '';
  };

  for (let pass = 0; pass < SERVER_MAX_PASSES; pass++) {
    hiddenSet.clear(); disabledSet.clear(); readonlySet.clear(); requiredSet.clear();
    for (const f of doc.fields) if (f.required) requiredSet.add(f.id);
    minByField.clear(); maxByField.clear(); minLenByField.clear(); maxLenByField.clear();
    patternsByField.clear(); customErrorsByField.clear(); warningsByField.clear(); reqMessages.clear(); otherLabelByField.clear();

    const nodeActive = new Map<string, boolean>();
    const evalNode = (id: string, seen = new Set<string>()): boolean => {
      if (nodeActive.has(id)) return nodeActive.get(id)!;
      if (seen.has(id)) return false;
      const n = nodeById.get(id);
      if (!n) return false;
      const nextSeen = new Set(seen); nextSeen.add(id);
      const parents = incoming.get(id) ?? [];
      let res = false;
      if (n.kind === 'condition' && n.condition) {
        const cmpF = n.condition.compareMode === 'field' && n.condition.compareFieldId ? fieldById.get(n.condition.compareFieldId) : undefined;
        res = evalServerCondition(n.condition, effectiveValues, fieldById.get(n.condition.fieldId), cmpF);
      } else if (n.kind === 'group' && n.group && parents.length > 0) {
        const base = n.group.combinator === 'AND' ? parents.every(p => evalNode(p, nextSeen)) : parents.some(p => evalNode(p, nextSeen));
        res = n.group.negate ? !base : base;
      } else if (n.kind === 'effect') res = n.effect?.enabled !== false && parents.some(p => evalNode(p, nextSeen));
      else if (n.kind === 'target') res = parents.some(p => evalNode(p, nextSeen));
      nodeActive.set(id, res);
      return res;
    };
    for (const n of doc.nodes) evalNode(n.id);

    const firing: Array<{ id: string; effectType: string; setValue?: string; message?: string; onlyIfEmpty?: boolean; priority: number }> = [];
    for (const n of doc.nodes) {
      if (n.kind !== 'effect' || !n.effect || n.effect.enabled === false) continue;
      const prio = n.effect.priority ?? 100;
      if (nodeActive.get(n.id)) firing.push({ id: n.id, effectType: n.effect.effectType, setValue: n.effect.setValue, message: n.effect.message, onlyIfEmpty: n.effect.onlyIfEmpty, priority: prio });
      else if ((incoming.get(n.id)?.length ?? 0) > 0 && n.effect.elseEffectType) firing.push({ id: n.id, effectType: n.effect.elseEffectType, setValue: n.effect.elseSetValue, message: n.effect.elseMessage, onlyIfEmpty: n.effect.onlyIfEmpty, priority: prio });
    }
    firing.sort((a, b) => a.priority - b.priority);

    const nextValues: Record<string, unknown> = { ...baseValues };
    for (const e of firing) {
      const targets = doc.edges.filter(ed => ed.fromNodeId === e.id).map(ed => nodeById.get(ed.toNodeId)).filter(t => t?.kind === 'target' && t.target);
      for (const t of targets) {
        const fid = t!.target!.fieldId;
        const tf = fieldById.get(fid);
        const otherLabel = resolveOtherLabel(e.id, fid);
        if (!otherLabelByField.has(fid) && otherLabel) otherLabelByField.set(fid, otherLabel);
        if (e.effectType === 'required') { requiredSet.add(fid); if (e.message?.trim()) reqMessages.set(fid, e.message.trim()); }
        else if (e.effectType === 'optional') { requiredSet.delete(fid); reqMessages.delete(fid); }
        else if (e.effectType === 'hidden') hiddenSet.add(fid);
        else if (e.effectType === 'disabled') disabledSet.add(fid);
        else if (e.effectType === 'readonly') readonlySet.add(fid);
        else if (e.effectType === 'min' && e.setValue?.trim()) {
          const cand = e.setValue.trim();
          const ft = tf?.type === 'date' || tf?.type === 'datetime' || tf?.type === 'time' ? tf.type : 'number';
          const candN = serverToNumeric(cand, ft), cur = minByField.get(fid), curN = cur ? serverToNumeric(cur.bound, ft) : null;
          if (!cur || (candN !== null && (curN === null || candN > curN))) minByField.set(fid, { bound: cand, msg: e.message?.trim() });
        } else if (e.effectType === 'max' && e.setValue?.trim()) {
          const cand = e.setValue.trim();
          const ft = tf?.type === 'date' || tf?.type === 'datetime' || tf?.type === 'time' ? tf.type : 'number';
          const candN = serverToNumeric(cand, ft), cur = maxByField.get(fid), curN = cur ? serverToNumeric(cur.bound, ft) : null;
          if (!cur || (candN !== null && (curN === null || candN < curN))) maxByField.set(fid, { bound: cand, msg: e.message?.trim() });
        } else if (e.effectType === 'minLength' && e.setValue?.trim()) {
          const ln = parseServerLocaleNumber(e.setValue.trim());
          if (ln !== null) {
            const v = Math.max(0, Math.trunc(ln)), cur = minLenByField.get(fid);
            if (!cur || v > cur.len) minLenByField.set(fid, { len: v, msg: e.message?.trim() });
          }
        } else if (e.effectType === 'maxLength' && e.setValue?.trim()) {
          const ln = parseServerLocaleNumber(e.setValue.trim());
          if (ln !== null) {
            const v = Math.max(0, Math.trunc(ln)), cur = maxLenByField.get(fid);
            if (!cur || v < cur.len) maxLenByField.set(fid, { len: v, msg: e.message?.trim() });
          }
        } else if (e.effectType === 'pattern' && e.setValue) {
          const list = patternsByField.get(fid) ?? [];
          if (!list.some(p => p.regex === e.setValue)) list.push({ regex: e.setValue, message: e.message?.trim() });
          patternsByField.set(fid, list);
        } else if (e.effectType === 'customError') {
          const list = customErrorsByField.get(fid) ?? [];
          list.push({ raw: e.message?.trim() || e.setValue?.trim() || '', otherLabel });
          customErrorsByField.set(fid, list);
        } else if (e.effectType === 'warning') {
          const wRaw = e.message?.trim() || e.setValue?.trim() || '';
          if (wRaw) {
            const list = warningsByField.get(fid) ?? [];
            const formatted = formatServerMsg(wRaw, wRaw, { label: tf?.label ?? fid, value: String(readServerPath(nextValues, fid) ?? ''), otherLabel });
            if (!list.includes(formatted)) list.push(formatted);
            warningsByField.set(fid, list);
          }
        } else if (e.effectType === 'setValue') {
          const curVal = readServerPath(baseValues, fid);
          if (!e.onlyIfEmpty || isServerBlank(curVal, tf?.type)) {
            const ft = tf?.type, s = e.setValue ?? '';
            nextValues[fid] = ft === 'boolean' ? (parseServerBool(s) ?? false) : (ft === 'number' || ft === 'integer' || ft === 'decimal') ? (parseServerLocaleNumber(s) ?? s) : ft === 'array' ? normalizeServerArray(s) : s;
          }
        } else if (e.effectType === 'clearValue') {
          const ft = tf?.type;
          nextValues[fid] = ft === 'boolean' ? false : ft === 'array' ? [] : ft === 'object' ? {} : '';
        }
      }
    }
    if (JSON.stringify(nextValues) === JSON.stringify(effectiveValues)) break;
    effectiveValues = nextValues;
  }

  return { effectiveValues, hiddenSet, disabledSet, readonlySet, requiredSet, minByField, maxByField, minLenByField, maxLenByField, patternsByField, customErrorsByField, warningsByField, reqMessages, otherLabelByField };
}

function collectServerFieldErrors(
  f: ServerRuleFieldDef,
  val: unknown,
  state: ReturnType<typeof evalServerMap>
): string[] {
  if (state.hiddenSet.has(f.id) || state.disabledSet.has(f.id)) return [];
  const errs: string[] = [];
  const otherLabel = state.otherLabelByField.get(f.id);
  const blank = isServerBlank(val, f.type);
  const cbFail = f.type === 'boolean' && f.format === 'checkbox' && val !== true;
  if (state.requiredSet.has(f.id) && (blank || cbFail)) {
    errs.push(formatServerMsg(state.reqMessages.get(f.id), \`\${f.label} is required.\`, { label: f.label, value: String(val ?? ''), otherLabel }));
  }
  const minE = state.minByField.get(f.id);
  if (minE && !blank) {
    const violated = f.type === 'string' || f.type === 'guid'
      ? String(val).length < (parseServerLocaleNumber(minE.bound) ?? Infinity)
      : f.type === 'array'
        ? normalizeServerArray(val).length < (parseServerLocaleNumber(minE.bound) ?? Infinity)
        : (serverToNumeric(val, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? Infinity) < (serverToNumeric(minE.bound, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? -Infinity);
    if (violated) errs.push(formatServerMsg(minE.msg, \`\${f.label} must be >= \${minE.bound}.\`, { label: f.label, value: minE.bound, otherLabel }));
  }
  const maxE = state.maxByField.get(f.id);
  if (maxE && !blank) {
    const violated = f.type === 'string' || f.type === 'guid'
      ? String(val).length > (parseServerLocaleNumber(maxE.bound) ?? -Infinity)
      : f.type === 'array'
        ? normalizeServerArray(val).length > (parseServerLocaleNumber(maxE.bound) ?? -Infinity)
        : (serverToNumeric(val, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? -Infinity) > (serverToNumeric(maxE.bound, f.type === 'date' || f.type === 'datetime' || f.type === 'time' ? f.type : 'number') ?? Infinity);
    if (violated) errs.push(formatServerMsg(maxE.msg, \`\${f.label} must be <= \${maxE.bound}.\`, { label: f.label, value: maxE.bound, otherLabel }));
  }
  const minL = state.minLenByField.get(f.id);
  const maxL = state.maxLenByField.get(f.id);
  if ((minL || maxL) && !blank) {
    const actualLen = f.type === 'array' || Array.isArray(val) ? normalizeServerArray(val).length : String(val).length;
    if (minL && actualLen < minL.len) errs.push(formatServerMsg(minL.msg, \`\${f.label} must have at least \${minL.len} characters/items.\`, { label: f.label, value: String(minL.len), otherLabel }));
    if (maxL && actualLen > maxL.len) errs.push(formatServerMsg(maxL.msg, \`\${f.label} must have at most \${maxL.len} characters/items.\`, { label: f.label, value: String(maxL.len), otherLabel }));
  }
  for (const pat of state.patternsByField.get(f.id) ?? []) {
    if (blank) continue;
    if (!isSafeServerRegex(pat.regex)) errs.push('Invalid or unsafe regex pattern configured.');
    else if (!new RegExp(pat.regex).test(String(val))) errs.push(formatServerMsg(pat.message, \`\${f.label} does not match /\${pat.regex}/.\`, { label: f.label, value: String(val), otherLabel }));
  }
  for (const ce of state.customErrorsByField.get(f.id) ?? []) {
    errs.push(formatServerMsg(ce.raw, \`\${f.label} failed custom validation.\`, { label: f.label, value: String(val ?? ''), otherLabel: ce.otherLabel }));
  }
  return errs;
}

/** Drop-in Express / Fastify / NestJS backend validator matching the visual rule graph with zero imports. */
export function validate${pascal}OnServer(
  payload: Record<string, unknown>,
  doc: ServerValidationRuleDocument = ${constPrefix}_RULE_DOC
): ServerValidationResponse {
  const fieldById = new Map(doc.fields.map(f => [f.id, f]));
  const nodeById = new Map(doc.nodes.map(n => [n.id, n]));
  const incoming = new Map<string, string[]>();
  for (const n of doc.nodes) incoming.set(n.id, []);
  for (const e of doc.edges) {
    if (nodeById.has(e.fromNodeId) && nodeById.has(e.toNodeId)) incoming.get(e.toNodeId)!.push(e.fromNodeId);
  }

  const rootState = evalServerMap(doc, payload, fieldById, nodeById, incoming);
  const fieldErrors: Record<string, string[]> = {};
  const warnings: Record<string, string[]> = {};

  for (const f of doc.fields) {
    if (parseServerArrayPath(f.id)) continue;
    const errs = collectServerFieldErrors(f, readServerPath(rootState.effectiveValues, f.id), rootState);
    if (errs.length > 0) fieldErrors[f.id] = errs;
    const w = rootState.warningsByField.get(f.id);
    if (w?.length) warnings[f.id] = w;
  }

  const wildcards = doc.fields
    .map(f => ({ field: f, parsed: parseServerArrayPath(f.id) }))
    .filter((x): x is { field: ServerRuleFieldDef; parsed: { arrayKey: string; itemPath: string } } => Boolean(x.parsed));

  for (const arrayKey of Array.from(new Set(wildcards.map(w => w.parsed.arrayKey)))) {
    const rawArr = readServerPath(payload, arrayKey);
    if (!Array.isArray(rawArr)) continue;
    const cols = wildcards.filter(w => w.parsed.arrayKey === arrayKey);
    rawArr.forEach((item, idx) => {
      const rowObj = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
      const scoped: Record<string, unknown> = { ...payload };
      for (const c of cols) scoped[c.field.id] = readServerPath(rowObj, c.parsed.itemPath);
      const rowState = evalServerMap(doc, scoped, fieldById, nodeById, incoming);
      for (const c of cols) {
        const rowPath = \`\${arrayKey}[\${idx}].\${c.parsed.itemPath}\`;
        const errs = collectServerFieldErrors(c.field, readServerPath(rowState.effectiveValues, c.field.id), rowState);
        if (errs.length > 0) fieldErrors[rowPath] = errs;
        const w = rowState.warningsByField.get(c.field.id);
        if (w?.length) warnings[rowPath] = w;
      }
    });
  }

  return {
    valid: Object.keys(fieldErrors).length === 0,
    fieldErrors,
    warnings,
    hiddenFields: Array.from(rootState.hiddenSet),
    disabledFields: Array.from(rootState.disabledSet),
    readonlyFields: Array.from(rootState.readonlySet),
    effectivePayload: rootState.effectiveValues,
  };
}
`;
}

/** Generates a ready-to-run Vitest/Jasmine Reactive Form unit test suite with full field, visibility, value & validator assertions. */
export function generateRuleSpecCode(
  doc: ValidationRuleDocument,
  scenarios: ReadonlyArray<{ name: string; values: Record<string, unknown> }> = []
): string {
  const summaries = buildPlainEnglishRuleList(doc);
  const rootFields = doc.fields.filter(f => !parseArrayFieldPath(f.id));
  const arrayGroups = new Map<string, Array<{ itemPath: string; field: RuleFieldDef }>>();
  for (const f of doc.fields) {
    const parsed = parseArrayFieldPath(f.id);
    if (!parsed) continue;
    const list = arrayGroups.get(parsed.arrayKey) ?? [];
    list.push({ itemPath: parsed.itemPath, field: f });
    arrayGroups.set(parsed.arrayKey, list);
  }

  const controlsInitLines = rootFields.map(
    f => `      ${JSON.stringify(f.id)}: new FormControl(${JSON.stringify(doc.testValues[f.id] ?? f.defaultValue ?? '')}),`
  );
  for (const [arrayKey, cols] of arrayGroups) {
    const rowCols = cols
      .map(c => `${JSON.stringify(c.itemPath)}: new FormControl(${JSON.stringify(c.field.defaultValue ?? '')})`)
      .join(', ');
    controlsInitLines.push(`      ${JSON.stringify(arrayKey)}: new FormArray([new FormGroup({ ${rowCols} })]),`);
  }
  const controlsInit = controlsInitLines.join('\n');

  const scenarioBlocks = scenarios
    .map(sc => {
      const ev = evaluateValidationRules({ ...doc, testValues: sc.values });
      const assertions: string[] = [];
      for (const st of Object.values(ev.fieldStates)) {
        const isArr = Boolean(parseArrayFieldPath(st.fieldId));
        if (st.required) {
          assertions.push(`    expect(res.requiredFields[${JSON.stringify(st.fieldId)}]).toBe(true);`);
        }
        if (st.hidden) {
          assertions.push(`    expect(res.hiddenFields[${JSON.stringify(st.fieldId)}]).toBe(true);`);
        }
        if (st.disabled) {
          assertions.push(`    expect(res.disabledFields[${JSON.stringify(st.fieldId)}]).toBe(true);`);
          if (!isArr) {
            assertions.push(`    expect(form.get(${JSON.stringify(st.fieldId)})!.disabled).toBe(true);`);
          }
        }
        if (st.readonly) {
          assertions.push(`    expect(res.readonlyFields[${JSON.stringify(st.fieldId)}]).toBe(true);`);
        }
        if (st.warnings?.length) {
          assertions.push(`    expect(res.warnings[${JSON.stringify(st.fieldId)}]?.length).toBeGreaterThan(0);`);
        }
        if (st.hasValueOverride) {
          assertions.push(`    expect(res.assignedValues[${JSON.stringify(st.fieldId)}]).toEqual(${JSON.stringify(st.assignedValue)});`);
          if (!isArr) {
            assertions.push(`    expect(form.get(${JSON.stringify(st.fieldId)})!.value).toEqual(${JSON.stringify(st.assignedValue)});`);
          }
        }
        if (!isArr && !st.disabled && !st.hidden) {
          if (st.validationErrors.length > 0) {
            assertions.push(`    expect(res.fieldStates[${JSON.stringify(st.fieldId)}].validationErrors.length).toBeGreaterThan(0);`);
            assertions.push(`    expect(form.get(${JSON.stringify(st.fieldId)})!.invalid).toBe(true);`);
            if (st.customErrors.length > 0) {
              assertions.push(`    expect(form.get(${JSON.stringify(st.fieldId)})!.errors?.['validationRuleError']).toBeTruthy();`);
            }
          }
        }
      }
      const patchValues: Record<string, unknown> = {};
      for (const f of rootFields) {
        if (f.id in sc.values) patchValues[f.id] = sc.values[f.id];
      }
      return `  it('evaluates saved scenario "${sc.name.replace(/'/g, "\\'")}"', () => {
    const form = buildForm();
    form.patchValue(${JSON.stringify(patchValues)});
    const res = engine.applyToFormGroup(form, ruleDoc);
${assertions.length > 0 ? assertions.join('\n') : '    expect(res).toBeTruthy();'}
  });`;
    })
    .join('\n\n');

  const formArrayImport = arrayGroups.size > 0 ? 'FormArray, ' : '';
  return `import { ${formArrayImport}FormControl, FormGroup } from '@angular/forms';
import { describe, expect, it } from 'vitest';
import { ValidationRuleEngineService } from './validation-rule-engine.service';
import { ValidationRuleDocument } from './validation-rules.util';

const ruleDoc: ValidationRuleDocument = ${serializeValidationDoc(doc)};

describe('${doc.name.replace(/'/g, "\\'")}', () => {
  const engine = new ValidationRuleEngineService();

  function buildForm() {
    return new FormGroup({
${controlsInit}
    });
  }

  it('applies baseline rules cleanly (${summaries.length} rule(s))', () => {
    const form = buildForm();
    const res = engine.applyToFormGroup(form, ruleDoc);
    expect(Object.keys(res.fieldStates).length).toBe(${doc.fields.length});
  });

${scenarioBlocks || `  // Save scenarios in the Live Test tab to emit assertion blocks for each case.`}
});
`;
}
