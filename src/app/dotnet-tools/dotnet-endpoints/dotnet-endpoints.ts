import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { DotnetApiStyle, generateDotnetEndpoints, SAMPLE_ENDPOINT_DTO } from './dotnet-endpoints.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-dotnet-endpoints',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="dotnet-endpoints" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="ASP.NET Core API style">
          <button type="button" role="radio" [attr.aria-checked]="style() === 'minimal'" class="seg-btn" [class.active]="style() === 'minimal'" (click)="style.set('minimal')">Minimal API (MapGroup)</button>
          <button type="button" role="radio" [attr.aria-checked]="style() === 'controller'" class="seg-btn" [class.active]="style() === 'controller'" (click)="style.set('controller')">[ApiController]</button>
        </div>

        <label class="field-label">
          <span>Route</span>
          <input type="text" class="text-input" [value]="routePrefix()" (input)="routePrefix.set($any($event.target).value)" />
        </label>
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="C# DTO Input"
          mode="input"
          [text]="dto()"
          [hasContent]="!!dto()"
          [error]="res().error"
          [valid]="!!res().output && !res().error"
          validLabel="Parsed DTO"
          emptyHint="Paste C# DTO class or record"
          accept=".cs,.txt"
          [showPaste]="true"
          [showUpload]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="dto.set($event)"
          (fileLoad)="dto.set($event.content)"
          (clearClick)="dto.set('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" autocomplete="off" [value]="dto()" (input)="dto.set($any($event.target).value)" placeholder="Paste C# DTO class..."></textarea>
        </app-editor-panel>

        <app-editor-panel
          [title]="style() === 'minimal' ? '.NET Minimal API Endpoints' : '[ApiController] CRUD Controller'"
          mode="output"
          [text]="res().output"
          [hasContent]="!!res().output"
          [valid]="!!res().output"
          validLabel="Scaffolded"
          emptyHint="Endpoints code appears here"
          [showOutputActions]="!!res().output"
          [outputPayload]="res().output"
          [downloadFilename]="style() === 'minimal' ? 'Endpoints.cs' : 'Controller.cs'"
          shareTool="dotnet-endpoints"
          [shareState]="{ dto: dto(), style: style(), routePrefix: routePrefix() }">
          @if (res().output) {
            <pre>@for (part of res().output | syntaxHighlight:'csharp'; track $index) {<span [class]="'syntax-' + part.type">{{ part.text }}</span>}</pre>
          } @else {
            <div class="dt-empty-state">
              <mat-icon>route</mat-icon>
              <span>Paste a C# DTO on the left to generate typed Minimal API routes or an MVC Controller.</span>
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class DotnetEndpointsTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly dto = signal('');
  readonly style = signal<DotnetApiStyle>('minimal');
  readonly routePrefix = signal('/api/orders');
  readonly res = computed(() => {
    const s = this.dto().trim();
    if (!s) return { output: '', error: '' };
    try {
      return { output: generateDotnetEndpoints(s, this.style(), this.routePrefix()), error: '' };
    } catch (e: unknown) {
      return { output: '', error: e instanceof Error ? e.message : 'Unable to parse C# DTO' };
    }
  });

  ngOnInit(): void {
    const handed = this.handoff.consume('dotnet-endpoints');
    if (handed !== null) {
      this.dto.set(handed);
      return;
    }
    const shared = readShareState<{ dto?: string; style?: DotnetApiStyle; routePrefix?: string }>();
    if (shared?.style) this.style.set(shared.style);
    if (typeof shared?.routePrefix === 'string') this.routePrefix.set(shared.routePrefix);
    if (typeof shared?.dto === 'string') {
      this.dto.set(shared.dto);
      return;
    }
    if (shouldAutoLoadExample('dotnet-endpoints')) this.loadSample();
  }

  loadSample(): void {
    this.dto.set(SAMPLE_ENDPOINT_DTO);
  }
}
