import { ChangeDetectionStrategy, Component, computed, inject, input, model, signal } from '@angular/core';
import { StackPreferencesService } from '../shared/stack-preferences';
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
      @if (options().length === 1) {
        <span
          class="sql-single-chip"
          [attr.title]="options()[0].label + ' (' + options()[0].dotnetProvider + ' · ' + options()[0].quoteOpen + 'ident' + options()[0].quoteClose + ' · ' + options()[0].paramPrefix + ')'">
          {{ options()[0].label }}
        </span>
      } @else {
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
      }
      @if (currentOutsideStack()) {
        <span class="sql-hint-chip" title="Current dialect is outside your saved stack preference">outside stack</span>
      }
      @if (autoShowAllForMulti()) {
        <span class="sql-hint-chip" title="All dialects are shown because this converter needs two engines">All shown</span>
      } @else if (canToggleExpand()) {
        <button
          type="button"
          class="sql-expand-btn"
          [attr.aria-expanded]="expanded()"
          [title]="expanded() ? 'Show only dialects in your stack' : 'Temporarily show all dialects'"
          (click)="expanded.set(!expanded())">
          {{ expanded() ? 'Stack only' : '+ All (' + dialects().length + ')' }}
        </button>
      }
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
    .sql-single-chip {
      display: inline-flex;
      align-items: center;
      min-height: var(--dt-ctrl-h-sm, 28px);
      padding: 0 10px;
      border-radius: var(--dt-radius-pill);
      border: 1px solid var(--dt-accent-border);
      background: var(--dt-accent-soft);
      color: var(--dt-accent-text);
      font-size: var(--dt-font-xs);
      font-weight: 650;
      white-space: nowrap;
    }
    .sql-expand-btn {
      display: inline-flex;
      align-items: center;
      min-height: var(--dt-ctrl-h-sm, 28px);
      padding: 0 9px;
      border-radius: var(--dt-radius-pill);
      border: 1px dashed var(--dt-border-strong);
      background: transparent;
      color: var(--dt-text-muted);
      font-family: var(--dt-font);
      font-size: var(--dt-font-xs);
      font-weight: 600;
      cursor: pointer;
      white-space: nowrap;
      &:hover {
        border-color: var(--dt-accent);
        color: var(--dt-accent-text);
      }
    }
    .sql-hint-chip {
      padding: 2px 7px;
      border-radius: var(--dt-radius-pill);
      border: 1px solid var(--dt-border);
      background: var(--dt-surface-2);
      color: var(--dt-text-muted);
      font-size: var(--dt-font-xs);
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
  private readonly stackPrefs = inject(StackPreferencesService);

  readonly dialect = model<SqlDialect>('tsql');
  readonly label = input<string>('Dialect');
  readonly ariaLabel = input<string>('Target SQL dialect');
  readonly dialects = input<readonly SqlDialect[]>(ALL_SQL_DIALECT_IDS);
  readonly showProviderBadge = input<boolean>(false);
  readonly requireMultiple = input<boolean>(false);
  readonly allowExpand = input<boolean>(true);

  readonly expanded = signal(false);

  private readonly allowedIds = computed<readonly SqlDialect[]>(() => {
    const all = this.dialects();
    const filtered = this.stackPrefs.filterDialects(all);
    return filtered.length > 0 ? filtered : all;
  });

  readonly autoShowAllForMulti = computed<boolean>(() =>
    this.requireMultiple() && this.allowedIds().length < 2 && this.dialects().length >= 2
  );

  readonly isFiltered = computed<boolean>(() =>
    this.allowedIds().length < this.dialects().length && !this.autoShowAllForMulti()
  );

  readonly canToggleExpand = computed<boolean>(() =>
    this.allowExpand() && this.isFiltered() && this.stackPrefs.optionFilterMode() === 'soft'
  );

  readonly currentOutsideStack = computed<boolean>(() =>
    this.isFiltered() && !this.allowedIds().includes(this.dialect())
  );

  readonly options = computed<SqlDialectMeta[]>(() => {
    const all = this.dialects();
    const list = !this.isFiltered() || this.expanded()
      ? all
      : all.filter(id => this.allowedIds().includes(id) || id === this.dialect());
    return list.map(id => SQL_DIALECT_MAP[id]).filter(Boolean);
  });

  readonly activeMeta = computed<SqlDialectMeta>(() =>
    SQL_DIALECT_MAP[this.dialect()] ?? SQL_DIALECT_MAP.tsql
  );

  selectDialect(id: SqlDialect): void {
    this.dialect.set(id);
  }
}
