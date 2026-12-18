# ECVR: Power Unit Converter (W, kW, MW, HP, PS)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | power-converter |
| Calculator version | 1.0.0 |
| Division | 36 Converters and Units |
| Public page | /calculators/power-converter/ |
| Risk category | B (Engineering): Power and energy conversions with converter models. [rule: division 36] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 64992d603c285ee1 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | 1 kW = 1000 W     1 MW = 1000 kW = 1,000,000 W     1 HP = 745.6999 W |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Power unit conversions from exact factors. |
| Reference | 1 kW = 1000 W 1 MW = 1000 kW = 1,000,000 W 1 HP = 745.6999 W |
| Method basis | textbook |
| Standard and edition | Not applicable: Unit conversion; no governing standard for the method |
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

- Real (active) power only
- A pure unit change: no voltage, current or power factor is involved

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Power | kW | 1 | > 0, no maximum |

## Output units

- w: Watts (W)
- kw: Kilowatts (kW)
- mw: Megawatts (MW)
- hp: Mechanical horsepower (HP)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 7 of 7 passed (4 reference, 1 unit, 2 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 28 of 28 passed |
| ETAF boundary, invalid and extreme tests | 4 of 4 passed (1 extreme, 2 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 28)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":0.001}` | `{"w":"1","kw":"0.001","mw":"0.000001","hp":"0.00134102209"}` | `{"w":"1","kw":"0.001","mw":"0.000001","hp":"0.00134102209"}` |
| `{"P":12000}` | `{"w":"12000000","kw":"12000","mw":"12","hp":"16092.26508"}` | `{"w":"12000000","kw":"12000","mw":"12","hp":"16092.26508"}` |
| `{"P":0.8,"PUnit":"MW"}` | `{"w":"800000","kw":"800","mw":"0.8"}` | `{"w":"800000","kw":"800","mw":"0.8"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
