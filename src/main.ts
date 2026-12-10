import { isDevMode } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig)
  .then(() => {
    if (!isDevMode() && typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (!reloading) {
          reloading = true;
          window.location.reload();
        }
      });
      window.addEventListener('load', () => {
        navigator.serviceWorker
          .register('sw.js')
          .then((reg) => {
            if (reg.waiting) {
              window.dispatchEvent(new CustomEvent('dt-sw-update', { detail: reg.waiting }));
            }
            reg.addEventListener('updatefound', () => {
              const nextWorker = reg.installing;
              if (!nextWorker) return;
              nextWorker.addEventListener('statechange', () => {
                if (nextWorker.state === 'installed' && navigator.serviceWorker.controller) {
                  window.dispatchEvent(new CustomEvent('dt-sw-update', { detail: nextWorker }));
                }
              });
            });
          })
          .catch(() => {});
      });
    }
  })
  .catch((err) => console.error(err));
