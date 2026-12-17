---
last_mapped_commit: 4351be32433290b40cc7dfb06c8343b9ecd0159d
last_mapped_at: 2026-12-17
---
# External Integrations

**Analysis Date:** 2026-12-17

## APIs & External Services

**Microsoft Teams:**
- Teams Personal/Channel Tab packaging and sidecar bridge generation are represented by `teams-manifest/manifest.json` and `src/app/sidecar/sidecar.util.ts`.
  - SDK/Client: `@microsoft/teams-js` 2.59.x (used by generated bridge output; no server API client is detected).
  - Auth: Teams manifest declares `identity` permission; no application auth flow or secret is implemented.

**GitHub Pages:**
- Static hosting/deployment is configured with `angular-cli-ghpages` in `angular.json` and `package.json`; project URLs and issue links are hard-coded in `src/app/shared/feedback.util.ts` and `teams-manifest/manifest.json`.

**Google Fonts/Material Icons:**
- Browser page preconnects to Google Fonts and loads Material Symbols CSS from `src/index.html`.
  - Auth: None.

## Data Storage

**Databases:**
- None detected. Tools process user-provided data in memory in `src/app/`.

**File Storage:**
- Browser downloads/generated files only; no remote file-storage client is detected.
- Static assets are served from `public/` and copied by the Angular build (`angular.json`).

**Caching:**
- Service-worker cache is implemented locally in `public/sw.js` for static/offline browser execution.
- Browser preferences and tool drafts use `localStorage` through `src/app/shared/clipboard.ts` and related utilities.

## Authentication & Identity

**Auth Provider:**
- None in the application runtime. JWT/hash/certificate tools parse or compute locally (`src/app/jwt/`, `src/app/hash/`, `src/app/cert-decoder/`).
- Teams packaging requests the platform `identity` permission in `teams-manifest/manifest.json`, but no token exchange or identity endpoint is implemented.

## Monitoring & Observability

**Error Tracking:**
- None detected.

**Logs:**
- Minimal console logging for SSR startup and bootstrap errors (`src/server.ts`, `src/main.ts`).
- UI validation/accessibility is performed by the local Playwright/Axe audit script (`scripts/ui-audit.mjs`).

## CI/CD & Deployment

**Hosting:**
- GitHub Pages static hosting is configured for `/dev-tools/` in `package.json` (`build-prod`, `deploy`).
- Node/Express SSR is available from `src/server.ts` and `serve:ssr:dev-tools`.

**CI Pipeline:**
- No CI workflow was detected in the inspected configuration; deployment is exposed as an npm/Angular CLI command.

## Environment Configuration

**Required env vars:**
- None detected for the browser application.
- `PORT` is optional for the Express SSR process (`src/server.ts`).

**Secrets location:**
- No secret files or secret-management integration is detected. Do not add credentials to tracked configuration.

## Webhooks & Callbacks

**Incoming:**
- None. Express only serves static browser assets and forwards requests to Angular SSR (`src/server.ts`).

**Outgoing:**
- No application-owned remote API calls are detected. `fetch` usages in `src/app/` are generated code samples or local tooling examples; `scripts/ui-audit.mjs` fetches the locally audited URL.
- Browser integrations include Clipboard, Web Crypto, Web Workers, service workers, and optional iframe/sidecar messaging (`src/app/shared/clipboard.ts`, `src/app/sidecar/sidecar.util.ts`).

---

*Integration audit: 2026-12-17*
