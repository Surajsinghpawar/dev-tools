import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { DtoValidatorTarget, generateDtoValidationCode, SAMPLE_DTO_VALIDATOR_INPUT } from './dto-validator.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-dto-validator',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="dto-validator" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="Validation target framework">
          <button type="button" role="radio" [attr.aria-checked]="target() === 'fluent-validation'" class="seg-btn" [class.active]="target() === 'fluent-validation'" (click)="target.set('fluent-validation')">FluentValidation</button>
          <button type="button" role="radio" [attr.aria-checked]="target() === 'data-annotations'" class="seg-btn" [class.active]="target() === 'data-annotations'" (click)="target.set('data-annotations')">DataAnnotations DTO</button>
        </div>
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="C# DTO Input"
          mode="input"
          [text]="source()"
          [hasContent]="!!source()"
          [error]="res().error"
          [valid]="!!res().output && !res().error"
          validLabel="Parsed DTO"
          emptyHint="Paste C# class or record properties"
          accept=".cs,.txt"
          [showPaste]="true"
          [showUpload]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="source.set($event)"
          (fileLoad)="source.set($event.content)"
          (clearClick)="source.set('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" autocomplete="off" [value]="source()" (input)="source.set($any($event.target).value)" placeholder="Paste C# DTO class..."></textarea>
        </app-editor-panel>

        <app-editor-panel
          [title]="target() === 'fluent-validation' ? 'AbstractValidator<T>' : 'Annotated C# DTO'"
          mode="output"
          [text]="res().output"
          [hasContent]="!!res().output"
          [valid]="!!res().output"
          validLabel="Generated"
          emptyHint="Validator class appears here"
          [showOutputActions]="!!res().output"
          [outputPayload]="res().output"
          [downloadFilename]="target() === 'fluent-validation' ? 'Validator.cs' : 'AnnotatedDto.cs'"
          shareTool="dto-validator"
          [shareState]="{ source: source(), target: target() }">
          @if (res().output) {
            <pre>@for (part of res().output | syntaxHighlight:'csharp'; track $index) {<span [class]="'syntax-' + part.type">{{ part.text }}</span>}</pre>
          } @else {
            <div class="dt-empty-state">
              <mat-icon>fact_check</mat-icon>
              <span>Paste a C# DTO to scaffold FluentValidation rules or DataAnnotations attributes.</span>
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class DtoValidatorTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly source = signal('');
  readonly target = signal<DtoValidatorTarget>('fluent-validation');
  readonly res = computed(() => {
    const s = this.source().trim();
    if (!s) return { output: '', error: '' };
    try {
      return { output: generateDtoValidationCode(s, this.target()), error: '' };
    } catch (e: unknown) {
      return { output: '', error: e instanceof Error ? e.message : 'Unable to parse C# DTO' };
    }
  });

  ngOnInit(): void {
    const handed = this.handoff.consume('dto-validator');
    if (handed !== null) {
      this.source.set(handed);
      return;
    }
    const shared = readShareState<{ source?: string; target?: DtoValidatorTarget }>();
    if (shared?.target) this.target.set(shared.target);
    if (typeof shared?.source === 'string') {
      this.source.set(shared.source);
      return;
    }
    if (shouldAutoLoadExample('dto-validator')) this.loadSample();
  }

  loadSample(): void {
    this.source.set(SAMPLE_DTO_VALIDATOR_INPUT);
  }
}
