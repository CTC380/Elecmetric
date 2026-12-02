/* Advanced Number Theory Calculator, Mode 05: engine vs independent sympy / Python vectors (tests/gen_number_theory_vectors.py), CEO-note cases, edge cases and page/engine sync.
   Run: node tests/number_theory_test.js */
const fs = require('fs'), path = require('path');
const NT = require('../tools/number_theory_engine.js');
const vec = require('./number_theory_vectors.json');
let bad = 0; const fail = (m) => { bad++; console.log('FAIL', m); };
for (const t of vec) {
  const r = NT.solve(t.in);
  if (!r.ok) { fail('parse ' + t.in); continue; }
  if (!r.allOk) fail('checks ' + t.in);
  t.rows.forEach((w, i) => { const q = r.rows[i];
    if (w.zero) { if (!q.zero) fail('zero row ' + t.in); return; }
    if (q.tau !== w.tau || String(q.sigma) !== w.sigma || String(q.phi) !== w.phi) fail('tau/sigma/phi ' + w.n);
    if (JSON.stringify(q.g.map(x => [String(x[0]), x[1]])) !== JSON.stringify(w.f)) fail('factorisation ' + w.n); });
  if ((r.gcf === null ? null : String(r.gcf)) !== t.gcf) fail('gcf ' + t.in);
  if (t.gcf !== null && String(r.lcm) !== t.lcm) fail('lcm ' + t.in);
  if (t.frac) { if (!r.frac || String(r.frac.num) !== t.frac[0] || String(r.frac.den) !== t.frac[1]) fail('fraction ' + t.in); }
  if (t.ratio) { if (!r.ratio || String(r.ratio.a) !== t.ratio[0] || String(r.ratio.b) !== t.ratio[1]) fail('ratio ' + t.in); }
  if (t.invA !== undefined && (!r.ext || String(r.ext.invA) !== t.invA)) fail('invA ' + t.in);
  if (t.invB !== undefined && (!r.ext || String(r.ext.invB) !== t.invB)) fail('invB ' + t.in);
  if (r.ext) { const [a, b] = r.nums; if (a * r.ext.x + b * r.ext.y !== r.ext.g || r.ext.g !== r.gcf) fail('bezout ' + t.in); }
}
/* CEO-note cases */
const c = (s) => NT.solve(s);
const x = c('360'); if (x.rows[0].tau !== 24 || String(x.rows[0].sigma) !== '1170') fail('tau(360)=24, sigma(360)=1170');
const y = c('360, 84'); if (String(y.gcf) !== '12' || String(y.lcm) !== '2520' || y.tauGcf !== 6) fail('360,84');
if (String(c('-24 36').gcf) !== '12') fail('sign ignored');
if (String(c('0 12').gcf) !== '12' || String(c('0 12').lcm) !== '0') fail('zero');
if (c('0 0').gcf !== null || !c('0 0').undef) fail('all zero undefined');
if (!c('17 31').coprime || !c('6 35 11').pairwise || c('6 10 15').pairwise) fail('coprime flags');
if (String(c('12, 18, 30').gcf) !== '6' || String(c('12, 18, 30').lcm) !== '180') fail('3-number list');
if (c('1,2').ok === false || String(c('1,2').gcf) !== '1') fail('comma separator');
for (const e of ['', '2.5', '3/4', 'x', '1e5', '1000000000000000001', '1 2 3 4 5 6 7 8 9 10 11 12 13']) if (c(e).ok) fail('should reject ' + e);
if (c('12.0 18').ok !== true) fail('12.0 read as 12');
const hug = c('897612484786617600 897612484786617599 999999999999999989 999999999999999961 1000000000000000000 999999999999999877 999999999999999989 3 5 7 11 13'); if (!hug.ok || !hug.allOk) fail('12 large numbers');
if (NT.toCsv(y).split('\n')[0] !== 'number,prime_factorisation,factor_count,factor_sum,totient') fail('csv header');
const page = path.join(__dirname, '..', 'number-theory-calculator.html');
if (fs.existsSync(page)) { const h = fs.readFileSync(page, 'utf8'), rd = (f) => fs.readFileSync(path.join(__dirname, '..', 'tools', f), 'utf8').trim();
  if (!h.includes(rd('prime_factor_engine.js')) || !h.includes(rd('number_theory_engine.js'))) fail('page does not contain the current engines'); }
console.log('number_theory_test: ' + vec.length + ' vectors, ' + (bad ? bad + ' FAILED' : 'all passed')); process.exit(bad ? 1 : 0);
