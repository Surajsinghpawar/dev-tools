import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe, SyntaxLanguage } from '../../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../../shared/clipboard';
import { downloadTextFile } from '../../shared/download';
import { ToolHandoffService } from '../../shared/tool-handoff';
import { LogToolMode, processLogOrString } from './log-unescape.util';

const SAMPLE_SERILOG = `{"Timestamp":"2026-02-01T14:22:09.104Z","Level":"Error","TraceId":"4bf92f3577b34da6","RenderedMessage":"Failed to process order #1042","Exception":"System.InvalidOperationException: Sequence contains no elements\\r\\n   at System.Linq.ThrowHelper.ThrowNoElementsException()\\r\\n   at MyApp.Orders.OrderService.CreateAsync(OrderDto dto) in C:\\\\src\\\\Orders\\\\OrderService.cs:line 84\\r\\n--- End of stack trace from previous location ---\\r\\n   at MyApp.Api.OrdersController.Post(OrderDto dto) in C:\\\\src\\\\Api\\\\OrdersController.cs:line 42"}`;

@Component({
  selector: 'app-log-unescape',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  standalone: true,
  templateUrl: './log-unescape.html',
  styleUrl: './log-unescape.scss'
})
export class LogUnescapeTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);

  ngOnInit(): void {
    const incoming = this.handoff.consume('log-unescape');
    if (incoming && !this.input()) {
      this.input.set(incoming);
      this.run();
    }
  }
  readonly mode = signal<LogToolMode>('unescape');
  readonly outputLang = computed<SyntaxLanguage>(() => {
    const m = this.mode();
    if (m === 'escape-json') return 'json';
    if (m === 'escape-csharp') return 'csharp';
    return 'stacktrace';
  });
  readonly input = signal('');
  readonly output = signal('');
  readonly frameCount = signal(0);
  readonly copied = signal(false);

  readonly modes: { value: LogToolMode; label: string }[] = [
    { value: 'unescape',      label: 'Unescape / Stack Trace' },
    { value: 'escape-json',   label: 'Escape as JSON String' },
    { value: 'escape-csharp', label: 'Escape as C# String' },
  ];

  onInput(e: Event): void {
    this.input.set((e.target as HTMLTextAreaElement).value);
    this.run();
  }

  setMode(mode: LogToolMode): void {
    this.mode.set(mode);
    this.run();
  }

  loadExample(): void {
    this.input.set(SAMPLE_SERILOG);
    this.run();
  }

  clear(): void {
    this.input.set('');
    this.output.set('');
    this.frameCount.set(0);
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
    const res = processLogOrString(this.input(), this.mode());
    this.output.set(res.output);
    this.frameCount.set(res.frameCount);
  }
}
