import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { shouldAutoLoadExample } from '../shared/app-preferences';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';

const SAMPLE_XML = `<?xml version="1.0" encoding="UTF-8"?>
<catalog>
  <book id="bk101" category="dotnet">
    <title>C# In Depth</title>
    <author>Jon Skeet</author>
    <price currency="USD">44.99</price>
  </book>
  <book id="bk102" category="angular">
    <title>Modern Angular</title>
    <author>Alex</author>
    <price currency="USD">39.50</price>
  </book>
</catalog>`;

export interface XPathMatchItem {
  index: number;
  nodeName: string;
  text: string;
  xml: string;
}

export function evaluateXPathQuery(rawXml: string, expr: string): {
  matches: XPathMatchItem[];
  scalarResult: string;
  error: string;
} {
  if (!rawXml.trim() || !expr.trim()) return { matches: [], scalarResult: '', error: '' };
  if (typeof DOMParser === 'undefined') return { matches: [], scalarResult: '', error: 'DOMParser unavailable.' };

  const doc = new DOMParser().parseFromString(rawXml, 'application/xml');
  const parseErr = doc.querySelector('parsererror');
  if (parseErr) return { matches: [], scalarResult: '', error: 'Invalid XML input.' };

  try {
    const res = doc.evaluate(expr, doc, null, 0 /* ANY_TYPE */, null);
    if (res.resultType === 1 /* NUMBER_TYPE */) {
      return { matches: [], scalarResult: String(res.numberValue), error: '' };
    }
    if (res.resultType === 2 /* STRING_TYPE */) {
      return { matches: [], scalarResult: res.stringValue, error: '' };
    }
    if (res.resultType === 3 /* BOOLEAN_TYPE */) {
      return { matches: [], scalarResult: String(res.booleanValue), error: '' };
    }
    const matches: XPathMatchItem[] = [];
    const ser = typeof XMLSerializer !== 'undefined' ? new XMLSerializer() : null;
    let node: Node | null;
    let idx = 1;
    while ((node = res.iterateNext()) && idx <= 200) {
      matches.push({
        index: idx++,
        nodeName: node.nodeName,
        text: (node.textContent ?? '').trim(),
        xml: node.nodeType === 1 && ser ? ser.serializeToString(node) : String(node.nodeValue ?? node.textContent ?? ''),
      });
    }
    return { matches, scalarResult: '', error: '' };
  } catch (e: unknown) {
    return { matches: [], scalarResult: '', error: e instanceof Error ? e.message : 'Invalid XPath 1.0 expression' };
  }
}

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-xpath-tester',
  standalone: true,
  imports: [MatIconModule, SyntaxHighlightPipe, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="xpath-tester" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <label class="field-label" style="flex:1; min-width:240px;">
          <span>XPath 1.0</span>
          <input type="text" class="text-input" style="width:100%;" [value]="xpath()" (input)="xpath.set($any($event.target).value)" placeholder="//book[@category='dotnet']/title" />
        </label>
        <div class="seg-group" role="group" aria-label="XPath presets">
          <button type="button" class="seg-btn" (click)="xpath.set('//book/title/text()')">All Titles</button>
          <button type="button" class="seg-btn" (click)="xpath.set('//book[price > 40]')">Price &gt; 40</button>
          <button type="button" class="seg-btn" (click)="xpath.set('count(//book)')">Count</button>
        </div>
      </ng-container>

      <div class="io-row">
        <app-editor-panel
          title="XML Document Input"
          mode="input"
          [text]="xml()"
          [hasContent]="!!xml()"
          [error]="evalRes().error"
          [valid]="!!xml().trim() && !evalRes().error"
          validLabel="Valid XML"
          emptyHint="Paste XML document"
          accept=".xml,.svg,.txt"
          [showPaste]="true"
          [showUpload]="true"
          [showClear]="true"
          [showExample]="true"
          (pasteText)="xml.set($event)"
          (fileLoad)="xml.set($event.content)"
          (clearClick)="xml.set('')"
          (exampleClick)="loadSample()">
          <textarea class="text-area" spellcheck="false" autocomplete="off" [value]="xml()" (input)="xml.set($any($event.target).value)" placeholder="Paste XML document here..."></textarea>
        </app-editor-panel>

        <app-editor-panel
          title="XPath Match Results"
          mode="output"
          [text]="outputJson()"
          [hasContent]="!!outputJson()"
          [valid]="!evalRes().error && !!outputJson()"
          [validLabel]="evalRes().matches.length ? evalRes().matches.length + ' matches' : 'Result'"
          emptyHint="Matches appear here"
          [showOutputActions]="!!outputJson()"
          [outputPayload]="outputJson()"
          downloadFilename="xpath-results.json"
          shareTool="xpath-tester"
          [shareState]="{ xml: xml(), xpath: xpath() }">
          @if (outputJson()) {
            <pre>@for (part of outputJson() | syntaxHighlight:'json'; track $index) {<span [class]="'json-' + part.type">{{ part.text }}</span>}</pre>
          } @else {
            <div class="dt-empty-state">
              <mat-icon>troubleshoot</mat-icon>
              <span>Paste XML on the left and enter an XPath expression above.</span>
            </div>
          }
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class XPathTesterTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly xml = signal('');
  readonly xpath = signal('//book[@category="dotnet"]/title');
  readonly evalRes = computed(() => evaluateXPathQuery(this.xml(), this.xpath()));
  readonly outputJson = computed(() => {
    const r = this.evalRes();
    if (r.error) return '';
    if (r.scalarResult) return JSON.stringify({ result: r.scalarResult }, null, 2);
    if (!r.matches.length && !this.xml().trim()) return '';
    return JSON.stringify(r.matches, null, 2);
  });

  ngOnInit(): void {
    const handed = this.handoff.consume('xpath-tester');
    if (handed !== null) {
      this.xml.set(handed);
      return;
    }
    const shared = readShareState<{ xml?: string; xpath?: string }>();
    if (typeof shared?.xpath === 'string') this.xpath.set(shared.xpath);
    if (typeof shared?.xml === 'string') {
      this.xml.set(shared.xml);
      return;
    }
    if (shouldAutoLoadExample('xpath-tester')) this.loadSample();
  }

  loadSample(): void {
    this.xml.set(SAMPLE_XML);
  }
}
