/* Prime Factorisation Calculator, Mode 02: engine vs independent sympy vectors (tests/gen_prime_factor_vectors.py), edge cases, and page/engine sync.
   Run: node tests/prime_factor_test.js */
const fs = require('fs'), path = require('path');
const PF = require('../tools/prime_factor_engine.js');
const vec = require('./prime_factor_vectors.json');
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
for (const t of vec) {
  const r = PF.solve(t.n), got = r.g.map(x => [String(x[0]), x[1]]);
  if (JSON.stringify(got) !== JSON.stringify(t.f)) fail('factorisation ' + t.n);
  if (!r.allOk) fail('checks ' + t.n);
}
const neg = PF.solve('-84'); if (!neg.neg || PF.plain(neg.g) !== '2^2 \u00d7 3 \u00d7 7') fail('-84');
if (!PF.solve('0').zero) fail('zero');
if (PF.solve('1').g.length !== 0 || !PF.solve('1').one) fail('one');
if (!PF.solve('97').prime || PF.solve('360').prime) fail('prime flag');
if (PF.nice(PF.solve('360').g) !== '2\u00b3 \u00d7 3\u00b2 \u00d7 5') fail('nice 360');
if (PF.solve('1,170').n !== 1170n || PF.solve('12.0').n !== 12n || PF.solve('1 000').n !== 1000n) fail('parsing');
for (const e of ['', '1.5', '1/2', '1e5', 'abc', '10 20', '1000000000000000001', '12345678901234567890']) if (PF.solve(e).ok) fail('should reject ' + e);
const t0 = Date.now(); PF.solve('999999999999999989'); PF.solve('999999866000004473'); if (Date.now() - t0 > 2000) fail('slow');
const page = path.join(__dirname, '..', 'prime-factorisation-calculator.html');
if (fs.existsSync(page) && !fs.readFileSync(page, 'utf8').includes(fs.readFileSync(path.join(__dirname, '..', 'tools', 'prime_factor_engine.js'), 'utf8').trim())) fail('page does not contain the current engine');
console.log('prime_factor_test: ' + vec.length + ' vectors, ' + (bad ? bad + ' FAILED' : 'all passed')); process.exit(bad ? 1 : 0);
