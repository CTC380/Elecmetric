/* Factor Pairs Calculator, Mode 03: engine vs independent sympy vectors (tests/gen_factor_pairs_vectors.py), CEO-note cases, edge cases and page/engine sync.
   Run: node tests/factor_pairs_test.js */
const fs = require('fs'), path = require('path');
const FP = require('../tools/factor_pairs_engine.js');
const vec = require('./factor_pairs_vectors.json');
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
const s2 = (a) => a.map(q => [String(q[0]), String(q[1])]);
for (const t of vec) {
  const r = FP.solve(t.n);
  if (JSON.stringify(s2(r.pairs)) !== JSON.stringify(t.pairs)) fail('pairs ' + t.n);
  if (String(r.equal) !== String(t.equal)) fail('equal ' + t.n);
  if (JSON.stringify(s2(r.signed)) !== JSON.stringify(t.signed)) fail('signed ' + t.n);
  if (r.tau !== t.tau) fail('tau ' + t.n);
  if (!r.allOk) fail('checks ' + t.n);
}
/* CEO-note cases */
const r36 = FP.solve('36');
if (r36.pairCount !== 5 || r36.equal !== 6n) fail('36 should have 5 pairs and equal pair 6');
if (s2(r36.pairs).map(q => q.join('x')).join(',') !== '1x36,2x18,3x12,4x9,6x6') fail('36 pairs');
if (FP.solve('-36').signedCount !== 9 || FP.solve('36').signedCount !== 5) fail('signed counts for 36');
if (FP.solve('1').pairCount !== 1 || FP.solve('1').equal !== 1n) fail('1');
if (FP.solve('13').pairCount !== 1 || !FP.solve('13').prime) fail('13');
if (FP.solve('360').pairCount !== 12 || FP.solve('360').equal !== null) fail('360');
if (!FP.solve('0').zero || !/undefined/.test(FP.toText(FP.solve('0')))) fail('zero');
for (const e of ['', '2.5', '3/4', 'x', '5 6', '1000000000000000001']) if (FP.solve(e).ok) fail('should reject ' + e);
/* largest count: 897612484786617600 has 103,680 factors */
const big = FP.solve('897612484786617600'); if (big.tau !== 103680 || big.pairCount !== 51840 || !big.allOk) fail('max-divisor number');
if (FP.toCsv(r36).split('\n')[0] !== 'number,factor_a,factor_b,product,kind') fail('csv header');
const page = path.join(__dirname, '..', 'factor-pairs-calculator.html');
if (fs.existsSync(page)) { const h = fs.readFileSync(page, 'utf8'), rd = (f) => fs.readFileSync(path.join(__dirname, '..', 'tools', f), 'utf8').trim();
  if (!h.includes(rd('prime_factor_engine.js')) || !h.includes(rd('factor_pairs_engine.js'))) fail('page does not contain the current engines'); }
console.log('factor_pairs_test: ' + vec.length + ' vectors, ' + (bad ? bad + ' FAILED' : 'all passed')); process.exit(bad ? 1 : 0);
