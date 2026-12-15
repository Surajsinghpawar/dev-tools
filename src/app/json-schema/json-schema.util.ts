export interface SchemaValidationResult {
  valid: boolean;
  errors: string[];
}

const FORMAT_RE: Record<string, RegExp> = {
  email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  uuid: /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  date: /^\d{4}-\d{2}-\d{2}$/,
  'date-time': /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:?\d{2})$/,
  ipv4: /^(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/,
  uri: /^[a-z][a-z0-9+.-]*:\/\/\S+$/i,
};

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, idx) => deepEqual(item, b[idx]));
  }
  if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
    const ka = Object.keys(a as Record<string, unknown>);
    const kb = Object.keys(b as Record<string, unknown>);
    return (
      ka.length === kb.length &&
      ka.every(k => Object.prototype.hasOwnProperty.call(b, k) && deepEqual((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k]))
    );
  }
  return false;
}

function resolveRef(ref: string, root: Record<string, unknown>): Record<string, unknown> | null {
  if (ref === '#') return root;
  if (!ref.startsWith('#/')) return null;
  let parts: string[];
  try {
    parts = ref.slice(2).split('/').map(segment =>
      decodeURIComponent(segment).replace(/~1/g, '/').replace(/~0/g, '~')
    );
  } catch {
    return null;
  }
  let cur: unknown = root;
  for (const part of parts) {
    if (!cur || typeof cur !== 'object') return null;
    if (Array.isArray(cur)) {
      if (!/^(0|[1-9]\d*)$/.test(part)) return null;
      cur = cur[Number(part)];
    } else {
      if (!Object.prototype.hasOwnProperty.call(cur, part)) return null;
      cur = (cur as Record<string, unknown>)[part];
    }
  }
  return cur && typeof cur === 'object' && !Array.isArray(cur) ? (cur as Record<string, unknown>) : null;
}

function matchesSchemaType(value: unknown, expected: string): boolean {
  if (expected === 'null') return value === null;
  if (expected === 'boolean') return typeof value === 'boolean';
  if (expected === 'string') return typeof value === 'string';
  if (expected === 'number') return typeof value === 'number' && !Number.isNaN(value);
  if (expected === 'integer') return typeof value === 'number' && Number.isInteger(value);
  if (expected === 'array') return Array.isArray(value);
  if (expected === 'object') return typeof value === 'object' && value !== null && !Array.isArray(value);
  return true;
}

/** Validates JSON value against JSON Schema (Draft-07 / 2020-12 subset with $ref, format, additionalProperties, combinators). */
export function validateAgainstSchema(
  value: unknown,
  schemaInput: Record<string, unknown>,
  path = '$',
  errors: string[] = [],
  rootSchema: Record<string, unknown> = schemaInput,
  depth = 0
): string[] {
  if (depth > 32) {
    errors.push(`${path}: max schema recursion depth reached`);
    return errors;
  }

  let schema = schemaInput;
  if (typeof schema['$ref'] === 'string') {
    const ref = schema['$ref'];
    const resolved = resolveRef(ref, rootSchema);
    if (!resolved) {
      errors.push(ref.startsWith('#')
        ? `${path}: local $ref "${ref}" did not resolve to a schema object. Check that the JSON Pointer path and escaped tokens exist.`
        : `${path}: $ref "${ref}" is not supported here. Use a local JSON Pointer reference such as "#/$defs/Name"; remote URLs and named anchors are not resolved.`);
      return errors;
    }
    schema = { ...resolved, ...schema };
    delete schema['$ref'];
  }

  if (schema['const'] !== undefined && !deepEqual(value, schema['const'])) {
    errors.push(`${path}: expected constant ${JSON.stringify(schema['const'])}`);
  }

  if (Array.isArray(schema['enum']) && !schema['enum'].some(item => deepEqual(item, value))) {
    errors.push(`${path}: value ${JSON.stringify(value)} is not in enum [${schema['enum'].map(e => JSON.stringify(e)).join(', ')}]`);
  }

  if (schema['type'] !== undefined) {
    const types = Array.isArray(schema['type']) ? schema['type'] : [schema['type']];
    const matches = types.some(t => typeof t === 'string' && matchesSchemaType(value, t));
    if (!matches) {
      const actual = value === null ? 'null' : Array.isArray(value) ? 'array' : typeof value;
      errors.push(`${path}: expected type "${types.join(' | ')}", got "${actual}"`);
      return errors;
    }
  }

  if (typeof value === 'string') {
    if (typeof schema['minLength'] === 'number' && value.length < schema['minLength']) {
      errors.push(`${path}: string length ${value.length} is less than minLength ${schema['minLength']}`);
    }
    if (typeof schema['maxLength'] === 'number' && value.length > schema['maxLength']) {
      errors.push(`${path}: string length ${value.length} exceeds maxLength ${schema['maxLength']}`);
    }
    if (typeof schema['pattern'] === 'string') {
      try {
        if (!new RegExp(schema['pattern']).test(value)) {
          errors.push(`${path}: string does not match pattern /${schema['pattern']}/`);
        }
      } catch {
        errors.push(`${path}: invalid schema pattern /${schema['pattern']}/`);
      }
    }
    if (typeof schema['format'] === 'string') {
      const re = FORMAT_RE[schema['format']];
      if (re && !re.test(value)) {
        errors.push(`${path}: string "${value}" failed format "${schema['format']}"`);
      }
    }
  }

  if (typeof value === 'number') {
    if (typeof schema['minimum'] === 'number' && value < schema['minimum']) {
      errors.push(`${path}: value ${value} is less than minimum ${schema['minimum']}`);
    }
    if (typeof schema['exclusiveMinimum'] === 'number' && value <= schema['exclusiveMinimum']) {
      errors.push(`${path}: value ${value} must be > ${schema['exclusiveMinimum']}`);
    }
    if (typeof schema['maximum'] === 'number' && value > schema['maximum']) {
      errors.push(`${path}: value ${value} exceeds maximum ${schema['maximum']}`);
    }
    if (typeof schema['exclusiveMaximum'] === 'number' && value >= schema['exclusiveMaximum']) {
      errors.push(`${path}: value ${value} must be < ${schema['exclusiveMaximum']}`);
    }
    if (typeof schema['multipleOf'] === 'number' && schema['multipleOf'] > 0) {
      const rem = Math.abs(value % schema['multipleOf']);
      if (rem > 1e-9 && Math.abs(rem - schema['multipleOf']) > 1e-9) {
        errors.push(`${path}: value ${value} is not a multiple of ${schema['multipleOf']}`);
      }
    }
  }

  if (Array.isArray(value)) {
    if (typeof schema['minItems'] === 'number' && value.length < schema['minItems']) {
      errors.push(`${path}: array has ${value.length} items, fewer than minItems ${schema['minItems']}`);
    }
    if (typeof schema['maxItems'] === 'number' && value.length > schema['maxItems']) {
      errors.push(`${path}: array has ${value.length} items, more than maxItems ${schema['maxItems']}`);
    }
    if (schema['uniqueItems'] === true) {
      for (let i = 0; i < value.length; i++) {
        if (value.findIndex(v => deepEqual(v, value[i])) !== i) {
          errors.push(`${path}: array items must be unique (duplicate at [${i}])`);
          break;
        }
      }
    }
    const prefixItems = schema['prefixItems'];
    const items = schema['items'];
    if (Array.isArray(prefixItems)) {
      prefixItems.forEach((subSchema, index) => {
        if (index < value.length && subSchema && typeof subSchema === 'object') {
          validateAgainstSchema(value[index], subSchema as Record<string, unknown>, `${path}[${index}]`, errors, rootSchema, depth + 1);
        }
      });
      if (items === false && value.length > prefixItems.length) {
        errors.push(`${path}: array has ${value.length} items, exceeding prefixItems tuple length ${prefixItems.length}`);
      } else if (items && typeof items === 'object' && !Array.isArray(items)) {
        for (let index = prefixItems.length; index < value.length; index++) {
          validateAgainstSchema(value[index], items as Record<string, unknown>, `${path}[${index}]`, errors, rootSchema, depth + 1);
        }
      }
    } else if (items && typeof items === 'object' && !Array.isArray(items)) {
      value.forEach((item, index) => {
        validateAgainstSchema(item, items as Record<string, unknown>, `${path}[${index}]`, errors, rootSchema, depth + 1);
      });
    } else if (Array.isArray(items)) {
      items.forEach((subSchema, index) => {
        if (index < value.length && subSchema && typeof subSchema === 'object') {
          validateAgainstSchema(value[index], subSchema as Record<string, unknown>, `${path}[${index}]`, errors, rootSchema, depth + 1);
        }
      });
      const addlItems = schema['additionalItems'];
      if (addlItems === false && value.length > items.length) {
        errors.push(`${path}: array has ${value.length} items, exceeding tuple length ${items.length}`);
      } else if (addlItems && typeof addlItems === 'object' && !Array.isArray(addlItems)) {
        for (let index = items.length; index < value.length; index++) {
          validateAgainstSchema(value[index], addlItems as Record<string, unknown>, `${path}[${index}]`, errors, rootSchema, depth + 1);
        }
      }
    }
  }

  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>;
    const objKeys = Object.keys(obj);
    if (typeof schema['minProperties'] === 'number' && objKeys.length < schema['minProperties']) {
      errors.push(`${path}: object has ${objKeys.length} properties, fewer than minProperties ${schema['minProperties']}`);
    }
    if (typeof schema['maxProperties'] === 'number' && objKeys.length > schema['maxProperties']) {
      errors.push(`${path}: object has ${objKeys.length} properties, more than maxProperties ${schema['maxProperties']}`);
    }
    if (Array.isArray(schema['required'])) {
      for (const reqKey of schema['required']) {
        if (typeof reqKey === 'string' && !Object.prototype.hasOwnProperty.call(obj, reqKey)) {
          errors.push(`${path}: missing required property "${reqKey}"`);
        }
      }
    }
    const props = (schema['properties'] && typeof schema['properties'] === 'object')
      ? (schema['properties'] as Record<string, unknown>)
      : {};
    for (const [key, propSchema] of Object.entries(props)) {
      if (Object.prototype.hasOwnProperty.call(obj, key) && propSchema && typeof propSchema === 'object' && !Array.isArray(propSchema)) {
        validateAgainstSchema(obj[key], propSchema as Record<string, unknown>, `${path}.${key}`, errors, rootSchema, depth + 1);
      }
    }
    const addl = schema['additionalProperties'];
    if (addl === false) {
      for (const key of objKeys) {
        if (!Object.prototype.hasOwnProperty.call(props, key)) {
          errors.push(`${path}.${key}: unexpected additional property "${key}"`);
        }
      }
    } else if (addl && typeof addl === 'object' && !Array.isArray(addl)) {
      for (const key of objKeys) {
        if (!Object.prototype.hasOwnProperty.call(props, key)) {
          validateAgainstSchema(obj[key], addl as Record<string, unknown>, `${path}.${key}`, errors, rootSchema, depth + 1);
        }
      }
    }
  }

  if (schema['not'] && typeof schema['not'] === 'object' && !Array.isArray(schema['not'])) {
    if (validateAgainstSchema(value, schema['not'] as Record<string, unknown>, path, [], rootSchema, depth + 1).length === 0) {
      errors.push(`${path}: value must NOT match the "not" schema`);
    }
  }

  if (Array.isArray(schema['allOf'])) {
    for (const sub of schema['allOf']) {
      if (sub && typeof sub === 'object' && !Array.isArray(sub)) {
        validateAgainstSchema(value, sub as Record<string, unknown>, path, errors, rootSchema, depth + 1);
      }
    }
  }
  if (Array.isArray(schema['anyOf'])) {
    const passed = schema['anyOf'].some(
      sub => sub && typeof sub === 'object' && !Array.isArray(sub) &&
        validateAgainstSchema(value, sub as Record<string, unknown>, path, [], rootSchema, depth + 1).length === 0
    );
    if (!passed) errors.push(`${path}: value does not match any of anyOf schemas`);
  }
  if (Array.isArray(schema['oneOf'])) {
    const passCount = schema['oneOf'].filter(
      sub => sub && typeof sub === 'object' && !Array.isArray(sub) &&
        validateAgainstSchema(value, sub as Record<string, unknown>, path, [], rootSchema, depth + 1).length === 0
    ).length;
    if (passCount !== 1) errors.push(`${path}: value must match exactly one of oneOf schemas (matched ${passCount})`);
  }

  return errors;
}

function inferStringFormat(val: string): string | undefined {
  if (FORMAT_RE['uuid'].test(val)) return 'uuid';
  if (FORMAT_RE['date-time'].test(val)) return 'date-time';
  if (FORMAT_RE['date'].test(val)) return 'date';
  if (FORMAT_RE['email'].test(val)) return 'email';
  if (FORMAT_RE['uri'].test(val)) return 'uri';
  if (FORMAT_RE['ipv4'].test(val)) return 'ipv4';
  return undefined;
}

function inferNodeSchema(val: unknown): Record<string, unknown> {
  if (val === null) return { type: 'null' };
  if (typeof val === 'boolean') return { type: 'boolean' };
  if (typeof val === 'number') return { type: Number.isInteger(val) ? 'integer' : 'number' };
  if (typeof val === 'string') {
    const fmt = inferStringFormat(val);
    return fmt ? { type: 'string', format: fmt } : { type: 'string' };
  }
  if (Array.isArray(val)) {
    if (val.length === 0) return { type: 'array', items: {} };
    const first = inferNodeSchema(val[0]);
    if (val.every(item => typeof item === typeof val[0] && item !== null && !Array.isArray(item))) {
      return { type: 'array', items: first };
    }
    return { type: 'array', items: first };
  }
  const obj = val as Record<string, unknown>;
  const properties: Record<string, unknown> = {};
  const required: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    properties[k] = inferNodeSchema(v);
    if (v !== null && v !== undefined) required.push(k);
  }
  return {
    type: 'object',
    properties,
    required,
    additionalProperties: false,
  };
}

/** Generates a Draft 2020-12 JSON Schema inferred from a sample JSON value. */
export function inferJsonSchema(value: unknown, title = 'Root'): Record<string, unknown> {
  return {
    $schema: 'https://json-schema.org/draft/2020-12/schema',
    title,
    ...inferNodeSchema(value),
  };
}
