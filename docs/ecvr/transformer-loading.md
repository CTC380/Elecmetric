# ECVR: Transformer Loading from Measurements

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | transformer-loading |
| Calculator version | 1.0.0 |
| Division | 13 Transformers |
| Public page | /calculators/transformer-loading/ |
| Risk category | B (Engineering): Transformer sizing and performance. [rule: division 13] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | e2930b3f9a630514 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Load = √3 × V × I     loading = Load / rating |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Load=√3VI; loading=load/rating. |
| Reference | Load = √3 × V × I loading = Load / rating |
| Method basis | textbook |
| Standard and edition | IEC 60076-1; IEC 60076-7, IEC 60076-1:2011 Ed 3.0; IEC 60076-7:2018 Ed 2.0 (public scope screened; licensed clause review pending) |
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

- Balanced phases (use the average of the three line currents)

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| V | Secondary voltage (L-L) | V | 415 | > 0, no maximum |
| I | Measured line current | A | 900 | > 0, no maximum |
| S | Transformer rating | kVA | 1000 | > 0, no maximum |

## Output units

- Sl: Present load (kVA)
- pct: Loading (%)
- sp: Spare capacity (kVA)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 10 of 10 passed (1 reference, 3 unit, 6 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 10 of 10 passed (3 extreme, 6 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"V":415,"I":257.416,"S":415.282}` | `{"Sl":"185.0309001","pct":"44.55548281"}` | `{"Sl":"185.0309001","pct":"44.55548281"}` |
| `{"V":415,"I":658.434,"S":589.385}` | `{"Sl":"473.2830737","pct":"80.30117388"}` | `{"Sl":"473.2830737","pct":"80.30117388"}` |
| `{"V":400,"I":1375.933,"S":1409.196}` | `{"Sl":"953.2743455","pct":"67.64668261"}` | `{"Sl":"953.2743455","pct":"67.64668261"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
