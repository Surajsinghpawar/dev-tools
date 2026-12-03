import { describe, expect, it } from 'vitest';
import { jsonToYaml, yamlToJson } from './yaml.util';

describe('yaml.util', () => {
  it('parses nested mappings, sequences, flow collections, and comments', () => {
    const yaml = `
# Service configuration
service: api-gateway
port: 8080
tls:
  enabled: true
  ratio: 0.75
  emptyVal: null
routes:
  - path: /users
    methods: [GET, POST]
  - path: /health
    meta: { public: true, timeout: 5 }
`;
    const parsed = JSON.parse(yamlToJson(yaml));
    expect(parsed).toEqual({
      service: 'api-gateway',
      port: 8080,
      tls: {
        enabled: true,
        ratio: 0.75,
        emptyVal: null,
      },
      routes: [
        { path: '/users', methods: ['GET', 'POST'] },
        { path: '/health', meta: { public: true, timeout: 5 } },
      ],
    });
  });

  it('supports literal and folded block scalars', () => {
    const yaml = `
script: |
  echo "hello"
  echo "world"
summary: >
  first line
  second line
`;
    const parsed = JSON.parse(yamlToJson(yaml));
    expect(parsed.script).toBe('echo "hello"\necho "world"');
    expect(parsed.summary).toBe('first line second line');
  });

  it('round-trips ambiguous scalar strings safely', () => {
    const input = JSON.stringify({
      flagStr: 'true',
      numStr: '123',
      colonStr: 'http://localhost:4200',
      list: [{ id: 1, tag: '' }, { id: 2, tag: 'ok' }],
      emptyObj: {},
      emptyArr: [],
    });
    const yaml = jsonToYaml(input);
    expect(JSON.parse(yamlToJson(yaml))).toEqual(JSON.parse(input));
  });

  it('rejects tab indentation in YAML', () => {
    expect(() => yamlToJson('a:\n\tb: 1')).toThrow(/tabs/i);
  });
});
