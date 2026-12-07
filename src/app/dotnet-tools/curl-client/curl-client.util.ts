export type HttpClientTarget = 'angular' | 'csharp' | 'dothttp' | 'fetch';

import { encodeUtf8Base64 } from '../../shared/clipboard';

export interface ParsedCurlRequest {
  method: string;
  url: string;
  headers: Array<{ key: string; value: string }>;
  body: string;
  isJson: boolean;
}

function tokenizeShellArgs(raw: string): string[] {
  const normalized = raw
    .replace(/\\\r?\n/g, ' ')
    .replace(/\^\r?\n/g, ' ')
    .replace(/`\r?\n/g, ' ');

  const args: string[] = [];
  let cur = '';
  let inSingle = false;
  let inDouble = false;
  let hasToken = false;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inSingle) {
      if (ch === "'") inSingle = false;
      else cur += ch;
      hasToken = true;
    } else if (inDouble) {
      if (ch === '\\' && i + 1 < normalized.length) {
        const next = normalized[i + 1];
        if (next === '"' || next === '\\' || next === '$') {
          cur += next;
          i++;
        } else {
          cur += ch;
        }
      } else if (ch === '"') {
        inDouble = false;
      } else {
        cur += ch;
      }
      hasToken = true;
    } else if (ch === "'") {
      inSingle = true;
      hasToken = true;
    } else if (ch === '"') {
      inDouble = true;
      hasToken = true;
    } else if (ch === '\\' && i + 1 < normalized.length) {
      cur += normalized[++i];
      hasToken = true;
    } else if (/\s/.test(ch)) {
      if (hasToken) {
        args.push(cur);
        cur = '';
        hasToken = false;
      }
    } else {
      cur += ch;
      hasToken = true;
    }
  }
  if (hasToken) args.push(cur);
  return args;
}

/** Parses a cURL command (bash, CMD ^, PowerShell `) into structured HTTP request fields. */
export function parseCurlCommand(raw: string): ParsedCurlRequest {
  const tokens = tokenizeShellArgs(raw.trim());
  if (!tokens.length) throw new Error('Enter a cURL command');

  let method = '';
  let url = '';
  const headers: Array<{ key: string; value: string }> = [];
  const dataParts: string[] = [];

  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i];
    if (i === 0 && tok.toLowerCase() === 'curl') continue;

    if (tok === '-X' || tok === '--request') {
      method = (tokens[++i] ?? 'GET').toUpperCase();
    } else if (tok.startsWith('-X') && tok.length > 2) {
      method = tok.slice(2).toUpperCase();
    } else if (tok === '-H' || tok === '--header') {
      const hdr = tokens[++i] ?? '';
      const col = hdr.indexOf(':');
      if (col !== -1) {
        headers.push({ key: hdr.slice(0, col).trim(), value: hdr.slice(col + 1).trim() });
      }
    } else if (tok === '-d' || tok === '--data' || tok === '--data-raw' || tok === '--data-binary' || tok === '--data-urlencode') {
      dataParts.push(tokens[++i] ?? '');
    } else if (tok === '--json') {
      dataParts.push(tokens[++i] ?? '');
      if (!headers.some(h => h.key.toLowerCase() === 'content-type')) {
        headers.push({ key: 'Content-Type', value: 'application/json' });
      }
    } else if (tok === '-u' || tok === '--user') {
      const creds = tokens[++i] ?? '';
      const encoded = encodeUtf8Base64(creds);
      headers.push({ key: 'Authorization', value: `Basic ${encoded}` });
    } else if (tok === '--url') {
      url = tokens[++i] ?? '';
    } else if (tok.startsWith('-')) {
      if (['-A', '--user-agent', '-e', '--referer', '-b', '--cookie', '-m', '--max-time', '--connect-timeout'].includes(tok)) {
        i++;
      }
    } else if (!url) {
      url = tok;
    }
  }

  if (!url) throw new Error('Could not find a target URL in the cURL command');

  const body = dataParts.join('&');
  if (!method) method = body ? 'POST' : 'GET';

  let isJson = headers.some(h => h.key.toLowerCase() === 'content-type' && h.value.toLowerCase().includes('json'));
  if (!isJson && body.trim()) {
    try {
      JSON.parse(body);
      isJson = true;
    } catch {
      isJson = false;
    }
  }

  return { method, url, headers, body, isJson };
}

export function curlToCode(rawCurl: string, target: HttpClientTarget): string {
  const req = parseCurlCommand(rawCurl);

  if (target === 'dothttp') {
    const lines = [`${req.method} ${req.url}`];
    for (const h of req.headers) lines.push(`${h.key}: ${h.value}`);
    if (req.body) {
      let bodyOut = req.body;
      if (req.isJson) {
        try { bodyOut = JSON.stringify(JSON.parse(req.body), null, 2); } catch {}
      }
      lines.push('', bodyOut);
    }
    return lines.join('\n');
  }

  if (target === 'angular') {
    const lines: string[] = [
      `private readonly http = inject(HttpClient);`,
      '',
    ];
    const hasHeaders = req.headers.length > 0;
    if (hasHeaders) {
      lines.push(`const headers = new HttpHeaders({`);
      for (const h of req.headers) {
        lines.push(`  ${JSON.stringify(h.key)}: ${JSON.stringify(h.value)},`);
      }
      lines.push(`});`);
    }
    let bodyExpr = 'null';
    if (req.body) {
      if (req.isJson) {
        try {
          bodyExpr = JSON.stringify(JSON.parse(req.body), null, 2).replace(/^/gm, '  ').trimStart();
          lines.push(`const payload = ${bodyExpr};`);
          bodyExpr = 'payload';
        } catch {
          bodyExpr = JSON.stringify(req.body);
        }
      } else {
        bodyExpr = JSON.stringify(req.body);
      }
    }

    const opts = hasHeaders ? `{ headers }` : '';
    const m = req.method.toLowerCase();
    if (m === 'get' || m === 'delete' || m === 'head') {
      lines.push(`return this.http.${m}<unknown>(${JSON.stringify(req.url)}${opts ? `, ${opts}` : ''});`);
    } else if (m === 'post' || m === 'put' || m === 'patch') {
      lines.push(`return this.http.${m}<unknown>(${JSON.stringify(req.url)}, ${bodyExpr}${opts ? `, ${opts}` : ''});`);
    } else {
      const optArgs = [hasHeaders ? 'headers' : '', req.body ? `body: ${bodyExpr}` : ''].filter(Boolean).join(', ');
      lines.push(`return this.http.request<unknown>(${JSON.stringify(req.method)}, ${JSON.stringify(req.url)}${optArgs ? `, { ${optArgs} }` : ''});`);
    }
    return lines.join('\n');
  }

  if (target === 'fetch') {
    const initParts: string[] = [`method: ${JSON.stringify(req.method)}`];
    if (req.headers.length) {
      const hdrs = req.headers.map(h => `    ${JSON.stringify(h.key)}: ${JSON.stringify(h.value)}`).join(',\n');
      initParts.push(`headers: {\n${hdrs}\n  }`);
    }
    if (req.body) {
      initParts.push(req.isJson ? `body: JSON.stringify(${req.body})` : `body: ${JSON.stringify(req.body)}`);
    }
    return `const response = await fetch(${JSON.stringify(req.url)}, {\n  ${initParts.join(',\n  ')}\n});\nconst data = await response.json();`;
  }

  // C# HttpClient
  const csMethodMap: Record<string, string> = {
    GET: 'HttpMethod.Get',
    POST: 'HttpMethod.Post',
    PUT: 'HttpMethod.Put',
    DELETE: 'HttpMethod.Delete',
    PATCH: 'HttpMethod.Patch',
    HEAD: 'HttpMethod.Head',
  };
  const methodExpr = csMethodMap[req.method] ?? `new HttpMethod(${JSON.stringify(req.method)})`;
  const lines: string[] = [
    `using var client = new HttpClient();`,
    `using var request = new HttpRequestMessage(${methodExpr}, ${JSON.stringify(req.url)});`,
  ];
  let contentType = 'application/json';
  for (const h of req.headers) {
    if (h.key.toLowerCase() === 'content-type') {
      contentType = h.value.split(';')[0].trim();
      continue;
    }
    lines.push(`request.Headers.TryAddWithoutValidation(${JSON.stringify(h.key)}, ${JSON.stringify(h.value)});`);
  }
  if (req.body) {
    lines.push(`request.Content = new StringContent(${JSON.stringify(req.body)}, Encoding.UTF8, ${JSON.stringify(contentType)});`);
  }
  lines.push(
    `using var response = await client.SendAsync(request);`,
    `response.EnsureSuccessStatusCode();`,
    `var json = await response.Content.ReadAsStringAsync();`
  );
  return lines.join('\n');
}
