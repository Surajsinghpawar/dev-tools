import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { ToolShellComponent } from '../shared/tool-shell';
import { WebMcpService, WebMcpToolDef } from './webmcp.service';

type WebMcpTab = 'output' | 'schema' | 'logs';

@Component({
  selector: 'app-webmcp',
  standalone: true,
  imports: [MatCardModule, MatIconModule, ToolShellComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './webmcp.html',
  styleUrl: './webmcp.scss',
})
export class WebMcpTool implements OnInit {
  readonly mcp = inject(WebMcpService);

  readonly selectedToolName = signal(this.mcp.tools[0].name);
  readonly argsJson = signal(JSON.stringify(this.mcp.tools[0].sampleArgs, null, 2));
  readonly resultText = signal('');
  readonly resultError = signal('');
  readonly running = signal(false);
  readonly activeTab = signal<WebMcpTab>('output');

  readonly selectedTool = computed<WebMcpToolDef>(
    () => this.mcp.tools.find(t => t.name === this.selectedToolName()) ?? this.mcp.tools[0]
  );

  readonly selectedSchemaJson = computed(() => JSON.stringify(this.selectedTool().inputSchema, null, 2));

  ngOnInit(): void {
    this.mcp.init();
    void this.runSelectedTool();
  }

  selectTool(tool: WebMcpToolDef): void {
    this.selectedToolName.set(tool.name);
    this.argsJson.set(JSON.stringify(tool.sampleArgs, null, 2));
    this.resultError.set('');
    this.activeTab.set('output');
    void this.runSelectedTool();
  }

  toggleEnabled(): void {
    this.mcp.setEnabled(!this.mcp.enabled());
  }

  async runSelectedTool(): Promise<void> {
    this.running.set(true);
    this.resultError.set('');
    try {
      const parsed = this.argsJson().trim() ? (JSON.parse(this.argsJson()) as Record<string, unknown>) : {};
      const res = await this.mcp.invokeTool(this.selectedTool().name, parsed);
      const text = res.content.map(c => c.text).join('\n');
      if (res.isError) {
        this.resultError.set(text);
        this.resultText.set('');
      } else {
        this.resultText.set(text);
      }
    } catch (e) {
      this.resultError.set(e instanceof Error ? e.message : 'Invalid JSON arguments');
      this.resultText.set('');
    } finally {
      this.running.set(false);
    }
  }

  async copyManifest(): Promise<void> {
    await copyToClipboard(this.mcp.buildMcpManifestJson());
  }

  downloadManifest(): void {
    downloadTextFile('webmcp-manifest.json', this.mcp.buildMcpManifestJson(), 'application/json;charset=utf-8');
  }

  async copyText(text: string): Promise<void> {
    if (text) await copyToClipboard(text);
  }
}
