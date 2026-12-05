import { Component, ElementRef, signal, ViewChild, ViewChildren, QueryList } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { copyToClipboard } from '../shared/clipboard';

interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const EXAMPLE_DATA = `{
  "name": "John Doe",
  "age": 30,
  "email": "john@example.com",
  "role": "admin",
  "address": {
    "city": "Chicago",
    "zip": "60601"
  },
  "tags": ["angular", "typescript"]
}`;

const EXAMPLE_SCHEMA = `{
  "type": "object",
  "required": ["name", "age", "email"],
  "properties": {
    "name": { "type": "string", "minLength": 2 },
    "age": { "type": "number", "minimum": 0, "maximum": 120 },
    "email": { "type": "string" },
    "role": { "type": "string", "enum": ["admin", "user", "guest"] },
    "address": {
      "type": "object",
      "properties": {
        "city": { "type": "string" },
        "zip": { "type": "string" }
      }
    },
    "tags": {
      "type": "array",
      "items": { "type": "string" }
    }
  }
}`;

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null || typeof a !== 'object') return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  const objA = a as Record<string, unknown>;
  const objB = b as Record<string, unknown>;
  const keysA = Object.keys(objA);
  const keysB = Object.keys(objB);
  if (keysA.length !== keysB.length) return false;
  return keysA.every(k => Object.hasOwn(objB, k) && deepEqual(objA[k], objB[k]));
}

function matchesSchemaType(data: unknown, expected: string): boolean {
  if (expected === 'null') return data === null;
  if (expected === 'array') return Array.isArray(data);
  if (expected === 'object') return typeof data === 'object' && data !== null && !Array.isArray(data);
  if (expected === 'integer') return typeof data === 'number' && Number.isInteger(data);
  if (expected === 'number') return typeof data === 'number' && Number.isFinite(data);
  return typeof data === expected;
}

export function validateAgainstSchema(data: any, schema: any, path = '$'): string[] {
  const errors: string[] = [];
  if (!schema || typeof schema !== 'object') return errors;

  if (schema.type) {
    const types: string[] = Array.isArray(schema.type) ? schema.type : [schema.type];
    const actualType = data === null ? 'null' : Array.isArray(data) ? 'array' : typeof data;
    if (!types.some(t => matchesSchemaType(data, t))) {
      errors.push(`${path}: expected type "${types.join(' | ')}", got "${actualType}"`);
      return errors;
    }
  }

  if (Array.isArray(schema.required) && typeof data === 'object' && data !== null && !Array.isArray(data)) {
    for (const req of schema.required) {
      if (!Object.hasOwn(data, req)) {
        errors.push(`${path}: missing required property "${req}"`);
      }
    }
  }

  if (schema.properties && typeof data === 'object' && data !== null && !Array.isArray(data)) {
    for (const [key, subSchema] of Object.entries(schema.properties)) {
      if (Object.hasOwn(data, key)) {
        errors.push(...validateAgainstSchema(data[key], subSchema, `${path}.${key}`));
      }
    }
  }

  if (schema.items && Array.isArray(data)) {
    data.forEach((item, i) =>
      errors.push(...validateAgainstSchema(item, schema.items, `${path}[${i}]`))
    );
  }

  if (schema.minimum !== undefined && typeof data === 'number' && data < schema.minimum)
    errors.push(`${path}: ${data} is less than minimum ${schema.minimum}`);

  if (schema.maximum !== undefined && typeof data === 'number' && data > schema.maximum)
    errors.push(`${path}: ${data} exceeds maximum ${schema.maximum}`);

  if (schema.minLength !== undefined && typeof data === 'string' && data.length < schema.minLength)
    errors.push(`${path}: length ${data.length} is less than minLength ${schema.minLength}`);

  if (schema.maxLength !== undefined && typeof data === 'string' && data.length > schema.maxLength)
    errors.push(`${path}: length ${data.length} exceeds maxLength ${schema.maxLength}`);

  if (Array.isArray(schema.enum) && !schema.enum.some((v: unknown) => deepEqual(v, data)))
    errors.push(`${path}: must be one of [${schema.enum.map((v: any) => JSON.stringify(v)).join(', ')}]`);

  if (schema.pattern !== undefined && typeof data === 'string') {
    try {
      if (!new RegExp(schema.pattern).test(data)) {
        errors.push(`${path}: does not match pattern "${schema.pattern}"`);
      }
    } catch (e: any) {
      errors.push(`${path}: invalid schema pattern "${schema.pattern}" (${e?.message ?? 'invalid regex'})`);
    }
  }

  return errors;
}

@Component({
  selector: 'app-json-schema',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './json-schema.html',
  styleUrl: './json-schema.scss'
})
export class JsonSchema {
  @ViewChild('dataPre') dataPre!: ElementRef<HTMLElement>;
  @ViewChild('schemaPre') schemaPre!: ElementRef<HTMLElement>;

  readonly jsonRaw = signal('');
  readonly schemaRaw = signal('');
  readonly jsonError = signal('');
  readonly schemaError = signal('');
  readonly result = signal<ValidationResult | null>(null);
  readonly copiedErrors = signal(false);

  readonly canValidate = () =>
    !!this.jsonRaw().trim() && !!this.schemaRaw().trim() &&
    !this.jsonError() && !this.schemaError();

  onInput(side: 'json' | 'schema', event: Event): void {
    const val = (event.target as HTMLElement).innerText;
    this.result.set(null);

    if (side === 'json') {
      this.jsonRaw.set(val);
      if (!val.trim()) { this.jsonError.set(''); return; }
      try { JSON.parse(val); this.jsonError.set(''); }
      catch (e: any) { this.jsonError.set(e.message); }
    } else {
      this.schemaRaw.set(val);
      if (!val.trim()) { this.schemaError.set(''); return; }
      try { JSON.parse(val); this.schemaError.set(''); }
      catch (e: any) { this.schemaError.set(e.message); }
    }
  }

  clear(side: 'json' | 'schema'): void {
    if (side === 'json') {
      this.jsonRaw.set('');
      this.jsonError.set('');
      this.dataPre.nativeElement.innerText = '';
    } else {
      this.schemaRaw.set('');
      this.schemaError.set('');
      this.schemaPre.nativeElement.innerText = '';
    }
    this.result.set(null);
  }

  loadExample(): void {
    this.jsonRaw.set(EXAMPLE_DATA);
    this.schemaRaw.set(EXAMPLE_SCHEMA);
    this.jsonError.set('');
    this.schemaError.set('');
    this.dataPre.nativeElement.innerText = EXAMPLE_DATA;
    this.schemaPre.nativeElement.innerText = EXAMPLE_SCHEMA;
    this.result.set(null);
  }

  async copyErrors(): Promise<void> {
    const errors = this.result()?.errors;
    if (!errors?.length) return;
    if (await copyToClipboard(errors.join('\n'))) {
      this.copiedErrors.set(true);
      setTimeout(() => this.copiedErrors.set(false), 2000);
    }
  }

  validate(): void {
    try {
      const json = JSON.parse(this.jsonRaw());
      const schema = JSON.parse(this.schemaRaw());
      const errors = validateAgainstSchema(json, schema, '$');
      this.result.set({ valid: errors.length === 0, errors });
    } catch (e: any) {
      this.result.set({ valid: false, errors: [`Parse error: ${e.message}`] });
    }
  }
}
