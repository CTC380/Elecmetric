# ECVR: Overcurrent Relay Coordination Calculator (Grading Margin and Upstream TMS)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | relay-coordination |
| Calculator version | 1.0.0 |
| Division | 16 Protection |
| Public page | /calculators/relay-coordination/ |
| Risk category | C (Critical): Protective devices and settings decide whether a fault is cleared safely. [rule: division 16] |
| Required verification for this category | Second-person formula check + technical peer review + at least three reference vectors |
| Human review required for this calculator | formula check, technical peer review |
| Calculation module | M3 Protection and fault levels |
| Regulatory-update process | Not applicable |
| Fingerprint | 62f43f7ee3531674 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | M = I / Is     t = TMS × k / (M^α − 1)     Upstream time required = downstream time + grading margin     TMSu = treq × (Mu^α − 1) / k     Margin = upstream time − downstream time |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): t=TMS·k/(M^α−1) with M=I/Is; upstream TMS from downstream time plus grading margin. |
| Reference | M = I / Is t = TMS × k / (M^α − 1) Upstream time required = downstream time + grading margin TMSu = treq × (Mu^α − 1) / k Margin = upstream time − downstream time |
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

- The IEC 60255-151 operating curve t = TMS × k / ((I / Is)^α − 1) for both relays, with the constants of the chosen curves and relays that follow the standard shape exactly; a relay maker may show a different curve, so use the maker's equations or charts for the final settings
- The grading margin is your design input (breaker opening time, relay overshoot, timing errors and a safety allowance); this calculator does not build it up and does not choose it
- Both relays see the same fault current in primary amperes, taken as steady (the symmetrical RMS value), with the CTs carrying it without saturating; a transformer between them, an infeed or an outfeed is not modelled
- The upstream TMS is rounded up to the next 0.025 so the margin at the grading fault is never below the one you asked for; use the step of your relay, and expect a different margin from the exact value
- Only the overcurrent inverse-time element is graded: instantaneous (high-set), earth-fault, directional and definite-time stages are not

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| cd | Downstream relay curve (IEC 60255-151) | choice | 0 | one of 0, 1, 2, 3 |
| Isd | Downstream relay pick-up Is | A | 200 | > 0, no maximum |
| TMSd | Downstream relay TMS | (none) | 0.1 | > 0, <= 100 |
| cu | Upstream relay curve (IEC 60255-151) | choice | 0 | one of 0, 1, 2, 3 |
| Isu | Upstream relay pick-up Is | A | 300 | > 0, no maximum |
| If | Fault current through both relays (grading fault) | A | 4000 | > 0, no maximum |
| Ifl | Lower fault current to check | A | 1000 | > 0, no maximum |
| tm | Grading margin (coordination time interval) | s | 0.4 | > 0, no maximum |

## Output units

- Md: Downstream plug setting multiplier, If / Isd
- td: Downstream operating time at the grading fault (s)
- treq: Upstream time required (downstream time + margin) (s)
- Mu: Upstream plug setting multiplier, If / Isu
- TMSu: Upstream TMS needed (exact)
- TMSus: Upstream TMS to set (next 0.025 above)
- tu: Upstream operating time with that TMS (s)
- marg: Margin you get at the grading fault (s)
- Mdl: Downstream multiplier at the lower fault, Ifl / Isd
- tdl: Downstream operating time at the lower fault (s)
- Mul: Upstream multiplier at the lower fault, Ifl / Isu
- tul: Upstream operating time at the lower fault (s)
- margl: Margin you get at the lower fault (s)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 25 of 25 passed (8 reference, 5 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 46 of 46 passed |
| ETAF boundary, invalid and extreme tests | 21 of 21 passed (2 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 46)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"cd":2,"Isd":185.9,"TMSd":0.496,"cu":2,"Isu":311.8,"If":14812,"Ifl":2475.7,"tm":0.44}` | `{"Md":"79.67724583","td":"0.006251315975","treq":"0.446251316","Mu":"47.50481078","TMSu":"12.58265298","TMSus":"12.6","tu":"0.4468665385","marg":"0.4406152226","Mdl":"13.31737493","Mul":"7.940025657","tdl":"0.2250039302","tul":"16.24653277","margl":"16.02152884"}` | `{"Md":"79.67724583","td":"0.006251315975","treq":"0.446251316","Mu":"47.50481078","TMSu":"12.58265298","TMSus":"12.6","tu":"0.4468665385","marg":"0.4406152226","Mdl":"13.31737493","Mul":"7.940025657","tdl":"0.2250039302","tul":"16.24653277","margl":"16.02152884"}` |
| `{"cd":0,"Isd":148.7,"TMSd":0.61,"cu":0,"Isu":187.9,"If":11070.1,"Ifl":1176.4,"tm":0.23}` | `{"Md":"74.44586416","td":"0.9486160512","treq":"1.178616051","Mu":"58.91484832","TMSu":"0.7150574122","TMSus":"0.725","tu":"1.195004237","marg":"0.2463881855","Mdl":"7.911230666","Mul":"6.260777009","tdl":"2.022108407","tul":"2.716276811","margl":"0.6941684037"}` | `{"Md":"74.44586416","td":"0.9486160512","treq":"1.178616051","Mu":"58.91484832","TMSu":"0.7150574122","TMSus":"0.725","tu":"1.195004237","marg":"0.2463881855","Mdl":"7.911230666","Mul":"6.260777009","tdl":"2.022108407","tul":"2.716276811","margl":"0.6941684037"}` |
| `{"cd":0,"Isd":300,"TMSd":0.2,"cu":0,"Isu":150,"If":4000,"Ifl":400,"tm":0.4}` | `{"Md":"13.33333333","td":"0.5266056618","treq":"0.9266056618","Mu":"26.66666667","TMSu":"0.4492212785","TMSus":"0.45","tu":"0.9282119253","marg":"0.4016062635","Mdl":"1.333333333","Mul":"2.666666667","tdl":"4.852496721","tul":"3.180171147","margl":"-1.672325574"}` | `{"Md":"13.33333333","td":"0.5266056618","treq":"0.9266056618","Mu":"26.66666667","TMSu":"0.4492212785","TMSus":"0.45","tu":"0.9282119253","marg":"0.4016062635","Mdl":"1.333333333","Mul":"2.666666667","tdl":"4.852496721","tul":"3.180171147","margl":"-1.672325574"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- Formula and derivation not yet checked by a second person.
