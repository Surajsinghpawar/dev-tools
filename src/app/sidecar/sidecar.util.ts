import { scrubPayload } from '../data-shield/data-shield.util';
import { convertJsonKeys } from '../json-converter/json-converter.util';
import { analyzeXraySync, XrayNode } from '../xray-paste/xray.util';

export type SidecarHostId = 'vscode' | 'chrome' | 'teams' | 'widget';
export type SidecarTheme = 'dark' | 'light';
export type SidecarQuickActionId =
  | 'xray'
  | 'json-pretty'
  | 'json-minify'
  | 'to-camel'
  | 'to-pascal'
  | 'to-snake'
  | 'pii-scrub'
  | 'base64-decode'
  | 'base64-encode';

export type SidecarMessageType =
  | 'dev-tools:ready'
  | 'dev-tools:set-payload'
  | 'dev-tools:apply-payload'
  | 'dev-tools:navigate'
  | 'dev-tools:theme';

export interface SidecarMessageEnvelope {
  channel: 'dev-tools-sidecar';
  version: 1;
  type: SidecarMessageType;
  host?: SidecarHostId;
  tool?: string;
  payload?: string;
  theme?: SidecarTheme;
  applyMode?: 'replace-selection' | 'copy-clipboard' | 'insert-below';
  timestamp: string;
}

export interface SidecarHostDescriptor {
  id: SidecarHostId;
  label: string;
  shortLabel: string;
  icon: string;
  defaultWidthPx: number;
  bridgeApi: string;
  description: string;
  sampleTitle: string;
  samplePayload: string;
  suggestedTool: string;
  installSteps: string[];
}

export interface SidecarExportOptions {
  baseUrl: string;
  initialTool: string;
  theme: SidecarTheme;
  extensionName: string;
  widthPx: number;
}

export interface GeneratedScaffoldFile {
  path: string;
  language: 'json' | 'typescript' | 'javascript' | 'html' | 'markdown';
  summary: string;
  content: string;
}

export interface SidecarTransformResult {
  ok: boolean;
  output: string;
  badge: string;
  error?: string;
}

export const SIDECAR_CHANNEL = 'dev-tools-sidecar';

export const SIDECAR_HOSTS: SidecarHostDescriptor[] = [
  {
    id: 'vscode',
    label: 'VS Code Webview Sidebar',
    shortLabel: 'VS Code',
    icon: 'terminal',
    defaultWidthPx: 360,
    bridgeApi: 'vscode.postMessage / WebviewViewProvider',
    description: 'Dock Dev Tools inside the VS Code Activity Bar, sync editor selections automatically, and apply cleaned JSON/SQL/DTOs back in 1 click.',
    sampleTitle: 'Active Editor Selection (API Response DTO)',
    suggestedTool: 'converter',
    samplePayload: `{
  "order_id": "ord_9012",
  "customer_email": "alice@contoso.com",
  "billing_address": { "postal_code": "98052", "country_code": "US" },
  "raw_jwt": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c3JfMSJ9.sig"
}`,
    installSteps: [
      'Create an empty folder and copy package.json, tsconfig.json, and src/extension.ts from the Generator tab.',
      'Run npm install && npm run compile, then press F5 inside VS Code to open the Extension Development Host.',
      'Open the Dev Tools Sidecar view in the Explorer/Activity Bar — editor selections push straight into the panel.',
    ],
  },
  {
    id: 'chrome',
    label: 'Chrome / Edge DevTools Panel',
    shortLabel: 'Chrome DevTools',
    icon: 'developer_mode',
    defaultWidthPx: 420,
    bridgeApi: 'chrome.devtools.panels + network.onRequestFinished',
    description: 'Add a dedicated F12 DevTools tab that inspects failed XHR/Fetch responses in X-Ray, scrubs PII before bug reports, or replays payloads in Mock API.',
    sampleTitle: 'Intercepted XHR /orders/42 Response Body',
    suggestedTool: 'xray',
    samplePayload: `"{\\"status\\":500,\\"trace\\":\\"Bearer eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYWRtaW4ifQ.sig\\",\\"user_email\\":\\"ops@acme.io\\"}"`,
    installSteps: [
      'Save manifest.json, devtools.html, devtools.js, panel.html, and panel.js into one extension folder.',
      'Open chrome://extensions (or edge://extensions), enable Developer Mode, and click Load Unpacked.',
      'Open F12 DevTools on any site and pick the "DevTools Sidecar" tab to inspect live network traffic.',
    ],
  },
  {
    id: 'teams',
    label: 'Microsoft Teams App & Tab',
    shortLabel: 'MS Teams',
    icon: 'groups',
    defaultWidthPx: 400,
    bridgeApi: '@microsoft/teams-js v2 app.initialize() + theme sync',
    description: 'Embed Dev Tools as a Teams Personal or Channel Tab with automatic dark/contrast/default theme sync via @microsoft/teams-js.',
    sampleTitle: 'Teams Incident Thread Webhook Payload',
    suggestedTool: 'data-shield',
    samplePayload: `{
  "incidentId": "INC-4481",
  "reportedBy": "sarah.connor@sky.net",
  "clientIp": "203.0.113.19",
  "ssn": "123-45-6789",
  "summary": "Timeout calling /api/v2/payments"
}`,
    installSteps: [
      'Deploy Dev Tools on HTTPS (or localhost tunnel for local testing) and set validDomains in manifest.json.',
      'Host teams-bridge.ts logic (already supported by ?embed=1&host=teams in this app) and zip manifest.json with two icons.',
      'Upload the zip via Teams Admin Center or "Apps -> Manage your apps -> Upload a custom app".',
    ],
  },
  {
    id: 'widget',
    label: 'Universal Iframe & Bookmarklet',
    shortLabel: 'Portal Widget',
    icon: 'picture_in_picture',
    defaultWidthPx: 380,
    bridgeApi: 'window.postMessage Typed Sidecar SDK',
    description: 'Mount Dev Tools inside Swagger UI, Grafana, Kibana, Jenkins, or any internal admin portal via a tiny TypeScript SDK or bookmarklet.',
    sampleTitle: 'Portal Log / Config Snippet',
    suggestedTool: 'contract-diff',
    samplePayload: `{\n  "serviceName": "checkout-api",\n  "env_region": "us-east-1",\n  "token_ttl_sec": 900\n}`,
    installSteps: [
      'Copy sidecar-sdk.ts into your portal frontend or save bookmarklet.js in your browser bookmarks bar.',
      'Pass ?embed=1&tool=xray (or any route) so navigation chrome stays tucked away.',
      'Listen to dev-tools:apply-payload events in your host app to write transformed text back.',
    ],
  },
];

export const SIDECAR_QUICK_ACTIONS: Array<{ id: SidecarQuickActionId; label: string; icon: string }> = [
  { id: 'xray', label: 'X-Ray Peel', icon: 'biotech' },
  { id: 'json-pretty', label: 'Pretty JSON', icon: 'data_object' },
  { id: 'json-minify', label: 'Minify', icon: 'compress' },
  { id: 'to-camel', label: 'camelCase Keys', icon: 'transform' },
  { id: 'to-pascal', label: 'PascalCase Keys', icon: 'title' },
  { id: 'to-snake', label: 'snake_case Keys', icon: 'code' },
  { id: 'pii-scrub', label: 'PII Scrub', icon: 'enhanced_encryption' },
  { id: 'base64-decode', label: 'Base64 Decode', icon: 'lock_open' },
  { id: 'base64-encode', label: 'Base64 Encode', icon: 'enhanced_encryption' },
];

export function isValidSidecarMessage(raw: unknown): raw is SidecarMessageEnvelope {
  if (typeof raw !== 'object' || raw === null) return false;
  const obj = raw as Record<string, unknown>;
  return (
    obj['channel'] === SIDECAR_CHANNEL &&
    obj['version'] === 1 &&
    typeof obj['type'] === 'string' &&
    obj['type'].startsWith('dev-tools:')
  );
}

export function buildSidecarEmbedUrl(
  baseUrl: string,
  opts: { tool: string; host: SidecarHostId; theme: SidecarTheme }
): string {
  const cleanBase = (baseUrl.trim() || 'http://localhost:4200').replace(/\/+$/, '');
  const toolSlug = opts.tool.replace(/^\/+|\/+$/g, '') || 'xray';
  const params = new URLSearchParams({
    embed: '1',
    host: opts.host,
    theme: opts.theme,
  });
  return `${cleanBase}/${toolSlug}?${params.toString()}`;
}

function collectDeepestXrayContent(node: XrayNode): XrayNode {
  let deepest = node;
  for (const child of node.children) {
    const cand = collectDeepestXrayContent(child);
    if (cand.depth >= deepest.depth) deepest = cand;
  }
  return deepest;
}

export function runSidecarQuickTransform(actionId: SidecarQuickActionId, input: string): SidecarTransformResult {
  const raw = input ?? '';
  if (!raw.trim()) {
    return { ok: false, output: '', badge: 'Empty', error: 'Paste or send input from the host first.' };
  }

  try {
    switch (actionId) {
      case 'xray': {
        const rep = analyzeXraySync(raw);
        const leaf = collectDeepestXrayContent(rep.rootNode);
        return {
          ok: true,
          output: leaf.content || rep.unescapedText,
          badge: `X-Ray (${rep.layerCount} layer(s), ${rep.secrets.length} secret(s))`,
        };
      }
      case 'json-pretty': {
        const parsed = JSON.parse(raw);
        return { ok: true, output: JSON.stringify(parsed, null, 2), badge: 'Pretty JSON' };
      }
      case 'json-minify': {
        const parsed = JSON.parse(raw);
        return { ok: true, output: JSON.stringify(parsed), badge: 'Minified JSON' };
      }
      case 'to-camel': {
        const res = convertJsonKeys(JSON.parse(raw), {
          caseMode: 'camel',
          deep: true,
          acronymMode: 'preserve',
          ignoreKeys: [],
        });
        return { ok: true, output: res.outputJson, badge: `camelCase (${res.renamedCount} renamed)` };
      }
      case 'to-pascal': {
        const res = convertJsonKeys(JSON.parse(raw), {
          caseMode: 'pascal',
          deep: true,
          acronymMode: 'preserve',
          ignoreKeys: [],
        });
        return { ok: true, output: res.outputJson, badge: `PascalCase (${res.renamedCount} renamed)` };
      }
      case 'to-snake': {
        const res = convertJsonKeys(JSON.parse(raw), {
          caseMode: 'snake',
          deep: true,
          acronymMode: 'preserve',
          ignoreKeys: [],
        });
        return { ok: true, output: res.outputJson, badge: `snake_case (${res.renamedCount} renamed)` };
      }
      case 'pii-scrub': {
        const rep = scrubPayload({ input: raw, defaultStrategy: 'pseudonymize' });
        return {
          ok: true,
          output: rep.sanitizedOutput,
          badge: `PII Scrubbed (${rep.maskedHits} hit(s), ${rep.privacyScore}% score)`,
        };
      }
      case 'base64-decode': {
        const normalized = raw.trim().replace(/-/g, '+').replace(/_/g, '/');
        const bin = atob(normalized);
        const bytes = Uint8Array.from(bin, ch => ch.charCodeAt(0));
        return { ok: true, output: new TextDecoder().decode(bytes), badge: 'UTF-8 Base64 Decoded' };
      }
      case 'base64-encode': {
        const bytes = new TextEncoder().encode(raw);
        let bin = '';
        bytes.forEach(b => (bin += String.fromCharCode(b)));
        return { ok: true, output: btoa(bin), badge: 'UTF-8 Base64 Encoded' };
      }
    }
  } catch (e) {
    return {
      ok: false,
      output: raw,
      badge: 'Error',
      error: e instanceof Error ? e.message : 'Transform failed.',
    };
  }
}

export function generateHostScaffold(host: SidecarHostId, options: SidecarExportOptions): GeneratedScaffoldFile[] {
  const embedUrl = buildSidecarEmbedUrl(options.baseUrl, {
    tool: options.initialTool,
    host,
    theme: options.theme,
  });
  const appUrlOrigin = (() => {
    try {
      return new URL(options.baseUrl || 'http://localhost:4200').origin;
    } catch {
      return 'http://localhost:4200';
    }
  })();
  const hostOnly = appUrlOrigin.replace(/^https?:\/\//, '');
  const slug = (options.extensionName || 'devtools-sidecar').toLowerCase().replace(/[^a-z0-9-]/g, '-');

  if (host === 'vscode') {
    return [
      {
        path: 'src/extension.ts',
        language: 'typescript',
        summary: 'VS Code WebviewViewProvider with live editor selection sync & 1-click Apply back to active editor.',
        content: `import * as vscode from 'vscode';

const EMBED_URL = '${embedUrl}';

export function activate(context: vscode.ExtensionContext) {
  const provider = new DevToolsSidecarProvider(EMBED_URL);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider('devtoolsSidecar.view', provider, {
      webviewOptions: { retainContextWhenHidden: true },
    }),
    vscode.commands.registerCommand('devtoolsSidecar.sendSelection', () => {
      const editor = vscode.window.activeTextEditor;
      if (!editor) return;
      const text = editor.document.getText(editor.selection.isEmpty ? undefined : editor.selection);
      provider.postPayload(text);
    })
  );
}

class DevToolsSidecarProvider implements vscode.WebviewViewProvider {
  private view?: vscode.WebviewView;
  constructor(private readonly embedUrl: string) {}

  resolveWebviewView(webviewView: vscode.WebviewView): void {
    this.view = webviewView;
    webviewView.webview.options = { enableScripts: true };
    webviewView.webview.html = this.getHtml();

    webviewView.webview.onDidReceiveMessage(async (msg) => {
      if (msg?.type === 'dev-tools:apply-payload' && typeof msg.payload === 'string') {
        const editor = vscode.window.activeTextEditor;
        if (!editor) {
          await vscode.env.clipboard.writeText(msg.payload);
          vscode.window.showInformationMessage('Dev Tools payload copied to clipboard.');
          return;
        }
        await editor.edit((builder) => {
          const range = editor.selection.isEmpty
            ? new vscode.Range(0, 0, editor.document.lineCount, 0)
            : editor.selection;
          builder.replace(range, msg.payload);
        });
      }
    });
  }

  postPayload(payload: string): void {
    this.view?.webview.postMessage({
      channel: 'dev-tools-sidecar',
      version: 1,
      type: 'dev-tools:set-payload',
      host: 'vscode',
      payload,
      timestamp: new Date().toISOString(),
    });
  }

  private getHtml(): string {
    return \`<!doctype html>
<html>
<body style="margin:0;padding:0;height:100vh;overflow:hidden;">
  <iframe id="dt" src="\${this.embedUrl}" style="border:0;width:100%;height:100vh;"></iframe>
  <script>
    const vscode = acquireVsCodeApi();
    const frame = document.getElementById('dt');
    window.addEventListener('message', (ev) => {
      if (ev.source === window && ev.data?.channel === 'dev-tools-sidecar') {
        frame.contentWindow?.postMessage(ev.data, '*');
      } else if (ev.data?.channel === 'dev-tools-sidecar') {
        vscode.postMessage(ev.data);
      }
    });
  </script>
</body>
</html>\`;
  }
}
`,
      },
      {
        path: 'package.json',
        language: 'json',
        summary: 'VS Code extension manifest contributing the Activity Bar & Webview view container.',
        content: JSON.stringify(
          {
            name: slug,
            displayName: options.extensionName || 'Dev Tools Swiss-Army Sidecar',
            description: 'Offline JSON, SQL, X-Ray, Contract Diff & PII Scrubber docked inside VS Code.',
            version: '1.0.0',
            engines: { vscode: '^1.88.0' },
            categories: ['Other'],
            activationEvents: ['onView:devtoolsSidecar.view'],
            main: './out/extension.js',
            contributes: {
              viewsContainers: {
                activitybar: [
                  {
                    id: 'devtools-sidecar',
                    title: 'Dev Tools Sidecar',
                    icon: '$(json)',
                  },
                ],
              },
              views: {
                'devtools-sidecar': [
                  {
                    type: 'webview',
                    id: 'devtoolsSidecar.view',
                    name: 'Swiss-Army Sidecar',
                  },
                ],
              },
              commands: [
                {
                  command: 'devtoolsSidecar.sendSelection',
                  title: 'Dev Tools: Send Selection to Sidecar',
                },
              ],
            },
            scripts: {
              compile: 'tsc -p ./',
              watch: 'tsc -watch -p ./',
            },
            devDependencies: {
              '@types/vscode': '^1.88.0',
              typescript: '^5.6.0',
            },
          },
          null,
          2
        ),
      },
      {
        path: 'tsconfig.json',
        language: 'json',
        summary: 'TypeScript build configuration for the VS Code extension.',
        content: JSON.stringify(
          {
            compilerOptions: {
              module: 'commonjs',
              target: 'ES2022',
              outDir: 'out',
              lib: ['ES2022'],
              sourceMap: true,
              rootDir: 'src',
              strict: true,
            },
          },
          null,
          2
        ),
      },
    ];
  }

  if (host === 'chrome') {
    return [
      {
        path: 'manifest.json',
        language: 'json',
        summary: 'Chrome / Edge Manifest V3 DevTools Extension registration.',
        content: JSON.stringify(
          {
            manifest_version: 3,
            name: options.extensionName || 'Dev Tools Sidecar',
            version: '1.0.0',
            description: 'Inspect network JSON/HAR responses with X-Ray, Contract Diff & PII Scrubber inside F12 DevTools.',
            devtools_page: 'devtools.html',
            permissions: ['clipboardWrite'],
          },
          null,
          2
        ),
      },
      {
        path: 'devtools.html',
        language: 'html',
        summary: 'DevTools bootstrapper page referenced by manifest.json.',
        content: `<!doctype html>
<html>
  <head><meta charset="utf-8"><title>DevTools Sidecar Loader</title></head>
  <body><script src="devtools.js"></script></body>
</html>`,
      },
      {
        path: 'devtools.js',
        language: 'javascript',
        summary: 'Registers the F12 DevTools tab and forwards captured network JSON responses into the sidecar frame.',
        content: `let panelWindow = null;

chrome.devtools.panels.create(
  'Dev Tools Sidecar',
  '',
  'panel.html',
  (panel) => {
    panel.onShown.addListener((win) => {
      panelWindow = win;
    });
  }
);

chrome.devtools.network.onRequestFinished.addListener((request) => {
  const mime = request?.response?.content?.mimeType || '';
  if (!mime.includes('json') && !mime.includes('text')) return;
  request.getContent((body) => {
    if (!body || !panelWindow) return;
    panelWindow.postMessage(
      {
        channel: 'dev-tools-sidecar',
        version: 1,
        type: 'dev-tools:set-payload',
        host: 'chrome',
        tool: '${options.initialTool}',
        payload: body,
        timestamp: new Date().toISOString(),
      },
      '*'
    );
  });
});
`,
      },
      {
        path: 'panel.html',
        language: 'html',
        summary: 'F12 DevTools panel container hosting the embedded Sidecar iframe.',
        content: `<!doctype html>
<html>
  <body style="margin:0;height:100vh;overflow:hidden;">
    <iframe id="sidecarFrame" src="${embedUrl}" style="border:0;width:100%;height:100vh;"></iframe>
    <script src="panel.js"></script>
  </body>
</html>`,
      },
      {
        path: 'panel.js',
        language: 'javascript',
        summary: 'Forwards network payloads to the embedded iframe and copies Apply actions to clipboard.',
        content: `const frame = document.getElementById('sidecarFrame');
window.addEventListener('message', async (ev) => {
  if (!ev.data || ev.data.channel !== 'dev-tools-sidecar') return;
  if (ev.data.type === 'dev-tools:set-payload') {
    frame.contentWindow?.postMessage(ev.data, '*');
  } else if (ev.data.type === 'dev-tools:apply-payload' && typeof ev.data.payload === 'string') {
    await navigator.clipboard?.writeText(ev.data.payload);
  }
});`,
      },
    ];
  }

  if (host === 'teams') {
    return [
      {
        path: 'manifest.json',
        language: 'json',
        summary: 'Microsoft Teams App Manifest (v1.17) configuring a Personal & Configurable Sidecar Tab.',
        content: JSON.stringify(
          {
            $schema: 'https://developer.microsoft.com/en-us/json-schemas/teams/v1.17/MicrosoftTeams.schema.json',
            manifestVersion: '1.17',
            version: '1.0.0',
            id: '00000000-0000-4000-8000-000000004242',
            developer: {
              name: 'Engineering Tools',
              websiteUrl: appUrlOrigin,
              privacyUrl: `${appUrlOrigin}/tools`,
              termsOfUseUrl: `${appUrlOrigin}/tools`,
            },
            name: {
              short: (options.extensionName || 'Dev Tools').slice(0, 30),
              full: options.extensionName || 'Dev Tools Swiss-Army Sidecar',
            },
            description: {
              short: 'Offline JSON, SQL, X-Ray, Contract Diff & PII Scrubber inside Teams.',
              full: 'Embeds Dev Tools natively inside Microsoft Teams with automatic theme sync and zero external telemetry.',
            },
            icons: { outline: 'outline.png', color: 'color.png' },
            accentColor: '#38BDF8',
            staticTabs: [
              {
                entityId: 'devtools-sidecar-home',
                name: 'Dev Tools',
                contentUrl: embedUrl,
                websiteUrl: embedUrl,
                scopes: ['personal'],
              },
            ],
            validDomains: [hostOnly],
          },
          null,
          2
        ),
      },
      {
        path: 'teams-bridge.ts',
        language: 'typescript',
        summary: 'TeamsJS v2 bootstrap snippet syncing Teams dark/contrast/default themes with Dev Tools Sidecar.',
        content: `import { app } from '@microsoft/teams-js';

export async function mountTeamsSidecarBridge(iframe: HTMLIFrameElement): Promise<void> {
  await app.initialize();
  const ctx = await app.getContext();
  const sendTheme = (teamsTheme?: string) => {
    const mapped = teamsTheme === 'default' ? 'light' : 'dark';
    iframe.contentWindow?.postMessage(
      {
        channel: 'dev-tools-sidecar',
        version: 1,
        type: 'dev-tools:theme',
        host: 'teams',
        theme: mapped,
        timestamp: new Date().toISOString(),
      },
      '*'
    );
  };

  sendTheme(ctx.app?.theme);
  app.registerOnThemeChangeHandler((nextTheme) => sendTheme(nextTheme));
}
`,
      },
    ];
  }

  return [
    {
      path: 'sidecar-sdk.ts',
      language: 'typescript',
      summary: 'Zero-dependency TypeScript controller to embed Dev Tools into any web portal with typed callbacks.',
      content: `export interface DevToolsSidecarHandle {
  sendPayload(payload: string, tool?: string): void;
  setTheme(theme: 'dark' | 'light'): void;
  destroy(): void;
}

export function mountDevToolsSidecar(opts: {
  container: HTMLElement;
  baseUrl?: string;
  tool?: string;
  theme?: 'dark' | 'light';
  widthPx?: number;
  onApply?: (payload: string) => void;
}): DevToolsSidecarHandle {
  const frame = document.createElement('iframe');
  const params = new URLSearchParams({
    embed: '1',
    host: 'widget',
    theme: opts.theme ?? 'dark',
  });
  const base = (opts.baseUrl ?? '${appUrlOrigin}').replace(/\\/+$/, '');
  frame.src = \`\${base}/\${opts.tool ?? '${options.initialTool}'}?\${params.toString()}\`;
  frame.style.width = \`\${opts.widthPx ?? ${options.widthPx}}px\`;
  frame.style.height = '100%';
  frame.style.border = '1px solid #334155';
  frame.style.borderRadius = '12px';
  opts.container.appendChild(frame);

  const onMsg = (ev: MessageEvent) => {
    if (ev.data?.channel !== 'dev-tools-sidecar') return;
    if (ev.data.type === 'dev-tools:apply-payload' && typeof ev.data.payload === 'string') {
      opts.onApply?.(ev.data.payload);
    }
  };
  window.addEventListener('message', onMsg);

  const post = (type: string, extra: Record<string, unknown>) => {
    frame.contentWindow?.postMessage({
      channel: 'dev-tools-sidecar',
      version: 1,
      type,
      host: 'widget',
      timestamp: new Date().toISOString(),
      ...extra,
    }, '*');
  };

  return {
    sendPayload: (payload, tool) => post('dev-tools:set-payload', { payload, tool }),
    setTheme: (theme) => post('dev-tools:theme', { theme }),
    destroy: () => {
      window.removeEventListener('message', onMsg);
      frame.remove();
    },
  };
}
`,
    },
    {
      path: 'bookmarklet.js',
      language: 'javascript',
      summary: 'Floating Dev Tools sidecar drawer toggle for any browser tab.',
      content: `javascript:(()=>{const id='dt-floating-sidecar';const ex=document.getElementById(id);if(ex){ex.remove();return;}const f=document.createElement('iframe');f.id=id;f.src='${embedUrl}';f.style.cssText='position:fixed;top:16px;right:16px;width:${options.widthPx}px;height:82vh;z-index:2147483647;border:1px solid #38bdf8;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.45);background:#0b1020;';document.body.appendChild(f);})();`,
    },
  ];
}
