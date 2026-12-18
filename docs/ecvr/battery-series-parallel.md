# ECVR: Battery Series-Parallel Bank

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | battery-series-parallel |
| Calculator version | 1.0.0 |
| Division | 15 Batteries and UPS |
| Public page | /calculators/battery-series-parallel/ |
| Risk category | B (Engineering): Battery and UPS sizing and runtime. [rule: division 15] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 1aa7fc3c8eb81800 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | V = ns × Vc     Ah = np × Ahc     E = V × Ah |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Series cells add voltage, parallel strings add capacity; energy is V·Ah. |
| Reference | V = ns × Vc Ah = np × Ahc E = V × Ah |
| Method basis | textbook |
| Standard and edition | Not applicable: Series voltage and parallel capacity are basic circuit relationships. Battery chemistry, cell arrangement and safety standards may apply to a project, but no single standard governs this generic relationship calculator. |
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
| Standards Referenced | No |

## Assumptions

- Identical batteries at the same state of charge

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Vc | Battery or cell voltage | V | 12 | > 0, no maximum |
| Ahc | Battery capacity | Ah | 100 | > 0, no maximum |
| ns | Batteries in series per string | (none) | 4 | >= 1, <= 500 |
| np | Parallel strings | (none) | 2 | >= 1, <= 100 |

## Output units

- Vb: Bank voltage (V)
- Ahb: Bank capacity (Ah)
- E: Bank energy (kWh)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 12 of 12 passed (2 reference, 2 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 19 of 19 passed (6 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Vc":2,"Ahc":110.063,"ns":6,"np":8}` | `{"Vb":"12","Ahb":"880.504","E":"10.566048"}` | `{"Vb":"12","Ahb":"880.504","E":"10.566048"}` |
| `{"Vc":12,"Ahc":141.564,"ns":6,"np":4}` | `{"Vb":"72","Ahb":"566.256","E":"40.770432"}` | `{"Vb":"72","Ahb":"566.256","E":"40.770432"}` |
| `{"Vc":12,"Ahc":173.307,"ns":25,"np":1}` | `{"Vb":"300","Ahb":"173.307","E":"51.9921"}` | `{"Vb":"300","Ahb":"173.307","E":"51.9921"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
