# Dev Tools

## What This Is

Dev Tools is an Angular-based collection of developer utilities for working with JSON, text, SQL, APIs, security, configuration, and code generation. The tools run locally in the browser so developers can inspect and transform their data without sending it to a server. Timestamp Converter is the immediate focus for a full UI and feature review.

## Core Value

Developers can complete common data and code tasks quickly and reliably with tools that work locally in their browser.

## Requirements

### Validated

- ✓ The application provides a catalog of developer tools through a shared Angular shell and lazy-loaded routes — existing.
- ✓ The suite includes browser-based tools for JSON, text, SQL, APIs, security, configuration, and code generation — existing.
- ✓ Tool transformations and timestamp conversion run client-side, with no server calls required for normal use — existing.
- ✓ Timestamp Converter supports epoch and date-string conversion, multiple timestamp units, current epoch display, world clocks, timeline/card/compact/widget views, and duration comparison — existing.

### Active

- [ ] Audit the Timestamp Converter's UI and existing features end to end, including world-clock views, timezone/date handling, timeline selection, responsiveness, accessibility, and edge cases.
- [ ] Produce a prioritized review that distinguishes confirmed bugs, usability issues, and useful feature opportunities, with proposed fixes for the user to approve before implementation.

### Out of Scope

- Replacing the existing utility suite or redesigning the application from scratch — the work should preserve its architecture and existing behavior.
- Adding a backend dependency for timestamp conversion or other local tools — client-side operation is a defining product constraint.
- Implementing proposed Timestamp Converter changes before the review findings are presented and approved.

## Context

- This is a brownfield Angular application, not a new codebase. Its codebase map is in `.planning/codebase/`.
- The application uses standalone Angular components, lazy-loaded tool routes, shared shell/catalog infrastructure, and colocated feature utilities and tests.
- The Timestamp Converter has epoch/date conversion, live epoch display, world clock cards, compact and timeline views, per-city widget capability, date/time selection, timezone metadata, and duration comparison.
- The user has reported UI alignment, spacing, selection/hover smoothness, and overlap presentation concerns over time, and has also reported bugs in existing behavior. The first phase should verify these against the implementation and distinguish reproduced issues from suggestions.
- The project already has utility and component tests plus a strict UI audit script, but no end-to-end test suite is mapped.

## Constraints

- **Framework:** Follow the existing Angular 22 standalone architecture and local coding conventions.
- **Privacy and runtime:** Keep normal tool behavior client-side and offline-capable; do not introduce backend dependencies.
- **Compatibility:** Preserve the existing utility suite, Timestamp Converter functionality, and current design language while reviewing improvements.
- **Review gate:** Present prioritized findings and proposed changes before implementing them.

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Define the project around the whole Dev Tools suite, with Timestamp Converter as the immediate focus | The repository is a multi-tool application; the timestamp review is the next targeted effort | — Pending |
| Review Timestamp Converter first and seek approval on proposed fixes before implementation | The user wants to validate the current UI/features and understand what should improve before changes are made | — Pending |

## Evolution

This document evolves at phase transitions and milestone boundaries.

**After each phase transition** (via `$gsd-transition`):
1. Requirements invalidated? → Move to Out of Scope with reason
2. Requirements validated? → Move to Validated with phase reference
3. New requirements emerged? → Add to Active
4. Decisions to log? → Add to Key Decisions
5. "What This Is" still accurate? → Update if drifted

**After each milestone** (via `$gsd-complete-milestone`):
1. Full review of all sections
2. Core Value check — still the right priority?
3. Audit Out of Scope — reasons still valid?
4. Update Context with current state

---
*Last updated: 2026-12-17 after initialization*
