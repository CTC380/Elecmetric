# ECVR: Transistor Base Resistor

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | bjt-base-resistor |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/bjt-base-resistor/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 964acd6f5e54561f (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ib = k × Ic / hFE     Rb = (Vin − Vbe) / Ib |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Saturation requires Ib ≥ Ic/hFE; an overdrive factor k gives Ib=k·Ic/hFE and Rb=(Vin−Vbe)/Ib. |
| Reference | Ib = k × Ic / hFE Rb = (Vin − Vbe) / Ib |
| Method basis | textbook |
| Standard and edition | Not applicable: The base-current/resistor calculation is a textbook approximation. Transistor gain, saturation voltage, switching and temperature limits must be taken from the device datasheet. |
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

- Transistor used as a switch, not an amplifier
- Vbe about 0.7 V for silicon

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Vin | Drive voltage | V | 5 | > 0, no maximum |
| Vbe | Base-emitter voltage | V | 0.7 | >= 0.3, <= 1.2 |
| Ic | Collector current | mA | 100 | > 0, no maximum |
| hfe | Minimum current gain hFE | (none) | 100 | >= 1, no maximum |
| k | Overdrive factor | (none) | 2 | >= 1, no maximum |

## Output units

- Ib: Base current (mA)
- Rb: Base resistor (Ω)
- Rstd: Next lower E24 value (Ω)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (3 reference, 3 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 21 of 21 passed (5 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Vin":10.081,"Vbe":0.65,"Ic":462.501,"hfe":50,"k":2.291}` | `{"Ib":"21.19179582","Rb":"445.0307128","Rstd":"430"}` | `{"Ib":"21.19179582","Rb":"445.0307128","Rstd":"430"}` |
| `{"Vin":3.01,"Vbe":0.654,"Ic":122.266,"hfe":200,"k":2.211}` | `{"Ib":"1.35165063","Rb":"1743.053972","Rstd":"1600"}` | `{"Ib":"1.35165063","Rb":"1743.053972","Rstd":"1600"}` |
| `{"Vin":10.111,"Vbe":0.733,"Ic":176.776,"hfe":200,"k":2.264}` | `{"Ib":"2.00110432","Rb":"4686.412351","Rstd":"4300"}` | `{"Ib":"2.00110432","Rb":"4686.412351","Rstd":"4300"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
