# Elecmetric Age & Date of Birth Calculator: all six modes

Drop the contents into the repo root. Tests: `node tests/run_age_tests.js` (about 318,000 checks, 0 failed when this was built).

| Mode | Page | Builder | Page script |
|---|---|---|---|
| 01 Exact Age | `calculators/age-calculator/` | `tools/build_age_page.py` | `tools/age_ui.js` |
| 02 Age on Any Date | `calculators/age-on-date-calculator/` | `tools/build_age_on_date_page.py` | `tools/age_on_date_ui.js` |
| 03 Next Birthday | `calculators/next-birthday-calculator/` | `tools/build_next_birthday_page.py` | `tools/next_birthday_ui.js` |
| 04 Age Difference | `calculators/age-difference-calculator/` | `tools/build_age_difference_page.py` | `tools/age_difference_ui.js` |
| 05 Age Eligibility & Cut-off | `calculators/age-eligibility-calculator/` | `tools/build_age_eligibility_page.py` | `tools/age_eligibility_ui.js` |
| 06 Bulk Age | `calculators/bulk-age-calculator/` | `tools/build_bulk_age_page.py` | `tools/age_bulk_ui.js` |

All modes share one engine, `tools/age_engine.js` (day-number date arithmetic, no time zones). Each builder rebuilds its page from the Date Calculator shell (`calculators/date-calculator/index.html`) plus the engine and the page script; rebuild all six after any engine change (`for b in tools/build_*age*.py tools/build_next_birthday_page.py; do python3 $b; done`).

Tests and independent vectors (Python datetime/calendar, cross-checked with dateutil.relativedelta for Mode 01): `tests/age_test.js`, `age_date_test.js`, `next_birthday_test.js`, `age_difference_test.js`, `age_eligibility_test.js`, `age_bulk_test.js`, the four `gen_*_vectors.py` generators and their `*_vectors.json` files.

## Conventions (published on every page)
- Age in years = completed birthdays; months and days counted from the last birthday, keeping its day of month or the last day of a shorter month (28 Feb to 31 Mar = 1 month 3 days)
- 29 February birth: user chooses 28 February (default) or 1 March for common years
- Nominal hours, minutes, seconds are labelled as such; no time zones; dates 0001-01-01 to 9999-12-31
- Mode 05 uses only limits the user enters (no exam presets); relaxation in whole years; two maximum-age wordings; "check the official notice" statement
- Mode 06: up to 20,000 rows and 5 MB, read in the browser; CSV download guards names starting with = + - @
- Dates of birth and names never leave the browser and are not sent to analytics

## Still to add yourself (not done here)
- `tools/site_pages.json` registration for the six age pages (`site_pages_test` reports them unregistered until then)
- sitemap, search index, service-worker cache list, category entry (the pages use the breadcrumb Everyday Life & Home > Date; change it if you create a separate Date & Time category)

## Update after the CEO-document check (fixes 1, 2, 3, 5, 6)
- Mode 06 Bulk Age: Download Excel (.xlsx) added (dependency-free writer in `tools/age_engine.js`: `toXlsx`, `crc32`; real Excel dates, frozen header row, filter, a Notes sheet; names are stored as text so they can never run as formulas). The results table now has a search box, a Show filter (all, problems, eligible, not eligible) and sortable headings (name, age, next birthday). Downloads always contain every row in the original order.
- All pages: `<link rel="canonical">`, `og:url`, BreadcrumbList and FAQPage JSON-LD, added by `python3 tools/add_age_seo.py [origin]` (default https://elecmetric.com; paths are `/calculators/<slug>/`). It reads the visible FAQ and breadcrumb, and is safe to run again. Run it after the builders and the suite's build_nav pass.
- New companion page `calculators/age-in-days-calculator/` (`tools/build_age_in_days_page.py`, `tools/age_in_days_ui.js`): days old, weeks, days around the birthday, day-count milestones with a custom day count. It is built from the Mode 01 page as its shell, so build Mode 01 first. All seven pages link to it ("Also · Age in Days").
- Mode 01 page: new sections "What is an age calculator?", "How leap years affect age calculations", "How to calculate age on a specific date" and "How to calculate age eligibility"; the two out-of-date "planned / will use" sentences were rewritten.
- Tests: `tests/age_xlsx_test.js` (75 checks) and `tests/age_days_test.js` (101,350 checks against Python datetime vectors from `tests/gen_age_days_vectors.py`); `node tests/run_age_tests.js` now runs eight files.
- Still yours to do: register the seven pages in `tools/site_pages.json`, sitemap, search index, `sw.js`, category entry. The URL path is still `/calculators/...` (not `/date-time/...`).
