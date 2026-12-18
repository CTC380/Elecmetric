# Elecmetric Day Counter & Business Calendar (six modes)

| Mode | Page folder | Purpose |
|---|---|---|
| 01 | calculators/day-counter/ | Days between two dates (exclusive and inclusive side by side) |
| 02 | calculators/day-counter-add-subtract/ | Add or subtract calendar or business days |
| 03 | calculators/business-days-calculator/ | Working days, W - H = B, working-week presets, month table |
| 04 | calculators/holiday-calendar/ | Holiday calendar manager, CSV import/export, India Central Govt 2026 preset |
| 05 | calculators/weekday-weekend-calculator/ | Count of each weekday, weeks and extra days, ISO week, day of year |
| 06 | calculators/calendar-duration-calculator/ | Calendar years/months/days, weeks, approximate months, hours/minutes/seconds |

Shared code
- tools/date_engine.js        existing Date Engine (unchanged)
- tools/day_counter_engine.js new: dayCount, addDays, monthlyBreakdown, holiday functions, weekdayAnalysis, durationBreakdown
- Each page embeds both engines inline (same pattern as the Date Calculator page), so each page works on its own.
  If you change tools/day_counter_engine.js, re-embed it in the six pages.

Counting policy (CEO document)
- Default: start date counted, end date not counted. Inclusive count is always shown beside it.
- NOTE: the Date Calculator counts the dates AFTER the start through the end. Calendar-day totals match, but weekday / weekend / business-day
  totals can differ by one. Each page states its rule and Mode 01 has an FAQ entry. Align one page if you want them identical.

Tests (node, no dependencies; 206 checks including brute-force cross-checks)
  for t in tests/day_counter_*_test.js tests/day_counter_test.js; do node $t; done

Not done (left for you)
- sitemap, search index, category listings, master register, URL renames (CEO doc suggests /date-time/... paths).
- Saved company calendars (CEO phase 3): Mode 04 keeps the calendar in the page only; export CSV to keep it.
- Modes 01-03 do not read the Mode 04 calendar directly; the holiday list is copied across as text.
- Holiday presets: only India Central Government 2026 (DoPT O.M. 03.07.2025, Annexure-I, Delhi/New Delhi, as amended by DoPT O.M. 22.05.2026 moving Bakrid to 28 May 2026; no restricted holidays; other later amendments not checked)
  and four fixed-date national days.
