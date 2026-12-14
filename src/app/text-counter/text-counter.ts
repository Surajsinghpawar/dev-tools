import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { analyzeTextMetrics } from './text-counter.util';

const SAMPLE_COUNTER_TEXT = `Clean architecture separates core domain logic from delivery frameworks such as ASP.NET Core or Angular.

When tools remain deterministic, typed, and 100% offline, developers verify payloads quickly without leaking production tokens or database schemas.`;

@Component({
  selector: 'app-text-counter',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="text-counter" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <label class="dt-toggle">
          <input type="checkbox" [checked]="excludeStopWords()" (change)="excludeStopWords.set(!excludeStopWords())" />
          <span class="dt-toggle-track"></span>
          <span class="dt-toggle-label">Ignore common stop words in frequency</span>
        </label>
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="Text Input"
          mode="input"
          [text]="text()"
          [hasContent]="!!text()"
          [valid]="!!text().trim()"
          [validLabel]="metrics().words + ' words'"
          emptyHint="Type or paste text to count words, chars, and bytes"
          accept=".txt,.md,.csv,.log,.json"
          [showPaste]="true"
          [showUpload]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="text.set($event)"
          (fileLoad)="text.set($event.content)"
          (clearClick)="text.set('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" [value]="text()" (input)="text.set($any($event.target).value)" placeholder="Paste or type text here..."></textarea>
        </app-editor-panel>

        <app-editor-panel
          title="Detailed Counts & Word Density"
          mode="output"
          [text]="summaryText()"
          [hasContent]="!!text()"
          [valid]="!!text()"
          validLabel="Measured"
          [showOutputActions]="!!text()"
          [outputPayload]="summaryText()"
          downloadFilename="text-stats.txt"
          shareTool="text-counter"
          [shareState]="{ text: text(), excludeStopWords: excludeStopWords() }">
          <div style="padding:12px 14px; display:flex; flex-direction:column; gap:12px;">
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(120px, 1fr)); gap:8px;">
              <div style="padding:8px 10px; border:1px solid var(--dt-border); border-radius:var(--dt-radius-sm); background:var(--dt-surface-2);">
                <div style="font-size:var(--dt-font-xs); color:var(--dt-text-muted);">Words</div>
                <strong style="font-size:16px;">{{ metrics().words }}</strong>
              </div>
              <div style="padding:8px 10px; border:1px solid var(--dt-border); border-radius:var(--dt-radius-sm); background:var(--dt-surface-2);">
                <div style="font-size:var(--dt-font-xs); color:var(--dt-text-muted);">Chars (No Spaces)</div>
                <strong style="font-size:16px;">{{ metrics().characters }} ({{ metrics().charactersNoSpaces }})</strong>
              </div>
              <div style="padding:8px 10px; border:1px solid var(--dt-border); border-radius:var(--dt-radius-sm); background:var(--dt-surface-2);">
                <div style="font-size:var(--dt-font-xs); color:var(--dt-text-muted);">Lines / Paragraphs</div>
                <strong style="font-size:16px;">{{ metrics().lines }} / {{ metrics().paragraphs }}</strong>
              </div>
              <div style="padding:8px 10px; border:1px solid var(--dt-border); border-radius:var(--dt-radius-sm); background:var(--dt-surface-2);">
                <div style="font-size:var(--dt-font-xs); color:var(--dt-text-muted);">Sentences / Read</div>
                <strong style="font-size:16px;">{{ metrics().sentences }} · {{ metrics().readingTimeLabel }}</strong>
              </div>
            </div>
            @if (metrics().topWords.length) {
              <div>
                <div style="font-size:var(--dt-font-xs); font-weight:700; color:var(--dt-text-muted); margin-bottom:6px;">TOP WORDS ({{ metrics().uniqueWords }} UNIQUE)</div>
                <div style="display:flex; flex-wrap:wrap; gap:6px;">
                  @for (tw of metrics().topWords; track tw.word) {
                    <span class="status-badge info">{{ tw.word }} ({{ tw.count }})</span>
                  }
                </div>
              </div>
            }
          </div>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class TextCounterTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly text = signal('');
  readonly excludeStopWords = signal(true);
  readonly metrics = computed(() => analyzeTextMetrics(this.text(), this.excludeStopWords()));
  readonly summaryText = computed(() => {
    const m = this.metrics();
    return [
      `Words: ${m.words} (${m.uniqueWords} unique)`,
      `Characters: ${m.characters} (without spaces: ${m.charactersNoSpaces})`,
      `Lines: ${m.lines} (${m.nonEmptyLines} non-empty)`,
      `Sentences: ${m.sentences}`,
      `Paragraphs: ${m.paragraphs}`,
      `UTF-8 Bytes: ${m.utf8Bytes}`,
      `Reading time (~225 wpm): ${m.readingTimeLabel}`,
      `Speaking time (~135 wpm): ${m.speakingTimeLabel}`,
      ...(m.topWords.length ? ['', 'Top words:', ...m.topWords.map(w => `  ${w.word}: ${w.count}`)] : []),
    ].join('\n');
  });

  ngOnInit(): void {
    const handed = this.handoff.consume('text-counter');
    if (handed !== null) {
      this.text.set(handed);
      return;
    }
    const shared = readShareState<{ text?: string; excludeStopWords?: boolean }>();
    if (typeof shared?.excludeStopWords === 'boolean') this.excludeStopWords.set(shared.excludeStopWords);
    if (typeof shared?.text === 'string') {
      this.text.set(shared.text);
      return;
    }
    if (shouldAutoLoadExample('text-counter')) this.loadSample();
  }

  loadSample(): void {
    this.text.set(SAMPLE_COUNTER_TEXT);
  }
}
