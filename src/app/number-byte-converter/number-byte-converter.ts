import { ChangeDetectionStrategy, Component, computed, inject, OnInit, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EditorPanelComponent } from '../shared/editor-panel';
import { readShareState, ToolHandoffService } from '../shared/tool-handoff';
import { ToolShellComponent } from '../shared/tool-shell';
import {
  BYTE_UNITS,
  ByteUnitId,
  convertByteSizes,
  formatIntegerBases,
  NumberBaseId,
  parseBigIntInBase,
} from './number-byte-converter.util';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-number-byte-converter',
  standalone: true,
  imports: [MatIconModule, ToolShellComponent, EditorPanelComponent],
  template: `
    <app-tool-shell toolPath="number-byte-converter" [hasOptions]="true">
      <div shellHeaderActions class="dt-header-actions">
        <button type="button" class="dt-btn-secondary" (click)="loadSample()">
          <mat-icon>auto_fix_high</mat-icon> Load Sample
        </button>
      </div>

      <ng-container toolOptions>
        <div class="seg-group" role="radiogroup" aria-label="Input number base">
          @for (b of bases; track b.id) {
            <button type="button" role="radio" [attr.aria-checked]="base() === b.id" class="seg-btn" [class.active]="base() === b.id" (click)="base.set(b.id)">{{ b.label }}</button>
          }
        </div>
        <label class="field-label">
          <span>Integer</span>
          <input type="text" class="text-input" [value]="intInput()" (input)="intInput.set($any($event.target).value)" />
        </label>
        <label class="field-label">
          <span>Bytes Amount</span>
          <input type="number" min="0" step="any" class="text-input" style="width:110px;" [value]="byteAmount()" (input)="byteAmount.set($any($event.target).value)" />
        </label>
        <select class="text-input" [value]="byteUnit()" (change)="byteUnit.set($any($event.target).value)" aria-label="Byte unit">
          @for (u of units; track u) { <option [value]="u">{{ u }}</option> }
        </select>
      </ng-container>

      <div class="dt-workspace-grid">
        <app-editor-panel
          title="Number Base Conversions (2 / 8 / 10 / 16)"
          mode="output"
          [text]="baseOutput()"
          [hasContent]="!!baseOutput()"
          [error]="baseRes().error"
          [valid]="!baseRes().error"
          validLabel="Converted"
          [showOutputActions]="!!baseOutput()"
          [outputPayload]="baseOutput()"
          downloadFilename="number-bases.txt"
          shareTool="number-byte-converter"
          [shareState]="{ intInput: intInput(), base: base(), byteAmount: byteAmount(), byteUnit: byteUnit() }">
          <pre class="code-output">{{ baseOutput() || 'Enter a valid integer above.' }}</pre>
        </app-editor-panel>

        <app-editor-panel
          title="Binary & Decimal Byte Sizes (B – TiB / TB)"
          mode="output"
          [text]="byteOutput()"
          [hasContent]="!!byteOutput()"
          [error]="byteRes().error"
          [valid]="!byteRes().error"
          validLabel="SI + IEC"
          [showOutputActions]="!!byteOutput()"
          [outputPayload]="byteOutput()"
          downloadFilename="byte-sizes.txt">
          <pre class="code-output">{{ byteOutput() || 'Enter a non-negative byte size above.' }}</pre>
        </app-editor-panel>
      </div>
    </app-tool-shell>
  `,
})
export class NumberByteConverterTool implements OnInit {
  private readonly handoff = inject(ToolHandoffService);
  readonly bases: { id: NumberBaseId; label: string }[] = [
    { id: 10, label: 'Dec (10)' },
    { id: 16, label: 'Hex (16)' },
    { id: 2, label: 'Bin (2)' },
    { id: 8, label: 'Oct (8)' },
  ];
  readonly units = BYTE_UNITS;
  readonly base = signal<NumberBaseId>(16);
  readonly intInput = signal('CAFE_BABE');
  readonly byteAmount = signal('512');
  readonly byteUnit = signal<ByteUnitId>('MiB');

  ngOnInit(): void {
    const handed = this.handoff.consume('number-byte-converter');
    if (handed !== null) {
      const t = handed.trim();
      const byteMatch = /^(\d+(?:\.\d+)?)\s*(B|KB|MB|GB|TB|KiB|MiB|GiB|TiB)$/i.exec(t);
      if (byteMatch) {
        this.byteAmount.set(byteMatch[1]);
        const matchedUnit = BYTE_UNITS.find(u => u.toLowerCase() === byteMatch[2].toLowerCase());
        if (matchedUnit) this.byteUnit.set(matchedUnit);
      } else if (/^0x[0-9a-f_]+$/i.test(t)) {
        this.base.set(16);
        this.intInput.set(t.slice(2));
      } else if (/^0b[01_]+$/i.test(t)) {
        this.base.set(2);
        this.intInput.set(t.slice(2));
      } else if (/^0o[0-7_]+$/i.test(t)) {
        this.base.set(8);
        this.intInput.set(t.slice(2));
      } else if (/^[0-9a-f_]+$/i.test(t)) {
        this.base.set(/[a-f]/i.test(t) ? 16 : 10);
        this.intInput.set(t);
      }
      return;
    }
    const shared = readShareState<{ intInput?: string; base?: NumberBaseId; byteAmount?: string; byteUnit?: ByteUnitId }>();
    if (shared?.base) this.base.set(shared.base);
    if (typeof shared?.intInput === 'string') this.intInput.set(shared.intInput);
    if (typeof shared?.byteAmount === 'string') this.byteAmount.set(shared.byteAmount);
    if (shared?.byteUnit) this.byteUnit.set(shared.byteUnit);
  }

  readonly baseRes = computed(() => {
    try {
      const val = parseBigIntInBase(this.intInput(), this.base());
      const bases = formatIntegerBases(val);
      return {
        error: '',
        text: [
          `Binary (2):   0b${bases[2]}`,
          `Octal (8):    0o${bases[8]}`,
          `Decimal (10): ${bases[10]}`,
          `Hex (16):     0x${bases[16]}`,
        ].join('\n'),
      };
    } catch (e: unknown) {
      return { error: e instanceof Error ? e.message : 'Invalid integer', text: '' };
    }
  });
  readonly baseOutput = computed(() => this.baseRes().text);

  readonly byteRes = computed(() => {
    try {
      const n = Number(this.byteAmount());
      const rows = convertByteSizes(n, this.byteUnit());
      return { error: '', text: rows.map(r => `${r.unit.padEnd(4, ' ')} : ${r.value}`).join('\n') };
    } catch (e: unknown) {
      return { error: e instanceof Error ? e.message : 'Invalid byte count', text: '' };
    }
  });
  readonly byteOutput = computed(() => this.byteRes().text);

  loadSample(): void {
    this.base.set(16);
    this.intInput.set('DEAD_BEEF');
    this.byteAmount.set('2.5');
    this.byteUnit.set('GiB');
  }
}
