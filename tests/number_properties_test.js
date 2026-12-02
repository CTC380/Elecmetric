/* Number Properties Calculator, Mode 04: engine vs independent sympy vectors (tests/gen_number_properties_vectors.py), CEO-note cases, edge cases and page/engine sync.
   Run: node tests/number_properties_test.js */
const fs = require('fs'), path = require('path');
const NP = require('../tools/number_properties_engine.js');
const vec = require('./number_properties_vectors.json');
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
for (const t of vec) {
  const r = NP.solve(t.n);
  if (r.tau !== t.tau || String(r.sigma) !== t.sigma || String(r.proper) !== t.proper) fail('sums ' + t.n);
  if (r.cls !== t.cls || r.aliquot !== t.aliquot) fail('class ' + t.n);
  if (r.square !== t.square || r.cube !== t.cube || r.even !== t.even || r.squarefree !== t.squarefree) fail('flags ' + t.n);
  if (!r.allOk) fail('checks ' + t.n);
}
/* CEO-note cases */
const c = (s) => NP.solve(s);
if (c('12').tau !== 6) fail('factors of 12');
if (c('360').tau !== 24 || String(c('360').sigma) !== '1170' || String(c('360').proper) !== '810' || c('360').aliquot !== 'abundant') fail('360');
if (c('28').aliquot !== 'perfect' || String(c('28').proper) !== '28') fail('28 perfect');
if (c('13').cls !== 'prime' || c('1').cls !== 'neither' || c('36').cls !== 'composite') fail('prime/composite/neither');
for (const p of ['6', '28', '496', '8128', '33550336', '8589869056', '137438691328']) if (c(p).aliquot !== 'perfect') fail('perfect ' + p);
if (c('-27').cube !== true || c('-27').square !== false || c('-27').neg !== true) fail('-27');
if (c('1').aliquot !== 'deficient' || c('97').aliquot !== 'deficient' || c('2').aliquot !== 'deficient') fail('deficient');
if (c('945').aliquot !== 'abundant' || c('945').even) fail('945 odd abundant');
const z = c('0'); if (!z.zero || !z.even || !z.square || !z.cube || !/undefined/.test(NP.toText(z))) fail('zero');
for (const e of ['', '2.5', '3/4', 'x', '5 6', '1000000000000000001']) if (c(e).ok) fail('should reject ' + e);
const big = c('897612484786617600'); if (big.tau !== 103680 || !big.allOk) fail('max-divisor number');
if (NP.toCsv(c('28')).split('\n')[0] !== 'number,property,value') fail('csv header');
const page = path.join(__dirname, '..', 'number-properties-calculator.html');
if (fs.existsSync(page)) { const h = fs.readFileSync(page, 'utf8'), rd = (f) => fs.readFileSync(path.join(__dirname, '..', 'tools', f), 'utf8').trim();
  if (!h.includes(rd('prime_factor_engine.js')) || !h.includes(rd('number_properties_engine.js'))) fail('page does not contain the current engines'); }
console.log('number_properties_test: ' + vec.length + ' vectors, ' + (bad ? bad + ' FAILED' : 'all passed')); process.exit(bad ? 1 : 0);
