# ECVR: AGL CCR Input Power and Annual Energy

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | agl-ccr-input-energy |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/agl-ccr-input-energy/ |
| Risk category | B (Engineering): Airport lighting design and energy quantities. [rule: division 35] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | 07681fc03946823c (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Pin = Pout / ηCCR     S = Pin / pf     Q = S × sin(acos pf)     E = Pin × hours     Cost = E × tariff |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Input power is output over CCR efficiency; apparent power S=P/pf and Q=S·sin(acos pf). Energy is power × hours and cost is energy × tariff. |
| Reference | Pin = Pout / ηCCR S = Pin / pf Q = S × sin(acos pf) E = Pin × hours Cost = E × tariff |
| Method basis | textbook |
| Standard and edition | IEC 61820-3-2; FAA AC 150/5345-10H, IEC 61820-3-2:2023; FAA AC 150/5345-10H (public scope screened; licensed clause review pending) |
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

- Efficiency and power factor are constant at the load entered
- Input power factor is the figure at this load, not at full load
- Hours are for the brightness step entered, so cost each step separately and add them

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Po | CCR output load | kW | 3.713 | > 0, no maximum |
| ec | CCR efficiency | (none) | 0.9 | > 0.5, <= 1 |
| pf | CCR input power factor | (none) | 0.9 | > 0, <= 1 |
| h | Hours of operation per year | (none) | 4380 | > 0, <= 8760 |
| tar | Energy tariff per kWh | (none) | 8 | >= 0, no maximum |

## Output units

- Pin: CCR input power (kW)
- S: CCR input apparent power (kVA)
- Q: CCR input reactive power (kVAR)
- E: Annual energy (kWh)
- cost: Annual running cost

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 13 of 13 passed (2 reference, 1 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 25 of 25 passed |
| ETAF boundary, invalid and extreme tests | 23 of 23 passed (7 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 25)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Po":20.538,"ec":0.753,"pf":0.772,"h":6570,"tar":10.82}` | `{"Pin":"27.2749004","S":"35.33018186","Q":"22.45665956","E":"179196.0956","cost":"1938901.755"}` | `{"Pin":"27.2749004","S":"35.33018186","Q":"22.45665956","E":"179196.0956","cost":"1938901.755"}` |
| `{"Po":27.034,"ec":0.976,"pf":0.66,"h":2190,"tar":19.96}` | `{"Pin":"27.69877049","S":"41.96783408","Q":"31.52899","E":"60660.30738","cost":"1210779.735"}` | `{"Pin":"27.69877049","S":"41.96783408","Q":"31.52899","E":"60660.30738","cost":"1210779.735"}` |
| `{"Po":28.396,"ec":0.818,"pf":0.919,"h":8760,"tar":2.35}` | `{"Pin":"34.71393643","S":"37.77359786","Q":"14.89252539","E":"304094.0831","cost":"714621.0954"}` | `{"Pin":"34.71393643","S":"37.77359786","Q":"14.89252539","E":"304094.0831","cost":"714621.0954"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
