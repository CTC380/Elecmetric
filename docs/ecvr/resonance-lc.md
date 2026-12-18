# ECVR: LC Resonance and Q Factor

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | resonance-lc |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/resonance-lc/ |
| Risk category | B (Engineering): AC circuit and impedance analysis feeding design work. [rule: division 03] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | e66c04ab6a32b988 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | f0 = 1 / (2π √(LC))     X0 = √(L / C)     Q = X0 / R     BW = f0 / Q |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Resonance where XL=XC: f0=1/(2π√LC); Q=X0/R. |
| Reference | f0 = 1 / (2π √(LC)) X0 = √(L / C) Q = X0 / R BW = f0 / Q |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook circuit identity (Ohm's law, power, series/parallel, AC circuit theory); no governing standard |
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

- Ideal series circuit
- Component losses are lumped in R

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| L | Inductance | mH | 10 | > 0, no maximum |
| C | Capacitance | µF | 10 | > 0, no maximum |
| R | Series resistance | Ω | 5 | > 0, no maximum |

## Output units

- f0: Resonant frequency (Hz)
- X0: Reactance at resonance (Ω)
- Q: Quality factor Q
- bw: Bandwidth (Hz)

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
| `{"L":51.332,"C":16.624,"R":18.853}` | `{"f0":"172.289287","X0":"55.56819982","Q":"2.94744602","bw":"58.45375481"}` | `{"f0":"172.289287","X0":"55.56819982","Q":"2.94744602","bw":"58.45375481"}` |
| `{"L":7.492,"C":45.525,"R":45.767}` | `{"f0":"272.5186758","X0":"12.82844177","Q":"0.2802989439","bw":"972.2429632"}` | `{"f0":"272.5186758","X0":"12.82844177","Q":"0.2802989439","bw":"972.2429632"}` |
| `{"L":29.405,"C":66.88,"R":31.228}` | `{"f0":"113.490996","X0":"20.96826321","Q":"0.6714571287","bw":"169.0219542"}` | `{"f0":"113.490996","X0":"20.96826321","Q":"0.6714571287","bw":"169.0219542"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
