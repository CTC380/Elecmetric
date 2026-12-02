/* Tests for tools/combo_engine.js (Mode 07, binomial coefficient and Pascal's triangle) against tests/binom_vectors.json
   (independent: tools/gen_binom_vectors.py, Python math.comb, polynomial convolution of (1+x)^n, itertools.combinations, sha256 for huge values)
   and the built page calculators/binomial-coefficient-pascals-triangle/index.html. Run: node tests/binom_test.js */
const C = require('../tools/combo_engine.js'), V = require('./binom_vectors.json'), fs = require('fs'), path = require('path'), crypto = require('crypto');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 80) + ', expected ' + String(b).slice(0, 80)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (a, b) => C.solveBinom({ n: String(a), k: b === undefined ? '' : String(b) });
for (const [N, K, val, dg, h] of V.cases) {
  const tag = '[C(' + N + ',' + K + ')]', x = S(N, K);
  if (!x.ok) { bad(tag + ' rejected: ' + x.error); continue; }
  if (val !== null) eq(x.value, val, 'value ' + tag);
  eq(x.digits, dg, 'digits ' + tag); eq(crypto.createHash('sha256').update(x.value).digest('hex'), h, 'sha256 ' + tag);
  eq(x.verifyOk, true, 'self-checks ' + tag); eq(x.grouped.replace(/,/g, ''), x.value, 'grouping ' + tag);
  ok(x.sentence === 'C(' + N + ', ' + K + ') = ' + x.grouped, 'sentence ' + tag);
  ok(x.steps.length >= 3 && x.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag);
  ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([x.steps, x.sentence, x.hockey])), 'no undefined text ' + tag);
  eq(x.rowSum, String(2n ** BigInt(N)), 'row sum ' + tag);
  if (x.digits > 6) ok(x.sci.indexOf('× 10^' + (x.digits - 1)) > 0 || x.sci.indexOf('× 10^' + x.digits) > 0, 'sci exponent ' + tag);
}
for (const k of Object.keys(V.rows)) { const x = S(k); ok(x.ok, 'row ' + k); eq(x.row.join(','), V.rows[k].join(','), 'row ' + k); eq(x.triangle[Math.min(+k, 30)].join(','), V.rows[Math.min(+k, 30)].join(','), 'triangle last row ' + k); }
for (const k of Object.keys(V.exp)) { const x = S(k); eq(x.expansion.split(' + ').length, +k + 1, 'expansion terms ' + k); eq(x.expansion.split(' + ').map((t) => (t.match(/^(\d+)/) || [0, '1'])[1]).join(','), V.exp[k].join(','), 'expansion coefficients ' + k); }
for (const [a, b, c] of V.brute) eq(S(a, b).value, c, 'itertools ' + a + 'C' + b);
for (const k of Object.keys(V.sums)) eq(S(k).rowSum, V.sums[k], 'row sum ' + k);
for (const k of Object.keys(V.mid)) eq(S(k).middle, V.mid[k], 'middle ' + k);
for (const k of Object.keys(V.oddc)) eq(S(k).oddCount, V.oddc[k] === undefined ? '' : String(2 ** 0 * 0 + (function () { return V.oddc[k]; })()), 'odd count ' + k);
V.err.forEach(([a, b]) => { const r = S(a, b); eq(r.ok, false, 'must refuse [' + a + ', ' + b + ']'); ok(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, 'message for [' + a + ', ' + b + ']'); });
V.empty.forEach(([a, b]) => { const r = S(a, b); ok(r.ok === false && typeof (r.error || r.hint) === 'string' && (r.error || r.hint).length > 5, 'empty input flagged [' + a + ', ' + b + ']'); });
[[10, 3, '120'], [52, 5, '2598960'], [49, 6, '13983816'], [5, 0, '1'], [5, 5, '1'], [0, 0, '1'], [100, 50, '100891344545564193334812497256']].forEach(([a, b, v]) => eq(S(a, b).value, v, 'known ' + a + 'C' + b));
eq(S('1,000', '2').value, '499500', 'thousands separators'); eq(S(' 10 ', ' 3 ').value, '120', 'spaces trimmed');
eq(S(4, 2).expansion, 'x^4 + 4x^3 y + 6x^2 y^2 + 4x y^3 + y^4', '(x+y)^4'); eq(S(0).expansion, '1', '(x+y)^0'); eq(S(1).expansion, 'x + y', '(x+y)^1'); eq(S(21).expansion, null, 'no expansion above 20'); eq(S(101).row, null, 'no full row above 100');
eq(S(30).triangle.length, 31, 'triangle rows'); eq(S(5000).triangle.length, 31, 'triangle capped'); eq(S(10, 3).parents.join(','), '36,84', 'Pascal parents');
eq(S(10, 3).hockey.sum, '330', 'hockey sum'); eq(S(10, 3).hockey.target, '330', 'hockey target'); ok(S(12, 5).verify.length >= 8 && S(12, 5).verify.every((c) => c[1] === true), 'at least eight checks, all passing');
eq(C.pascalRow(6).join(','), '1,6,15,20,15,6,1', 'pascalRow');
const pg = path.join(__dirname, '../calculators/binomial-coefficient-pascals-triangle/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>Binomial Coefficient/.test(h), 'page title'); ok(h.indexOf('id="ns-n"') > 0 && h.indexOf('id="ns-r"') > 0, 'inputs present'); ok(h.indexOf('COMBO') > 0, 'engine inlined');
  ok(h.indexOf('C(10, 3) = C(9, 2) + C(9, 3) = 36 + 84 = 120') > 0, 'worked example calculated by the engine'); ok(h.indexOf('x^4 + 4x^3 y + 6x^2 y^2 + 4x y^3 + y^4') > 0, 'expansion text');
  ok(!/undefined|NaN|\[object Object\]/.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in page text');
  ok(/href="\.\.\/combinatorial-probability-calculator\//.test(h), 'mode strip links to Mode 08'); ok((h.match(/<h1/g) || []).length === 1, 'one h1');
} else bad('built page missing');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
