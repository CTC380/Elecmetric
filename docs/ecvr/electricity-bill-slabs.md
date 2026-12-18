# ECVR: Electricity Bill from Tariff Slabs (fixed charge, tax)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | electricity-bill-slabs |
| Calculator version | 1.0.0 |
| Division | 07 Power and Energy |
| Public page | /pages/electricity-bill.html |
| Risk category | B (Engineering): Tariff slabs change by regulator order; see the regulatory-update process. [rule: override] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Required (rates, slabs or tax rules change by order) |
| Fingerprint | 62af62b1680e9403 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | Energy charge = Σ (units in slab × slab rate)     Bill = (Energy charge + Fixed charge) × (1 + Tax / 100) |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Energy charge is the sum over slabs; bill adds fixed charge and tax. |
| Reference | Energy charge = Σ (units in slab × slab rate) Bill = (Energy charge + Fixed charge) × (1 + Tax / 100) |
| Method basis | textbook |
| Standard and edition | Not applicable: Tariff slabs, fixed charges and taxes are utility/jurisdiction-specific; no single electrical standard governs this user-entered billing calculation. |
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

- Units are billed in order: first slab, then second slab, then the rest at the third rate
- Slab rates, fixed charge and tax are the values you enter from your tariff order
- No demand charge, power-factor penalty, time-of-day rate or surcharge

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| E | Energy used in the billing period (kWh) | (none) | 480 | > 0, no maximum |
| s1 | First slab size (kWh) | (none) | 100 | >= 0, no maximum |
| r1 | First slab rate (per kWh) | (none) | 4 | >= 0, no maximum |
| s2 | Second slab size (kWh) | (none) | 200 | >= 0, no maximum |
| r2 | Second slab rate (per kWh) | (none) | 6 | >= 0, no maximum |
| r3 | Rate above both slabs (per kWh) | (none) | 8 | >= 0, no maximum |
| fc | Fixed charge for the period | (none) | 100 | >= 0, no maximum |
| tax | Tax or duty on the bill (%) | (none) | 5 | >= 0, <= 100 |

## Output units

- total: Total bill
- energy: Energy charge
- taxAmt: Tax
- avg: Average cost per kWh

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 20 of 20 passed (4 reference, 0 unit, 16 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 10 of 10 passed |
| ETAF boundary, invalid and extreme tests | 34 of 34 passed (9 boundary, 8 extreme, 16 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 10)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"E":29.62,"s1":159.3,"r1":2.569,"s2":191.3,"r2":4.916,"r3":7.35,"fc":245.64,"tax":18}` | `{"energy":"76.09378","total":"379.6458604","taxAmt":"57.9120804","avg":"12.81721338"}` | `{"energy":"76.09378","total":"379.6458604","taxAmt":"57.9120804","avg":"12.81721338"}` |
| `{"E":728.11,"s1":75.6,"r1":2.076,"s2":81.2,"r2":6.679,"r3":9.65,"fc":62.67,"tax":12.5}` | `{"energy":"6212.4219","total":"7059.478387","taxAmt":"784.3864875","avg":"9.695620699"}` | `{"energy":"6212.4219","total":"7059.478388","taxAmt":"784.3864875","avg":"9.695620699"}` |
| `{"E":536.4,"s1":12.5,"r1":2.449,"s2":66.4,"r2":7.366,"r3":11.548,"fc":170.46,"tax":18}` | `{"energy":"5802.9249","total":"7048.594182","taxAmt":"1075.209282","avg":"13.14055589"}` | `{"energy":"5802.9249","total":"7048.594182","taxAmt":"1075.209282","avg":"13.14055589"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
