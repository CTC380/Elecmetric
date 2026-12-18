# ECVR: Magnetic Circuit Calculator (Core with an Air Gap)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | magnetic-circuit |
| Calculator version | 1.0.0 |
| Division | 04 DC Circuits |
| Public page | /calculators/magnetic-circuit/ |
| Risk category | B (Engineering): Circuit analysis feeding design work. [rule: division 04] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | c643590f9c6c7896 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | R = l / (μ₀ μᵣ A)     R_gap = l_g / (μ₀ A_g), A_g = A_c × kf     F = N I = Φ (R_core + R_gap)     B = Φ / A     H = B / (μ₀ μᵣ)     L = N² / R     W = ½ L I²     μ₀ = 4π × 10⁻⁷ H/m |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): Reluctance R=l/(μ0μrA); mmf NI=ΦΣR with fringing factor on gap area. |
| Reference | R = l / (μ₀ μᵣ A) R_gap = l_g / (μ₀ A_g), A_g = A_c × kf F = N I = Φ (R_core + R_gap) B = Φ / A H = B / (μ₀ μᵣ) L = N² / R W = ½ L I² μ₀ = 4π × 10⁻⁷ H/m |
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

- This is the magnetic equivalent of Ohm's law (Hopkinson's law): MMF is like voltage, flux like current and reluctance like resistance. The core and the gap are in series, so one flux passes through both and the reluctances add
- The core has one constant relative permeability. Real iron saturates: above roughly 1.5 to 1.8 T for silicon steel the permeability falls and this result is not valid; a warning is given above 1.6 T in the core
- Leakage flux is ignored, so all the flux links every turn and passes through the whole path
- The gap flux is spread over Ac × the fringing factor; the core flux density is always Φ / Ac
- Hysteresis, remanence and eddy currents are not included; the current is steady, or a peak value for a peak flux
- μ₀ is taken as 4π × 10⁻⁷ H/m. A small gap carries most of the MMF when μr is large, which is why a gap linearises and limits the flux of a choke

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| N | Coil turns N | (none) | 500 | >= 1, <= 1000000 |
| I | Coil current I | A | 2 | > 0, no maximum |
| lc | Core mean path length lc | cm | 30 | > 0, no maximum |
| Ac | Core cross-section area Ac | cm² | 4 | > 0, no maximum |
| mur | Core relative permeability μr | (none) | 2000 | >= 1, <= 10000000 |
| lg | Air gap length lg | mm | 1 | >= 0, <= 1000000000 |
| kf | Gap area factor for fringing | (none) | 1 | >= 1, <= 3 |

## Output units

- Rc: Core reluctance (A/Wb)
- Rg: Gap reluctance (A/Wb)
- Rt: Total reluctance (A/Wb)
- F: Total MMF N × I (ampere-turns)
- Fc: MMF used in the core (ampere-turns)
- Fg: MMF used in the gap (ampere-turns)
- pg: Share of the MMF used in the gap (%)
- phi: Flux Φ (Wb)
- Bc: Flux density in the core (T)
- Bg: Flux density in the gap (T)
- Hc: Field strength in the core (A/m)
- Hg: Field strength in the gap (A/m)
- L: Inductance L = N² / R (mH)
- W: Stored energy ½ L I² (J)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 24 of 24 passed (6 reference, 4 unit, 14 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 35 of 35 passed |
| ETAF boundary, invalid and extreme tests | 34 of 34 passed (12 boundary, 7 extreme, 14 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 35)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"N":1000,"I":8.98,"lc":54.1,"Ac":5.22,"mur":4000,"lg":0,"kf":1.5}` | `{"Rc":"206184.9239","Rt":"206184.9239","F":"8980","Fc":"8980","phi":"0.04355313585","Bc":"83.43512615","Hc":"16598.89094","L":"4850.015128","W":"195.55358"}` | `{"Rc":"206184.9239","Rt":"206184.9239","F":"8980","Fc":"8980","phi":"0.04355313585","Bc":"83.43512615","Hc":"16598.89094","L":"4850.015128","W":"195.55358"}` |
| `{"N":100,"I":5.551,"lc":33.7,"Ac":17.7,"mur":4000,"lg":0,"kf":1}` | `{"Rc":"37877.97728","Rt":"37877.97728","F":"555.1","Fc":"555.1","phi":"0.01465495361","Bc":"8.279634811","Hc":"1647.181009","L":"264.0056497","W":"4.067482376"}` | `{"Rc":"37877.97728","Rt":"37877.97728","F":"555.1","Fc":"555.1","phi":"0.01465495362","Bc":"8.279634811","Hc":"1647.181009","L":"264.0056497","W":"4.067482376"}` |
| `{"N":2000,"I":5,"lc":30,"Ac":4,"mur":2000,"lg":1,"kf":1}` | `{"Rc":"298415.5183","Rg":"1989436.789","Rt":"2287852.307","F":"10000","Fc":"1304.347826","Fg":"8695.652174","pg":"86.95652174","phi":"0.004370911518","Bc":"10.9272788","Bg":"10.9272788","Hc":"4347.826087","Hg":"8695652.174","L":"1748.364607","W":"21.85455759"}` | `{"Rc":"298415.5183","Rg":"1989436.789","Rt":"2287852.307","F":"10000","Fc":"1304.347826","Fg":"8695.652174","pg":"86.95652174","phi":"0.004370911518","Bc":"10.9272788","Bg":"10.9272788","Hc":"4347.826087","Hg":"8695652.174","L":"1748.364607","W":"21.85455759"}` |

## Limitations: what is not checked

- That the inputs suit your application. Take ratings, resistances and constants from the manufacturer data sheet or project specification.

## Open evidence gaps

- None recorded.
