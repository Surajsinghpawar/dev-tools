import Ajv from 'ajv';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';
import { validateAgainstSchema } from './json-schema.util';
import { buildJsonSchemaObject, createSampleJsonSchemaDoc, generateSamplePayloadFromNode } from '../schema-designer/json-schema-designer.util';

describe('validateAgainstSchema vs Ajv parity', () => {
  const ajv2020 = new Ajv2020({ allErrors: true, strict: false });
  addFormats(ajv2020);

  const ajv07 = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv07);

  it('matches Ajv2020 on Draft 2020-12 designer schemas ($defs, prefixItems, type: [string, null], formats)', () => {
    const doc = createSampleJsonSchemaDoc();
    doc.defs = {
      Address: {
        id: 'def_addr',
        name: 'Address',
        type: 'object',
        required: true,
        additionalProperties: false,
        children: [
          { id: 'da_city', name: 'city', type: 'string', required: true, minLength: 2, children: [] },
          { id: 'da_zip', name: 'zip', type: 'string', required: false, nullable: true, pattern: '^\\d{5}$', children: [] },
        ],
      },
    };
    doc.root.children.push(
      { id: 'js_addr', name: 'shippingAddress', type: 'object', required: true, refTarget: 'Address', children: [] },
      {
        id: 'js_coords',
        name: 'coords',
        type: 'array',
        required: false,
        isTuple: true,
        tupleItems: [
          { id: 't_lat', name: 'item_0', type: 'number', required: true, minimum: -90, maximum: 90, children: [] },
          { id: 't_lon', name: 'item_1', type: 'number', required: true, minimum: -180, maximum: 180, children: [] },
        ],
        children: [],
      }
    );

    const schema = buildJsonSchemaObject(doc);
    expect(JSON.stringify(schema)).not.toContain('"nullable"');
    expect(schema['$defs']).toBeDefined();

    const validPayload = generateSamplePayloadFromNode(doc.root, 0, doc.defs) as Record<string, unknown>;
    validPayload['shippingAddress'] = { city: 'Austin', zip: null };
    validPayload['coords'] = [30.26, -97.74];

    const invalidCases: unknown[] = [
      { ...validPayload, orderId: 'not-a-uuid' },
      { ...validPayload, status: 'cancelled' },
      { ...validPayload, shippingAddress: { city: 'A', zip: 'bad' } },
      { ...validPayload, coords: [30.26, -97.74, 999] },
      { ...validPayload, tags: ['dup', 'dup'] },
      { ...validPayload, extraUnexpected: true },
    ];

    const ajvValidate = ajv2020.compile(schema);
    expect(ajvValidate(validPayload)).toBe(true);
    expect(validateAgainstSchema(validPayload, schema)).toEqual([]);

    for (const bad of invalidCases) {
      expect(ajvValidate(bad)).toBe(false);
      expect(validateAgainstSchema(bad, schema).length).toBeGreaterThan(0);
    }
  });

  it('matches Ajv Draft-07 on definitions, tuple items, combinators, and numeric bounds', () => {
    const schema: Record<string, unknown> = {
      $schema: 'http://json-schema.org/draft-07/schema#',
      definitions: {
        Tag: { type: 'string', minLength: 2 },
      },
      type: 'object',
      required: ['email', 'pair', 'kind'],
      additionalProperties: false,
      properties: {
        email: { type: ['string', 'null'], format: 'email' },
        tag: { $ref: '#/definitions/Tag' },
        pair: {
          type: 'array',
          items: [{ type: 'string' }, { type: 'integer', minimum: 1 }],
          additionalItems: false,
        },
        kind: {
          oneOf: [
            { type: 'integer', multipleOf: 5 },
            { type: 'string', enum: ['auto', 'manual'] },
          ],
        },
      },
    };

    const validCases = [
      { email: 'ada@dev.io', tag: 'v1', pair: ['ok', 2], kind: 10 },
      { email: null, pair: ['only', 1], kind: 'manual' },
    ];
    const invalidCases = [
      { email: 'not-email', pair: ['ok', 2], kind: 10 },
      { email: 'ada@dev.io', tag: 'x', pair: ['ok', 2], kind: 10 },
      { email: 'ada@dev.io', pair: ['ok', 2, 'extra'], kind: 10 },
      { email: 'ada@dev.io', pair: ['ok', 0], kind: 3 },
    ];

    const ajvValidate = ajv07.compile(schema);
    for (const v of validCases) {
      expect(ajvValidate(v)).toBe(true);
      expect(validateAgainstSchema(v, schema)).toEqual([]);
    }
    for (const bad of invalidCases) {
      expect(ajvValidate(bad)).toBe(false);
      expect(validateAgainstSchema(bad, schema).length).toBeGreaterThan(0);
    }
  });
});
