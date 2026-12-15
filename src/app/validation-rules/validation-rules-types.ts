export type RuleFieldType =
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

export type RuleFieldSourceKind =
  | 'sql-ddl'
  | 'json-schema'
  | 'json'
  | 'typescript'
  | 'csharp'
  | 'java'
  | 'go'
  | 'python'
  | 'graphql'
  | 'prisma'
  | 'zod'
  | 'openapi'
  | 'yaml'
  | 'csv'
  | 'field-list';

export interface RuleFieldDef {
  id: string;
  name: string;
  label: string;
  type: RuleFieldType;
  format?: string;
  required?: boolean;
  enumValues?: string[];
  defaultValue?: unknown;
  description?: string;
}
