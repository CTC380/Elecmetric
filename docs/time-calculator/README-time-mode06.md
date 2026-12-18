# Elecmetric Time Calculator: Mode 06, Time Zone Converter (standalone)

Files (same relative paths in your suite):
- calculators/time-zone-calculator/index.html           NEW
- calculators/time-duration-calculator/index.html       Mode 01 (rebuilt on current engine)
- calculators/add-subtract-time-calculator/index.html   Mode 02 (rebuilt on current engine)
- calculators/date-time-calculator/index.html           Mode 03 (rebuilt on current engine)
- calculators/work-hours-calculator/index.html          Mode 04 (rebuilt on current engine)
- calculators/decimal-hours-calculator/index.html       Mode 05 (rebuilt on current engine)
- tools/time_engine.js                                   shared engine; adds zoneConvert, dstStatus, diffText, instantToLocal
- tests/time_zone_test.js + time_zone_vectors.json       Mode 06 tests (1,500 conversions computed independently with Python datetime + zoneinfo)

Run all: for t in time_duration time_arith time_datetime time_work time_decimal time_zone; do node tests/${t}_test.js; done
Results: 1,860 + 1,282 + 3,334 + 4,040 + 1,547 + 3,047 checks, 0 failed. Each page's inlined engine is asserted equal to tools/time_engine.js.

Behaviour (CEO note section 9):
- Inputs: source zone, source date, source time (12/24 h), 1-8 destination zones. Named IANA zones only (31 listed + "Other: type an IANA name", validated); your device zone is offered when it is not in the list. Years 1900-2200.
- Outputs per destination: local time, date and weekday, UTC offset and abbreviation, time difference vs source (signed, h/m), day change (-1 / same / +1), daylight-saving status, and the same instant in UTC.
- Source time inside a spring-forward gap: rejected with a message. Source time that occurs twice (autumn): user chooses first or second occurrence, with a note.
- Daylight-saving status is INFERRED from how the zone's UTC offset changes across the local year (12 monthly samples): in effect / not in effect (standard) / not observed. It can be wrong for a zone that permanently changed its standard time (for example Europe/Istanbul in 2016); the page says so. The Python vectors use stable zones for the status check.
- Zone data comes from the browser's built-in IANA database (Intl); no data is bundled, so results follow the user's browser version. The page tells users to confirm flights/legal deadlines with an official source.
- "Use current time" fills the source from the device clock; "Swap with first" swaps the source and first destination.

NOT done (standalone, not registered): sitemap, All Tools, search-index, build_pages.js, sw.js/engine.js version bump.
Next: Mode 07 Time Expression (1d 5h + 3h 30m, 3600s + 90m, etc.).
