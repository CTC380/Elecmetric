# ECVR: AGL Circuit Load with Failed Lamps

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | agl-lamp-failure-load |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/agl-lamp-failure-load/ |
| Risk category | C (Critical): Circuit behaviour when lamps fail. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | 1369a2ae83ea4d30 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | P0 = n × Plamp / ηT + I² R L     Pf = (n − f) × Plamp / ηT + f × Popen + I² R L     Vout = Pf / I |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Each failed lamp is replaced by its open-circuit (shorting) load, so series load changes by f·(Popen−Plamp/ηT); output voltage is load over the constant loop current. |
| Reference | P0 = n × Plamp / ηT + I² R L Pf = (n − f) × Plamp / ηT + f × Popen + I² R L Vout = Pf / I |
| Method basis | simplified: Open-secondary transformer treated as a fixed input power; the real value depends on the core design |
| Standard and edition | IEC 61820-1-2; FAA AC 150/5345-47C, IEC 61820-1-2:2024; FAA AC 150/5345-47C (22 July 2011) (public scope screened; licensed clause review pending) |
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

- Each failed lamp leaves its transformer drawing a fixed open-secondary power
- Resistive series circuit, power factor near unity
- Current held at the circuit value by the CCR

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| n | Fittings on the circuit | (none) | 60 | >= 1, <= 500 |
| f | Failed lamps (open circuit) | (none) | 3 | >= 0, <= 500 |
| Pl | Lamp power per fitting | W | 45 | > 0, no maximum |
| et | Isolating transformer efficiency | (none) | 0.85 | > 0.5, <= 1 |
| Pm | Transformer input power with the secondary open | W | 10 | >= 0, no maximum |
| I | Circuit current | A | 6.6 | > 0, no maximum |
| L | Series cable loop length | m | 4000 | > 0, no maximum |
| R | Series cable resistance | Ω/km | 3.08 | > 0, no maximum |

## Output units

- P0: Circuit load, all lamps working (kW)
- Pf: Circuit load with failed lamps (kW)
- dP: Change in load (W)
- pd: Change as % of the working load
- Vf: CCR output voltage with failed lamps (V)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 24 of 24 passed (3 reference, 5 unit, 16 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 30 of 30 passed |
| ETAF boundary, invalid and extreme tests | 34 of 34 passed (9 boundary, 8 extreme, 16 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 30)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"n":53,"f":38,"Pl":109.8,"et":0.668,"Pm":7.8,"I":6.35,"L":8604,"R":4.548}` | `{"P0":"10.28953607","Pf":"4.339828287","dP":"-5949.707784","pd":"-57.82289642","Vf":"683.4375255"}` | `{"P0":"10.28953607","Pf":"4.339828287","dP":"-5949.707784","pd":"-57.82289642","Vf":"683.4375255"}` |
| `{"n":372,"f":212,"Pl":66.9,"et":0.631,"Pm":11.3,"I":3.84,"L":1484,"R":6.58}` | `{"P0":"39.58424022","Pf":"19.50313658","dP":"-20081.10365","pd":"-50.73004694","Vf":"5078.941817"}` | `{"P0":"39.58424022","Pf":"19.50313658","dP":"-20081.10364","pd":"-50.73004694","Vf":"5078.941817"}` |
| `{"n":346,"f":132,"Pl":189.5,"et":0.893,"Pm":12.1,"I":6.05,"L":10903,"R":1.984}` | `{"P0":"74.21506116","Pf":"47.80106295","dP":"-26413.99821","pd":"-35.59115602","Vf":"7901.00214"}` | `{"P0":"74.21506116","Pf":"47.80106295","dP":"-26413.99821","pd":"-35.59115602","Vf":"7901.00214"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
