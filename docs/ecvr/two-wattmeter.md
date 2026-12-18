# ECVR: Two-Wattmeter Method Calculator (Total Power, Reactive Power and Power Factor of a Three-Phase Load from Two Readings)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | two-wattmeter |
| Calculator version | 1.0.0 |
| Division | 32 Testing and Measurement |
| Public page | /calculators/two-wattmeter/ |
| Risk category | B (Engineering): Test and measurement interpretation. [rule: division 32] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M7 Instrumentation and measurement |
| Regulatory-update process | Not applicable |
| Fingerprint | eb87cb5319f80b05 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | P = W1 + W2    Q = √3 (W1 − W2)    tan φ = √3 (W1 − W2) / (W1 + W2)    pf = cos φ    S = √(P² + Q²)    I = S / (√3 V)    Readings from a load: W = (S / √3) cos(30° ∓ φ) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): P=W1+W2, Q=√3(W1−W2); pf from tanφ=Q/P. |
| Reference | P = W1 + W2 Q = √3 (W1 − W2) tan φ = √3 (W1 − W2) / (W1 + W2) pf = cos φ S = √(P² + Q²) I = S / (√3 V) Readings from a load: W = (S / √3) cos(30° ∓ φ) |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook three-phase power measurement theory (Aron connection: P = W1 + W2, Q = sqrt 3 (W1 - W2)); no governing standard for the calculation (IEC 62053 and IEC 61010 meter and safety requirements are not applied) |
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

- A balanced three-wire three-phase load, with a wattmeter current coil in two lines and both voltage coils to the third line; balanced voltages and currents of one sequence
- The total P = W1 + W2 holds for an unbalanced load on three wires, but Q, the angle and the power factor from the readings assume balance
- The readings are taken as true real-power readings of ideal sinusoidal quantities; wattmeter errors, instrument transformer ratios and harmonics are not included
- Which wattmeter reads the larger value depends on the phase sequence and the lines used, so the calculator gives the larger and the smaller reading. For the usual sequence and connection, the lagging load makes the meter in the last line read the larger value
- A four-wire load, or any load with a neutral current, needs three wattmeters and is outside this method

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | Find | choice | 0 | one of 0, 1 |
| W1 | Wattmeter 1 reading | kW | 8 | no minimum, no maximum |
| W2 | Wattmeter 2 reading | kW | 4 | no minimum, no maximum |
| P | Total real power of the load | kW | 12 | no minimum, no maximum |
| pf | Power factor of the load | (none) | 0.8 | no minimum, no maximum |
| lt | Load type | choice | 0 | one of 0, 1 |
| V | Line voltage (L-L) | V | 415 | > 0, no maximum |

## Output units

- P: Total real power (kW)
- Q: Reactive power (positive lagging, negative leading) (kVAR)
- S: Apparent power (kVA)
- phi: Power angle (°)
- pf: Power factor
- Wbig: Larger reading (kW)
- Wsmall: Smaller reading (negative below pf 0.5) (kW)
- ratio: Smaller reading / larger reading
- I: Line current at the line voltage (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 25 of 25 passed (15 reference, 4 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 44 of 44 passed |
| ETAF boundary, invalid and extreme tests | 12 of 12 passed (5 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 44)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":0,"W1":3658.3261148460506,"W2":1783.2645154902652,"pf":0.8,"lt":1,"V":11000}` | `{"P":"5441.59063","Q":"-3247.701957","S":"6337.07161","phi":"30.83","pf":"0.8586916742","Wbig":"3658.326115","Wsmall":"1783.264515","ratio":"0.4874536768","I":"332.61"}` | `{"P":"5441.59063","Q":"-3247.701957","S":"6337.07161","phi":"30.83","pf":"0.8586916742","Wbig":"3658.326115","Wsmall":"1783.264515","ratio":"0.4874536768","I":"332.61"}` |
| `{"mode":0,"W1":116.91435288031003,"W2":1350.7375640662046,"pf":0.8,"lt":0,"V":11000}` | `{"P":"1467.651917","Q":"2137.044489","S":"2592.481687","phi":"55.52","pf":"0.5661185281","Wbig":"1350.737564","Wsmall":"116.9143529","ratio":"0.08655593506","I":"136.07"}` | `{"P":"1467.651917","Q":"2137.044489","S":"2592.481687","phi":"55.52","pf":"0.5661185281","Wbig":"1350.737564","Wsmall":"116.9143529","ratio":"0.08655593506","I":"136.07"}` |
| `{"mode":1,"P":17.319848563814254,"pf":0.9999619230641713,"lt":1,"V":400}` | `{"P":"17.31984856","Q":"-0.1511480286","S":"17.32050808","phi":"0.5","pf":"0.9999619231","Wbig":"8.703556959","Wsmall":"8.616291604","ratio":"0.9899735987","I":"25"}` | `{"P":"17.31984856","Q":"-0.1511480286","S":"17.32050808","phi":"0.5","pf":"0.9999619231","Wbig":"8.703556959","Wsmall":"8.616291604","ratio":"0.9899735987","I":"25"}` |

## Limitations: what is not checked

- Unbalanced loads (the total power holds but the reactive power, angle and power factor from the readings do not), four-wire loads and neutral current, which need three wattmeters, and unbalanced or distorted supply voltage.
- Wattmeter and instrument transformer errors and ratios, harmonics, and which meter reads the larger value for a given phase sequence and choice of lines (the calculator gives the larger and smaller reading only).
- The sign of the reactive power is taken from the load type selected, because the two readings alone do not show whether the load is lagging or leading.

## Open evidence gaps

- None recorded.
