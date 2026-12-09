import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { OutputActionsComponent } from '../../shared/output-actions';
import { buildShareUrl, HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { ToolShellComponent } from '../../shared/tool-shell';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../../syntax-highlight/syntax-highlight.pipe';
import { parseCronExpression } from './cron.util';

type CronSnippetTab = 'csharp' | 'spring' | 'k8s' | 'crontab';

const PRESETS = [
  { label: 'Every 5 min (5-field)', expr: '*/5 * * * *' },
  { label: 'Every 30 sec (6-field)', expr: '*/30 * * * * *' },
  { label: 'Spring @Scheduled 9 AM Mon–Fri', expr: '0 0 9 * * MON-FRI' },
  { label: 'Weekdays 9:30 AM', expr: '30 9 * * 1-5' },
  { label: '.NET Daily Midnight', expr: '0 0 0 * * *' },
  { label: 'Spring @hourly', expr: '@hourly' },
];

@Component({
  selector: 'app-cron-tool',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe, OutputActionsComponent, ToolShellComponent],
  standalone: true,
  templateUrl: './cron-tool.html',
  styleUrl: './cron-tool.scss'
})
export class CronTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService, { optional: true });

  readonly sendTargets: HandoffTarget[] = [
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly expression = signal('0 */15 * * 1-5');
  readonly copied = signal(false);
  readonly copiedRuns = signal(false);
  readonly snippetTab = signal<CronSnippetTab>('csharp');
  readonly runCount = signal(8);
  readonly timeZone = signal('UTC');
  readonly shared = signal(false);
  readonly presets = PRESETS;

  readonly runCountOptions = [5, 8, 15, 25];
  readonly timeZones = [
    { value: 'UTC', label: 'UTC' },
    { value: 'local', label: 'Local Time' },
    { value: 'America/New_York', label: 'America/New_York' },
    { value: 'Europe/London', label: 'Europe/London' },
    { value: 'Asia/Kolkata', label: 'Asia/Kolkata' },
    { value: 'Asia/Tokyo', label: 'Asia/Tokyo' },
  ];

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
    const ncrontab = expr.startsWith('@') || this.fieldParts().six ? expr : `0 ${expr}`;
    return `// Azure Functions TimerTrigger (6-field NCrontab)\n[Function("ScheduledJob")]\npublic async Task Run([TimerTrigger("${ncrontab}")] TimerInfo timer)\n{\n    await Task.CompletedTask;\n}\n\n// Hangfire RecurringJob\nRecurringJob.AddOrUpdate("scheduled-job", () => job.ExecuteAsync(), "${expr}");`;
  });

  readonly springSnippet = computed(() => {
    const expr = this.expression().trim();
    if (!expr) return '';
    const springCron = expr.startsWith('@') || this.fieldParts().six ? expr : `0 ${expr}`;
    const tz = this.timeZone() === 'local' ? 'UTC' : this.timeZone();
    return `// Spring Boot @Scheduled (6-field cron or macro)\nimport org.springframework.scheduling.annotation.Scheduled;\nimport org.springframework.stereotype.Component;\n\n@Component\npublic class ScheduledTasks {\n\n    @Scheduled(cron = "${springCron}", zone = "${tz}")\n    public void runScheduledJob() {\n        // executed on schedule\n    }\n}`;
  });

  readonly k8sSnippet = computed(() => {
    const expr = this.expression().trim();
    if (!expr) return '';
    const p = this.fieldParts();
    const fiveField = expr.startsWith('@') ? expr : `${p.min} ${p.hour} ${p.dom} ${p.mon} ${p.dow}`;
    const tz = this.timeZone() === 'local' ? 'UTC' : this.timeZone();
    return `apiVersion: batch/v1\nkind: CronJob\nmetadata:\n  name: scheduled-job\nspec:\n  schedule: "${fiveField}"\n  timeZone: "${tz}"\n  concurrencyPolicy: Forbid\n  jobTemplate:\n    spec:\n      template:\n        spec:\n          restartPolicy: OnFailure\n          containers:\n            - name: runner\n              image: ghcr.io/org/job:latest`;
  });

  readonly crontabSnippet = computed(() => {
    const expr = this.expression().trim();
    if (!expr) return '';
    const p = this.fieldParts();
    const fiveField = expr.startsWith('@') ? expr : `${p.min} ${p.hour} ${p.dom} ${p.mon} ${p.dow}`;
    const tz = this.timeZone() === 'local' ? '' : `CRON_TZ=${this.timeZone()}\n`;
    return `${tz}${fiveField} /usr/local/bin/run-job.sh >> /var/log/cron.log 2>&1`;
  });

  readonly activeSnippet = computed(() => {
    switch (this.snippetTab()) {
      case 'spring': return this.springSnippet();
      case 'k8s': return this.k8sSnippet();
      case 'crontab': return this.crontabSnippet();
      default: return this.csharpSnippet();
    }
  });

  readonly snippetSyntax = computed<SyntaxLanguage>(() => {
    switch (this.snippetTab()) {
      case 'spring': return 'java';
      case 'k8s': return 'yaml';
      case 'crontab': return 'properties';
      default: return 'csharp';
    }
  });

  readonly runsPayload = computed(() => {
    const runs = this.parsedState().result?.nextRuns;
    if (!runs?.length) return '';
    return runs.map((r, i) => `${i + 1}. ${r.utc}  (${this.formatRunInZone(r.utc, r.local)})`).join('\n');
  });

  readonly snippetFilename = computed(() => {
    switch (this.snippetTab()) {
      case 'spring': return 'ScheduledTasks.java';
      case 'k8s': return 'cronjob.yaml';
      case 'crontab': return 'crontab.txt';
      default: return 'ScheduledJob.cs';
    }
  });

  ngOnInit(): void {
    const incoming = this.handoff?.consume('cron');
    const state = readShareState<{ expr?: string; snippetTab?: CronSnippetTab; runCount?: number; timeZone?: string }>();
    if (state?.snippetTab) this.snippetTab.set(state.snippetTab);
    if (state?.runCount) this.runCount.set(state.runCount);
    if (state?.timeZone) this.timeZone.set(state.timeZone);
    if (incoming) this.expression.set(incoming.trim());
    else if (state?.expr) this.expression.set(state.expr);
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
    const url = buildShareUrl('cron', {
      expr,
      snippetTab: this.snippetTab(),
      runCount: this.runCount(),
      timeZone: this.timeZone(),
    });
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 1800);
    }
  }

  onTimeZoneChange(e: Event): void {
    this.timeZone.set((e.target as HTMLSelectElement).value);
  }

  formatRunInZone(utcIso: string, fallbackLocal: string): string {
    const tz = this.timeZone();
    if (tz === 'local') return fallbackLocal;
    try {
      return new Intl.DateTimeFormat('en-US', {
        dateStyle: 'medium',
        timeStyle: 'medium',
        timeZone: tz,
      }).format(new Date(utcIso));
    } catch {
      return fallbackLocal;
    }
  }

  readonly parsedState = computed(() => {
    const raw = this.expression().trim();
    if (!raw) return { result: null, error: '' };
    try {
      return { result: parseCronExpression(raw, new Date(), this.runCount()), error: '' };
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

  loadExample(): void {
    this.expression.set('0 */15 * * 1-5');
  }

  clear(): void {
    this.expression.set('');
  }

  downloadExpression(): void {
    const expr = this.expression().trim();
    if (expr) downloadTextFile('schedule.cron', `${expr}\n`);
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
