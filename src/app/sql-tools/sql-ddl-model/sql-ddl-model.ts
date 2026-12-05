import { AfterViewInit, Component, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { SendToMenuComponent } from '../../shared/send-to';
import { HandoffTarget, ToolHandoffService } from '../../shared/tool-handoff';
import { ddlToModel, DdlTargetMode } from './sql-ddl-model.util';

const SAMPLE_TSQL_DDL = `CREATE TABLE [dbo].[Orders] (
  [OrderId] UNIQUEIDENTIFIER NOT NULL PRIMARY KEY,
  [CustomerId] INT NOT NULL,
  [OrderNumber] NVARCHAR(50) NOT NULL,
  [TotalAmount] DECIMAL(18, 2) NOT NULL,
  [IsPaid] BIT NOT NULL,
  [Notes] NVARCHAR(MAX) NULL,
  [CreatedAt] DATETIMEOFFSET NOT NULL
);`;

@Component({
  selector: 'app-sql-ddl-model',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, SendToMenuComponent],
  standalone: true,
  templateUrl: './sql-ddl-model.html',
  styleUrl: './sql-ddl-model.scss'
})
export class SqlDdlModelTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('ddlPre') ddlPre?: ElementRef<HTMLElement>;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'csharp-ts', label: 'C# ↔ TS DTO', icon: 'sync_alt' },
    { path: 'ng-form', label: 'Reactive Form Gen', icon: 'dynamic_form' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
  ];

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('sql-ddl-model');
    if (incoming && !this.rawDdl()) {
      this.rawDdl.set(incoming);
      if (this.ddlPre?.nativeElement) this.ddlPre.nativeElement.innerText = incoming;
      this.convert();
    }
  }

  readonly target = signal<DdlTargetMode>('csharp');
  readonly namespace = signal('MyApp.Models');
  readonly rawDdl = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  readonly targets: { value: DdlTargetMode; label: string }[] = [
    { value: 'csharp',     label: 'C# Class (SQL Server)' },
    { value: 'typescript', label: 'TypeScript Interface' },
    { value: 'json',       label: 'Sample JSON' },
  ];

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
    document.execCommand('insertText', false, text);
    setTimeout(() => {
      this.rawDdl.set((e.target as HTMLElement).innerText);
      this.convert();
    });
  }

  setTarget(target: DdlTargetMode): void {
    this.target.set(target);
    this.convert();
  }

  onNsInput(e: Event): void {
    this.namespace.set((e.target as HTMLInputElement).value);
    this.convert();
  }

  loadExample(): void {
    this.rawDdl.set(SAMPLE_TSQL_DDL);
    if (this.ddlPre?.nativeElement) {
      this.ddlPre.nativeElement.innerText = SAMPLE_TSQL_DDL;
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

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  download(): void {
    if (!this.output()) return;
    const extMap: Record<DdlTargetMode, string> = {
      csharp: 'Model.cs',
      typescript: 'model.ts',
      json: 'sample.json',
    };
    downloadTextFile(extMap[this.target()], this.output());
  }

  private convert(): void {
    const raw = this.rawDdl();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      this.output.set(ddlToModel(raw, this.target(), this.namespace()));
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'DDL parse error');
      this.output.set('');
    }
  }
}
