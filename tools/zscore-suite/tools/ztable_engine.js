/* Elecmetric Z-Score Calculator: engine for Mode 06 (Z-Table & Critical Value Calculator).
   Builds standard normal tables in five conventions, looks a z-score up in them, searches a table value backwards for z, and gives critical values and p-values.
   Nothing is hardcoded: every cell comes from the numerical normal CDF in tools/normal_engine.js.
   Conventions (z may be positive or negative; the symmetric ones use |z|):
     left      P(Z <= z)               left cumulative area                       (a "cumulative" table)
     right     P(Z >= z)               right-tail area
     zeroTo    P(0 <= Z <= |z|)        mean-to-z area, always positive            (the "area from zero" table; for negative z it is the area from z to 0)
     central   P(-|z| <= Z <= |z|)     central symmetric area
     twoTail   P(|Z| >= |z|)           two-tailed area
   table(): a two-decimal table, rows = z in tenths (0.0 ... max), columns = hundredths (.00 ... .09); for the negative side z = -(row + column).
   lookup(z): all five values at an exact z, the table cell that z falls in (z rounded half away from zero to two decimals), and how to convert the chosen convention to the others.
   reverse(convention, p): the z whose table value is p (search by probability). The tail used in the inverse is formed from the exact rational p, e.g. 0.5 - p for mean-to-z.
   critical(): critical z for a significance level alpha (or a confidence level) and a tail (two, right, left); with an optional test statistic it also returns the p-value and the reject / do not reject decision (reject when p <= alpha).
   criticalTable(), oneTailTable(): common critical values. toCSV(), longCSV(): download text.
   Works in Node (module.exports, requires ./normal_engine.js and ./zscore_engine.js) and in the browser (global ZT, after NORM and ZS). */
(function (root) {
  'use strict';
  var isNode = (typeof require === 'function' && typeof module !== 'undefined' && module.exports);
  var N = isNode ? require('./normal_engine.js') : root.NORM, Z = isNode ? require('./zscore_engine.js') : root.ZS;
  var CONV = {
    left: { name: 'Left cumulative area', sym: 'P(Z \u2264 z)', short: 'Left' },
    right: { name: 'Right-tail area', sym: 'P(Z \u2265 z)', short: 'Right' },
    zeroTo: { name: 'Mean-to-z area (area from zero)', sym: 'P(0 \u2264 Z \u2264 |z|)', short: 'Mean to z' },
    central: { name: 'Central symmetric area', sym: 'P(\u2212|z| \u2264 Z \u2264 |z|)', short: 'Central' },
    twoTail: { name: 'Two-tailed area', sym: 'P(|Z| \u2265 |z|)', short: 'Two-tailed' }
  };
  var ORDER = ['left', 'right', 'zeroTo', 'central', 'twoTail'];
  function area(c, z) { return c === 'left' ? N.cdf(z) : c === 'right' ? N.sf(z) : c === 'zeroTo' ? N.areaZeroTo(z) : c === 'central' ? N.central(z) : N.twoTail(z); }
  function babs(a) { return a < 0n ? -a : a; }
  function gcd(a, b) { a = babs(a); b = babs(b); while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
  function rat(n, d) { if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
  function sub(a, b) { return rat(a.n * b.d - b.n * a.d, a.d * b.d); }
  function mul(a, b) { return rat(a.n * b.n, a.d * b.d); }
  var ONE = { n: 1n, d: 1n }, HALF = { n: 1n, d: 2n };
  function dbl(r) { return Z.ratToDouble(r); }
  function fx(v, dec) { return v.toFixed(dec); }
  function decOf(d, def) { var v = (d === undefined || d === null || d === '') ? def : Math.floor(Number(d)); return (isFinite(v) && v >= 0 && v <= 12) ? v : null; }
  function fail(msg, field) { return { ok: false, error: msg, field: field || null }; }
  function minus(s) { return s.replace(/^-/, '\u2212'); }

  /* ---------- tables ---------- */
  /* opts: { convention, side: 'positive'|'negative', max: 3.0..4.9 (rows go 0.0 .. max in tenths), decimals 2..10 } */
  function table(opts) {
    opts = opts || {};
    var c = CONV[opts.convention] ? opts.convention : 'left', side = opts.side === 'negative' ? 'negative' : 'positive';
    var max = Number(opts.max === undefined ? 3.9 : opts.max), dec = decOf(opts.decimals, 4);
    if (!(max >= 0.1 && max <= 4.9) || dec === null || dec < 1) return fail('The table range must be 0.1 to 4.9 and the decimals 1 to 12.', 'table');
    var rowsN = Math.round(max * 10), sg = side === 'negative' ? -1 : 1, rows = [], cols = [], r, k;
    for (k = 0; k < 10; k++) cols.push('.0' + k);
    for (r = 0; r <= rowsN; r++) {
      var cells = [];
      for (k = 0; k < 10; k++) { var h = r * 10 + k, z = sg * h / 100; cells.push({ z: z, hundredths: h, text: fx(area(c, z), dec), value: area(c, z) }); }
      rows.push({ label: (sg < 0 ? '\u2212' : '') + (r / 10).toFixed(1), cells: cells });
    }
    return { ok: true, convention: c, side: side, decimals: dec, max: rowsN / 10, rows: rows, cols: cols, title: CONV[c].name + ', ' + CONV[c].sym + ', ' + (sg < 0 ? 'negative' : 'positive') + ' z (z = ' + (sg < 0 ? '\u2212(row + column)' : 'row + column') + ')', rowHeader: 'z' };
  }
  function toCSV(t) {
    var q = function (s) { return '"' + String(s).replace(/"/g, '""') + '"'; }, out = [q('z') + ',' + t.cols.map(function (c) { return q(c); }).join(',')];
    t.rows.forEach(function (r) { out.push(q(r.label.replace('\u2212', '-')) + ',' + r.cells.map(function (c) { return c.text; }).join(',')); });
    return out.join('\r\n') + '\r\n';
  }
  /* long format: z from -max to +max in steps of 0.01 with all five conventions */
  function longCSV(opts) {
    opts = opts || {}; var dec = decOf(opts.decimals, 6), max = Math.round(Number(opts.max === undefined ? 3.9 : opts.max) * 100), rows = ['z,left_P(Z<=z),right_P(Z>=z),mean_to_z_P(0<=Z<=|z|),central_P(-|z|<=Z<=|z|),two_tailed_P(|Z|>=|z|)'], h;
    for (h = -max; h <= max; h++) { var z = h / 100; rows.push([(h < 0 ? '-' : '') + (Math.abs(h) / 100).toFixed(2)].concat(ORDER.map(function (c) { return fx(area(c, z), dec); })).join(',')); }
    return rows.join('\r\n') + '\r\n';
  }

  /* ---------- lookup by z ---------- */
  function round2(pz) { /* exact: z rounded half away from zero to two decimals, as hundredths (integer) */
    var n = pz.n < 0n ? -pz.n : pz.n, h = (n * 200n + pz.d) / (2n * pz.d); return pz.n < 0n ? -h : h;
  }
  function convertLines(c, z, v, dec) {
    var f = function (x) { return fx(x, dec); }, pos = z >= 0, V = fx(v, dec), L, line;
    if (c === 'left') { L = v; line = 'The left cumulative area is already the left-tail probability: P(Z \u2264 z) = ' + V + '.'; }
    else if (c === 'right') { L = 1 - v; line = 'Left = 1 \u2212 right = 1 \u2212 ' + V + ' = ' + f(L) + '.'; }
    else if (c === 'zeroTo') { L = pos ? 0.5 + v : 0.5 - v; line = pos ? 'Left = 0.5 + area from zero = 0.5 + ' + V + ' = ' + f(L) + '.' : 'z is negative, so left = 0.5 \u2212 area from z to zero = 0.5 \u2212 ' + V + ' = ' + f(L) + '.'; }
    else if (c === 'central') { L = pos ? (1 + v) / 2 : (1 - v) / 2; line = pos ? 'Left = (1 + central) / 2 = (1 + ' + V + ') / 2 = ' + f(L) + '.' : 'z is negative, so left = (1 \u2212 central) / 2 = (1 \u2212 ' + V + ') / 2 = ' + f(L) + '.'; }
    else { L = pos ? 1 - v / 2 : v / 2; line = pos ? 'Left = 1 \u2212 two-tailed / 2 = 1 \u2212 ' + V + ' / 2 = ' + f(L) + '.' : 'z is negative, so left = two-tailed / 2 = ' + V + ' / 2 = ' + f(L) + '.'; }
    return line;
  }
  /* opts: { z, convention, decimals } */
  function lookup(opts) {
    opts = opts || {}; var c = CONV[opts.convention] ? opts.convention : 'left', dec = decOf(opts.decimals, 4);
    if (dec === null) return fail('Decimal places must be a whole number from 0 to 12.', 'decimals');
    var pz = Z.parseNumber(opts.z, 'z');
    if (pz.empty) return { ok: false, empty: true, error: 'Enter a z-score.', hint: 'Enter a z-score, for example 1.12 or \u22121.96.' };
    if (!pz.ok) return pz;
    var z = Z.ratToDouble(pz), a = Math.abs(z);
    if (!isFinite(z) || a > 1e150) return fail('That z-score is far beyond any normal tail (|z| above 10^150). Enter a smaller value.', 'z');
    var h = round2(pz), hn = Number(h), zc = hn / 100, ah = Math.abs(hn), row = Math.floor(ah / 10), col = ah % 10;
    var exact = {}, cell = {}; ORDER.forEach(function (k) { exact[k] = area(k, z); cell[k] = area(k, zc); });
    var onGrid = (BigInt(hn) * pz.d === pz.n * 100n);
    var vals = {}; ORDER.forEach(function (k) { vals[k] = { name: CONV[k].name, sym: CONV[k].sym, short: CONV[k].short, exact: exact[k], exactText: fx(exact[k], dec), cellText: fx(cell[k], dec), cell: cell[k] }; });
    var chosen = cell[c];
    var lines = [];
    lines.push('At z = ' + minus(fx(zc, 2)) + (onGrid ? '' : ' (your z = ' + Z.plain(pz) + ' rounded to two decimals, which is what a printed table uses)') + ', the ' + CONV[c].name.toLowerCase() + ' ' + CONV[c].sym + ' is ' + fx(chosen, dec) + '.');
    lines.push(convertLines(c, zc, chosen, dec));
    var Lf = cell.left;
    lines.push('Then right = 1 \u2212 left = ' + fx(1 - Lf, dec) + '; area from zero = |left \u2212 0.5| = ' + fx(cell.zeroTo, dec) + '; central = ' + fx(cell.central, dec) + '; two-tailed = 1 \u2212 central = ' + fx(cell.twoTail, dec) + '.');
    if (c !== 'left' && Math.abs(zc) > 0) lines.push('Symmetry: \u03a6(\u2212z) = 1 \u2212 \u03a6(z), so a table for positive z also serves negative z.');
    return {
      ok: true, z: z, zText: Z.plain(pz), cellZ: zc, cellZText: minus(fx(zc, 2)), onGrid: onGrid, row: row, col: col, rowLabel: (zc < 0 ? '\u2212' : '') + (row / 10).toFixed(1), colLabel: '.0' + col, negative: zc < 0 || (zc === 0 && pz.n < 0n),
      convention: c, values: vals, chosen: { text: fx(chosen, dec), value: chosen }, order: ORDER, steps: lines, decimals: dec
    };
  }

  /* ---------- search by probability ---------- */
  /* opts: { convention, p, decimals, unit: 'decimal'|'percent' } */
  function reverse(opts) {
    opts = opts || {}; var c = CONV[opts.convention] ? opts.convention : 'left', dec = decOf(opts.decimals, 4);
    if (dec === null) return fail('Decimal places must be a whole number from 0 to 12.', 'decimals');
    var txt = String(opts.p === undefined || opts.p === null ? '' : opts.p).trim(), pctSign = /%$/.test(txt); if (pctSign) txt = txt.replace(/\s*%$/, '');
    var pr = Z.parseNumber(txt, 'p');
    if (pr.empty) return { ok: false, empty: true, error: 'Enter a probability.', hint: 'Enter a table value, for example 0.86864 or 97.5%.' };
    if (!pr.ok) return pr;
    var usePct = pctSign || opts.unit === 'percent', p = rat(pr.n, usePct ? pr.d * 100n : pr.d), shown = Z.plain(pr) + (usePct ? '%' : '');
    var hi = c === 'zeroTo' ? HALF : ONE;
    if (p.n <= 0n || (hi === ONE ? p.n >= p.d : p.n * 2n >= p.d)) return fail(c === 'zeroTo' ? 'A mean-to-z area must be greater than 0 and less than 0.5 (the largest it can get is half of the distribution). \u201c' + shown + '\u201d is outside that range.' : 'A probability for this table must be strictly between 0 and 1 (0% and 100%). \u201c' + shown + '\u201d is outside that range, or would need an infinite z.', 'p');
    var z, symmetric = false, steps = [], pd = dbl(p), pT = Z.ratToFixed(p, Math.min(12, Math.max(dec + 2, 6)), false);
    var FIFTH = { n: 1n, d: 5n }, lt = function (a, b) { return a.n * b.d < b.n * a.d; };
    /* the area from the mean d (an exact rational) is solved directly when it is small, the tail route is used otherwise */
    var fromD = function (d) { return lt(d, FIFTH) ? N.invZeroTo(dbl(d)) : N.invSf(dbl(sub(HALF, d))); };
    if (c === 'left' || c === 'right') {
      var dd = sub(p, HALF), neg = dd.n < 0n, mag = neg ? rat(-dd.n, dd.d) : dd, zz = dd.n === 0n ? 0 : (lt(mag, FIFTH) ? N.invZeroTo(dbl(mag)) : (neg ? N.invSf(dbl(p)) : N.invSf(dbl(sub(ONE, p)))));
      z = c === 'left' ? (neg ? -Math.abs(zz) : Math.abs(zz)) : (neg ? Math.abs(zz) : -Math.abs(zz));
      steps.push(c === 'left' ? 'Left cumulative area p = ' + pT + ', so z = \u03a6\u207b\u00b9(p).' : 'Right-tail area p = ' + pT + ', so z = \u03a6\u207b\u00b9(1 \u2212 p).');
    }
    else if (c === 'zeroTo') { z = fromD(p); symmetric = true; steps.push('Area from zero p = ' + pT + ', so z = \u03a6\u207b\u00b9(0.5 + p); the right tail is 0.5 \u2212 p = ' + Z.ratToFixed(sub(HALF, p), Math.min(14, dec + 4), false) + '.'); }
    else if (c === 'central') { z = fromD(mul(p, HALF)); symmetric = true; steps.push('Central area p = ' + pT + ', so each tail is (1 \u2212 p) / 2 and z = \u03a6\u207b\u00b9((1 + p) / 2).'); }
    else { z = fromD(mul(sub(ONE, p), HALF)); symmetric = true; steps.push('Two-tailed area p = ' + pT + ', so each tail is p / 2 and z = \u03a6\u207b\u00b9(1 \u2212 p / 2).'); }
    var zc = Math.sign(z) * Math.round(Math.abs(z) * 100) / 100, ahz = Math.round(Math.abs(z) * 100), cellV = area(c, zc);
    steps.push('Exact result: z = ' + (symmetric ? '\u00b1' : (z < 0 ? '\u2212' : '+')) + Math.abs(z).toFixed(Math.max(dec, 4)) + '.');
    steps.push('Nearest table entry: z = ' + (symmetric ? '\u00b1' : (z < 0 ? '\u2212' : '')) + (ahz / 100).toFixed(2) + ' gives ' + fx(cellV, Math.max(dec, 4)) + ' (a printed table cannot hit every probability exactly).');
    return { ok: true, convention: c, name: CONV[c].name, sym: CONV[c].sym, symmetric: symmetric, z: z, zAbs: Math.abs(z), zText: (symmetric ? '\u00b1' : (z > 0 ? '+' : z < 0 ? '\u2212' : '')) + fx(Math.abs(z), dec), probability: pd, shown: shown, cellZ: zc, cellZText: (symmetric ? '\u00b1' : (z < 0 ? '\u2212' : '')) + (ahz / 100).toFixed(2), cellValue: cellV, cellValueText: fx(cellV, Math.max(dec, 4)), steps: steps, decimals: dec, forward: area(c, z) };
  }

  /* ---------- critical values and p-values ---------- */
  /* opts: { kind: 'alpha'|'confidence', value, tail: 'two'|'right'|'left', stat (optional z test statistic), decimals } */
  function critical(opts) {
    opts = opts || {}; var dec = decOf(opts.decimals, 4), tail = ['two', 'right', 'left'].indexOf(opts.tail) >= 0 ? opts.tail : 'two', kind = opts.kind === 'confidence' ? 'confidence' : 'alpha';
    if (dec === null) return fail('Decimal places must be a whole number from 0 to 12.', 'decimals');
    var txt = String(opts.value === undefined || opts.value === null ? '' : opts.value).trim(), pctSign = /%$/.test(txt); if (pctSign) txt = txt.replace(/\s*%$/, '');
    var pr = Z.parseNumber(txt, 'value');
    if (pr.empty) return { ok: false, empty: true, error: 'Enter a significance level or a confidence level.', hint: kind === 'alpha' ? 'Enter a significance level, for example 0.05.' : 'Enter a confidence level, for example 95%.' };
    if (!pr.ok) return pr;
    /* confidence levels may be typed as a percent (95, 95%) or a decimal (0.95): without an explicit unit, a value above 1 is read as a percent */
    var isPct = pctSign || opts.unit === 'percent' || (kind === 'confidence' && opts.unit !== 'decimal' && pr.n > pr.d), v = rat(pr.n, isPct ? pr.d * 100n : pr.d);
    var alpha = kind === 'alpha' ? v : sub(ONE, v);
    if (alpha.n <= 0n || alpha.n >= alpha.d) return fail(kind === 'alpha' ? 'A significance level must be strictly between 0 and 1. \u201c' + Z.plain(pr) + '\u201d is outside that range.' : 'A confidence level must be strictly between 0 and 100% (0 and 1). \u201c' + Z.plain(pr) + (pctSign ? '%' : '') + '\u201d is outside that range.', 'value');
    var al = dbl(alpha), z, steps = [], zc, region, conf = sub(ONE, alpha), aT = Z.ratToFixed(alpha, 10, false).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    if (tail === 'two') { z = N.invSf(dbl(mul(alpha, HALF))); zc = '\u00b1' + fx(z, dec); region = 'Reject H\u2080 if z < \u2212' + fx(z, dec) + ' or z > ' + fx(z, dec) + '.'; steps.push('Two-tailed test at \u03b1 = ' + aT + ': each tail holds \u03b1 / 2, so the critical values are \u00b1\u03a6\u207b\u00b9(1 \u2212 \u03b1 / 2) = \u00b1' + fx(z, dec) + '.'); }
    else if (tail === 'right') { z = N.invSf(al); zc = '+' + fx(z, dec); region = 'Reject H\u2080 if z > ' + fx(z, dec) + '.'; steps.push('Right-tailed test at \u03b1 = ' + aT + ': the critical value is \u03a6\u207b\u00b9(1 \u2212 \u03b1) = ' + fx(z, dec) + '.'); }
    else { z = -N.invSf(al); zc = '\u2212' + fx(-z, dec); region = 'Reject H\u2080 if z < \u2212' + fx(-z, dec) + '.'; steps.push('Left-tailed test at \u03b1 = ' + aT + ': the critical value is \u03a6\u207b\u00b9(\u03b1) = \u2212' + fx(-z, dec) + '.'); }
    if (kind === 'confidence') steps.unshift('A ' + Z.plain(pr) + (isPct ? '%' : '') + ' confidence level means \u03b1 = 1 \u2212 confidence = ' + aT + '.');
    var res = { ok: true, kind: kind, tail: tail, alpha: al, alphaText: Z.ratToFixed(alpha, Math.min(12, 8), false).replace(/0+$/, '').replace(/\.$/, ''), confidenceText: (dbl(conf) * 100).toFixed(Math.min(dec, 6)).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') + '%', z: tail === 'two' ? Math.abs(z) : z, zText: zc, region: region, steps: steps, decimals: dec, symmetric: tail === 'two' };
    if (opts.stat !== undefined && String(opts.stat).trim() !== '') {
      var ps = Z.parseNumber(opts.stat, 'stat'); if (!ps.ok) return ps.empty ? res : ps;
      var s = Z.ratToDouble(ps); if (!isFinite(s) || Math.abs(s) > 1e150) return fail('The test statistic is far beyond any normal tail.', 'stat');
      var pv = tail === 'two' ? N.twoTail(s) : tail === 'right' ? N.sf(s) : N.cdf(s), rej = pv <= al, f = Z.fmtProb(pv, dec, Math.abs(s) > 37 && pv === 0 ? (tail === 'two' ? N.logTail10(s) + Math.log10(2) : N.logTail10(s)) : undefined);
      res.stat = { z: s, text: Z.plain(ps), p: pv, pText: f.dec, pPct: f.pct, reject: rej, decision: rej ? 'Reject H\u2080: p = ' + f.dec + ' \u2264 \u03b1 = ' + res.alphaText + '.' : 'Do not reject H\u2080: p = ' + f.dec + ' > \u03b1 = ' + res.alphaText + '.' };
      steps.push('p-value for the test statistic z = ' + Z.plain(ps) + ': ' + (tail === 'two' ? 'P(|Z| \u2265 |z|) = 2[1 \u2212 \u03a6(|z|)]' : tail === 'right' ? 'P(Z \u2265 z) = 1 \u2212 \u03a6(z)' : 'P(Z \u2264 z) = \u03a6(z)') + ' = ' + f.dec + '.');
      steps.push(res.stat.decision);
    }
    return res;
  }
  var CONF = ['0.80', '0.85', '0.90', '0.95', '0.98', '0.99', '0.995', '0.999', '0.9999'];
  function pctText(s) { return (parseFloat(s) * 100).toFixed(2).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') + '%'; }
  function criticalTable(dec) {
    dec = dec === undefined ? 4 : dec;
    return CONF.map(function (c) { var pr = Z.parseNumber(c), cc = rat(pr.n, pr.d), al = sub(ONE, cc), two = N.invSf(dbl(mul(al, HALF))), one = N.invSf(dbl(al)); return { confidence: pctText(c), alpha: Z.ratToFixed(al, 5, false).replace(/0+$/, '').replace(/\.$/, ''), twoSided: two, oneSided: one, twoText: '\u00b1' + fx(two, dec), oneText: fx(one, dec) }; });
  }
  var ALPHAS = ['0.10', '0.05', '0.025', '0.01', '0.005', '0.001', '0.0005'];
  function oneTailTable(dec) {
    dec = dec === undefined ? 4 : dec;
    return ALPHAS.map(function (a) { var pr = Z.parseNumber(a), al = rat(pr.n, pr.d), z = N.invSf(dbl(al)), two = mul(al, { n: 2n, d: 1n }); return { alpha: a, z: z, zText: fx(z, dec), twoTailedAlpha: Z.ratToFixed(two, 5, false).replace(/0+$/, '').replace(/\.$/, ''), confidenceTwoSided: pctText(Z.ratToFixed(sub(ONE, two), 6, false)), confidenceOneSided: pctText(Z.ratToFixed(sub(ONE, al), 6, false)) }; });
  }
  root.ZT = { table: table, toCSV: toCSV, longCSV: longCSV, lookup: lookup, reverse: reverse, critical: critical, criticalTable: criticalTable, oneTailTable: oneTailTable, CONVENTIONS: CONV, ORDER: ORDER };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ZT;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
