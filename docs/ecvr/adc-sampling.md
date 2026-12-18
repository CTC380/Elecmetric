# ECVR: ADC Resolution and Sampling Calculator (LSB, Counts, SNR, ENOB, Nyquist and Aliasing)

**Elecmetric Calculation Verification Record.** Generated 2026-12-14 by `tools/etaf_build.js` for release 1.99.158. Do not edit by hand: change the evidence files in `tools/etaf/` and regenerate.

| Field | Record |
|---|---|
| Calculator ID | adc-sampling |
| Calculator version | 1.0.0 |
| Division | 31 Instrumentation |
| Public page | /calculators/adc-sampling/ |
| Risk category | B (Engineering): Instrumentation and measurement scaling. [rule: division 31] |
| Required verification for this category | Documented formula + automated tests + technical peer review |
| Human review required for this calculator | technical peer review |
| Calculation module | M7 Instrumentation and measurement |
| Regulatory-update process | Not applicable |
| Fingerprint | 3bf0e5efcbd41922 (changes when the formula, assumptions, inputs, outputs or code change; any review recorded against an older fingerprint is stale) |
| Formula | LSB = FSR / 2^N     counts = floor((V − V0) / LSB)     quantisation error ≤ ½ LSB\nIdeal SNR = 6.02 × N + 1.76 dB (full-scale sine)     ENOB = (SINAD − 1.76) / 6.02\nNyquist: fs > 2 × fmax     oversampling ratio = fs / (2 × fmax), extra bits ≈ ½ × log2(OSR)\nAlias of a tone f above fs / 2: \|f − k × fs\| with k the whole number nearest f / fs |
| Formula derivation | See reference. AI-drafted, unreviewed (no named person has checked it; no status is awarded): LSB=FSR/2^N; ideal quantisation error is ±½LSB, giving SNR=6.02N+1.76 dB for a full-scale sine. Nyquist requires fs>2·fmax; aliasing folds frequencies about multiples of fs/2. |
| Reference | LSB = FSR / 2^N counts = floor((V − V0) / LSB) quantisation error ≤ ½ LSB\nIdeal SNR = 6.02 × N + 1.76 dB (full-scale sine) ENOB = (SINAD − 1.76) / 6.02\nNyquist: fs > 2 × fmax oversampling ratio = fs / (2 × fmax), extra bits ≈ ½ × log2(OSR)\nAlias of a tone f above fs / 2: \|f − k × fs\| with k the whole number nearest f / fs |
| Method basis | textbook |
| Standard and edition | Not applicable: Textbook ADC and sampling relations (LSB = FSR / 2^N, ideal SNR 6.02 N + 1.76 dB, ENOB from SINAD, the Nyquist limit and aliasing); no governing standard for the calculation. IEEE 1241 and IEC 60748-4 test methods for converters, the data sheet test conditions and anti-alias filter design are not applied, and this is a scope screen, not a clause review |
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

- An ideal converter with a straight transfer line from code 0 to code 2^N − 1 over the full-scale range; no offset, gain, linearity or noise error except where SINAD is entered
- The ideal SNR uses a full-scale sine wave and quantisation noise of LSB² / 12; the constants are 6.0206 and 1.7609, shown as 6.02 and 1.76
- The oversampling gain assumes the noise is white and the converter noise is quantisation-limited; it is not available if the converter noise or a reference is the limit
- The alias is for a single tone with no anti-alias filter; a real filter attenuates it but does not remove it

## Inputs and validation

| Key | Input | Unit | Default | Limits |
|---|---|---|---|---|
| bits | Number of bits N | (none) | 12 | >= 1, <= 32 |
| fsr | Full-scale input range | V | 3.3 | > 0, no maximum |
| vlo | Voltage at code 0 (bottom of the range) | V | 0 | no minimum, no maximum |
| v | Input voltage to convert | V | 1.65 | no minimum, no maximum |
| slo | Sensor signal at 0% of its span | V | 0 | no minimum, no maximum |
| shi | Sensor signal at 100% of its span | V | 3.3 | no minimum, no maximum |
| span | Sensor span in its own units | (none) | 100 | > 0, no maximum |
| fmax | Highest frequency in the signal | Hz | 1000 | > 0, no maximum |
| fs | Sampling rate | Hz | 10000 | > 0, no maximum |
| sinad | Measured SINAD (signal to noise and distortion), dB | (none) | 68 | no minimum, no maximum |

## Output units

- lsb: Step size (1 LSB) (mV)
- levels: Number of levels (2^N)
- maxcode: Highest code (2^N − 1)
- code: Ideal count for the input voltage
- qerr: Maximum quantisation error (±½ LSB) (mV)
- qpct: Maximum quantisation error (% of full-scale range)
- snr: Ideal signal to noise ratio (full-scale sine)
- enob: Effective number of bits (ENOB) from SINAD
- lost: Bits lost to noise and distortion (N − ENOB)
- cnt: Counts available across the sensor span
- frac: Part of the input range the sensor span uses (%)
- bused: Resolution of the sensor span in bits (log2 of the counts)
- rpct: One count as a percentage of the sensor span
- upc: Sensor units per count
- gmax: Largest gain that still keeps the span inside the range
- nyq: Nyquist frequency (fs / 2) (kHz)
- osr: Oversampling ratio (fs / 2 fmax)
- xbits: Extra resolution from oversampling and averaging (bits)
- alias: Alias frequency (where an under-sampled tone appears) (Hz)

## Test cases and results

| Suite | Result |
|---|---|
| Built-in tests (reference, unit-switch, invalid input) | 34 of 34 passed (12 reference, 7 unit, 15 invalid) |
| Independent reference vectors (`tests/reference_vectors.json`) | 45 of 45 passed |
| ETAF boundary, invalid and extreme tests | 29 of 29 passed (3 boundary, 10 extreme, 15 invalid, 1 precision) |
| Regression snapshot of default-input outputs (`tools/etaf/golden.json`) | Matches |

A passing suite shows the code reproduces the reference values. It does not establish that the formula is technically correct or that the calculator suits an application.

## Worked reference examples (first, middle and last of 45)

| Inputs | Expected (independent) | Actual (calculator) |
|---|---|---|
| `{"bits":24,"fsr":2.5,"vlo":-1.25,"v":0.346,"slo":-0.415,"shi":-0.234,"span":402.28,"fmax":400,"fs":10000,"sinad":82.48}` | `{"lsb":"0.0001490116119","levels":"16777216","maxcode":"16777215","code":"10710574","qerr":"0.00007450580597","qpct":"0.000002980232239","snr":"146.2553105","enob":"13.40715021","lost":"10.59284979","cnt":"1214670.438","frac":"7.24","bused":"20.21213351","rpct":"0.00008232685742","upc":"0.000331184482","gmax":"13.8121547","nyq":"5","osr":"12.5","xbits":"1.821928095"}` | `{"lsb":"0.0001490116119","levels":"16777216","maxcode":"16777215","code":"10710574","qerr":"0.00007450580597","qpct":"0.000002980232239","snr":"146.2553105","enob":"13.40715021","lost":"10.59284979","cnt":"1214670.438","frac":"7.24","bused":"20.21213351","rpct":"0.00008232685742","upc":"0.000331184482","gmax":"13.8121547","nyq":"5","osr":"12.5","xbits":"1.821928095"}` |
| `{"bits":8,"fsr":5,"vlo":0,"v":-0.013,"slo":1.779,"shi":4.714,"span":62.65,"fmax":400,"fs":8000,"sinad":21.8}` | `{"lsb":"19.53125","levels":"256","maxcode":"255","code":"0","qerr":"9.765625","qpct":"0.1953125","snr":"49.9257119","enob":"3.328420373","lost":"4.671579627","cnt":"150.272","frac":"58.7","bused":"7.231432408","rpct":"0.6654599659","upc":"0.4169106687","gmax":"1.703577513","nyq":"4","osr":"10","xbits":"1.660964047"}` | `{"lsb":"19.53125","levels":"256","maxcode":"255","code":"0","qerr":"9.765625","qpct":"0.1953125","snr":"49.9257119","enob":"3.328420373","lost":"4.671579627","cnt":"150.272","frac":"58.7","bused":"7.231432408","rpct":"0.6654599659","upc":"0.4169106687","gmax":"1.703577513","nyq":"4","osr":"10","xbits":"1.660964047"}` |
| `{"bits":8,"fsr":3.3,"vlo":0,"v":3.2,"slo":0,"shi":3.3,"span":100,"fmax":900,"fs":2000,"sinad":45}` | `{"lsb":"12.890625","levels":"256","maxcode":"255","code":"248","qerr":"6.4453125","qpct":"0.1953125","snr":"49.9257119","enob":"7.181856963","lost":"0.8181430369","cnt":"256","frac":"100","bused":"8","rpct":"0.390625","upc":"0.390625","gmax":"1","nyq":"1","osr":"1.111111111","xbits":"0.07600154672"}` | `{"lsb":"12.890625","levels":"256","maxcode":"255","code":"248","qerr":"6.4453125","qpct":"0.1953125","snr":"49.9257119","enob":"7.181856963","lost":"0.8181430369","cnt":"256","frac":"100","bused":"8","rpct":"0.390625","upc":"0.390625","gmax":"1","nyq":"1","osr":"1.111111111","xbits":"0.07600154672"}` |

## Limitations: what is not checked

- Offset, gain, integral and differential non-linearity, missing codes, reference and input-buffer errors, and the sampling-switch and aperture effects of a real converter; only the SINAD you enter brings noise and distortion in, as the ENOB.
- The behaviour of the anti-alias filter (its order, corner and the attenuation it gives at the alias), and of sigma-delta, pipelined or successive-approximation architectures: the converter is taken as an ideal quantiser.
- The oversampling gain assumes white, quantisation-limited noise and is not valid when converter noise, jitter or the reference dominates; noise shaping is not modelled.
- Sample-and-hold settling, multiplexer sharing of the sampling rate between channels, clock jitter and the data sheet test conditions behind the SINAD entered.

## Open evidence gaps

- None recorded.
