import { ApplicationConfig, provideAppInitializer, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withHashLocation } from '@angular/router';

import { routes } from './app.routes';
import { hydrateShareStateFromLocation } from './shared/tool-handoff';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideAppInitializer(() => hydrateShareStateFromLocation()),
    provideRouter(routes, withHashLocation())
  ]
};
