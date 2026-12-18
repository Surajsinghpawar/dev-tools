# Phase 1 Research: Timestamp Converter UI Audit & Foundation

**Research Date:** 2026-12-17

**Research Status:** Completed

---

## Ecmascript Date API

**Summary:** JavaScript Date API is functional but has well-known limitations for timezone and DST handling. MDN documentation confirms that `Date.parse()` accepts ISO 8601 and various formats, but local timezone interpretation varies by browser and locale. The `toISOString()` method always returns UTC, while `toLocaleString()` respects the runtime's default time zone.

**Key Limits:**
- No built-in way to parse a date string in a specific timezone other than the runtime default
- DST transitions can cause ambiguous or nonexistent local times
- `toLocaleString()` output format varies by locale and implementation
- No native support for timezone offsets in date strings (e.g., `'2023-11-14T22:13:20.000+05:30'`) without manual parsing

**MDN References:**
- [MDN Web Docs - Date](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date)
- [MDN Web Docs - Date.parse](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/parse)
- [MDN Web Docs - Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat)

---

## TC39 Temporal API

**Summary:** TC39 Temporal API (stage 3 at time of analysis) provides a modern, comprehensive date/time library with built-in timezone support. Key advantages over Date: immutable objects, explicit timezone handling (`ZonedDateTime`, `PlainDateTime`), DST-safe operations, and well-defined behavior for ambiguous/nonexistent times. Not yet universally available in all browsers (requires polyfill for broader compatibility).

**Key Advantages:**
- `ZonedDateTime.fromISOString()` handles timezone disambiguation explicitly
- `PlainDateTime` avoids timezone confusion for local-time operations
- Epoch/day/month/year operations are well-defined without DST side effects
- Valid range extends beyond JS Date (can represent years outside 100-year window)

**Adoption Considerations:**
- Requires `@babel/polyfill` or `@js-temporal/polyfill` for browsers not supporting Temporal natively
- Angular 22 + Temporal polyfill is feasible but adds bundle size

**MDN References:**
- [TC39 Temporal proposal](https://tc39.es/ temporal/)
- [MDN Web Docs - Temporal](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Temporal)

---

## IANA Timezone Database

**Summary:** IANA Time Zone database provides the standard set of IANA timezones (e.g., `'America/New_York'`, `'Europe/London'`, `'Asia/Kolkata'`) used by `Intl.DateTimeFormat`'s `timeZone` option. The browser maintains an updated copy; desktop browsers typically have full coverage, mobile browsers vary. The timezone data is updated periodically to reflect political changes and DST rule changes.

**Key Points:**
- `Intl.DateTimeFormat(resolvedOptions().timeZone)` returns the runtime's default timezone
- Supported options: `'auto'`, `'locale'`, or any IANA timezone ID
- Using a specific timezone (e.g., `'America/Los_Angeles'`) ensures consistent results regardless of runtime locale
- Timezone data updates are out of scope for application code but critical for long-running systems

**Coverage:**
- The timestamp tool already lists 33 world clock options (`local`, `UTC`, and 31 IANA city zones across 6 option groups: 5 geographic regions plus Other), indicating good coverage

**MDN References:**
- [MDN Web Docs - Intl.DateTimeFormat](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat)
- [Ecma International - IANA Time Zone database](https://www.iana.org/time-zones)

---

## Number/Date Safe Ranges

**Summary:** JavaScript `Number` safe integer range is `Number.MAX_SAFE_INTEGER` (2^53 - 1 = 9007199254740991). `Date.getTime()` returns milliseconds since epoch, which can represent years roughly from 100,000 BCE to 100,000 CE. For timestamps outside this range, precision is lost. The Temporal API extends this range significantly.

**Key Ranges:**
- `Number`: ±2^53 (safe integer range)
- `Date`: roughly ±8.64 × 10^15 ms from epoch (~273,000 years)
- Timestamp parsing in current tool handles seconds (up to ~292 years from 1970), milliseconds, microseconds, nanoseconds
- Epoch values beyond 2^31-1 seconds (2038 problem territory) are valid but require `bigint` or careful handling

**Pitfalls:**
- Number overflow when parsing large timestamp values
- `Date` NaN when timestamp exceeds JS Date range (~±8.64 × 10^15 ms)
- `toISOString()` may produce invalid results for out-of-range years

**MDN References:**
- [MDN Web Docs - JavaScript number constants](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Math/MAX_SAFE_INTEGER)
- [MDN Web Docs - Date](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date)

---

## Research Notes

- The existing codebase (`src/app/timestamp/timestamp.ts`) implements timestamp parsing with unit detection (`detectTimestampUnit`), auto-detection of 's'/'ms'/'us'/'ns' by magnitude thresholds (1e11/1e14/1e17), and `parseTimestampInput`/`parseDateStringInput` functions.
- `Date.parse()` is used for ISO date string parsing, which has the limitations noted above regarding timezone handling.
- The world clock component uses `Intl.DateTimeFormat` with 33 predefined options (`local`, `UTC`, and 31 IANA city zones across 6 option groups: 5 geographic regions plus Other).
- TC39 Temporal API is not currently used in the codebase but represents the modern standard for timezone-aware date operations.
- The 2038 problem and safe integer range considerations are relevant for any timestamp values outside ±2^31 seconds from epoch.

---

## Next Up: Plan

Following research completion, the planning phase will create `PLAN.md` for Phase 1: Timestamp Converter UI Audit & Foundation, focusing on:
- UI audit of existing Timestamp Converter features
- Verification of current behavior against v1 requirements (TS-01 through TS-10)
- Identification of prioritized findings (bugs, usability issues, feature opportunities)
- Baseline establishment for improvements