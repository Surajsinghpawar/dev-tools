import { AfterViewInit, Component, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { ToolHandoffService } from '../../shared/tool-handoff';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { convertStoredProcToDapper } from './sql-sp-dapper.util';

const SAMPLE_SP = `CREATE OR ALTER PROCEDURE [dbo].[usp_CreateOrder]
  @CustomerId UNIQUEIDENTIFIER,
  @Currency NVARCHAR(10) = 'USD',
  @TotalAmount DECIMAL(18, 2),
  @NewOrderId INT OUTPUT
AS
BEGIN
  SET NOCOUNT ON;
  INSERT INTO [dbo].[Orders] (CustomerId, Currency, TotalAmount)
  VALUES (@CustomerId, @Currency, @TotalAmount);

  SET @NewOrderId = SCOPE_IDENTITY();
  SELECT @NewOrderId AS OrderId, @Currency AS Currency FROM [dbo].[Orders] WHERE Id = @NewOrderId;
END`;

@Component({
  selector: 'app-sql-sp-dapper',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective],
  templateUrl: './sql-sp-dapper.html',
  styleUrl: './sql-sp-dapper.scss',
})
export class SqlSpDapperTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  @ViewChild('sqlPre') sqlPre?: ElementRef<HTMLElement>;

  readonly mode = signal<'csharp' | 'exec'>('csharp');
  readonly dtoName = signal('OrderCreatedRow');
  readonly input = signal('');
  readonly csharpCode = signal('');
  readonly execScript = signal('');
  readonly paramCount = signal(0);
  readonly error = signal('');
  readonly copied = signal(false);

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('sql-sp-dapper');
    if (incoming && !this.input()) {
      this.input.set(incoming);
      if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = incoming;
      this.run();
    }
  }

  onInput(e: Event): void {
    const el = e.target as HTMLElement;
    setTimeout(() => {
      this.input.set(el.innerText);
      this.run();
    });
  }

  onPaste(e: ClipboardEvent): void {
    e.preventDefault();
    const text = e.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, text);
    setTimeout(() => {
      this.input.set((e.target as HTMLElement).innerText);
      this.run();
    });
  }

  onDtoInput(e: Event): void {
    this.dtoName.set((e.target as HTMLInputElement).value);
    this.run();
  }

  loadExample(): void {
    this.input.set(SAMPLE_SP);
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = SAMPLE_SP;
    this.run();
  }

  clear(): void {
    this.input.set('');
    this.csharpCode.set('');
    this.execScript.set('');
    this.paramCount.set(0);
    this.error.set('');
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = '';
  }

  activeOutput(): string {
    return this.mode() === 'csharp' ? this.csharpCode() : this.execScript();
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.activeOutput())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  download(): void {
    const out = this.activeOutput();
    if (!out) return;
    downloadTextFile(this.mode() === 'csharp' ? 'StoredProcRepository.cs' : 'exec-proc.sql', out);
  }

  private run(): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.csharpCode.set('');
      this.execScript.set('');
      this.paramCount.set(0);
      this.error.set('');
      return;
    }
    try {
      const res = convertStoredProcToDapper(raw, this.dtoName());
      this.csharpCode.set(res.csharpCode);
      this.execScript.set(res.execScript);
      this.paramCount.set(res.params.length);
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Unable to parse stored procedure');
      this.csharpCode.set('');
      this.execScript.set('');
      this.paramCount.set(0);
    }
  }
}
