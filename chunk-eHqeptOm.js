import{t as de$1}from"./chunk-xtgVgslI.js";import{r as ce$1}from"./chunk-CW5g2RwK.js";import"./chunk-Ctkry39i.js";import"./chunk-CY-ejdX2.js";import"./chunk-CmkDl6K1.js";import"./chunk-C09FJn09.js";import{r as fe}from"./chunk-puFflB7u.js";import{t as B}from"./chunk-CggESDUV.js";import{$n as yc,Bt as Wf,En as ni,Ft as TE,H as np,Jn as xE,Jt as ae$1,K as tp,Kn as wE,Nn as pp,Pn as qe,Q as CE,Qt as eE,R as fe$1,Rn as sp,St as NE,Vn as uu,X as Ay,_t as LE,d as r,dt as HI,en as fc,fn as ip,ft as Hl,g as Ke,ht as Kf,it as E,lr as d,lt as Gf,p as o,q as ts,rr as zn,tr as zf,un as hp,wt as OE,x as Ye,y as Ut,zn as uI,zt as Vl}from"./main-GAZUQ2ZO.js";import{n as _,t as I}from"./chunk-BwDNGB2K.js";import{t as D$1}from"./chunk-BP6QzNkX.js";var S=[{id:`vscode`,label:`VS Code Webview Sidebar`,shortLabel:`VS Code`,icon:`terminal`,defaultWidthPx:360,bridgeApi:`vscode.postMessage / WebviewViewProvider`,description:`Dock Dev Tools inside the VS Code Activity Bar, sync editor selections automatically, and apply cleaned JSON/SQL/DTOs back in 1 click.`,sampleTitle:`Active Editor Selection (API Response DTO)`,suggestedTool:`converter`,samplePayload:`{
  "order_id": "ord_9012",
  "customer_email": "alice@contoso.com",
  "billing_address": { "postal_code": "98052", "country_code": "US" },
  "raw_jwt": "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ1c3JfMSJ9.sig"
}`,installSteps:[`Create an empty folder and copy package.json, tsconfig.json, and src/extension.ts from the Generator tab.`,`Run npm install && npm run compile, then press F5 inside VS Code to open the Extension Development Host.`,`Open the Dev Tools Sidecar view in the Explorer/Activity Bar — editor selections push straight into the panel.`]},{id:`chrome`,label:`Chrome / Edge DevTools Panel`,shortLabel:`Chrome DevTools`,icon:`developer_mode`,defaultWidthPx:420,bridgeApi:`chrome.devtools.panels + network.onRequestFinished`,description:`Add a dedicated F12 DevTools tab that inspects failed XHR/Fetch responses in X-Ray, scrubs PII before bug reports, or replays payloads in Mock API.`,sampleTitle:`Intercepted XHR /orders/42 Response Body`,suggestedTool:`xray`,samplePayload:`"{\\"status\\":500,\\"trace\\":\\"Bearer eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiYWRtaW4ifQ.sig\\",\\"user_email\\":\\"ops@acme.io\\"}"`,installSteps:[`Save manifest.json, devtools.html, devtools.js, panel.html, and panel.js into one extension folder.`,`Open chrome://extensions (or edge://extensions), enable Developer Mode, and click Load Unpacked.`,`Open F12 DevTools on any site and pick the "DevTools Sidecar" tab to inspect live network traffic.`]},{id:`teams`,label:`Microsoft Teams App & Tab`,shortLabel:`MS Teams`,icon:`groups`,defaultWidthPx:400,bridgeApi:`@microsoft/teams-js v2 app.initialize() + theme sync`,description:`Embed Dev Tools as a Teams Personal or Channel Tab with automatic dark/contrast/default theme sync via @microsoft/teams-js.`,sampleTitle:`Teams Incident Thread Webhook Payload`,suggestedTool:`data-shield`,samplePayload:`{
  "incidentId": "INC-4481",
  "reportedBy": "sarah.connor@sky.net",
  "clientIp": "203.0.113.19",
  "ssn": "123-45-6789",
  "summary": "Timeout calling /api/v2/payments"
}`,installSteps:[`Deploy Dev Tools on HTTPS (or localhost tunnel for local testing) and set validDomains in manifest.json.`,`Host teams-bridge.ts logic (already supported by ?embed=1&host=teams in this app) and zip manifest.json with two icons.`,`Upload the zip via Teams Admin Center or "Apps -> Manage your apps -> Upload a custom app".`]},{id:`widget`,label:`Universal Iframe & Bookmarklet`,shortLabel:`Portal Widget`,icon:`picture_in_picture`,defaultWidthPx:380,bridgeApi:`window.postMessage Typed Sidecar SDK`,description:`Mount Dev Tools inside Swagger UI, Grafana, Kibana, Jenkins, or any internal admin portal via a tiny TypeScript SDK or bookmarklet.`,sampleTitle:`Portal Log / Config Snippet`,suggestedTool:`contract-diff`,samplePayload:`{
  "serviceName": "checkout-api",
  "env_region": "us-east-1",
  "token_ttl_sec": 900
}`,installSteps:[`Copy sidecar-sdk.ts into your portal frontend or save bookmarklet.js in your browser bookmarks bar.`,`Pass ?embed=1&tool=xray (or any route) so navigation chrome stays tucked away.`,`Listen to dev-tools:apply-payload events in your host app to write transformed text back.`]}];var te=[{id:`xray`,label:`X-Ray Peel`,icon:`biotech`},{id:`json-pretty`,label:`Pretty JSON`,icon:`data_object`},{id:`json-minify`,label:`Minify`,icon:`compress`},{id:`to-camel`,label:`camelCase Keys`,icon:`transform`},{id:`to-pascal`,label:`PascalCase Keys`,icon:`title`},{id:`to-snake`,label:`snake_case Keys`,icon:`code`},{id:`pii-scrub`,label:`PII Scrub`,icon:`enhanced_encryption`},{id:`base64-decode`,label:`Base64 Decode`,icon:`lock_open`},{id:`base64-encode`,label:`Base64 Encode`,icon:`enhanced_encryption`}];function D(s,t){return`${(s.trim()||`http://localhost:4200`).replace(/\/+$/,``)}/${t.tool.replace(/^\/+|\/+$/g,``)||`xray`}?${new URLSearchParams({embed:`1`,host:t.host,theme:t.theme}).toString()}`}function ie(s){let t=s;for(let i of s.children){let e=ie(i);e.depth>=t.depth&&(t=e)}return t}function ne(s,t){let i=t??``;if(!i.trim())return{ok:!1,output:``,badge:`Empty`,error:`Paste or send input from the host first.`};try{switch(s){case`xray`:{let e=de$1(i);return{ok:!0,output:ie(e.rootNode).content||e.unescapedText,badge:`X-Ray (${e.layerCount} layer(s), ${e.secrets.length} secret(s))`}}case`json-pretty`:{let e=JSON.parse(i);return{ok:!0,output:JSON.stringify(e,null,2),badge:`Pretty JSON`}}case`json-minify`:{let e=JSON.parse(i);return{ok:!0,output:JSON.stringify(e),badge:`Minified JSON`}}case`to-camel`:{let e=D$1(JSON.parse(i),{caseMode:`camel`,deep:!0,acronymMode:`preserve`,ignoreKeys:[]});return{ok:!0,output:e.outputJson,badge:`camelCase (${e.renamedCount} renamed)`}}case`to-pascal`:{let e=D$1(JSON.parse(i),{caseMode:`pascal`,deep:!0,acronymMode:`preserve`,ignoreKeys:[]});return{ok:!0,output:e.outputJson,badge:`PascalCase (${e.renamedCount} renamed)`}}case`to-snake`:{let e=D$1(JSON.parse(i),{caseMode:`snake`,deep:!0,acronymMode:`preserve`,ignoreKeys:[]});return{ok:!0,output:e.outputJson,badge:`snake_case (${e.renamedCount} renamed)`}}case`pii-scrub`:{let e=ce$1({input:i,defaultStrategy:`pseudonymize`});return{ok:!0,output:e.sanitizedOutput,badge:`PII Scrubbed (${e.maskedHits} hit(s), ${e.privacyScore}% score)`}}case`base64-decode`:{let e=i.trim().replace(/-/g,`+`).replace(/_/g,`/`),r=atob(e),l=Uint8Array.from(r,se=>se.charCodeAt(0));return{ok:!0,output:new TextDecoder().decode(l),badge:`UTF-8 Base64 Decoded`}}case`base64-encode`:{let e=new TextEncoder().encode(i),r=``;return e.forEach(l=>r+=String.fromCharCode(l)),{ok:!0,output:btoa(r),badge:`UTF-8 Base64 Encoded`}}}}catch(e){return{ok:!1,output:i,badge:`Error`,error:e instanceof Error?e.message:`Transform failed.`}}}function oe(s,t){let i=D(t.baseUrl,{tool:t.initialTool,host:s,theme:t.theme}),e=(()=>{try{return new URL(t.baseUrl||`http://localhost:4200`).origin}catch{return`http://localhost:4200`}})(),r=e.replace(/^https?:\/\//,``),l=(t.extensionName||`devtools-sidecar`).toLowerCase().replace(/[^a-z0-9-]/g,`-`);return s===`vscode`?[{path:`src/extension.ts`,language:`typescript`,summary:`VS Code WebviewViewProvider with live editor selection sync & 1-click Apply back to active editor.`,content:`import * as vscode from 'vscode';

const EMBED_URL = '${i}';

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
  <\/script>
</body>
</html>\`;
  }
}
`},{path:`package.json`,language:`json`,summary:`VS Code extension manifest contributing the Activity Bar & Webview view container.`,content:JSON.stringify({name:l,displayName:t.extensionName||`Dev Tools Swiss-Army Sidecar`,description:`Offline JSON, SQL, X-Ray, Contract Diff & PII Scrubber docked inside VS Code.`,version:`1.0.0`,engines:{vscode:`^1.88.0`},categories:[`Other`],activationEvents:[`onView:devtoolsSidecar.view`],main:`./out/extension.js`,contributes:{viewsContainers:{activitybar:[{id:`devtools-sidecar`,title:`Dev Tools Sidecar`,icon:`$(json)`}]},views:{"devtools-sidecar":[{type:`webview`,id:`devtoolsSidecar.view`,name:`Swiss-Army Sidecar`}]},commands:[{command:`devtoolsSidecar.sendSelection`,title:`Dev Tools: Send Selection to Sidecar`}]},scripts:{compile:`tsc -p ./`,watch:`tsc -watch -p ./`},devDependencies:{"@types/vscode":`^1.88.0`,typescript:`^5.6.0`}},null,2)},{path:`tsconfig.json`,language:`json`,summary:`TypeScript build configuration for the VS Code extension.`,content:JSON.stringify({compilerOptions:{module:`commonjs`,target:`ES2022`,outDir:`out`,lib:[`ES2022`],sourceMap:!0,rootDir:`src`,strict:!0}},null,2)}]:s===`chrome`?[{path:`manifest.json`,language:`json`,summary:`Chrome / Edge Manifest V3 DevTools Extension registration.`,content:JSON.stringify({manifest_version:3,name:t.extensionName||`Dev Tools Sidecar`,version:`1.0.0`,description:`Inspect network JSON/HAR responses with X-Ray, Contract Diff & PII Scrubber inside F12 DevTools.`,devtools_page:`devtools.html`,permissions:[`clipboardWrite`]},null,2)},{path:`devtools.html`,language:`html`,summary:`DevTools bootstrapper page referenced by manifest.json.`,content:`<!doctype html>
<html>
  <head><meta charset="utf-8"><title>DevTools Sidecar Loader</title></head>
  <body><script src="devtools.js"><\/script></body>
</html>`},{path:`devtools.js`,language:`javascript`,summary:`Registers the F12 DevTools tab and forwards captured network JSON responses into the sidecar frame.`,content:`let panelWindow = null;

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
        tool: '${t.initialTool}',
        payload: body,
        timestamp: new Date().toISOString(),
      },
      '*'
    );
  });
});
`},{path:`panel.html`,language:`html`,summary:`F12 DevTools panel container hosting the embedded Sidecar iframe.`,content:`<!doctype html>
<html>
  <body style="margin:0;height:100vh;overflow:hidden;">
    <iframe id="sidecarFrame" src="${i}" style="border:0;width:100%;height:100vh;"></iframe>
    <script src="panel.js"><\/script>
  </body>
</html>`},{path:`panel.js`,language:`javascript`,summary:`Forwards network payloads to the embedded iframe and copies Apply actions to clipboard.`,content:`const frame = document.getElementById('sidecarFrame');
window.addEventListener('message', async (ev) => {
  if (!ev.data || ev.data.channel !== 'dev-tools-sidecar') return;
  if (ev.data.type === 'dev-tools:set-payload') {
    frame.contentWindow?.postMessage(ev.data, '*');
  } else if (ev.data.type === 'dev-tools:apply-payload' && typeof ev.data.payload === 'string') {
    await navigator.clipboard?.writeText(ev.data.payload);
  }
});`}]:s===`teams`?[{path:`manifest.json`,language:`json`,summary:`Microsoft Teams App Manifest (v1.17) configuring a Personal & Configurable Sidecar Tab.`,content:JSON.stringify({$schema:`https://developer.microsoft.com/en-us/json-schemas/teams/v1.17/MicrosoftTeams.schema.json`,manifestVersion:`1.17`,version:`1.0.0`,id:`00000000-0000-4000-8000-000000004242`,developer:{name:`Engineering Tools`,websiteUrl:e,privacyUrl:`${e}/tools`,termsOfUseUrl:`${e}/tools`},name:{short:(t.extensionName||`Dev Tools`).slice(0,30),full:t.extensionName||`Dev Tools Swiss-Army Sidecar`},description:{short:`Offline JSON, SQL, X-Ray, Contract Diff & PII Scrubber inside Teams.`,full:`Embeds Dev Tools natively inside Microsoft Teams with automatic theme sync and zero external telemetry.`},icons:{outline:`outline.png`,color:`color.png`},accentColor:`#38BDF8`,staticTabs:[{entityId:`devtools-sidecar-home`,name:`Dev Tools`,contentUrl:i,websiteUrl:i,scopes:[`personal`]}],validDomains:[r]},null,2)},{path:`teams-bridge.ts`,language:`typescript`,summary:`TeamsJS v2 bootstrap snippet syncing Teams dark/contrast/default themes with Dev Tools Sidecar.`,content:`import { app } from '@microsoft/teams-js';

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
`}]:[{path:`sidecar-sdk.ts`,language:`typescript`,summary:`Zero-dependency TypeScript controller to embed Dev Tools into any web portal with typed callbacks.`,content:`export interface DevToolsSidecarHandle {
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
  const base = (opts.baseUrl ?? '${e}').replace(/\\/+$/, '');
  frame.src = \`\${base}/\${opts.tool ?? '${t.initialTool}'}?\${params.toString()}\`;
  frame.style.width = \`\${opts.widthPx ?? ${t.widthPx}}px\`;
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
`},{path:`bookmarklet.js`,language:`javascript`,summary:`Floating Dev Tools sidecar drawer toggle for any browser tab.`,content:`javascript:(()=>{const id='dt-floating-sidecar';const ex=document.getElementById(id);if(ex){ex.remove();return;}const f=document.createElement('iframe');f.id=id;f.src='${i}';f.style.cssText='position:fixed;top:16px;right:16px;width:${t.widthPx}px;height:82vh;z-index:2147483647;border:1px solid #38bdf8;border-radius:12px;box-shadow:0 20px 50px rgba(0,0,0,.45);background:#0b1020;';document.body.appendChild(f);})();`}]}var H=(s,t)=>t.id;var ae=(s,t)=>t.path;function de(s,t){if(s&1){let i=OE();ni(0,`button`,57),Kf(`click`,function(){let r=Vl(i).$implicit,l=LE();return Hl(l.selectHost(r.id))}),ni(1,`mat-icon`),uI(2),fc(),ni(3,`span`),uI(4),fc()()}if(s&2){let i=t.$implicit,e=LE();sp(`active`,e.selectedHostId()===i.id),Gf(`aria-selected`,e.selectedHostId()===i.id),Ay(2),pp(i.icon),Ay(2),pp(i.shortLabel)}}function le(s,t){if(s&1&&(ni(0,`option`,13),uI(1),fc()),s&2){let i=t.$implicit;Wf(`value`,i.path),Ay(),pp(i.label)}}function ce(s,t){if(s&1&&(ni(0,`div`,24)(1,`mat-icon`),uI(2,`info`),fc(),ni(3,`span`),uI(4),fc()()),s&2){let i=LE();Ay(4),pp(i.statusMessage())}}function pe(s,t){if(s&1){let i=OE();ni(0,`button`,58),Kf(`click`,function(){let r=Vl(i).$implicit,l=LE();return Hl(l.runQuickTransform(r.id))}),ni(1,`mat-icon`),uI(2),fc(),ni(3,`span`),uI(4),fc()()}if(s&2){let i=t.$implicit,e=LE();sp(`active`,e.lastAction()===i.id),Ay(2),pp(i.icon),Ay(2),pp(i.label)}}function me(s,t){if(s&1&&(ni(0,`div`,39),uI(1),fc()),s&2){let i=LE();Ay(),pp(i.simError())}}function ue(s,t){s&1&&(ni(0,`p`,48),uI(1,`Click `),ni(2,`strong`),uI(3,`Host -> Sidecar`),fc(),uI(4,` or `),ni(5,`strong`),uI(6,`Apply -> Host`),fc(),uI(7,` above to inspect live `),ni(8,`code`),uI(9,`dev-tools-sidecar`),fc(),uI(10,` v1 envelopes.`),fc())}function ge(s,t){if(s&1&&(ni(0,`div`,59)(1,`span`,60),uI(2),fc(),ni(3,`code`,61),uI(4),fc(),ni(5,`span`,62),uI(6),fc()()),s&2){let i=t.$implicit;Ay(),sp(`out`,i.direction===`sidecar->host`),Ay(),yc(` `,i.direction,` `),Ay(2),pp(i.envelope.type),Ay(2),yc(` `,i.envelope.payload?i.envelope.payload.length+` chars`:``,` `)}}function ve(s,t){if(s&1&&(ni(0,`div`,49),NE(1,ge,7,5,`div`,59,H),fc()),s&2){let i=LE();Ay(),xE(i.wireLog())}}function he(s,t){if(s&1){let i=OE();ni(0,`button`,63),Kf(`click`,function(){let r=Vl(i).$index,l=LE();return Hl(l.selectedFileIdx.set(r))}),ni(1,`code`),uI(2),fc()()}if(s&2){let i=t.$implicit,e=t.$index,r=LE();sp(`active`,r.selectedFileIdx()===e),Gf(`aria-selected`,r.selectedFileIdx()===e),Ay(2),pp(i.path)}}function be(s,t){if(s&1&&(ni(0,`li`),uI(1),fc()),s&2){let i=t.$implicit;Ay(),pp(i)}}var re=class s{router=E(fe$1);handoff=E(ts);toolActions=E(Ut);destroyRef=E(ae$1);hosts=S;quickActions=te;catalogTools=HI(()=>qe.map(t=>({path:t.path,label:t.label})).sort((t,i)=>t.label.localeCompare(i.label)));selectedHostId=zn(`vscode`);initialTool=zn(`xray`);embedTheme=zn(`dark`);widthPx=zn(360);baseUrl=zn(typeof window<`u`&&window.location?.origin?window.location.origin:`http://localhost:4200`);extensionName=zn(`Dev Tools Sidecar`);simInput=zn(S[0].samplePayload);simOutput=zn(``);simBadge=zn(`Ready — run a micro-tool or edit payload`);simError=zn(``);lastAction=zn(`xray`);selectedFileIdx=zn(0);wireLog=zn([]);statusMessage=zn(``);activeHost=HI(()=>S.find(t=>t.id===this.selectedHostId())??S[0]);embedUrl=HI(()=>D(this.baseUrl(),{tool:this.initialTool(),host:this.selectedHostId(),theme:this.embedTheme()}));generatedFiles=HI(()=>oe(this.selectedHostId(),{baseUrl:this.baseUrl(),initialTool:this.initialTool(),theme:this.embedTheme(),extensionName:this.extensionName(),widthPx:this.widthPx()}));activeFile=HI(()=>{let t=this.generatedFiles();return t[Math.min(this.selectedFileIdx(),Math.max(0,t.length-1))]??t[0]});constructor(){uu(()=>{let t={host:this.selectedHostId(),tool:this.initialTool(),theme:this.embedTheme(),widthPx:this.widthPx(),baseUrl:this.baseUrl(),extensionName:this.extensionName(),simInput:this.simInput()};tp(`sidecar`,JSON.stringify(t))})}ngOnInit(){let t=np(`sidecar`);if(t)try{let r=JSON.parse(t);(r.host===`vscode`||r.host===`chrome`||r.host===`teams`||r.host===`widget`)&&this.selectedHostId.set(r.host),typeof r.tool==`string`&&r.tool&&this.initialTool.set(r.tool),(r.theme===`dark`||r.theme===`light`)&&this.embedTheme.set(r.theme),typeof r.widthPx==`number`&&this.widthPx.set(r.widthPx),typeof r.baseUrl==`string`&&r.baseUrl&&this.baseUrl.set(r.baseUrl),typeof r.extensionName==`string`&&r.extensionName&&this.extensionName.set(r.extensionName),typeof r.simInput==`string`&&this.simInput.set(r.simInput)}catch{}let i=this.handoff.consume(`sidecar`),e=this.handoff.consumeMeta(`sidecar`);e?.tool&&this.initialTool.set(e.tool),i&&(this.simInput.set(i),this.flashStatus(`Loaded incoming handoff payload into Sidecar Simulator.`)),this.runQuickTransform(this.lastAction()),this.toolActions.register(this.destroyRef,()=>[{id:`sc-copy-url`,label:`Copy Embed URL (?embed=1)`,icon:`link`,run:()=>{this.copyEmbedUrl()}},{id:`sc-copy-file`,label:`Copy Active Extension File`,icon:`content_copy`,run:()=>{this.copyActiveFile()}},{id:`sc-launch`,label:`Preview Live ?embed=1 Mode`,icon:`open_in_new`,run:()=>this.launchLiveEmbedPreview()}])}selectHost(t){let i=S.find(e=>e.id===t);i&&(this.selectedHostId.set(i.id),this.widthPx.set(i.defaultWidthPx),this.initialTool.set(i.suggestedTool),this.simInput.set(i.samplePayload),this.selectedFileIdx.set(0),this.runQuickTransform(i.id===`chrome`?`xray`:i.id===`teams`?`pii-scrub`:`to-camel`),this.flashStatus(`Switched target host to ${i.label}.`))}simulatePushFromHost(){let t=this.activeHost(),i={channel:o,version:1,type:`dev-tools:set-payload`,host:t.id,tool:this.initialTool(),payload:t.samplePayload,timestamp:(/* @__PURE__ */ new Date()).toISOString()};this.simInput.set(t.samplePayload),this.runQuickTransform(this.lastAction()),this.appendLog(`host->sidecar`,i),this.flashStatus(`Simulated ${t.shortLabel} sending active payload -> Sidecar.`)}runQuickTransform(t){this.lastAction.set(t);let i=ne(t,this.simInput());this.simOutput.set(i.output),this.simBadge.set(i.badge),this.simError.set(i.error??``)}simulateApplyBackToHost(){let t=this.simOutput()||this.simInput(),i={channel:o,version:1,type:`dev-tools:apply-payload`,host:this.selectedHostId(),tool:this.initialTool(),payload:t,applyMode:this.selectedHostId()===`vscode`?`replace-selection`:`copy-clipboard`,timestamp:(/* @__PURE__ */ new Date()).toISOString()};this.appendLog(`sidecar->host`,i),this.flashStatus(`Emitted dev-tools:apply-payload (${t.length} chars) back to ${this.activeHost().shortLabel}.`)}openPayloadInFullTool(){let t=this.initialTool()||`xray`;this.handoff.send(t,this.simOutput()||this.simInput(),{from:`sidecar`})}launchLiveEmbedPreview(){let t=this.initialTool()||`xray`;this.router.navigate([`/`+t],{queryParams:{embed:`1`,host:this.selectedHostId(),theme:this.embedTheme()}})}async copyEmbedUrl(){await d(this.embedUrl()),this.flashStatus(`Copied ?embed=1 deep-link URL.`)}async copyActiveFile(){let t=this.activeFile();t&&(await d(t.content),this.flashStatus(`Copied ${t.path}.`))}downloadActiveFile(){let t=this.activeFile();if(!t)return;let i=t.path.split(`/`).pop()||`sidecar-file.txt`;r(t.content,i,`text/plain`),this.flashStatus(`Downloaded ${i}.`)}downloadBundleManifest(){let t={host:this.selectedHostId(),embedUrl:this.embedUrl(),generatedAt:(/* @__PURE__ */ new Date()).toISOString(),installSteps:this.activeHost().installSteps,files:this.generatedFiles().map(e=>({path:e.path,content:e.content}))},i=`${this.selectedHostId()}-sidecar-scaffold.json`;r(JSON.stringify(t,null,2),i,`application/json`),this.flashStatus(`Downloaded complete ${i} bundle.`)}appendLog(t,i){let e={id:`${Date.now()}-${Math.random().toString(36).slice(2,6)}`,direction:t,envelope:i};this.wireLog.update(r=>[e,...r].slice(0,8))}flashStatus(t){this.statusMessage.set(t)}static ɵfac=function(i){return new(i||s)};static ɵcmp=eE({type:s,selectors:[[`app-sidecar`]],decls:139,vars:31,consts:[[`toolPath`,`sidecar`,3,`hasOptions`],[`shellHeaderActions`,``,1,`dt-header-actions`],[`type`,`button`,`title`,`Copy ?embed=1 sidecar deep-link URL`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,`title`,`Preview real chromeless ?embed=1 route inside this tab`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,`title`,`Download all host scaffold files as JSON bundle`,1,`dt-btn-primary`,3,`click`],[1,`sc-shell`],[1,`sc-top-card`],[`role`,`tablist`,`aria-label`,`Target host environment`,1,`sc-host-tabs`],[`type`,`button`,`role`,`tab`,1,`sc-host-btn`,3,`active`],[1,`sc-host-desc`],[1,`sc-config-row`],[1,`sc-field`],[`aria-label`,`Initial tool opened inside sidecar`,3,`change`,`value`],[3,`value`],[`aria-label`,`Sidecar default theme`,3,`change`,`value`],[`value`,`dark`],[`value`,`light`],[`type`,`number`,`min`,`300`,`max`,`720`,`aria-label`,`Sidecar dock width in pixels`,1,`sc-num-input`,3,`input`,`value`],[1,`sc-field`,`sc-grow`],[`type`,`url`,`placeholder`,`https://your-devtools-host`,`aria-label`,`Base URL where Dev Tools is hosted`,1,`sc-url-input`,3,`input`,`value`],[`type`,`text`,`aria-label`,`Extension or Teams app name`,1,`sc-name-input`,3,`input`,`value`],[1,`sc-url-bar`],[1,`sc-url-label`],[1,`sc-url-code`],[`role`,`status`,`aria-live`,`polite`,1,`sc-status-line`],[`aria-label`,`Sidecar simulator and scaffold code generator`,1,`sc-main-grid`],[1,`sc-sim-card`],[1,`sc-card-head`],[1,`sc-sub`],[1,`sc-btn-group`],[`type`,`button`,`title`,`Simulate host pushing selection/response via postMessage`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,`title`,`Send transformed output back to host via dev-tools:apply-payload`,1,`dt-btn-primary`,3,`click`],[1,`sc-dock-frame`],[1,`sc-dock-header`],[1,`sc-dock-badge`],[1,`sc-result-badge`],[`type`,`button`,`title`,`Send payload straight into selected full tool`,1,`dt-btn-secondary`,`sc-open-btn`,3,`click`],[`role`,`group`,`aria-label`,`Sidecar instant micro-transforms`,1,`sc-quick-strip`],[`type`,`button`,1,`sc-quick-btn`,3,`active`],[`role`,`alert`,1,`sc-err-line`],[1,`sc-dock-editors`],[1,`sc-mini-block`],[1,`sc-mini-label`],[1,`sc-editor-box`],[`language`,`json`,`height`,`165px`,`ariaLabel`,`Simulated inbound host payload`,3,`valueChange`,`value`],[`language`,`json`,`height`,`165px`,`ariaLabel`,`Sidecar transformed output`,3,`value`,`readOnly`],[1,`sc-wire-log`],[1,`sc-wire-head`],[1,`sc-wire-empty`],[1,`sc-wire-list`],[1,`sc-export-card`],[`type`,`button`,1,`dt-btn-secondary`,3,`click`],[`type`,`button`,1,`dt-btn-primary`,3,`click`],[`role`,`tablist`,`aria-label`,`Generated scaffold files`,1,`sc-file-tabs`],[`type`,`button`,`role`,`tab`,1,`sc-file-tab`,3,`active`],[`height`,`clamp(250px, calc(100dvh - 460px), 420px)`,`ariaLabel`,`Generated extension or SDK scaffold code`,3,`value`,`language`,`readOnly`],[1,`sc-install-box`],[`type`,`button`,`role`,`tab`,1,`sc-host-btn`,3,`click`],[`type`,`button`,1,`sc-quick-btn`,3,`click`],[1,`sc-wire-row`],[1,`sc-dir-pill`],[1,`sc-wire-type`],[1,`sc-wire-meta`],[`type`,`button`,`role`,`tab`,1,`sc-file-tab`,3,`click`]],template:function(i,e){i&1&&(ni(0,`app-tool-shell`,0)(1,`div`,1)(2,`button`,2),Kf(`click`,function(){return e.copyEmbedUrl()}),ni(3,`mat-icon`),uI(4,`link`),fc(),ni(5,`span`),uI(6,`Copy Embed URL`),fc()(),ni(7,`button`,3),Kf(`click`,function(){return e.launchLiveEmbedPreview()}),ni(8,`mat-icon`),uI(9,`open_in_new`),fc(),ni(10,`span`),uI(11,`Preview ?embed=1`),fc()(),ni(12,`button`,4),Kf(`click`,function(){return e.downloadBundleManifest()}),ni(13,`mat-icon`),uI(14,`download`),fc(),ni(15,`span`),uI(16,`Download Bundle`),fc()()(),ni(17,`div`,5)(18,`mat-card`,6)(19,`div`,7),NE(20,de,5,5,`button`,8,H),fc(),ni(22,`p`,9),uI(23),ni(24,`code`),uI(25),fc()(),ni(26,`div`,10)(27,`label`,11)(28,`span`),uI(29,`Initial Tool`),fc(),ni(30,`select`,12),Kf(`change`,function(l){return e.initialTool.set(l.target.value)}),NE(31,le,2,2,`option`,13,ae),fc()(),ni(33,`label`,11)(34,`span`),uI(35,`Theme`),fc(),ni(36,`select`,14),Kf(`change`,function(l){return e.embedTheme.set(l.target.value)}),ni(37,`option`,15),uI(38,`Dark (Sync)`),fc(),ni(39,`option`,16),uI(40,`Light`),fc()()(),ni(41,`label`,11)(42,`span`),uI(43,`Width (px)`),fc(),ni(44,`input`,17),Kf(`input`,function(l){return e.widthPx.set(+l.target.value||360)}),fc()(),ni(45,`label`,18)(46,`span`),uI(47,`Hosted Origin URL`),fc(),ni(48,`input`,19),Kf(`input`,function(l){return e.baseUrl.set(l.target.value)}),fc()(),ni(49,`label`,11)(50,`span`),uI(51,`Name`),fc(),ni(52,`input`,20),Kf(`input`,function(l){return e.extensionName.set(l.target.value)}),fc()()(),ni(53,`div`,21)(54,`span`,22),uI(55,`Live Embed Endpoint:`),fc(),ni(56,`code`,23),uI(57),fc()(),wE(58,ce,5,1,`div`,24),fc(),ni(59,`section`,25)(60,`mat-card`,26)(61,`div`,27)(62,`div`)(63,`h2`),uI(64,`Interactive Host Bridge Simulator`),fc(),ni(65,`span`,28),uI(66),fc()(),ni(67,`div`,29)(68,`button`,30),Kf(`click`,function(){return e.simulatePushFromHost()}),ni(69,`mat-icon`),uI(70,`call_received`),fc(),ni(71,`span`),uI(72,`Host -> Sidecar`),fc()(),ni(73,`button`,31),Kf(`click`,function(){return e.simulateApplyBackToHost()}),ni(74,`mat-icon`),uI(75,`call_made`),fc(),ni(76,`span`),uI(77,`Apply -> Host`),fc()()()(),ni(78,`div`,32)(79,`div`,33)(80,`span`,34),uI(81),fc(),ni(82,`span`,35),uI(83),fc(),ni(84,`button`,36),Kf(`click`,function(){return e.openPayloadInFullTool()}),ni(85,`mat-icon`),uI(86,`launch`),fc(),ni(87,`span`),uI(88,`Open Full Tool`),fc()()(),ni(89,`div`,37),NE(90,pe,5,4,`button`,38,H),fc(),wE(92,me,2,1,`div`,39),ni(93,`div`,40)(94,`div`,41)(95,`span`,42),uI(96,`Inbound Host Payload`),fc(),ni(97,`div`,43)(98,`app-code-editor`,44),Kf(`valueChange`,function(l){return e.simInput.set(l)}),fc()()(),ni(99,`div`,41)(100,`span`,42),uI(101,`Sidecar Output (Ready to Apply)`),fc(),ni(102,`div`,43),zf(103,`app-code-editor`,45),fc()()()(),ni(104,`div`,46)(105,`div`,47)(106,`span`),uI(107),fc()(),wE(108,ue,11,0,`p`,48)(109,ve,3,0,`div`,49),fc()(),ni(110,`mat-card`,50)(111,`div`,27)(112,`div`)(113,`h2`),uI(114),fc(),ni(115,`span`,28),uI(116),fc()(),ni(117,`div`,29)(118,`button`,51),Kf(`click`,function(){return e.copyActiveFile()}),ni(119,`mat-icon`),uI(120,`content_copy`),fc(),ni(121,`span`),uI(122,`Copy File`),fc()(),ni(123,`button`,52),Kf(`click`,function(){return e.downloadActiveFile()}),ni(124,`mat-icon`),uI(125,`download`),fc(),ni(126,`span`),uI(127,`Save File`),fc()()()(),ni(128,`div`,53),NE(129,he,3,4,`button`,54,ae),fc(),ni(131,`div`,43),zf(132,`app-code-editor`,55),fc(),ni(133,`div`,56)(134,`h3`),uI(135),fc(),ni(136,`ol`),NE(137,be,2,1,`li`,null,CE),fc()()()()()()),i&2&&(Wf(`hasOptions`,!1),Ay(20),xE(e.hosts),Ay(3),yc(``,e.activeHost().description,` · `),Ay(2),pp(e.activeHost().bridgeApi),Ay(5),Wf(`value`,e.initialTool()),Ay(),xE(e.catalogTools()),Ay(5),Wf(`value`,e.embedTheme()),Ay(8),Wf(`value`,e.widthPx()),Ay(4),Wf(`value`,e.baseUrl()),Ay(4),Wf(`value`,e.extensionName()),Ay(4),Gf(`title`,e.embedUrl()),Ay(),pp(e.embedUrl()),Ay(),TE(e.statusMessage()?58:-1),Ay(8),pp(e.activeHost().sampleTitle),Ay(12),ip(`max-width`,e.widthPx()+180,`px`),Ay(3),hp(``,e.activeHost().shortLabel.toUpperCase(),` DOCK (`,e.widthPx(),`px)`),Ay(),sp(`err`,!!e.simError()),Ay(),pp(e.simBadge()),Ay(7),xE(e.quickActions),Ay(2),TE(e.simError()?92:-1),Ay(6),Wf(`value`,e.simInput()),Ay(5),Wf(`value`,e.simOutput())(`readOnly`,!0),Ay(4),yc(`postMessage Wire Protocol Trace (`,e.wireLog().length,`)`),Ay(),TE(e.wireLog().length===0?108:109),Ay(6),yc(`Generated `,e.activeHost().shortLabel,` Scaffold`),Ay(2),pp(e.activeFile().summary),Ay(13),xE(e.generatedFiles()),Ay(3),Wf(`value`,e.activeFile().content)(`language`,e.activeFile().language)(`readOnly`,!0),Ay(3),yc(`Setup Steps (`,e.activeHost().shortLabel,`)`),Ay(2),xE(e.activeHost().installSteps))},dependencies:[_,I,Ke,Ye,B,fe],styles:[`[_nghost-%COMP%]{display:block}.sc-shell[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:12px;min-width:0}.sc-top-card[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:10px;padding:12px 14px}.sc-host-tabs[_ngcontent-%COMP%], .sc-config-row[_ngcontent-%COMP%], .sc-btn-group[_ngcontent-%COMP%], .sc-quick-strip[_ngcontent-%COMP%], .sc-file-tabs[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:8px}.sc-host-btn[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:6px;min-height:36px;padding:6px 14px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted);font-size:var(--%NS%dt-font-xs);font-weight:700;cursor:pointer}.sc-host-btn[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:17px;width:17px;height:17px}.sc-host-btn.active[_ngcontent-%COMP%]{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.sc-host-desc[_ngcontent-%COMP%]{margin:0;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text-muted);line-height:1.45}.sc-host-desc[_ngcontent-%COMP%]   code[_ngcontent-%COMP%]{font-family:var(--%NS%dt-mono);font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-accent-text)}.sc-field[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:6px;font-size:var(--%NS%dt-font-xs);font-weight:700;color:var(--%NS%dt-text-muted)}.sc-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], .sc-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]{min-height:32px;padding:4px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text);font-size:var(--%NS%dt-font-xs);font-weight:600}.sc-field[_ngcontent-%COMP%]   .sc-num-input[_ngcontent-%COMP%]{width:72px;font-family:var(--%NS%dt-mono)}.sc-field[_ngcontent-%COMP%]   .sc-name-input[_ngcontent-%COMP%]{width:150px}.sc-field[_ngcontent-%COMP%]   .sc-url-input[_ngcontent-%COMP%]{width:100%;min-width:210px;font-family:var(--%NS%dt-mono)}.sc-field.sc-grow[_ngcontent-%COMP%]{flex:1 1 260px}.sc-url-bar[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:7px 10px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);font-size:var(--%NS%dt-font-xs)}.sc-url-label[_ngcontent-%COMP%]{font-weight:700;color:var(--%NS%dt-text-muted)}.sc-url-code[_ngcontent-%COMP%]{font-family:var(--%NS%dt-mono);font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-accent-text);overflow-wrap:anywhere}.sc-status-line[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:6px;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-accent-text)}.sc-status-line[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:15px;width:15px;height:15px}.sc-main-grid[_ngcontent-%COMP%]{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;min-width:0}@media(max-width:1080px){.sc-main-grid[_ngcontent-%COMP%]{grid-template-columns:minmax(0,1fr)}}.sc-sim-card[_ngcontent-%COMP%], .sc-export-card[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:10px;padding:12px 14px;min-width:0}.sc-card-head[_ngcontent-%COMP%]{flex:0 0 auto;display:flex;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;gap:8px}.sc-card-head[_ngcontent-%COMP%]   h2[_ngcontent-%COMP%]{margin:0;font-size:var(--%NS%dt-font-sm);font-weight:700;color:var(--%NS%dt-text)}.sc-sub[_ngcontent-%COMP%]{display:block;margin-top:2px;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text-muted)}.sc-dock-frame[_ngcontent-%COMP%]{width:100%;display:flex;flex-direction:column;gap:8px;padding:10px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-accent);background:var(--%NS%dt-surface-2);box-sizing:border-box;min-width:0}.sc-dock-header[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:6px}.sc-dock-badge[_ngcontent-%COMP%]{padding:2px 8px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text);font-size:var(--%NS%dt-font-xs);font-weight:700}.sc-result-badge[_ngcontent-%COMP%]{padding:2px 8px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-success-border);background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success);font-size:var(--%NS%dt-font-xs);font-weight:600}.sc-result-badge.err[_ngcontent-%COMP%]{border-color:var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error)}.sc-open-btn[_ngcontent-%COMP%]{margin-left:auto;min-height:28px;padding:2px 8px;font-size:var(--%NS%dt-font-xs)}.sc-quick-btn[_ngcontent-%COMP%]{display:inline-flex;align-items:center;gap:4px;min-height:28px;padding:3px 9px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface);color:var(--%NS%dt-text-muted);font-size:var(--%NS%dt-font-xs);font-weight:600;cursor:pointer}.sc-quick-btn[_ngcontent-%COMP%]   mat-icon[_ngcontent-%COMP%]{font-size:14px;width:14px;height:14px}.sc-quick-btn.active[_ngcontent-%COMP%]{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.sc-err-line[_ngcontent-%COMP%]{padding:6px 8px;border-radius:var(--%NS%dt-radius-xs);border:1px solid var(--%NS%dt-error-border);background:var(--%NS%dt-error-bg);color:var(--%NS%dt-error);font-size:var(--%NS%dt-font-xs)}.sc-dock-editors[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:8px;min-width:0}.sc-mini-block[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:4px;min-width:0}.sc-mini-label[_ngcontent-%COMP%]{font-size:var(--%NS%dt-font-xs);font-weight:700;color:var(--%NS%dt-text-muted)}.sc-editor-box[_ngcontent-%COMP%]{border-radius:var(--%NS%dt-radius-xs);overflow:hidden;border:1px solid var(--%NS%dt-border);min-width:0}.sc-wire-log[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:6px;padding:8px 10px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.sc-wire-head[_ngcontent-%COMP%]{font-size:var(--%NS%dt-font-xs);font-weight:700;color:var(--%NS%dt-text)}.sc-wire-empty[_ngcontent-%COMP%]{margin:0;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text-muted)}.sc-wire-list[_ngcontent-%COMP%]{display:flex;flex-direction:column;gap:4px}.sc-wire-row[_ngcontent-%COMP%]{display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:4px 8px;border-radius:var(--%NS%dt-radius-xs);background:var(--%NS%dt-surface);border:1px solid var(--%NS%dt-border);font-size:var(--%NS%dt-font-xs)}.sc-dir-pill[_ngcontent-%COMP%]{padding:1px 6px;border-radius:var(--%NS%dt-radius-xs);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text);font-weight:700}.sc-dir-pill.out[_ngcontent-%COMP%]{background:var(--%NS%dt-success-bg);color:var(--%NS%dt-success)}.sc-wire-type[_ngcontent-%COMP%]{font-family:var(--%NS%dt-mono);color:var(--%NS%dt-text)}.sc-wire-meta[_ngcontent-%COMP%]{margin-left:auto;color:var(--%NS%dt-text-muted)}.sc-file-tab[_ngcontent-%COMP%]{min-height:32px;padding:4px 10px;border-radius:var(--%NS%dt-radius-pill);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2);color:var(--%NS%dt-text-muted);cursor:pointer}.sc-file-tab[_ngcontent-%COMP%]   code[_ngcontent-%COMP%]{font-family:var(--%NS%dt-mono);font-size:var(--%NS%dt-font-xs)}.sc-file-tab.active[_ngcontent-%COMP%]{border-color:var(--%NS%dt-accent);background:var(--%NS%dt-accent-soft);color:var(--%NS%dt-accent-text)}.sc-install-box[_ngcontent-%COMP%]{padding:10px 12px;border-radius:var(--%NS%dt-radius-sm);border:1px solid var(--%NS%dt-border);background:var(--%NS%dt-surface-2)}.sc-install-box[_ngcontent-%COMP%]   h3[_ngcontent-%COMP%]{margin:0 0 6px;font-size:var(--%NS%dt-font-xs);font-weight:700;color:var(--%NS%dt-text)}.sc-install-box[_ngcontent-%COMP%]   ol[_ngcontent-%COMP%]{margin:0;padding-left:18px;font-size:var(--%NS%dt-font-xs);color:var(--%NS%dt-text-muted);line-height:1.5}@media(max-width:780px){.sc-host-btn[_ngcontent-%COMP%], .sc-quick-btn[_ngcontent-%COMP%], .sc-file-tab[_ngcontent-%COMP%], .sc-open-btn[_ngcontent-%COMP%], .sc-field[_ngcontent-%COMP%]   select[_ngcontent-%COMP%], .sc-field[_ngcontent-%COMP%]   input[_ngcontent-%COMP%]{min-height:40px}}`]})};export{re as SidecarStudioTool};