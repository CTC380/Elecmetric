# ECVR: Generator kVA Selection

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | generator-kva |
| Calculator version | 1.0.0 |
| Division | 14 Generators |
| Public page | /calculators/generator-sizing/ |
| Risk category | B (Engineering): Generator and alternator sizing. [rule: division 14] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 76ff60e8e086dc4b (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | S = P / pf × (1 + margin)     I = S / (√3 × V) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): S=P/pf with margin; I=S/(√3V). |
| Reference | S = P / pf × (1 + margin) I = S / (√3 × V) |
| Method basis | simplified: Sizing estimate; starting and transient loads need a full study |
| Standard and edition | ISO 8528-1, 2018 Ed 3 (published edition; Ed 4 DIS was under development at review date) (public scope screened; licensed clause review pending) |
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

- Three-phase, continuous or standby duty as rated
- Running load only
- Standard sizes (kVA): 10, 15, 20, 30, 40, 50, 62.5, 75, 100, 125, 150, 200, 250, 320, 400, 500, 625, 750, 1000, 1250, 1500, 2000, 2500

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Running load | kW | 400 | > 0, no maximum |
| pf | Power factor | (none) | 0.8 | > 0, <= 1 |
| m | Design margin (%) | (none) | 25 | >= 0, <= 100 |
| V | Line voltage (L-L) | V | 415 | > 0, no maximum |

## Output units

- Sr: Required rating (kVA)
- Ss: Next standard size (kVA)
- I: Rated current at that size (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (2 reference, 2 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 67 of 67 passed |
| ETAF boundary, invalid and extreme tests | 18 of 18 passed (5 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 67)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":1778.469,"pf":0.841,"m":17.13,"V":415}` | `{"Sr":"2476.956884","Ss":"2500","I":"3478.01367"}` | `{"Sr":"2476.956884","Ss":"2500","I":"3478.01367"}` |
| `{"P":250.01,"pf":1,"m":0,"V":415}` | `{"Sr":"250.01","Ss":"320","I":"445.1857497"}` | `{"Sr":"250.01","Ss":"320","I":"445.1857497"}` |
| `{"P":3000,"pf":0.8,"m":25,"V":415}` | `{"Sr":"4687.5"}` | `{"Sr":"4687.5"}` |

## Limitations: what is not checked

- Motor starting, transient voltage and frequency dip, harmonics and altitude or temperature derating.

## Open evidence gaps

- None recorded.
