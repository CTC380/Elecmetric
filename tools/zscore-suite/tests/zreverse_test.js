/* Tests for ZR.solve (tools/zreverse_engine.js, Z-Score Calculator Mode 05, Reverse Z-Score) against tests/zreverse_vectors.json (independent exact-rational vectors, gen_zreverse_vectors.py) and the CEO-note cases, plus the built page. */
const ZR = require('../tools/zreverse_engine.js'), V = require('./zreverse_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const fx = (s) => s.replace(/^-/, '\u2212'); /* the engine shows a true minus sign */
for (const e of V.rows) {
  const r = ZR.solve({ target: e.target, x: e.x, mean: e.mean, sd: e.sd, z: e.z, decimals: e.dec }), m = [e.target, e.x, e.mean, e.sd, e.z, e.dec].join(' | ');
  if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  eq(r.result.fixed, fx(e.fixed), 'result ' + m); eq(r.result.rational, e.exact === undefined ? '' : (e.exact.endsWith('/1') ? e.exact.slice(0, -2) : e.exact), 'exact ' + m);
  ok(r.verify.matches, 'verification ' + m);
}
for (const e of V.both) {
  const r = ZR.solve({ target: 'both', x: e.x, z: e.z, x2: e.x2, z2: e.z2, decimals: e.dec }), m = [e.x, e.z, e.x2, e.z2, e.dec].join(' | ');
  if (!r.ok) { bad('refused both ' + m + ': ' + r.error); continue; }
  eq(r.result.sd.fixed, fx(e.sd), 'sd ' + m); eq(r.result.mean.fixed, fx(e.mean), 'mean ' + m); eq(r.result.sd.rational, e.sdExact.endsWith('/1') ? e.sdExact.slice(0, -2) : e.sdExact, 'sd exact ' + m); ok(r.verify.matches, 'verification both ' + m);
}
const S = (o) => ZR.solve(Object.assign({ decimals: 4 }, o));
/* CEO-note formulas with z = (85 - 70) / 10 = 1.5 */
eq(S({ target: 'x', mean: '70', sd: '10', z: '1.5' }).result.fixed, '85.0000', 'x = mu + z sigma'); eq(S({ target: 'mean', x: '85', sd: '10', z: '1.5' }).result.fixed, '70.0000', 'mu = x - z sigma'); eq(S({ target: 'sd', x: '85', mean: '70', z: '1.5' }).result.fixed, '10.0000', 'sigma = (x - mu) / z'); eq(S({ target: 'z', x: '85', mean: '70', sd: '10' }).result.fixed, '1.5000', 'z');
/* negative z, negative x, fractions, exactness */
eq(S({ target: 'x', mean: '70', sd: '10', z: '-2' }).result.fixed, '50.0000', 'negative z'); eq(S({ target: 'x', mean: '0.1', sd: '0.1', z: '2' }).result.fixed, '0.3000', 'decimal exactness 0.1 + 2 x 0.1'); eq(S({ target: 'z', x: '1', mean: '0', sd: '3' }).result.exact, '1/3', 'exact fraction'); eq(S({ target: 'sd', x: '-5', mean: '-10', z: '1/2' }).result.fixed, '10.0000', 'fraction z');
/* zero-z special case */
let r = S({ target: 'sd', x: '70', mean: '70', z: '0' }); eq(r.ok, true, 'z = 0, x = mu is accepted'); eq(r.indeterminate, true, 'sigma indeterminate'); eq(r.result, null, 'no value invented'); ok(/cannot be determined/.test(r.steps.join(' ')), 'explains indeterminacy');
r = S({ target: 'sd', x: '80', mean: '70', z: '0' }); eq(r.ok, false, 'z = 0 but x differs from mu'); eq(r.field, 'z', 'error field z'); eq(S({ target: 'x', mean: '70', sd: '10', z: '0' }).result.fixed, '70.0000', 'z = 0 gives x = mu'); eq(S({ target: 'mean', x: '70', sd: '10', z: '0' }).result.fixed, '70.0000', 'z = 0 gives mu = x');
/* physically invalid standard deviations */
r = S({ target: 'sd', x: '60', mean: '70', z: '1.5' }); eq(r.ok, false, 'x below mean but z positive'); ok(/not physically valid/.test(r.error), 'message mentions validity'); eq(S({ target: 'sd', x: '70', mean: '70', z: '1' }).ok, false, 'x = mu but z nonzero'); eq(S({ target: 'sd', x: '85', mean: '70', z: '-1.5' }).ok, false, 'x above mean but z negative');
for (const t of ['x', 'mean', 'z']) { eq(S({ target: t, x: '1', mean: '0', sd: '0', z: '1' }).ok, false, 'sd = 0 refused for ' + t); eq(S({ target: t, x: '1', mean: '0', sd: '-2', z: '1' }).ok, false, 'sd < 0 refused for ' + t); }
/* two points */
r = S({ target: 'both', x: '85', z: '1.5', x2: '55', z2: '-1.5' }); eq(r.result.mean.fixed, '70.0000', 'two-point mean'); eq(r.result.sd.fixed, '10.0000', 'two-point sd'); eq(S({ target: 'both', x: '85', z: '1.5', x2: '85', z2: '1.5' }).ok, false, 'identical points'); eq(S({ target: 'both', x: '85', z: '1.5', x2: '60', z2: '1.5' }).ok, false, 'equal z, different x'); eq(S({ target: 'both', x: '85', z: '1.5', x2: '55', z2: '2' }).ok, false, 'larger x with smaller z');
/* validation */
eq(S({ target: 'x', mean: '70', sd: '', z: '1' }).empty, true, 'missing value is a hint'); ok(/standard deviation/.test(S({ target: 'x', mean: '70', sd: '', z: '1' }).hint), 'hint names it'); eq(S({ target: 'x', mean: 'a', sd: '1', z: '1' }).ok, false, 'text refused'); eq(S({ target: 'x', mean: '1', sd: '1', z: '1', decimals: 13 }).ok, false, 'decimals range');
r = S({ target: 'x', mean: '70', sd: '10', z: '1.5', kind: 'sample' }); eq(r.symbols.m, 'x\u0304', 'sample symbols'); ok(r.notes.some((t) => /not a z-test/.test(t)), 'sample note');
const pg = path.join(__dirname, '..', 'reverse-z-score-calculator.html');
if (fs.existsSync(pg)) { const h = fs.readFileSync(pg, 'utf8'); ok(/<title>Reverse Z-Score/.test(h), 'page title'); ok(h.indexOf('root.ZR') > 0 && h.indexOf('root.NORM') > 0 && h.indexOf('root.ZS') > 0, 'engines inlined'); ok(!/https?:\/\/(?!www\.w3\.org|schema\.org)/.test(h), 'no external requests'); ok(/FAQPage/.test(h), 'FAQ schema'); }
console.log(fail ? fail + ' of ' + n + ' checks FAILED' : 'zreverse_test: all ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
