/* Elecmetric Statistics Calculator, Mode 05: Quartiles, Percentiles & Outlier Analysis (engine, global QP).
   Exact BigInt rational arithmetic throughout. Seven selectable conventions; the chosen one is always reported.
   Outlier flags are screening indicators: nothing is deleted or changed. Works in Node (module.exports) and in the browser (global QP). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.QP = factory(); }(typeof self !== 'undefined' ? self : this, function () {
'use strict';
var VERSION = '1.0', MAXN = 5000;
function gcd(a, b) { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) { var t = a % b; a = b; b = t; } return a; }
function mk(n, d) { if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
function add(a, b) { return mk(a.n * b.d + b.n * a.d, a.d * b.d); }
function sub(a, b) { return mk(a.n * b.d - b.n * a.d, a.d * b.d); }
function mul(a, b) { return mk(a.n * b.n, a.d * b.d); }
function div(a, b) { return mk(a.n * b.d, a.d * b.n); }
function cmp(a, b) { var l = a.n * b.d, r = b.n * a.d; return l < r ? -1 : l > r ? 1 : 0; }
function big(k) { return { n: BigInt(k), d: 1n }; }
function floorR(r) { var q = r.n / r.d; if (r.n < 0n && q * r.d !== r.n) q -= 1n; return q; }
var P10c = {}; function p10(k) { return P10c[k] || (P10c[k] = 10n ** BigInt(k)); }
function bits(x) { return (x < 0n ? -x : x).toString(2).length; }

function parseToken(t) {
  t = t.replace(/\u2212/g, '-');
  if (t.length > 60) return { err: 'is too long (limit 60 characters)' };
  var m = /^([+-]?)(\d+)\/(\d+)$/.exec(t), r;
  if (m) { var d = BigInt(m[3]); if (d === 0n) return { err: 'has a zero denominator' }; r = mk(BigInt(m[2]) * (m[1] === '-' ? -1n : 1n), d); }
  else {
    m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(t);
    if (!m || (m[2] === '' && !m[3])) return { err: 'is not a number' };
    var ip = m[2] || '', fp = m[3] || '', ex = m[4] ? parseInt(m[4], 10) : 0;
    if (Math.abs(ex) > 300) return { err: 'has an exponent outside the range -300 to 300' };
    var digits = BigInt((ip + fp) || '0'), e10 = ex - fp.length;
    r = e10 >= 0 ? { n: digits * p10(e10), d: 1n } : mk(digits, p10(-e10));
    if (m[1] === '-') r = { n: -r.n, d: r.d };
  }
  if (r.n !== 0n) { var e = bits(r.n) - bits(r.d); if (e > 1000 || e < -1000) return { err: 'is outside the range 1e-300 to 1e300' }; }
  return { r: r };
}
function parseList(text, what) {
  var raw = String(text == null ? '' : text).trim();
  if (raw === '') return { error: what + ' are empty. Enter at least one number.' };
  var toks = raw.split(/[\s,;]+/).filter(Boolean);
  if (toks.length > MAXN) return { error: what + ': ' + toks.length + ' items entered; the limit is ' + MAXN + '.' };
  var out = [];
  for (var i = 0; i < toks.length; i++) {
    var p = parseToken(toks[i]);
    if (p.err) return { error: what + ': item ' + (i + 1) + ' ("' + toks[i].slice(0, 30) + '") ' + p.err + '. Use a dot as the decimal point; commas, spaces, tabs and new lines separate values.' };
    out.push({ r: p.r, t: toks[i], i: i + 1 });
  }
  return { items: out };
}
function scaled(q, dp, neg) { var s = q.toString(); if (dp > 0) { s = s.padStart(dp + 1, '0'); s = s.slice(0, s.length - dp) + '.' + s.slice(s.length - dp); } return (neg && q !== 0n ? '-' : '') + s; }
function fmtDec(r, dp) { var neg = r.n < 0n, n = neg ? -r.n : r.n; return scaled((n * p10(dp) * 2n + r.d) / (2n * r.d), dp, neg); }
function canon(r) { var d = r.d, a = 0, b = 0; while (d % 2n === 0n) { d /= 2n; a++; } while (d % 5n === 0n) { d /= 5n; b++; } if (d !== 1n) return null; var k = Math.max(a, b), q = r.n * p10(k) / r.d; return scaled(q < 0n ? -q : q, k, q < 0n); }
function fracText(r) { if (r.d === 1n) return null; var s = r.n.toString() + '/' + r.d.toString(); return s.length <= 28 ? s : null; }
function sciRat(r, sig) {
  var neg = r.n < 0n, a = neg ? { n: -r.n, d: r.d } : r, k = Math.floor((bits(a.n) - bits(a.d)) * 0.30103);
  function ge(k) { return k >= 0 ? a.n >= p10(k) * a.d : a.n * p10(-k) >= a.d; }
  while (!ge(k)) k--; while (ge(k + 1)) k++;
  var e = sig - 1 - k, num = e >= 0 ? a.n * p10(e) : a.n, den = e >= 0 ? a.d : a.d * p10(-e), q = (num * 2n + den) / (2n * den);
  if (q >= p10(sig)) { q /= 10n; k++; }
  var s = q.toString(); return (neg ? '-' : '') + s[0] + (sig > 1 ? '.' + s.slice(1) : '') + ' \u00d7 10^' + k;
}
function show(r, dp) { var s = fmtDec(r, dp); if (r.n !== 0n && /^-?[0.]*$/.test(s)) return '\u2248 ' + sciRat(r, 6); if (s.replace(/^-/, '').split('.')[0].length > 15) return '\u2248 ' + sciRat(r, 10); return s; }
function dataText(r, dp) { var c = canon(r); if (c !== null && c.length <= 40) return c; return '\u2248 ' + fmtDec(r, Math.max(dp, 6)); }
function fmtP(r) { var c = canon(r); return c !== null && c.length <= 20 ? c : fracText(r) || String(Number(r.n) / Number(r.d)); }

var METHODS = [
  { id: 'linear', name: 'Linear interpolation (R-7)', short: 'Linear', how: 'Position h = 1 + (n \u2212 1)p, interpolating between neighbouring sorted values. Default in NumPy, R and Google Sheets PERCENTILE.' },
  { id: 'excel-inc', name: 'Excel QUARTILE.INC / PERCENTILE.INC', short: 'Excel INC', how: 'Position h = 1 + (n \u2212 1)p; identical to linear interpolation (R-7). Valid for 0 \u2264 p \u2264 1.' },
  { id: 'excel-exc', name: 'Excel QUARTILE.EXC / PERCENTILE.EXC', short: 'Excel EXC', how: 'Position h = (n + 1)p with interpolation. Excel returns an error unless 1/(n+1) \u2264 p \u2264 n/(n+1); this page reports the same limit.' },
  { id: 'nist', name: 'NIST (Engineering Statistics Handbook)', short: 'NIST', how: 'Position h = (n + 1)p with interpolation, as for Excel EXC, but p outside 1/(n+1) to n/(n+1) returns the minimum or maximum instead of an error.' },
  { id: 'halves-excl', name: 'Median of halves (median excluded when n is odd)', short: 'Halves (excl.)', how: 'Q2 is the median. Q1 and Q3 are the medians of the lower and upper halves; with odd n the middle value is left out of both halves. Quartiles only.' },
  { id: 'halves-incl', name: 'Tukey hinges (median kept in both halves when n is odd)', short: 'Tukey hinges', how: 'As median of halves, but with odd n the middle value belongs to both halves. These are Tukey\u2019s lower and upper hinges. Quartiles only.' },
  { id: 'nearest', name: 'Nearest rank', short: 'Nearest rank', how: 'The value at rank ceil(n\u00b7p) in the sorted data (rank 1 for p = 0). Always returns an observed value.' }
];
function methodById(id) { for (var i = 0; i < METHODS.length; i++) if (METHODS[i].id === id) return METHODS[i]; return null; }

function medianOf(a) { var n = a.length; if (n % 2) return a[(n - 1) / 2]; return mk(a[n / 2 - 1].n * a[n / 2].d + a[n / 2].n * a[n / 2 - 1].d, 2n * a[n / 2 - 1].d * a[n / 2].d); }
function interpAt(x, h, n) { /* x sorted rationals, h 1-based rational position */
  var lo = floorR(h); if (lo < 1n) return { r: x[0], lo: 1, hi: 1, f: null };
  if (lo >= BigInt(n)) return { r: x[n - 1], lo: n, hi: n, f: null };
  var L = Number(lo), f = sub(h, big(lo)); if (f.n === 0n) return { r: x[L - 1], lo: L, hi: L, f: null };
  return { r: add(x[L - 1], mul(f, sub(x[L], x[L - 1]))), lo: L, hi: L + 1, f: f };
}
/* quantile of sorted data x at probability p (rational in [0,1]); returns {ok, r, h, text} or {ok:false, error} */
function quantile(x, p, method) {
  var n = x.length, one = big(1), h, v, m = methodById(method);
  if (sgn(p) < 0 || cmp(p, one) > 0) return { ok: false, error: 'Percentile must be between 0 and 100.' };
  if (method === 'halves-excl' || method === 'halves-incl') {
    var q4 = mul(p, big(4)); if (q4.d !== 1n || q4.n > 4n) return { ok: false, error: m.short + ' defines quartiles only (0, 25, 50, 75 and 100).' };
    var k = Number(q4.n); if (k === 0) return { ok: true, r: x[0], text: 'minimum' }; if (k === 4) return { ok: true, r: x[n - 1], text: 'maximum' };
    if (k === 2) return { ok: true, r: medianOf(x), text: 'median' };
    var half = Math.floor(n / 2), odd = n % 2 === 1, lower = x.slice(0, half + (odd && method === 'halves-incl' ? 1 : 0)), upper = x.slice(half + (odd && method === 'halves-incl' ? 0 : odd ? 1 : 0));
    var part = k === 1 ? lower : upper; if (!part.length) return { ok: false, error: 'Not defined for n = ' + n + ': the ' + (k === 1 ? 'lower' : 'upper') + ' half is empty.' };
    return { ok: true, r: medianOf(part), text: 'median of the ' + (k === 1 ? 'lower' : 'upper') + ' half (' + part.length + ' value' + (part.length === 1 ? '' : 's') + ')' };
  }
  if (method === 'nearest') { var a = p.n * BigInt(n), c = (a + p.d - 1n) / p.d; if (p.n === 0n) c = 1n; if (c < 1n) c = 1n; return { ok: true, r: x[Number(c) - 1], text: 'rank ceil(' + n + ' \u00d7 ' + fmtP(p) + ') = ' + c }; }
  if (method === 'linear' || method === 'excel-inc') h = add(one, mul(big(n - 1), p)); else h = mul(big(n + 1), p);
  if (method === 'excel-exc' && (cmp(h, one) < 0 || cmp(h, big(n)) > 0)) return { ok: false, error: 'Excel EXC cannot return this percentile for n = ' + n + ' (it needs ' + fmtP(mul(div(one, big(n + 1)), big(100))) + '% \u2264 p \u2264 ' + fmtP(mul(div(big(n), big(n + 1)), big(100))) + '%).' };
  v = interpAt(x, h, n);
  var ht = 'h = ' + (method === 'linear' || method === 'excel-inc' ? '1 + (' + n + ' \u2212 1)\u00d7' : '(' + n + ' + 1)\u00d7') + fmtP(p) + ' = ' + (canon(h) !== null && canon(h).length < 20 ? canon(h) : fracText(h) || '\u2248 ' + fmtDec(h, 6));
  if (v.f === null) { if (cmp(h, one) < 0 || cmp(h, big(n)) > 0) ht += ' is outside 1 to ' + n + ', so the ' + (cmp(h, one) < 0 ? 'minimum' : 'maximum') + ' is returned'; else ht += ' \u2192 sorted value ' + v.lo; }
  else ht += ' \u2192 between sorted values ' + v.lo + ' and ' + v.hi;
  return { ok: true, r: v.r, h: h, text: ht };
}
function sgn(a) { return a.n < 0n ? -1 : a.n > 0n ? 1 : 0; }
function fail(msg) { return { ok: false, error: msg }; }
function pRat(t) { var q = parseToken(String(t).trim()); if (q.err) return null; return mk(q.r.n, q.r.d * 100n); }

function quartiles(x, method) {
  var o = { q1: quantile(x, mk(1n, 4n), method), q2: quantile(x, mk(1n, 2n), method), q3: quantile(x, mk(3n, 4n), method) };
  o.ok = o.q1.ok && o.q2.ok && o.q3.ok; if (o.ok) o.iqr = sub(o.q3.r, o.q1.r); return o;
}
function analyse(opts) {
  opts = opts || {};
  var dp = parseInt(opts.decimals, 10); if (!(dp >= 0 && dp <= 12)) dp = 6;
  var method = opts.method || 'linear', M = methodById(method); if (!M) return fail('Unknown method "' + method + '".');
  var vp = parseList(opts.values, 'Values'); if (vp.error) return fail(vp.error);
  var items = vp.items, n = items.length;
  var kt = String(opts.k == null || String(opts.k).trim() === '' ? '1.5' : opts.k).trim(), kp = parseToken(kt);
  if (kp.err || sgn(kp.r) <= 0) return fail('The outlier multiplier k must be a positive number (standard values are 1.5 and 3). You entered "' + kt.slice(0, 20) + '".');
  var k = kp.r, sorted = items.slice().sort(function (a, b) { return cmp(a.r, b.r); }), x = sorted.map(function (s) { return s.r; });
  var rows = [], steps = [], warnings = [];
  function row(g, l, v, e, nt) { rows.push({ group: g, label: l, value: v, exact: e || null, note: nt || '' }); }
  function cell(q, f) { return q.ok ? (f || show)(q.r, dp) : 'Not defined'; }
  var Q = quartiles(x, method), p;
  row('Five-number summary', 'Minimum', dataText(x[0], dp)); 
  row('Five-number summary', 'Q1 (25th percentile)', cell(Q.q1), Q.q1.ok ? fracText(Q.q1.r) : null, Q.q1.ok ? Q.q1.text : Q.q1.error);
  row('Five-number summary', 'Median (Q2)', cell(Q.q2), Q.q2.ok ? fracText(Q.q2.r) : null, Q.q2.ok ? Q.q2.text : Q.q2.error);
  row('Five-number summary', 'Q3 (75th percentile)', cell(Q.q3), Q.q3.ok ? fracText(Q.q3.r) : null, Q.q3.ok ? Q.q3.text : Q.q3.error);
  row('Five-number summary', 'Maximum', dataText(x[n - 1], dp));
  var res = { ok: true, version: VERSION, n: n, decimals: dp, method: M, k: k, rows: rows, steps: steps, warnings: warnings, sorted: sorted.map(function (s) { return dataText(s.r, dp); }) };
  var raw = res.raw = { sorted: x, min: x[0], max: x[n - 1], q1: Q.q1.r, q2: Q.q2.r, q3: Q.q3.r, perc: {} };
  if (n === 1) warnings.push('Only one value: every quartile and percentile equals that value.');
  /* IQR and fences */
  var lo = null, hi = null, flagged = [], adj = null;
  if (Q.ok) {
    row('Spread', 'Interquartile range (IQR = Q3 \u2212 Q1)', show(Q.iqr, dp), fracText(Q.iqr));
    row('Spread', 'Range (max \u2212 min)', show(sub(x[n - 1], x[0]), dp));
    lo = sub(Q.q1.r, mul(k, Q.iqr)); hi = add(Q.q3.r, mul(k, Q.iqr));
    var ks = canon(k) || '\u2248 ' + fmtDec(k, 4), k3 = mul(big(3), Q.iqr), loF = sub(Q.q1.r, k3), hiF = add(Q.q3.r, k3);
    row('Outlier fences (k = ' + ks + ')', 'Lower fence (Q1 \u2212 k\u00b7IQR)', show(lo, dp), fracText(lo));
    row('Outlier fences (k = ' + ks + ')', 'Upper fence (Q3 + k\u00b7IQR)', show(hi, dp), fracText(hi));
    sorted.forEach(function (s) { var below = cmp(s.r, lo) < 0, above = cmp(s.r, hi) > 0; if (below || above) flagged.push({ pos: s.i, value: dataText(s.r, dp), side: below ? 'below' : 'above', extreme: cmp(s.r, loF) < 0 || cmp(s.r, hiF) > 0 }); });
    flagged.sort(function (a, b) { return a.pos - b.pos; });
    var inside = sorted.filter(function (s) { return cmp(s.r, lo) >= 0 && cmp(s.r, hi) <= 0; });
    adj = inside.length ? { low: dataText(inside[0].r, dp), high: dataText(inside[inside.length - 1].r, dp) } : null;
    row('Outlier fences (k = ' + ks + ')', 'Values flagged', String(flagged.length), null, flagged.length ? 'Listed below with their positions in your input; none has been removed.' : 'No value lies outside the fences.');
    if (adj) row('Outlier fences (k = ' + ks + ')', 'Whisker ends (most extreme values inside the fences)', adj.low + ' to ' + adj.high);
    if (sgn(Q.iqr) === 0) warnings.push('The IQR is 0, so the fences coincide with Q1 and Q3 and any value different from them is flagged. Treat such flags with care.');
    if (flagged.length) warnings.push('A flagged value is a candidate for investigation (a data-entry slip, a faulty reading, or a genuine extreme), not an instruction to delete it.');
    raw.iqr = Q.iqr; raw.lower = lo; raw.upper = hi; raw.flagged = flagged.map(function (f) { return f.pos; });
  } else {
    var why = [Q.q1, Q.q2, Q.q3].filter(function (q) { return !q.ok; })[0]; warnings.push('Quartile-based results are not available: ' + why.error);
  }
  res.flagged = flagged; res.fences = Q.ok ? { lower: show(lo, dp), upper: show(hi, dp) } : null; res.adjacent = adj;
  /* percentile tables */
  function pct(label, group, pr) { var q = quantile(x, pr, method); raw.perc[label] = q.ok ? q.r : null; row(group, label, q.ok ? show(q.r, dp) : 'Not defined', q.ok ? fracText(q.r) : null, q.ok ? q.text : q.error); }
  [1, 5, 10, 25, 50, 75, 90, 95, 99].forEach(function (v) { pct('P' + v, 'Percentiles', mk(BigInt(v), 100n)); });
  for (var d = 1; d <= 9; d++) pct('D' + d + ' (P' + d * 10 + ')', 'Deciles', mk(BigInt(d), 10n));
  var cp = String(opts.custom == null ? '' : opts.custom).trim();
  if (cp !== '') {
    var pr = pRat(cp); if (!pr || sgn(pr) < 0 || cmp(pr, big(1)) > 0) return fail('The custom percentile must be a number from 0 to 100. You entered "' + cp.slice(0, 20) + '".');
    var lab = 'P' + cp; pct(lab, 'Custom percentile', pr); res.customLabel = lab;
  }
  /* comparison of all conventions */
  res.compare = METHODS.map(function (mm) {
    var q = quartiles(x, mm.id), c = { id: mm.id, name: mm.name, short: mm.short, ok: q.ok };
    if (q.ok) { var l = sub(q.q1.r, mul(k, q.iqr)), h = add(q.q3.r, mul(k, q.iqr)); c.q1 = show(q.q1.r, dp); c.q2 = show(q.q2.r, dp); c.q3 = show(q.q3.r, dp); c.iqr = show(q.iqr, dp); c.lower = show(l, dp); c.upper = show(h, dp); c.flagged = x.filter(function (v) { return cmp(v, l) < 0 || cmp(v, h) > 0; }).length; c.raw = { q1: q.q1.r, q3: q.q3.r, iqr: q.iqr }; }
    else c.error = [q.q1, q.q2, q.q3].filter(function (z) { return !z.ok; })[0].error;
    return c;
  });
  /* working */
  steps.push({ title: 'Convention used', text: M.name + '. ' + M.how });
  steps.push({ title: 'Sorted data', text: 'n = ' + n + '. ' + res.sorted.slice(0, 60).join(', ') + (n > 60 ? ' \u2026' : '') });
  if (Q.q1.ok) steps.push({ title: 'Q1', text: Q.q1.text + ' \u2192 Q1 = ' + show(Q.q1.r, dp) });
  if (Q.q3.ok) steps.push({ title: 'Q3', text: Q.q3.text + ' \u2192 Q3 = ' + show(Q.q3.r, dp) });
  if (Q.ok) {
    steps.push({ title: 'IQR and fences', text: 'IQR = Q3 \u2212 Q1 = ' + show(Q.q3.r, dp) + ' \u2212 ' + show(Q.q1.r, dp) + ' = ' + show(Q.iqr, dp) + '. Lower fence = Q1 \u2212 ' + (canon(k) || fmtDec(k, 4)) + '\u00d7IQR = ' + show(lo, dp) + '. Upper fence = Q3 + ' + (canon(k) || fmtDec(k, 4)) + '\u00d7IQR = ' + show(hi, dp) + '. A value is flagged if it is below the lower fence or above the upper fence. Values beyond 3\u00d7IQR from the quartiles are tagged "far out".' });
  }
  steps.push({ title: 'Why the conventions differ', text: 'Quartiles and percentiles have no single definition. Interpolating methods place the quantile at a fractional position in the sorted list; halves methods take the median of each half; nearest rank returns an observed value. The comparison table shows how much your result depends on the choice. State the convention whenever you report a quartile.' });
  return res;
}
return { VERSION: VERSION, MAXN: MAXN, METHODS: METHODS, analyse: analyse, quantile: quantile, quartiles: quartiles, parseList: parseList, parseToken: parseToken, pRat: pRat, mk: mk };
}));
