import { Component, computed, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../../shared/clipboard';
import { parseCronExpression } from './cron.util';

const PRESETS = [
  { label: 'Every 5 min (5-field)', expr: '*/5 * * * *' },
  { label: 'Every 30 sec (.NET 6-field)', expr: '*/30 * * * * *' },
  { label: 'Weekdays 9:30 AM', expr: '30 9 * * 1-5' },
  { label: '.NET Daily Midnight', expr: '0 0 0 * * *' },
  { label: 'Every Monday 8 AM', expr: '0 8 * * MON' },
  { label: '1st of Month', expr: '0 0 1 * *' },
];

@Component({
  selector: 'app-cron-tool',
  imports: [MatCardModule, MatIconModule],
  standalone: true,
  templateUrl: './cron-tool.html',
  styleUrl: './cron-tool.scss'
})
export class CronTool {
  readonly expression = signal('0 */15 * * 1-5');
  readonly copied = signal(false);
  readonly presets = PRESETS;

  readonly parsedState = computed(() => {
    const raw = this.expression().trim();
    if (!raw) return { result: null, error: '' };
    try {
      return { result: parseCronExpression(raw, new Date(), 8), error: '' };
    } catch (e: unknown) {
      return { result: null, error: e instanceof Error ? e.message : 'Invalid CRON expression' };
    }
  });

  onInput(e: Event): void {
    this.expression.set((e.target as HTMLInputElement).value);
  }

  applyPreset(expr: string): void {
    this.expression.set(expr);
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.expression().trim())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }
}
