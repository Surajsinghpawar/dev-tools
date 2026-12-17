---
last_mapped_commit: 4351be32433290b40cc7dfb06c8343b9ecd0159d
last_mapped_at: 2026-12-17
---
# Technology Stack

**Analysis Date:** 2026-12-17

## Languages

**Primary:**
- TypeScript 6.0.x - Angular application, SSR server, tool implementations, workers, and tests (`src/**/*.ts`).
- HTML and SCSS - standalone component templates/styles and global theme (`src/**/*.html`, `src/**/*.scss`).

**Secondary:**
- JavaScript (ES modules) - UI audit tooling and service worker (`scripts/ui-audit.mjs`, `public/sw.js`).

## Runtime

**Environment:**
- Node.js - Angular CLI/build, SSR Express server, and development tooling; Node types are configured in `tsconfig.app.json`.
- Browser - primary runtime for the client-side developer tools and Web APIs.

**Package Manager:**
- npm 11.17.0 (`package.json` `packageManager` field).
- Lockfile: present (`package-lock.json`).

## Frameworks

**Core:**
- Angular 22.0.x - standalone application, routing, compilation, and browser/server rendering (`src/main.ts`, `src/app/app.config.ts`).
- Angular Material/CDK 22.3.x - UI components and interaction primitives throughout `src/app/`.
- Angular SSR 22.0.2 with Express 5.1.x - Node server-side rendering (`src/server.ts`, `src/app/app.config.server.ts`).

**Testing:**
- Angular unit-test builder and Angular TestBed - configured through `angular.json` and used by `src/**/*.spec.ts`.
- Vitest 4.0.x - utility/component test API (`describe`, `it`, `expect`, `vi`) in `src/**/*.spec.ts`.
- jsdom 28.0.x - browser-like test environment dependency.

**Build/Dev:**
- Angular CLI/build 22.0.2 - build, serve, SSR output, and unit-test targets (`angular.json`).
- TypeScript ~6.0.2 - strict compiler settings and Angular compilation (`tsconfig.json`).
- Prettier 3.8.x, Stylelint 18.2.x with `stylelint-scss` - formatting and SCSS linting (`.prettierrc`, `.stylelintrc.json`).
- `angular-cli-ghpages` 3.1.x - GitHub Pages deployment target (`angular.json`, `package.json`).

## Key Dependencies

**Critical:**
- `@angular/core`, `@angular/router`, `@angular/forms` - application components, hash-based navigation, and form tooling.
- `monaco-editor` 0.58.x - code/diff editor integration, copied to `assets/monaco/vs` by `angular.json`.
- `rxjs` ~7.8.x - Angular-compatible reactive primitives and generated code examples.
- `@microsoft/teams-js` 2.59.x - optional Teams sidecar/tab integration and generated Teams bridge code.

**Infrastructure:**
- `express` 5.1.x - SSR/static server (`src/server.ts`).
- `ajv` 8.20.x and `ajv-formats` 3.0.x - JSON Schema validation tests and schema tooling.
- `playwright-core` 1.65.x and `axe-core` 4.14.x - browser UI audit/accessibility checks (`scripts/ui-audit.mjs`).

## Configuration

**Environment:**
- No runtime secret configuration is detected; `.env` files are not present in the repository listing.
- `PORT` optionally controls the SSR server port, defaulting to 4000 (`src/server.ts`).
- Browser settings/drafts use guarded `localStorage` helpers (`src/app/shared/clipboard.ts`, `src/app/shared/app-preferences.ts`).

**Build:**
- `angular.json` defines application assets, Monaco worker assets, production budgets, development source maps, SSR-compatible application build, and GitHub Pages deploy.
- `tsconfig.json`, `tsconfig.app.json`, and `tsconfig.spec.json` define compiler/project references.
- `.prettierrc` and `.stylelintrc.json` define source formatting and SCSS linting.

## Platform Requirements

**Development:**
- Node.js/npm with Angular CLI dependencies installed; run `npm start`, `npm run build`, or `npm test` from the repository root.
- A modern browser is needed for Web Crypto, Clipboard, Web Workers, Monaco, and service-worker features; SSR/tests provide fallbacks where applicable.

**Production:**
- Static GitHub Pages deployment is configured by `build-prod`/`deploy`; an optional Node/Express SSR deployment serves `dist/dev-tools/server/server.mjs`.

---

*Stack analysis: 2026-12-17*
