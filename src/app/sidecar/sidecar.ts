import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { Router } from '@angular/router';
import { copyToClipboard } from '../shared/clipboard';
import { CodeEditorComponent } from '../shared/code-editor';
import { downloadTextFile } from '../shared/download';
import { ToolActionsService } from '../shared/tool-actions.service';
import { TOOL_CATALOG } from '../shared/tool-catalog';
import { readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  buildSidecarEmbedUrl,
  generateHostScaffold,
  runSidecarQuickTransform,
  SIDECAR_CHANNEL,
  SIDECAR_HOSTS,
  SIDECAR_QUICK_ACTIONS,
  SidecarHostId,
  SidecarMessageEnvelope,
  SidecarQuickActionId,
  SidecarTheme,
} from './sidecar.util';

interface SidecarLogEntry {
  id: string;
  direction: 'host->sidecar' | 'sidecar->host';
  envelope: SidecarMessageEnvelope;
}

interface SidecarDraftState {
  host: SidecarHostId;
  tool: string;
  theme: SidecarTheme;
  widthPx: number;
  baseUrl: string;
  extensionName: string;
  simInput: string;
}

@Component({
  selector: 'app-sidecar',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, CodeEditorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './sidecar.html',
  styleUrl: './sidecar.scss',
})
export class SidecarStudioTool implements OnInit {
  private readonly router = inject(Router);
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly hosts = SIDECAR_HOSTS;
  readonly quickActions = SIDECAR_QUICK_ACTIONS;
  readonly catalogTools = computed(() =>
    TOOL_CATALOG.map(t => ({ path: t.path, label: t.label })).sort((a, b) => a.label.localeCompare(b.label))
  );

  readonly selectedHostId = signal<SidecarHostId>('vscode');
  readonly initialTool = signal('xray');
  readonly embedTheme = signal<SidecarTheme>('dark');
  readonly widthPx = signal(360);
  readonly baseUrl = signal(
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'http://localhost:4200'
  );
  readonly extensionName = signal('Dev Tools Sidecar');

  readonly simInput = signal(SIDECAR_HOSTS[0].samplePayload);
  readonly simOutput = signal('');
  readonly simBadge = signal('Ready — run a micro-tool or edit payload');
  readonly simError = signal('');
  readonly lastAction = signal<SidecarQuickActionId>('xray');
  readonly selectedFileIdx = signal(0);
  readonly wireLog = signal<SidecarLogEntry[]>([]);
  readonly statusMessage = signal('');

  readonly activeHost = computed(
    () => SIDECAR_HOSTS.find(h => h.id === this.selectedHostId()) ?? SIDECAR_HOSTS[0]
  );

  readonly embedUrl = computed(() =>
    buildSidecarEmbedUrl(this.baseUrl(), {
      tool: this.initialTool(),
      host: this.selectedHostId(),
      theme: this.embedTheme(),
    })
  );

  readonly generatedFiles = computed(() =>
    generateHostScaffold(this.selectedHostId(), {
      baseUrl: this.baseUrl(),
      initialTool: this.initialTool(),
      theme: this.embedTheme(),
      extensionName: this.extensionName(),
      widthPx: this.widthPx(),
    })
  );

  readonly activeFile = computed(() => {
    const files = this.generatedFiles();
    const idx = Math.min(this.selectedFileIdx(), Math.max(0, files.length - 1));
    return files[idx] ?? files[0];
  });

  constructor() {
    effect(() => {
      const draft: SidecarDraftState = {
        host: this.selectedHostId(),
        tool: this.initialTool(),
        theme: this.embedTheme(),
        widthPx: this.widthPx(),
        baseUrl: this.baseUrl(),
        extensionName: this.extensionName(),
        simInput: this.simInput(),
      };
      saveToolDraft('sidecar', JSON.stringify(draft));
    });
  }

  ngOnInit(): void {
    const rawDraft = readToolDraft('sidecar');
    if (rawDraft) {
      try {
        const d = JSON.parse(rawDraft) as Partial<SidecarDraftState>;
        if (d.host === 'vscode' || d.host === 'chrome' || d.host === 'teams' || d.host === 'widget') {
          this.selectedHostId.set(d.host);
        }
        if (typeof d.tool === 'string' && d.tool) this.initialTool.set(d.tool);
        if (d.theme === 'dark' || d.theme === 'light') this.embedTheme.set(d.theme);
        if (typeof d.widthPx === 'number') this.widthPx.set(d.widthPx);
        if (typeof d.baseUrl === 'string' && d.baseUrl) this.baseUrl.set(d.baseUrl);
        if (typeof d.extensionName === 'string' && d.extensionName) this.extensionName.set(d.extensionName);
        if (typeof d.simInput === 'string') this.simInput.set(d.simInput);
      } catch {
        // ignore bad draft
      }
    }

    const incoming = this.handoff.consume('sidecar');
    const meta = this.handoff.consumeMeta<{ tool?: string }>('sidecar');
    if (meta?.tool) {
      this.initialTool.set(meta.tool);
    }
    if (incoming) {
      this.simInput.set(incoming);
      this.flashStatus('Loaded incoming handoff payload into Sidecar Simulator.');
    }

    this.runQuickTransform(this.lastAction());

    this.toolActions.register(this.destroyRef, () => [
      { id: 'sc-copy-url', label: 'Copy Embed URL (?embed=1)', icon: 'link', run: () => void this.copyEmbedUrl() },
      { id: 'sc-copy-file', label: 'Copy Active Extension File', icon: 'content_copy', run: () => void this.copyActiveFile() },
      { id: 'sc-launch', label: 'Preview Live ?embed=1 Mode', icon: 'open_in_new', run: () => this.launchLiveEmbedPreview() },
    ]);
  }

  selectHost(hostId: SidecarHostId): void {
    const found = SIDECAR_HOSTS.find(h => h.id === hostId);
    if (!found) return;
    this.selectedHostId.set(found.id);
    this.widthPx.set(found.defaultWidthPx);
    this.initialTool.set(found.suggestedTool);
    this.simInput.set(found.samplePayload);
    this.selectedFileIdx.set(0);
    this.runQuickTransform(found.id === 'chrome' ? 'xray' : found.id === 'teams' ? 'pii-scrub' : 'to-camel');
    this.flashStatus(`Switched target host to ${found.label}.`);
  }

  simulatePushFromHost(): void {
    const host = this.activeHost();
    const env: SidecarMessageEnvelope = {
      channel: SIDECAR_CHANNEL,
      version: 1,
      type: 'dev-tools:set-payload',
      host: host.id,
      tool: this.initialTool(),
      payload: host.samplePayload,
      timestamp: new Date().toISOString(),
    };
    this.simInput.set(host.samplePayload);
    this.runQuickTransform(this.lastAction());
    this.appendLog('host->sidecar', env);
    this.flashStatus(`Simulated ${host.shortLabel} sending active payload -> Sidecar.`);
  }

  runQuickTransform(actionId: SidecarQuickActionId): void {
    this.lastAction.set(actionId);
    const res = runSidecarQuickTransform(actionId, this.simInput());
    this.simOutput.set(res.output);
    this.simBadge.set(res.badge);
    this.simError.set(res.error ?? '');
  }

  simulateApplyBackToHost(): void {
    const payload = this.simOutput() || this.simInput();
    const env: SidecarMessageEnvelope = {
      channel: SIDECAR_CHANNEL,
      version: 1,
      type: 'dev-tools:apply-payload',
      host: this.selectedHostId(),
      tool: this.initialTool(),
      payload,
      applyMode: this.selectedHostId() === 'vscode' ? 'replace-selection' : 'copy-clipboard',
      timestamp: new Date().toISOString(),
    };
    this.appendLog('sidecar->host', env);
    this.flashStatus(`Emitted dev-tools:apply-payload (${payload.length} chars) back to ${this.activeHost().shortLabel}.`);
  }

  openPayloadInFullTool(): void {
    const target = this.initialTool() || 'xray';
    this.handoff.send(target, this.simOutput() || this.simInput(), { from: 'sidecar' });
  }

  launchLiveEmbedPreview(): void {
    const target = this.initialTool() || 'xray';
    void this.router.navigate(['/' + target], {
      queryParams: {
        embed: '1',
        host: this.selectedHostId(),
        theme: this.embedTheme(),
      },
    });
  }

  async copyEmbedUrl(): Promise<void> {
    await copyToClipboard(this.embedUrl());
    this.flashStatus('Copied ?embed=1 deep-link URL.');
  }

  async copyActiveFile(): Promise<void> {
    const f = this.activeFile();
    if (!f) return;
    await copyToClipboard(f.content);
    this.flashStatus(`Copied ${f.path}.`);
  }

  downloadActiveFile(): void {
    const f = this.activeFile();
    if (!f) return;
    const baseName = f.path.split('/').pop() || 'sidecar-file.txt';
    downloadTextFile(f.content, baseName, 'text/plain');
    this.flashStatus(`Downloaded ${baseName}.`);
  }

  downloadBundleManifest(): void {
    const bundle = {
      host: this.selectedHostId(),
      embedUrl: this.embedUrl(),
      generatedAt: new Date().toISOString(),
      installSteps: this.activeHost().installSteps,
      files: this.generatedFiles().map(f => ({ path: f.path, content: f.content })),
    };
    const name = `${this.selectedHostId()}-sidecar-scaffold.json`;
    downloadTextFile(JSON.stringify(bundle, null, 2), name, 'application/json');
    this.flashStatus(`Downloaded complete ${name} bundle.`);
  }

  private appendLog(direction: SidecarLogEntry['direction'], envelope: SidecarMessageEnvelope): void {
    const entry: SidecarLogEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      direction,
      envelope,
    };
    this.wireLog.update(prev => [entry, ...prev].slice(0, 8));
  }

  private flashStatus(msg: string): void {
    this.statusMessage.set(msg);
  }
}
