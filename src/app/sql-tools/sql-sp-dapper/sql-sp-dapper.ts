import { AfterViewInit, Component, ElementRef, inject, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard, insertPlainTextAtSelection, pasteFromClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { SyntaxHighlightInputDirective } from '../../syntax-highlight/syntax-highlight-input.directive';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { buildSqlOutputCopyVariants, SqlDialect } from '../sql-dialect.registry';
import { SqlDialectSelectorComponent } from '../sql-dialect-selector';
import { SqlDialectService } from '../sql-dialect.service';
import { convertStoredProcToDapper, DapperCallKind } from './sql-sp-dapper.util';

type SpDialect = 'tsql' | 'postgres' | 'mysql' | 'mariadb' | 'oracle';

const SP_DIALECTS: readonly SqlDialect[] = ['tsql', 'postgres', 'mysql', 'mariadb', 'oracle'];

const SAMPLE_SP_BY_DIALECT: Record<SpDialect, string> = {
  tsql: `CREATE OR ALTER PROCEDURE [dbo].[usp_CreateOrder]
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
END`,
  postgres: `CREATE OR REPLACE FUNCTION public.fn_get_customer_orders(
  p_customer_id UUID,
  p_status VARCHAR DEFAULT 'paid'
)
RETURNS TABLE (order_id INT, currency VARCHAR, total_amount NUMERIC)
AS $$
BEGIN
  RETURN QUERY
  SELECT o.id, o.currency, o.total_amount
  FROM public.orders o
  WHERE o.customer_id = p_customer_id AND o.status = p_status;
END;
$$ LANGUAGE plpgsql;`,
  mysql: `CREATE PROCEDURE usp_CreateOrder(
  IN p_customer_id CHAR(36),
  IN p_currency VARCHAR(10),
  IN p_total DECIMAL(18,2),
  OUT p_new_order_id INT
)
BEGIN
  INSERT INTO orders (customer_id, currency, total_amount)
  VALUES (p_customer_id, p_currency, p_total);
  SET p_new_order_id = LAST_INSERT_ID();
  SELECT p_new_order_id AS OrderId, p_currency AS Currency;
END;`,
  mariadb: `CREATE PROCEDURE usp_CreateOrder(
  IN p_customer_id UUID,
  IN p_currency VARCHAR(10),
  IN p_total DECIMAL(18,2),
  OUT p_new_order_id INT
)
BEGIN
  INSERT INTO orders (customer_id, currency, total_amount)
  VALUES (p_customer_id, p_currency, p_total)
  RETURNING id INTO p_new_order_id;
  SELECT p_new_order_id AS OrderId, p_currency AS Currency;
END;`,
  oracle: `CREATE OR REPLACE PROCEDURE SP_GET_ORDERS(
  p_customer_id IN RAW,
  p_status IN VARCHAR2 DEFAULT 'PAID',
  p_rows OUT SYS_REFCURSOR
) AS
BEGIN
  OPEN p_rows FOR
    SELECT o.id, o.currency, o.total_amount
    FROM orders o
    WHERE o.customer_id = p_customer_id AND o.status = p_status;
END SP_GET_ORDERS;`,
};

@Component({
  selector: 'app-sql-sp-dapper',
  standalone: true,
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, ToolShellComponent, EditorPanelComponent, SqlDialectSelectorComponent],
  templateUrl: './sql-sp-dapper.html',
  styleUrl: './sql-sp-dapper.scss',
})
export class SqlSpDapperTool implements AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);
  private readonly dialectService = inject(SqlDialectService);
  @ViewChild('sqlPre') sqlPre?: ElementRef<HTMLElement>;

  readonly sendTargets: HandoffTarget[] = [
    { path: 'csharp-ts', label: 'C# ↔ TS DTO', icon: 'sync_alt' },
    { path: 'sql-formatter', label: 'SQL Formatter', icon: 'format_align_left' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly spDialects = SP_DIALECTS;
  readonly dialect = signal<SpDialect>(
    SP_DIALECTS.includes(this.dialectService.dialect())
      ? (this.dialectService.dialect() as SpDialect)
      : 'tsql'
  );
  readonly sqlCopyVariants = buildSqlOutputCopyVariants(() => this.execScript());
  readonly mode = signal<'csharp' | 'exec'>('csharp');
  readonly callKind = signal<DapperCallKind>('auto');
  readonly dtoName = signal('OrderCreatedRow');
  readonly repoClassName = signal('StoredProcRepository');
  readonly input = signal('');
  readonly csharpCode = signal('');
  readonly execScript = signal('');
  readonly paramCount = signal(0);
  readonly error = signal('');
  readonly copied = signal(false);

  readonly callKinds: { value: DapperCallKind; label: string }[] = [
    { value: 'auto', label: 'Auto' },
    { value: 'query', label: 'QueryAsync' },
    { value: 'queryFirst', label: 'QueryFirst' },
    { value: 'execute', label: 'Execute' },
    { value: 'queryMultiple', label: 'QueryMultiple' },
  ];

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('sql-sp-dapper');
    const sharedState = readShareState<{
      sql?: string;
      mode?: 'csharp' | 'exec';
      callKind?: DapperCallKind;
      dtoName?: string;
    }>();
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    if (sharedState?.callKind) this.callKind.set(sharedState.callKind);
    if (sharedState?.dtoName) this.dtoName.set(sharedState.dtoName);
    const initial = incoming ?? sharedState?.sql ?? '';
    if (initial && !this.input()) {
      this.input.set(initial);
      if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = initial;
      this.run();
    } else if (!this.input() && shouldAutoLoadExample('sql-sp-dapper')) {
      this.loadExample();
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
    insertPlainTextAtSelection(e.target as HTMLElement, text);
    setTimeout(() => {
      this.input.set((e.target as HTMLElement).innerText);
      this.run();
    });
  }

  onDtoInput(e: Event): void {
    this.dtoName.set((e.target as HTMLInputElement).value);
    this.run();
  }

  setCallKind(kind: DapperCallKind): void {
    this.callKind.set(kind);
    this.run();
  }

  onPanelPaste(text: string): void {
    this.input.set(text);
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = text;
    this.run();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.onPanelPaste(payload.content);
  }

  async paste(): Promise<void> {
    const text = await pasteFromClipboard();
    if (text === null) return;
    this.input.set(text);
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = text;
    this.run();
  }

  setDialect(d: SqlDialect): void {
    const valid = (SP_DIALECTS.includes(d) ? d : 'tsql') as SpDialect;
    this.dialect.set(valid);
    this.dialectService.setDialect(valid);
    this.run();
  }

  loadExample(): void {
    const sample = SAMPLE_SP_BY_DIALECT[this.dialect()] ?? SAMPLE_SP_BY_DIALECT.tsql;
    this.input.set(sample);
    if (this.sqlPre?.nativeElement) this.sqlPre.nativeElement.innerText = sample;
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
    downloadTextFile(this.mode() === 'csharp' ? `${this.repoClassName()}.cs` : 'exec-proc.sql', out);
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
      const res = convertStoredProcToDapper(raw, this.dtoName(), this.callKind(), this.dialect());
      this.csharpCode.set(res.csharpCode);
      this.execScript.set(res.execScript);
      this.paramCount.set(res.params.length);
      this.repoClassName.set(res.repositoryClassName || 'StoredProcRepository');
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Unable to parse stored procedure');
      this.csharpCode.set('');
      this.execScript.set('');
      this.paramCount.set(0);
    }
  }
}
