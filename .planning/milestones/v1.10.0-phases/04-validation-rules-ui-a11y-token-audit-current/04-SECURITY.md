---
phase: "04"
slug: "validation-rules-ui-a11y-token-audit-current"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
block_on: high
created: "2026-12-19"
---

# Phase 04 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Theme tokens / stylesheet → rendered DOM | Verified `--dt-*` custom properties drive light/dark styling on `.vr-table-btn.danger`, `.vr-fs-menu`, and helper panels | CSS custom properties & layout classes |
| Global CDK overlay layer → unrelated Angular Material overlays | `_vr-panels.scss` is loaded globally via `src/styles.scss`; stacking overrides scoped strictly to `.vr-fs-overlay-pane` | Overlay z-index and pointer events |
| Keyboard/pointer events → destructive rule/node mutations | Scoped `Delete`/`Backspace` and guarded `f` shortcut prevent unintended node deletion or hijacking browser Find | KeyboardEvent / MouseEvent targets |
| Modal confirmation dialog → background workspace | `aria-modal="true"` promises inert background; focus trap & Escape dismissal isolate user input | Focus & Tab/Escape events |
| `FieldSelectComponent` overlay → DOM / focus lifecycle | `DestroyRef`-cleaned focus timer and non-stealing outside-click handler prevent stale focus hijacks | DOM focus references |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-04-01 | Tampering | `src/app/validation-rules/validation-rules.scss` (`.vr-table-btn.danger`) | medium | mitigate | Replaced non-existent `--dt-danger*` tokens and `#fff1f0` fallback with verified `--dt-error-border`, `--dt-error`, and `--dt-error-bg`; `stylelint` 0 errors/warnings; `04-UAT.md` Test 1 passed. | closed |
| T-04-02 | Denial of Service | `src/app/validation-rules/_vr-panels.scss` (`.cdk-overlay-*`) | medium | mitigate | Preserved CDK default `z-index: 1000` (with `:empty { display: none; }`) and scoped `z-index: 1050` strictly to `.cdk-overlay-pane.vr-fs-overlay-pane`; `04-UAT.md` Test 4 passed. | closed |
| T-04-03 | Information Disclosure | `validation-rules.spec.ts` / `validation-rules.ts` | low | accept | Test race fixed inside `validation-rules.spec.ts` via `waitForCodegen`; dynamic lazy import of `validation-rules-export-util` (`170.68 kB`) preserved (initial bundle `597.30 kB` / `600 kB`). | closed |
| T-04-04 | Tampering | `validation-rules.ts` (`onKeyDown` Delete/Backspace & `Ctrl+F`) | medium | mitigate | Guarded `f` with `!ev.ctrlKey && !ev.metaKey && !ev.altKey && !ev.repeat`; scoped `Delete`/`Backspace` strictly via `target instanceof Element && Boolean(target.closest('.vr-canvas-viewport'))` when `!this.pendingDelete()`; verified by `P1-02` & `P1-03` tests (17/17 pass). | closed |
| T-04-05 | Denial of Service | `validation-rules.ts` (`pendingDelete` alertdialog & `DestroyRef`) | medium | mitigate | `openPendingDelete` / `closePendingDelete` / `attachPendingDeleteTrap` / `detachPendingDeleteTrap` (`validation-rules.ts:721,1206,1215,1231,1275`) use `afterNextRender(..., { injector })`, trap Tab/Shift+Tab, handle Escape even from inputs, restore focus only if `isConnected`, and detach on destroy. Verified by `P1-04` test & `04-UAT.md` Test 3. | closed |
| T-04-06 | Elevation of Privilege | `field-select.ts` (overlay focus timer & outside click) | low | mitigate | `clearFocusTimer()` called in `destroyRef.onDestroy` (`:210`), before rescheduling (`:264`), and in `close()` (`:275`). Outside-click never steals focus from clicked interactive elements. Verified by `P1-06 & P2-10` test & `04-UAT.md` Test 4. | closed |
| T-04-07 | Tampering | `validation-rules-export.util.ts`, `validation-rules-import.util.ts` | low | accept | Explicitly out of scope; `git diff --stat` confirms neither file was modified during Phase 4, preserving safe-regex/ReDoS guard and import/export fidelity. | closed |
| T-04-SC | Tampering | npm/pip/cargo installs | high | mitigate | Zero new packages installed — `git diff --stat package.json package-lock.json` is empty. | closed |

*Additional ASVS L1 sink check:* Zero `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, `eval(`, `new Function`, or `bypassSecurityTrust*` matches across `validation-rules.ts`, `validation-rules.html`, and `field-select.ts`.

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-04-01 | T-04-03 | Async codegen chunk remains lazy-loaded; test harness awaits `codegenPending()` cleanly with zero runtime change. | Phase 04 security review | 2026-12-19 |
| AR-04-02 | T-04-07 | Export/import utility modules remained untouched in Phase 4 (`git diff --stat` empty), keeping existing safe-regex/ReDoS checks intact. | Phase 04 security review | 2026-12-19 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-19 | 8 | 8 | 0 | `/gsd-secure-phase 04` (ASVS L1) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-19
