# ECVR: Thevenin-Norton Equivalent Calculator

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | thevenin-norton |
| Calculator version | 1.0.0 |
| Division | 04 DC Circuits |
| Public page | /calculators/thevenin-norton/ |
| Risk category | B (Engineering): Circuit analysis feeding design work. [rule: division 04] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | d6b72d7b0b431638 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Divider: Vth = Vs R2 / (R1 + R2)     Rth = R3 + R1 R2 / (R1 + R2)     Measured: Vth = Voc     Rth = Voc / Isc; Norton: IN = Vth / Rth = Isc     Load: IL = Vth / (Rth + RL)     VL = IL RL     PL = IL² RL     Pmax = Vth² / (4 Rth) at RL = Rth |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Vth is open-circuit voltage, Rth the equivalent looking in; In=Vth/Rth. |
| Reference | Divider: Vth = Vs R2 / (R1 + R2) Rth = R3 + R1 R2 / (R1 + R2) Measured: Vth = Voc Rth = Voc / Isc Norton: IN = Vth / Rth = Isc Load: IL = Vth / (Rth + RL) VL = IL RL PL = IL² RL Pmax = Vth² / (4 Rth) at RL = Rth |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook circuit theorem (Thevenin and Norton equivalents of a resistive network, maximum power transfer); no governing standard for the calculation |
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

- Linear circuit with resistive parts only, so the equivalents hold at every load
- The Thevenin and Norton equivalents are the same source seen two ways: IN = Vth / Rth
- The load is a plain resistor connected across the terminals; the equivalent gives the load values only, not the power or current inside the original circuit
- The maximum-power figure is for a load that can be matched to Rth; it delivers half the source power to the load (50 % share)
- Measured values need the same sign convention: Isc flows out of the terminal that is positive for Voc

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | Circuit given as | choice | 0 | one of 0, 1 |
| Vs | Source voltage Vs (divider circuit) | V | 12 | no minimum, no maximum |
| R1 | Series resistor R1 (from the source) | Ω | 4 | >= 0, no maximum |
| R2 | Shunt resistor R2 (to the common line) | Ω | 12 | >= 0, no maximum |
| R3 | Series resistor R3 (to the load terminals) | Ω | 2 | >= 0, no maximum |
| Voc | Open-circuit voltage Voc (measured) | V |  | no minimum, no maximum; optional |
| Isc | Short-circuit current Isc (measured) | A |  | no minimum, no maximum; optional |
| RL | Load resistance RL | Ω | 10 | >= 0, no maximum |

## Output units

- Vth: Thevenin voltage Vth (V)
- Rth: Thevenin resistance Rth (Ω)
- In: Norton current IN (A)
- IL: Load current (A)
- VL: Load voltage (V)
- PL: Load power (W)
- Pm: Maximum power the terminals can deliver (W)
- eta: Share of the equivalent source power reaching the load (%)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 23 of 23 passed (9 reference, 5 unit, 9 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 23 of 23 passed (4 boundary, 7 extreme, 11 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":0,"Vs":365.4,"R1":175.43,"R2":17.59,"R3":263.47,"RL":493.53}` | `{"Vth":"33.29906745","Rth":"279.4570153","In":"0.1191563125","IL":"0.04307843055","VL":"21.26049783","PL":"0.9158688791","Pm":"0.991948522","eta":"63.84712682"}` | `{"Vth":"33.29906745","Rth":"279.4570153","In":"0.1191563125","IL":"0.04307843055","VL":"21.26049783","PL":"0.9158688791","Pm":"0.991948522","eta":"63.84712682"}` |
| `{"mode":0,"Vs":152.55,"R1":143.67,"R2":107.82,"R3":159.6,"RL":172.58}` | `{"Vth":"65.40196827","Rth":"221.194892","In":"0.2956757621","IL":"0.166089737","VL":"28.66376682","PL":"4.760757493","Pm":"4.834444202","eta":"43.82707061"}` | `{"Vth":"65.40196827","Rth":"221.194892","In":"0.2956757621","IL":"0.166089737","VL":"28.66376682","PL":"4.760757493","Pm":"4.834444202","eta":"43.82707061"}` |
| `{"mode":1,"Voc":-191.21,"Isc":-30.283,"RL":270.26}` | `{"Vth":"-191.21","Rth":"6.314103622","In":"-30.283","IL":"-0.6913517842","VL":"-186.8447332","PL":"129.1754397","Pm":"1447.603108","eta":"97.71703007"}` | `{"Vth":"-191.21","Rth":"6.314103622","In":"-30.283","IL":"-0.6913517842","VL":"-186.8447332","PL":"129.1754397","Pm":"1447.603108","eta":"97.71703007"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
