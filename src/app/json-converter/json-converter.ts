import { CommonModule } from '@angular/common';
import { Component, computed, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-json-converter',
  imports: [CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule],
  standalone: true,
  templateUrl: './json-converter.html',
  styleUrl: './json-converter.scss'
})
export class JsonConverter {

  readonly isDragging = signal(false);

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