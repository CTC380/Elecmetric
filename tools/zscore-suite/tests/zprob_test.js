/* Tests for ZP.solve (tools/zprob_engine.js, Z-Score Calculator Mode 02, Z-Score to Probability) against tests/zprob_vectors.json (independent: gen_zprob_vectors.py, mpmath) and the CEO-note cases, plus the built page. */
const ZP = require('../tools/zprob_engine.js'), V = require('./zprob_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const rel = (a, b, tol, m) => { n++; const e = Math.abs(a - b), s = Math.max(Math.abs(b), 1e-300); if (!(e <= tol * s || e < 1e-300)) bad(m + ': ' + a + ' vs ' + b + ' (rel ' + (e / s).toExponential(2) + ')'); };
const parseSci = (t) => { const m = /^(?:\u2248 )?([\d.]+) \u00d7 10\^(-?\d+)$/.exec(t); return m ? Math.log10(parseFloat(m[1])) + parseInt(m[2], 10) : null; };

for (const e of V.rows) {
  const r = ZP.solve({ z: e.z, decimals: 6 }), m = 'z=' + e.z;
  if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  const A = r.areas, L = Number(e.left), Rr = Number(e.right), C = Number(e.central), T = Number(e.two), Zr = Number(e.zero);
  rel(A.left.value, L, 1e-12, 'left ' + m); rel(A.right.value, Rr, 1e-12, 'right ' + m); rel(A.twoTail.value, T, 1e-12, 'two-tailed ' + m);
  rel(A.central.value, C, Math.abs(Number(e.z)) < 1e-6 ? 1e-8 : 1e-12, 'central ' + m); rel(A.zeroTo.value, Zr, 1e-12, 'zero-to ' + m);
  /* identities between the five areas */
  rel(A.left.value + A.right.value, 1, 1e-15, 'left + right = 1 ' + m); rel(A.central.value + A.twoTail.value, 1, 1e-15, 'central + two = 1 ' + m);
  rel(A.twoTail.value, 2 * Math.min(A.left.value, A.right.value), 1e-14, 'two = 2 x smaller tail ' + m);
  /* underflowing tails are reported through their logarithm */
  const tl = Number(e.log10tail);
  if (Math.min(A.left.value, A.right.value) === 0) {
    const sm = A.left.value === 0 ? A.left : A.right, got = parseSci(sm.dec); ok(got !== null && Math.abs(got - tl) < 1e-4 + 1e-12 * Math.abs(tl), 'underflow tail text ' + m + ': ' + sm.dec + ' vs 10^' + tl);
    ok(Math.abs(sm.log10 - tl) < 1e-9 * Math.max(1, Math.abs(tl)), 'underflow log10 ' + m);
  }
  /* displayed text agrees with the value */
  if (A.left.value >= 1e-6) rel(parseFloat(A.left.dec), A.left.value, 6e-7 / Math.max(A.left.value, 1e-6) + 1e-9, 'decimal text ' + m);
}
const S = (z, d, f) => ZP.solve({ z: z, decimals: d, format: f });
let r = S('1.5', 4);
eq(r.areas.left.dec, '0.933193', 'left 1.5'); eq(r.areas.right.dec, '0.066807', 'right 1.5'); eq(r.areas.twoTail.dec, '0.133614', 'two-tailed 1.5'); eq(r.areas.central.pct, '86.6386%', 'central pct'); eq(r.areas.zeroTo.pct, '43.3193%', 'mean to z pct');
eq(r.areas.left.pct, '93.3193%', 'left pct'); eq(r.percentile, '93.3193rd percentile', 'percentile'); eq(r.zSigned, '+1.5000', 'z shown');
r = S('0', 4); eq(r.areas.left.dec, '0.500000', 'z = 0 left'); eq(r.areas.right.dec, '0.500000', 'z = 0 right'); eq(r.areas.zeroTo.value, 0, 'z = 0 area from mean'); eq(r.areas.twoTail.value, 1, 'z = 0 two-tailed'); ok(/exactly 0.5/.test(r.tableNote), 'z = 0 table note');
r = S('1.96', 6); rel(r.areas.left.value, 0.975002, 1e-6, 'Phi(1.96)'); rel(r.areas.twoTail.value, 0.049996, 1e-4, 'two-tailed 1.96'); r = S('1.12', 5); eq(r.areas.zeroTo.dec, '0.3686431', 'z-table 1.12 (area from zero 0.36864)'); ok(/0\.5 \+ 0\.3686431/.test(r.tableNote), 'z-table conversion text');
r = S('-1.12', 5); ok(/0\.5 \u2212/.test(r.tableNote), 'negative z table conversion'); rel(r.areas.left.value, 1 - 0.8686431, 1e-3, 'left of -1.12');
r = S('3/2', 4); eq(r.areas.left.dec, '0.933193', 'fraction z'); r = S('1 1/2', 4); eq(r.areas.left.dec, '0.933193', 'mixed z'); eq(S('1,000', 2).ok, true, 'grouped digits accepted');
eq(S('1e200', 2).ok, false, 'absurd z refused'); eq(S('abc', 2).ok, false, 'text refused'); eq(S('', 2).empty, true, 'empty is a hint'); eq(S('1', 13).ok, false, 'decimals out of range');
r = S('1.5', 4, 'scientific'); eq(r.areas.right.primary, '6.6807 \u00d7 10^-2', 'scientific primary'); eq(r.areas.right.secondary, '', 'no secondary in scientific'); r = S('1.5', 4, 'percent'); eq(r.areas.right.primary, '6.6807%', 'percent primary'); r = S('1.5', 4, 'decimal'); eq(r.areas.right.primary, '0.066807', 'decimal primary'); r = S('1.5', 4, 'both'); eq(r.areas.right.secondary, '6.6807%', 'both secondary');
r = S('-40', 4); ok(r.areas.left.value === 0 && /10\^-350/.test(r.areas.left.dec), 'z = -40 left tail as a power of ten'); ok(/10\^-350/.test(r.areas.twoTail.sci), 'two-tailed sci');
const pg = path.join(__dirname, '..', 'z-score-to-probability.html');
if (fs.existsSync(pg)) { const h = fs.readFileSync(pg, 'utf8'); ok(/<title>Z-Score to Probability/.test(h), 'page title'); ok(h.indexOf('root.ZP') > 0 && h.indexOf('root.NORM') > 0 && h.indexOf('root.ZS') > 0, 'engines inlined'); ok(!/https?:\/\/(?!www\.w3\.org|schema\.org)/.test(h), 'no external requests'); ok(/FAQPage/.test(h), 'FAQ schema'); }
console.log(fail ? fail + ' of ' + n + ' checks FAILED' : 'zprob_test: all ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
