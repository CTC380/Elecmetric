# ECVR: Transformer kVA Selection

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | transformer-sizing |
| Calculator version | 1.0.0 |
| Division | 13 Transformers |
| Public page | /calculators/transformer-sizing/ |
| Risk category | B (Engineering): Transformer sizing and performance. [rule: division 13] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 3c92a36da011bb4c (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | S = P / pf × (1 + growth) / loading     I = S / (√3 × V) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): S=P/pf×(1+growth)/loading. |
| Reference | S = P / pf × (1 + growth) / loading I = S / (√3 × V) |
| Method basis | simplified: Selection from a standard-size list; harmonics, starting and ambient not modelled |
| Standard and edition | IEC 60076-1; IEC 60076-7, IEC 60076-1:2011 Ed 3.0; IEC 60076-7:2018 Ed 2.0 (public scope screened; licensed clause review pending) |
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

- Balanced three-phase load
- Standard sizes: 25, 50, 63, 100, 160, 200, 250, 315, 400, 500, 630, 800, 1000, 1250, 1600, 2000, 2500, 3150 kVA

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Connected running load | kW | 450 | > 0, no maximum |
| pf | Power factor | (none) | 0.9 | > 0, <= 1 |
| g | Future growth (%) | (none) | 10 | >= 0, <= 200 |
| ld | Target loading | (none) | 0.8 | >= 0.3, <= 1 |
| V | Secondary voltage (L-L) | V | 415 | > 0, no maximum |

## Output units

- Sr: Required rating (kVA)
- Ss: Next standard size (kVA)
- I: Secondary full-load current (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 14 of 14 passed (2 reference, 2 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 67 of 67 passed |
| ETAF boundary, invalid and extreme tests | 24 of 24 passed (8 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 67)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":1712.6,"pf":0.961,"g":10,"ld":0.738,"V":415}` | `{"Sr":"2656.249559","Ss":"3150","I":"4382.297224"}` | `{"Sr":"2656.249559","Ss":"3150","I":"4382.297224"}` |
| `{"P":400,"pf":1,"g":0,"ld":1,"V":400}` | `{"Sr":"400","Ss":"400"}` | `{"Sr":"400","Ss":"400"}` |
| `{"P":4000,"pf":0.9,"g":10,"ld":0.8,"V":400}` | `{"Sr":"6111.111111"}` | `{"Sr":"6111.111111"}` |

## Limitations: what is not checked

- Harmonics (K-rating), motor starting and ambient temperature.
- Impedance, losses and cooling class: take them from the transformer data sheet.

## Open evidence gaps

- None recorded.
