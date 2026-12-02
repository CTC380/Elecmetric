/* Tests for ZD (tools/zdata_engine.js, Z-Score Calculator Mode 07, Z-Score Data & Outlier Analysis) against tests/zdata_vectors.json (independent: gen_zdata_vectors.py, exact fractions and mpmath at 60 digits), the CEO-note dataset, edge cases, and the built page. */
const ZD = require('../tools/zdata_engine.js'), V = require('./zdata_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const rel = (a, b, tol, m) => { n++; if (a === b) return; const e = Math.abs(a - b), s = Math.max(Math.abs(b), 1e-300); if (!(e <= tol * s || e < 1e-15 * Math.max(1, Math.abs(b)) * 0 + 1e-300)) bad(m + ': ' + a + ' vs ' + b + ' (rel ' + (e / s).toExponential(2) + ')'); };
const near = (a, b, tol, m) => { n++; if (!(Math.abs(a - b) <= tol)) bad(m + ': ' + a + ' vs ' + b); };
for (const e of V.rows) {
  for (const kind of ['population', 'sample']) {
    const r = ZD.analyse({ data: e.data, kind: kind, threshold: 3, decimals: 6 }), m = kind + ' | ' + e.data.slice(0, 60) + ' (n=' + e.n + ')';
    if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
    eq(r.n, e.n, 'n ' + m); eq(r.exact, !e.fallback, 'exact path ' + m); if (r.mean.exact) eq(r.mean.exact, e.mean, 'exact mean ' + m); rel(r.mean.value, Number(e.meanf), 1e-14, 'mean ' + m);
    rel(r.sd.population, Number(e.sdPop), 1e-13, 'sd pop ' + m); rel(r.sd.sample, Number(e.sdSamp), 1e-13, 'sd sample ' + m); rel(r.sd.used, Number(kind === 'sample' ? e.sdSamp : e.sdPop), 1e-13, 'sd used ' + m);
    const zl = kind === 'sample' ? e.zSamp : e.zPop; for (let i = 0; i < e.n; i++) { const z = Number(zl[i]); near(r.rows[i].z, z, 1e-12 * Math.max(1, Math.abs(z)), 'z[' + (i + 1) + '] ' + m); }
    rel(r.median, Number(e.median), 1e-14, 'median ' + m); rel(r.quartiles.q1, Number(e.q1), 1e-13, 'q1 ' + m); rel(r.quartiles.q3, Number(e.q3), 1e-13, 'q3 ' + m); rel(r.quartiles.lower, Number(e.lo), 1e-12, 'lower fence ' + m); rel(r.quartiles.upper, Number(e.hi), 1e-12, 'upper fence ' + m); rel(r.mad, Number(e.mad), 1e-13, 'mad ' + m);
    eq(JSON.stringify(r.flaggedIQR), JSON.stringify(e.tukey), 'Tukey flags ' + m); eq(JSON.stringify(r.flaggedMod), JSON.stringify(e.modFlag), 'modified-z flags ' + m);
    for (let i = 0; i < e.n; i++) { if (e.mod[i] === null) eq(r.rows[i].modZ, null, 'modified z undefined ' + m); else near(r.rows[i].modZ, Number(e.mod[i]), 1e-11 * Math.max(1, Math.abs(Number(e.mod[i]))), 'modified z ' + m); }
    near(r.skewness, Number(e.skew), 1e-9 * Math.max(1, Math.abs(Number(e.skew))), 'skewness ' + m); near(r.excessKurtosis, Number(e.kurt), 1e-9 * Math.max(1, Math.abs(Number(e.kurt))), 'kurtosis ' + m);
    rel(r.min, Number(e.min), 1e-15, 'min ' + m); rel(r.max, Number(e.max), 1e-15, 'max ' + m);
    for (const T of ['1', '1.5', '2', '2.5', '3', '3.5']) { const key = kind + '|' + T; if (e.flags[key]) { const rr = ZD.analyse({ data: e.data, kind: kind, threshold: T }); eq(JSON.stringify(rr.flagged), JSON.stringify(e.flags[key]), 'z flags at ' + T + ' ' + m); } }
    /* the standardised data have mean 0 and standard deviation 1 */
    near(r.check.meanZ, 0, 1e-11, 'mean of z ' + m); near(r.check.sdZ, 1, 1e-12, 'sd of z ' + m);
  }
}
/* CEO-note dataset */
let r = ZD.analyse({ data: '42, 45, 48, 50, 52, 54, 58, 90', kind: 'population', threshold: 2, decimals: 4 });
eq(r.mean.text, '54.875', 'CEO mean'); eq(r.mean.exact, '439/8', 'CEO exact mean'); rel(r.sd.population, 14.084, 1e-4, 'CEO population sd'); rel(r.sd.sample, 15.0564, 1e-5, 'CEO sample sd'); eq(r.flagged.join(), '8', 'CEO 90 flagged at |z| > 2'); eq(r.rows[7].z.toFixed(4), '2.4940', 'CEO z of 90'); eq(r.flaggedIQR.join(), '8', 'CEO Tukey flags 90'); eq(r.flaggedMod.join(), '8', 'CEO modified z flags 90'); eq(r.maxAbsZIndex, 8, 'largest |z| entry');
r = ZD.analyse({ data: '42, 45, 48, 50, 52, 54, 58, 90', threshold: 3 }); eq(r.flagged.length, 0, 'nothing flagged at |z| > 3 (masking)'); ok(r.notes.some((t) => /masking/.test(t)), 'masking note when robust checks disagree'); ok(r.notes.some((t) => /can never flag/.test(t)), 'small-n bound note'); rel(r.maxPossibleZ, Math.sqrt(7), 1e-15, 'population max z');
r = ZD.analyse({ data: '42, 45, 48, 50, 52, 54, 58, 90', kind: 'sample', threshold: 3 }); rel(r.maxPossibleZ, 7 / Math.sqrt(8), 1e-15, 'sample max z'); ok(r.maxAbsZ <= r.maxPossibleZ + 1e-12, 'bound respected'); ok(r.notes.some((t) => /n \u2212 1/.test(t) && /Sample standard deviation/.test(t)), 'sample note');
/* threshold semantics: strictly greater */
r = ZD.analyse({ data: '1 3', threshold: '1' }); eq(r.flagged.length, 0, '|z| = 1 is not above 1'); rel(r.rows[0].z, -1, 1e-15, 'exact z = -1'); r = ZD.analyse({ data: '1 3', threshold: '0.999' }); eq(r.flagged.join(), '1,2', 'flagged just below'); eq(ZD.analyse({ data: '1 2 3', threshold: '0' }).ok, false, 'threshold 0'); eq(ZD.analyse({ data: '1 2 3', threshold: '21' }).ok, false, 'threshold 21'); eq(ZD.analyse({ data: '1 2 3', threshold: '-1' }).ok, false, 'negative threshold'); eq(ZD.analyse({ data: '1 2 3', threshold: 'x' }).ok, false, 'text threshold'); eq(ZD.analyse({ data: '1 2 3', threshold: '5/2' }).ok, true, 'fraction threshold');
/* exactness */
r = ZD.analyse({ data: '0.1 0.2 0.3' }); eq(r.mean.text, '0.2', '0.1, 0.2, 0.3 mean is exactly 0.2'); r = ZD.analyse({ data: '1000000000.1 1000000000.2 1000000000.3' }); rel(r.sd.population, Math.sqrt(2 / 300), 1e-12, 'large offset keeps precision'); eq(r.mean.text, '1000000000.2', 'large offset mean');
eq(ZD.analyse({ data: '1e300 2e300 3e300' }).ok, false, 'astronomical values refused cleanly'); ok(/too large/.test(ZD.analyse({ data: '1e300 2e300 3e300' }).error), 'astronomical message'); eq(ZD.analyse({ data: '1e150 2e150 3e150' }).ok, true, 'large but squarable values accepted'); rel(ZD.analyse({ data: '1e150 2e150 3e150' }).rows[0].z, -Math.sqrt(1.5), 1e-12, 'large-value z');
/* parsing */
let p = ZD.parseDataset('1,2;3 4\n5\t6'); eq(p.values.length, 6, 'mixed separators'); eq(ZD.parseDataset('\u22125, 3/2, 1.5e2, .5').values.map((v) => v.text).join('|'), '-5|1.5|150|0.5', 'minus sign, fraction, scientific, leading point'); eq(ZD.parseDataset('').empty, true, 'empty input'); eq(ZD.parseDataset('  \n ').empty, true, 'blank input');
p = ZD.parseDataset('1, abc, 3, x'); eq(p.ok, false, 'bad entries refused'); ok(/entry 2/.test(p.error) && /entry 4/.test(p.error), 'bad entries named by position'); eq(ZD.parseDataset('1, 2, 1/0').ok, false, 'zero denominator'); eq(ZD.parseDataset(new Array(20001).fill('1').join(' ')).ok, false, 'too many values'); eq(ZD.parseDataset(new Array(20000).fill('1').join(' ')).ok, true, 'limit accepted');
eq(ZD.analyse({ data: '7' }).ok, false, 'one value'); eq(ZD.analyse({ data: '5 5 5' }).ok, false, 'all equal'); ok(/division by zero/.test(ZD.analyse({ data: '5 5 5' }).error), 'all equal message'); eq(ZD.analyse({ data: '1 2 3', decimals: 13 }).ok, false, 'decimals range'); eq(ZD.analyse({ data: '1 2' }).ok, true, 'two values are enough');
/* histogram */
r = ZD.analyse({ data: '42, 45, 48, 50, 52, 54, 58, 90' }); let h = ZD.histogram(r); eq(h.bins, 4, 'Sturges bins for n = 8'); eq(h.total, 8, 'all values counted'); eq(h.counts.reduce((a, b) => a + b, 0), 8, 'counts sum to n'); eq(h.edges[0], 42, 'first edge'); eq(h.edges[4], 90, 'last edge'); eq(h.counts[3], 1, 'maximum falls in the last bin');
const manual = new Array(4).fill(0); for (const x of r.rows) manual[Math.min(3, Math.floor((x.x - 42) / 12))]++; eq(h.counts.join(), manual.join(), 'counts agree with a manual count'); h = ZD.histogram(r, 10); eq(h.bins, 10, 'custom bins'); eq(h.counts.reduce((a, b) => a + b, 0), 8, 'custom counts sum'); eq(ZD.histogram(r, 1).ok, false, 'one bin refused'); eq(ZD.histogram(r, 101).ok, false, '101 bins refused'); ok(h.expected.reduce((a, b) => a + b, 0) <= 8.0001, 'expected counts are a share of n');
/* export */
r = ZD.analyse({ data: '42, 45, 48, 50, 52, 54, 58, 90', threshold: 2, decimals: 3 }); let csv = ZD.toCSV(r, 'original').trim().split('\r\n'); eq(csv.length, 9, 'CSV rows'); eq(csv[0], 'entry,value,z_score,abs_z,normal_percentile,z_flag_2,tukey_fence_flag,modified_z,modified_z_flag', 'CSV header'); eq(csv[8].split(',').slice(0, 3).join(), '8,90,2.494', 'CSV last row');
csv = ZD.toCSV(r, 'zDesc').trim().split('\r\n'); eq(csv[1].split(',')[0], '8', 'sorted descending'); csv = ZD.toCSV(r, 'zAsc').trim().split('\r\n'); eq(csv[1].split(',')[0], '1', 'sorted ascending'); eq(ZD.toCSV(r, 'absDesc').trim().split('\r\n')[1].split(',')[0], '8', 'sorted by |z|'); ok(/\t/.test(ZD.toTSV(r, 'original')) && !/,/.test(ZD.toTSV(r, 'original').split('\r\n')[1]), 'TSV'); ok(/entry 8/.test(ZD.summaryText(r)), 'summary names the outlier');
const pg = path.join(__dirname, '..', 'z-score-outlier-analysis.html');
if (fs.existsSync(pg)) { const h2 = fs.readFileSync(pg, 'utf8'); ok(/<title>Z-Score Outlier/.test(h2), 'page title'); ok(h2.indexOf('root.ZD') > 0 && h2.indexOf('root.NORM') > 0 && h2.indexOf('root.ZS') > 0, 'engines inlined'); ok(!/https?:\/\/(?!www\.w3\.org|schema\.org)/.test(h2), 'no external requests'); ok(/FAQPage/.test(h2), 'FAQ schema'); }
console.log(fail ? fail + ' of ' + n + ' checks FAILED' : 'zdata_test: all ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
