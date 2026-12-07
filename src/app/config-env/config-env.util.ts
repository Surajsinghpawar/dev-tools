import { appsettingsToEnv, envToAppsettings } from '../dotnet-tools/appsettings-env/appsettings-env.util';
import { convertSpringConfig, flattenConfigEntries, parseSpringProperties } from '../java-tools/spring-config/spring-config.util';
import { jsonToYaml, yamlToJson } from '../yaml-converter/yaml.util';

export type ConfigInputMode = 'json' | 'yaml' | 'properties' | 'env';
export type ConfigOutputMode =
  | 'env-docker'
  | 'env-dotnet'
  | 'azure-json'
  | 'keyvault'
  | 'yaml'
  | 'properties'
  | 'json'
  | 'spring-record'
  | 'k8s-configmap'
  | 'k8s-secret'
  | 'docker-compose';

function parseInputToObject(raw: string, inputMode: ConfigInputMode): Record<string, unknown> {
  if (inputMode === 'json') {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('JSON configuration root must be an object.');
    }
    return parsed as Record<string, unknown>;
  }
  if (inputMode === 'yaml') {
    const parsed = JSON.parse(yamlToJson(raw));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('YAML configuration root must be a key-value mapping.');
    }
    return parsed as Record<string, unknown>;
  }
  if (inputMode === 'properties') {
    return parseSpringProperties(raw);
  }
  return JSON.parse(envToAppsettings(raw)) as Record<string, unknown>;
}

const SECRET_KEY_RE = /(?:password|pwd|secret|token|api[_-]?key|private[_-]?key|client[_-]?secret|connection[_-]?string|conn[_-]?str)/i;

function maskSensitiveEntries(obj: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      out[k] = maskSensitiveEntries(v as Record<string, unknown>);
    } else if (SECRET_KEY_RE.test(k) && v !== null && v !== undefined && String(v).length > 0) {
      out[k] = '********';
    } else {
      out[k] = v;
    }
  }
  return out;
}

function toUpperEnvKey(key: string): string {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1_$2')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
}

function quoteDockerEnvVal(val: string, quote: boolean): string {
  if (!quote && !/[\s"'#$]/.test(val)) return val;
  return `"${val.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function yamlQuoted(v: unknown): string {
  return JSON.stringify(v === null || v === undefined ? '' : String(v));
}

/** Converts seamlessly between appsettings.json, application.yml, .properties, .env, Azure JSON, Key Vault, K8s ConfigMap/Secret, Compose, and Java @ConfigurationProperties. */
export function convertConfig(
  raw: string,
  inputMode: ConfigInputMode,
  outputMode: ConfigOutputMode,
  options?: { quoteValues?: boolean; prefix?: string; packageName?: string; maskSecrets?: boolean }
): string {
  if (!raw.trim()) return '';
  const parsedObj = parseInputToObject(raw, inputMode);
  const obj = options?.maskSecrets ? maskSensitiveEntries(parsedObj) : parsedObj;
  const prettyJson = JSON.stringify(obj, null, 2);

  switch (outputMode) {
    case 'json':
      return prettyJson;
    case 'yaml':
      return jsonToYaml(prettyJson);
    case 'properties':
      return flattenConfigEntries(obj)
        .map(({ key, value }) => `${key}=${value === null ? '' : String(value)}`)
        .join('\n');
    case 'env-docker': {
      const entries = flattenConfigEntries(obj);
      return entries
        .map(({ key, value }) => `${toUpperEnvKey(key)}=${quoteDockerEnvVal(value === null ? '' : String(value), Boolean(options?.quoteValues))}`)
        .join('\n');
    }
    case 'env-dotnet':
      return appsettingsToEnv(prettyJson, 'dotenv', Boolean(options?.quoteValues));
    case 'azure-json':
      return appsettingsToEnv(prettyJson, 'azure-json');
    case 'keyvault':
      return appsettingsToEnv(prettyJson, 'keyvault', Boolean(options?.quoteValues));
    case 'k8s-configmap': {
      const entries = flattenConfigEntries(obj);
      const dataLines = entries.map(({ key, value }) => `  ${toUpperEnvKey(key)}: ${yamlQuoted(value)}`);
      return ['apiVersion: v1', 'kind: ConfigMap', 'metadata:', '  name: app-config', 'data:', ...dataLines].join('\n');
    }
    case 'k8s-secret': {
      const entries = flattenConfigEntries(obj);
      const dataLines = entries.map(({ key, value }) => `  ${toUpperEnvKey(key)}: ${yamlQuoted(value)}`);
      return ['apiVersion: v1', 'kind: Secret', 'metadata:', '  name: app-secrets', 'type: Opaque', 'stringData:', ...dataLines].join('\n');
    }
    case 'docker-compose': {
      const entries = flattenConfigEntries(obj);
      const envLines = entries.map(
        ({ key, value }) => `      - ${toUpperEnvKey(key)}=${quoteDockerEnvVal(value === null ? '' : String(value), Boolean(options?.quoteValues))}`
      );
      return ['services:', '  app:', '    environment:', ...envLines].join('\n');
    }
    case 'spring-record':
      return convertSpringConfig(
        jsonToYaml(prettyJson),
        'yaml',
        'record',
        options?.prefix ?? 'app',
        options?.packageName ?? 'com.example.config'
      );
  }
}
