import { RuleFieldDef } from './validation-rules-types';

export function formatFieldLabel(name: string): string {
  const leaf = name.includes('.') ? name.split('.').pop() || name : name;
  return leaf
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^\w/, c => c.toUpperCase());
}

export function defaultValueForField(field?: RuleFieldDef): unknown {
  if (!field) return '';
  if (field.defaultValue !== undefined) return field.defaultValue;
  if (field.type === 'boolean') return false;
  if (field.type === 'number' || field.type === 'integer' || field.type === 'decimal') return 0;
  if (field.type === 'enum') return field.enumValues?.[0] ?? '';
  if (field.type === 'date') return '2026-01-15';
  if (field.type === 'datetime') return '2026-01-15T10:30:00Z';
  if (field.type === 'time') return '10:30';
  if (field.type === 'guid') return '';
  if (field.type === 'array') return [];
  if (field.type === 'object') return {};
  return '';
}

export function buildDefaultTestValues(fields: readonly RuleFieldDef[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of fields) out[field.id] = defaultValueForField(field);
  return out;
}
