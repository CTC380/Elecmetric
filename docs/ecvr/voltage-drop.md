# ECVR: Voltage Drop

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | voltage-drop |
| Calculator version | 1.0.0 |
| Division | 09 Voltage Drop |
| Public page | /calculators/voltage-drop/ |
| Risk category | B (Engineering): Voltage drop is a design check on cable length and size. [rule: division 09] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M2 Cable engineering |
| Regulatory-update process | Not applicable |
| Fingerprint | 8d0e3ec0d688a37d (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Vd = √3 × I × L × (R cos φ + X sin φ) / n     (single-phase: 2 × I × L × (…) / n; n = conductors per phase in parallel) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Vd=√3·I·L·(R cosφ+X sinφ)/n for three-phase (factor 2 single-phase). |
| Reference | Vd = √3 × I × L × (R cos φ + X sin φ) / n (single-phase: 2 × I × L × (…) / n; n = conductors per phase in parallel) |
| Method basis | textbook |
| Standard and edition | IEC 60364-5-52, 2009 + A1:2024, consolidated Ed 3.1 (public scope screened; licensed clause review pending) |
| Calculation author | Elecmetric project (author) |
| Technical reviewer | Rahul Sharma, Electrical Engineer (Elecmetric; Internal reviewer) |
| Review date | 2026-12-14 |
| Next review date | 2028-12-14 |
| Test status | Pass |

## Public statuses

| Status | Awarded |
|---|---|
| Formula Documented | Yes |
| Formula Checked | No |
| Tests Passed | Yes |
| Technical Peer-Reviewed | Yes |
| Standards Referenced | Yes |

## Assumptions

- Balanced load
- Power factor is lagging (inductive); a leading load is not supported and its magnitude would overstate the drop
- R and X are per-km values for one conductor, supplied by the user
- Parallel conductors are identical, the same length and share the current equally; mutual effects between them are ignored
- Single-phase uses out-and-return path, percentage taken on the given voltage

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| I | Load current | A | 160.4 | > 0, no maximum |
| L | Route length | m | 120 | > 0, no maximum |
| R | Cable resistance | Ω/km | 0.246 | > 0, no maximum |
| X | Cable reactance | Ω/km | 0.08 | >= 0, no maximum |
| V | System voltage (L-L) | V | 400 | > 0, no maximum |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| phase | Phase | choice | 3 | one of 3, 1 |
| n | Conductors per phase in parallel | choice | 1 | one of 1, 2, 3, 4, 5, 6, 7, 8, 9 |

## Output units

- Vd: Voltage drop (V)
- pct: Drop as % of system voltage

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 22 of 22 passed (5 reference, 5 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 20 of 20 passed |
| ETAF boundary, invalid and extreme tests | 22 of 22 passed (3 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 20)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"I":11.892,"L":282.866,"R":2.162,"X":0.099,"V":400,"pf":0.981,"phase":1}` | `{"Vd":"14.39811207","pct":"3.599528018"}` | `{"Vd":"14.39811207","pct":"3.599528018"}` |
| `{"I":821.348,"L":519.405,"R":1.351,"X":0.102,"V":415,"pf":0.944,"phase":1,"n":8}` | `{"Vd":"139.6086946","pct":"33.6406493"}` | `{"Vd":"139.6086946","pct":"33.6406493"}` |
| `{"I":587.229,"L":399.317,"R":1.117,"X":0.052,"V":415,"pf":0.88,"phase":3,"n":9}` | `{"Vd":"45.47333871","pct":"10.95743101"}` | `{"Vd":"45.47333871","pct":"10.95743101"}` |

## Limitations: what is not checked

- Whether the cable carries the current (ampacity).
- The permitted drop for your circuit type and edition of the wiring rules.
- Mutual effects between parallel conductors and unbalanced loads.

## Open evidence gaps

- None recorded.
