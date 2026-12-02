/* Tests for tools/combo_engine.js solveFact (Permutation & Combination Calculator, Mode 04, Factorial) against tests/fact_vectors.json
   (independent: tools/gen_fact_vectors.py, Python math.factorial / math.perm / math.comb, a loop double factorial and sha256 of large values),
   the CEO note's fixed cases and the built page calculators/factorial-calculator/index.html. Run: node tests/fact_test.js */
const C = require('../tools/combo_engine.js'), V = require('./fact_vectors.json'), fs = require('fs'), path = require('path'), crypto = require('crypto');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 80) + ', expected ' + String(b).slice(0, 80)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const S = (a, b) => C.solveFact({ n: String(a), r: b === undefined ? '' : String(b) });
for (const [N, dg, tz, hf, hd, sf, sd] of V.cases) {
  const tag = '[' + N + '!]', x = S(N);
  if (!x.ok) { bad(tag + ' rejected: ' + x.error); continue; }
  eq(x.digits, dg, 'digits ' + tag); eq(x.trailingZeros, tz, 'trailing zeros ' + tag); eq(sha(x.value), hf, 'exact value sha256 ' + tag); eq(sha(x.doubleFactorial), hd, 'double factorial sha256 ' + tag);
  if (sf) { eq(x.value, sf, 'value ' + tag); eq(x.doubleFactorial, sd, 'n!! ' + tag); }
  eq(x.verifyOk, true, 'self-checks ' + tag); eq(x.grouped.replace(/,/g, ''), x.value, 'grouping ' + tag);
  ok(x.steps.length >= 3 && x.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag);
  ok(!/undefined|NaN|\[object|null/.test(JSON.stringify([x.steps, x.sentence, x.sci])), 'no undefined or NaN text ' + tag);
  if (N >= 1) ok(x.stirling && x.stirling.relErr < 0.1 / N + 1e-9, 'Stirling error bound ' + tag);
}
for (const [N, R, np, nc, rf, nrf] of V.rcases) { const x = S(N, R), tag = '[' + N + ',' + R + ']'; if (!x.ok) { bad(tag + ' rejected'); continue; } eq(x.perm, np, 'nPr ' + tag); eq(x.comb, nc, 'nCr ' + tag); eq(x.rFact, rf, 'r! ' + tag); eq(x.nrFact, nrf, '(n-r)! ' + tag); eq(x.verifyOk, true, 'checks with r ' + tag); ok(x.verify.length >= 8, 'extra checks with r ' + tag); }
V.err.forEach(([a, b]) => { const r = S(a, b); eq(r.ok, false, 'must refuse [' + a + ', ' + b + ']'); ok(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, 'message for [' + a + ', ' + b + ']'); });
{ const r = S('', ''); ok(r.ok === false && typeof (r.error || r.hint) === 'string', 'empty input flagged'); }
// fixed cases
[[0, '1'], [1, '1'], [5, '120'], [10, '3628800'], [20, '2432902008176640000'], [25, '15511210043330985984000000']].forEach(([a, v]) => eq(S(a).value, v, 'known ' + a + '!'));
eq(S(10).doubleFactorial, '3840', '10!!'); eq(S(7).doubleFactorial, '105', '7!!'); eq(S(0).doubleFactorial, '1', '0!!'); eq(S(25).trailingZeros, 6, '25! zeros'); eq(S(100).trailingZeros, 24, '100! zeros'); eq(S(52).digits, 68, '52! digits');
eq(S('1,000').digits, 2568, 'thousands separators accepted'); eq(S('20000').digits, 77338, '20000! digits'); eq(S(' 10 ').value, '3628800', 'spaces trimmed'); eq(S('010').value, '3628800', 'leading zero');
eq(S(0).prev, null, '0! has no previous'); eq(S(1).prev, '1', '1! previous = 0! = 1'); ok(S(4).verify.some((c) => /n = 4/.test(c[0])), 'Wilson special case for 4');
ok(S(20000).value.length === 77338 && S(20000).verifyOk, '20000! exact and verified');
{ const t = Date.now(); S(20000); ok(Date.now() - t < 3000, '20000! computes in under 3 seconds (took ' + (Date.now() - t) + ' ms)'); }
eq(C.group('1234567'), '1,234,567', 'group'); eq(C.group('123'), '123', 'group short'); eq(C.group('1234'), '1,234', 'group 4'); eq(C.group('-1234567'), '-1,234,567', 'group negative'); eq(C.group('123456'), '123,456', 'group 6');
const pg = path.join(__dirname, '../calculators/factorial-calculator/index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>Factorial Calculator n!/.test(h), 'page title'); ok(h.indexOf('id="ns-n"') > 0 && h.indexOf('id="ns-r"') > 0, 'inputs present'); ok(h.indexOf('solveFact') > 0, 'engine inlined');
  ok(h.indexOf('10! = 10 × 9 × 8 × 7 × 6 × 5 × 4 × 3 × 2 × 1 = 3,628,800') > 0, 'worked example calculated by the engine'); ok(!/undefined|NaN|\[object Object\]/.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), 'no undefined or NaN in page text');
  ok(/href="\.\.\/combinatorial-probability-calculator\//.test(h), 'mode strip links to Mode 08'); ok((h.match(/<h1/g) || []).length === 1, 'one h1');
  ok(['permutation-calculator', 'combination-calculator', 'permutation-combination-with-repetition'].every((d) => h.indexOf('href="../' + d + '/"') > 0), 'links Modes 01 to 03');
} else bad('built page missing: run node tools/fact_page.js');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
