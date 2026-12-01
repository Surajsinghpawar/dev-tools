import { Component, computed, ElementRef, signal, ViewChild } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-json-converter',
  imports: [
    MatCardModule,
    MatButtonModule,
    MatIconModule],
  standalone: true,
  templateUrl: './json-converter.html',
  styleUrl: './json-converter.scss'
})
export class JsonConverter {

  readonly isDragging = signal(false);
  readonly pasteError = signal('');
  readonly originalJson = signal('');

  readonly jsonContent = signal<any>(null);

  readonly convertedJson = computed(() => {

    const json = this.jsonContent();

    if (!json) {
      return '';
    }

    return JSON.stringify(
      this.capitalizeJsonKeys(json),
      null,
      2
    );
  });

  @ViewChild('editablePre') editablePre!: ElementRef<HTMLElement>;

  readonly copiedOriginal = signal(false);
  readonly copiedConverted = signal(false);
  readonly copiedOriginalMinified = signal(false);
  readonly copiedMinified = signal(false);

  async copy(type: 'original' | 'converted'): Promise<void> {
    const text = type === 'original' ? this.originalJson() : this.convertedJson();
    await navigator.clipboard.writeText(text);
    const sig = type === 'original' ? this.copiedOriginal : this.copiedConverted;
    sig.set(true);
    setTimeout(() => sig.set(false), 2000);
  }

  async copyMinified(type: 'original' | 'converted'): Promise<void> {
    const json = type === 'original' ? JSON.parse(this.originalJson()) : this.capitalizeJsonKeys(this.jsonContent());
    await navigator.clipboard.writeText(JSON.stringify(json));
    const sig = type === 'original' ? this.copiedOriginalMinified : this.copiedMinified;
    sig.set(true);
    setTimeout(() => sig.set(false), 2000);
  }

  formatJson(): void {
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
      this.pasteError.set('');
      return;
    }
    try {
      this.jsonContent.set(JSON.parse(value));
      this.originalJson.set(value);
      this.pasteError.set('');
    } catch {
      this.pasteError.set('Invalid JSON — please check your input.');
      this.jsonContent.set(null);
    }
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(): void {
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files[0];
    if (file) this.readFile(file);
  }

  onFileSelected(event: Event): void {

    const input = event.target as HTMLInputElement;

    if (!input.files?.length) {
      return;
    }

    this.readFile(input.files[0]);
  }

  private readFile(file: File): void {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const content = reader.result as string;
        this.originalJson.set(content);
        this.jsonContent.set(JSON.parse(content));
      } catch {
        alert('Invalid JSON');
        this.originalJson.set('');
        this.jsonContent.set(null);
      }
    };
    reader.readAsText(file);
  }

  download(): void {

    const blob = new Blob(
      [this.convertedJson()],
      { type: 'application/json' }
    );

    const link =
      document.createElement('a');

    link.href =
      URL.createObjectURL(blob);

    link.download =
      'converted.json';

    link.click();

    URL.revokeObjectURL(link.href);
  }

  private capitalizeJsonKeys(
    obj: any
  ): any {

    if (Array.isArray(obj)) {
      return obj.map(x =>
        this.capitalizeJsonKeys(x)
      );
    }

    if (
      obj &&
      typeof obj === 'object'
    ) {

      const result: any = {};

      Object.entries(obj)
        .forEach(([key, value]) => {

          const newKey =
            key.charAt(0).toUpperCase() +
            key.slice(1);

          result[newKey] =
            this.capitalizeJsonKeys(value);
        });

      return result;
    }

    return obj;
  }
}