# TS-11 Custom Timezone Support — Analysis

**Requirement:** Accept arbitrary IANA timezone IDs (not just predefined list) for world clock and format operations.

**Current Codebase State:**
- `customTimeZone` signal defaults to `'Europe/Berlin'` (timestamp.ts:241)
- HTML has custom timezone input shown when `timeZone() === 'custom'` (timestamp.html:28-37)
- `onCustomZoneInput` sets `customTimeZone` from input value (timestamp.ts:900-902)
- `effectiveZone()` returns `customTimeZone().trim() || 'UTC'` when `timeZone() === 'custom'` (timestamp.ts:1031-1035)
- `formatInSelectedZone` uses `effectiveZone()` for formatting (timestamp.ts:1037-1048)
- `worldClockZones` signal has 5 predefined default zones: `['local', 'America/New_York', 'Europe/London', 'Asia/Kolkata', 'Asia/Tokyo']` (timestamp.ts:278)
- `worldClockOptions` has 60+ predefined IANA zones (timestamp.ts:243-277)
- `availableWorldClockOptions` filters out zones already in `worldClockZones` (timestamp.ts:351-353)
- `addWorldClock()` adds selected zone to `worldClockZones` if not already present (timestamp.ts:908-913)

## Gray Areas for TS-11 Implementation

### Option A: Free-Text Custom IANA Timezone Input with Validation
- **UI:** Text input field where user types any IANA timezone ID (e.g., `Asia/Dubai`, `America/Toronto`)
- **Validation:** Validate against IANA database or `Intl.DateTimeFormat().resolvedOptions().timeZone` to confirm validity
- **Integration:** `customTimeZone` signal stores the raw user input; `effectiveZone()` returns it when `timeZone() === 'custom'`
- **World clock:** Custom zone can be added to `worldClockZones` via `addWorldClock()` 
- **Pros:** Flexible, allows any IANA timezone; simple UI pattern
- **Cons:** No autocomplete/guidance; user must know IANA IDs; validation requires runtime check

### Option B: Searchable List with "Add Custom" Integration
- **UI:** Searchable dropdown from the 60+ predefined IANA zones, with an "Add custom..." option at the bottom
- **Interaction:** User selects from list, or types new zone name; if new zone, it gets added to `worldClockZones` and `customTimeZone` updates
- **Integration:** New zones added to `worldClockZones` signal; `customTimeZone` signal reflects the newly added zone
- **Pros:** Guided experience; validates against known zone format; gradual expansion of predefined list
- **Cons:** More complex UI; requires managing list growth

### Option C: Hybrid — Free-Text with Autocomplete from IANA List
- **UI:** Text input with suggestions as user types, drawn from the 60+ predefined IANA zones
- **Integration:** On submit/selection, `customTimeZone` is set; zone can optionally be added to `worldClockZones`
- **Pros:** Best of both worlds—guided typing + flexibility; familiar pattern (like browser location search)
- **Cons:** Requires maintaining client-side IANA list; slight complexity in suggestion logic

## Recommended Approach: Option A (Free-Text with Validation)

**Rationale:**
1. The requirement states "Accept arbitrary IANA timezone IDs (not just predefined list)" — free-text is the most direct interpretation
2. The codebase already has infrastructure: `customTimeZone` signal, custom input in HTML, `effectiveZone()` handling
3. Users who need custom timezones likely know the IANA ID they need (e.g., for business operations)
4. Validation can be lightweight: try `Intl.DateTimeFormat` with the zone; if it throws, show error
5. Consistent with the existing pattern where `addWorldClock()` lets users add any zone to the world clock

**Implementation Blueprint:**

1. **Keep free-text custom timezone input** in HTML (already present at timestamp.html:28-37)
2. **Validate on input:** In `onCustomZoneInput`, validate that the entered zone works with `Intl.DateTimeFormat`
3. **Update `effectiveZone()`** to return the custom timezone when valid, fall back to 'UTC' if invalid
4. **Add validation feedback:** Show error state if entered timezone is not recognized
5. **Optionally add to worldClockZones:** User can call `addWorldClock()` to save the custom zone for future use

**Code Changes Needed:**

### timestamp.ts — Custom Zone Validation

```typescript
// Add a validation method for custom IANA timezones
private isValidIANAZone(zone: string): boolean {
  try {
    if (!zone?.trim()) return false;
    new Intl.DateTimeFormat('en-US', { timeZone: zone.trim() });
    return true;
  } catch {
    return false;
  }
}

// Update onCustomZoneInput to validate
onCustomZoneInput(e: Event): void {
  const input = (e.target as HTMLInputElement).value;
  this.customTimeZone.set(input);
  // Could add validation feedback here
}

// Update effectiveZone to handle validation
effectiveZone(): string {
  const tz = this.timeZone();
  if (tz === 'custom') {
    const custom = this.customTimeZone().trim();
    if (custom && this.isValidIANAZone(custom)) return custom;
    return 'UTC'; // fallback for invalid/custom that doesn't work
  }
  return tz;
}
```

### timestamp.html — Add Validation Feedback

Show error state when custom timezone is invalid:

```html
@if (timeZone() === 'custom') {
  <div class="custom-tz-input-group">
    <input
      type="text"
      class="tz-select"
      style="width:165px"
      [value]="customTimeZone()"
      placeholder="IANA e.g. Asia/Dubai"
      aria-label="Custom IANA time zone"
      (input)="onCustomZoneInput($event)" />
    @if (!isValidIANAZone(customTimeZone())) {
      <div class="error-message">Please enter a valid IANA timezone ID (e.g., Asia/Dubai)</div>
    }
  </div>
}
```

### Integration with `addWorldClock()`

The existing `addWorldClock()` method already adds the selected `worldClockSelection` to `worldClockZones`. For custom timezones, users would:
1. Enter a custom IANA zone ID in the text input
2. The zone becomes effective for formatting via `effectiveZone()`
3. User can click "Add city" → select the custom zone from the select → `addWorldClock()` adds it to `worldClockZones`
4. The custom zone then appears in world clock displays alongside predefined zones

## TS-11 Success Criteria

- [ ] Custom timezone input accepts arbitrary IANA timezone IDs
- [ ] Invalid timezone IDs are rejected with user feedback
- [ ] `effectiveZone()` correctly returns custom timezone for formatting
- [ ] `formatInSelectedZone` uses the custom zone when `timeZone === 'custom'`
- [ ] Custom zones can be added to world clock via `addWorldClock()`
- [ ] Existing predefined timezone functionality is unaffected