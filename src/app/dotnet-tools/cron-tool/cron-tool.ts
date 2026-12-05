import { Component, computed, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../../shared/clipboard';
import { buildShareUrl, readShareState } from '../../shared/tool-handoff';
import { SyntaxHighlightPipe } from '../../syntax-highlight/syntax-highlight.pipe';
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
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  standalone: true,
  templateUrl: './cron-tool.html',
  styleUrl: './cron-tool.scss'
})
export class CronTool implements OnInit {
  readonly expression = signal('0 */15 * * 1-5');
  readonly copied = signal(false);
  readonly copiedRuns = signal(false);
  readonly copiedCsharp = signal(false);
  readonly shared = signal(false);
  readonly presets = PRESETS;

  readonly secondOpts = ['*', '0', '*/10', '*/15', '*/30'];
  readonly minuteOpts = ['*', '0', '*/5', '*/10', '*/15', '*/30', '30'];
  readonly hourOpts = ['*', '0', '*/2', '*/4', '8', '9', '12', '18'];
  readonly domOpts = ['*', '1', '15', '1-5'];
  readonly monthOpts = ['*', '1', '*/3', '1,7'];
  readonly dowOpts = ['*', '1-5', 'MON-FRI', '0', '1', '0,6'];

  readonly fieldParts = computed(() => {
    const tokens = this.expression().trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 6) {
      return { six: true, sec: tokens[0], min: tokens[1], hour: tokens[2], dom: tokens[3], mon: tokens[4], dow: tokens[5] };
    }
    if (tokens.length === 5) {
      return { six: false, sec: '0', min: tokens[0], hour: tokens[1], dom: tokens[2], mon: tokens[3], dow: tokens[4] };
    }
    return { six: false, sec: '0', min: '*', hour: '*', dom: '*', mon: '*', dow: '*' };
  });

  readonly csharpSnippet = computed(() => {
    const expr = this.expression().trim();
    if (!expr) return '';
    const ncrontab = this.fieldParts().six ? expr : `0 ${expr}`;
    return `// Azure Functions TimerTrigger (6-field NCrontab)\n[Function("ScheduledJob")]\npublic async Task Run([TimerTrigger("${ncrontab}")] TimerInfo timer)\n{\n    await Task.CompletedTask;\n}\n\n// Hangfire RecurringJob\nRecurringJob.AddOrUpdate("scheduled-job", () => job.ExecuteAsync(), "${expr}");`;
  });

  ngOnInit(): void {
    const state = readShareState<{ expr?: string }>();
    if (state?.expr) this.expression.set(state.expr);
  }

  toggleSixField(): void {
    const p = this.fieldParts();
    this.expression.set(p.six
      ? `${p.min} ${p.hour} ${p.dom} ${p.mon} ${p.dow}`
      : `${p.sec} ${p.min} ${p.hour} ${p.dom} ${p.mon} ${p.dow}`);
  }

  updateBuilderField(slot: 'sec' | 'min' | 'hour' | 'dom' | 'mon' | 'dow', e: Event): void {
    const val = (e.target as HTMLSelectElement).value;
    const p = { ...this.fieldParts(), [slot]: val };
    this.expression.set(p.six
      ? `${p.sec} ${p.min} ${p.hour} ${p.dom} ${p.mon} ${p.dow}`
      : `${p.min} ${p.hour} ${p.dom} ${p.mon} ${p.dow}`);
  }

  async share(): Promise<void> {
    const expr = this.expression().trim();
    if (!expr) return;
    if (await copyToClipboard(buildShareUrl('cron', { expr }))) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
    }
  }

  async copyCsharp(): Promise<void> {
    if (await copyToClipboard(this.csharpSnippet())) {
      this.copiedCsharp.set(true);
      setTimeout(() => this.copiedCsharp.set(false), 1800);
    }
  }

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

  clear(): void {
    this.expression.set('');
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.expression().trim())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 1800);
    }
  }

  async copyRuns(): Promise<void> {
    const runs = this.parsedState().result?.nextRuns;
    if (!runs?.length) return;
    const text = runs.map((r, i) => `${i + 1}. ${r.utc}  (${r.local})`).join('\n');
    if (await copyToClipboard(text)) {
      this.copiedRuns.set(true);
      setTimeout(() => this.copiedRuns.set(false), 1800);
    }
  }
}
