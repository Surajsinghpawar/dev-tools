export interface GraphqlField {
  name: string;
  args: string;
  type: string;
  baseType: string;
  isList: boolean;
  isNonNull: boolean;
}

export interface GraphqlTypeDef {
  kind: 'type' | 'input' | 'interface' | 'enum';
  name: string;
  fields: GraphqlField[];
  enumValues: string[];
}

export interface GraphqlParseResult {
  types: GraphqlTypeDef[];
  errors: string[];
  stats: { types: number; inputs: number; enums: number; operations: number };
}

export type GraphqlOutputTarget = 'typescript' | 'csharp' | 'zod' | 'mock-json' | 'formatted';

export const SAMPLE_GRAPHQL_SDL = `enum OrderStatus {
  PENDING
  PAID
  SHIPPED
  CANCELLED
}

type Customer {
  id: ID!
  name: String!
  email: String
  vip: Boolean!
}

type Order {
  id: ID!
  total: Float!
  status: OrderStatus!
  customer: Customer!
  items: [String!]!
  createdAt: String!
}

input CreateOrderInput {
  customerId: ID!
  total: Float!
  items: [String!]!
}

type Query {
  order(id: ID!): Order
  orders(status: OrderStatus): [Order!]!
}

type Mutation {
  createOrder(input: CreateOrderInput!): Order!
}`;

export const SAMPLE_GRAPHQL_QUERY = `query GetOrder($id: ID!) {
  order(id: $id) {
    id
    total
    status
    customer {
      name
      email
    }
  }
}`;

function unwrapType(raw: string): { baseType: string; isList: boolean; isNonNull: boolean } {
  const cleaned = raw.trim();
  const isNonNull = cleaned.endsWith('!');
  const isList = cleaned.includes('[');
  const baseType = cleaned.replace(/[!\[\]\s]/g, '');
  return { baseType, isList, isNonNull };
}

/** Parses GraphQL SDL definitions (type, input, interface, enum) and reports syntax issues. */
export function parseGraphqlSchema(sdl: string): GraphqlParseResult {
  const types: GraphqlTypeDef[] = [];
  const errors: string[] = [];
  const stripped = sdl.replace(/#[^\r\n]*/g, '').replace(/"""[\s\S]*?"""/g, '');

  // Balance check
  let depth = 0;
  for (const ch of stripped) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    if (depth < 0) {
      errors.push('Unexpected closing brace "}" in GraphQL SDL.');
      break;
    }
  }
  if (depth > 0) errors.push(`Unclosed brace(s) in GraphQL SDL (${depth} missing "}").`);

  const defRe = /\b(type|input|interface|enum)\s+([A-Za-z_]\w*)[^{]*\{([\s\S]*?)\}/g;
  let m: RegExpExecArray | null;
  while ((m = defRe.exec(stripped)) !== null) {
    const kind = m[1] as GraphqlTypeDef['kind'];
    const name = m[2];
    const body = m[3];
    if (kind === 'enum') {
      const enumValues = body
        .split(/[\s,]+/)
        .map(v => v.trim())
        .filter(v => /^[A-Za-z_]\w*$/.test(v));
      types.push({ kind, name, fields: [], enumValues });
    } else {
      const fields: GraphqlField[] = [];
      for (const rawLine of body.split(/\r?\n/)) {
        const line = rawLine.trim().replace(/,$/, '');
        if (!line) continue;
        const fm = /^([A-Za-z_]\w*)(?:\(([^)]*)\))?\s*:\s*([[\]A-Za-z0-9_!]+)$/.exec(line);
        if (!fm) {
          errors.push(`Unrecognized field line in ${kind} ${name}: "${line}"`);
          continue;
        }
        const info = unwrapType(fm[3]);
        fields.push({ name: fm[1], args: fm[2]?.trim() ?? '', type: fm[3], ...info });
      }
      types.push({ kind, name, fields, enumValues: [] });
    }
  }

  const queryType = types.find(t => t.name === 'Query');
  const mutType = types.find(t => t.name === 'Mutation');
  return {
    types,
    errors,
    stats: {
      types: types.filter(t => t.kind === 'type' || t.kind === 'interface').length,
      inputs: types.filter(t => t.kind === 'input').length,
      enums: types.filter(t => t.kind === 'enum').length,
      operations: (queryType?.fields.length ?? 0) + (mutType?.fields.length ?? 0),
    },
  };
}

/** Validates a GraphQL query operation against parsed SDL root fields and brace balance. */
export function validateGraphqlQuery(query: string, parsed: GraphqlParseResult): string[] {
  const issues: string[] = [];
  const clean = query.replace(/#[^\r\n]*/g, '').trim();
  if (!clean) return issues;

  let depth = 0;
  for (const ch of clean) {
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    if (depth < 0) {
      issues.push('Unexpected "}" in query.');
      return issues;
    }
  }
  if (depth !== 0) issues.push(`Unbalanced braces in query (depth ${depth}).`);

  const opMatch = /^\s*(query|mutation|subscription)?\s*(?:[A-Za-z_]\w*)?(?:\([^)]*\))?\s*\{([\s\S]*)\}\s*$/i.exec(clean);
  if (!opMatch) {
    issues.push('Query must be wrapped in "{ ... }" selection set.');
    return issues;
  }
  const opKind = (opMatch[1] ?? 'query').toLowerCase();
  const rootName = opKind === 'mutation' ? 'Mutation' : opKind === 'subscription' ? 'Subscription' : 'Query';
  const rootType = parsed.types.find(t => t.name === rootName);
  if (rootType) {
    const firstField = /^\s*(?:[A-Za-z_]\w*\s*:\s*)?([A-Za-z_]\w*)/.exec(opMatch[2]);
    if (firstField && !rootType.fields.some(f => f.name === firstField[1])) {
      issues.push(`Field "${firstField[1]}" does not exist on root type ${rootName}.`);
    }
  }
  return issues;
}

/** Formats GraphQL SDL or query text with consistent 2-space indentation. */
export function formatGraphql(raw: string): string {
  const lines = raw
    .replace(/\{/g, ' {\n')
    .replace(/\}/g, '\n}\n')
    .split(/\r?\n/)
    .map(l => l.trim())
    .filter(Boolean);
  let indent = 0;
  const out: string[] = [];
  for (const line of lines) {
    if (line.startsWith('}')) indent = Math.max(0, indent - 1);
    out.push(`${'  '.repeat(indent)}${line}`);
    if (line.endsWith('{')) indent++;
    if (line === '}') out.push('');
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

function mapGqlToTs(f: GraphqlField): string {
  const scalarMap: Record<string, string> = { ID: 'string', String: 'string', Int: 'number', Float: 'number', Boolean: 'boolean' };
  const base = scalarMap[f.baseType] ?? f.baseType;
  return f.isList ? `${base}[]` : base;
}

function mapGqlToCs(f: GraphqlField): string {
  const scalarMap: Record<string, string> = { ID: 'string', String: 'string', Int: 'int', Float: 'double', Boolean: 'bool' };
  const base = scalarMap[f.baseType] ?? f.baseType;
  const t = f.isList ? `List<${base}>` : base;
  return f.isNonNull ? t : `${t}?`;
}

function mapGqlToZod(f: GraphqlField, enumNames: Set<string>): string {
  let base: string;
  if (f.baseType === 'ID' || f.baseType === 'String') base = 'z.string()';
  else if (f.baseType === 'Int') base = 'z.number().int()';
  else if (f.baseType === 'Float') base = 'z.number()';
  else if (f.baseType === 'Boolean') base = 'z.boolean()';
  else if (enumNames.has(f.baseType)) base = `${f.baseType}Schema`;
  else base = `${f.baseType}Schema`;
  if (f.isList) base = `z.array(${base})`;
  if (!f.isNonNull) base += '.nullable().optional()';
  return base;
}

function buildMockValue(f: GraphqlField, parsed: GraphqlParseResult, depth = 0): unknown {
  if (depth > 3) return null;
  const single = (): unknown => {
    if (f.baseType === 'ID') return `${f.name}_101`;
    if (f.baseType === 'String') return /email/i.test(f.name) ? 'ada@example.com' : /date|at$/i.test(f.name) ? '2026-12-21T00:00:00Z' : `Sample ${f.name}`;
    if (f.baseType === 'Int') return 42;
    if (f.baseType === 'Float') return 149.95;
    if (f.baseType === 'Boolean') return true;
    const def = parsed.types.find(t => t.name === f.baseType);
    if (!def) return null;
    if (def.kind === 'enum') return def.enumValues[0] ?? 'VALUE';
    const obj: Record<string, unknown> = {};
    for (const child of def.fields) {
      obj[child.name] = buildMockValue(child, parsed, depth + 1);
    }
    return obj;
  };
  return f.isList ? [single()] : single();
}

/** Generates TypeScript, C#, Zod, mock JSON, or formatted SDL from GraphQL SDL. */
export function generateGraphqlOutput(sdl: string, target: GraphqlOutputTarget): string {
  if (target === 'formatted') return formatGraphql(sdl);
  const parsed = parseGraphqlSchema(sdl);
  const dataTypes = parsed.types.filter(t => t.name !== 'Query' && t.name !== 'Mutation' && t.name !== 'Subscription');

  if (target === 'typescript') {
    return dataTypes
      .map(t => {
        if (t.kind === 'enum') {
          return `export type ${t.name} = ${t.enumValues.map(v => `'${v}'`).join(' | ')};`;
        }
        const props = t.fields.map(f => `  ${f.name}${f.isNonNull ? '' : '?'}: ${mapGqlToTs(f)};`);
        return `export interface ${t.name} {\n${props.join('\n')}\n}`;
      })
      .join('\n\n');
  }

  if (target === 'csharp') {
    return dataTypes
      .map(t => {
        if (t.kind === 'enum') {
          return `public enum ${t.name}\n{\n${t.enumValues.map(v => `    ${v},`).join('\n')}\n}`;
        }
        const props = t.fields.map(f => {
          const propName = f.name[0].toUpperCase() + f.name.slice(1);
          return `    ${mapGqlToCs(f)} ${propName}`;
        });
        return `public record ${t.name}(\n${props.join(',\n')}\n);`;
      })
      .join('\n\n');
  }

  if (target === 'zod') {
    const enumNames = new Set(dataTypes.filter(t => t.kind === 'enum').map(t => t.name));
    const blocks = dataTypes.map(t => {
      if (t.kind === 'enum') {
        return `export const ${t.name}Schema = z.enum([${t.enumValues.map(v => JSON.stringify(v)).join(', ')}]);`;
      }
      const props = t.fields.map(f => `  ${f.name}: ${mapGqlToZod(f, enumNames)},`);
      return `export const ${t.name}Schema = z.object({\n${props.join('\n')}\n});`;
    });
    return `import { z } from 'zod';\n\n${blocks.join('\n\n')}\n`;
  }

  const root = parsed.types.find(t => t.name === 'Query') ?? dataTypes[0];
  const mock: Record<string, unknown> = {};
  if (root && root.kind !== 'enum') {
    for (const f of root.fields) {
      mock[f.name] = buildMockValue(f, parsed, 0);
    }
  }
  return JSON.stringify({ data: mock }, null, 2);
}
