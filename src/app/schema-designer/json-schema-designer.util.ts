import {
  autoLayoutDbTables,
  DbColumn,
  DbRelation,
  DbSchemaModel,
  DbTable,
  getRelationColumnPairs,
  nextDesignerId,
  TABLE_ACCENT_COLORS,
} from './db-schema.util';

export type JsonSchemaNodeType = 'object' | 'array' | 'string' | 'integer' | 'number' | 'boolean' | 'null';
export type JsonSchemaStringFormat = '' | 'uuid' | 'email' | 'date-time' | 'date' | 'uri' | 'ipv4';
export type JsonSchemaDraft =
  | 'https://json-schema.org/draft/2020-12/schema'
  | 'http://json-schema.org/draft-07/schema#';

export interface JsonSchemaNode {
  id: string;
  name: string;
  type: JsonSchemaNodeType;
  required: boolean;
  nullable?: boolean;
  readOnly?: boolean;
  description?: string;
  format?: JsonSchemaStringFormat;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  minimum?: number;
  maximum?: number;
  multipleOf?: number;
  minItems?: number;
  maxItems?: number;
  uniqueItems?: boolean;
  isTuple?: boolean;
  tupleItems?: JsonSchemaNode[];
  additionalProperties?: boolean;
  enumValues?: string[];
  defaultValue?: string;
  refTarget?: string;
  xForeignKey?: string;
  children: JsonSchemaNode[];
  itemsNode?: JsonSchemaNode;
}

export interface JsonSchemaDocument {
  schemaVersion: JsonSchemaDraft;
  title: string;
  description: string;
  root: JsonSchemaNode;
  defs?: Record<string, JsonSchemaNode>;
  nodePositions: Record<string, { x: number; y: number }>;
}

export interface JsonGraphFieldRow {
  id: string;
  name: string;
  typeLabel: string;
  required: boolean;
  format?: string;
  childNodeId?: string;
}

export interface JsonGraphNode {
  id: string;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  color: string;
  fields: JsonGraphFieldRow[];
}

export interface JsonGraphEdge {
  id: string;
  fromNodeId: string;
  fromFieldIndex: number;
  toNodeId: string;
  label: string;
  isArray: boolean;
  path: string;
  midX: number;
  midY: number;
}

export const JSON_GRAPH_NODE_WIDTH = 256;
export const JSON_GRAPH_HEADER_HEIGHT = 38;
export const JSON_GRAPH_ROW_HEIGHT = 27;

/** Creates a rich sample Draft 2020-12 OrderPayload JSON Schema document. */
export function createSampleJsonSchemaDoc(): JsonSchemaDocument {
  const root: JsonSchemaNode = {
    id: 'js_root',
    name: 'root',
    type: 'object',
    required: true,
    additionalProperties: false,
    children: [
      { id: 'js_id', name: 'orderId', type: 'string', required: true, readOnly: true, format: 'uuid', description: 'Unique order identifier', children: [] },
      { id: 'js_status', name: 'status', type: 'string', required: true, enumValues: ['pending', 'paid', 'shipped'], defaultValue: 'pending', children: [] },
      {
        id: 'js_customer',
        name: 'customer',
        type: 'object',
        required: true,
        additionalProperties: false,
        description: 'Buyer profile',
        children: [
          { id: 'js_cust_id', name: 'customerId', type: 'integer', required: true, minimum: 1, children: [] },
          { id: 'js_cust_email', name: 'email', type: 'string', required: true, format: 'email', children: [] },
          { id: 'js_cust_name', name: 'fullName', type: 'string', required: true, minLength: 2, maxLength: 120, children: [] },
        ],
      },
      {
        id: 'js_items',
        name: 'items',
        type: 'array',
        required: true,
        minItems: 1,
        children: [],
        itemsNode: {
          id: 'js_item_obj',
          name: 'item',
          type: 'object',
          required: true,
          additionalProperties: false,
          children: [
            { id: 'js_item_sku', name: 'sku', type: 'string', required: true, pattern: '^[A-Z0-9-]+$', children: [] },
            { id: 'js_item_qty', name: 'quantity', type: 'integer', required: true, minimum: 1, maximum: 999, children: [] },
            { id: 'js_item_price', name: 'unitPrice', type: 'number', required: true, minimum: 0, children: [] },
          ],
        },
      },
      {
        id: 'js_tags',
        name: 'tags',
        type: 'array',
        required: false,
        uniqueItems: true,
        children: [],
        itemsNode: { id: 'js_tag_str', name: 'item', type: 'string', required: true, minLength: 2, children: [] },
      },
      { id: 'js_created', name: 'createdAt', type: 'string', required: true, format: 'date-time', children: [] },
    ],
  };

  return autoLayoutJsonSchemaGraph({
    schemaVersion: 'https://json-schema.org/draft/2020-12/schema',
    title: 'OrderPayload',
    description: 'API order request/response contract',
    root,
    defs: {},
    nodePositions: {},
  });
}

function parseTypedLiteral(raw: string, type: JsonSchemaNodeType): unknown {
  const trimmed = raw.trim();
  if (type === 'integer') {
    const n = Number.parseInt(trimmed, 10);
    return Number.isFinite(n) ? n : trimmed;
  }
  if (type === 'number') {
    const n = Number(trimmed);
    return Number.isFinite(n) ? n : trimmed;
  }
  if (type === 'boolean') {
    if (trimmed.toLowerCase() === 'true') return true;
    if (trimmed.toLowerCase() === 'false') return false;
  }
  if (type === 'null' && trimmed.toLowerCase() === 'null') return null;
  return trimmed;
}

export function nodeToSchemaObject(node: JsonSchemaNode, isDraft07: boolean): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (node.description?.trim()) out['description'] = node.description.trim();
  if (node.readOnly) out['readOnly'] = true;
  if (node.xForeignKey?.trim()) out['x-foreign-key'] = node.xForeignKey.trim();

  if (node.refTarget?.trim()) {
    const defsContainer = isDraft07 ? 'definitions' : '$defs';
    out['$ref'] = `#/${defsContainer}/${node.refTarget.trim()}`;
    return out;
  }

  // Standard JSON Schema nullable representation: type: ["...", "null"] (never emit OpenAPI `nullable` keyword)
  out['type'] = node.nullable && node.type !== 'null' ? [node.type, 'null'] : node.type;

  if (node.enumValues && node.enumValues.length > 0) {
    out['enum'] = node.enumValues.map(v => parseTypedLiteral(v, node.type));
  }
  if (node.defaultValue !== undefined && node.defaultValue.trim() !== '') {
    out['default'] = parseTypedLiteral(node.defaultValue, node.type);
  }

  if (node.type === 'string') {
    if (node.format) out['format'] = node.format;
    if (typeof node.minLength === 'number' && Number.isFinite(node.minLength)) out['minLength'] = node.minLength;
    if (typeof node.maxLength === 'number' && Number.isFinite(node.maxLength)) out['maxLength'] = node.maxLength;
    if (node.pattern?.trim()) out['pattern'] = node.pattern.trim();
  }

  if (node.type === 'integer' || node.type === 'number') {
    if (typeof node.minimum === 'number' && Number.isFinite(node.minimum)) out['minimum'] = node.minimum;
    if (typeof node.maximum === 'number' && Number.isFinite(node.maximum)) out['maximum'] = node.maximum;
    if (typeof node.multipleOf === 'number' && Number.isFinite(node.multipleOf) && node.multipleOf > 0) {
      out['multipleOf'] = node.multipleOf;
    }
  }

  if (node.type === 'array') {
    if (typeof node.minItems === 'number' && Number.isFinite(node.minItems)) out['minItems'] = node.minItems;
    if (typeof node.maxItems === 'number' && Number.isFinite(node.maxItems)) out['maxItems'] = node.maxItems;
    if (node.uniqueItems) out['uniqueItems'] = true;

    if (node.isTuple && node.tupleItems && node.tupleItems.length > 0) {
      const tupleArr = node.tupleItems.map(item => nodeToSchemaObject(item, isDraft07));
      if (isDraft07) {
        out['items'] = tupleArr;
        out['additionalItems'] = false;
      } else {
        out['prefixItems'] = tupleArr;
        out['items'] = false;
      }
    } else {
      out['items'] = node.itemsNode ? nodeToSchemaObject(node.itemsNode, isDraft07) : { type: 'string' };
    }
  }

  if (node.type === 'object') {
    const props: Record<string, unknown> = {};
    const req: string[] = [];
    for (const child of node.children) {
      const propName = child.name.trim() || 'property';
      props[propName] = nodeToSchemaObject(child, isDraft07);
      if (child.required) req.push(propName);
    }
    out['properties'] = props;
    if (req.length > 0) out['required'] = req;
    if (node.additionalProperties === false) out['additionalProperties'] = false;
  }

  return out;
}

/** Serializes a JsonSchemaDocument into a valid Draft 2020-12 or Draft-07 JSON Schema object. */
export function buildJsonSchemaObject(doc: JsonSchemaDocument): Record<string, unknown> {
  const isDraft07 = doc.schemaVersion.includes('draft-07');
  const rootObj = nodeToSchemaObject(doc.root, isDraft07);
  const schema: Record<string, unknown> = {
    $schema: doc.schemaVersion,
  };
  if (doc.title.trim()) schema['title'] = doc.title.trim();
  if (doc.description.trim()) schema['description'] = doc.description.trim();

  const defsEntries = Object.entries(doc.defs ?? {});
  if (defsEntries.length > 0) {
    const defsKey = isDraft07 ? 'definitions' : '$defs';
    const defsObj: Record<string, unknown> = {};
    for (const [k, v] of defsEntries) {
      defsObj[k] = nodeToSchemaObject(v, isDraft07);
    }
    schema[defsKey] = defsObj;
  }

  return { ...schema, ...rootObj };
}

function resolveSchemaRef(ref: string, root: Record<string, unknown>): Record<string, unknown> | null {
  if (!ref.startsWith('#/')) return null;
  const parts = ref.slice(2).split('/').map(s => s.replace(/~1/g, '/').replace(/~0/g, '~'));
  let cur: unknown = root;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object' || Array.isArray(cur)) return null;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur && typeof cur === 'object' && !Array.isArray(cur) ? (cur as Record<string, unknown>) : null;
}

function schemaObjectToNode(
  raw: Record<string, unknown>,
  name: string,
  required: boolean,
  rootSchema: Record<string, unknown>,
  seenRefs = new Set<string>()
): JsonSchemaNode {
  let schema = raw;
  if (typeof schema['$ref'] === 'string' && !seenRefs.has(schema['$ref'])) {
    const ref = schema['$ref'];
    const resolved = resolveSchemaRef(ref, rootSchema);
    if (resolved) {
      const nextSeen = new Set(seenRefs);
      nextSeen.add(ref);
      schema = { ...resolved, ...schema };
      delete schema['$ref'];
      return schemaObjectToNode(schema, name, required, rootSchema, nextSeen);
    }
  }

  let type: JsonSchemaNodeType = 'string';
  let nullable = schema['nullable'] === true;

  if (Array.isArray(schema['type'])) {
    const arr = schema['type'].filter((t): t is string => typeof t === 'string');
    if (arr.includes('null')) nullable = true;
    const primary = arr.find(t => t !== 'null') ?? 'null';
    if (isValidNodeType(primary)) type = primary;
  } else if (typeof schema['type'] === 'string' && isValidNodeType(schema['type'])) {
    type = schema['type'];
  } else if (schema['properties'] && typeof schema['properties'] === 'object') {
    type = 'object';
  } else if (schema['items'] || schema['prefixItems']) {
    type = 'array';
  }

  const fmtRaw = typeof schema['format'] === 'string' ? schema['format'] : '';
  const validFormats: JsonSchemaStringFormat[] = ['', 'uuid', 'email', 'date-time', 'date', 'uri', 'ipv4'];
  const format: JsonSchemaStringFormat = validFormats.includes(fmtRaw as JsonSchemaStringFormat)
    ? (fmtRaw as JsonSchemaStringFormat)
    : '';

  const node: JsonSchemaNode = {
    id: nextDesignerId('js'),
    name,
    type,
    required,
    nullable: nullable || undefined,
    readOnly: schema['readOnly'] === true ? true : undefined,
    description: typeof schema['description'] === 'string' ? schema['description'] : undefined,
    format: format || undefined,
    minLength: typeof schema['minLength'] === 'number' ? schema['minLength'] : undefined,
    maxLength: typeof schema['maxLength'] === 'number' ? schema['maxLength'] : undefined,
    pattern: typeof schema['pattern'] === 'string' ? schema['pattern'] : undefined,
    minimum: typeof schema['minimum'] === 'number' ? schema['minimum'] : undefined,
    maximum: typeof schema['maximum'] === 'number' ? schema['maximum'] : undefined,
    multipleOf: typeof schema['multipleOf'] === 'number' ? schema['multipleOf'] : undefined,
    minItems: typeof schema['minItems'] === 'number' ? schema['minItems'] : undefined,
    maxItems: typeof schema['maxItems'] === 'number' ? schema['maxItems'] : undefined,
    uniqueItems: schema['uniqueItems'] === true ? true : undefined,
    additionalProperties: schema['additionalProperties'] === false ? false : undefined,
    enumValues: Array.isArray(schema['enum']) ? schema['enum'].map(v => String(v)) : undefined,
    defaultValue: schema['default'] !== undefined ? String(schema['default']) : undefined,
    xForeignKey: typeof schema['x-foreign-key'] === 'string' ? schema['x-foreign-key'] : undefined,
    children: [],
  };

  if (type === 'object' && schema['properties'] && typeof schema['properties'] === 'object' && !Array.isArray(schema['properties'])) {
    const reqSet = new Set(Array.isArray(schema['required']) ? schema['required'].map(String) : []);
    for (const [propName, propVal] of Object.entries(schema['properties'] as Record<string, unknown>)) {
      if (propVal && typeof propVal === 'object' && !Array.isArray(propVal)) {
        node.children.push(schemaObjectToNode(propVal as Record<string, unknown>, propName, reqSet.has(propName), rootSchema, seenRefs));
      }
    }
  }

  if (type === 'array') {
    const tupleSource = Array.isArray(schema['prefixItems'])
      ? schema['prefixItems']
      : Array.isArray(schema['items'])
        ? schema['items']
        : null;
    if (tupleSource) {
      node.isTuple = true;
      node.tupleItems = tupleSource
        .filter((s): s is Record<string, unknown> => Boolean(s && typeof s === 'object' && !Array.isArray(s)))
        .map((s, idx) => schemaObjectToNode(s, `item_${idx}`, true, rootSchema, seenRefs));
    } else if (schema['items'] && typeof schema['items'] === 'object' && !Array.isArray(schema['items'])) {
      node.itemsNode = schemaObjectToNode(schema['items'] as Record<string, unknown>, 'item', true, rootSchema, seenRefs);
    } else {
      node.itemsNode = { id: nextDesignerId('js'), name: 'item', type: 'string', required: true, children: [] };
    }
  }

  return node;
}

function isValidNodeType(t: string): t is JsonSchemaNodeType {
  return t === 'object' || t === 'array' || t === 'string' || t === 'integer' || t === 'number' || t === 'boolean' || t === 'null';
}

function inferFormatFromValue(val: string): JsonSchemaStringFormat {
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val)) return 'uuid';
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}/.test(val)) return 'date-time';
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return 'date';
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) return 'email';
  if (/^[a-z][a-z0-9+.-]*:\/\/\S+$/i.test(val)) return 'uri';
  if (/^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/.test(val)) return 'ipv4';
  return '';
}

function sampleDataToNode(val: unknown, name: string, required: boolean): JsonSchemaNode {
  if (val === null) {
    return { id: nextDesignerId('js'), name, type: 'null', required, children: [] };
  }
  if (typeof val === 'boolean') {
    return { id: nextDesignerId('js'), name, type: 'boolean', required, children: [] };
  }
  if (typeof val === 'number') {
    return { id: nextDesignerId('js'), name, type: Number.isInteger(val) ? 'integer' : 'number', required, children: [] };
  }
  if (typeof val === 'string') {
    const format = inferFormatFromValue(val);
    return { id: nextDesignerId('js'), name, type: 'string', required, format: format || undefined, children: [] };
  }
  if (Array.isArray(val)) {
    const itemsNode = val.length > 0
      ? sampleDataToNode(val[0], 'item', true)
      : { id: nextDesignerId('js'), name: 'item', type: 'string' as const, required: true, children: [] };
    return { id: nextDesignerId('js'), name, type: 'array', required, children: [], itemsNode };
  }
  const obj = val as Record<string, unknown>;
  const children = Object.entries(obj).map(([k, v]) => sampleDataToNode(v, k, v !== null && v !== undefined));
  return {
    id: nextDesignerId('js'),
    name,
    type: 'object',
    required,
    additionalProperties: false,
    children,
  };
}

/** Parses either an existing JSON Schema (Draft 2020-12 or Draft-07) or a sample JSON payload into a visual JsonSchemaDocument. */
export function parseJsonSchemaOrDataToDoc(rawJson: string): {
  doc: JsonSchemaDocument;
  sourceKind: 'schema' | 'sample-json';
} {
  const parsed = JSON.parse(rawJson);
  if (parsed === null || typeof parsed !== 'object') {
    throw new Error('JSON input must be an object or array');
  }

  const obj = !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  const looksLikeSchema = Boolean(
    obj &&
    (typeof obj['$schema'] === 'string' ||
      obj['$defs'] ||
      obj['definitions'] ||
      (obj['properties'] && typeof obj['properties'] === 'object' && (obj['type'] === 'object' || !('type' in obj) || typeof obj['type'] === 'string' || Array.isArray(obj['type']))))
  );

  if (looksLikeSchema && obj) {
    const draftStr = typeof obj['$schema'] === 'string' && obj['$schema'].includes('draft-07')
      ? 'http://json-schema.org/draft-07/schema#'
      : 'https://json-schema.org/draft/2020-12/schema';
    const root = schemaObjectToNode(obj, 'root', true, obj);

    const defsRaw = (obj['$defs'] ?? obj['definitions']) as Record<string, unknown> | undefined;
    const defs: Record<string, JsonSchemaNode> = {};
    if (defsRaw && typeof defsRaw === 'object' && !Array.isArray(defsRaw)) {
      for (const [k, v] of Object.entries(defsRaw)) {
        if (v && typeof v === 'object' && !Array.isArray(v)) {
          defs[k] = schemaObjectToNode(v as Record<string, unknown>, k, true, obj);
        }
      }
    }

    return {
      sourceKind: 'schema',
      doc: autoLayoutJsonSchemaGraph({
        schemaVersion: draftStr,
        title: typeof obj['title'] === 'string' ? obj['title'] : 'SchemaModel',
        description: typeof obj['description'] === 'string' ? obj['description'] : '',
        root,
        defs,
        nodePositions: {},
      }),
    };
  }

  const root = sampleDataToNode(parsed, 'root', true);
  return {
    sourceKind: 'sample-json',
    doc: autoLayoutJsonSchemaGraph({
      schemaVersion: 'https://json-schema.org/draft/2020-12/schema',
      title: 'InferredSchema',
      description: 'Inferred from sample JSON payload',
      root,
      defs: {},
      nodePositions: {},
    }),
  };
}

/** Generates a realistic valid sample JSON value matching a JsonSchemaNode tree (including nullable & tuples). */
export function generateSamplePayloadFromNode(
  node: JsonSchemaNode,
  index = 0,
  defs?: Record<string, JsonSchemaNode>
): unknown {
  if (node.refTarget && defs?.[node.refTarget]) {
    return generateSamplePayloadFromNode(defs[node.refTarget], index, defs);
  }
  if (node.enumValues && node.enumValues.length > 0) {
    return parseTypedLiteral(node.enumValues[index % node.enumValues.length], node.type);
  }
  if (node.defaultValue !== undefined && node.defaultValue.trim() !== '') {
    return parseTypedLiteral(node.defaultValue, node.type);
  }

  switch (node.type) {
    case 'null':
      return null;
    case 'boolean':
      return index % 2 === 0;
    case 'integer':
    case 'number': {
      const min = typeof node.minimum === 'number' ? node.minimum : (node.type === 'integer' ? 1 : 10.5);
      const max = typeof node.maximum === 'number' ? node.maximum : min + 100;
      let val = node.type === 'integer' ? Math.ceil(min) + index : Number((min + index * 1.25).toFixed(2));
      if (node.multipleOf && node.multipleOf > 0) {
        val = Math.ceil(min / node.multipleOf) * node.multipleOf;
      }
      if (val > max) val = min;
      return val;
    }
    case 'string': {
      const fmt = node.format || '';
      const lower = node.name.toLowerCase();
      let str = 'sample';
      if (fmt === 'uuid' || lower.includes('uuid') || lower === 'id' || lower.endsWith('id')) {
        str = `550e8400-e29b-41d4-a716-44665544000${index % 10}`;
      } else if (fmt === 'email' || lower.includes('email')) {
        str = `user${index > 0 ? index : ''}@example.com`;
      } else if (fmt === 'date-time' || lower.endsWith('at')) {
        str = '2026-06-15T10:30:00Z';
      } else if (fmt === 'date' || lower.includes('date')) {
        str = '2026-06-15';
      } else if (fmt === 'uri' || lower.includes('url')) {
        str = 'https://example.com/resource';
      } else if (fmt === 'ipv4') {
        str = '10.24.0.10';
      } else if (node.pattern) {
        str = node.pattern.includes('[A-Z0-9-]') ? `SKU-${100 + index}` : 'ABC-123';
      } else if (lower.includes('name')) {
        str = 'Ada Lovelace';
      } else if (lower.includes('sku')) {
        str = `SKU-${100 + index}`;
      } else {
        str = `${node.name || 'value'}_${index + 1}`;
      }

      if (typeof node.minLength === 'number' && str.length < node.minLength) {
        str = str.padEnd(node.minLength, 'x');
      }
      if (typeof node.maxLength === 'number' && str.length > node.maxLength) {
        str = str.slice(0, Math.max(0, node.maxLength));
      }
      return str;
    }
    case 'array': {
      if (node.isTuple && node.tupleItems?.length) {
        return node.tupleItems.map((item, idx) => generateSamplePayloadFromNode(item, idx, defs));
      }
      const count = Math.max(1, node.minItems ?? 1);
      const itemSchema: JsonSchemaNode = node.itemsNode ?? {
        id: 'tmp',
        name: 'item',
        type: 'string',
        required: true,
        children: [],
      };
      const out: unknown[] = [];
      for (let i = 0; i < count; i++) {
        out.push(generateSamplePayloadFromNode(itemSchema, i, defs));
      }
      return out;
    }
    case 'object': {
      const obj: Record<string, unknown> = {};
      for (const child of node.children) {
        obj[child.name || 'property'] = generateSamplePayloadFromNode(child, index, defs);
      }
      return obj;
    }
  }
}

/** Builds a visual node-and-edge graph representation of nested JSON Schema objects/arrays. */
export function buildJsonSchemaGraph(doc: JsonSchemaDocument): {
  nodes: JsonGraphNode[];
  edges: JsonGraphEdge[];
} {
  const nodes: JsonGraphNode[] = [];
  const rawEdges: Array<{
    id: string;
    fromNodeId: string;
    fromFieldIndex: number;
    toNodeId: string;
    label: string;
    isArray: boolean;
  }> = [];

  let colorIdx = 0;

  const visitContainer = (node: JsonSchemaNode, title: string, subtitle: string) => {
    const pos = doc.nodePositions[node.id] ?? { x: 40 + nodes.length * 320, y: 44 };
    const fields: JsonGraphFieldRow[] = [];

    if (node.type === 'object') {
      node.children.forEach((child, idx) => {
        let childTarget: JsonSchemaNode | undefined;
        let isArray = false;
        let typeLabel: string = child.refTarget ? `$ref:${child.refTarget}` : child.type;

        if (!child.refTarget && child.type === 'object') {
          childTarget = child;
          typeLabel = `object (${child.children.length})`;
        } else if (!child.refTarget && child.type === 'array') {
          isArray = true;
          if (child.isTuple && child.tupleItems) {
            typeLabel = `tuple[${child.tupleItems.length}]`;
          } else {
            const itemType = child.itemsNode?.type ?? 'any';
            typeLabel = `${itemType}[]`;
            if (child.itemsNode && child.itemsNode.type === 'object') {
              childTarget = child.itemsNode;
            }
          }
        }
        if (child.nullable) typeLabel += ' | null';

        fields.push({
          id: child.id,
          name: child.name,
          typeLabel,
          required: child.required,
          format: child.format || (child.enumValues?.length ? 'enum' : undefined),
          childNodeId: childTarget?.id,
        });

        if (childTarget) {
          rawEdges.push({
            id: `edge_${node.id}_${childTarget.id}`,
            fromNodeId: node.id,
            fromFieldIndex: idx,
            toNodeId: childTarget.id,
            label: isArray ? `[ ] ${child.name}` : child.name,
            isArray,
          });
        }
      });
    } else if (node.type === 'array') {
      const itemType = node.itemsNode?.type ?? 'string';
      const targetObj = node.itemsNode?.type === 'object' ? node.itemsNode : undefined;
      fields.push({
        id: node.itemsNode?.id ?? `${node.id}_items`,
        name: 'items[]',
        typeLabel: itemType,
        required: true,
        childNodeId: targetObj?.id,
      });
      if (targetObj) {
        rawEdges.push({
          id: `edge_${node.id}_${targetObj.id}`,
          fromNodeId: node.id,
          fromFieldIndex: 0,
          toNodeId: targetObj.id,
          label: 'items[]',
          isArray: true,
        });
      }
    }

    nodes.push({
      id: node.id,
      title,
      subtitle,
      x: pos.x,
      y: pos.y,
      color: TABLE_ACCENT_COLORS[colorIdx % TABLE_ACCENT_COLORS.length],
      fields,
    });
    colorIdx += 1;

    if (node.type === 'object') {
      for (const child of node.children) {
        if (!child.refTarget && child.type === 'object') {
          visitContainer(child, child.name || 'object', 'nested object');
        } else if (!child.refTarget && child.type === 'array' && child.itemsNode?.type === 'object') {
          visitContainer(child.itemsNode, `${child.name}[]`, 'array item object');
        }
      }
    } else if (node.type === 'array' && node.itemsNode?.type === 'object') {
      visitContainer(node.itemsNode, 'items[]', 'array item object');
    }
  };

  visitContainer(doc.root, doc.title || 'Root', doc.root.type === 'array' ? 'root array' : 'root object');

  const nodeMap = new Map(nodes.map(n => [n.id, n]));
  const edges: JsonGraphEdge[] = rawEdges
    .map(e => {
      const from = nodeMap.get(e.fromNodeId);
      const to = nodeMap.get(e.toNodeId);
      if (!from || !to) return null;
      const startY = from.y + JSON_GRAPH_HEADER_HEIGHT + e.fromFieldIndex * JSON_GRAPH_ROW_HEIGHT + JSON_GRAPH_ROW_HEIGHT / 2;
      const endY = to.y + JSON_GRAPH_HEADER_HEIGHT / 2;
      const fromRight = from.x + JSON_GRAPH_NODE_WIDTH / 2 <= to.x + JSON_GRAPH_NODE_WIDTH / 2;
      const startX = fromRight ? from.x + JSON_GRAPH_NODE_WIDTH : from.x;
      const endX = fromRight ? to.x : to.x + JSON_GRAPH_NODE_WIDTH;
      const dx = Math.max(52, Math.abs(endX - startX) * 0.45);
      const cp1x = fromRight ? startX + dx : startX - dx;
      const cp2x = fromRight ? endX - dx : endX + dx;
      return {
        ...e,
        path: `M ${startX} ${startY} C ${cp1x} ${startY}, ${cp2x} ${endY}, ${endX} ${endY}`,
        midX: (startX + endX) / 2,
        midY: (startY + endY) / 2,
      };
    })
    .filter((x): x is JsonGraphEdge => x !== null);

  return { nodes, edges };
}

/** Auto-positions nested object/array schema cards cleanly on the visual schema canvas. */
export function autoLayoutJsonSchemaGraph(doc: JsonSchemaDocument): JsonSchemaDocument {
  const positions: Record<string, { x: number; y: number }> = {};
  const depthBuckets = new Map<number, Array<{ id: string; rows: number }>>();

  const collect = (node: JsonSchemaNode, depth: number) => {
    const rows = node.type === 'object' ? Math.max(1, node.children.length) : 1;
    if (!depthBuckets.has(depth)) depthBuckets.set(depth, []);
    depthBuckets.get(depth)!.push({ id: node.id, rows });

    if (node.type === 'object') {
      for (const child of node.children) {
        if (!child.refTarget && child.type === 'object') collect(child, depth + 1);
        else if (!child.refTarget && child.type === 'array' && child.itemsNode?.type === 'object') collect(child.itemsNode, depth + 1);
      }
    } else if (node.type === 'array' && node.itemsNode?.type === 'object') {
      collect(node.itemsNode, depth + 1);
    }
  };

  collect(doc.root, 0);

  for (const [depth, items] of depthBuckets.entries()) {
    let curY = 42;
    for (const item of items) {
      positions[item.id] = { x: 40 + depth * 330, y: curY };
      curY += JSON_GRAPH_HEADER_HEIGHT + item.rows * JSON_GRAPH_ROW_HEIGHT + 52;
    }
  }

  return { ...doc, nodePositions: positions };
}

function sqlColumnToJsonNode(
  col: DbColumn,
  fkTarget?: { tableName: string; colName: string; refKey?: string }
): JsonSchemaNode {
  const base = col.type.toUpperCase().replace(/\(.*\)/, '').trim();
  let type: JsonSchemaNodeType = 'string';
  let format: JsonSchemaStringFormat = '';
  let maxLength: number | undefined;

  if (base === 'INT' || base === 'BIGINT' || base === 'SMALLINT' || base === 'TINYINT' || base === 'SERIAL' || base === 'BIGSERIAL') {
    type = 'integer';
  } else if (base === 'DECIMAL' || base === 'NUMERIC' || base === 'FLOAT' || base === 'DOUBLE' || base === 'REAL' || base === 'MONEY') {
    type = 'number';
  } else if (base === 'BOOLEAN' || base === 'BOOL' || base === 'BIT') {
    type = 'boolean';
  } else if (base === 'UUID' || base === 'UNIQUEIDENTIFIER') {
    format = 'uuid';
  } else if (base === 'DATE') {
    format = 'date';
  } else if (base === 'DATETIME' || base === 'DATETIME2' || base === 'TIMESTAMP' || base === 'TIMESTAMPTZ' || base === 'DATETIMEOFFSET') {
    format = 'date-time';
  } else if (base === 'JSON' || base === 'JSONB') {
    type = 'object';
  } else {
    if (col.name.toLowerCase().includes('email')) format = 'email';
    if ((base === 'VARCHAR' || base === 'NVARCHAR' || base === 'CHAR') && col.length && /^\d+$/.test(col.length.trim())) {
      maxLength = Number.parseInt(col.length.trim(), 10);
    }
  }

  return {
    id: nextDesignerId('js'),
    name: col.name,
    type,
    required: !col.nullable || col.primaryKey,
    nullable: col.nullable && !col.primaryKey ? true : undefined,
    readOnly: col.autoIncrement ? true : undefined,
    format: format || undefined,
    maxLength,
    xForeignKey: fkTarget ? `${fkTarget.tableName}.${fkTarget.colName}` : undefined,
    description: col.comment || undefined,
    children: [],
  };
}

/** Converts a SQL DbTable (and optional full DbSchemaModel for FK annotations/$defs) into a JSON Schema document. */
export function dbTableToJsonSchemaDoc(table: DbTable, fullModel?: DbSchemaModel): JsonSchemaDocument {
  const defs: Record<string, JsonSchemaNode> = {};
  const fkMap = new Map<string, { tableName: string; colName: string; refKey: string }>();

  if (fullModel) {
    for (const rel of fullModel.relations.filter(r => r.fromTableId === table.id)) {
      const targetTbl = fullModel.tables.find(t => t.id === rel.toTableId);
      if (!targetTbl) continue;
      const { fromIds, toIds } = getRelationColumnPairs(rel);
      fromIds.forEach((fid, idx) => {
        const toCol = targetTbl.columns.find(c => c.id === toIds[idx]);
        if (toCol) {
          const refKey = `${toPascalName(targetTbl.name)}_${toPascalName(toCol.name)}`;
          fkMap.set(fid, { tableName: targetTbl.name, colName: toCol.name, refKey });
          if (!defs[refKey]) {
            defs[refKey] = sqlColumnToJsonNode(toCol);
          }
        }
      });
    }
  }

  const children: JsonSchemaNode[] = table.columns.map(col => {
    const fk = fkMap.get(col.id);
    const node = sqlColumnToJsonNode(col, fk);
    if (fk) {
      node.refTarget = fk.refKey;
    }
    return node;
  });

  const pascal = toPascalName(table.name);

  return autoLayoutJsonSchemaGraph({
    schemaVersion: 'https://json-schema.org/draft/2020-12/schema',
    title: pascal,
    description: table.comment || `JSON Schema derived from ${table.name} table`,
    root: {
      id: nextDesignerId('js'),
      name: 'root',
      type: 'object',
      required: true,
      additionalProperties: false,
      children,
    },
    defs,
    nodePositions: {},
  });
}

function toPascalName(raw: string): string {
  return raw
    .split(/[_\-\s]+/)
    .filter(Boolean)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1))
    .join('') || 'TableModel';
}

function toSnakeName(raw: string): string {
  return raw
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^A-Za-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toLowerCase() || 'field';
}

function jsonNodeToSqlColumn(node: JsonSchemaNode): { type: string; length?: string } {
  if (node.type === 'integer') return { type: 'INT' };
  if (node.type === 'number') return { type: 'DECIMAL', length: '18,2' };
  if (node.type === 'boolean') return { type: 'BOOLEAN' };
  if (node.type === 'string') {
    if (node.format === 'uuid') return { type: 'UUID' };
    if (node.format === 'date') return { type: 'DATE' };
    if (node.format === 'date-time') return { type: 'TIMESTAMPTZ' };
    if (node.maxLength && node.maxLength > 0) return { type: 'VARCHAR', length: String(node.maxLength) };
    return { type: 'VARCHAR', length: '255' };
  }
  return { type: 'JSONB' };
}

/** Converts a JsonSchemaDocument (including nested objects & arrays) into a relational DbSchemaModel with FK links. */
export function jsonSchemaDocToDbModel(doc: JsonSchemaDocument): DbSchemaModel {
  const tables: DbTable[] = [];
  const relations: DbRelation[] = [];
  let colorIdx = 0;

  const buildTable = (node: JsonSchemaNode, rawName: string, parentTable?: DbTable): DbTable => {
    const tableName = toSnakeName(rawName || 'root_table');
    const cols: DbColumn[] = [];
    const pkCol: DbColumn = {
      id: nextDesignerId('col'),
      name: 'id',
      type: 'BIGINT',
      nullable: false,
      primaryKey: true,
      unique: false,
      autoIncrement: true,
    };
    cols.push(pkCol);

    const tbl: DbTable = {
      id: nextDesignerId('tbl'),
      name: tableName,
      x: 40,
      y: 40,
      color: TABLE_ACCENT_COLORS[colorIdx % TABLE_ACCENT_COLORS.length],
      comment: node.description,
      columns: cols,
      indexes: [],
    };
    colorIdx += 1;
    tables.push(tbl);

    if (parentTable) {
      const parentPk = parentTable.columns.find(c => c.primaryKey) ?? parentTable.columns[0];
      const fkCol: DbColumn = {
        id: nextDesignerId('col'),
        name: `${parentTable.name}_id`,
        type: parentPk.type,
        length: parentPk.length,
        nullable: false,
        primaryKey: false,
        unique: false,
        autoIncrement: false,
      };
      cols.push(fkCol);
      relations.push({
        id: nextDesignerId('rel'),
        name: `fk_${tableName}_${parentTable.name}`,
        fromTableId: tbl.id,
        fromColumnId: fkCol.id,
        toTableId: parentTable.id,
        toColumnId: parentPk.id,
        cardinality: 'N:1',
        onDelete: 'CASCADE',
        onUpdate: 'NO ACTION',
      });
    }

    const sourceChildren = node.type === 'object' ? node.children : (node.itemsNode?.type === 'object' ? node.itemsNode.children : []);
    for (const child of sourceChildren) {
      const resolvedChild = child.refTarget && doc.defs?.[child.refTarget]
        ? { ...doc.defs[child.refTarget], name: child.name, required: child.required }
        : child;
      const colName = toSnakeName(resolvedChild.name);
      if (colName === 'id' && cols.some(c => c.name === 'id')) continue;

      if (resolvedChild.type === 'object') {
        buildTable(resolvedChild, `${tableName}_${colName}`, tbl);
        continue;
      }
      if (resolvedChild.type === 'array' && resolvedChild.itemsNode?.type === 'object') {
        buildTable(resolvedChild.itemsNode, colName, tbl);
        continue;
      }
      const mapped = jsonNodeToSqlColumn(resolvedChild);
      cols.push({
        id: nextDesignerId('col'),
        name: colName,
        type: mapped.type,
        length: mapped.length,
        nullable: !resolvedChild.required || Boolean(resolvedChild.nullable),
        primaryKey: false,
        unique: false,
        autoIncrement: Boolean(resolvedChild.readOnly && (mapped.type === 'INT' || mapped.type === 'BIGINT')),
        defaultValue: resolvedChild.defaultValue !== undefined ? (resolvedChild.type === 'string' ? `'${resolvedChild.defaultValue}'` : resolvedChild.defaultValue) : undefined,
        comment: resolvedChild.description,
      });
    }

    return tbl;
  };

  buildTable(doc.root, doc.title || 'root_model');
  return autoLayoutDbTables({ tables, relations });
}

export function escapeJsonPointerSegment(seg: string): string {
  return seg.replace(/~/g, '~0').replace(/\//g, '~1');
}

/** Computes the RFC 6901 JSON Pointer inside a JSON Schema document (e.g. #/properties/customer/properties/email). */
export function buildJsonSchemaPointer(
  root: JsonSchemaNode,
  targetId: string,
  isDraft07 = false
): string {
  const walk = (node: JsonSchemaNode, pointer: string): string | null => {
    if (node.id === targetId) return pointer;
    if (node.type === 'object') {
      for (const child of node.children) {
        const hit = walk(child, `${pointer}/properties/${escapeJsonPointerSegment(child.name || 'property')}`);
        if (hit) return hit;
      }
    } else if (node.type === 'array') {
      if (node.isTuple && node.tupleItems) {
        const key = isDraft07 ? 'items' : 'prefixItems';
        for (let i = 0; i < node.tupleItems.length; i++) {
          const hit = walk(node.tupleItems[i], `${pointer}/${key}/${i}`);
          if (hit) return hit;
        }
      } else if (node.itemsNode) {
        const hit = walk(node.itemsNode, `${pointer}/items`);
        if (hit) return hit;
      }
    }
    return null;
  };
  return walk(root, '#') ?? '#';
}

/** Deep clones a JsonSchemaNode subtree, assigning fresh designer IDs to every node. */
export function cloneJsonSchemaNode(node: JsonSchemaNode, overrideName?: string): JsonSchemaNode {
  return {
    ...node,
    id: nextDesignerId('js'),
    name: overrideName ?? node.name,
    enumValues: node.enumValues ? [...node.enumValues] : undefined,
    children: node.children.map(c => cloneJsonSchemaNode(c)),
    itemsNode: node.itemsNode ? cloneJsonSchemaNode(node.itemsNode) : undefined,
    tupleItems: node.tupleItems ? node.tupleItems.map(t => cloneJsonSchemaNode(t)) : undefined,
  };
}

/** Extracts a node into doc.defs and replaces the original occurrence with a $ref pointing to it. */
export function extractSchemaNodeToDef(doc: JsonSchemaDocument, nodeId: string): { doc: JsonSchemaDocument; defKey: string } | null {
  if (doc.root.id === nodeId) return null;

  let target: JsonSchemaNode | null = null;
  const findNode = (n: JsonSchemaNode): void => {
    if (target) return;
    if (n.id === nodeId) {
      target = n;
      return;
    }
    for (const c of n.children) findNode(c);
    if (n.itemsNode) findNode(n.itemsNode);
    if (n.tupleItems) n.tupleItems.forEach(findNode);
  };
  findNode(doc.root);
  if (!target) return null;

  const picked = target as JsonSchemaNode;
  const existingDefs = doc.defs ?? {};
  const baseKey = toPascalName(picked.name || 'ExtractedDef');
  let defKey = baseKey;
  let suffix = 2;
  while (Object.hasOwn(existingDefs, defKey)) {
    defKey = `${baseKey}_${suffix++}`;
  }

  const defNode: JsonSchemaNode = {
    ...cloneJsonSchemaNode(picked, defKey),
    refTarget: undefined,
    required: true,
  };

  const replaceTree = (n: JsonSchemaNode): JsonSchemaNode => {
    if (n.id === nodeId) {
      return {
        id: n.id,
        name: n.name,
        type: n.type,
        required: n.required,
        nullable: n.nullable,
        readOnly: n.readOnly,
        description: n.description,
        refTarget: defKey,
        children: [],
      };
    }
    return {
      ...n,
      children: n.children.map(replaceTree),
      itemsNode: n.itemsNode ? replaceTree(n.itemsNode) : undefined,
      tupleItems: n.tupleItems?.map(replaceTree),
    };
  };

  return {
    defKey,
    doc: {
      ...doc,
      root: replaceTree(doc.root),
      defs: { ...existingDefs, [defKey]: defNode },
    },
  };
}
