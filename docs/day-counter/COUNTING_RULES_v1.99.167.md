# Counting rules (decided for v1.99.167)

Elapsed duration ("days between", calendar duration): the end date is NOT counted by default (days = end - start).
Business days, weekdays and weekends: the start date AND the end date are counted by default (Monday to Friday = 5).
Every counting page has an "Include end date" checkbox, a live "Rule used" line under it, and always shows both counts.

| Page | Default for "Include end date" |
|---|---|
| Day Counter (Mode 01) | off; switches on when the type is changed to business days, until the visitor sets it themselves |
| Business Days (Mode 03) | on |
| Weekday and Weekend (Mode 05) | on |
| Calendar Duration (Mode 06) | off |

Consolidated pages (v1.99.167): `/calculators/week-number-calculator/` and `/calculators/holiday-calendar-calculator/` are noindex redirect stubs (meta refresh plus canonical, `data-redirect`) to `iso-week-number-calculator` and `holiday-calendar`. GitHub Pages cannot send a real HTTP 301, so these stubs are the site's standard redirect.
