# Elecmetric Technical Assurance Framework (ETAF)

The framework has four core evidence activities: formula documentation and checking, automated testing, technical peer review, and standards/source verification. External independent review remains available as an optional additional assurance activity. It is not required for any risk category, standards-based method, public status or release.

Public pages: `/assurance/`.

| File | Purpose |
|---|---|
| `tools/etaf/risk_rules.json` | Category A/B/C rules, each with a written consequence basis; no category requires external independent review |
| `tools/etaf/formula_checks.json`, `peer_reviews.json` | Formula-check and peer-review evidence records |
| `tools/etaf/external_reviews.json` | Optional external-review evidence; only used to claim the optional external-review status |
| `tools/etaf/golden.json` | Regression snapshot of default-input outputs |
| `tools/etaf/derivations.json` | AI-drafted, unreviewed formula sources and derivations printed in each ECVR; award no status |
| `tools/etaf/proposed_reviewers.json` | Potential contacts for optional review; not an engagement or requirement |
| `docs/ecvr/*.md` | One Calculation Verification Record per calculator (generated) |
| `docs/etaf/*.csv` | Risk register, review queues and optional external-review candidates |

Commands: `node tools/etaf_build.js` (regenerate), `--check` (gate), `--update-golden` (accept changed outputs; add a `revisions.json` entry first). A change to a calculator's formula, inputs or code changes its fingerprint and makes any recorded review stale. Do not run `tools/build_pages.js` on a tree whose footers were removed by hand: it restores them.
