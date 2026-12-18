# ECVR: Wavelength Calculator (Frequency to Wavelength, Velocity Factor, Wave Impedance and Electrical Length)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | wavelength |
| Calculator version | 1.0.0 |
| Division | 03 AC Circuits |
| Public page | /calculators/wavelength/ |
| Risk category | A (Standard): Definition: wavelength = v/f. [rule: override] |
| Required verification for this category | Documented formula and assumptions + automated tests (no human review required) |
| Human review required for this calculator | None (automated evidence only) |
| Calculation module | M1 Electrical fundamentals |
| Regulatory-update process | Not applicable |
| Fingerprint | 7abb71371fc0088b (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | c = 299 792 458 m/s     n = √(εr μr) = 1 / VF     v = c / n     λ = v / f     λ0 = c / f = n λ     f = v / λ\nT = 1 / f     k = 2π / λ     half-wave = λ / 2     quarter-wave = λ / 4\nWave impedance η = η0 √(μr / εr)     η0 = μ0 c = 376.730 Ω\nElectrical length = 360° × length / λ |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): λ=c/(f√εr) with velocity factor; wave impedance and electrical length. |
| Reference | c = 299 792 458 m/s n = √(εr μr) = 1 / VF v = c / n λ = v / f λ0 = c / f = n λ f = v / λ\nT = 1 / f k = 2π / λ half-wave = λ / 2 quarter-wave = λ / 4\nWave impedance η = η0 √(μr / εr) η0 = μ0 c = 376.730 Ω\nElectrical length = 360° × length / λ |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook electromagnetic-wave relations (wavelength = speed / frequency, speed c / sqrt(er mur), wave impedance eta0 sqrt(mur / er), electrical length as a fraction of a wavelength); the one-tenth-wavelength rule for transmission-line behaviour is a common rule of thumb, no standard sets the calculation, so this is a scope screen to confirm. |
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

- A plane wave in a lossless, non-dispersive medium: the speed is c / √(εr μr) at every frequency, with εr and μr entered as constants for the frequency you work at
- The wavelength is that of the wave inside the medium; the free-space wavelength is c / f at the same frequency
- The velocity factor of a line already holds its dielectric and its geometry, so the wave impedance is not given for that way of entering the medium (it needs μr and εr of a plane wave, not the characteristic impedance of the line)
- The speed of light is the exact value 299 792 458 m/s and the impedance of free space uses μ0 = 1.25663706212e-6 H/m (CODATA 2018), so η0 = 376.7303 Ω

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| mode | What to calculate | choice | 1 | one of 1, 2 |
| med | How the medium is given | choice | 1 | one of 1, 2 |
| f | Frequency (mode 1) | MHz | 100 | > 0, no maximum |
| lam | Wavelength in the medium (mode 2) | m | 3 | > 0, no maximum |
| er | Relative permittivity εr (medium: permittivity and permeability) | (none) | 1 | >= 1, no maximum |
| mur | Relative permeability μr (medium: permittivity and permeability) | (none) | 1 | > 0, no maximum |
| vf | Velocity factor (medium: velocity factor) | (none) | 0.66 | > 0, <= 1 |
| L | Physical length to express in wavelengths (0 to skip) | m | 1.5 | >= 0, no maximum |

## Output units

- f: Frequency (MHz)
- lam: Wavelength in the medium (m)
- lam0: Wavelength in free space at this frequency (m)
- v: Speed of the wave in the medium (m/s)
- VF: Velocity factor (speed as a fraction of the speed of light)
- n: Refractive index n (speed of light over speed in the medium)
- T: Period (µs)
- k: Wave number k = 2π / wavelength (rad/m)
- half: Half-wave length (λ / 2) (m)
- quarter: Quarter-wave length (λ / 4) (m)
- eta: Wave impedance of the medium (Ω)
- Lw: Physical length as a fraction of the wavelength
- Ldeg: Electrical length (degrees)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 27 of 27 passed (12 reference, 3 unit, 12 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 38 of 38 passed |
| ETAF boundary, invalid and extreme tests | 23 of 23 passed (4 boundary, 6 extreme, 12 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 38)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"mode":1,"med":2,"f":7.1,"lam":30,"er":2.25,"mur":50,"vf":0.97,"L":0.01}` | `{"f":"7.1","lam":"40.95756116","lam0":"42.22428986","v":"290798684.3","VF":"0.97","n":"1.030927835","T":"0.1408450704","k":"0.1534072129","half":"20.47878058","quarter":"10.23939029","Lw":"0.0002441551625","Ldeg":"0.08789585849"}` | `{"f":"7.1","lam":"40.95756116","lam0":"42.22428986","v":"290798684.3","VF":"0.97","n":"1.030927835","T":"0.1408450704","k":"0.1534072129","half":"20.47878058","quarter":"10.23939029","Lw":"0.0002441551625","Ldeg":"0.08789585849"}` |
| `{"mode":2,"med":1,"f":14.2,"lam":30,"er":1,"mur":50,"vf":0.95,"L":0}` | `{"f":"1.4132352","lam":"30","lam0":"212.1320344","v":"42397056","VF":"0.1414213562","n":"7.071067812","T":"0.707596301","k":"0.2094395102","half":"15","quarter":"7.5","eta":"2663.885595"}` | `{"f":"1.4132352","lam":"30","lam0":"212.1320344","v":"42397056","VF":"0.1414213562","n":"7.071067812","T":"0.707596301","k":"0.2094395102","half":"15","quarter":"7.5","eta":"2663.885595"}` |
| `{"mode":2,"med":2,"f":100,"lam":1,"er":1,"mur":1,"vf":0.8,"L":0.25}` | `{"f":"239.8339664","lam":"1","lam0":"1.25","v":"239833966.4","VF":"0.8","n":"1.25","T":"0.00416955119","k":"6.283185307","half":"0.5","quarter":"0.25","Lw":"0.25","Ldeg":"90"}` | `{"f":"239.8339664","lam":"1","lam0":"1.25","v":"239833966.4","VF":"0.8","n":"1.25","T":"0.00416955119","k":"6.283185307","half":"0.5","quarter":"0.25","Lw":"0.25","Ldeg":"90"}` |

## Limitations: what is not checked

- Loss, conductivity, dispersion and the change of permittivity or permeability with frequency and temperature: the values entered are used as constants.
- The characteristic impedance of a cable or line, reflections, standing waves, skin depth, and the wavelength in a waveguide or a conductor.
- End effect and shortening of a real antenna element, the effect of nearby objects, the dielectric loading of a printed trace beyond the effective permittivity you enter, and the exact refractive index of air.

## Open evidence gaps

- None recorded.
