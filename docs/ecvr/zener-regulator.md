# ECVR: Zener Shunt Regulator

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | zener-regulator |
| Calculator version | 1.0.0 |
| Division | 24 Semiconductor Components |
| Public page | /calculators/zener-regulator/ |
| Risk category | B (Engineering): Semiconductor and power-electronics design values. [rule: division 24] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | dffe226ce7cc33d0 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Rs = (Vin − Vz) / (IL + Iz)     PR = (Vin − Vz)² / Rs     Pz(no load) = Vz × (Vin − Vz) / Rs |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Series resistor carries load plus Zener current: Rs=(Vin−Vz)/(IL+Iz). |
| Reference | Rs = (Vin − Vz) / (IL + Iz) PR = (Vin − Vz)² / Rs Pz(no load) = Vz × (Vin − Vz) / Rs |
| Method basis | textbook |
| Standard and edition | Not applicable: The ideal shunt-regulator resistor equation is a textbook circuit method. Component tolerance, surge, thermal and safe-operating-area limits are datasheet-specific. |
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

- Design at the lowest input voltage and highest load
- Zener voltage is constant over the current range

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Vin | Input voltage (minimum) | V | 12 | > 0, no maximum |
| Vz | Zener voltage | V | 5.1 | > 0, no maximum |
| IL | Maximum load current | mA | 20 | >= 0, no maximum |
| Iz | Minimum zener current | mA | 5 | > 0, no maximum |

## Output units

- Rs: Series resistor (Ω)
- Rstd: Next lower E24 value (Ω)
- Pr: Resistor power (W)
- Pz: Zener power with the load removed (W)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 15 of 15 passed (3 reference, 4 unit, 8 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 8 of 8 passed |
| ETAF boundary, invalid and extreme tests | 14 of 14 passed (1 boundary, 4 extreme, 8 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 8)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Vin":28.248,"Vz":5.557,"IL":16.626,"Iz":7.991}` | `{"Rs":"921.7613844","Rstd":"910","Pr":"0.558584347","Pz":"0.136796669"}` | `{"Rs":"921.7613844","Rstd":"910","Pr":"0.558584347","Pz":"0.136796669"}` |
| `{"Vin":14.818,"Vz":4.514,"IL":21.153,"Iz":9.701}` | `{"Rs":"333.9599404","Rstd":"330","Pr":"0.317919616","Pz":"0.139274956"}` | `{"Rs":"333.9599404","Rstd":"330","Pr":"0.317919616","Pz":"0.139274956"}` |
| `{"Vin":14.292,"Vz":7.74,"IL":43.931,"Iz":5.44}` | `{"Rs":"132.7094853","Rstd":"130","Pr":"0.323478792","Pz":"0.38213154"}` | `{"Rs":"132.7094853","Rstd":"130","Pr":"0.323478792","Pz":"0.38213154"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
