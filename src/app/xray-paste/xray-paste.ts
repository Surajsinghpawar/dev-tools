import { NgTemplateOutlet } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { ContextMenuService } from '../shared/context-menu.service';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { ToolActionsService } from '../shared/tool-actions.service';
import { buildSendToSubmenu } from '../shared/tool-context-menu';
import { clearToolDraft, HandoffTarget, readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  analyzeXrayAsync,
  analyzeXraySync,
  XRAY_SAMPLES,
  XrayFinding,
  XrayNode,
  XrayReport,
  XrayToolTarget,
} from './xray.util';

type XrayTab = 'tree' | 'artifacts' | 'clean';

@Component({
  selector: 'app-xray-paste',
  standalone: true,
  imports: [NgTemplateOutlet, MatCardModule, MatIconModule, ToolShellComponent, EditorPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './xray-paste.html',
  styleUrl: './xray-paste.scss',
})
export class XrayPasteTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly ctxMenu = inject(ContextMenuService);
  private readonly destroyRef = inject(DestroyRef);

  readonly samples = XRAY_SAMPLES;
  readonly rawInput = signal('');
  readonly maxDepth = signal<number>(6);
  readonly maskSecrets = signal<boolean>(true);
  readonly activeTab = signal<XrayTab>('tree');
  readonly collapsedNodeIds = signal<Record<string, boolean>>({});
  readonly busy = signal(false);
  readonly report = signal<XrayReport>(analyzeXraySync(''));

  readonly sendTargets = computed(() => {
    const r = this.report();
    const out = r.rootNode.recommendedTools.map(t => ({ path: t.path, label: t.label, icon: t.icon }));
    return out.length ? out : [{ path: 'clean', label: 'Clean & Format JSON', icon: 'cleaning_services' }];
  });

  readonly cleanViewText = computed(() => {
    const r = this.report();
    return this.maskSecrets() ? r.redactedText : r.unescapedText;
  });

  readonly statusBadgeText = computed(() => {
    const r = this.report();
    if (!this.rawInput().trim()) return '';
    const sec = r.secrets.length ? ` · ${r.secrets.length} secret${r.secrets.length === 1 ? '' : 's'}` : '';
    return `${r.rootKindLabel} · ${r.layerCount} layer${r.layerCount === 1 ? '' : 's'}${sec}`;
  });

  private analyzeSeq = 0;

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => this.ctxMenu.close());
    this.toolActions.register(this.destroyRef, () => [
      {
        id: 'xray-sample-incident',
        label: 'Load Incident Log Sample',
        icon: 'bug_report',
        category: 'X-Ray Omni-Paste',
        run: () => this.loadSample('incident-log'),
      },
      {
        id: 'xray-copy-redacted',
        label: 'Copy Secret-Redacted Output',
        icon: 'shield',
        category: 'X-Ray Omni-Paste',
        disabled: !this.rawInput().trim(),
        run: () => void this.copyRedacted(),
      },
      {
        id: 'xray-tab-artifacts',
        label: 'View Extracted Artifacts',
        icon: 'fingerprint',
        category: 'X-Ray Omni-Paste',
        run: () => this.activeTab.set('artifacts'),
      },
    ]);

    const handed = this.handoff.consume('xray');
    const shared = readShareState<{ input?: string }>();
    const draft = readToolDraft('xray');

    if (handed !== null) {
      this.setInput(handed, false);
    } else if (shared?.input) {
      this.setInput(shared.input, false);
    } else if (draft !== null) {
      this.setInput(draft, false);
    } else if (shouldAutoLoadExample('xray')) {
      this.loadSample('incident-log');
    }
  }

  onInputChange(value: string): void {
    this.setInput(value, true);
  }

  onPasteText(value: string): void {
    this.setInput(value, true);
  }

  setMaxDepth(depth: number): void {
    this.maxDepth.set(depth);
    void this.runAnalyze(this.rawInput());
  }

  toggleMaskSecrets(): void {
    this.maskSecrets.update(v => !v);
  }

  loadSample(id?: string): void {
    const sample = XRAY_SAMPLES.find(s => s.id === id) ?? XRAY_SAMPLES[0];
    this.setInput(sample.payload, true);
  }

  clearInput(): void {
    this.rawInput.set('');
    this.collapsedNodeIds.set({});
    clearToolDraft('xray');
    this.report.set(analyzeXraySync(''));
  }

  isCollapsed(node: XrayNode): boolean {
    const stored = this.collapsedNodeIds()[node.id];
    if (stored !== undefined) return stored;
    return node.depth >= 3;
  }

  toggleNode(node: XrayNode): void {
    const nextCollapsed = !this.isCollapsed(node);
    this.collapsedNodeIds.update(prev => ({
      ...prev,
      [node.id]: nextCollapsed,
    }));
  }

  openInTool(target: XrayToolTarget): void {
    this.handoff.send(target.path, target.payload);
  }

  async copyText(text: string): Promise<void> {
    if (!text) return;
    await copyToClipboard(text);
  }

  async copyRedacted(): Promise<void> {
    await copyToClipboard(this.report().redactedText);
  }

  downloadClean(): void {
    downloadTextFile(
      this.maskSecrets() ? 'xray-redacted.txt' : 'xray-decoded.txt',
      this.cleanViewText(),
      'text/plain;charset=utf-8'
    );
  }

  openNodeMenu(event: MouseEvent, node: XrayNode): void {
    const targets: HandoffTarget[] = [
      ...node.recommendedTools.map(t => ({ path: t.path, label: t.label, icon: t.icon })),
      { path: 'node-pipeline', label: 'Node Pipeline', icon: 'device_hub' },
      { path: 'data-shield', label: 'PII Scrubber', icon: 'enhanced_encryption' },
      { path: 'war-room', label: 'P2P War Room', icon: 'podcasts' },
    ].filter((t, idx, arr) => arr.findIndex(x => x.path === t.path) === idx);

    this.ctxMenu.open(event, {
      title: `${node.badge} Layer`,
      items: [
        {
          label: 'Copy Decoded Layer',
          icon: 'content_copy',
          action: () => void this.copyText(node.content),
        },
        {
          label: this.isCollapsed(node) ? 'Expand Layer' : 'Collapse Layer',
          icon: this.isCollapsed(node) ? 'unfold_more' : 'unfold_less',
          action: () => this.toggleNode(node),
        },
        {
          label: 'Use as New X-Ray Input',
          icon: 'biotech',
          action: () => this.setInput(node.content, true),
        },
        { kind: 'separator' },
        buildSendToSubmenu(this.handoff, targets, () => node.content),
      ],
    });
  }

  openArtifactMenu(event: MouseEvent, finding: XrayFinding): void {
    const targets: HandoffTarget[] = [
      ...(finding.toolTarget
        ? [{ path: finding.toolTarget.path, label: finding.toolTarget.label, icon: finding.toolTarget.icon }]
        : []),
      { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
      { path: 'data-shield', label: 'PII Scrubber', icon: 'enhanced_encryption' },
      { path: 'war-room', label: 'P2P War Room', icon: 'podcasts' },
    ].filter((t, idx, arr) => arr.findIndex(x => x.path === t.path) === idx);

    this.ctxMenu.open(event, {
      title: `${finding.badge} Artifact`,
      items: [
        {
          label: 'Copy Decoded Value',
          icon: 'content_copy',
          action: () => void this.copyText(finding.primary),
        },
        {
          label: 'Copy Raw Token',
          icon: 'data_object',
          action: () => void this.copyText(finding.token),
        },
        ...(finding.toolTarget
          ? [
              {
                label: `Open in ${finding.toolTarget.label}`,
                icon: finding.toolTarget.icon,
                action: () => this.openInTool(finding.toolTarget!),
              },
            ]
          : []),
        { kind: 'separator' },
        buildSendToSubmenu(this.handoff, targets, () => finding.token),
      ],
    });
  }

  private setInput(value: string, persistDraft: boolean): void {
    this.rawInput.set(value);
    this.collapsedNodeIds.set({});
    if (persistDraft) {
      saveToolDraft('xray', value);
    }
    void this.runAnalyze(value);
  }

  private async runAnalyze(value: string): Promise<void> {
    const seq = ++this.analyzeSeq;
    const syncReport = analyzeXraySync(value, { maxDepth: this.maxDepth() });
    this.report.set(syncReport);
    if (!value.trim()) {
      this.busy.set(false);
      return;
    }
    this.busy.set(true);
    try {
      const asyncReport = await analyzeXrayAsync(value, { maxDepth: this.maxDepth() });
      if (seq === this.analyzeSeq) {
        this.report.set(asyncReport);
      }
    } finally {
      if (seq === this.analyzeSeq) {
        this.busy.set(false);
      }
    }
  }
}
