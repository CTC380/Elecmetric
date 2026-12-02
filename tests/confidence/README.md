# Elecmetric Confidence Interval modes (01 to 08) with shared statistics engine

Eight self-contained calculator pages plus one shared JavaScript engine, built to be merged into the full Elecmetric suite one at a time.

## Folder layout

| Folder | What it holds |
|---|---|
| `engine/elecmetric-stats-engine.js` | The shared statistics engine. No dependencies. Browser global `window.ElecmetricStats`, and `module.exports` in Node. |
| `modes/` | The eight mode pages, wired to the engine file with `<script src="../engine/elecmetric-stats-engine.js">`. Use these when merging into the suite. |
| `standalone/` | The same eight pages with the engine copied inside each file. Open any one on its own, with no other file. |
| `tests/` | `engine.test.js` (engine against SciPy), `reference-values.json`, `modes.test.js` (optional browser simulation). |
| `index.html` | A simple launcher page linking to the eight modular pages. |

## The eight modes

| File | Mode | Methods |
|---|---|---|
| `ci-mode-01-mean-z.html` | Mean, population SD known | z-interval, one-sided bounds, finite population correction |
| `ci-mode-02-mean-t.html` | Mean, SD estimated | Student's t, one-sided bounds, finite population correction |
| `ci-mode-03-proportion.html` | One proportion | Wilson (default), Wald, Clopper-Pearson exact |
| `ci-mode-04-margin-of-error.html` | Margin of error and required sample size | z, t, Wald, Wilson; finite population correction |
| `ci-mode-05-two-means.html` | Two independent means | Welch (default), pooled variance |
| `ci-mode-06-paired-data.html` | Paired data | Paired t on the differences; lists, pairs or summary input |
| `ci-mode-07-two-proportions.html` | Two independent proportions | Newcombe hybrid score (default), Agresti-Caffo, Wald |
| `ci-mode-08-raw-data-analyzer.html` | Raw data | Paste, CSV table or file; t or z; mean interval plus chi-square interval for SD and variance |

Every mode has two-sided and one-sided intervals, a confidence-level comparison table, step-by-step working, copy and print buttons, and an assumptions section. Mode 08 also has a histogram, a data summary and a downloadable text report.

## Engine functions

Tail convention: functions take the **area in the tail**. For a two-sided interval at confidence C percent, pass `tail = (100 - C) / 200`. For a one-sided bound, pass `tail = (100 - C) / 100`.

| Function | Returns |
|---|---|
| `zUpper(tail)` | z with upper-tail area `tail` (0 < tail <= 0.5) |
| `qnorm(p)`, `pnorm(z)`, `dnorm(z)`, `erfc(x)` | Normal quantile, CDF, density, complementary error function |
| `tUpper(tail, df)` | Student t with upper-tail area `tail`; `df` may be non-integer (Welch) |
| `tTail(t, df)`, `dt(t, df)` | t upper-tail area (t >= 0) and density |
| `ibeta(x, a, b)`, `lgamma(x)`, `betacf(a, b, x)` | Regularised incomplete beta, log-gamma, beta continued fraction |
| `qbeta(p, a, b)` | Beta quantile (used for Clopper-Pearson limits) |
| `qchisqTail(prob, df, upper)` | Chi-square quantile; `upper = true` means `prob` is an upper-tail area |
| `gammaPQ(a, x)`, `dchisq(x, df)` | Regularised incomplete gamma `{p, q}` and chi-square density |

## Testing

- Engine: `node tests/engine.test.js` runs 502 checks against SciPy values. Worst relative error is about 2e-10 (t quantile at 100,000 degrees of freedom).
- Modes: each page has a "Reference cases checked in your browser" panel, 156 cases in total across the eight modes. References came from SciPy (normal, t, beta, chi-square), NumPy (quartiles, shape) and statsmodels (two-proportion intervals). `node tests/modes.test.js` (needs `npm install jsdom`) confirms that every modular page gives the same results as its standalone twin.

## Merging into the suite: things to know

1. **Branding and navigation.** Each page uses a plain-text "Elecmetric" header and the navy/orange palette from the repo's calculator pages. The logo, site navigation, footer, analytics and any schema.org markup are not included. The CSS is duplicated in each file; lift it into the suite's stylesheet when merging.
2. **Content-Security-Policy.** The standalone files carry a strict CSP meta tag. The modular files omit it, so the suite's own policy applies. It must allow the engine script (`script-src 'self'`).
3. **Test hooks.** Each page sets `window.__ciModeNN` (for example `window.__ciMode04`) so the test scripts can reach internal functions. Remove that last line from each page for production.
4. **Engine change flow.** The standalone copies embed the same engine code. If you edit the engine, edit `engine/elecmetric-stats-engine.js` and re-embed, or use the modular files only.
5. **Layout not visually checked.** The pages were tested in a simulated browser (jsdom) for calculation, input handling and error messages. Screen layout, charts and mobile rendering were not checked in a real browser, so please look at each page once before publishing.
6. **Reference panels are not an independent review.** They were written by the same author as the calculators. The reference values come from separate libraries, but a statistician or second engineer should review the methods text before the pages are relied on.

## Scope notes

- Statistical estimates for engineering and educational use. They do not replace acceptance criteria or testing requirements set by an applicable standard or contract.
- Not covered: relative risk or odds ratio, continuity-corrected Newcombe, more than two groups, bootstrap or other distribution-free intervals, and a normality test (Mode 08 shows skewness, kurtosis and a histogram but does not test normality).
