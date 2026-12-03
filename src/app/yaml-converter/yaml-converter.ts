import { Component, computed, signal } from '@angular/core';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { SyntaxHighlightPipe } from '../syntax-highlight/syntax-highlight.pipe';
import { copyToClipboard } from '../shared/clipboard';
import { jsonToYaml, yamlToJson } from './yaml.util';

type YamlMode = 'yaml-to-json' | 'json-to-yaml';

@Component({
  selector: 'app-yaml-converter',
  imports: [MatCardModule, MatIconModule, SyntaxHighlightPipe],
  standalone: true,
  templateUrl: './yaml-converter.html',
  styleUrl: './yaml-converter.scss'
})
export class YamlConverter {
  readonly mode = signal<YamlMode>('yaml-to-json');
  readonly input = signal('');
  readonly output = signal('');
  readonly error = signal('');
  readonly copied = signal(false);

  readonly inputLabel = computed(() => this.mode() === 'yaml-to-json' ? 'YAML Input' : 'JSON Input');
  readonly outputLabel = computed(() => this.mode() === 'yaml-to-json' ? 'JSON Output' : 'YAML Output');

  onInput(event: Event): void {
    this.input.set((event.target as HTMLTextAreaElement).value);
    this.convert();
  }

  setMode(mode: YamlMode): void {
    this.mode.set(mode);
    this.convert();
  }

  swap(): void {
    const out = this.output();
    if (!out) return;
    const nextMode: YamlMode = this.mode() === 'yaml-to-json' ? 'json-to-yaml' : 'yaml-to-json';
    this.mode.set(nextMode);
    this.input.set(out);
    this.convert();
  }

  loadExample(): void {
    if (this.mode() === 'yaml-to-json') {
      this.input.set(
        `service: api-gateway\nport: 8080\ntls:\n  enabled: true\n  cert: "/etc/ssl/cert.pem"\nroutes:\n  - path: /users\n    methods: [GET, POST]\n  - path: /health\n    methods: [GET]`
      );
    } else {
      this.input.set(
        JSON.stringify({
          service: 'api-gateway',
          port: 8080,
          tls: { enabled: true, cert: '/etc/ssl/cert.pem' },
          routes: [
            { path: '/users', methods: ['GET', 'POST'] },
            { path: '/health', methods: ['GET'] },
          ],
        }, null, 2)
      );
    }
    this.convert();
  }

  async copy(): Promise<void> {
    if (await copyToClipboard(this.output())) {
      this.copied.set(true);
      setTimeout(() => this.copied.set(false), 2000);
    }
  }

  private convert(): void {
    const raw = this.input();
    if (!raw.trim()) {
      this.output.set('');
      this.error.set('');
      return;
    }
    try {
      this.output.set(this.mode() === 'yaml-to-json' ? yamlToJson(raw) : jsonToYaml(raw));
      this.error.set('');
    } catch (e: unknown) {
      this.error.set(e instanceof Error ? e.message : 'Conversion error');
      this.output.set('');
    }
  }
}
