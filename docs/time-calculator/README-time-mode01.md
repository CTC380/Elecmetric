# Elecmetric Time Calculator: Mode 01, Time Duration (standalone)

Files (copy into your suite, same relative paths):
- calculators/time-duration-calculator/index.html  (page, engine inlined)
- tools/time_engine.js                              (shared seconds-based engine; later modes extend this file)
- tests/time_duration_test.js + tests/time_duration_vectors.json

Run: node tests/time_duration_test.js
Verification: 614 vectors generated independently with Python datetime/Decimal (400 random dated 1900-2100 and some far years, 200 time-only, 14 CEO-note/leap-year cases), plus validation, rounding and "inline engine equals tools/time_engine.js" checks. 1,860 checks, 0 failed.

Behaviour decisions (CEO note section 11):
- Blank minutes/seconds = 0; blank hour = error. 12-hour: 1-12 plus AM/PM; 24-hour: 0-23.
- Time-only, end earlier than start: user choice, default "assume next day" with a visible notice, or "ask for dates".
- Dates: both or neither. Both timestamps are treated as the same zone, no DST. Negative result is signed and labelled.
- Decimal hours/minutes use exact integer (BigInt) rounding, half away from zero, with a "rounded to N dp" disclosure.

NOT done here (standalone, not registered): sitemap, All Tools, search-index, build_pages.js, sw.js/engine.js version bump.
Next: Mode 02 Add / Subtract Time.
