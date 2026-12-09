import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { copyToClipboard } from '../shared/clipboard';
import { downloadTextFile } from '../shared/download';
import { EditorPanelComponent } from '../shared/editor-panel';
import { JsonTreeComponent } from '../shared/json-tree';
import { tryFixRelaxedJson } from '../shared/text-metrics.util';
import { HandoffTarget, readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { jsonToYaml, yamlToJson } from './yaml.util';

type YamlMode = 'yaml-to-json' | 'json-to-yaml';

@Component({
  selector: 'app-yaml-converter',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, JsonTreeComponent, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './yaml-converter.html',
  styleUrl: './yaml-converter.scss'
})
export class YamlConverter implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly viewMode = signal<'code' | 'tree'>('code');
  readonly jsonSendTargets: HandoffTarget[] = [
    { path: 'converter', label: 'Key Converter', icon: 'transform' },
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'jsonpath', label: 'JSONPath Tester', icon: 'filter_alt' },
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'config-env', label: 'Config ↔ .env', icon: 'settings' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];
  readonly yamlSendTargets: HandoffTarget[] = [
    { path: 'config-env', label: 'Config ↔ .env', icon: 'settings' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
  ];
  readonly activeSendTargets = computed(() =>
    this.mode() === 'yaml-to-json' ? this.jsonSendTargets : this.yamlSendTargets
  );
  readonly outputFilename = computed(() =>
    this.mode() === 'yaml-to-json' ? 'converted.json' : 'converted.yaml'
  );

  ngOnInit(): void {
    const incoming = this.handoff.consume('yaml');
    const sharedState = readShareState<{ mode?: YamlMode; input?: string }>();
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.input()) {
      const trimmed = initial.trimStart();
      if (incoming && (trimmed.startsWith('{') || trimmed.startsWith('['))) {
        this.mode.set('json-to-yaml');
      }
      this.input.set(initial);
      this.convert();
    } else if (!this.input() && shouldAutoLoadExample('yaml')) {
      this.loadExample();
    }
  }
  readonly mode = signal<YamlMode>('yaml-to-json');
  readonly indentSize = signal<2 | 4>(2);
  readonly sortKeys = signal(false);
  readonly canFixJson = signal(false);
  readonly input = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  readonly inputLabel = computed(() => this.mode() === 'yaml-to-json' ? 'YAML Input' : 'JSON Input');
  readonly outputLabel = computed(() => this.mode() === 'yaml-to-json' ? 'JSON Output' : 'YAML Output');

  onPanelPaste(text: string): void {
    this.input.set(text);
    this.convert();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.input.set(payload.content);
    this.convert();
  }

  onInput(event: Event): void {
    this.input.set((event.target as HTMLTextAreaElement).value);
    this.convert();
  }

  setMode(mode: YamlMode): void {
    this.mode.set(mode);
    this.convert();
  }

  setIndent(size: 2 | 4): void {
    this.indentSize.set(size);
    this.convert();
  }

  toggleSortKeys(): void {
    this.sortKeys.update(v => !v);
    this.convert();
  }

  fixInputJson(): void {
    if (this.mode() !== 'json-to-yaml') return;
    const fixed = tryFixRelaxedJson(this.input());
    if (fixed !== null) {
      this.input.set(fixed);
      this.convert();
    }
  }

  swap(): void {
    const out = this.output();
    if (!out) return;
    const nextMode: YamlMode = this.mode() === 'yaml-to-json' ? 'json-to-yaml' : 'yaml-to-json';
    this.mode.set(nextMode);
    this.input.set(out);
    this.convert();
  }

  loadExample(): void {
    if (this.mode() === 'yaml-to-json') {
      this.input.set(
        `service: api-gateway\nport: 8080\ntls:\n  enabled: true\n  cert: "/etc/ssl/cert.pem"\nroutes:\n  - path: /users\n    methods: [GET, POST]\n  - path: /health\n    methods: [GET]`
      );
    } else {
      this.input.set(
        JSON.stringify({
          service: 'api-gateway',
          port: 8080,
          tls: { enabled: true, cert: '/etc/ssl/cert.pem' },
          routes: [
            { path: '/users', methods: ['GET', 'POST'] },
            { path: '/health', methods: ['GET'] },
          ],
        }, null, 2)
      );
    }
    this.convert();
  }

  clear(): void {
    this.input.set('');
    this.output.set('');
    this.error.set('');
  }

  download(): void {
    const ext = this.mode() === 'yaml-to-json' ? 'json' : 'yaml';
    downloadTextFile(`converted.${ext}`, this.output());
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private convert(): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      this.canFixJson.set(false);
      return;
    }
    try {
      this.output.set(
        this.mode() === 'yaml-to-json'
          ? yamlToJson(raw, this.indentSize(), this.sortKeys())
          : jsonToYaml(raw, this.indentSize(), this.sortKeys())
      );
      this.error.set('');
      this.canFixJson.set(false);
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Conversion error');
      this.canFixJson.set(this.mode() === 'json-to-yaml' && tryFixRelaxedJson(raw) !== null);
      this.output.set('');
    }
  }
}
