/* Tests for tools/bigpow_engine.js (Big Number Calculator, Mode 03, Power, Root & Factorial) against tests/bigpow_vectors.json (independent: gen_bigpow_vectors.py, Python ints, Fraction, math.factorial),
   the fixed cases from the Big Number Calculator CEO decision note, the documented limits, and the built page calculators/big-power-factorial-calculator/index.html. */
const B = require('../tools/bigpow_engine.js'), V = require('./bigpow_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 90) + ', expected ' + String(b).slice(0, 90)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const S = (a, op, b, places, mode, zeros) => B.solve({ a, op, b, places, mode, zeros });
const clean = (r) => !/NaN|\[object|\bnull\b|\bundefined\b/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.headline, r.notes, r.csv]));
const tg = (a, op, b, p, m) => '[' + op + ' ' + (a.length > 20 ? a.slice(0, 8) + '..(' + a.length + ')' : a) + ' ' + b + (op === 'fact' || op === 'sq' ? '' : ' p' + p + ' ' + m) + ']';
for (const [a, op, b, places, mode, trim, keep, exact, an, rational, ef, tz] of V.solve) {
  const tag = tg(a, op, b, places, mode), r = S(a, op, b, places, mode, 'trim'), rk = S(a, op, b, places, mode, 'keep');
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(r.result, trim, 'result trimmed ' + tag); eq(rk.result, keep, 'result kept ' + tag); eq(r.exact, exact, 'exact flag ' + tag); eq(r.rounded, !exact, 'rounded flag ' + tag);
  if (op === 'sqrt' || op === 'cbrt' || op === 'root') { eq(r.rational, rational, 'rational flag ' + tag); eq(r.exactFraction, ef, 'exact root fraction ' + tag); }
  if (op === 'pow' && ef !== null) eq(r.exactFraction, ef, 'exact reciprocal ' + tag);
  if (op === 'fact') eq(r.trailingZeros, tz, 'trailing zeros ' + tag);
  const x = r.analysis; eq(x.digits, an.digits, 'digits ' + tag); eq(x.intDigits, an.int, 'integer digits ' + tag); eq(x.fracDigits, an.frac, 'fraction digits ' + tag); eq(x.sigDigits, an.sig, 'significant digits ' + tag); eq(x.sign, an.sign, 'sign ' + tag); eq(x.sci, an.sci, 'scientific ' + tag); eq(x.eng, an.eng, 'engineering ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag); if (!r.verifyOk) console.log(r.verify.filter((v) => !v[1]).map((v) => v[0]));
  ok(r.verify.length >= 4, 'number of checks ' + tag); ok(Array.isArray(r.steps) && r.steps.length >= 3 && r.steps.every((s) => typeof s.title === 'string' && s.lines.length >= 1), 'working ' + tag); ok(clean(r), 'clean text ' + tag);
  ok(r.csv.indexOf('"Quantity","Value"') === 0 && r.csv.split('\r\n').length >= 7, 'csv ' + tag); ok(r.summary.indexOf((op === 'fact' ? 'n! = ' : 'Result = ') + trim) >= 0, 'summary holds the digits ' + tag);
}
for (const [a, op, b, p, sub] of V.err) { const r = S(a, op, b, p); const tag = '[' + op + ' ' + String(a).slice(0, 12) + ' ' + b + ' ' + p + ']'; ok(r.ok === false && !r.empty, 'refused ' + tag); ok(r.error && r.error.indexOf(sub) >= 0, 'message contains "' + sub + '" ' + tag + ' got ' + r.error); }
for (const [a, op, b] of V.empty) { const r = S(a, op, b); ok(r.ok === false && r.empty === true && r.hint && r.hint.length > 10, 'empty hint [' + op + '|' + a + '|' + b + ']'); }
// CEO note
eq(S('2', 'pow', '256').result, '115792089237316195423570985008687907853269984665640564039457584007913129639936', '2^256'); eq(S('2', 'pow', '256').analysis.digits, 78, '2^256 has 78 digits'); eq(S('2', 'pow', '100').result, '1267650600228229401496703205376', '2^100');
eq(S('999999', 'sq').result, '999998000001', '999999 squared'); eq(S('100', 'fact').analysis.digits, 158, '100! has 158 digits'); eq(S('100', 'fact').result.slice(0, 20), '93326215443944152681', '100! starts'); eq(S('100', 'fact').trailingZeros, 24, '100! ends in 24 zeros');
eq(S('144', 'sqrt').result, '12', 'sqrt 144'); eq(S('144', 'sqrt').exact, true, 'sqrt 144 exact'); eq(S('2', 'sqrt', '', 8).result, '1.41421356', 'sqrt 2 at 8 places'); eq(S('2', 'sqrt', '', 8).exact, false, 'sqrt 2 rounded'); eq(S('2', 'sqrt', '', 8).rational, false, 'sqrt 2 irrational');
eq(S('123456789', 'sqrt', '', 10).result, '11111.1110605556', 'sqrt 123456789'); eq(S('123456789', 'cbrt', '', 10).result, '497.9338592182', 'cbrt 123456789'); eq(S('2', 'pow', '-10').result, '0.0009765625', '2^-10'); eq(S('2', 'pow', '-10').exact, true, '2^-10 exact');
eq(S('10', 'pow', '1000').result, '1' + '0'.repeat(1000), '10^1000'); eq(S('10', 'pow', '1000').analysis.sci, '1\u00d710^1000', '10^1000 scientific'); eq(S('-3', 'fact').ok, false, 'negative factorial is an error'); eq(S('0', 'fact').result, '1', '0!'); eq(S('1.1', 'pow', '100').exact, true, '1.1^100 is exact');
eq(S('0', 'pow', '0').result, '1', '0^0'); ok(S('0', 'pow', '0').notes.some((t) => /0\^0/.test(t)), '0^0 note'); eq(S('-8', 'cbrt').result, '-2', 'cbrt of -8'); eq(S('-8', 'sqrt').ok, false, 'sqrt of -8 refused');
eq(S('2', 'pow', '-10', 5).exact, false, '2^-10 at 5 places is rounded'); eq(S('2', 'pow', '-10', 5).result, '0.00098', '2^-10 at 5 places'); eq(S('2', 'pow', '-10', 5).expansion.places, 10, '2^-10 ends after 10 places');
eq(S('2', 'pow', '256').floatText, '1.157920892373162e+77', 'floating point form of 2^256'); eq(S('2', 'pow', '256').floatDiffers, true, 'floating point differs for 2^256'); eq(S('171', 'fact').floatText, 'Infinity', 'floating point overflows at 171!'); eq(S('10', 'fact').floatDiffers, false, '10! agrees in floating point');
eq(S('1', 'pow', '1000000').result, '1', '1^1000000'); eq(S('2', 'pow', '1000001').ok, false, 'exponent above the maximum'); eq(S('2', 'pow', '66438').ok, true, '2^66438 (exactly 20,000 digits) is allowed'); eq(S('2', 'pow', '66439').ok, false, '2^66439 refused');
eq(S('2.50', 'sq', '', 20, 'half-up', 'keep').result, '6.2500', 'keep zeros of a square'); eq(S('2.50', 'sq').result, '6.25', 'trim zeros of a square'); eq(S('2', 'sqrt', '', 5, 'half-up', 'keep').result, '1.41421', 'sqrt keep'); eq(S('4', 'sqrt', '', 5, 'half-up', 'keep').result, '2.00000', 'exact root keeps the chosen places');
eq(S('5', 'fact', '', 20, 'half-up', 'keep').result, '120', 'factorial ignores zeros option'); eq(S('5e1', 'fact').result.slice(0, 6), '304140', '5e1 is read as 50'); eq(S('5.0', 'fact').result, '120', '5.0 is a whole number'); eq(S('1,000', 'fact').analysis.digits, 2568, '1,000! has 2568 digits');
eq(B.iroot(10n ** 40n, 2), 10n ** 20n, 'iroot exact square'); eq(B.iroot(10n ** 40n - 1n, 2), 10n ** 20n - 1n, 'iroot just below'); eq(B.iroot(27n, 3), 3n, 'iroot cube'); eq(B.iroot(26n, 3), 2n, 'iroot below a cube'); eq(B.legendre(100), 24, 'Legendre 100'); eq(B.product(1, 10), 3628800n, 'product tree 10!');
// limits and speed
let t0 = Date.now(); const f5 = S('5000', 'fact'); ok(f5.ok && f5.verifyOk && f5.analysis.digits === 16326 && Date.now() - t0 < 3000, '5000! finishes in time and has 16326 digits');
t0 = Date.now(); const sq = S('5'.repeat(500), 'sqrt', '', 2000); ok(sq.ok && sq.verifyOk && Date.now() - t0 < 3000, 'a 500-digit square root to 2000 places finishes in time');
t0 = Date.now(); const rt = S('7', 'root', '1000', 50); ok(rt.ok && rt.verifyOk && Date.now() - t0 < 3000, 'a 1000th root finishes in time');
t0 = Date.now(); const pw = S('123456789', 'pow', '2469'); ok(pw.ok && pw.verifyOk && Date.now() - t0 < 3000, 'a near-limit power finishes in time');
t0 = Date.now(); const np = S('3', 'pow', '-9000', 2000); ok(np.ok && np.verifyOk && Date.now() - t0 < 3000, 'a large negative power to 2000 places finishes in time');
// the working
const w1 = S('13', 'pow', '3'); ok(w1.steps.some((s) => s.table), 'square-and-multiply table'); const w2 = S('5', 'fact'); eq(w2.steps.find((s) => s.table).table.rows.map((r) => r[1]).join(','), '1,2,6,24,120', 'factorial table of 5!'); ok(w2.steps.some((s) => /Legendre/.test(s.lines.join(' '))), 'trailing zero step');
ok(S('2', 'sqrt').steps.some((s) => /irrational/.test(s.lines.join(' '))), 'irrational root explained'); ok(S('144', 'sqrt').steps.some((s) => /exact/.test(s.lines.join(' '))), 'exact root explained');
// the built page
const base = path.join(__dirname, '..', 'calculators'), hp = path.join(base, 'big-power-factorial-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,60}<\/title>/.test(html), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'meta description length');
  eq((html.match(/<h1>/g) || []).length, 1, 'one h1'); ok(/id="ns-a"/.test(html) && /id="ns-b"/.test(html) && /id="ns-ops"/.test(html) && /id="ns-out"/.test(html) && /id="ns-steps"/.test(html) && /id="ns-verify"/.test(html) && /id="ns-places"/.test(html) && /id="ns-mode"/.test(html) && /id="ns-zeros"/.test(html), 'tool markup');
  ['pow', 'sq', 'sqrt', 'cbrt', 'root', 'fact'].forEach((o) => ok(html.indexOf('data-op="' + o + '"') >= 0, 'operation button ' + o));
  ok(!/NaN|\[object/.test(txt) && !/undefined/.test(txt.replace(/(is |says |>)undefined/g, '')), 'no undefined or NaN in the page text');
  ok(/<nav class="fmodes"/.test(html) && /aria-current="page">Mode 03 · Power, Root &amp; Factorial/.test(html) && /href="\.\.\/big-number-calculator\/"/.test(html) && /href="\.\.\/big-decimal-calculator\/"/.test(html), 'mode strip with Mode 03 current and links to Modes 01 and 02');
  ok(/href="\.\.\/big-number-theory-calculator\/">Mode 04 · Number Theory/.test(html) && /href="\.\.\/big-number-analysis-calculator\/">Mode 05 · Numerical Analysis/.test(html) && !/\(coming\)/.test(html), 'Modes 04 and 05 are links and none is left as coming');
  ['big-number-calculator', 'big-decimal-calculator', 'exponent-calculator', 'square-root-calculator', 'cube-root-calculator', 'nth-root-calculator', 'factorial-calculator', 'scientific-notation-calculator'].forEach((s) => ok(html.indexOf('href="../' + s + '/"') >= 0 && fs.existsSync(path.join(base, s, 'index.html')), 'related link resolves: ' + s));
  ok(txt.indexOf('115792089237316195423570985008687907853269984665640564039457584007913129639936') >= 0 && txt.indexOf('1.4142135623730951') >= 0 && /Limits and how results are checked/.test(txt) && /Exact or irrational/.test(txt) && /How fast factorials grow/.test(txt), 'page shows 2^256, the floating-point square root of 2, the growth, exactness and limits sections');
  ok(/window\.BIGP|root\.BIGP/.test(html) && /window\.BIGD|root\.BIGD/.test(html) && /elecmetric\.bigpow\.history/.test(html), 'engines and client are inlined');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved((/<main[\s\S]*?<\/main>/.exec(txt) || [txt])[0]).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts in the page');
}
console.log('big power engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
