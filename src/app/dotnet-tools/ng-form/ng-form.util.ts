export type NgFormOutputMode = 'ts' | 'html' | 'both' | 'mat-table';

export interface FormFieldDef {
  key: string;
  label: string;
  controlType: 'text' | 'number' | 'checkbox' | 'email' | 'url' | 'tel';
  tsType: string;
  initialValue: string;
  validators: string[];
  required: boolean;
  email: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: string;
  compareWith?: string;
}

function toCamel(name: string): string {
  return name ? name.charAt(0).toLowerCase() + name.slice(1) : 'field';
}

function toLabel(name: string): string {
  return name
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase())
    .trim();
}

function buildFieldDef(
  propName: string,
  rawType: string,
  attrText: string,
  isRequiredKeyword: boolean
): FormFieldDef {
  const nullable = rawType.endsWith('?');
  const baseType = rawType.replace('?', '').toLowerCase();
  const key = toCamel(propName);

  let controlType: FormFieldDef['controlType'] = 'text';
  let tsType = 'string';
  let initialValue = "''";

  if (baseType === 'bool' || baseType === 'boolean') {
    controlType = 'checkbox';
    tsType = 'boolean';
    initialValue = 'false';
  } else if (/^(int|long|short|byte|decimal|double|float|number|bigint)$/.test(baseType)) {
    controlType = 'number';
    tsType = 'number';
    initialValue = '0';
  }

  const required = /\bRequired\b/.test(attrText) || isRequiredKeyword || (!nullable && baseType !== 'string');
  const email = /\bEmailAddress\b/.test(attrText) || key.toLowerCase().includes('email');
  const isPhone = /\bPhone\b/.test(attrText);
  const isCreditCard = /\bCreditCard\b/.test(attrText);
  if (email && controlType === 'text') controlType = 'email';
  else if (isPhone && controlType === 'text') controlType = 'tel';
  else if ((/\bUrl\b/.test(attrText) || key.toLowerCase().includes('url')) && controlType === 'text') controlType = 'url';

  const validators: string[] = [];
  if (required && controlType !== 'checkbox') validators.push('Validators.required');
  if (email) validators.push('Validators.email');
  if (isPhone) validators.push("Validators.pattern('^[+]?[-\\\\d\\\\s().]{7,20}$')");
  if (isCreditCard) validators.push("Validators.pattern('^[\\\\d -]{13,19}$')");

  const cmpMatch = /Compare\s*\(\s*(?:nameof\s*\(\s*)?"?([A-Za-z_]\w*)"?/.exec(attrText);
  const compareWith = cmpMatch ? toCamel(cmpMatch[1]) : undefined;

  let minLength: number | undefined;
  let maxLength: number | undefined;
  const strLen = /StringLength\s*\(\s*(\d+)(?:[^)]*MinimumLength\s*=\s*(\d+))?/.exec(attrText);
  if (strLen) {
    maxLength = Number(strLen[1]);
    if (strLen[2]) minLength = Number(strLen[2]);
  }
  const maxM = /MaxLength\s*\(\s*(\d+)/.exec(attrText);
  if (maxM) maxLength = Number(maxM[1]);
  const minM = /MinLength\s*\(\s*(\d+)/.exec(attrText);
  if (minM) minLength = Number(minM[1]);

  if (minLength !== undefined) validators.push(`Validators.minLength(${minLength})`);
  if (maxLength !== undefined) validators.push(`Validators.maxLength(${maxLength})`);

  let min: number | undefined;
  let max: number | undefined;
  const rangeM = /Range\s*\(\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/.exec(attrText);
  if (rangeM) {
    min = Number(rangeM[1]);
    max = Number(rangeM[2]);
    validators.push(`Validators.min(${min})`, `Validators.max(${max})`);
  }

  let pattern: string | undefined;
  const patM = /RegularExpression\s*\(\s*@?"([^"]+)"/.exec(attrText);
  if (patM) {
    pattern = patM[1];
    validators.push(`Validators.pattern(${JSON.stringify(pattern)})`);
  }

  return {
    key,
    label: toLabel(propName),
    controlType,
    tsType,
    initialValue,
    validators,
    required,
    email,
    minLength,
    maxLength,
    min,
    max,
    pattern,
    compareWith,
  };
}

function parseTypeScriptFields(raw: string): FormFieldDef[] {
  const fields: FormFieldDef[] = [];
  const openBrace = raw.indexOf('{');
  const closeBrace = raw.lastIndexOf('}');
  const body = openBrace !== -1 && closeBrace > openBrace ? raw.slice(openBrace + 1, closeBrace) : raw;
  for (const line of body.split(/[;\r\n]+/)) {
    const t = line.trim().replace(/^readonly\s+/, '');
    if (!t || t.startsWith('//') || /^(?:export\s+)?(?:interface|type|class)\b/.test(t) || t === '{' || t === '}') continue;
    const m = /^([A-Za-z_]\w*)(\?)?\s*:\s*([^;=]+?)(?:[;,]|$)/.exec(t);
    if (!m) continue;
    const propName = m[1];
    const optional = Boolean(m[2]) || /\|\s*(?:null|undefined)\b/.test(m[3]);
    const cleanType = m[3].replace(/\|\s*(?:null|undefined)/g, '').trim();
    if (/^(?:Array<|\w+\[\])/.test(cleanType) || cleanType.startsWith('{')) continue;
    fields.push(buildFieldDef(propName, optional ? `${cleanType}?` : cleanType, '', !optional));
  }
  return fields;
}

function parseCSharpFields(raw: string): FormFieldDef[] {
  const fields: FormFieldDef[] = [];

  // Parse positional record parameters e.g. public record Foo(string FullName, [EmailAddress] string Email);
  const recordMatch = /\brecord\s+[A-Za-z_]\w*\s*\(([\s\S]*?)\)/m.exec(raw);
  if (recordMatch) {
    for (const part of recordMatch[1].split(',')) {
      const cleaned = part.trim();
      if (!cleaned) continue;
      const attrs = cleaned.match(/\[[^\]]+\]/g)?.join(' ') ?? '';
      const noAttrs = cleaned.replace(/\[[^\]]+\]/g, '').trim();
      const paramMatch = /^([\w<>?]+)\s+([A-Za-z_]\w*)(?:\s*=.*)?$/.exec(noAttrs);
      if (paramMatch) {
        fields.push(buildFieldDef(paramMatch[2], paramMatch[1], attrs, false));
      }
    }
    if (fields.length > 0) return fields;
  }

  const lines = raw.split(/\r?\n/);
  let pendingAttrs: string[] = [];

  for (const line of lines) {
    const t = line.trim();
    if (!t || t.startsWith('//')) continue;
    if (t.startsWith('[')) {
      pendingAttrs.push(t);
      continue;
    }

    const propMatch = /^public\s+(?:required\s+)?([\w<>?]+)\s+([A-Za-z_]\w*)\s*\{/.exec(t);
    if (propMatch && !/^(?:class|record|struct|interface|enum|namespace)$/i.test(propMatch[1])) {
      const attrText = pendingAttrs.join(' ');
      pendingAttrs = [];
      fields.push(buildFieldDef(propMatch[2], propMatch[1], attrText, /\brequired\b/.test(t)));
    } else if (!t.startsWith('public class') && !t.startsWith('public record') && t !== '{' && t !== '}') {
      pendingAttrs = [];
    }
  }
  return fields;
}

function parseJsonFields(raw: string): FormFieldDef[] {
  const parsed = JSON.parse(raw);
  const obj = Array.isArray(parsed) ? parsed[0] : parsed;
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    throw new Error('JSON input must be an object.');
  }
  return Object.entries(obj as Record<string, unknown>).map(([rawKey, v]) => {
    const key = toCamel(rawKey);
    const label = toLabel(rawKey);
    const validators: string[] = [];
    if (typeof v === 'boolean') {
      return { key, label, controlType: 'checkbox', tsType: 'boolean', initialValue: String(v), validators, required: false, email: false };
    }
    if (typeof v === 'number') {
      validators.push('Validators.required');
      return { key, label, controlType: 'number', tsType: 'number', initialValue: String(v), validators, required: true, email: false };
    }
    const str = v === null || v === undefined ? '' : String(v);
    const isEmail = key.toLowerCase().includes('email');
    if (isEmail) validators.push('Validators.email');
    return {
      key,
      label,
      controlType: isEmail ? 'email' : key.toLowerCase().includes('url') ? 'url' : 'text',
      tsType: 'string',
      initialValue: JSON.stringify(str),
      validators,
      required: false,
      email: isEmail,
    };
  });
}

/** Generates Angular typed NonNullableFormBuilder TS and validation HTML from a C# DTO or JSON object. */
export function generateAngularForm(
  source: string,
  options: { formName?: string; useMaterial?: boolean } = {}
): { ts: string; html: string; matTable: string; fieldCount: number } {
  const trimmed = source.trim();
  if (!trimmed) return { ts: '', html: '', matTable: '', fieldCount: 0 };

  const fields = trimmed.startsWith('{') || trimmed.startsWith('[')
    ? parseJsonFields(trimmed)
    : /(?:^|\n)\s*(?:export\s+)?(?:interface|type)\b|^\s*[A-Za-z_]\w*\??\s*:\s*[^=]+;/m.test(trimmed)
      ? parseTypeScriptFields(trimmed)
      : parseCSharpFields(trimmed);

  if (!fields.length) {
    throw new Error('Could not parse fields from JSON, TypeScript interface, or C# class/record.');
  }

  const formProp = (options.formName?.trim() || 'form').replace(/[^A-Za-z0-9_$]/g, '');
  const useMat = options.useMaterial ?? true;

  const controlLines = fields.map(f => {
    if (!f.validators.length) return `    ${f.key}: [${f.initialValue}],`;
    if (f.validators.length === 1) return `    ${f.key}: [${f.initialValue}, ${f.validators[0]}],`;
    return `    ${f.key}: [${f.initialValue}, [${f.validators.join(', ')}]],`;
  });

  const ts = [
    "import { Component, inject } from '@angular/core';",
    "import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';",
    '',
    '// Inside component class:',
    'private readonly fb = inject(NonNullableFormBuilder);',
    '',
    `readonly ${formProp} = this.fb.group({`,
    ...controlLines,
    '});',
    '',
    'onSubmit(): void {',
    `  if (this.${formProp}.invalid) {`,
    `    this.${formProp}.markAllAsTouched();`,
    '    return;',
    '  }',
    `  const payload = this.${formProp}.getRawValue();`,
    '  console.log(payload);',
    '}',
  ].join('\n');

  const htmlFields = fields.map(f => {
    if (f.controlType === 'checkbox') {
      return useMat
        ? `  <mat-checkbox formControlName="${f.key}">${f.label}</mat-checkbox>`
        : `  <label class="checkbox-field">\n    <input type="checkbox" formControlName="${f.key}" /> ${f.label}\n  </label>`;
    }

    const inputType = f.controlType;
    const errs: string[] = [];
    if (f.required) errs.push(`@if (${formProp}.controls.${f.key}.hasError('required')) { <span>${f.label} is required.</span> }`);
    if (f.email) errs.push(`@if (${formProp}.controls.${f.key}.hasError('email')) { <span>Enter a valid email address.</span> }`);
    if (f.minLength !== undefined) errs.push(`@if (${formProp}.controls.${f.key}.hasError('minlength')) { <span>Minimum ${f.minLength} characters.</span> }`);
    if (f.maxLength !== undefined) errs.push(`@if (${formProp}.controls.${f.key}.hasError('maxlength')) { <span>Maximum ${f.maxLength} characters.</span> }`);
    if (f.min !== undefined || f.max !== undefined) errs.push(`@if (${formProp}.controls.${f.key}.hasError('min') || ${formProp}.controls.${f.key}.hasError('max')) { <span>Must be between ${f.min ?? 0} and ${f.max ?? 'max'}.</span> }`);
    if (f.pattern) errs.push(`@if (${formProp}.controls.${f.key}.hasError('pattern')) { <span>Invalid format.</span> }`);

    if (useMat) {
      return [
        '  <mat-form-field appearance="outline">',
        `    <mat-label>${f.label}</mat-label>`,
        `    <input matInput type="${inputType}" formControlName="${f.key}" />`,
        ...errs.map(e => `    <mat-error>${e}</mat-error>`),
        '  </mat-form-field>',
      ].join('\n');
    }

    const errBlock = errs.length
      ? `    @if (${formProp}.controls.${f.key}.touched && ${formProp}.controls.${f.key}.invalid) {\n      <small class="error">\n        ${errs.join('\n        ')}\n      </small>\n    }`
      : '';
    return [
      '  <label class="field">',
      `    <span>${f.label}</span>`,
      `    <input type="${inputType}" formControlName="${f.key}" />`,
      ...(errBlock ? [errBlock] : []),
      '  </label>',
    ].join('\n');
  });

  const submitBtn = useMat
    ? '  <button mat-flat-button color="primary" type="submit">Submit</button>'
    : '  <button type="submit">Submit</button>';

  const compareHints = fields
    .filter(f => f.compareWith)
    .map(f => `// Cross-field check: verify ${f.key} === ${f.compareWith} via a FormGroup-level ValidatorFn`)
    .join('\n');
  const finalTs = compareHints ? `${ts}\n\n${compareHints}` : ts;
  const html = `<form [formGroup]="${formProp}" (ngSubmit)="onSubmit()">\n${htmlFields.join('\n\n')}\n\n${submitBtn}\n</form>`;

  const colDefs = fields.map(f => `    '${f.key}'`).join(',\n');
  const colBlocks = fields.map(f => [
    `  <ng-container matColumnDef="${f.key}">`,
    `    <th mat-header-cell *matHeaderCellDef mat-sort-header>${f.label}</th>`,
    `    <td mat-cell *matCellDef="let row">{{ row.${f.key} }}</td>`,
    '  </ng-container>',
  ].join('\n'));
  const matTable = [
    '// === Material Table TS ===',
    "import { MatTableDataSource, MatTableModule } from '@angular/material/table';",
    "import { MatSortModule } from '@angular/material/sort';",
    '',
    'export interface TableRow {',
    ...fields.map(f => `  ${f.key}: ${f.tsType};`),
    '}',
    '',
    'readonly displayedColumns: string[] = [',
    colDefs,
    '];',
    'readonly dataSource = new MatTableDataSource<TableRow>([]);',
    '',
    '<!-- === Material Table HTML === -->',
    '<table mat-table [dataSource]="dataSource" matSort class="mat-elevation-z1">',
    ...colBlocks,
    '  <tr mat-header-row *matHeaderRowDef="displayedColumns"></tr>',
    '  <tr mat-row *matRowDef="let row; columns: displayedColumns;"></tr>',
    '</table>',
  ].join('\n');

  return { ts: finalTs, html, matTable, fieldCount: fields.length };
}
