import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import {
  SAMPLE_COMPOSE_YAML,
  SAMPLE_K8S_YAML,
  validateInfraManifestYaml,
} from './k8s-compose-validator.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-k8s-compose-validator',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="k8s-compose-validator" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="yaml.set(k8sSample)">Kubernetes Sample</button>
        <button type="button" class="dt-btn-secondary" (click)="yaml.set(composeSample)">Docker Compose Sample</button>
      </div>

      <ng-container toolOptions>
        @if (res().data; as d) {
          <span class="status-badge info">Kind: {{ d.detectedKind.toUpperCase() }}</span>
          <span class="status-badge" [class.valid]="!hasErrors()" [class.error]="hasErrors()">
            {{ d.issues.length ? (d.issues.length + ' findings') : 'No issues' }}
          </span>
        }
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="YAML Manifest Input (Docker Compose / Kubernetes)"
          mode="input"
          [text]="yaml()"
          [hasContent]="!!yaml()"
          [error]="res().error"
          [valid]="!!res().data && !hasErrors() && !res().error"
          validLabel="Valid YAML"
          accept=".yml,.yaml,.txt"
          [showPaste]="true"
          [showUpload]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="yaml.set($event)"
          (fileLoad)="yaml.set($event.content)"
          (clearClick)="yaml.set('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" autocomplete="off" [value]="yaml()" (input)="yaml.set($any($event.target).value)" placeholder="Paste compose.yml or Kubernetes YAML manifest..."></textarea>
        </app-editor-panel>

        <app-editor-panel
          title="Validation Diagnostics & Parsed JSON"
          mode="output"
          [text]="res().data?.parsedJson ?? ''"
          [hasContent]="!!res().data"
          [valid]="!!res().data && !hasErrors()"
          [validLabel]="hasErrors() ? 'Errors Found' : 'Validated'"
          [showOutputActions]="!!res().data"
          [outputPayload]="res().data?.parsedJson ?? ''"
          downloadFilename="manifest.json"
          shareTool="k8s-compose-validator"
          [shareState]="{ yaml: yaml() }">
          @if (res().data; as d) {
            @if (d.issues.length) {
              <div style="padding:10px 14px; border-bottom:1px solid var(--dt-border); display:flex; flex-direction:column; gap:6px; background:var(--dt-surface-2);">
                @for (iss of d.issues; track $index) {
                  <div style="font-size:var(--dt-font-xs); display:flex; gap:8px; align-items:center;">
                    <span class="status-badge" [class.error]="iss.severity === 'error'" [class.warn]="iss.severity === 'warn'" [class.info]="iss.severity === 'info'">
                      {{ iss.severity.toUpperCase() }}
                    </span>
                    <span>[Doc #{{ iss.documentIndex }}] {{ iss.message }}</span>
                  </div>
                }
              </div>
            }
            <pre>@for (part of d.parsedJson | syntaxHighlight:'json'; track $index) {<span [class]="'json-' + part.type">{{ part.text }}</span>}</pre>
          } @else {
            <div class="dt-empty-state">
              <mat-icon>cloud_done</mat-icon>
              <span>Paste a Docker Compose or Kubernetes YAML manifest on the left to validate schema &amp; best practices.</span>
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class K8sComposeValidatorTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly k8sSample = SAMPLE_K8S_YAML;
  readonly composeSample = SAMPLE_COMPOSE_YAML;
  readonly yaml = signal('');

  readonly res = computed(() => {
    const raw = this.yaml().trim();
    if (!raw) return { data: null, error: '' };
    try {
      return { data: validateInfraManifestYaml(raw), error: '' };
    } catch (e: unknown) {
      return { data: null, error: e instanceof Error ? e.message : 'Invalid YAML manifest' };
    }
  });
  readonly hasErrors = computed(() => Boolean(this.res().data?.issues.some(i => i.severity === 'error')));

  ngOnInit(): void {
    const handed = this.handoff.consume('k8s-compose-validator');
    if (handed !== null) {
      this.yaml.set(handed);
      return;
    }
    const shared = readShareState<{ yaml?: string }>();
    if (typeof shared?.yaml === 'string') {
      this.yaml.set(shared.yaml);
      return;
    }
    if (shouldAutoLoadExample('k8s-compose-validator')) this.loadSample();
  }

  loadSample(): void {
    this.yaml.set(SAMPLE_K8S_YAML);
  }
}
