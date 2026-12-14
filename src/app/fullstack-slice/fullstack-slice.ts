import { ChangeDetectionStrategy, Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { DotnetApiStyle } from '../dotnet-tools/dotnet-endpoints/dotnet-endpoints.util';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { EditorPanelComponent } from '../shared/editor-panel';
import { SendToMenuComponent } from '../shared/send-to';
import { ToolActionsService } from '../shared/tool-actions.service';
import { clearToolDraft, readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { SqlDialect } from '../sql-tools/sql-dialect.registry';
import {
  buildZipArchive,
  FullStackSliceResult,
  generateFullStackSlice,
  SLICE_SAMPLES,
  SliceFile,
  SliceInputKind,
  SliceLayer,
} from './fullstack-slice.util';

@Component({
  selector: 'app-fullstack-slice',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent, EditorPanelComponent, SendToMenuComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fullstack-slice.html',
  styleUrl: './fullstack-slice.scss',
})
export class FullstackSliceTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly toolActions = inject(ToolActionsService);
  private readonly destroyRef = inject(DestroyRef);

  readonly samples = SLICE_SAMPLES;
  readonly rawInput = signal('');
  readonly inputKind = signal<SliceInputKind>('auto');
  readonly dialect = signal<SqlDialect>('postgres');
  readonly apiStyle = signal<DotnetApiStyle>('minimal');
  readonly entityName = signal('');
  readonly namespace = signal('MyApp.Features');
  readonly useMaterialForm = signal(true);
  readonly includeEfContext = signal(true);

  readonly activeLayer = signal<SliceLayer | 'all'>('all');
  readonly selectedFilePath = signal('');
  readonly zipDownloadedNote = signal('');

  readonly sliceOutcome = computed<{ ok: true; data: FullStackSliceResult } | { ok: false; error: string }>(() => {
    const raw = this.rawInput();
    if (!raw.trim()) {
      return { ok: false, error: '' };
    }
    try {
      const data = generateFullStackSlice(raw, {
        inputKind: this.inputKind(),
        entityName: this.entityName(),
        namespace: this.namespace(),
        dialect: this.dialect(),
        apiStyle: this.apiStyle(),
        useMaterialForm: this.useMaterialForm(),
        includeEfContext: this.includeEfContext(),
      });
      return { ok: true, data };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : 'Could not generate full-stack slice' };
    }
  });

  readonly filteredFiles = computed<SliceFile[]>(() => {
    const out = this.sliceOutcome();
    if (!out.ok) return [];
    const layer = this.activeLayer();
    return layer === 'all' ? out.data.files : out.data.files.filter(f => f.layer === layer);
  });

  readonly activeFile = computed<SliceFile | null>(() => {
    const files = this.filteredFiles();
    if (!files.length) return null;
    const sel = this.selectedFilePath();
    return files.find(f => f.path === sel) ?? files[0];
  });

  readonly summaryBadge = computed(() => {
    const out = this.sliceOutcome();
    if (!out.ok) return '';
    return `${out.data.detectedKind.toUpperCase()} → ${out.data.files.length} files (${out.data.totalLines} lines)`;
  });

  ngOnInit(): void {
    this.toolActions.register(this.destroyRef, () => [
      {
        id: 'fs-download-zip',
        label: 'Download Full-Stack .zip Bundle',
        icon: 'folder_zip',
        category: 'Full-Stack Slice',
        disabled: !this.sliceOutcome().ok,
        run: () => this.downloadZip(),
      },
      {
        id: 'fs-sample-ddl',
        label: 'Load SQL DDL Sample (Orders)',
        icon: 'storage',
        category: 'Full-Stack Slice',
        run: () => this.loadSample('orders-ddl'),
      },
      {
        id: 'fs-copy-file',
        label: 'Copy Selected Slice File',
        icon: 'content_copy',
        category: 'Full-Stack Slice',
        disabled: !this.activeFile(),
        run: () => void this.copyActiveFile(),
      },
    ]);

    const handed = this.handoff.consume('fullstack-slice');
    const shared = readShareState<{ input?: string }>();
    const draft = readToolDraft('fullstack-slice');

    if (handed !== null) {
      this.setInput(handed, false);
    } else if (shared?.input) {
      this.setInput(shared.input, false);
    } else if (draft !== null) {
      this.setInput(draft, false);
    } else if (shouldAutoLoadExample('fullstack-slice')) {
      this.loadSample('orders-ddl');
    }
  }

  onInputChange(val: string): void {
    this.setInput(val, true);
  }

  loadSample(id?: string): void {
    const sample = SLICE_SAMPLES.find(s => s.id === id) ?? SLICE_SAMPLES[0];
    this.inputKind.set('auto');
    this.setInput(sample.payload, true);
  }

  clearInput(): void {
    this.rawInput.set('');
    this.selectedFilePath.set('');
    clearToolDraft('fullstack-slice');
  }

  layerCount(layer: SliceLayer): number {
    const out = this.sliceOutcome();
    if (!out.ok) return 0;
    return out.data.files.filter(f => f.layer === layer).length;
  }

  async copyActiveFile(): Promise<void> {
    const file = this.activeFile();
    if (!file) return;
    await copyToClipboard(file.content);
  }

  async copyAllFiles(): Promise<void> {
    const out = this.sliceOutcome();
    if (!out.ok) return;
    const combined = out.data.files.map(f => `// ===== ${f.path} =====\n${f.content}`).join('\n\n');
    await copyToClipboard(combined);
  }

  downloadZip(): void {
    const out = this.sliceOutcome();
    if (!out.ok || typeof window === 'undefined') return;
    const zipBytes = buildZipArchive(out.data.files);
    const blob = new Blob([new Uint8Array(zipBytes)], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = out.data.entityName.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
    a.download = `${slug}-fullstack-slice.zip`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    this.zipDownloadedNote.set('ZIP Downloaded');
    setTimeout(() => this.zipDownloadedNote.set(''), 2500);
  }

  private setInput(value: string, persistDraft: boolean): void {
    this.rawInput.set(value);
    if (persistDraft) saveToolDraft('fullstack-slice', value);
  }
}
