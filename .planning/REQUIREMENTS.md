# Requirements

## v1 - Core Timestamp Conversion (Required for MVP)

| REQ-ID | Title | Description | Category |
|--------|-------|-------------|----------|
| TS-01 | Parse numeric timestamps | Accept epoch values in seconds, milliseconds, microseconds, and nanoseconds with auto-detection of unit. Must handle negative values and out-of-range timestamps gracefully. | Conversion |
| TS-02 | Parse ISO date strings | Accept ISO 8601 and common date string formats, returning parsed components (epoch, UTC, local, relative). Must validate format and throw descriptive errors for unrecognized formats. | Conversion |
| TS-03 | Flexible date/epoch parsing | Support both numeric epoch strings and date string inputs in a single function (`parseFlexibleDateOrEpoch`). | Conversion |
| TS-04 | Compute duration difference | Calculate difference between two timestamps with human-readable output (days, hours, minutes, seconds, milliseconds) and direction indicator. | Calculation |
| TS-05 | Convert to SQL timestamp UTC | Convert epoch milliseconds to SQL-compatible UTC timestamp format (e.g., "2023-11-14 22:13:20"). | Conversion |
| TS-06 | Convert to .NET ticks | Convert epoch milliseconds to .NET DateTime ticks format (bigint-based). | Conversion |
| TS-07 | World clock display | Display current time for predefined IANA timezones using Intl.DateTimeFormat, showing time, offset, and daytime/working-hours status. | Display |
| TS-08 | Timezone selection | Allow selecting any IANA timezone from a predefined list for world clock and format operations. | Configuration |
| TS-09 | Local time formatting | Format dates/times in the local timezone with locale-aware output via Intl.DateTimeFormat. | Display |
| TS-10 | Epoch display | Show current epoch in multiple units (s, ms, us, ns) with auto-detection. | Display |

## v2 - Enhanced Features (Optional, Phase 2)

| REQ-ID | Title | Description | Category |
|--------|-------|-------------|----------|
| TS-11 | Custom timezone support | Accept arbitrary IANA timezone IDs (not just predefined list) for world clock and format operations. | Configuration |
| TS-12 | DST-aware timeline | Timeline selection that correctly handles DST transitions and working hours across timezones. | Calculation |
| TS-13 | Relative time with i18n | Internationalized relative time formatting (e.g., "just now", "2 hours ago") with locale support. | Display |
| TS-14 | Timeline segment working hours | Compute workday overlap percentages between two timestamps' working-hour schedules across timezones. | Calculation |
| TS-15 | Browser compatibility layer | Provide fallback for TC39 Temporal API when not natively supported, using polyfills for enhanced date handling. | Compatibility |

## Out of Scope

- REQ-01: Replacing the existing utility suite or redesigning the application from scratch — client-side operation is a defining product constraint
- REQ-02: Adding a backend dependency for timestamp conversion — client-side operation only
- REQ-03: Implementing proposed Timestamp Converter changes before review findings are presented and approved
- REQ-04: Supporting timezone offset manipulation or civil time arithmetic beyond what Intl.DateTimeFormat provides
- REQ-05: Native TC39 Temporal API replacement (may be considered in Phase 2 with polyfill)

## Requirements Rationale

- **v1 requirements** cover the existing functionality of the Timestamp Converter as documented in the current implementation (parseTimestampInput, parseDateStringInput, parseFlexibleDateOrEpoch, computeDurationDiff, world clock, timezone handling). These should be marked as validated since they already work.
- **v2 requirements** address enhancements identified in the research synthesis: custom timezone support, DST-aware timelines, i18n relative time, and TC39 Temporal compatibility. These are deferred to Phase 2.
- **Out of scope** items preserve the brownfield constraints: no backend dependency, no redesign, no changes before review approval.