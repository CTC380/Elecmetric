# Dice platform: independent verification register

Generated 2026-12-03 by tests/dice_test.js. Reviewer and approval columns are left for your sign-off.

| Test ID | Input | Expected | Result | Calculation author | Reviewer | Approval date |
|---|---|---|---|---|---|---|
| DR-001 | 1d6 | Possible faces 1-6 | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |
| DR-002 | 2d6 | Minimum 2, maximum 12 | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |
| DR-003 | 2d6 | Expected total 7 | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |
| DR-004 | 2d6 | P(sum = 7) = 16.6667% | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |
| DR-005 | 1d20 | Each face probability = 5% | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |
| DR-006 | 3d6 | Minimum 3, maximum 18 | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |
| DR-007 | 3d6 | Expected total 10.5 | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |
| DR-008 | 2d6+3 | Minimum 5, maximum 15 | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |
| DR-009 | 4d6 drop lowest | Retain highest three | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |
| DR-010 | 0 dice | Validation error | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |
| DR-011 | 1-sided die | Validation error under chosen model (minimum 2 faces) | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |
| DR-012 | Negative number of sides | Validation error | PASS | Elecmetric engine (tools/dice_engine.js) | _pending_ | _pending_ |

## Statistical verification (Web Crypto source, rejection sampling)

Alpha = 0.0001 per test. A pass does not prove a generator is perfectly fair; it detects gross defects and bias.

- d6 600000 rolls chi2=2.68 df=5 p=0.7489
- d20 600000 rolls chi2=15.95 df=19 p=0.6605
- d7 350000 rolls chi2=8.58 df=6 p=0.1984
- d100 1000000 rolls chi2=113.36 df=99 p=0.1535
- d3 300000 rolls chi2=1.09 df=2 p=0.5812
- d12 480000 rolls chi2=11.37 df=11 p=0.4128
- d2 400000 rolls chi2=1.50 df=1 p=0.2210
- 2d6 sum 720000 rolls chi2=8.83 df=10 p=0.5482
- pairs 720000 chi2=25.01 df=35 p=0.8943
- control (biased d6) p=0.00e+0
