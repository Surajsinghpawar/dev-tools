import { Component, OnInit, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { JsonConverter } from './json-converter/json-converter';
import * as microsoftTeams from '@microsoft/teams-js';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, JsonConverter],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App implements OnInit {
  protected readonly title = signal('json-key-converter');

  async ngOnInit(): Promise<void> {
    try {
      await microsoftTeams.app.initialize();
    } catch {
      // Running outside Teams — no-op
    }
  }
}
