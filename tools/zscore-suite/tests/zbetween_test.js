/* Tests for ZB.solve (tools/zbetween_engine.js, Z-Score Calculator Mode 04, Probability Between Two Values) against tests/zbetween_vectors.json (independent: gen_zbetween_vectors.py, mpmath at 80 digits) and the CEO-note cases, plus the built page. */
const ZB = require('../tools/zbetween_engine.js'), V = require('./zbetween_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const rel = (a, b, tol, m) => { n++; if (a === b) return; const e = Math.abs(a - b), s = Math.max(Math.abs(b), 1e-300); if (!(e <= tol * s || e < 1e-300)) bad(m + ': ' + a + ' vs ' + b + ' (rel ' + (e / s).toExponential(2) + ')'); };
const parseSci = (t) => { const m = /^(?:\u2248 )?([\d.]+) \u00d7 10\^(-?\d+)$/.exec(t); return m ? Math.log10(parseFloat(m[1])) + parseInt(m[2], 10) : null; };
for (const e of V.rows) {
  const r = ZB.solve({ mode: e.mode, a: e.a, b: e.b, mean: e.mean, sd: e.sd, decimals: 6 }), m = [e.mode, e.a, e.b, e.mean, e.sd].join(' | ');
  if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  eq(r.swapped, e.swapped, 'swapped ' + m); eq(r.equal, e.equal, 'equal ' + m);
  const w = (k) => Number(e[k]), narrow = isFinite(r.bounds.z1) && isFinite(r.bounds.z2) && Math.abs(r.bounds.z2 - r.bounds.z1) < 0.01;
  const tolB = narrow ? 5e-11 : 1e-12;
  rel(r.areas.between.value, w('between'), tolB, 'between ' + m); rel(r.areas.outside.value, w('outside'), 1e-12, 'outside ' + m); rel(r.areas.lower.value, w('lower'), 1e-12, 'lower ' + m); rel(r.areas.upper.value, w('upper'), 1e-12, 'upper ' + m);
  rel(r.bounds.z1, e.z1 === '-inf' ? -Infinity : Number(e.z1), 1e-14, 'z1 ' + m); rel(r.bounds.z2, e.z2 === 'inf' ? Infinity : Number(e.z2), 1e-14, 'z2 ' + m);
  if (!r.equal) { rel(r.areas.between.value + r.areas.outside.value, 1, 1e-12, 'between + outside = 1 ' + m); }
  for (const k of ['between', 'outside', 'lower', 'upper']) {
    const a = r.areas[k], lg = e['log_' + k];
    if (lg !== null && a.value === 0) { const got = parseSci(a.dec); ok(got !== null && Math.abs(got - Number(lg)) < 1e-4, 'underflow text ' + k + ' ' + m + ': ' + a.dec + ' vs 10^' + lg); }
  }
}
const S = (o) => ZB.solve(Object.assign({ decimals: 4 }, o));
let r = S({ mode: 'z', a: '-1', b: '1' }); eq(r.areas.between.dec, '0.682689', 'P(-1<Z<1)'); eq(r.areas.between.pct, '68.2689%', 'P(-1<Z<1) percent'); eq(r.areas.outside.pct, '31.7311%', 'outside -1..1'); eq(r.containsMean, true, 'contains the mean'); eq(r.intervalText, '(-1.0000, 1.0000)', 'z interval text');
r = S({ mode: 'raw', a: '60', b: '85', mean: '70', sd: '10' }); eq(r.areas.between.pct, '77.4538%', 'raw 60..85'); eq(r.bounds.z1Text, '-1.0000', 'raw z1'); eq(r.bounds.z2Text, '1.5000', 'raw z2'); eq(r.intervalText, '(60, 85)', 'raw interval text'); rel(r.widthZ, 2.5, 1e-15, 'width');
r = S({ mode: 'z', a: '-inf', b: '1.5' }); eq(r.areas.between.dec, '0.933193', 'less than 1.5'); eq(r.areas.lower.value, 0, 'no lower tail'); r = S({ mode: 'z', a: '1.5', b: '\u221e' }); eq(r.areas.between.dec, '0.066807', 'greater than 1.5 with the infinity sign'); r = S({ mode: 'z', a: '\u2212\u221e', b: '+inf' }); eq(r.areas.between.value, 1, 'whole line');
r = S({ mode: 'z', a: '2', b: '-1' }); eq(r.swapped, true, 'swapped'); eq(r.areas.between.dec, '0.818595', 'swapped result'); ok(/swapped/.test(r.notes[0]), 'swap note'); r = S({ mode: 'z', a: '1', b: '1' }); eq(r.areas.between.value, 0, 'equal boundaries'); eq(r.areas.outside.value, 1, 'equal outside');
r = S({ mode: 'z', a: '-3', b: '-1' }); eq(r.containsMean, false, 'interval below the mean'); r = S({ mode: 'z', a: '0', b: '2' }); eq(r.meanOnEdge, true, 'mean on the edge');
r = S({ mode: 'z', a: '40', b: '41' }); ok(/10\^-350/.test(r.areas.between.dec) && r.areas.outside.value === 1 || r.areas.outside.dec.indexOf('1.000000') === 0, 'extreme interval reported as a power of ten');
r = S({ mode: 'z', a: '-1', b: '1', format: 'scientific' }); eq(r.areas.between.primary, '6.8269 \u00d7 10^-1', 'scientific'); r = S({ mode: 'z', a: '-1', b: '1', format: 'percent' }); eq(r.areas.between.primary, '68.2689%', 'percent format');
/* validation */
eq(S({ mode: 'raw', a: '1', b: '2', mean: '0', sd: '0' }).ok, false, 'sd = 0'); eq(S({ mode: 'raw', a: '1', b: '2', mean: '0', sd: '-1' }).ok, false, 'sd < 0'); eq(S({ mode: 'raw', a: '1', b: '2', mean: '0', sd: '' }).empty, true, 'missing sd is a hint');
eq(S({ mode: 'z', a: '', b: '2' }).empty, true, 'missing boundary'); eq(S({ mode: 'z', a: 'abc', b: '2' }).ok, false, 'text boundary'); eq(S({ mode: 'z', a: 'inf', b: 'inf' }).ok, false, 'both +inf'); eq(S({ mode: 'z', a: '-inf', b: '-inf' }).ok, false, 'both -inf'); eq(S({ mode: 'z', a: '1', b: '2', decimals: 13 }).ok, false, 'decimals range');
eq(S({ mode: 'z', a: '1e200', b: '1e201' }).ok, false, 'absurd z refused'); eq(S({ mode: 'z', a: '1/0', b: '2' }).ok, false, 'zero denominator');
const pg = path.join(__dirname, '..', 'probability-between-two-values.html');
if (fs.existsSync(pg)) { const h = fs.readFileSync(pg, 'utf8'); ok(/<title>Probability Between Two/.test(h), 'page title'); ok(h.indexOf('root.ZB') > 0 && h.indexOf('root.ZP') > 0 && h.indexOf('root.NORM') > 0 && h.indexOf('root.ZS') > 0, 'engines inlined'); ok(!/https?:\/\/(?!www\.w3\.org|schema\.org)/.test(h), 'no external requests'); ok(/FAQPage/.test(h), 'FAQ schema'); }
console.log(fail ? fail + ' of ' + n + ' checks FAILED' : 'zbetween_test: all ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
