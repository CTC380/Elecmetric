# ECVR: AGL Isolating Transformer Current and Loading

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | agl-isolating-transformer |
| Calculator version | 1.0.0 |
| Division | 35 Airport and AGL |
| Public page | /calculators/agl-isolating-transformer/ |
| Risk category | C (Critical): Isolating transformer loading on an aviation lighting circuit. [rule: override] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M6 Airfield ground lighting |
| Regulatory-update process | Not applicable |
| Fingerprint | 82f4840127363f89 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Is = Ip × Isr / Ipr     Vs = Plamp / Is     Pin = Plamp / ηT     Vp = Pin / Ip     Loading = Plamp / Prated |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Secondary current is primary current × (secondary/primary rated current); lamp voltage is lamp power over secondary current; input power is lamp power over transformer efficiency. |
| Reference | Is = Ip × Isr / Ipr Vs = Plamp / Is Pin = Plamp / ηT Vp = Pin / Ip Loading = Plamp / Prated |
| Method basis | textbook |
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

- Ideal current ratio: the secondary current follows the primary current in the ratio of the rated currents
- Lamp power is the figure at the secondary current, taken as a fixed power
- Resistive load, power factor near unity

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Ip | Circuit (primary) current | A | 6.6 | > 0, no maximum |
| Ipr | Rated primary current | A | 6.6 | > 0, no maximum |
| Isr | Rated secondary current | A | 6.6 | > 0, no maximum |
| Pl | Lamp power at that secondary current | W | 45 | > 0, no maximum |
| Pt | Transformer rating | W | 100 | > 0, no maximum |
| et | Transformer efficiency | (none) | 0.85 | > 0.5, <= 1 |

## Output units

- Is: Secondary lamp current (A)
- Vs: Lamp voltage (V)
- Pin: Input power from the series circuit (W)
- Vp: Primary voltage drop (V)
- pct: Transformer loading (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 19 of 19 passed (2 reference, 5 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 25 of 25 passed |
| ETAF boundary, invalid and extreme tests | 21 of 21 passed (2 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 25)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Ip":2.8,"Ipr":20,"Isr":6.6,"Pl":87.7,"Pt":65,"et":0.722}` | `{"Is":"0.924","Vs":"94.91341991","Pin":"121.468144","Vp":"43.38148002","pct":"134.9230769"}` | `{"Is":"0.924","Vs":"94.91341991","Pin":"121.468144","Vp":"43.38148002","pct":"134.9230769"}` |
| `{"Ip":6.6,"Ipr":6.6,"Isr":10,"Pl":140.1,"Pt":300,"et":0.964}` | `{"Is":"10","Vs":"14.01","Pin":"145.3319502","Vp":"22.01999246","pct":"46.7"}` | `{"Is":"10","Vs":"14.01","Pin":"145.3319502","Vp":"22.01999246","pct":"46.7"}` |
| `{"Ip":5.5,"Ipr":20,"Isr":6.6,"Pl":164.2,"Pt":45,"et":0.911}` | `{"Is":"1.815","Vs":"90.46831956","Pin":"180.2414929","Vp":"32.77118052","pct":"364.8888889"}` | `{"Is":"1.815","Vs":"90.46831956","Pin":"180.2414929","Vp":"32.77118052","pct":"364.8888889"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
