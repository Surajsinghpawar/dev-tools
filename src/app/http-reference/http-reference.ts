import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EditorPanelComponent } from '../shared/editor-panel';
import { ToolShellComponent } from '../shared/tool-shell';
import { HTTP_HEADERS_REF, HTTP_STATUS_CODES } from './http-reference.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-http-reference',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="http-reference" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="query.set('409')">
          <mat-icon>auto_fix_high</mat-icon> Load Sample Filter
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="HTTP reference tab">
          <button type="button" role="radio" [attr.aria-checked]="tab() === 'status'" class="seg-btn" [class.active]="tab() === 'status'" (click)="tab.set('status')">Status Codes</button>
          <button type="button" role="radio" [attr.aria-checked]="tab() === 'headers'" class="seg-btn" [class.active]="tab() === 'headers'" (click)="tab.set('headers')">HTTP Headers</button>
        </div>

        <input
          type="search"
          class="text-input"
          style="min-width:240px; max-width:100%; flex:1 1 240px;"
          [value]="query()"
          (input)="query.set($any($event.target).value)"
          placeholder="Search status (404, 422), header (ETag, CORS), or .NET constant..."
          aria-label="Search HTTP reference" />
      </ng-container>

      <div class="dt-workspace-grid">
        <div class="card" style="overflow:auto; border:1px solid var(--dt-border); border-radius:var(--dt-radius-card); background:var(--dt-surface);">
          @if (tab() === 'status') {
            <table style="width:100%; border-collapse:collapse; font-size:var(--dt-font-xs);">
              <thead>
                <tr style="background:var(--dt-surface-2); border-bottom:1px solid var(--dt-border); text-align:left;">
                  <th style="padding:8px 10px;">Code</th>
                  <th style="padding:8px 10px;">Name</th>
                  <th style="padding:8px 10px;">ASP.NET Constant</th>
                </tr>
              </thead>
              <tbody>
                @for (s of filteredStatuses(); track s.code) {
                  <tr (click)="selectStatus(s)" style="border-bottom:1px solid var(--dt-border); cursor:pointer;">
                    <td style="padding:8px 10px; font-weight:700; color:var(--dt-accent-text);">{{ s.code }}</td>
                    <td style="padding:8px 10px; font-weight:600;">{{ s.name }}</td>
                    <td style="padding:8px 10px; font-family:var(--dt-code-font);">{{ s.dotnetConst }}</td>
                  </tr>
                }
              </tbody>
            </table>
          } @else {
            <table style="width:100%; border-collapse:collapse; font-size:var(--dt-font-xs);">
              <thead>
                <tr style="background:var(--dt-surface-2); border-bottom:1px solid var(--dt-border); text-align:left;">
                  <th style="padding:8px 10px;">Header</th>
                  <th style="padding:8px 10px;">Scope</th>
                  <th style="padding:8px 10px;">Example</th>
                </tr>
              </thead>
              <tbody>
                @for (h of filteredHeaders(); track h.header) {
                  <tr (click)="selectHeader(h)" style="border-bottom:1px solid var(--dt-border); cursor:pointer;">
                    <td style="padding:8px 10px; font-weight:700; color:var(--dt-accent-text);">{{ h.header }}</td>
                    <td style="padding:8px 10px;">{{ h.direction }}</td>
                    <td style="padding:8px 10px; font-family:var(--dt-code-font);">{{ h.example }}</td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>

        <app-editor-panel
          title="Selected HTTP Snippet & Guidance"
          mode="output"
          [text]="selectedText()"
          [hasContent]="!!selectedText()"
          [valid]="true"
          validLabel="Reference"
          [showOutputActions]="!!selectedText()"
          [outputPayload]="selectedText()"
          downloadFilename="http-snippet.txt">
          <pre class="code-output">{{ selectedText() }}</pre>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class HttpReferenceTool {
  readonly tab = signal<'status' | 'headers'>('status');
  readonly query = signal('');
  readonly selectedText = signal('200 OK\n// StatusCodes.Status200OK\nStandard success response for GET, PUT, or synchronous POST actions.');

  readonly filteredStatuses = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return [...HTTP_STATUS_CODES];
    return HTTP_STATUS_CODES.filter(s =>
      String(s.code).includes(q) || s.name.toLowerCase().includes(q) || s.dotnetConst.toLowerCase().includes(q) || s.description.toLowerCase().includes(q)
    );
  });

  readonly filteredHeaders = computed(() => {
    const q = this.query().trim().toLowerCase();
    if (!q) return [...HTTP_HEADERS_REF];
    return HTTP_HEADERS_REF.filter(h =>
      h.header.toLowerCase().includes(q) || h.purpose.toLowerCase().includes(q) || h.example.toLowerCase().includes(q)
    );
  });

  selectStatus(s: (typeof HTTP_STATUS_CODES)[number]): void {
    this.selectedText.set(`${s.code} ${s.name}\n// ${s.dotnetConst}\n${s.description}`);
  }

  selectHeader(h: (typeof HTTP_HEADERS_REF)[number]): void {
    this.selectedText.set(`${h.header}: ${h.example}\n// ${h.purpose}`);
  }
}
