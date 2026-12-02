/* Tests for ZT (tools/ztable_engine.js, Z-Score Calculator Mode 06, Z-Table & Critical Value Calculator) against tests/ztable_vectors.json (independent: gen_ztable_vectors.py, mpmath at 80 digits, cross-checked with scipy) and the CEO-note cases (z = 1.12: area from zero 0.36864, left 0.86864), plus the built page. */
const ZT = require('../tools/ztable_engine.js'), V = require('./ztable_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const rel = (a, b, tol, m) => { n++; if (a === b) return; const e = Math.abs(a - b), s = Math.max(Math.abs(b), 1e-300); if (!(e <= tol * s || e < 1e-300)) bad(m + ': ' + a + ' vs ' + b + ' (rel ' + (e / s).toExponential(2) + ')'); };
const near = (txt, exact, dec, m) => { n++; const d = Math.abs(Number(txt) - Number(exact)); if (!(d <= 0.5 * Math.pow(10, -dec) + 1e-15)) bad(m + ': ' + txt + ' vs ' + exact + ' (dec ' + dec + ')'); };
const ORDER = ['left', 'right', 'zeroTo', 'central', 'twoTail'];

/* --- tables: every cell of every convention, both sides, three precisions --- */
for (const conv of ORDER) for (const side of ['positive', 'negative']) for (const dec of [5, 8, 10]) {
  const t = ZT.table({ convention: conv, side: side, max: 4.9, decimals: dec });
  ok(t.ok, 'table ok'); eq(t.rows.length, 50, 'rows'); eq(t.cols.length, 10, 'columns'); eq(t.cols[3], '.03', 'column label'); eq(t.rows[11].label, (side === 'negative' ? '\u2212' : '') + '1.1', 'row label');
  for (const row of t.rows) for (const c of row.cells) {
    const g = V.grid[c.hundredths], ci = { left: side === 'positive' ? 1 : 6, right: side === 'positive' ? 2 : 7, zeroTo: 3, central: 4, twoTail: 5 }[conv];
    near(c.text, g[ci], dec, conv + ' ' + side + ' h=' + c.hundredths); eq(c.z, (side === 'negative' ? -1 : 1) * c.hundredths / 100, 'cell z');
  }
}
let t = ZT.table({ convention: 'left', max: 3.9, decimals: 4 }); eq(t.rows.length, 40, 'default 40 rows'); eq(t.rows[19].cells[6].text, '0.9750', 'Phi(1.96) cell'); eq(t.rows[0].cells[0].text, '0.5000', 'Phi(0) cell');
t = ZT.table({ convention: 'zeroTo', max: 3.9, decimals: 5 }); eq(t.rows[11].cells[2].text, '0.36864', 'CEO-note z = 1.12 area from zero'); eq(ZT.table({ convention: 'left', side: 'negative', decimals: 4 }).rows[11].cells[2].text, '0.1314', 'Phi(-1.12)');
eq(ZT.table({ max: 5 }).ok, false, 'range too large'); eq(ZT.table({ decimals: 0 }).ok, false, 'decimals 0 refused for a table');
/* CSV */
t = ZT.table({ convention: 'right', side: 'negative', max: 3.9, decimals: 4 }); const csv = ZT.toCSV(t), lines = csv.trim().split('\r\n'); eq(lines.length, 41, 'CSV lines'); eq(lines[0], '"z",".00",".01",".02",".03",".04",".05",".06",".07",".08",".09"', 'CSV header'); eq(lines[12].split(',')[0], '"-1.1"', 'CSV row label uses an ASCII minus'); eq(lines[12].split(',').slice(1).join(','), t.rows[11].cells.map((c) => c.text).join(','), 'CSV cells equal the table');
const lg = ZT.longCSV({ max: 3.99, decimals: 6 }).trim().split('\r\n'); eq(lg.length, 1 + 2 * 399 + 1, 'long CSV rows'); eq(lg[1].split(',')[0], '-3.99', 'long CSV first z'); eq(lg[400], '0.00,0.500000,0.500000,0.000000,0.000000,1.000000', 'long CSV zero row'); eq(lg[lg.length - 1].split(',')[0], '3.99', 'long CSV last z');
/* --- lookup --- */
for (const e of V.lookup) {
  for (const conv of ['left', 'zeroTo']) {
    const r = ZT.lookup({ z: e.z, convention: conv, decimals: 8 }), m = 'z=' + e.z;
    if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
    eq(Math.round(r.cellZ * 100), e.h, 'cell hundredths ' + m); eq(r.onGrid, e.onGrid, 'on grid ' + m);
    for (const k of ORDER) { near(r.values[k].cellText, e.cell[k], 8, 'cell ' + k + ' ' + m); rel(r.values[k].exact, Number(e.exact[k]), k === 'central' && Math.abs(Number(e.z)) < 1e-6 ? 1e-8 : 1e-12, 'exact ' + k + ' ' + m); }
    eq(r.row, Math.floor(Math.abs(e.h) / 10), 'row ' + m); eq(r.col, Math.abs(e.h) % 10, 'column ' + m);
  }
}
let r = ZT.lookup({ z: '1.12', convention: 'zeroTo', decimals: 5 }); eq(r.chosen.text, '0.36864', 'chosen area'); ok(r.steps.some((s) => /0\.5 \+ 0\.36864 = 0\.86864/.test(s)), 'CEO-note table conversion text'); eq(r.values.left.cellText, '0.86864', 'left at 1.12'); eq(r.rowLabel + r.colLabel, '1.1.02', 'row and column');
eq(ZT.lookup({ z: '1.125' }).cellZText, '1.13', 'half away from zero'); eq(ZT.lookup({ z: '-1.125' }).cellZText, '\u22121.13', 'negative half away from zero'); eq(ZT.lookup({ z: '0.005' }).cellZText, '0.01', '0.005 rounds up'); eq(ZT.lookup({ z: '0.004999' }).cellZText, '0.00', 'below the tie'); eq(ZT.lookup({ z: '1/3' }).cellZText, '0.33', 'fraction z');
r = ZT.lookup({ z: '-1.12', convention: 'central', decimals: 4 }); ok(r.steps.some((s) => /negative/.test(s)), 'negative-z conversion text'); eq(r.negative, true, 'negative flag'); eq(ZT.lookup({ z: '', convention: 'left' }).empty, true, 'empty lookup is a hint'); eq(ZT.lookup({ z: 'abc' }).ok, false, 'text z refused'); eq(ZT.lookup({ z: '1e200' }).ok, false, 'absurd z refused'); eq(ZT.lookup({ z: '5.5', decimals: 6 }).ok, true, 'z beyond the table is still answered');
/* --- reverse (search by probability) --- */
for (const e of V.reverse) {
  const r = ZT.reverse({ convention: e.conv, p: e.p, decimals: 8 }), m = e.conv + ' ' + e.p;
  if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  rel(r.zAbs, Math.abs(Number(e.z)), 3e-13, 'z ' + m); if (!r.symmetric) rel(r.z, Number(e.z), 3e-13, 'signed z ' + m);
  eq(r.symmetric, ['zeroTo', 'central', 'twoTail'].includes(e.conv), 'symmetric ' + m); eq(Math.round(r.cellZ * 100), e.cellH, 'cell ' + m); near(r.cellValueText, e.cellValue, 8, 'cell value ' + m);
}
r = ZT.reverse({ convention: 'zeroTo', p: '0.36864', decimals: 4 }); eq(r.cellZText, '\u00b11.12', 'CEO-note search by 0.36864'); r = ZT.reverse({ convention: 'left', p: '0.975', decimals: 4 }); eq(r.zText, '+1.9600', 'z for left 0.975'); eq(ZT.reverse({ convention: 'left', p: '2.5%', decimals: 4 }).zText, '\u22121.9600', 'percent input');
for (const [c, p] of [['left', '0'], ['left', '1'], ['left', '1.2'], ['left', '-0.2'], ['zeroTo', '0.5'], ['zeroTo', '0'], ['zeroTo', '0.7'], ['central', '1'], ['twoTail', '0'], ['right', 'x'], ['left', '100%']]) eq(ZT.reverse({ convention: c, p: p }).ok, false, 'refused ' + c + ' ' + p); eq(ZT.reverse({ convention: 'left', p: '' }).empty, true, 'empty reverse is a hint');
/* --- critical values and p-values --- */
for (const e of V.critical) {
  const r = ZT.critical({ kind: e.kind, value: e.value, tail: e.tail, unit: e.unit || undefined, stat: e.stat, decimals: 6 }), m = [e.kind, e.value, e.tail, e.unit, e.stat].join(' | ');
  if (!r.ok) { bad('refused ' + m + ': ' + r.error); continue; }
  rel(Math.abs(r.z), Math.abs(Number(e.z)), 3e-13, 'critical z ' + m); eq(Math.sign(r.z) * (r.tail === 'two' ? 1 : 1), r.tail === 'left' ? -1 : 1, 'sign ' + m); rel(r.alpha, Number(e.alpha), 1e-14, 'alpha ' + m);
  if (e.stat !== undefined) { rel(r.stat.p, Number(e.p), 1e-11, 'p-value ' + m); eq(r.stat.reject, e.reject, 'decision ' + m); }
}
r = ZT.critical({ kind: 'alpha', value: '0.05', tail: 'two', decimals: 4 }); eq(r.zText, '\u00b11.9600', 'alpha 0.05 two-tailed'); ok(/z < \u22121\.9600 or z > 1\.9600/.test(r.region), 'two-tailed region'); r = ZT.critical({ kind: 'alpha', value: '0.05', tail: 'right', decimals: 4 }); eq(r.zText, '+1.6449', 'right-tailed'); r = ZT.critical({ kind: 'alpha', value: '0.05', tail: 'left', decimals: 4 }); eq(r.zText, '\u22121.6449', 'left-tailed');
r = ZT.critical({ kind: 'confidence', value: '95', tail: 'two', decimals: 4 }); eq(r.zText, '\u00b11.9600', 'confidence 95 read as percent'); eq(r.alphaText, '0.05', 'alpha from confidence'); eq(r.confidenceText, '95%', 'confidence text'); eq(ZT.critical({ kind: 'confidence', value: '0.95', tail: 'two' }).zText, '\u00b11.9600', 'confidence 0.95 read as decimal');
r = ZT.critical({ kind: 'alpha', value: '0.05', tail: 'two', stat: '2.1', decimals: 4 }); eq(r.stat.reject, true, 'z = 2.1 rejects at 0.05'); eq(r.stat.pText, '0.035729', 'p of 2.1'); r = ZT.critical({ kind: 'alpha', value: '0.05', tail: 'two', stat: '1.5', decimals: 4 }); eq(r.stat.reject, false, 'z = 1.5 does not reject'); ok(/Do not reject/.test(r.stat.decision), 'decision text');
for (const [k, v] of [['alpha', '0'], ['alpha', '1'], ['alpha', '1.5'], ['alpha', '-0.1'], ['confidence', '100'], ['confidence', '0'], ['confidence', '100%'], ['alpha', 'abc']]) eq(ZT.critical({ kind: k, value: v, tail: 'two' }).ok, false, 'refused ' + k + ' ' + v); eq(ZT.critical({ kind: 'alpha', value: '' }).empty, true, 'empty critical is a hint'); eq(ZT.critical({ kind: 'alpha', value: '0.05', stat: 'x' }).ok, false, 'bad statistic refused'); eq(ZT.critical({ kind: 'alpha', value: '0.05', stat: '' }).stat, undefined, 'blank statistic gives no p-value');
/* --- common-level tables --- */
const CT = ZT.criticalTable(6), OT = ZT.oneTailTable(6); eq(CT.length, 9, 'confidence rows'); eq(OT.length, 7, 'alpha rows');
for (const l of V.levels) { if (l[0] === 'conf') { const row = CT.find((x) => Math.abs(1 - parseFloat(x.confidence) / 100 - 1 + Number(l[1])) < 1e-12 || false) || CT[V.levels.indexOf(l)]; rel(row.twoSided, Number(l[2]), 3e-13, 'two-sided ' + l[1]); rel(row.oneSided, Number(l[3]), 3e-13, 'one-sided ' + l[1]); } else { const row = OT.find((x) => x.alpha === l[1]); rel(row.z, Number(l[2]), 3e-13, 'one-tailed alpha ' + l[1]); } }
eq(CT.map((x) => x.confidence).join(' '), '80% 85% 90% 95% 98% 99% 99.5% 99.9% 99.99%', 'confidence labels'); eq(ZT.criticalTable(4)[3].twoText, '\u00b11.9600', '95% two-sided'); eq(OT[1].twoTailedAlpha, '0.1', 'one-tailed 0.05 is two-tailed 0.1'); eq(OT[1].confidenceTwoSided, '90%', 'two-sided confidence'); eq(OT[1].confidenceOneSided, '95%', 'one-sided confidence');
const pg = path.join(__dirname, '..', 'z-table-calculator.html');
if (fs.existsSync(pg)) { const h = fs.readFileSync(pg, 'utf8'); ok(/<title>Z-Table/.test(h), 'page title'); ok(h.indexOf('root.ZT') > 0 && h.indexOf('root.NORM') > 0 && h.indexOf('root.ZS') > 0, 'engines inlined'); ok(!/https?:\/\/(?!www\.w3\.org|schema\.org)/.test(h), 'no external requests'); ok(/FAQPage/.test(h), 'FAQ schema'); ok(/@media print/.test(h), 'print stylesheet'); }
console.log(fail ? fail + ' of ' + n + ' checks FAILED' : 'ztable_test: all ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
