import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../../syntax-highlight/syntax-highlight.pipe';
import { shouldAutoLoadExample } from '../../shared/app-preferences';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { OutputCopyVariant } from '../../shared/output-actions';
import { ToolShellComponent } from '../../shared/tool-shell';
import { EditorPanelComponent } from '../../shared/editor-panel';
import { HandoffTarget, readShareState, ToolHandoffService } from '../../shared/tool-handoff';
import { LogToolMode, processLogOrString } from './log-unescape.util';

const SAMPLE_SERILOG = `{"Timestamp":"2026-02-01T14:22:09.104Z","Level":"Error","TraceId":"4bf92f3577b34da6","RenderedMessage":"Failed to process order #1042","Exception":"System.InvalidOperationException: Sequence contains no elements\\r\\n   at System.Linq.ThrowHelper.ThrowNoElementsException()\\r\\n   at MyApp.Orders.OrderService.CreateAsync(OrderDto dto) in C:\\\\src\\\\Orders\\\\OrderService.cs:line 84\\r\\n--- End of stack trace from previous location ---\\r\\n   at MyApp.Api.OrdersController.Post(OrderDto dto) in C:\\\\src\\\\Api\\\\OrdersController.cs:line 42"}`;

const SAMPLE_SPRING = `{"@timestamp":"2026-12-05T10:15:30.245Z","level":"ERROR","logger_name":"com.acme.orders.OrderController","traceId":"7a9c12e4b0194811","message":"Checkout failed for orderId=1042","stack_trace":"org.springframework.dao.DataIntegrityViolationException: could not execute statement\\n\\tat com.acme.orders.OrderRepository.save(OrderRepository.java:42)\\n\\tat org.springframework.aop.framework.ReflectiveMethodInvocation.proceed(ReflectiveMethodInvocation.java:184)\\n\\tat jdk.internal.reflect.GeneratedMethodAccessor42.invoke(Unknown Source)\\n\\tat org.apache.catalina.core.ApplicationFilterChain.doFilter(ApplicationFilterChain.java:162)\\n\\tat com.acme.orders.OrderController.checkout(OrderController.java:68)\\nCaused by: org.postgresql.util.PSQLException: ERROR: null value in column \\"customer_id\\"\\n\\tat org.postgresql.core.v3.QueryExecutorImpl.receiveErrorResponse(QueryExecutorImpl.java:2725)"}`;

@Component({
  selector: 'app-log-unescape',
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  standalone: true,
  templateUrl: './log-unescape.html',
  styleUrl: './log-unescape.scss'
})
export class LogUnescapeTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
    { path: 'text-format', label: 'Text Formatter', icon: 'format_list_bulleted' },
    { path: 'regex', label: 'Regex Tester', icon: 'search' },
  ];

  ngOnInit(): void {
    const incoming = this.handoff.consume('log-unescape');
    const sharedState = readShareState<{ mode?: LogToolMode; input?: string; collapseFramework?: boolean }>();
    if (sharedState?.mode) this.mode.set(sharedState.mode);
    if (sharedState?.collapseFramework !== undefined) this.collapseFramework.set(sharedState.collapseFramework);
    const initial = incoming ?? sharedState?.input ?? '';
    if (initial && !this.input()) {
      this.input.set(initial);
      this.run();
    } else if (!this.input() && shouldAutoLoadExample('log-unescape')) {
      this.loadExample('spring');
    }
  }
  readonly mode = signal<LogToolMode>('unescape');
  readonly collapseFramework = signal(false);
  readonly extractedFields = signal<Array<{ key: string; value: string }>>([]);
  readonly copiedField = signal('');
  readonly outputLang = computed<SyntaxLanguage>(() => {
    const m = this.mode();
    if (m === 'escape-json') return 'json';
    if (m === 'escape-csharp' || m === 'escape-csharp-verbatim' || m === 'escape-csharp-raw') return 'csharp';
    if (m === 'escape-java') return 'java';
    if (m === 'escape-sql') return 'sql';
    return 'stacktrace';
  });
  readonly input = signal('');
  readonly output = signal('');
  readonly frameCount = signal(0);
  readonly collapsedCount = signal(0);
  readonly copied = signal(false);

  readonly modes: { value: LogToolMode; label: string }[] = [
    { value: 'unescape',               label: 'Unescape / Log' },
    { value: 'escape-json',            label: 'JSON String' },
    { value: 'escape-csharp',          label: 'C# String' },
    { value: 'escape-csharp-verbatim', label: 'C# @"Verbatim"' },
    { value: 'escape-csharp-raw',      label: 'C# """Raw"""' },
    { value: 'escape-sql',             label: "SQL 'Literal'" },
    { value: 'escape-regex',           label: 'Regex Escape' },
    { value: 'escape-java',            label: 'Java String' },
  ];

  readonly extractedCopyVariants = computed<OutputCopyVariant[]>(() =>
    this.quickCopyFields().map(f => ({
      id: f.key.toLowerCase(),
      label: `Copy ${f.key}`,
      icon: f.key === 'TraceId' ? 'fingerprint' : 'error_outline',
      action: () => void this.copyExtractedField(f.key, f.value),
    }))
  );

  readonly logStatsLabel = computed(() => {
    const frames = this.frameCount();
    if (!frames) return '';
    const collapsed = this.collapsedCount();
    return collapsed > 0 ? `${frames} stack frames (${collapsed} collapsed)` : `${frames} stack frames`;
  });

  onPanelPaste(text: string): void {
    this.input.set(text);
    this.run();
  }

  onPanelFileLoad(payload: { filename: string; content: string }): void {
    this.onPanelPaste(payload.content);
  }

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.run();
  }

  setMode(mode: LogToolMode): void {
    this.mode.set(mode);
    this.run();
  }

  toggleCollapseFramework(): void {
    this.collapseFramework.update(v => !v);
    this.run();
  }

  loadExample(kind: 'serilog' | 'spring' = 'serilog'): void {
    this.input.set(kind === 'spring' ? SAMPLE_SPRING : SAMPLE_SERILOG);
    this.run();
  }

  clear(): void {
    this.input.set('');
    this.output.set('');
    this.frameCount.set(0);
    this.collapsedCount.set(0);
    this.extractedFields.set([]);
  }

  swap(): void {
    const out = this.output();
    if (!out) return;
    this.mode.set(this.mode() === 'unescape' ? 'escape-json' : 'unescape');
    this.input.set(out);
    this.run();
  }

  onFileSelected(e: Event): void {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        this.input.set(reader.result);
        this.run();
      }
    };
    reader.readAsText(file);
    input.value = '';
  }

  async copyExtractedField(key: string, value: string): Promise<void> {
    if (await copyToClipboard(value)) {
      this.copiedField.set(key);
      setTimeout(() => this.copiedField.set(''), 1600);
    }
  }

  quickCopyFields(): Array<{ key: string; value: string }> {
    return this.extractedFields().filter(f => f.key === 'TraceId' || f.key === 'Exception');
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  download(): void {
    if (this.output()) downloadTextFile('log-output.txt', this.output());
  }

  private run(): void {
    const res = processLogOrString(this.input(), this.mode(), {
      collapseFrameworkFrames: this.collapseFramework(),
    });
    this.output.set(res.output);
    this.frameCount.set(res.frameCount);
    this.collapsedCount.set(res.collapsedCount);
    this.extractedFields.set(res.extractedJsonFields);
  }
}
