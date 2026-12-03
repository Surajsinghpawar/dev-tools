import { Component, ElementRef, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../../shared/clipboard';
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
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  standalone: true,
  templateUrl: './sql-ddl-model.html',
  styleUrl: './sql-ddl-model.scss'
})
export class SqlDdlModelTool {
  @ViewChild('ddlPre') ddlPre?: ElementRef<HTMLElement>;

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

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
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
