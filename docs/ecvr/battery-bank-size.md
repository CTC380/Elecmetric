# ECVR: Battery Bank Sizing

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | battery-bank-size |
| Calculator version | 1.0.0 |
| Division | 15 Batteries and UPS |
| Public page | /calculators/battery-bank-sizing/ |
| Risk category | B (Engineering): Battery and UPS sizing and runtime. [rule: division 15] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | None |
| Regulatory-update process | Not applicable |
| Fingerprint | f9bdc806ccaf1394 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Ah = P × t / (V × DoD × η) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Required Ah = energy / (voltage × usable depth of discharge × efficiency). |
| Reference | Ah = P × t / (V × DoD × η) |
| Method basis | simplified: Sizing estimate from simple derating factors |
| Standard and edition | IEEE 485; IEC 62485-2, IEEE 485-2020 (active); IEC 62485-2:2010 (public scope screened; licensed clause review pending) |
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

- Constant load for the whole backup time
- Capacity quoted at the discharge rate of the backup time
- No ageing, temperature or Peukert allowance

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| P | Load power | W | 500 | > 0, no maximum |
| t | Backup time | h | 4 | > 0, no maximum |
| V | Battery bank voltage | V | 48 | > 0, no maximum |
| dod | Usable depth of discharge | (none) | 0.8 | > 0, <= 1 |
| eff | Inverter efficiency | (none) | 0.9 | > 0, <= 1 |

## Output units

- Ah: Required capacity (Ah)
- E: Energy from battery (kWh)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 16 of 16 passed (3 reference, 3 unit, 10 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 6 of 6 passed |
| ETAF boundary, invalid and extreme tests | 20 of 20 passed (4 boundary, 5 extreme, 10 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 6)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"P":3686.029,"t":9.851,"V":48,"dod":0.835,"eff":0.936}` | `{"E":"38.79388","Ah":"967.9111776"}` | `{"E":"38.79388","Ah":"967.9111776"}` |
| `{"P":3285.423,"t":6.995,"V":24,"dod":0.536,"eff":0.943}` | `{"E":"24.3706616","Ah":"1894.48551"}` | `{"E":"24.3706616","Ah":"1894.48551"}` |
| `{"P":2857.912,"t":22.704,"V":48,"dod":0.64,"eff":0.823}` | `{"E":"78.84086762","Ah":"2566.434493"}` | `{"E":"78.84086762","Ah":"2566.434493"}` |

## Limitations: what is not checked

- Whether the simplifying assumptions listed on this page hold for your case.
- Any standard, manufacturer or site data. Treat the result as an estimate and confirm it by a further engineering check.

## Open evidence gaps

- None recorded.
