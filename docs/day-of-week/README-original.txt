ELECMETRIC - DAY OF THE WEEK CALCULATOR, MODES 01-06
Built 3 December 2026 against Elecmetric-v1_99_152.

WHAT IS IN THIS ZIP
calculators/   six finished pages, each a self-contained index.html
tools/         the engine and mode cores as standalone, readable source
tests/         Node test scripts and reference data (no installs needed)

HOW TO ADD TO THE SUITE
Copy the six folders in calculators/ into your suite's calculators/ folder.
Every link between modes is relative (../slug/), so they work once all six are in place.

  Mode  Folder (under calculators/)       Page
  01    day-of-the-week-calculator        Weekday Finder
  02    monthly-calendar                  Monthly Calendar
  03    day-of-week-in-future-years       Future-Year Comparison
  04    iso-week-number-calculator        ISO Week Number
  05    leap-year-calculator              Leap Year & Day Number
  06    zeller-weekday-calculator         Mathematical Weekday (Zeller)

The pages use the same site chrome as add-subtract-date-calculator
(header, footer, styles, service-worker registration). Each page carries its own
copy of the engine inline, so no extra script file has to be deployed.

STILL TO DO ON YOUR SIDE (not touched by these files)
- register the six slugs in the Everyday Life & Home category page, search index and sitemap
- the Related links point to date-calculator, add-subtract-date-calculator,
  basic-calculator, percentage-calculator and scientific-calculator (all exist in v1.99.152)

THE ENGINE (tools/)
  date_engine.js     ElecDate: the suite's date engine, unchanged from v1.99.152.
                     Whole-day numbers since 1970-01-01, Gregorian, years 1-9999.
                     This text is embedded verbatim in every page.
  weekday_core.js    ElecWeekday: weekday, day of year, leap year, quarter, ISO week,
                     Gregorian AND Julian calendars, Zeller cross-check. Used by Modes 01, 02, 03, 05, 06.
  iso_week_core.js   ElecIso: ISO 8601 week dates from week-1 Mondays, independent of
                     ElecDate.isoWeek. Used by Mode 04.
  zeller_steps.js    ElecZeller: Zeller's congruence with every intermediate value. Used by Mode 06.
If you change an engine file, the same text must be changed inside the pages that embed it.

TESTS (tests/)   Run from inside tests/ with:  node test_weekday_core.js  (and the other three)
  test_weekday_core.js  weekday vs browser UTC dates and Zeller, Gregorian samples for years 1-9999,
                        every day 1582-2400, Julian round-trips, 1582 calendar reform, boundary years
  test_iso_week.js      ISO week/year/weekday for every day 1900-2100 and sampled years 1-9999,
                        and the week count of all 9,998 years, against Python's isocalendar
  test_leap_year.js     leap rule for years 1-10000 vs Python, range-count formula, day counts
                        1 Jan to 1 Jan in both calendars, day of year two ways
  test_zeller.js        step-by-step Zeller vs the engine for every month of every year 1-9999, both calendars
All four print ALL PASS.

CONVENTIONS
- Gregorian is the default; before 15 Oct 1582 it is the proleptic Gregorian calendar.
- ISO weekday: Monday = 1 ... Sunday = 7. ISO weeks are shown for Gregorian dates only.
- Zeller numbering: h = 0 is Saturday.
- Dates are whole calendar days: no time of day, no time zone.

NOTE ON THE SOURCE DOCUMENT
The Day of the Week Calculator CEO decision document gives ISO week 32 for 15 August 1947.
The correct value is week 33 (confirmed by Python and by these pages).
