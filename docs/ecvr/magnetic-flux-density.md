# ECVR: Magnetic Flux Density Calculator (B = Φ/A and the B–H Relation)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | magnetic-flux-density |
| Calculator version | 1.0.0 |
| Division | 04 DC Circuits |
| Public page | /calculators/magnetic-flux-density/ |
| Risk category | B (Engineering): Circuit analysis feeding design work. [rule: division 04] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | dfaec452661ff56a (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | B = Φ / A     B = μ H = μ₀ μr H     μ₀ = 4π × 10⁻⁷ H/m\nSolenoid or toroid: H = N I / l     Straight conductor: H = I / (2π r)     B = μ₀ μr H\nFlux through the area: Φ = B A     Energy density = B² / (2μ) = ½ B H     Pressure on a surface = B² / (2μ₀)     1 T = 10 000 gauss |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): B=Φ/A; B=μ0μrH. |
| Reference | B = Φ / A B = μ H = μ₀ μr H μ₀ = 4π × 10⁻⁷ H/m\nSolenoid or toroid: H = N I / l Straight conductor: H = I / (2π r) B = μ₀ μr H\nFlux through the area: Φ = B A Energy density = B² / (2μ) = ½ B H Pressure on a surface = B² / (2μ₀) 1 T = 10 000 gauss |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook field relations (B = flux / area, B = mu0 mur H, Ampere's law for a solenoid and a straight conductor, field energy density); no governing standard for the calculation. Steel grades and saturation limits come from the material data |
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

- A uniform field at right angles to the area, and a medium whose permeability is the constant μr you enter. Real iron has a B–H curve that saturates; use the curve of the steel for anything near or above about 1.5 T
- A long solenoid (length much greater than diameter) or a closed toroid, so the field inside is uniform and H = N I / l. Near the ends of a short coil the field is lower
- A long straight conductor, with r measured from its axis and larger than the conductor radius; inside the conductor the field is different. The field of a short wire or a loop needs the Biot-Savart integral
- Steady (DC) current or the peak current for a peak flux density. Eddy currents, hysteresis and frequency effects are not modelled
- The magnetic pressure B² / 2μ₀ is the pull per unit area across an air gap or on an iron face, with the field normal to the surface

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| typ | Find B from | choice | 1 | one of 1, 2, 3, 4 |
| mur | Relative permeability μr of the medium | (none) | 1 | > 0, <= 10000000 |
| phi | Flux Φ (Wb) (case 1) | (none) | 0.0004 | > 0, no maximum |
| A | Cross-section area A | cm² | 4 | > 0, no maximum |
| H | Field strength H (A/m) (case 2) | (none) | 5000 | no minimum, no maximum |
| Nt | Turns N (case 3) | (none) | 500 | >= 1, <= 10000000 |
| I | Current I (cases 3 and 4) | A | 2 | > 0, no maximum |
| l | Coil length l (case 3) | cm | 30 | > 0, no maximum |
| r | Distance r from the conductor axis (case 4) | cm | 10 | > 0, no maximum |

## Output units

- B: Flux density B (T)
- G: Flux density B (gauss)
- Hf: Field strength H (A/m)
- mu: Absolute permeability μ = μ₀ μr (H/m)
- ph: Flux through the area Φ = B A (Wb)
- wd: Energy stored per unit volume B² / 2μ (J/m³)
- pm: Magnetic pressure B² / 2μ₀ on a surface (N/m²)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 25 of 25 passed (6 reference, 4 unit, 15 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 40 of 40 passed |
| ETAF boundary, invalid and extreme tests | 29 of 29 passed (5 boundary, 8 extreme, 15 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 40)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"typ":1,"mur":1,"phi":0.00195017,"A":126.36,"H":10936.6,"Nt":303,"I":104.233,"l":55.29,"r":48.24}` | `{"B":"0.1543344413","G":"1543.344413","Hf":"122815.446","mu":"0.000001256637062","ph":"0.00195017","wd":"9477.326622","pm":"9477.326622"}` | `{"B":"0.1543344413","G":"1543.344413","Hf":"122815.4461","mu":"0.000001256637061","ph":"0.00195017","wd":"9477.326627","pm":"9477.326627"}` |
| `{"typ":1,"mur":1,"phi":0.00165636,"A":198.97,"H":29251.1,"Nt":3395,"I":179.093,"l":166.37,"r":66.16}` | `{"B":"0.08324672061","G":"832.4672061","Hf":"66245.63537","mu":"0.000001256637062","ph":"0.00165636","wd":"2757.36595","pm":"2757.36595"}` | `{"B":"0.08324672061","G":"832.4672061","Hf":"66245.63541","mu":"0.000001256637061","ph":"0.00165636","wd":"2757.365951","pm":"2757.365951"}` |
| `{"typ":4,"mur":1279.82,"phi":0.00152637,"A":234.7,"H":-44304.4,"Nt":4493,"I":180.583,"l":59.8,"r":47.82}` | `{"B":"0.09665986415","G":"966.5986415","Hf":"60.10179232","mu":"0.001608269245","ph":"0.002268607012","wd":"2.904715541","pm":"3717.513043"}` | `{"B":"0.0966598641","G":"966.598641","Hf":"60.10179232","mu":"0.001608269244","ph":"0.00226860701","wd":"2.904715539","pm":"3717.513041"}` |

## Limitations: what is not checked

- The B-H curve of a real core: saturation, hysteresis and remanence. A constant mur is used.
- Short coils, the ends of a solenoid, loops and short wires, where the long-coil and long-wire relations do not hold.
- Eddy currents, frequency effects and the field inside a conductor.

## Open evidence gaps

- None recorded.
