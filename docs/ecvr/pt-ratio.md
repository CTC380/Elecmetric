# ECVR: Voltage Transformer (PT) Ratio Calculator

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | pt-ratio |
| Calculator version | 1.0.0 |
| Division | 32 Testing and Measurement |
| Public page | /calculators/pt-ratio/ |
| Risk category | B (Engineering): Test and measurement interpretation. [rule: division 32] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M7 Instrumentation and measurement |
| Regulatory-update process | Not applicable |
| Fingerprint | f1506843b74abfbb (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ratio: K = Vpn / Vsn     Secondary = Primary / K     Primary = Secondary × K; Ratio test: actual ratio Ka = Vtp / Vts     ratio error = (K Vts − Vtp) / Vtp × 100%; Burden: loading = Sc / Sn × 100%     secondary current = Sc / Vsn |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): K=Vpn/Vsn; secondary = primary/K. |
| Reference | Ratio: K = Vpn / Vsn Secondary = Primary / K Primary = Secondary × K Ratio test: actual ratio Ka = Vtp / Vts ratio error = (K Vts − Vtp) / Vtp × 100% Burden: loading = Sc / Sn × 100% secondary current = Sc / Vsn |
| Method basis | textbook |
| Standard and edition | Not applicable: The calculator applies the rated ratio (primary divided by secondary voltage), the usual ratio-error definition and a simple burden percentage. It does not implement the accuracy classes, voltage factors, phase displacement limits or test procedures of the instrument transformer standards; the 80% to 120% voltage and 25% to 100% burden ranges in the warnings are common class conditions to confirm in the project edition. |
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

- The ratio is the rated primary divided by the rated secondary voltage; a three-phase value is converted with the same ratio when the PT is connected line to line, and a star-connected PT rated on phase voltages has the same ratio
- The ratio error follows the usual definition: a positive value means the secondary voltage is higher than the rated ratio predicts
- The secondary current is the connected burden divided by the rated secondary voltage, for one winding with a unity-power-factor approximation; the burden power factor is not used
- The accuracy class limits, the phase displacement and the voltage factor of the PT are not applied
- The primary and secondary voltages are single-winding values; a residual (open-delta) winding is not covered

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| Vpn | Rated primary voltage (as on the nameplate) | V | 11000 | > 0, no maximum |
| Vsn | Rated secondary voltage (as on the nameplate) | V | 110 | > 0, no maximum |
| mode | What to find | choice | 1 | one of 1, 2 |
| Vx | Voltage to convert (primary for the first choice, secondary reading for the second) | V | 10500 | > 0, no maximum |
| Vtp | Ratio test: primary voltage applied (0 to skip the ratio error) | V | 10500 | >= 0, no maximum |
| Vts | Ratio test: secondary voltage measured (0 to skip the ratio error) | V | 104.7 | >= 0, no maximum |
| Sn | Rated burden (0 to skip the burden check) | VA | 50 | >= 0, no maximum |
| Sc | Connected burden | VA | 30 | >= 0, no maximum |

## Output units

- K: Rated ratio (primary ÷ secondary)
- Vp: Primary voltage (V)
- Vs: Secondary voltage (V)
- pct: Primary voltage as a percentage of the rated primary
- Ka: Actual ratio from the test
- eps: Ratio error (%)
- load: Connected burden as a percentage of the rated burden
- Is: Secondary current drawn by the connected burden (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 25 of 25 passed (4 reference, 7 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 29 of 29 passed |
| ETAF boundary, invalid and extreme tests | 26 of 26 passed (4 boundary, 7 extreme, 14 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 29)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"Vpn":22000,"Vsn":115,"mode":2,"Vx":86.816,"Vtp":20530,"Vts":107.2353,"Sn":25,"Sc":7.8}` | `{"K":"191.3043478","Vp":"16608.27826","Vs":"86.816","pct":"75.49217391","Ka":"191.4481519","eps":"-0.0751138313","load":"31.2","Is":"0.06782608696"}` | `{"K":"191.3043478","Vp":"16608.27826","Vs":"86.816","pct":"75.49217391","Ka":"191.4481519","eps":"-0.0751138313","load":"31.2","Is":"0.06782608696"}` |
| `{"Vpn":22000,"Vsn":63.5085,"mode":1,"Vx":12598.8,"Vtp":18930.1,"Vts":54.44,"Sn":0,"Sc":0}` | `{"K":"346.410323","Vp":"12598.8","Vs":"36.3695859","pct":"57.26727273","Ka":"347.7240999","eps":"-0.3778216405"}` | `{"K":"346.410323","Vp":"12598.8","Vs":"36.3695859","pct":"57.26727273","Ka":"347.7240999","eps":"-0.3778216405"}` |
| `{"Vpn":132000,"Vsn":110,"mode":2,"Vx":110,"Vtp":132000,"Vts":110.2,"Sn":100,"Sc":80}` | `{"K":"1200","Vp":"132000","Vs":"110","pct":"100","Ka":"1197.822142","eps":"0.1818181818","load":"80","Is":"0.7272727273"}` | `{"K":"1200","Vp":"132000","Vs":"110","pct":"100","Ka":"1197.822142","eps":"0.1818181818","load":"80","Is":"0.7272727273"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
