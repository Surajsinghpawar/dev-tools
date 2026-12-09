import { ChangeDetectionStrategy, Component, computed, input, model } from '@angular/core';
import { ALL_SQL_DIALECT_IDS, SQL_DIALECT_MAP, SqlDialect, SqlDialectMeta } from './sql-dialect.registry';

@Component({
  selector: 'app-sql-dialect-selector',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="sql-dialect-wrap">
      @if (label()) {
        <span class="sql-dialect-lbl">{{ label() }}</span>
      }
      <div class="seg-group" role="radiogroup" [attr.aria-label]="ariaLabel()">
        @for (d of options(); track d.id) {
          <button
            type="button"
            role="radio"
            class="seg-btn"
            [class.active]="dialect() === d.id"
            [attr.aria-checked]="dialect() === d.id"
            [attr.title]="d.label + ' (' + d.dotnetProvider + ' · ' + d.quoteOpen + 'ident' + d.quoteClose + ' · ' + d.paramPrefix + ')'"
            (click)="selectDialect(d.id)">
            {{ d.label }}
          </button>
        }
      </div>
      @if (showProviderBadge()) {
        <span class="sql-provider-chip" [title]="'Recommended .NET provider & param syntax for ' + activeMeta().label">
          {{ activeMeta().dotnetProvider }}
        </span>
      }
    </div>
  `,
  styles: [`
    :host { display: inline-flex; align-items: center; max-width: 100%; }
    .sql-dialect-wrap {
      display: inline-flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 6px;
      max-width: 100%;
    }
    .sql-dialect-lbl {
      font-size: var(--dt-font-xs);
      font-weight: 700;
      color: var(--dt-text-muted);
      white-space: nowrap;
    }
    .sql-provider-chip {
      padding: 2px 8px;
      border-radius: var(--dt-radius-pill);
      border: 1px solid var(--dt-border);
      background: var(--dt-surface-2);
      color: var(--dt-text-muted);
      font-family: var(--dt-code-font);
      font-size: var(--dt-font-xs);
      font-weight: 500;
      white-space: nowrap;
    }
  `],
})
export class SqlDialectSelectorComponent {
  readonly dialect = model<SqlDialect>('tsql');
  readonly label = input<string>('Dialect');
  readonly ariaLabel = input<string>('Target SQL dialect');
  readonly dialects = input<readonly SqlDialect[]>(ALL_SQL_DIALECT_IDS);
  readonly showProviderBadge = input<boolean>(false);

  readonly options = computed<SqlDialectMeta[]>(() =>
    this.dialects().map(id => SQL_DIALECT_MAP[id]).filter(Boolean)
  );

  readonly activeMeta = computed<SqlDialectMeta>(() =>
    SQL_DIALECT_MAP[this.dialect()] ?? SQL_DIALECT_MAP.tsql
  );

  selectDialect(id: SqlDialect): void {
    this.dialect.set(id);
  }
}
