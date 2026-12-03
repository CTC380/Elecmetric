/* Tests for tools/sn_arith_engine.js (Scientific Notation Calculator, Mode 02, Scientific Arithmetic) against tests/sn_arith_vectors.json
   (independent: gen_sn_arith_vectors.py, Python Decimal and exact Fraction, which must agree before a vector is written), the worked examples of the
   CEO decision note, error cases, algebraic properties, and (when built) the page calculators/scientific-notation-arithmetic/index.html.
   Run: node tests/sn_arith_test.js */
const A = require('../tools/sn_arith_engine.js'), V = require('./sn_arith_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const X = (t) => String(t).replace(/\u00d7/g, 'x');
const R = (op, a, b, sig) => A.run({ op, a, b, sig: sig || 'auto' });
const H = (r) => X(r.headline);
for (const [op, a, b, sig, sci, exact] of V.cases) {
  const r = R(op, a, b, sig), tag = '[' + op + ' ' + a + (b ? ' , ' + b : '') + ' sig ' + sig + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(H(r), X(sci), 'result ' + tag); eq(r.exact, exact, 'exact flag ' + tag); eq(r.verifyOk, true, 'checks ' + tag + ' ' + JSON.stringify(r.verify.filter((v) => !v.ok)));
  ok(r.verify.length >= 1 || r.value.sign === 0, 'has a check ' + tag);
  ok(Array.isArray(r.steps) && r.steps.length >= 3 && r.steps.every((s) => typeof s === 'string' && s.length > 8), 'working ' + tag);
  ok(!/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.rows.map((x) => [x.text === null ? '' : x.text, x.copy === null ? '' : x.copy]), r.summary, r.notes, r.verify, r.expression])), 'no undefined or NaN text ' + tag);
  ok(!/e\+|e-\d/.test(r.headline), 'no JavaScript exponent text ' + tag);
}
// the CEO note examples
eq(H(R('add', '2e3', '3e2')), '2.3 x 10^3', 'note add'); eq(H(R('sub', '5e6', '2e6')), '3 x 10^6', 'note sub'); eq(H(R('mul', '2e3', '3e4')), '6 x 10^7', 'note mul'); eq(H(R('div', '8e6', '2e2')), '4 x 10^4', 'note div');
eq(H(R('pow', '2e3', '2')), '4 x 10^6', 'note power'); eq(H(R('sqrt', '9e6')), '3 x 10^3', 'note sqrt'); eq(H(R('recip', '2e3')), '5 x 10^-4', 'note reciprocal'); eq(H(R('square', '2e3')), '4 x 10^6', 'square');
ok(R('add', '2e3', '3e2').steps.some((s) => /differ/.test(s) && /0\.3/.test(s)), 'addition shows the alignment of exponents');
ok(R('mul', '2e3', '3e4').steps.some((s) => /Add the exponents: 3 \+ 4 = 7/.test(s)), 'multiplication adds the exponents');
ok(R('div', '8e6', '2e2').steps.some((s) => /Subtract the exponents: 6 .* 2 = 4/.test(s)), 'division subtracts the exponents');
// exactness and size
eq(H(R('add', '1e20', '1')), '1.00000000000000000001 x 10^20', 'no precision lost in 1e20 + 1'); eq(H(R('sub', '1e16', '1')), '9.999999999999999 x 10^15', '1e16 - 1');
eq(R('sub', '1.5', '1.5').value.sign, 0, 'exact cancellation to zero'); eq(H(R('sub', '1.5', '1.5')), '0', 'zero text');
eq(H(R('div', '1', '3')), '3.33333333333333 x 10^-1', '1/3 default 15'); eq(R('div', '1', '3').exact, false, '1/3 not exact'); eq(H(R('div', '1', '3', '4')), '3.333 x 10^-1', '1/3 to 4'); eq(H(R('div', '2', '3', '4')), '6.667 x 10^-1', '2/3 rounds up');
eq(H(R('sqrt', '2', '', '10')), '1.414213562 x 10^0', 'sqrt 2'); eq(H(R('mul', '4.7e3', '2.2e-6')), '1.034 x 10^-2', 'RC product exact'); eq(H(R('pow', '2', '10')), '1.024 x 10^3', '2^10'); eq(H(R('pow', '2', '-3')), '1.25 x 10^-1', '2^-3'); eq(H(R('pow', '-2', '3')), '-8 x 10^0', '(-2)^3'); eq(H(R('pow', '-2', '4')), '1.6 x 10^1', '(-2)^4'); eq(H(R('pow', '5', '0')), '1 x 10^0', 'n = 0');
eq(R('pow', '7', '1000').exact, true, '7^1000 exact (845 digits)'); eq(R('pow', '7', '1000').value.digits.length, 846, '7^1000 digits'); eq(R('pow', '3', '1000', '12').exact, true, '3^1000 is exact (478 digits) even when shown to 12 sf'); eq(R('pow', '3', '1000', '12').rounded === undefined && /^\d\.\d{11} x 10\^477$/.test(H(R('pow', '3', '1000', '12'))), true, '3^1000 shown to 12 sf'); eq(R('pow', '12', '1000').exact, false, '12^1000 has 1080 digits, so it is rounded'); eq(H(R('pow', '12', '1000')).replace(/\d/g, '#'), '#.############## x ##^####', '12^1000 shown to 15 figures');
// zero and signs
eq(H(R('mul', '0', '5e3')), '0', '0 x 5e3'); eq(H(R('add', '0', '5e3')), '5 x 10^3', '0 + 5e3'); eq(H(R('mul', '-3e5', '4e-8')), '-1.2 x 10^-2', 'negative product'); eq(H(R('div', '0', '7')), '0', '0 / 7'); eq(H(R('sqrt', '0')), '0', 'sqrt 0'); eq(H(R('square', '-4e-3')), '1.6 x 10^-5', 'square of negative');
// errors
for (const [op, a, b, what] of [['div', '1', '0', 'division by zero'], ['recip', '0', '', 'reciprocal of zero'], ['sqrt', '-4', '', 'sqrt negative'], ['pow', '0', '-2', '0 to a negative power'], ['add', 'abc', '1', 'bad A'], ['add', '1', 'abc', 'bad B'], ['add', '1', '', 'missing B'], ['pow', '2', '1.5', 'fractional n'], ['pow', '2', '1001', 'n too big'], ['pow', '2', '', 'missing n'], ['pow', '1234567890'.repeat(100), '30', 'digits too many for the power'], ['mul', '1e99999', '1e99999', 'result exponent over the limit'], ['nope', '1', '1', 'bad op']]) { let q; try { q = R(op, a, b); } catch (e) { bad('threw for ' + what); continue; } eq(q.ok, false, 'rejected ' + what); ok(typeof q.error === 'string' && q.error.length > 3, 'message ' + what); }
eq(R('add', '', '').ok, false, 'empty'); eq(R('div', '1', '0').errors.b !== undefined, true, 'error is attached to B');
eq(A.run({ op: 'add', a: '1', b: '1', sig: '0' }).ok, false, 'sig 0 refused'); eq(A.run({ op: 'add', a: '1', b: '1', sig: '101' }).ok, false, 'sig 101 refused');
// properties on random operands: inverse operations in exact arithmetic
let seed = 99; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const rn = () => { let d = ''; for (let j = 0, nd = 1 + Math.floor(rnd() * 8); j < nd; j++) d += Math.floor(rnd() * 9) + 1; return (rnd() < .3 ? '-' : '') + d + 'e' + (Math.floor(rnd() * 60) - 30); };
const back = (r) => (r.value.sign < 0 ? '-' : '') + r.value.digits + 'e' + (r.value.exp10 - (r.value.digits.length - 1));
for (let i = 0; i < 300; i++) {
  const a = rn(), b = rn(), s = R('add', a, b), m = R('mul', a, b);
  eq(s.ok && s.verifyOk && m.ok && m.verifyOk, true, 'property checks #' + i);
  if (s.value.sign !== 0) { const d = R('sub', back(s), b); ok(d.ok && d.exact && back(d) === back(R('add', a, '0')), '(A + B) - B = A #' + i); }
  const q = R('div', back(m), b); ok(q.ok && q.exact && back(q) === back(R('add', a, '0')), '(A x B) / B = A #' + i);
  const sq = R('square', a), rt = R('sqrt', back(sq)); ok(rt.ok && rt.exact && back(rt) === back(R('add', a.replace(/^-/, ''), '0')), 'sqrt(A^2) = |A| #' + i);
}
// the built page, when present
const pg = path.join(__dirname, '..', 'calculators', 'scientific-notation-arithmetic', 'index.html');
if (fs.existsSync(pg)) {
  const h = fs.readFileSync(pg, 'utf8');
  ok(/<title>[^<]{20,70}<\/title>/.test(h), 'page title length'); const d = /name="description" content="([^"]*)"/.exec(h); ok(d && d[1].length >= 80 && d[1].length <= 175, 'page description length');
  ok((h.match(/<h1[ >]/g) || []).length === 1, 'one h1'); ok(/id="faq"/.test(h), 'visible FAQ');
  ok(!/https?:\/\/(?!www\.googletagmanager|www\.google-analytics|region1\.google-analytics|analytics\.google|elecmetric\.com|schema\.org|www\.w3\.org)/.test(require('./approved_remote.js').stripApproved(h).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no external hosts');
  ok(!/undefined|NaN|\[object/.test(h.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')), 'no undefined or NaN text on the page');
  for (const id of ['nu-a', 'nu-b', 'nu-op', 'nu-sig', 'nu-out', 'nu-steps', 'nu-verify', 'nu-hist']) ok(h.indexOf('id="' + id + '"') >= 0, 'page has #' + id);
  ok(h.indexOf('SciNotation') >= 0 && h.indexOf('SciArith') >= 0, 'both engines inlined');
  for (const hr of [...h.matchAll(/href="(\.\.\/[^"#]+)"/g)].map((m) => m[1])) fs.existsSync(path.join(__dirname, '..', 'calculators', 'log-solver')) && ok(fs.existsSync(path.join(path.dirname(pg), hr, 'index.html')) || fs.existsSync(path.join(path.dirname(pg), hr)), 'link resolves ' + hr);
}
console.log(fail ? fail + ' of ' + n + ' checks failed' : 'sn_arith_test: ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
