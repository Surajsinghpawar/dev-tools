import { Component, computed, ElementRef, AfterViewInit, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { StackPreferencesService } from '../../shared/stack-preferences';
import { insertPlainTextAtSelection, pasteFromClipboard } from '../../shared/clipboard';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { ddlToModel, DdlTargetMode } from './sql-ddl-model.util';

type DdlSampleDialect = 'tsql' | 'postgres' | 'mysql' | 'oracle';

const DDL_SAMPLES: Record<DdlSampleDialect, string> = {
  tsql: `CREATE TABLE [dbo].[Orders] (
  [OrderId] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
  [CustomerId] INT NOT NULL,
  [OrderNumber] NVARCHAR(50) NOT NULL,
  [TotalAmount] DECIMAL(18, 2) NOT NULL,
  [IsPaid] BIT NOT NULL,
  [Notes] NVARCHAR(MAX) NULL,
  [CreatedAt] DATETIMEOFFSET NOT NULL
);`,
  postgres: `CREATE TABLE public.orders (
  id UUID NOT NULL,
  customer_id BIGINT NOT NULL,
  order_number VARCHAR(50) NOT NULL,
  total_amount NUMERIC(18, 2) NOT NULL,
  metadata JSONB NULL,
  created_at TIMESTAMPTZ NOT NULL,
  CONSTRAINT pk_orders PRIMARY KEY (id)
);`,
  mysql: `CREATE TABLE \`orders\` (
  \`id\` BIGINT NOT NULL AUTO_INCREMENT,
  \`customer_id\` INT NOT NULL,
  \`order_number\` VARCHAR(50) NOT NULL,
  \`total_amount\` DECIMAL(18, 2) NOT NULL,
  \`is_paid\` TINYINT(1) NOT NULL,
  \`created_at\` DATETIME NOT NULL,
  PRIMARY KEY (\`id\`)
);`,
  oracle: `CREATE TABLE "ORDERS" (
  "ORDER_ID" RAW(16) NOT NULL PRIMARY KEY,
  "CUSTOMER_ID" NUMBER(10) NOT NULL,
  "ORDER_NUMBER" NVARCHAR2(50) NOT NULL,
  "TOTAL_AMOUNT" NUMBER(18, 2) NOT NULL,
  "IS_PAID" NUMBER(1) NOT NULL,
  "NOTES" CLOB NULL,
  "CREATED_AT" TIMESTAMP WITH TIME ZONE NOT NULL
);`,
};

@Component({
  selector: 'app-sql-ddl-model',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './sql-ddl-model.html',
  styleUrl: './sql-ddl-model.scss'
})
export class SqlDdlModelTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly stackPrefs = inject(StackPreferencesService);
  readonly showAllTargets = signal(false);
  @ViewChild('ddlPre') ddlPre?: ElementRef<HTMLElement>;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'csharp-ts', label: 'C# ↔ TS DTO', icon: 'sync_alt' },
    { path: 'ng-form', label: 'Reactive Form Gen', icon: 'dynamic_form' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
    { path: 'java-entity', label: 'Java Entity Gen', icon: 'coffee' },
  ];

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('sql-ddl-model');
    const sharedState = readShareState<{
      ddl?: string;
      target?: DdlTargetMode;
      namespace?: string;
      efAnnotations?: boolean;
      includeJackson?: boolean;
      includeValidation?: boolean;
    }>();
    if (sharedState?.target) this.target.set(sharedState.target);
    if (sharedState?.namespace !== undefined) this.namespace.set(sharedState.namespace);
    if (sharedState?.efAnnotations !== undefined) this.efAnnotations.set(sharedState.efAnnotations);
    if (sharedState?.includeJackson !== undefined) this.includeJackson.set(sharedState.includeJackson);
    if (sharedState?.includeValidation !== undefined) this.includeValidation.set(sharedState.includeValidation);
    const initial = incoming ?? sharedState?.ddl ?? '';
    if (initial && !this.rawDdl()) {
      this.rawDdl.set(initial);
      if (this.ddlPre?.nativeElement) this.ddlPre.nativeElement.innerText = initial;
      this.convert();
    } else if (!this.rawDdl() && shouldAutoLoadExample('sql-ddl-model')) {
      this.loadExample('tsql');
    }
  }

  readonly target = signal<DdlTargetMode>('csharp');
  readonly namespace = signal('MyApp.Models');
  readonly efAnnotations = signal(false);
  readonly includeJackson = signal(false);
  readonly includeValidation = signal(true);
  readonly rawDdl = signal('');
  readonly output = signal('');
  readonly error = signal('');

  readonly targets: { value: DdlTargetMode; label: string }[] = [
    { value: 'csharp',           label: 'C# Class' },
    { value: 'csharp-record',    label: 'C# Record' },
    { value: 'efcore-dbcontext', label: 'EF Core DbContext' },
    { value: 'typescript',       label: 'TypeScript' },
    { value: 'java-jpa',         label: 'Java JPA @Entity' },
    { value: 'java-record',      label: 'Java 21 record' },
    { value: 'java-lombok',      label: 'Java Lombok' },
    { value: 'json',             label: 'Sample JSON' },
  ];

  private isDdlTargetAllowed(t: DdlTargetMode): boolean {
    if (t === 'json') return true;
    if (t === 'typescript') return this.stackPrefs.isLanguageAllowed('typescript');
    if (t.startsWith('java')) return this.stackPrefs.isLanguageAllowed('java');
    return this.stackPrefs.isLanguageAllowed('csharp');
  }

  readonly visibleTargets = computed(() => {
    if (this.showAllTargets()) return this.targets;
    const allowed = this.targets.filter(t => this.isDdlTargetAllowed(t.value) || t.value === this.target());
    return allowed.length > 0 ? allowed : this.targets;
  });

  readonly canExpandTargets = computed(() =>
    this.stackPrefs.optionFilterMode() === 'soft' &&
    this.targets.some(t => !this.isDdlTargetAllowed(t.value))
  );

  readonly outputSyntax = computed<SyntaxLanguage>(() => {
    const t = this.target();
    if (t === 'json') return 'json';
    if (t === 'typescript') return 'typescript';
    if (t.startsWith('java')) return 'java';
    return 'csharp';
  });

  readonly downloadFilename = computed(() => {
    const extMap: Record<DdlTargetMode, string> = {
      csharp: 'Model.cs',
      'csharp-record': 'Model.cs',
      'efcore-dbcontext': 'AppDbContext.cs',
      typescript: 'model.ts',
      'java-jpa': 'Entity.java',
      'java-record': 'Model.java',
      'java-lombok': 'Entity.java',
      json: 'sample.json',
    };
    return extMap[this.target()];
  });

  readonly outputTitle = computed(() => {
    const t = this.target();
    if (t === 'efcore-dbcontext') return 'EF Core + DbContext';
    if (t === 'typescript') return 'TypeScript';
    if (t.startsWith('java')) return 'Java';
    if (t === 'json') return 'JSON';
    return 'C#';
  });

  onPanelPaste(text: string): void {
    this.rawDdl.set(text);
    if (this.ddlPre?.nativeElement) this.ddlPre.nativeElement.innerText = text;
    this.convert();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.onPanelPaste(payload.content);
  }

  onInput(e: Event): void {
    const el = e.target as HTMLElement;
    setTimeout(() => {
      this.rawDdl.set(el.innerText);
      this.convert();
    });
  }

  onPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    insertPlainTextAtSelection(e.target as HTMLElement, text);
    setTimeout(() => {
      this.rawDdl.set((e.target as HTMLElement).innerText);
      this.convert();
    });
  }

  setTarget(target: DdlTargetMode): void {
    this.target.set(target);
    if (target.startsWith('java') && this.namespace() === 'MyApp.Models') {
      this.namespace.set('com.example.entity');
    } else if (target.startsWith('csharp') && this.namespace() === 'com.example.entity') {
      this.namespace.set('MyApp.Models');
    }
    this.convert();
  }

  onNsInput(e: Event): void {
    this.namespace.set((e.target as HTMLInputElement).value);
    this.convert();
  }

  toggleEfAnnotations(): void {
    this.efAnnotations.update(v => !v);
    this.convert();
  }

  toggleJackson(): void {
    this.includeJackson.update(v => !v);
    this.convert();
  }

  toggleValidation(): void {
    this.includeValidation.update(v => !v);
    this.convert();
  }

  loadExample(dialect: DdlSampleDialect = 'tsql'): void {
    const sample = DDL_SAMPLES[dialect];
    this.rawDdl.set(sample);
    if (this.ddlPre?.nativeElement) {
      this.ddlPre.nativeElement.innerText = sample;
    }
    this.convert();
  }

  async paste(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.rawDdl.set(text);
    if (this.ddlPre?.nativeElement) {
      this.ddlPre.nativeElement.innerText = text;
    }
    this.convert();
  }

  clear(): void {
    this.rawDdl.set('');
    if (this.ddlPre?.nativeElement) {
      this.ddlPre.nativeElement.innerText = '';
    }
    this.output.set('');
    this.error.set('');
  }

  private convert(): void {
    const raw = this.rawDdl();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      this.output.set(
        ddlToModel(raw, this.target(), this.namespace(), {
          efAnnotations: this.efAnnotations(),
          includeJackson: this.includeJackson(),
          includeValidation: this.includeValidation(),
        })
      );
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'DDL parse error');
      this.output.set('');
    }
  }
}
