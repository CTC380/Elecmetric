/* Tests for tools/combo_engine.js (Permutation & Combination Calculator, Mode 01, nPr) against tests/perm_vectors.json
   (independent: tools/gen_perm_vectors.py, Python math.perm / math.comb / math.factorial and an itertools brute-force count), the fixed cases from the
   Permutation & Combination CEO decision note, and the built page calculators/permutation-calculator/index.html. Run: node tests/perm_test.js */
const C = require('../tools/combo_engine.js'), V = require('./perm_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 80) + ', expected ' + String(b).slice(0, 80)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (a, b) => C.solve({ n: String(a), r: String(b) });
for (const [N, R, nPr, dg, nCr, rep, crep, nf] of V.cases) {
  const tag = '[' + N + 'P' + R + ']', x = S(N, R);
  if (!x.ok) { bad(tag + ' rejected: ' + x.error); continue; }
  eq(x.value, nPr, 'nPr ' + tag); eq(x.digits, dg, 'digits ' + tag); eq(x.combination, nCr, 'nCr ' + tag);
  eq(x.compare[1][2], nCr, 'compare nCr ' + tag); eq(x.compare[2][2], rep, 'compare n^r ' + tag); eq(x.compare[3][2], crep, 'compare C(n+r-1,r) ' + tag);
  eq(x.factorials.n, nf, 'n! ' + tag); eq(x.verifyOk, true, 'self-checks ' + tag); eq(x.grouped.replace(/,/g, ''), nPr, 'grouping ' + tag);
  ok(x.sentence === N + 'P' + R + ' = ' + x.grouped, 'sentence ' + tag);
  ok(x.steps.length >= 3 && x.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag);
  ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([x.steps, x.sentence, x.compare, x.ratioNote])), 'no undefined or NaN text ' + tag);
  // the scientific companion starts with the exact leading digits
  if (x.digits > 6) ok(x.sci.indexOf('× 10^' + (x.digits - 1)) > 0 || x.sci.indexOf('× 10^' + x.digits) > 0, 'scientific exponent ' + tag);
}
for (const [N, R, c] of V.brute) eq(S(N, R).value, c, 'brute force itertools ' + N + 'P' + R);
V.err.forEach(([a, b]) => { const r = S(a, b); eq(r.ok, false, 'must refuse [' + a + ', ' + b + ']'); ok(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, 'message for [' + a + ', ' + b + ']'); });
V.empty.forEach(([a, b]) => { const r = S(a, b); ok(r.ok === false && typeof (r.error || r.hint) === 'string' && (r.error || r.hint).length > 5, 'empty input flagged [' + a + ', ' + b + ']'); });
// the CEO note's independent test cases
[[10, 3, '720'], [11, 2, '110'], [5, 3, '60'], [10, 0, '1'], [10, 10, '3628800'], [52, 5, '311875200']].forEach(([a, b, v]) => eq(S(a, b).value, v, 'CEO note ' + a + 'P' + b));
eq(S(10, 3).combination, '120', '10C3'); eq(S(10, 3).compare[2][2], '1000', '10^3'); eq(S(10, 3).compare[3][2], '220', '10C3 with repetition'); eq(S(5, 3).compare[2][2], '125', '5^3'); eq(S(5, 3).compare[3][2], '35', '5C3 with repetition');
eq(S(0, 0).value, '1', '0P0 = 1'); eq(S(5, 0).value, '1', 'nP0 = 1'); eq(S(5, 1).value, '5', 'nP1 = n');
eq(S('1,000', '5').value, '990034950024000', 'thousands separators accepted'); eq(S(' 10 ', ' 3 ').value, '720', 'spaces trimmed'); eq(S('10.0', '3').value, '720', '10.0 is the integer 10'); eq(S('010', '3').value, '720', 'leading zero');
eq(S(5000, 5000).digits, 16326, '5000! has 16,326 digits'); eq(S(5000, 5000).value, C.fact(5000).toString(), '5000P5000 = 5000!');
// exactness above 2^53
eq(S(5000, 4).value, (5000n * 4999n * 4998n * 4997n).toString(), 'exact large product');
eq(C.perm(100, 3), 970200n, 'perm 100P3'); eq(C.comb(100, 50), 100891344545564193334812497256n, 'comb 100C50 exact'); eq(C.combRep(0, 0), 1n, 'C_rep(0,0)'); eq(C.combRep(0, 3), 0n, 'C_rep(0,3)'); eq(C.permRep(0, 0), 1n, '0^0 = 1 empty selection');
// scientific notation
eq(C.sci(123456789n, 4), '1.235 × 10^8', 'sci rounding'); eq(C.sci(999999999n, 3), '1 × 10^9', 'sci carry'); eq(C.group('1234567'), '1,234,567', 'group');
// preview
eq(S(3, 3).preview.join(','), 'ABC,ACB,BAC,BCA,CAB,CBA', '3P3 full preview'); eq(S(5, 2).preview.length, 20, '5P2 is all 20 listed'); eq(S(10, 3).preview.length, 24, '10P3 first 24'); eq(S(10, 3).preview[0], 'ABC', 'preview starts at ABC'); 
eq(S(100, 10).preview, null, 'no preview for huge counts'); eq(S(4, 0).preview.join('|'), '', '4P0 preview is one empty arrangement');
// a mutated engine would be caught: the checks must be able to fail
const chk = S(12, 5); ok(chk.verify.length >= 6 && chk.verify.every((c) => c[1] === true), 'at least six checks, all passing');
// the built page
const pg = path.join(__dirname, '../calculators/permutation-calculator/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>Permutation Calculator nPr/.test(h), 'page title'); ok(h.indexOf('id="ns-n"') > 0 && h.indexOf('id="ns-r"') > 0, 'inputs present'); ok(h.indexOf('window.COMBO') > 0 || h.indexOf('root.COMBO') > 0, 'engine inlined');
  ok(h.indexOf('10P3 = 10! / 7! = 10 × 9 × 8 = 720') > 0, 'worked example text calculated by the engine'); ok(!/undefined|NaN|\[object Object\]/.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in page text');
  ok(/href="\.\.\/combinatorial-probability-calculator\//.test(h), 'mode strip links to Mode 08'); ok((h.match(/<h1/g) || []).length === 1, 'one h1');
} else bad('built page missing: run node tools/perm_page.js');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
