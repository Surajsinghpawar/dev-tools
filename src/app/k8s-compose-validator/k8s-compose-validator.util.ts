import { yamlToJson } from '../yaml-converter/yaml.util';

export interface ManifestIssue {
  severity: 'error' | 'warn' | 'info';
  documentIndex: number;
  message: string;
}

export const SAMPLE_K8S_YAML = `apiVersion: apps/v1
kind: Deployment
metadata:
  name: orders-api
spec:
  replicas: 2
  selector:
    matchLabels:
      app: orders-api
  template:
    metadata:
      labels:
        app: orders-api
    spec:
      containers:
        - name: api
          image: ghcr.io/acme/orders-api:latest
          ports:
            - containerPort: 8080`;

export const SAMPLE_COMPOSE_YAML = `services:
  api:
    image: myorg/orders-api:latest
    ports:
      - "8080:8080"
    environment:
      ASPNETCORE_ENVIRONMENT: Production
  db:
    image: postgres:16
    ports:
      - "5432:5432"`;

function splitYamlDocuments(raw: string): string[] {
  const docs: string[] = [];
  let cur: string[] = [];
  for (const line of raw.replace(/\r\n?/g, '\n').split('\n')) {
    if (line.trim() === '---') {
      if (cur.some(l => l.trim() && !l.trim().startsWith('#'))) docs.push(cur.join('\n'));
      cur = [];
    } else if (line.trim() === '...') {
      if (cur.some(l => l.trim() && !l.trim().startsWith('#'))) docs.push(cur.join('\n'));
      cur = [];
    } else {
      cur.push(line);
    }
  }
  if (cur.some(l => l.trim() && !l.trim().startsWith('#'))) docs.push(cur.join('\n'));
  return docs;
}

function validateComposeDoc(obj: Record<string, unknown>, idx: number, issues: ManifestIssue[]): void {
  const services = obj['services'];
  if (!services || typeof services !== 'object' || Array.isArray(services)) {
    issues.push({ severity: 'error', documentIndex: idx, message: 'Docker Compose file is missing top-level "services:" map.' });
    return;
  }
  const entries = Object.entries(services as Record<string, unknown>);
  if (!entries.length) {
    issues.push({ severity: 'warn', documentIndex: idx, message: 'Compose "services:" contains zero services.' });
  }
  for (const [svcName, svcVal] of entries) {
    if (!svcVal || typeof svcVal !== 'object') continue;
    const svc = svcVal as Record<string, unknown>;
    if (!svc['image'] && !svc['build']) {
      issues.push({ severity: 'error', documentIndex: idx, message: `Service "${svcName}" needs either "image" or "build".` });
    }
    if (typeof svc['image'] === 'string' && /:latest$/i.test(svc['image'].trim())) {
      issues.push({ severity: 'warn', documentIndex: idx, message: `Service "${svcName}" uses mutable ":latest" tag; pin an immutable version.` });
    }
    if (!svc['healthcheck']) {
      issues.push({ severity: 'info', documentIndex: idx, message: `Service "${svcName}" has no healthcheck defined.` });
    }
  }
}

function validateKubernetesDoc(obj: Record<string, unknown>, idx: number, issues: ManifestIssue[]): void {
  if (!obj['apiVersion']) issues.push({ severity: 'error', documentIndex: idx, message: 'Missing required "apiVersion".' });
  const kind = String(obj['kind'] ?? '');
  if (!kind) issues.push({ severity: 'error', documentIndex: idx, message: 'Missing required "kind".' });
  const meta = obj['metadata'] as Record<string, unknown> | undefined;
  if (!meta?.['name']) issues.push({ severity: 'error', documentIndex: idx, message: `${kind || 'Manifest'} is missing "metadata.name".` });

  const spec = obj['spec'] as Record<string, unknown> | undefined;
  const tplSpec = (spec?.['template'] as Record<string, unknown> | undefined)?.['spec'] as Record<string, unknown> | undefined;
  const podSpec = spec?.['containers'] ? spec : tplSpec;
  const containers = Array.isArray(podSpec?.['containers']) ? (podSpec!['containers'] as Array<Record<string, unknown>>) : [];

  for (const c of containers) {
    const cname = String(c['name'] ?? 'container');
    if (typeof c['image'] === 'string' && /:latest$/i.test(c['image'].trim())) {
      issues.push({ severity: 'warn', documentIndex: idx, message: `Container "${cname}" uses mutable ":latest" image tag.` });
    }
    const res = c['resources'] as Record<string, unknown> | undefined;
    if (!res?.['limits']) {
      issues.push({ severity: 'warn', documentIndex: idx, message: `Container "${cname}" is missing resources.limits (CPU/memory bounds).` });
    }
    if (!c['readinessProbe']) {
      issues.push({ severity: 'info', documentIndex: idx, message: `Container "${cname}" has no readinessProbe configured.` });
    }
  }
}

export function validateInfraManifestYaml(rawYaml: string): {
  detectedKind: 'kubernetes' | 'compose' | 'yaml';
  documentCount: number;
  parsedJson: string;
  issues: ManifestIssue[];
} {
  const docs = splitYamlDocuments(rawYaml);
  if (!docs.length) throw new Error('Paste a Kubernetes manifest or Docker Compose YAML file.');

  const parsedDocs: unknown[] = [];
  const issues: ManifestIssue[] = [];
  let detectedKind: 'kubernetes' | 'compose' | 'yaml' = 'yaml';

  docs.forEach((docText, i) => {
    const jsonText = yamlToJson(docText, 2, false);
    const val = JSON.parse(jsonText);
    parsedDocs.push(val);
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      const obj = val as Record<string, unknown>;
      if ('services' in obj || 'version' in obj) {
        detectedKind = 'compose';
        validateComposeDoc(obj, i + 1, issues);
      } else if ('apiVersion' in obj || 'kind' in obj) {
        detectedKind = 'kubernetes';
        validateKubernetesDoc(obj, i + 1, issues);
      } else {
        issues.push({ severity: 'info', documentIndex: i + 1, message: 'Valid YAML document (neither K8s kind nor Compose services detected).' });
      }
    }
  });

  return {
    detectedKind,
    documentCount: parsedDocs.length,
    parsedJson: JSON.stringify(parsedDocs.length === 1 ? parsedDocs[0] : parsedDocs, null, 2),
    issues,
  };
}
