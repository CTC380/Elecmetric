# ECVR: Transformer Vector Group Calculator (Dyn11, Yd1, Yy0 and others)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | transformer-vector-group |
| Calculator version | 1.0.0 |
| Division | 13 Transformers |
| Public page | /calculators/transformer-vector-group/ |
| Risk category | B (Engineering): Transformer sizing and performance. [rule: division 13] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | be481be61ab9f013 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Line voltage ratio a = VH / VL     Winding voltage: delta Vw = V, star Vw = V / √3     Turns ratio N1 / N2 = VHw / VLw     Line current I = S / (√3 V)     Winding current: delta Iw = I / √3, star Iw = I     Phase shift = clock number × 30° (low side lags)     Link voltage = 2 sin(Δ / 2) × V |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Phase displacement from winding connections; line ratio vs turns ratio. |
| Reference | Line voltage ratio a = VH / VL Winding voltage: delta Vw = V, star Vw = V / √3 Turns ratio N1 / N2 = VHw / VLw Line current I = S / (√3 V) Winding current: delta Iw = I / √3, star Iw = I Phase shift = clock number × 30° (low side lags) Link voltage = 2 sin(Δ / 2) × V |
| Method basis | textbook |
| Standard and edition | IEC 60076-1, 2011 Ed 3.0 (public scope screened; licensed clause review pending) |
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

- A balanced three-phase transformer carrying its rated kVA, with VH and VL the rated no-load line-to-line voltages
- In a delta winding the winding voltage is the line voltage and the winding current is the line current divided by √3; in a star winding the winding voltage is the line voltage divided by √3 and the winding current is the line current
- The turns ratio is the ratio of the high-voltage winding voltage to the low-voltage winding voltage on one core limb, so it equals the line voltage ratio only for star-star and delta-delta groups
- The clock number is the hour at which the low-voltage line phasor stands when the high-voltage line phasor is at twelve (IEC 60076-1 convention), with positive sequence; each hour is 30°
- The comparison assumes both transformers have the same voltage ratio and the same phase sequence, and shows the voltage that would appear across the open paralleling link if the two secondaries had equal line voltages

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| grp | Vector group | choice | 0 | one of 0, 1, 2, 3, 4, 5, 6, 7, 8 |
| Vh | High-voltage line voltage VH (L-L) | kV | 11 | > 0, no maximum |
| Vl | Low-voltage line voltage VL (L-L) | V | 415 | > 0, no maximum |
| S | Rated power S | kVA | 1000 | > 0, no maximum |
| grp2 | Compare with a second group (to parallel with) | choice | 9 | one of 9, 0, 1, 2, 3, 4, 5, 6, 7, 8 |

## Output units

- a: Line voltage ratio VH / VL
- n: Turns ratio N1 / N2 (winding voltage ratio)
- clock: Clock number
- ang: Low-voltage side lags high-voltage side by (°)
- Vhw: High-voltage winding voltage (V)
- Vlw: Low-voltage winding voltage (V)
- Ih: High-voltage line current (A)
- Il: Low-voltage line current (A)
- Ihw: High-voltage winding current (A)
- Ilw: Low-voltage winding current (A)
- dang: Phase difference between the two groups (°)
- dv: Voltage across an open paralleling link (% of the low-voltage line voltage)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (7 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 61 of 61 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 61)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"grp":0,"Vh":6.8658,"Vl":386,"S":15493.2,"grp2":9}` | `{"a":"17.78704663","n":"30.80806848","clock":"11","ang":"330","Vhw":"6865.8","Vlw":"222.8572039","Ih":"1302.834803","Il":"23173.5834","Ihw":"752.1920242","Ilw":"23173.5834"}` | `{"a":"17.78704663","n":"30.80806848","clock":"11","ang":"330","Vhw":"6865.8","Vlw":"222.8572039","Ih":"1302.834803","Il":"23173.5834","Ihw":"752.1920242","Ilw":"23173.5834"}` |
| `{"grp":1,"Vh":11,"Vl":415,"S":3391.2,"grp2":2}` | `{"a":"26.5060241","n":"45.90978044","clock":"1","ang":"30","Vhw":"11000","Vlw":"239.6003617","Ih":"177.9918394","Il":"4717.855983","Ihw":"102.7636364","Ilw":"4717.855983","dang":"120","dv":"173.2050808"}` | `{"a":"26.5060241","n":"45.90978044","clock":"1","ang":"30","Vhw":"11000","Vlw":"239.6003617","Ih":"177.9918394","Il":"4717.855983","Ihw":"102.7636364","Ilw":"4717.855983","dang":"120","dv":"173.2050808"}` |
| `{"grp":0,"Vh":11,"Vl":415,"S":1000,"grp2":0}` | `{"a":"26.5060241","n":"45.90978044","clock":"11","ang":"330","Vhw":"11000","Vlw":"239.6003617","Ih":"52.48638811","Il":"1391.205468","Ihw":"30.3030303","Ilw":"1391.205468","dang":"0","dv":"0"}` | `{"a":"26.5060241","n":"45.90978044","clock":"11","ang":"330","Vhw":"11000","Vlw":"239.6003617","Ih":"52.48638811","Il":"1391.205468","Ihw":"30.3030303","Ilw":"1391.205468","dang":"0","dv":"0"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
