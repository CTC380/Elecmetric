# ECVR: Solar PV Energy Yield

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | pv-energy |
| Calculator version | 1.0.0 |
| Division | 25 Solar PV |
| Public page | /calculators/pv-energy/ |
| Risk category | B (Engineering): Photovoltaic sizing and yield. [rule: division 25] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 348d8591645928b6 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | E(day) = P × peak sun hours × PR     E(year) = E(day) × 365 |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): E=P×peak sun hours×PR. |
| Reference | E(day) = P × peak sun hours × PR E(year) = E(day) × 365 |
| Method basis | simplified: Yield estimate from a performance ratio |
| Standard and edition | IEC 61724-1, 2021 Ed 2.0 (public scope screened; licensed clause review pending) |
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

- Average day over the year
- No degradation or shading beyond the PR

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Array size (peak) | kW | 100 | > 0, no maximum |
| psh | Peak sun hours per day | (none) | 5.5 | > 0, <= 12 |
| pr | Performance ratio | (none) | 0.78 | > 0, <= 1 |

## Output units

- Ed: Energy per day (kWh)
- Ey: Energy per year (kWh)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 9 of 9 passed (2 reference, 1 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 14 of 14 passed (4 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":338.849,"psh":5.442,"pr":0.792}` | `{"Ed":"1460.460876","Ey":"533068.2199"}` | `{"Ed":"1460.460876","Ey":"533068.2199"}` |
| `{"P":414.833,"psh":3.288,"pr":0.677}` | `{"Ed":"923.408302","Ey":"337044.0302"}` | `{"Ed":"923.408302","Ey":"337044.0302"}` |
| `{"P":176.733,"psh":3.642,"pr":0.684}` | `{"Ed":"440.2645248","Ey":"160696.5516"}` | `{"Ed":"440.2645248","Ey":"160696.5516"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
