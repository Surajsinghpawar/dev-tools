import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { generateAngularServiceFromCSharp, SAMPLE_CSHARP_CONTROLLER } from './ng-service-gen.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-ng-service-gen',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="ng-service-gen" [hasOptions]="false">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <div class="io-row">
        <app-editor-panel
          title="C# [ApiController] Input"
          mode="input"
          [text]="source()"
          [hasContent]="!!source()"
          [error]="res().error"
          [valid]="!!res().output && !res().error"
          validLabel="Parsed Controller"
          emptyHint="Paste C# ASP.NET Core controller class"
          accept=".cs,.txt"
          [showPaste]="true"
          [showUpload]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="source.set($event)"
          (fileLoad)="source.set($event.content)"
          (clearClick)="source.set('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" autocomplete="off" [value]="source()" (input)="source.set($any($event.target).value)" placeholder="Paste C# [ApiController] class..."></textarea>
        </app-editor-panel>

        <app-editor-panel
          title="Angular HttpClient Service & Models"
          mode="output"
          [text]="res().output"
          [hasContent]="!!res().output"
          [valid]="!!res().output"
          validLabel="Generated"
          emptyHint="Generated Angular service appears here"
          [showOutputActions]="!!res().output"
          [outputPayload]="res().output"
          downloadFilename="api.service.ts"
          shareTool="ng-service-gen"
          [shareState]="{ source: source() }">
          @if (res().output) {
            <pre>@for (part of res().output | syntaxHighlight:'typescript'; track $index) {<span [class]="'syntax-' + part.type">{{ part.text }}</span>}</pre>
          } @else {
            <div class="dt-empty-state">
              <mat-icon>webhook</mat-icon>
              <span>Paste a C# [ApiController] class on the left to generate a typed Angular HttpClient service.</span>
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class NgServiceGenTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly source = signal('');
  readonly res = computed(() => {
    const s = this.source().trim();
    if (!s) return { output: '', error: '' };
    try {
      return { output: generateAngularServiceFromCSharp(s), error: '' };
    } catch (e: unknown) {
      return { output: '', error: e instanceof Error ? e.message : 'Unable to parse C# controller' };
    }
  });

  ngOnInit(): void {
    const handed = this.handoff.consume('ng-service-gen');
    if (handed !== null) {
      this.source.set(handed);
      return;
    }
    const shared = readShareState<{ source?: string }>();
    if (typeof shared?.source === 'string') {
      this.source.set(shared.source);
      return;
    }
    if (shouldAutoLoadExample('ng-service-gen')) this.loadSample();
  }

  loadSample(): void {
    this.source.set(SAMPLE_CSHARP_CONTROLLER);
  }
}
