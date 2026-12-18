# Mean, Median, Mode & Range Calculator: files and wiring

Built against Elecmetric v1.99.152. Unzip over the project root; nothing existing is overwritten. One engine, `tools/mmmr_engine.js`, powers all five modes (the CEO brief: one validated engine, never a second one). It is also the engine the full Statistics Calculator should call.

## Mode 01 (Mean Calculator), added
| File | Role |
|---|---|
| `tools/mmmr_engine.js` | Engine, no DOM. Exact rational arithmetic (BigInt). `Mmmr.parse(text)`, `Mmmr.core(values)` (mean, median, mode, range, frequency table, all exact), `Mmmr.mean(text, {dp})` (Mode 01 result with working, checks, extreme-value panel, CSV) |
| `tools/mmmr_mean_client.js` | Page script |
| `tools/mmmr_mean_page.js` | Builds the page: `node tools/mmmr_mean_page.js` (or `sh tools/build_mmmr_pages.sh`) |
| `tools/mmmr_modes.js` | Shared Mode 01-05 strip. Set the fifth field of a mode to `true` when you add it |
| `calculators/mean-calculator/index.html` | Built page (self-contained: the engine is inlined) |
| `tests/mmmr_test.js` | Run: `node tests/mmmr_test.js` (7,296 checks) |
| `tests/gen_mmmr_vectors.py` / `mmmr_vectors.json` | 297 independent vectors (Python Fraction by hand, and the `statistics` module, which must agree) |

## Mode 02 (Median Calculator), added
Unzip over the project root; it replaces the Mode 01 files (the engine gains `Mmmr.runMedian`; the mode strip now links Mode 02, so `calculators/mean-calculator/index.html` is rebuilt and replaced too).
| File | Role |
|---|---|
| `tools/mmmr_median_client.js`, `tools/mmmr_median_page.js` | Page script and builder (`sh tools/build_mmmr_pages.sh` rebuilds Modes 01 and 02) |
| `calculators/median-calculator/index.html` | Built page |
| `tools/mmmr_engine.js`, `tools/mmmr_modes.js`, `tests/mmmr_test.js` | Updated (9,138 checks; all 297 independent vectors also run through `runMedian`) |
Behaviour: sorts the values, marks the middle value (odd count) or the two middle values (even count, with their exact average), shows positions, working, an extreme-value panel (median without the largest and without the smallest value, mean for comparison), and checks that count the values below and above the median without using the sorted order. Lists over 200 values show a 41-value window around the middle (the full median is still exact). Register it as for Mode 01.

## Mode 03 (Mode Calculator), added
Unzip over the project root. It replaces the Mode 01 and 02 files (the mode strip now links Mode 03, so those pages are rebuilt); the engine gains `Mmmr.runMode` and `Mmmr.parseCat`. `sh tools/build_mmmr_pages.sh` rebuilds Modes 01 to 03; `sh tests/run_mmmr_tests.sh` runs 11,595 checks (all 297 independent vectors also run through `runMode`).
| File | Role |
|---|---|
| `tools/mmmr_mode_client.js`, `tools/mmmr_mode_page.js` | Page script and builder |
| `calculators/mode-calculator/index.html` | Built page |
Behaviour: reports every value tied for the highest frequency (unimodal, bimodal, multimodal) or "no repeated mode"; frequency table with percent and cumulative percent, ordered by value or most frequent first (first 200 rows shown and exported); self-checks include an independent recount. Numbers are compared exactly (1.10, 1.1, 1e0 and 3/3 are one value). **Categories (text)** is a separate option: separated by commas, semicolons or new lines, spaces kept inside a category, case ignored by default (tick box), up to 200 characters each; the page keeps the first spelling it meets. Categories never feed mean, median or range (brief decision 7). Numbers typed as categories get a notice.

## Mode 04 (Range Calculator), added
Unzip over the project root. It replaces the Mode 01 to 03 files (the mode strip now links Mode 04, so those pages are rebuilt); the engine gains `Mmmr.runRange`. `sh tools/build_mmmr_pages.sh` rebuilds Modes 01 to 04; `sh tests/run_mmmr_tests.sh` runs 13,747 checks (all 297 independent vectors also run through `runRange`).
| File | Role |
|---|---|
| `tools/mmmr_range_client.js`, `tools/mmmr_range_page.js` | Page script and builder |
| `calculators/range-calculator/index.html` | Built page |
Behaviour: minimum, maximum and range (exact), the position(s) of the smallest and largest values in the list as entered (all ties), sorted values with both extremes marked (lists over 200 show the 20 smallest and 20 largest), working, range as a percentage of the mean (only when the mean is positive), an extreme-value panel (range without the largest and without the smallest value), and checks including a scan in entry order and a floating-point difference.
The brief asks the page to link the Standard Deviation, Variance and IQR calculators. In v1.99.152 only `calculators/standard-deviation-calculator/` exists, so the builder links that one (it adds a link only if the folder exists) and the text names variance and the interquartile range without a link. When you add those calculators, add them to the `related` list in `tools/mmmr_range_page.js` and rebuild.

## Mode 05 (Four-Measure Analysis), added: the suite is complete
Unzip over the project root. It replaces the Mode 01 to 04 files (the mode strip now links all five modes, so those pages are rebuilt); the engine gains `Mmmr.runAll`, `Mmmr.runImpact` and `Mmmr.tenTimesMax`. `sh tools/build_mmmr_pages.sh` rebuilds all five pages; `sh tests/run_mmmr_tests.sh` runs 16,521 checks (all 297 independent vectors run through every mode).
| File | Role |
|---|---|
| `tools/mmmr_all_client.js`, `tools/mmmr_all_page.js` | Page script and builder |
| `calculators/mean-median-mode-range-calculator/index.html` | Built page: the suite's main URL |
Behaviour: four result tiles (mean, median, mode with classification, range), additional information (sum, count, minimum, maximum, sorted data), frequency table, calculation explanation, copy, `.txt` and `.csv` export, decimal precision, history, checks. `runAll` takes every number from the single-mode builders (`mean`, `runMedian`, `runMode`, `runRange`), so this page cannot disagree with Modes 01 to 04.
**Outlier Impact Comparison** (the brief's recommended differentiator): your data is the original; add values, remove values (each listed value removes one matching observation), or both; "Add 10 x the largest value" fills in an extreme observation. It shows mean, median, mode and range before and after, the percentage change for mean, median and range where the original is not zero ("changed" or "unchanged" for the mode), a sentence saying which measures moved, and a before/after bar chart scaled per measure (so it shows how far each measure moved, not its size). The brief's example gives mean 22.142857 -> 128,505.875, median 23 -> 23, modes 23 and 38 unchanged, range 36 -> 1,027,890. Nothing is removed automatically. The comparison and its `.csv` can be copied or saved; history restores the added and removed values too.

## Registering the five pages (not done in this zip)
New folders: `mean-calculator`, `median-calculator`, `mode-calculator`, `range-calculator`, `mean-median-mode-range-calculator` (the main page; suggested title/description are already in each page). The existing `mean-median-mode` (12-box) page is untouched; consider linking it to the new suite or retiring it later.

## Not done, so nothing in your suite changes until you decide
Version bump, `sw.js` cache list, `search-index.js`, `sitemap.xml`, `tools/site_pages.json`, `tools/master_architecture.json` (the breadcrumb trail comes from it; the page carries a Statistics & Data Analysis trail until you register it), All Tools register, `docs/` counts, and adding `mmmr_test.js` to `run_tests.js` / `ci_suite.js`. Copy the entries the Scientific Notation pages have in each of those. I did not run the full suite, the deploy guard or the link-graph test.

## Behaviour to know
- Every value is exact. 0.1 + 0.2 + 0.3 is 0.6, 1/3 + 1/3 + 1/3 is 1. Rounding happens once, at display, half away from zero, on the exact value; the decimal places setting never changes the calculation.
- Automatic precision: exact when the decimal ends within 30 places, else 6 places with the exact fraction shown (155/7 = 22.142857). A non-zero result that would show as 0.000000 is shown exactly (if it ends) or to 6 significant digits, with a scientific form beside it.
- Input: commas, spaces, tabs, new lines, semicolons; negatives, +5, .5, 5., E-notation, fractions (3/4). A comma cannot be a thousands separator; 1,000 is two values and the page warns. Limits: 100,000 values, 400 characters per value, exponent within +-300.
- Mode rule used by the engine for Mode 03: every value tied for the highest frequency is returned; one distinct value is unimodal (5, 5, 5, 5 gives 5); highest frequency 1 with two or more distinct values is "no repeated mode"; otherwise 1 mode unimodal, 2 bimodal, 3 or more multimodal. So 1, 1, 2, 2 is bimodal.
- The extreme-value panel (3 or more values) shows the mean without the largest and without the smallest value and the median. "Pulled" means the mean differs from the median by at least a tenth of the range. Nothing is removed from the calculation.
- Ids on the page are `nu-*`, as in the Log and Scientific Notation modes. History key `elecmetric.mmmr.mean.history`.

## Found while building: the existing Scientific Notation page builders no longer work on this shell
`calculators/bcd-converter/index.html` now opens its content with `<main id="main" class="w">`. `tools/sn_*_page.js` look for `<main class="w">`, so they match nothing: running `node tools/sn_conv_page.js` on v1.99.152 writes a page that still has the BCD heading and content. The committed Scientific Notation pages are fine; only a rebuild breaks them. The new `mmmr_*_page.js` builders match `<main[^>]*>` and keep the shell's own opening tag. The same one-line change (`/<main[^>]*>[\s\S]*?<\/main>/`) fixes the five `sn_*_page.js` files if you rebuild them.
