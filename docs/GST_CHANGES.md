# GST Calculator, Modes 01 to 07 (v1.99.142)

Merged into v1.99.141 from Elecmetric-GST-hsn-61-records.zip. Nothing existed to replace.

- Pages moved from `gst/<slug>/` to `calculators/<slug>/` (the registry only accepts /calculators/<id>/). Generators, head installer and tests were repointed. The package's own canonical / og:url / JSON-LD block was removed from the pages; the suite build supplies them.
- Registered in `tools/site_pages.json` (engineering-mathematics, C24-S07, next to the percentage and home-loan tools), the sitemap, search index, All Tools, master architecture. The Finance coming-soon hub lists three of them under "today".
- Engines, rate list, HSN seed and tests: `tools/gst_*`, `data/gst_hsn_seed.csv`, `tests/gst_*`. `node tests/run_gst_tests.js` runs 9 files (about 72,000 checks); page and report tests need jsdom.
- Test edits: report installer idempotency now compares two runs; the no-remote-resource check allows the site GTM tag.
- Package notes: `docs/GST_README.md` (rates, HSN coverage, rounding rules, items to confirm with a tax adviser).
