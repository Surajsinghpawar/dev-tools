import { Component, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { buildSqlInClause, InOutputMode, InValueMode } from '../sql-tools.util';

@Component({
  selector: 'app-sql-in',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  standalone: true,
  templateUrl: './sql-in.html',
  styleUrl: './sql-in.scss'
})
export class SqlInBuilder {
  readonly input = signal('');
  readonly valueMode = signal<InValueMode>('auto');
  readonly outputMode = signal<InOutputMode>('in');
  readonly multiline = signal(false);
  readonly deduplicate = signal(true);
  readonly columnName = signal('');
  readonly chunkSize = signal(0);

  readonly output = signal('');
  readonly stats = signal({ totalParsed: 0, uniqueCount: 0, duplicatesRemoved: 0, chunkCount: 0 });
  readonly error = signal('');
  readonly copied = signal(false);

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.build();
  }

  onColumnInput(e: Event): void {
    this.columnName.set((e.target as HTMLInputElement).value);
    this.build();
  }

  setValueMode(mode: InValueMode): void {
    this.valueMode.set(mode);
    this.build();
  }

  setOutputMode(mode: InOutputMode): void {
    this.outputMode.set(mode);
    this.build();
  }

  setChunkSize(e: Event): void {
    const val = Math.max(0, Number((e.target as HTMLInputElement).value) || 0);
    this.chunkSize.set(val);
    this.build();
  }

  toggleMultiline(): void {
    this.multiline.set(!this.multiline());
    this.build();
  }

  toggleDeduplicate(): void {
    this.deduplicate.set(!this.deduplicate());
    this.build();
  }

  loadExample(): void {
    this.columnName.set('user_id');
    this.input.set('usr_101\nusr_102\nusr_101\nusr_103, usr_104\n"usr_105"');
    this.build();
  }

  clear(): void {
    this.input.set('');
    this.columnName.set('');
    this.output.set('');
    this.error.set('');
    this.stats.set({ totalParsed: 0, uniqueCount: 0, duplicatesRemoved: 0, chunkCount: 0 });
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  download(): void {
    if (this.output()) downloadTextFile('in-clause.sql', this.output(), 'application/sql');
  }

  private build(): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      this.stats.set({ totalParsed: 0, uniqueCount: 0, duplicatesRemoved: 0, chunkCount: 0 });
      return;
    }
    try {
      const res = buildSqlInClause(raw, {
        valueMode: this.valueMode(),
        outputMode: this.outputMode(),
        multiline: this.multiline(),
        deduplicate: this.deduplicate(),
        columnName: this.columnName(),
        chunkSize: this.chunkSize(),
      });
      this.output.set(res.sql);
      this.stats.set({
        totalParsed: res.totalParsed,
        uniqueCount: res.uniqueCount,
        duplicatesRemoved: res.duplicatesRemoved,
        chunkCount: res.chunkCount,
      });
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Build error');
      this.output.set('');
    }
  }
}
