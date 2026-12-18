---
phase: "01"
slug: "timestamp-converter-ui-audit-foundation-current"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
block_on: high
created: "2026-12-18"
---

# Phase 01 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| User input → Timestamp/Date parsers | Untrusted strings enter `parseTimestampInput`, `parseDateStringInput`, `parseFlexibleDateOrEpoch`, and `computeDurationDiff` | Raw text input (epoch numbers / ISO or date strings) |
| DOM keyboard events → Modal focus trap | Document-level capture `keydown` listener inspects `event.target`/`activeElement` and focuses elements inside `.wc-widget-dialog` / `.wc-city-dialog` | Keyboard navigation events & DOM focus references |
| Tool catalog → Imperative `.send-menu` DOM | Menu items built imperatively via `document.createElement` and `textContent` on `document.body` | Static catalog labels, icons, and target paths |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-01-01 | Denial of Service | `TimestampTool` (`attachDialogFocusTrap` / `detachDialogFocusTrap`) | medium | mitigate | `detachDialogFocusTrap()` destroys `pendingDialogTrapRef` (`timestamp.ts:1024-1026`) and removes prior capture `keydown` listener on destroy (`:852`), widget close (`:951`), city close (`:961`), schedule (`:965`), and attach (`:979`). Verified by 4 D3 TestBed tests in `src/app/timestamp/timestamp.spec.ts` (7/7 pass). | closed |
| T-01-02 | Tampering | `TimestampTool` parsers (TS-01..TS-04) | low | accept | Pure numeric/`Date.parse` handling with finite/NaN guards and descriptive errors; zero `eval()` sinks. Verified by `src/app/tools-fixes.spec.ts` (18/18 pass). | closed |
| T-01-03 | Tampering | `SendToMenuComponent.openMenu()` | low | accept | Imperative DOM construction uses `doc.createElement` and `textContent` exclusively (`send-to.ts:226-280`); zero `innerHTML`, `outerHTML`, `insertAdjacentHTML`, or `document.write` sinks. | closed |
| T-01-SC | Tampering | npm/pip/cargo installs | high | accept | Zero dependency changes — `git diff --stat package.json package-lock.json` is empty. | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-01-01 | T-01-02 | Client-side pure parsing only with finite/NaN guards and unit tests; no backend trust boundary or execution sink. | Phase 01 security review (plan-time `accept`) | 2026-12-18 |
| AR-01-02 | T-01-03 | All menu nodes are built with `createElement`/`textContent` from static tool catalog entries; no HTML parsing sink. | Phase 01 security review (plan-time `accept`) | 2026-12-18 |
| AR-01-03 | T-01-SC | No packages added, removed, or upgraded in Phase 01 (`package.json` and `package-lock.json` unchanged). | Phase 01 security review (plan-time `accept`) | 2026-12-18 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-18 | 4 | 4 | 0 | `/gsd-secure-phase 01` (ASVS L1) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-18
