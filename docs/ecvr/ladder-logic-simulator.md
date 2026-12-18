# ECVR: Ladder Logic Simulator (Start/Stop Seal-In Rung with On-Delay or Off-Delay Timer)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | ladder-logic-simulator |
| Calculator version | 1.0.0 |
| Division | 29 Industrial Electrical |
| Public page | /calculators/ladder-logic-simulator/ |
| Risk category | A (Standard): Logic simulation for learning. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | c9ac3dc9769ab3af (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Rung 1:  M = (START OR M) AND NOT STOP AND NOT OL     (M on the right is the output, M on the left is its holding contact from the previous scan)\nTON:  ACC = min(time the rung has been true, PT) when the rung is true, otherwise 0;  DN = rung true AND ACC ≥ PT\nTOF:  ACC = 0 while the rung is true, otherwise min(time the rung has been false, PT);  DN = rung true OR ACC < PT\nPercent complete = ACC / PT × 100;  time left = PT − ACC;  scans in the preset = PT / scan time, rounded up |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Seal-in rung M=(START OR M) AND NOT STOP; timers per TON/TOF behaviour. |
| Reference | Rung 1: M = (START OR M) AND NOT STOP AND NOT OL (M on the right is the output, M on the left is its holding contact from the previous scan)\nTON: ACC = min(time the rung has been true, PT) when the rung is true, otherwise 0; DN = rung true AND ACC ≥ PT\nTOF: ACC = 0 while the rung is true, otherwise min(time the rung has been false, PT); DN = rung true OR ACC < PT\nPercent complete = ACC / PT × 100; time left = PT − ACC; scans in the preset = PT / scan time, rounded up |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook relay and PLC ladder logic (seal-in rung, TON and TOF timer behaviour); IEC 61131-3 defines the languages and timer function blocks but the calculation is plain Boolean and timing logic with no governing clause applied |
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

- One scan is evaluated: inputs are read, rung 1 is solved, then the timer rung, using the holding contact from the previous scan; a program with other rungs, other instructions or a different rung order is not covered
- Rungs are solved left to right and top to bottom, the way a PLC scans; the contactor state used by the holding contact is the one from the end of the previous scan
- The timer is continuous: the time the timer has been running is entered, and it is not rounded to the PLC time base or to a scan
- Pushbuttons are ideal (no contact bounce), and the STOP pushbutton and the overload contact are wired normally closed, so the program reads them as true when healthy; if your STOP is wired normally open, the logic differs

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| tmr | Timer type | choice | 0 | one of 0, 1 |
| start | START pushbutton (normally open, XIC) | choice | 1 | one of 0, 1 |
| stop | STOP pushbutton (normally closed, XIO) | choice | 0 | one of 0, 1 |
| ol | Overload relay (normally closed contact, XIO) | choice | 0 | one of 0, 1 |
| seal | Holding contact M (state of the motor contactor in the previous scan) | choice | 0 | one of 0, 1 |
| PT | Timer preset PT (s) | (none) | 5 | > 0, no maximum |
| tin | Time the timer has been running (s) | (none) | 3 | >= 0, no maximum |
| scan | PLC scan time (ms) | (none) | 10 | > 0, no maximum |

## Output units

- M: Motor contactor M (rung 1 output): 1 on, 0 off
- EN: Timer rung enable (1 true, 0 false)
- acc: Timer accumulated time ACC (s)
- dn: Timer done bit DN, the delayed output: 1 on, 0 off
- rem: Time left to the preset (s)
- pct: Timer complete (% of preset)
- scans: PLC scans in the preset

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 21 of 21 passed (15 reference, 0 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 78 of 78 passed |
| ETAF boundary, invalid and extreme tests | 11 of 11 passed (1 boundary, 3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 78)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"tmr":0,"start":0,"stop":0,"ol":0,"seal":0,"PT":4,"tin":2,"scan":10}` | `{"M":"0","EN":"0","acc":"0","dn":"0","rem":"4","pct":"0","scans":"400"}` | `{"M":"0","EN":"0","acc":"0","dn":"0","rem":"4","pct":"0","scans":"400"}` |
| `{"tmr":0,"start":0,"stop":0,"ol":0,"seal":1,"PT":8.169,"tin":8.169,"scan":10}` | `{"M":"1","EN":"1","acc":"8.169","dn":"1","rem":"0","pct":"100","scans":"817"}` | `{"M":"1","EN":"1","acc":"8.169","dn":"1","rem":"0","pct":"100","scans":"817"}` |
| `{"tmr":0,"start":1,"stop":0,"ol":0,"seal":1,"PT":60,"tin":45,"scan":50}` | `{"M":"1","EN":"1","acc":"45","dn":"0","rem":"15","pct":"75","scans":"1200"}` | `{"M":"1","EN":"1","acc":"45","dn":"0","rem":"15","pct":"75","scans":"1200"}` |

## Limitations: what is not checked

- Any program beyond this one rung pair: other rungs, rung order effects, counters, one-shot and retentive timers, and other instructions.
- The PLC time base and scan jitter: the timer is continuous, and contact bounce, input filter times and output update delay are not modelled.
- The wiring of the real STOP and overload contacts (the logic assumes normally closed contacts) and the safety function: a stop that must be safe is a hardwired or safety-rated circuit, not a PLC rung.

## Open evidence gaps

- None recorded.
