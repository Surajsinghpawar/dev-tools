---
phase: "05"
slug: "targeted-validation-rule-designer-enhancements"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-07-11"
---

# Phase 05 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Retroactively verified from plan-time threat models (State B: no prior SECURITY.md; both plans executed with SUMMARYs present).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| User text → plain-English parser & preview | Arbitrary sentences typed or clicked via chips pass through `parseQuickRuleSentence` and are rendered in template interpolation | Untrusted user input (rule sentences) |
| User text → regex validator | Arbitrary regex strings entered in Inspector (`matchesRegex` condition, `pattern` effect) are checked for syntax/ReDoS safety before compilation | Untrusted user input (regex patterns) |
| User input → rule priority state | Raw string values from `<input type="number">` mutate effect evaluation order | Untrusted user input (priorities) |
| SVG wire click → graph mutation | Single click deletes an edge without a blocking modal | Designer graph mutation |
| Async timers → Angular signals | Delayed `setTimeout` callbacks could fire after component destruction | Component lifecycle state |
| Global `_vr-panels.scss` → `initial` bundle | Any CSS growth in `_vr-panels.scss` pushes `initial` bundle over the `600 kB` warning budget | Build output size |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-05-01 | Denial of Service | Inspector regex `pattern` / `matchesRegex` inputs (`regexPatternError`) | high | mitigate | Validated exclusively via `isSafeRegexPattern` (`validation-rules.util.ts:367` — enforces `MAX_REGEX_LENGTH = 512` and rejects nested quantifiers); `regexPatternError` (`validation-rules.ts:2168`) only constructs `new RegExp(raw)` inside `try/catch` when the safety check already failed, and never calls `.test()`/`.match()`. Inline `role="alert"` warnings bound in template (html:1706, 1873). | closed |
| T-05-02 | Tampering | Quick Rule example chips & `quickEnglishPreview` (`validation-rules.html`) | medium | mitigate | Zero `innerHTML` / `bypassSecurityTrust*` sinks found anywhere in `src/app/validation-rules/` (grep-verified); all chip text and preview output rendered via Angular `{{ }}` interpolation only. | closed |
| T-05-03 | Tampering | `updateEffectPriority` (`validation-rules.ts:2192`) | low | mitigate | Rejects empty, non-finite, non-integer (`!Number.isInteger`), `< 0`, or `> 9999` values without mutating document state; `syncPriorityInput` restores displayed input to the persisted priority on blur. Verified by D-03 TestBed tests (`""`, `"-1"`, `"10000"`, `"12.5"`). | closed |
| T-05-04 | Tampering | `removeEdge` (`validation-rules.ts:1421`) | low | mitigate | Edge-existence check before commit; every disconnect path routes through `removeEdge` and shows the `'Disconnected wire — Ctrl+Z to undo'` toast (html/spec:1374) with `DesignerHistory` undo. | closed |
| T-05-05 | Denial of Service | `saveStatusTimer`, `copyNoteTimer`, `suppressPortClickTimer` (`validation-rules.ts`) | low | mitigate | All three handles cleared in `DestroyRef.onDestroy` (`validation-rules.ts:791-799`) and reset to `undefined` inside callbacks (3363, 3372, 3492); destroyed components leak zero timers or signal writes. | closed |
| T-05-06 | Availability | `_vr-panels.scss` global stylesheet | medium | mitigate | All new Phase 5 styles placed in lazy `validation-rules.scss`; `_vr-panels.scss` only had dead CSS removed and raw values tokenized. Build verified: initial bundle 597.38 kB < 600 kB, 0 warnings (05-02 SUMMARY). | closed |
| T-05-SC | Tampering | npm/pip/cargo installs | high | mitigate | Zero package installs in this phase — `git status --porcelain -- package.json package-lock.json` empty (verified during audit). | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

No accepted risks.

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-07-11 | 7 | 7 | 0 | Codvian (gsd-secure-phase, executed manually) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log (none)
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-07-11