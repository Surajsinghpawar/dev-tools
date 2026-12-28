import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EditorPanelComponent } from '../shared/editor-panel';
import { ToolShellComponent } from '../shared/tool-shell';
import { ChmodState, chmodToOctal, chmodToSymbolic, parseChmodOctal } from './chmod.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-chmod',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="chmod" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="applyOctal('0755')">0755 Exec</button>
        <button type="button" class="dt-btn-secondary" (click)="applyOctal('0644')">0644 File</button>
        <button type="button" class="dt-btn-secondary" (click)="applyOctal('0600')">0600 SSH Key</button>
      </div>

      <ng-container toolOptions>
        <label class="field-label">
          <span>Octal Mode</span>
          <input type="text" class="text-input" style="width:92px;" [value]="octalInput()" (input)="onOctalInput($any($event.target).value)" />
        </label>
        <label class="dt-toggle"><input type="checkbox" [checked]="isDirectory()" (change)="isDirectory.set(!isDirectory())" /><span class="dt-toggle-track"></span><span class="dt-toggle-label">Directory (d)</span></label>
        <label class="dt-toggle"><input type="checkbox" [checked]="state().setuid" (change)="toggleSpecial('setuid')" /><span class="dt-toggle-track"></span><span class="dt-toggle-label">setuid (4)</span></label>
        <label class="dt-toggle"><input type="checkbox" [checked]="state().setgid" (change)="toggleSpecial('setgid')" /><span class="dt-toggle-track"></span><span class="dt-toggle-label">setgid (2)</span></label>
        <label class="dt-toggle"><input type="checkbox" [checked]="state().sticky" (change)="toggleSpecial('sticky')" /><span class="dt-toggle-track"></span><span class="dt-toggle-label">sticky (1)</span></label>
      </ng-container>

      <div class="dt-workspace-grid">
        <div class="card" style="padding:14px; border:1px solid var(--dt-border); border-radius:var(--dt-radius-card); background:var(--dt-surface);">
          <table style="width:100%; border-collapse:collapse; font-size:var(--dt-font-sm);">
            <thead>
              <tr style="border-bottom:1px solid var(--dt-border); text-align:left;">
                <th style="padding:8px;">Scope</th>
                <th style="padding:8px;">Read (4)</th>
                <th style="padding:8px;">Write (2)</th>
                <th style="padding:8px;">Execute (1)</th>
              </tr>
            </thead>
            <tbody>
              @for (scope of scopes; track scope) {
                <tr style="border-bottom:1px solid var(--dt-border);">
                  <td style="padding:8px; font-weight:700; text-transform:capitalize;">{{ scope }}</td>
                  @for (perm of perms; track perm) {
                    <td style="padding:8px;">
                      <label class="dt-toggle">
                        <input
                          type="checkbox"
                          [checked]="state()[scope][perm]"
                          [attr.aria-label]="scope + ' ' + (perm === 'r' ? 'read' : perm === 'w' ? 'write' : 'execute')"
                          (change)="toggleBit(scope, perm)" />
                        <span class="dt-toggle-track"></span>
                      </label>
                    </td>
                  }
                </tr>
              }
            </tbody>
          </table>
        </div>

        <app-editor-panel
          title="Octal, Symbolic & Command Output"
          mode="output"
          [text]="summary()"
          [hasContent]="true"
          [valid]="true"
          [validLabel]="symbolic()"
          [showOutputActions]="true"
          [outputPayload]="summary()"
          downloadFilename="chmod.sh"
          shareTool="chmod"
          [shareState]="{ octal: octal() }">
          <pre class="code-output">{{ summary() }}</pre>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class ChmodTool {
  readonly scopes: Array<'owner' | 'group' | 'other'> = ['owner', 'group', 'other'];
  readonly perms: Array<'r' | 'w' | 'x'> = ['r', 'w', 'x'];
  readonly isDirectory = signal(false);
  readonly state = signal<ChmodState>(parseChmodOctal('0755')!);
  readonly octalInput = signal('0755');

  readonly octal = computed(() => chmodToOctal(this.state()));
  readonly symbolic = computed(() => chmodToSymbolic(this.state(), this.isDirectory()));
  readonly summary = computed(() => {
    const o = this.octal();
    const sym = this.symbolic();
    const shortOct = o.startsWith('0') ? o.slice(1) : o;
    const umaskVal = (0o777 - parseInt(shortOct.slice(-3), 8)).toString(8).padStart(3, '0');
    return [
      `Octal:    ${o} (${shortOct})`,
      `Symbolic: ${sym}`,
      `umask eq: 0${umaskVal} (for 0777 base)`,
      '',
      `chmod ${shortOct} app.sh`,
    ].join('\n');
  });

  toggleBit(scope: 'owner' | 'group' | 'other', perm: 'r' | 'w' | 'x'): void {
    const cur = this.state();
    const next: ChmodState = {
      ...cur,
      [scope]: { ...cur[scope], [perm]: !cur[scope][perm] },
    };
    this.state.set(next);
    this.octalInput.set(chmodToOctal(next));
  }

  toggleSpecial(bit: 'setuid' | 'setgid' | 'sticky'): void {
    const cur = this.state();
    const next = { ...cur, [bit]: !cur[bit] };
    this.state.set(next);
    this.octalInput.set(chmodToOctal(next));
  }

  onOctalInput(raw: string): void {
    this.octalInput.set(raw);
    const parsed = parseChmodOctal(raw);
    if (parsed) this.state.set(parsed);
  }

  applyOctal(oct: string): void {
    const parsed = parseChmodOctal(oct);
    if (parsed) {
      this.state.set(parsed);
      this.octalInput.set(oct);
    }
  }
}
