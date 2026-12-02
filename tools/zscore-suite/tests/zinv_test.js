/* Tests for ZI.solve / ZI.critical (tools/zinv_engine.js, Z-Score Calculator Mode 03, Probability to Z-Score) against tests/zinv_vectors.json (independent: gen_zinv_vectors.py, mpmath) and the CEO-note cases, plus the built page. */
const N = require('../tools/normal_engine.js'), ZI = require('../tools/zinv_engine.js'), V = require('./zinv_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const rel = (a, b, tol, m) => { n++; const e = Math.abs(a - b), s = Math.max(Math.abs(b), 1e-300); if (!(e <= tol * s || e < 1e-15)) bad(m + ': ' + a + ' vs ' + b + ' (rel ' + (e / s).toExponential(2) + ')'); };
for (const e of V.rows) {
  const r = ZI.solve({ kind: e.kind, p: e.p, unit: e.unit, decimals: 8 }), m = e.kind + ' ' + e.p + ' ' + e.unit;
  if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  const want = Number(e.z); rel(e.sym ? r.zAbs : r.z, e.sym ? Math.abs(want) : want, 3e-13, 'z ' + m);
  eq(r.symmetric, e.sym, 'symmetric flag ' + m);
  if (e.sym) rel(r.zNegative, -Math.abs(want), 3e-13, 'negative cut-off ' + m);
  if (Math.abs(want) < 8) rel(r.forward.backCheck, r.probability, 1e-9, 'round trip ' + m);
}
const S = (k, p, u, d) => ZI.solve({ kind: k, p: p, unit: u, decimals: d === undefined ? 6 : d });
/* CEO-note cases */
eq(S('left', '0.95').zText, '+1.644854', 'z(0.95)'); eq(S('central', '0.95').zText, '\u00b11.959964', 'central 95%'); eq(S('ci', '95').zText, '\u00b11.959964', 'ci 95%'); eq(S('ci1', '95').zText, '+1.644854', 'one-sided 95%');
eq(S('left', '0.5').zText, '0.000000', 'z(0.5) is zero, no sign'); eq(S('left', '0.975').zText, '+1.959964', 'z(0.975)'); eq(S('right', '0.025').zText, '+1.959964', 'right 0.025'); eq(S('right', '0.975').zText, '\u22121.959964', 'right 0.975 is negative');
eq(S('twoTailed', '0.05').zText, '\u00b11.959964', 'alpha 0.05 two-tailed'); eq(S('percentile', '97.5').zText, '+1.959964', 'percentile 97.5'); eq(S('left', '2.5%').zText, '\u22121.959964', 'percent sign overrides decimal unit'); eq(S('left', '0.025').zText, '\u22121.959964', 'left 0.025 is negative');
ok(/one-sided critical value.*1\.644854/.test(S('ci', '95').extra.text), 'ci reports the one-sided value'); ok(/two-sided.*1\.959964/.test(S('ci1', '95').extra.text), 'ci1 reports the two-sided value');
ok(Math.abs(S('left', '0.95').z - S('central', '0.95').zAbs) > 0.3, 'one-sided 95% differs from two-sided 95%');
/* validation */
for (const [k, p, u] of [['left', '0'], ['left', '1'], ['left', '1.5'], ['left', '-0.1'], ['left', '100', 'percent'], ['left', '0%'], ['left', 'abc'], ['left', '1/0'], ['central', '0', 'decimal'], ['twoTailed', '1']]) { const r = S(k, p, u || 'decimal'); eq(r.ok, false, 'refused ' + k + ' ' + p); if (r.ok === false && !r.empty) ok(!!r.error, 'message ' + p); }
eq(S('left', '', 'decimal').empty, true, 'empty is a hint'); eq(S('left', '0.5', 'decimal', 13).ok, false, 'decimals range'); eq(S('left', '1/3').ok, true, 'fraction probability'); rel(S('left', '1/3').z, -0.43072729929545770, 1e-12, 'z(1/3)');
/* exact tails near 1: no precision lost to 1 - p */
rel(S('left', '0.9999999999999999').z, 8.222082216130435, 1e-9, 'p = 1 - 1e-16 typed exactly'); rel(S('left', '99.99999999999999%').z, 8.222082216130435, 1e-9, 'percent near 100');
/* critical-value table */
const C = ZI.critical(4), want = { '80%': [1.2816, 0.8416], '90%': [1.6449, 1.2816], '95%': [1.9600, 1.6449], '98%': [2.3263, 2.0537], '99%': [2.5758, 2.3263], '99.9%': [3.2905, 3.0902] };
eq(C.length, 6, 'six levels'); for (const row of C) { ok(!!want[row.confidence], 'level ' + row.confidence); if (want[row.confidence]) { eq(row.twoSided.toFixed(4), want[row.confidence][0].toFixed(4), 'two-sided ' + row.confidence); eq(row.oneSided.toFixed(4), want[row.confidence][1].toFixed(4), 'one-sided ' + row.confidence); } }
eq(C[2].twoText, '\u00b11.9600', 'table text'); eq(C[2].alpha, '0.05', 'alpha text');
const pg = path.join(__dirname, '..', 'probability-to-z-score.html');
if (fs.existsSync(pg)) { const h = fs.readFileSync(pg, 'utf8'); ok(/<title>Probability to Z-Score/.test(h), 'page title'); ok(h.indexOf('root.ZI') > 0 && h.indexOf('root.NORM') > 0 && h.indexOf('root.ZS') > 0, 'engines inlined'); ok(!/https?:\/\/(?!www\.w3\.org|schema\.org)/.test(h), 'no external requests'); ok(/FAQPage/.test(h), 'FAQ schema'); }
console.log(fail ? fail + ' of ' + n + ' checks FAILED' : 'zinv_test: all ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
