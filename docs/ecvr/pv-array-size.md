# ECVR: Solar PV Array Size from Energy Need

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | pv-array-size |
| Calculator version | 1.0.0 |
| Division | 25 Solar PV |
| Public page | /calculators/solar-pv-sizing/ |
| Risk category | B (Engineering): Photovoltaic sizing and yield. [rule: division 25] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | ed05d4ebfa54fbee (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Parray = E / (PSH × PR)     modules = Parray / Pmodule, rounded up |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Parray=E/(PSH×PR); modules rounded up. |
| Reference | Parray = E / (PSH × PR) modules = Parray / Pmodule, rounded up |
| Method basis | simplified: Sizing estimate from an energy need |
| Standard and edition | IEC 62548-1, 2023 + AMD1:2025, consolidated version (public scope screened; licensed clause review pending) |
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

- PSH is the daily irradiation on the module plane in kWh/m²
- Performance ratio covers temperature, soiling, cable and inverter losses

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| E | Daily energy needed | kWh | 30 | > 0, no maximum |
| psh | Peak sun hours per day | (none) | 5 | >= 0.5, <= 9 |
| pr | Performance ratio | (none) | 0.75 | >= 0.3, <= 1 |
| Pm | Module rating | W | 550 | > 0, no maximum |

## Output units

- Pa: Array rating (kW)
- nm: Modules needed

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 11 of 11 passed (1 reference, 2 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 19 of 19 passed (6 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"E":75.883,"psh":5.833,"pr":0.69,"Pm":550}` | `{"Pa":"18.85399663","nm":"35"}` | `{"Pa":"18.85399663","nm":"35"}` |
| `{"E":41.485,"psh":4.9,"pr":0.786,"Pm":450}` | `{"Pa":"10.7714078","nm":"24"}` | `{"Pa":"10.7714078","nm":"24"}` |
| `{"E":162.682,"psh":6.146,"pr":0.689,"Pm":550}` | `{"Pa":"38.41737838","nm":"70"}` | `{"Pa":"38.41737838","nm":"70"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
