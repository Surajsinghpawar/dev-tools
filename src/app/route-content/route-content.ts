import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { LineNumberManagerDirective } from '../line-numbers/line-number-manager.directive';
import { EditorAssistDirective } from '../shared/editor-assist.directive';

/** Hosts the active route and the app-wide editor helpers in a deferred chunk. */
@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  selector: 'app-route-content',
  standalone: true,
  imports: [RouterOutlet, LineNumberManagerDirective, EditorAssistDirective],
  template: `
    <main class="outlet" appLineNumberManager [appEditorAssist]="toolPath()"
      [class.editor-wrap-on]="wrapEnabled()">
      <router-outlet />
    </main>
  `,
  styles: [`
    :host { display: contents; }
    .outlet {
      min-width: 0;
      min-height: 0;
      overflow: auto;
      background: transparent;
    }
  `],
})
export class RouteContentComponent {
  readonly toolPath = input.required<string>();
  readonly wrapEnabled = input(false);
}
