import { Component, OnInit, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import * as microsoftTeams from '@microsoft/teams-js';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  protected readonly title = signal('json-key-converter');

  readonly tabs = [
    { path: 'converter', icon: 'transform',         label: 'Key Converter' },
    { path: 'diff',      icon: 'difference',        label: 'JSON Diff' },
    { path: 'schema',    icon: 'rule',              label: 'Schema Validator' },
    { path: 'ts',        icon: 'code',              label: 'JSON → TS' },
    { path: 'csharp',    icon: 'terminal',          label: 'JSON → C#' },
    { path: 'clean',     icon: 'cleaning_services', label: 'Clean JSON' },
    { path: 'flatten',   icon: 'unfold_more',       label: 'Flatten' },
    { path: 'csv-xml',   icon: 'swap_horiz',        label: 'CSV / XML' },
  ];

  async ngOnInit(): Promise<void> {
    try {
      await microsoftTeams.app.initialize();
    } catch {
      // Running outside Teams — no-op
    }
  }
}
