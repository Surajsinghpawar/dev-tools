import { AfterViewInit, Component, computed, ElementRef, inject, OnInit, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { SyntaxHighlightInputDirective } from '../syntax-highlight/syntax-highlight-input.directive';
import { copyToClipboard } from '../shared/clipboard';
import { JsonTreeComponent } from '../shared/json-tree';
import { SendToMenuComponent } from '../shared/send-to';
import { buildShareUrl, clearToolDraft, HandoffTarget, readShareState, readToolDraft, saveToolDraft, ToolHandoffService } from '../shared/tool-handoff';

type CaseMode = 'pascal' | 'camel' | 'snake' | 'upper_snake';

const SAMPLE_CONVERTER_JSON = `{
  "user_id": 42,
  "first-name": "Ada",
  "LastName": "Lovelace",
  "account_settings": {
    "email_verified": true,
    "MAX_RETRIES": 3
  }
}`;

@Component({
  selector: 'app-json-converter',
  imports: [MatCardModule, MatButtonModule, MatIconModule, SyntaxHighlightPipe, SyntaxHighlightInputDirective, JsonTreeComponent, SendToMenuComponent],
  standalone: true,
  templateUrl: './json-converter.html',
  styleUrl: './json-converter.scss'
})
export class JsonConverter implements OnInit, AfterViewInit {
  private readonly handoff = inject(ToolHandoffService);

  readonly showUpload = signal(true);
  readonly viewMode = signal<'code' | 'tree'>('code');
  readonly shared = signal(false);

  readonly sendTargets: HandoffTarget[] = [
    { path: 'clean', label: 'Clean JSON', icon: 'cleaning_services' },
    { path: 'json-models', label: 'JSON → Models', icon: 'code' },
    { path: 'jsonpath', label: 'JSONPath Tester', icon: 'filter_alt' },
    { path: 'mock-data', label: 'Mock Data Seeder', icon: 'dataset' },
    { path: 'sql-insert', label: 'JSON → SQL / DDL', icon: 'table_chart' },
    { path: 'flatten', label: 'Flatten JSON', icon: 'unfold_more' },
    { path: 'yaml', label: 'YAML ↔ JSON', icon: 'swap_vert' },
    { path: 'diff', label: 'Diff Viewer', icon: 'difference' },
  ];

  readonly isDragging = signal(false);
  readonly pasteError = signal('');
  readonly originalJson = signal('');
  readonly jsonContent = signal<any>(null);
  readonly hasParsed = signal(false);
  readonly caseMode = signal<CaseMode>('pascal');

  readonly caseModes: { value: CaseMode; label: string }[] = [
    { value: 'pascal',     label: 'PascalCase' },
    { value: 'camel',      label: 'camelCase' },
    { value: 'snake',      label: 'snake_case' },
    { value: 'upper_snake', label: 'UPPER_SNAKE' },
  ];

  readonly convertedJson = computed(() => {
    const json = this.jsonContent();
    if (!this.hasParsed() && json === null) return '';
    return JSON.stringify(this.convertKeys(json, this.caseMode()), null, 2);
  });

  @ViewChild('editablePre') editablePre?: ElementRef<HTMLElement>;

  ngOnInit(): void {
    if (typeof window !== 'undefined') {
      try {
        const stored = window.localStorage.getItem('dev-tools-show-upload');
        if (stored !== null) this.showUpload.set(stored === 'true');
      } catch {
        // Ignore storage errors.
      }
    }
  }

  ngAfterViewInit(): void {
    const incoming = this.handoff.consume('converter');
    const sharedState = readShareState<{ caseMode?: CaseMode; json?: string }>();
    if (sharedState?.caseMode) this.caseMode.set(sharedState.caseMode);
    const initial = incoming ?? sharedState?.json ?? readToolDraft('converter');
    if (initial && !this.originalJson()) {
      this.applyJsonString(initial);
    }
  }

  async share(): Promise<void> {
    if (!this.originalJson()) return;
    const url = buildShareUrl('converter', { caseMode: this.caseMode(), json: this.originalJson() });
    if (await copyToClipboard(url)) {
      this.shared.set(true);
      setTimeout(() => this.shared.set(false), 2000);
    }
  }

  toggleUpload(): void {
    const next = !this.showUpload();
    this.showUpload.set(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('dev-tools-show-upload', String(next));
      } catch {
        // Ignore storage errors.
      }
    }
  }

  loadExample(): void {
    this.applyJsonString(SAMPLE_CONVERTER_JSON);
  }

  swapToInput(): void {
    const out = this.convertedJson();
    if (!out) return;
    this.applyJsonString(out);
  }

  clear(): void {
    this.originalJson.set('');
    this.jsonContent.set(null);
    this.hasParsed.set(false);
    this.pasteError.set('');
    clearToolDraft('converter');
    if (this.editablePre?.nativeElement) {
      this.editablePre.nativeElement.innerText = '';
    }
  }

  private applyJsonString(text: string): void {
    try {
      const parsed = JSON.parse(text);
      this.originalJson.set(text);
      this.jsonContent.set(parsed);
      this.hasParsed.set(true);
      this.pasteError.set('');
      saveToolDraft('converter', text);
      if (this.editablePre?.nativeElement) {
        this.editablePre.nativeElement.innerText = text;
      }
    } catch {
      this.pasteError.set('Invalid JSON — please check your input.');
    }
  }

  readonly copiedOriginal = signal(false);
  readonly copiedConverted = signal(false);
  readonly copiedOriginalMinified = signal(false);
  readonly copiedMinified = signal(false);

  async copy(type: 'original' | 'converted'): Promise<void> {
    const text = type === 'original' ? this.originalJson() : this.convertedJson();
    if (await copyToClipboard(text)) {
      const sig = type === 'original' ? this.copiedOriginal : this.copiedConverted;
      sig.set(true);
      setTimeout(() => sig.set(false), 2000);
    }
  }

  async copyMinified(type: 'original' | 'converted'): Promise<void> {
    try {
      let json: unknown;
      if (type === 'original') {
        if (!this.originalJson().trim()) return;
        json = JSON.parse(this.originalJson());
      } else {
        if (!this.hasParsed() && this.jsonContent() === null) return;
        json = this.convertKeys(this.jsonContent(), this.caseMode());
      }
      if (await copyToClipboard(JSON.stringify(json))) {
        const sig = type === 'original' ? this.copiedOriginalMinified : this.copiedMinified;
        sig.set(true);
        setTimeout(() => sig.set(false), 2000);
      }
    } catch {
      this.pasteError.set('Cannot minify invalid JSON.');
    }
  }

  formatJson(): void {
    if ((!this.hasParsed() && this.jsonContent() === null) || !this.editablePre?.nativeElement) return;
    const formatted = JSON.stringify(this.jsonContent(), null, 2);
    this.originalJson.set(formatted);
    this.editablePre.nativeElement.innerText = formatted;
  }

  onEditInput(event: Event): void {
    const el = event.target as HTMLElement;
    const value = el.innerText;
    if (!value.trim()) {
      this.originalJson.set('');
      this.jsonContent.set(null);
      this.hasParsed.set(false);
      this.pasteError.set('');
      clearToolDraft('converter');
      return;
    }
    try {
      this.jsonContent.set(JSON.parse(value));
      this.hasParsed.set(true);
      this.originalJson.set(value);
      this.pasteError.set('');
      saveToolDraft('converter', value);
    } catch {
      this.pasteError.set('Invalid JSON — please check your input.');
      this.jsonContent.set(null);
      this.hasParsed.set(false);
    }
  }

  onDragOver(event: DragEvent): void { event.preventDefault(); this.isDragging.set(true); }
  onDragLeave(): void { this.isDragging.set(false); }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) this.readFile(file);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (!input.files?.length) return;
    this.readFile(input.files[0]);
  }

  private readFile(file: File): void {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const content = reader.result as string;
        const parsed = JSON.parse(content);
        this.originalJson.set(content);
        this.jsonContent.set(parsed);
        this.hasParsed.set(true);
        this.pasteError.set('');
        if (this.editablePre?.nativeElement) {
          this.editablePre.nativeElement.innerText = content;
        }
      } catch {
        this.pasteError.set('Invalid JSON file — please check your input.');
        this.originalJson.set('');
        this.jsonContent.set(null);
        this.hasParsed.set(false);
      }
    };
    reader.readAsText(file);
  }

  download(): void {
    const blob = new Blob([this.convertedJson()], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = 'converted.json';
    link.click();
    URL.revokeObjectURL(link.href);
  }

  private convertKeys(obj: any, mode: CaseMode): any {
    if (Array.isArray(obj)) return obj.map(x => this.convertKeys(x, mode));
    if (obj && typeof obj === 'object') {
      const result: any = {};
      for (const [key, value] of Object.entries(obj)) {
        result[this.transformKey(key, mode)] = this.convertKeys(value, mode);
      }
      return result;
    }
    return obj;
  }

  private transformKey(key: string, mode: CaseMode): string {
    // Split on underscores, hyphens, spaces, and camelCase boundaries
    const words = key
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[\s_\-]+/)
      .filter(Boolean);

    switch (mode) {
      case 'pascal':
        return words.map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('');
      case 'camel':
        return words.map((w, i) => i === 0
          ? w.toLowerCase()
          : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
        ).join('');
      case 'snake':
        return words.map(w => w.toLowerCase()).join('_');
      case 'upper_snake':
        return words.map(w => w.toUpperCase()).join('_');
    }
  }
}
