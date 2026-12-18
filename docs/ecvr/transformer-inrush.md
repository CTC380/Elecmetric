# ECVR: Transformer Inrush Current Estimator (Peak Inrush, Rated Peak, Decay and Instantaneous Relay Setting Check)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | transformer-inrush |
| Calculator version | 1.0.0 |
| Division | 13 Transformers |
| Public page | /calculators/transformer-inrush/ |
| Risk category | B (Engineering): Transformer sizing and performance. [rule: division 13] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | 82f2d02a67e82717 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | In = S / (√3 V)    Ipeak = k In    Irated peak = √2 In    Ipeak / Irated peak = k / √2    Ipeak(t) = Ipeak e^(−t/τ)    time to the rated peak = τ ln(k / √2)    setting margin = Iset / Ipeak |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Peak inrush = multiple × rated peak current with exponential decay. |
| Reference | In = S / (√3 V) Ipeak = k In Irated peak = √2 In Ipeak / Irated peak = k / √2 Ipeak(t) = Ipeak e^(−t/τ) time to the rated peak = τ ln(k / √2) setting margin = Iset / Ipeak |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook transformer energisation theory (rated current from kVA and voltage, peak as a user-supplied multiple of rated current, one-exponential decay); no governing standard for the calculation (IEC 60076 and the relay or fuse manufacturer inrush data are not applied, and the 6 to 12 range is a common practice guide) |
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

- A three-phase transformer energised from the supply side with the other winding open; the multiple k is the highest peak of the three phases and is taken from the manufacturer for the side being energised
- The peaks of successive cycles fall as an exponential with one time constant. Real inrush decays more slowly as the core comes out of saturation, so the decay shown is an estimate and a recording or the manufacturer curve should be used where the timing matters
- The first peak depends on the point on the voltage wave at switching and on the residual flux, so the value of k is a worst-case multiple and not a prediction for one switching
- The setting check compares the instantaneous pickup with the peak value of the inrush. Relays that measure the RMS of the fundamental, or that are restrained by second harmonic, can ride through a peak above the setting, and that is not modelled
- The supply impedance, the other transformers on the same bus (sympathetic inrush) and the switching device are not modelled

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| S | Transformer rating | kVA | 1000 | > 0, no maximum |
| V | Voltage of the winding being energised (L-L) | V | 11000 | > 0, no maximum |
| k | Inrush multiple of rated current (k) | (none) | 10 | > 0, <= 40 |
| tau | Decay time constant | s | 0.5 | > 0, <= 60 |
| t | Time after energising to check | s | 1 | >= 0, no maximum |
| Iset | Instantaneous overcurrent setting on this winding | A | 600 | > 0, no maximum |

## Output units

- In: Rated current of the winding (A)
- Irp: Rated peak current (rated current × √2) (A)
- Ipk: Peak inrush current (k × rated current) (A)
- r: Peak inrush as a multiple of the rated peak
- tr: Time for the peak to fall to the rated peak (s)
- Ipt: Peak inrush remaining after the chosen time (A)
- m: Setting as a multiple of the peak inrush
- mn: Setting as a multiple of rated current

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 33 of 33 passed (16 reference, 5 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 38 of 38 passed |
| ETAF boundary, invalid and extreme tests | 24 of 24 passed (5 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 38)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"S":250,"V":230,"k":19.49,"tau":1.051,"t":0.87,"Iset":6508.1}` | `{"In":"627.5546404","Irp":"887.4962836","Ipk":"12231.03994","r":"13.78151117","Ipt":"5345.17302","m":"0.5320970278","mn":"10.37057107","tr":"2.757117647"}` | `{"In":"627.5546404","Irp":"887.4962836","Ipk":"12231.03994","r":"13.78151117","Ipt":"5345.17302","m":"0.5320970278","mn":"10.37057107","tr":"2.757117647"}` |
| `{"S":630,"V":132000,"k":5.82,"tau":3.029,"t":2.43,"Iset":25.5}` | `{"In":"2.755535376","Irp":"3.8969155","Ipk":"16.03721589","r":"4.115361467","Ipt":"7.189826559","m":"1.590051551","mn":"9.254100029","tr":"4.285207088"}` | `{"In":"2.755535376","Irp":"3.8969155","Ipk":"16.03721589","r":"4.115361467","Ipt":"7.189826559","m":"1.590051551","mn":"9.254100029","tr":"4.285207088"}` |
| `{"S":100,"V":415,"k":12,"tau":0.2,"t":0.5,"Iset":1500}` | `{"In":"139.1205468","Irp":"196.7461641","Ipk":"1669.446562","r":"8.485281374","Ipt":"137.0365187","m":"0.8985013564","mn":"10.78201628","tr":"0.4276666119"}` | `{"In":"139.1205468","Irp":"196.7461641","Ipk":"1669.446562","r":"8.485281374","Ipt":"137.0365187","m":"0.8985013564","mn":"10.78201628","tr":"0.4276666119"}` |

## Limitations: what is not checked

- The inrush multiple and the time constant themselves: they are the user's figures (manufacturer data or a recording) and are not looked up or predicted from the core, the residual flux or the switching angle.
- The real decay shape (inrush decays more slowly than one exponential), the harmonic content and second-harmonic restraint, the RMS value seen by a relay, sympathetic inrush from other transformers, the supply impedance, voltage dip and the switching device.
- The 6 to 12 range for the multiple is a common practice guide for distribution transformers, not a clause of a standard; the relay or fuse manufacturer's inrush withstand data and IEC 60076 are not applied.

## Open evidence gaps

- None recorded.
