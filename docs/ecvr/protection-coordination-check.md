# ECVR: Protection Coordination Checker (Overcurrent Relay Pick-up Window, Sensitivity, Stability and Time Grading)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | protection-coordination-check |
| Calculator version | 1.0.0 |
| Division | 16 Protection |
| Public page | /calculators/protection-coordination-check/ |
| Risk category | C (Critical): Protective devices and settings decide whether a fault is cleared safely. [rule: division 16] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 00e17a20a932f1c6 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Stable on load: Is × reset ratio ≥ margin × IL, so Is ≥ lowest = margin × IL / reset ratio     Sensitive: Imin / Is ≥ ks, so Is ≤ highest = Imin / ks     Instantaneous stable: Iinst ≥ ki × Imax; t = TMS × k / ((I / Is)^α − 1) for each relay, graded at Imax and at Imin: margin = upstream time − downstream time ≥ wanted margin |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Pick-up window against load and minimum fault; grading margin between upstream and downstream operating times. |
| Reference | Stable on load: Is × reset ratio ≥ margin × IL, so Is ≥ lowest = margin × IL / reset ratio Sensitive: Imin / Is ≥ ks, so Is ≤ highest = Imin / ks Instantaneous stable: Iinst ≥ ki × Imax t = TMS × k / ((I / Is)^α − 1) for each relay, graded at Imax and at Imin: margin = upstream time − downstream time ≥ wanted margin |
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

- Steady symmetrical RMS currents in primary amperes for the load, the smallest fault and the largest through fault, with the CTs carrying them without saturating; fault current decrement, DC offset (other than through the instantaneous factor), infeeds and outfeeds are not modelled
- The IEC 60255-151 operating curve t = TMS × k / ((I / Is)^α − 1) for both relays with the constants of the chosen curves; a relay maker may show a different curve, so use the maker's equations or charts for the final settings
- The load margin, reset ratio, sensitivity factor, instantaneous factor and grading margin are your design inputs; this calculator does not choose them and applies no utility or standard rule
- The grading is checked at two currents only (the largest through fault and the smallest fault); a real study grades the whole range on a time-current chart. The instantaneous element is checked for stability and reach, not graded in time
- Overcurrent (50/51) phase elements only: earth fault, directional, differential, thermal and cable or transformer withstand limits are not checked

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| IL | Maximum load current of the feeder | A | 180 | > 0, no maximum |
| kl | Margin on load current (overload and error allowance) | (none) | 1.1 | >= 1, <= 3 |
| Ipu | Relay pick-up Is (downstream relay) | A | 250 | > 0, no maximum |
| kr | Relay reset (drop-off) ratio | (none) | 0.95 | >= 0.5, <= 1 |
| Imin | Smallest fault current at the far end of the zone | A | 1100 | > 0, no maximum |
| ks | Required sensitivity factor | (none) | 1.5 | >= 1, <= 10 |
| Imax | Largest through-fault current (grading fault) | A | 6000 | > 0, no maximum |
| Ii | Instantaneous (high-set) pick-up | A | 7500 | >= 0, no maximum |
| ki | Instantaneous stability factor | (none) | 1.2 | >= 1, <= 3 |
| cd | Downstream relay curve (IEC 60255-151) | choice | 0 | one of 0, 1, 2, 3 |
| TMSd | Downstream relay TMS | (none) | 0.1 | > 0, <= 100 |
| cu | Upstream relay curve (IEC 60255-151) | choice | 0 | one of 0, 1, 2, 3 |
| Isu | Upstream relay pick-up Is | A | 400 | > 0, no maximum |
| TMSu | Upstream relay TMS | (none) | 0.25 | > 0, <= 100 |
| tm | Grading margin wanted (coordination time interval) | s | 0.4 | > 0, no maximum |

## Output units

- lo: Lowest pick-up that stays stable on load (A)
- hi: Highest pick-up that meets the sensitivity factor (A)
- fL: Load stability margin, pick-up / lowest stable pick-up (1 or more passes)
- S: Sensitivity factor, smallest fault / pick-up
- Si: Instantaneous stability factor, setting / largest through fault
- reach: Smallest fault as a multiple of the instantaneous setting (1 or more: it reaches the far end)
- td: Downstream operating time at the largest through fault (s)
- tu: Upstream operating time at the largest through fault (s)
- marg: Margin at the largest through fault (s)
- tdl: Downstream operating time at the smallest fault (s)
- tul: Upstream operating time at the smallest fault (s)
- margl: Margin at the smallest fault (s)
- nchk: Checks made
- nfail: Checks failed

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 45 of 45 passed (12 reference, 7 unit, 26 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 39 of 39 passed |
| ETAF boundary, invalid and extreme tests | 57 of 57 passed (17 boundary, 13 extreme, 26 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 39)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"IL":400,"kl":1.25,"Ipu":1200,"kr":0.98,"Imin":9600,"ks":1.5,"Imax":76800,"Ii":0,"ki":1.2,"cd":3,"TMSd":0.5,"cu":2,"Isu":960,"TMSu":0.35,"tm":0.4}` | `{"lo":"510.2040816","hi":"6400","fL":"2.352","S":"8","td":"0.9523809524","tu":"0.004375683701","marg":"-0.9480052687","tdl":"8.571428571","tul":"0.2828282828","margl":"-8.288600289","nchk":"4","nfail":"2"}` | `{"lo":"510.2040816","hi":"6400","fL":"2.352","S":"8","td":"0.9523809524","tu":"0.004375683701","marg":"-0.9480052687","tdl":"8.571428571","tul":"0.2828282828","margl":"-8.288600289","nchk":"4","nfail":"2"}` |
| `{"IL":640,"kl":1.1,"Ipu":768,"kr":0.95,"Imin":1920,"ks":1.2,"Imax":15360,"Ii":0,"ki":1.3,"cd":1,"TMSd":1,"cu":2,"Isu":1689.6,"TMSu":0.2,"tm":0.3}` | `{"lo":"741.0526316","hi":"1600","fL":"1.036363636","S":"2.5","td":"0.7105263158","tu":"0.1959712522","marg":"-0.5145550636","tdl":"9","tul":"54.92198582","margl":"45.92198582","nchk":"4","nfail":"1"}` | `{"lo":"741.0526316","hi":"1600","fL":"1.036363636","S":"2.5","td":"0.7105263158","tu":"0.1959712522","marg":"-0.5145550636","tdl":"9","tul":"54.92198582","margl":"45.92198582","nchk":"4","nfail":"1"}` |
| `{"IL":180,"kl":1.1,"Ipu":250,"kr":0.95,"Imin":400,"ks":1.5,"Imax":6000,"Ii":0,"ki":1.2,"cd":0,"TMSd":0.1,"cu":0,"Isu":500,"TMSu":0.25,"tm":0.4}` | `{"lo":"208.4210526","hi":"266.6666667","fL":"1.199494949","S":"1.6","td":"0.2133347359","tu":"0.6868967546","marg":"0.4735620187","nchk":"3"}` | `{"lo":"208.4210526","hi":"266.6666667","fL":"1.199494949","S":"1.6","td":"0.2133347359","tu":"0.6868967546","marg":"0.4735620187","nchk":"3"}` |

## Limitations: what is not checked

- The choice of load margin, reset ratio, sensitivity factor, instantaneous factor and grading margin: all are the user's design inputs and no utility rule or standard value is applied or looked up.
- The whole fault range: grading is checked at two currents only and the instantaneous element is checked for stability and reach, not graded in time; a real study draws every relay pair on a time-current chart with the breaker time, CT errors and any infeed.
- CT saturation, DC offset and decrement, earth-fault, directional, differential and thermal elements, cable and transformer withstand limits, and the relay maker's own curve and reset characteristics: the curve is the nominal IEC form.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
