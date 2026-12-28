import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { CodeEditorComponent } from '../shared/code-editor';
import type { SqlRuleDialect, SqlScriptMode } from './validation-rules-export-sql.util';

export type VrServerTarget = 'typescript' | 'csharp' | 'spec' | 'zod' | 'yup' | 'json-schema';
export type VrCsharpStyle = 'validatable' | 'fluent';

@Component({
  selector: 'app-vr-codegen-pane',
  standalone: true,
  imports: [MatIconModule, CodeEditorComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (mode() === 'sql') {
      <div class="vr-codegen-pane">
        <div class="vr-codegen-bar">
          <div class="seg-group" role="radiogroup" aria-label="SQL dialect">
            <button type="button" role="radio" [attr.aria-checked]="sqlDialect() === 'sqlserver'" class="seg-btn" [class.active]="sqlDialect() === 'sqlserver'" (click)="sqlDialectChange.emit('sqlserver')">SQL Server</button>
            <button type="button" role="radio" [attr.aria-checked]="sqlDialect() === 'postgresql'" class="seg-btn" [class.active]="sqlDialect() === 'postgresql'" (click)="sqlDialectChange.emit('postgresql')">PostgreSQL</button>
            <button type="button" role="radio" [attr.aria-checked]="sqlDialect() === 'mysql'" class="seg-btn" [class.active]="sqlDialect() === 'mysql'" (click)="sqlDialectChange.emit('mysql')">MySQL</button>
          </div>

          <div class="seg-group" role="radiogroup" aria-label="SQL script scope">
            <button type="button" role="radio" [attr.aria-checked]="sqlMode() === 'full'" class="seg-btn" [class.active]="sqlMode() === 'full'" (click)="sqlModeChange.emit('full')">DDL + Upsert</button>
            <button type="button" role="radio" [attr.aria-checked]="sqlMode() === 'ddl'" class="seg-btn" [class.active]="sqlMode() === 'ddl'" (click)="sqlModeChange.emit('ddl')">CREATE Tables</button>
            <button type="button" role="radio" [attr.aria-checked]="sqlMode() === 'upsert'" class="seg-btn" [class.active]="sqlMode() === 'upsert'" (click)="sqlModeChange.emit('upsert')">INSERT / UPDATE</button>
            <button type="button" role="radio" [attr.aria-checked]="sqlMode() === 'sp'" class="seg-btn" [class.active]="sqlMode() === 'sp'" (click)="sqlModeChange.emit('sp')" title="Stored procedure / function to fetch 1, multiple, or all rule sets in an API endpoint">Get Rule SP (API)</button>
          </div>

          <div class="vr-row push-right">
            <button type="button" class="dt-btn-secondary" [disabled]="pending() || !code()" (click)="copyCode.emit()">
              <mat-icon>content_copy</mat-icon>
              <span>Copy SQL</span>
            </button>
            <button type="button" class="dt-btn-primary" [disabled]="pending() || !code()" (click)="downloadCode.emit()">
              <mat-icon>download</mat-icon>
              <span>Download .sql</span>
            </button>
          </div>
        </div>

        @if (pending()) { <p class="vr-codegen-status" role="status">Preparing SQL generator…</p> }
        @if (error()) { <p class="vr-codegen-status" role="alert">{{ error() }}</p> }
        <div class="vr-codegen-editor">
          <app-code-editor
            [value]="code()"
            [readOnly]="true"
            language="sql"
            height="clamp(280px, calc(100dvh - 420px), 520px)"
            ariaLabel="Generated SQL schema and dynamic upsert queries" />
        </div>
      </div>
    } @else if (mode() === 'angular') {
      <div class="vr-codegen-pane">
        <div class="vr-codegen-bar">
          <label class="vr-inline-field">
            <span>Service Class</span>
            <input
              type="text"
              class="vr-name-input"
              [value]="serviceClassName()"
              (input)="serviceClassNameChange.emit($any($event.target).value)"
              placeholder="DynamicValidationRuleService"
              aria-label="Angular service class name" />
          </label>

          <label class="vr-check-row">
            <input
              type="checkbox"
              [checked]="includePreset()"
              (change)="includePresetChange.emit($any($event.target).checked)" />
            <span>Embed current rule set constant</span>
          </label>

          <div class="vr-row push-right">
            <button type="button" class="dt-btn-secondary" [disabled]="pending() || !code()" (click)="copyCode.emit()">
              <mat-icon>content_copy</mat-icon>
              <span>Copy Service (.ts)</span>
            </button>
            <button type="button" class="dt-btn-primary" [disabled]="pending() || !code()" (click)="downloadCode.emit()">
              <mat-icon>download</mat-icon>
              <span>Download .ts</span>
            </button>
          </div>
        </div>

        @if (pending()) { <p class="vr-codegen-status" role="status">Preparing code generator…</p> }
        @if (error()) { <p class="vr-codegen-status" role="alert">{{ error() }}</p> }
        <div class="vr-codegen-editor">
          <app-code-editor
            [value]="code()"
            [readOnly]="true"
            language="typescript"
            height="clamp(280px, calc(100dvh - 420px), 520px)"
            ariaLabel="Generated generic Angular validation rule service" />
        </div>
      </div>
    } @else {
      <div class="vr-codegen-pane">
        <div class="vr-codegen-bar">
          <div class="seg-group" role="radiogroup" aria-label="Server validator or unit test export target">
            <button type="button" role="radio" [attr.aria-checked]="serverTarget() === 'typescript'" class="seg-btn" [class.active]="serverTarget() === 'typescript'" (click)="serverTargetChange.emit('typescript')">TypeScript</button>
            <button type="button" role="radio" [attr.aria-checked]="serverTarget() === 'csharp'" class="seg-btn" [class.active]="serverTarget() === 'csharp'" (click)="serverTargetChange.emit('csharp')">C#</button>
            <button type="button" role="radio" [attr.aria-checked]="serverTarget() === 'spec'" class="seg-btn" [class.active]="serverTarget() === 'spec'" (click)="serverTargetChange.emit('spec')">Spec</button>
            <button type="button" role="radio" [attr.aria-checked]="serverTarget() === 'zod'" class="seg-btn" [class.active]="serverTarget() === 'zod'" (click)="serverTargetChange.emit('zod')">Zod</button>
            <button type="button" role="radio" [attr.aria-checked]="serverTarget() === 'yup'" class="seg-btn" [class.active]="serverTarget() === 'yup'" (click)="serverTargetChange.emit('yup')">Yup</button>
            <button type="button" role="radio" [attr.aria-checked]="serverTarget() === 'json-schema'" class="seg-btn" [class.active]="serverTarget() === 'json-schema'" (click)="serverTargetChange.emit('json-schema')">JSON Schema</button>
          </div>

          @if (serverTarget() === 'csharp') {
            <div class="seg-group" role="radiogroup" aria-label="C# validator style">
              <button type="button" role="radio" [attr.aria-checked]="csharpStyle() === 'validatable'" class="seg-btn" [class.active]="csharpStyle() === 'validatable'" (click)="csharpStyleChange.emit('validatable')">IValidatableObject</button>
              <button type="button" role="radio" [attr.aria-checked]="csharpStyle() === 'fluent'" class="seg-btn" [class.active]="csharpStyle() === 'fluent'" (click)="csharpStyleChange.emit('fluent')">+ FluentValidation</button>
            </div>
          }

          <div class="vr-row push-right">
            <button type="button" class="dt-btn-secondary" [disabled]="pending() || !code()" (click)="copyCode.emit()">
              <mat-icon>content_copy</mat-icon>
              <span>Copy Code</span>
            </button>
            <button type="button" class="dt-btn-primary" [disabled]="pending() || !code()" (click)="downloadCode.emit()">
              <mat-icon>download</mat-icon>
              <span>Download</span>
            </button>
          </div>
        </div>

        @if (pending()) { <p class="vr-codegen-status" role="status">Preparing code generator…</p> }
        @if (error()) { <p class="vr-codegen-status" role="alert">{{ error() }}</p> }
        <div class="vr-codegen-editor">
          <app-code-editor
            [value]="code()"
            [readOnly]="true"
            [language]="serverTarget() === 'csharp' ? 'csharp' : 'typescript'"
            height="clamp(280px, calc(100dvh - 420px), 520px)"
            ariaLabel="Generated backend validator or unit test suite" />
        </div>
      </div>
    }
  `,
})
export class VrCodegenPaneComponent {
  readonly mode = input.required<'sql' | 'angular' | 'server'>();
  readonly code = input('');
  readonly pending = input(false);
  readonly error = input('');
  readonly sqlDialect = input<SqlRuleDialect>('sqlserver');
  readonly sqlMode = input<SqlScriptMode>('full');
  readonly serviceClassName = input('DynamicValidationRuleService');
  readonly includePreset = input(true);
  readonly serverTarget = input<VrServerTarget>('typescript');
  readonly csharpStyle = input<VrCsharpStyle>('validatable');

  readonly sqlDialectChange = output<SqlRuleDialect>();
  readonly sqlModeChange = output<SqlScriptMode>();
  readonly serviceClassNameChange = output<string>();
  readonly includePresetChange = output<boolean>();
  readonly serverTargetChange = output<VrServerTarget>();
  readonly csharpStyleChange = output<VrCsharpStyle>();
  readonly copyCode = output<void>();
  readonly downloadCode = output<void>();
}
