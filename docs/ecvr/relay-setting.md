# ECVR: Overcurrent Relay Setting Calculator (Pick-up, TMS and High-set)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | relay-setting |
| Calculator version | 1.0.0 |
| Division | 16 Protection |
| Public page | /calculators/relay-setting/ |
| Risk category | C (Critical): Protective devices and settings decide whether a fault is cleared safely. [rule: division 16] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 0522db945566aa99 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Is = kpu × IL     Relay secondary = Is × (CT secondary / CT primary)     Plug setting = Is / CT primary × 100%     M = I / Is     t = TMS × k / (M^α − 1)     TMS = t × (M^α − 1) / k     TMS to set = exact TMS rounded up to the next relay step     High-set = ki × downstream fault current |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Pick-up = factor × load current; secondary setting scaled by CT ratio. |
| Reference | Is = kpu × IL Relay secondary = Is × (CT secondary / CT primary) Plug setting = Is / CT primary × 100% M = I / Is t = TMS × k / (M^α − 1) TMS = t × (M^α − 1) / k TMS to set = exact TMS rounded up to the next relay step High-set = ki × downstream fault current |
| Method basis | textbook |
| Standard and edition | IEC 60255-151, 2009 Ed 1.0 (public scope screened; licensed clause review pending) |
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

- The IEC 60255-151 operating curve t = TMS × k / ((I / Is)^α − 1), with the constants of the chosen curve and a relay that follows the standard shape exactly; a relay maker may show a different curve, so use the maker's equation or chart for the final setting
- The pick-up factor, the required time and the high-set factor are your design inputs (from the load, the grading study and your utility rule); this calculator does not choose them and does not grade one relay against another
- The fault currents are primary amperes at the relay, taken as steady (the symmetrical RMS value), with the CT carrying them without saturating
- The TMS is rounded up to the next multiple of the relay step (0.025 unless you change it), so the operating time at the maximum fault is never shorter than the time you asked for; rounding to the nearest step could pick a faster setting and cut the grading margin. If the exact TMS is above the relay maximum, the time you asked for cannot be reached and a warning says so

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| curve | Relay curve (IEC 60255-151) | choice | 0 | one of 0, 1, 2, 3 |
| IL | Maximum load current IL | A | 200 | > 0, no maximum |
| ctp | CT primary rating | A | 300 | > 0, no maximum |
| cts | CT secondary rating | choice | 1 | one of 1, 5 |
| kpu | Pick-up factor over load current | (none) | 1.3 | >= 1, <= 5 |
| Ifmax | Maximum fault current at the relay | A | 4000 | > 0, no maximum |
| Ifmin | Minimum fault current at the end of the protected zone | A | 1200 | > 0, no maximum |
| tt | Required operating time at the maximum fault | s | 0.4 | > 0, no maximum |
| tstep | Relay TMS step (smallest increment) | (none) | 0.025 | > 0, <= 1 |
| tmax | Relay maximum TMS | (none) | 1.5 | > 0, <= 1000 |
| Ifd | Fault current at the next device downstream (for the high-set) | A | 2500 | > 0, no maximum |
| ki | High-set factor over the downstream fault | (none) | 1.3 | >= 1, <= 5 |

## Output units

- Is: Pick-up current Is (primary) (A)
- Iss: Pick-up at the relay (CT secondary) (A)
- plug: Plug setting (% of CT rating)
- M: Plug setting multiplier at the maximum fault, Ifmax / Is
- TMS: Time multiplier setting needed (exact)
- TMSs: TMS to set (rounded up to the relay step)
- tset: Operating time at the maximum fault with that TMS (s)
- tdiff: Achieved time minus required time (negative = too fast) (s)
- Mmin: Sensitivity at the minimum fault, Ifmin / Is
- tmin: Operating time at the minimum fault (s)
- Ihs: High-set (instantaneous) pick-up (primary) (A)
- Ihss: High-set pick-up at the relay (CT secondary) (A)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 37 of 37 passed (11 reference, 6 unit, 20 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 49 of 49 passed |
| ETAF boundary, invalid and extreme tests | 41 of 41 passed (10 boundary, 10 extreme, 20 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 49)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"curve":1,"IL":495.8,"ctp":100,"cts":1,"kpu":1.54,"Ifmax":12590.3,"Ifmin":2031.7,"tt":0.67,"tstep":0.025,"tmax":1.5,"Ifd":7433.9,"ki":1.53}` | `{"Is":"763.532","Iss":"7.63532","plug":"763.532","M":"16.48955119","TMS":"0.7687406887","TMSs":"0.775","tset":"0.6754553357","Mmin":"2.660923183","Ihs":"11373.867","Ihss":"113.73867","tdiff":"0.005455335727","tmin":"6.299207637"}` | `{"Is":"763.532","Iss":"7.63532","plug":"763.532","M":"16.48955119","TMS":"0.7687406887","TMSs":"0.775","tset":"0.6754553357","Mmin":"2.660923183","Ihs":"11373.867","Ihss":"113.73867","tdiff":"0.005455335727","tmin":"6.299207637"}` |
| `{"curve":2,"IL":575.8,"ctp":150,"cts":5,"kpu":1.5,"Ifmax":51386,"Ifmin":6124.1,"tt":0.41,"tstep":0.025,"tmax":1.5,"Ifd":14494.9,"ki":1.2}` | `{"Is":"863.7","Iss":"28.79","plug":"575.8","M":"59.49519509","TMS":"18.13572597","TMSs":"1.5","tset":"0.03391096672","Mmin":"7.090540697","Ihs":"17393.88","Ihss":"579.796","tdiff":"-0.3760890333","tmin":"2.435274099"}` | `{"Is":"863.7","Iss":"28.79","plug":"575.8","M":"59.49519509","TMS":"18.13572597","TMSs":"1.5","tset":"0.03391096672","Mmin":"7.090540697","Ihs":"17393.88","Ihss":"579.796","tdiff":"-0.3760890333","tmin":"2.435274099"}` |
| `{"curve":2,"IL":80,"ctp":100,"cts":1,"kpu":1.1,"Ifmax":3000,"Ifmin":500,"tt":0.8,"tstep":0.025,"tmax":1.5,"Ifd":1500,"ki":1.3}` | `{"Is":"88","Iss":"0.88","plug":"88","M":"34.09090909","TMS":"11.61190083","TMSs":"1.5","tset":"0.1033422536","Mmin":"5.681818182","Ihs":"1950","Ihss":"19.5","tdiff":"-0.6966577464","tmin":"3.835942144"}` | `{"Is":"88","Iss":"0.88","plug":"88","M":"34.09090909","TMS":"11.61190083","TMSs":"1.5","tset":"0.1033422536","Mmin":"5.681818182","Ihs":"1950","Ihss":"19.5","tdiff":"-0.6966577464","tmin":"3.835942144"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
