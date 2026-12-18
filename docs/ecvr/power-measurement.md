# ECVR: Power Measurement from Meter Readings (Voltmeter, Ammeter, Wattmeter and Energy Meter)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | power-measurement |
| Calculator version | 1.0.0 |
| Division | 32 Testing and Measurement |
| Public page | /calculators/power-measurement/ |
| Risk category | B (Engineering): Test and measurement interpretation. [rule: division 32] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M7 Instrumentation and measurement |
| Regulatory-update process | Not applicable |
| Fingerprint | dcff8a68992da7ad (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Primary: V = V(meter) × VT ratio     I = I(meter) × CT ratio     P = W × VT ratio × CT ratio (× 3 if the wattmeter reads one phase); S = √3 V I (three-phase) or V I (single-phase)     pf = P / S     Q = √(S² − P²)     angle = acos(pf); Energy meter: E = (E2 − E1) × multiplying factor     Pavg = E / time     difference = (Pavg − P) / P |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Primary values = meter reading × VT/CT ratios; power from wattmeter or energy-meter constants. |
| Reference | Primary: V = V(meter) × VT ratio I = I(meter) × CT ratio P = W × VT ratio × CT ratio (× 3 if the wattmeter reads one phase) S = √3 V I (three-phase) or V I (single-phase) pf = P / S Q = √(S² − P²) angle = acos(pf) Energy meter: E = (E2 − E1) × multiplying factor Pavg = E / time difference = (Pavg − P) / P |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook relations for the voltmeter, ammeter and wattmeter method and for an energy meter average (S = V I, P = W times the ratios, pf = P / S). The calculator does not implement the accuracy classes or test methods of the instrument and energy meter standards; instrument and transformer errors are not included. |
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

- A balanced three-phase load with equal currents and voltages when the wattmeter reads one phase
- Sinusoidal voltage and current: with distortion the V × I product includes harmonic volt-amperes and the power factor shown is the total power factor, not the displacement power factor
- The instrument readings are taken together while the load is steady, and the instrument errors are not included
- The wattmeter reading is the real power of the load as connected; the burden of the instruments and the instrument transformer ratio and phase errors are not corrected
- The reactive power is the magnitude only; the reading does not show whether the load is lagging or leading
- The energy meter register does not roll over between the two readings

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| phase | Phase | choice | 3 | one of 3, 1 |
| V | Voltmeter reading (line-to-line for three-phase) | V | 415 | > 0, no maximum |
| I | Ammeter reading (line current) | A | 10 | > 0, no maximum |
| W | Wattmeter reading | kW | 5 | > 0, no maximum |
| wm | What the wattmeter reads | choice | 1 | one of 1, 2 |
| kv | Voltage transformer ratio (1 if connected directly) | (none) | 1 | > 0, no maximum |
| kc | Current transformer ratio (1 if connected directly) | (none) | 1 | > 0, no maximum |
| E1 | Energy meter reading at the start (set both readings equal to skip the check) | kWh | 1000 | >= 0, no maximum |
| E2 | Energy meter reading at the end | kWh | 1002.5 | >= 0, no maximum |
| T | Time between the two energy readings | min | 30 | >= 0, no maximum |
| mf | Energy meter multiplying factor | (none) | 1 | > 0, no maximum |

## Output units

- Vp: Primary voltage (V)
- Ip: Primary current (A)
- S: Apparent power (kVA)
- P: Real power (kW)
- pf: Power factor
- Q: Reactive power (kVAR)
- ang: Phase angle (degrees)
- dE: Energy used in the interval (kWh)
- Pavg: Average power from the energy meter (kW)
- dP: Energy meter average compared with the wattmeter (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 30 of 30 passed (6 reference, 6 unit, 18 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 35 of 35 passed |
| ETAF boundary, invalid and extreme tests | 31 of 31 passed (3 boundary, 9 extreme, 18 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 35)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"phase":1,"V":110,"I":295.07,"W":16.2157,"wm":1,"kv":1,"kc":1,"E1":12345.6,"E2":12346.986677,"T":5,"mf":1}` | `{"Vp":"110","Ip":"295.07","S":"32.4577","P":"16.2157","pf":"0.4995948573","Q":"28.1167808","ang":"60.02680041","dE":"1.386677","Pavg":"16.640124","dP":"2.617364653"}` | `{"Vp":"110","Ip":"295.07","S":"32.4577","P":"16.2157","pf":"0.4995948573","Q":"28.1167808","ang":"60.02680041","dE":"1.386677","Pavg":"16.640124","dP":"2.617364653"}` |
| `{"phase":1,"V":440,"I":127.75,"W":19.9407,"wm":1,"kv":1,"kc":5,"E1":12345.6,"E2":12345.6,"T":30,"mf":4000}` | `{"Vp":"440","Ip":"638.75","S":"281.05","P":"99.7035","pf":"0.3547536026","Q":"262.7704599","ang":"69.22165599"}` | `{"Vp":"440","Ip":"638.75","S":"281.05","P":"99.7035","pf":"0.3547536026","Q":"262.7704599","ang":"69.22165599"}` |
| `{"phase":1,"V":230,"I":5,"W":1.15,"wm":1,"kv":1,"kc":1,"E1":10,"E2":10,"T":30,"mf":1}` | `{"Vp":"230","Ip":"5","S":"1.15","P":"1.15","pf":"1","Q":"0","ang":"0"}` | `{"Vp":"230","Ip":"5","S":"1.15","P":"1.15","pf":"1","Q":"0","ang":"0"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
