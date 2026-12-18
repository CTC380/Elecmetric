/* Elecmetric Statistics Calculator, Mode 04: Means & Averages (engine, global AVG).
   Exact BigInt rational arithmetic for the arithmetic, harmonic and quadratic (RMS) means, the median, the mode(s), sums and weighted variance.
   The geometric mean is computed from logarithms in float64 (Neumaier sums, log1p near 1) and shown to at most 13 significant digits.
   Works in Node (module.exports) and in the browser (global AVG). No dependencies. */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.AVG = factory(); }(typeof self !== 'undefined' ? self : this, function () {
'use strict';
var VERSION = '1.0', MAXN = 5000, LN2 = Math.LN2, LN10 = Math.LN10;

/* ---------- exact rationals ---------- */
function gcd(a, b) { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) { var t = a % b; a = b; b = t; } return a; }
function mk(n, d) { if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
function add(a, b) { return mk(a.n * b.d + b.n * a.d, a.d * b.d); }
function sub(a, b) { return mk(a.n * b.d - b.n * a.d, a.d * b.d); }
function mul(a, b) { return mk(a.n * b.n, a.d * b.d); }
function div(a, b) { return mk(a.n * b.d, a.d * b.n); }
function cmp(a, b) { var l = a.n * b.d, r = b.n * a.d; return l < r ? -1 : l > r ? 1 : 0; }
var ZERO = { n: 0n, d: 1n };
function sgn(a) { return a.n < 0n ? -1 : a.n > 0n ? 1 : 0; }
var P10c = {}; function p10(k) { return P10c[k] || (P10c[k] = 10n ** BigInt(k)); }
function bits(x) { return (x < 0n ? -x : x).toString(2).length; }
function isqrt(n) { if (n < 2n) return n; var x = 1n << BigInt(Math.ceil(bits(n) / 2)); for (;;) { var y = (x + n / x) >> 1n; if (y >= x) return x; x = y; } }

/* ---------- parsing ---------- */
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
    out.push({ r: p.r, t: toks[i] });
  }
  return { items: out };
}

/* ---------- formatting ---------- */
function scaled(q, dp, neg) { var s = q.toString(); if (dp > 0) { s = s.padStart(dp + 1, '0'); s = s.slice(0, s.length - dp) + '.' + s.slice(s.length - dp); } return (neg && q !== 0n ? '-' : '') + s; }
function fmtDec(r, dp) { var neg = r.n < 0n, n = neg ? -r.n : r.n; return scaled((n * p10(dp) * 2n + r.d) / (2n * r.d), dp, neg); }
function fmtSqrt(r, dp) { var m = isqrt(4n * r.n * p10(2 * dp) / r.d); return scaled((m + 1n) >> 1n, dp, false); }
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
/* value rounded to dp; if a non-zero value would show as zero, show it in scientific form instead */
function showRat(r, dp) { var s = fmtDec(r, dp); if (r.n !== 0n && /^-?[0.]*$/.test(s)) return '\u2248 ' + sciRat(r, 6); if (s.replace(/^-/, '').split('.')[0].length > 15) return '\u2248 ' + sciRat(r, 10); return s; }
function showSqrt(r, dp) { var s = fmtSqrt(r, dp); if (s.split('.')[0].length > 15) return '\u2248 ' + sciRat(mk(isqrt(r.n * p10(2 * 20) / r.d), p10(20)), 10); if (r.n !== 0n && /^[0.]*$/.test(s)) return '\u2248 ' + sciRat(mk(isqrt(r.n * p10(2 * 60) / r.d), p10(60)), 6); return s; }
function dataText(r, dp) { var c = canon(r); if (c !== null && c.length <= 40) return c; return '\u2248 ' + fmtDec(r, Math.max(dp, 6)); }

/* ---------- float helpers (geometric mean only) ---------- */
function pow2(k) { var r = 1; while (k > 1000) { r *= Math.pow(2, 1000); k -= 1000; } while (k < -1000) { r *= Math.pow(2, -1000); k += 1000; } return r * Math.pow(2, k); }
function fdiv(x, y) { /* x/y as float64 with ~1e-16 relative accuracy, y > 0 */
  if (x === 0n) return 0; var neg = x < 0n, ax = neg ? -x : x, k = 64 - (bits(ax) - bits(y)), q = k >= 0 ? (ax << BigInt(k)) / y : ax / (y << BigInt(-k));
  var v = Number(q) * pow2(-k); return neg ? -v : v;
}
function lnRat(r) { /* ln of a positive rational */
  var e = bits(r.n) - bits(r.d), a = r.n, b = r.d;
  if (e >= 0) b = b << BigInt(e); else a = a << BigInt(-e);
  return Math.log1p(fdiv(a - b, b)) + e * LN2;
}
function nsum() { var s = 0, c = 0; return { add: function (x) { var t = s + x; if (Math.abs(s) >= Math.abs(x)) c += (s - t) + x; else c += (x - t) + s; s = t; }, get: function () { return s + c; } }; }
function geoFloat(L, dp) { /* text for exp(L), at most 13 significant digits, rounded to dp decimals */
  if (L > 700 || L < -700) { var l10 = L / LN10, k = Math.floor(l10), m = Math.pow(10, l10 - k); if (m >= 9.9999999999995) { m = 1; k++; } return '\u2248 ' + m.toPrecision(13) + ' \u00d7 10^' + k; }
  var v = Math.exp(L), s = Number(v.toPrecision(13));
  if (s >= 1e15 || s < 1e-6) { var ex = s.toExponential(12).split('e'); return '\u2248 ' + ex[0] + ' \u00d7 10^' + parseInt(ex[1], 10); }
  var intDigits = Math.max(1, Math.floor(Math.log10(s)) + 1), d = Math.min(dp, Math.max(0, 13 - intDigits));
  var t = s.toFixed(d); if (/^[0.]*$/.test(t)) return '\u2248 ' + s.toExponential(6).replace('e', ' \u00d7 10^').replace('^+', '^');
  return t;
}
/* ---------- statistics ---------- */
function sortItems(items) { return items.slice().sort(function (a, b) { return cmp(a.r, b.r); }); }
function groups(sorted, weightOf) { /* equal values (by exact comparison) merged, summing counts */
  var out = [];
  sorted.forEach(function (it, i) { var w = weightOf ? weightOf(i) : 1n; if (out.length && cmp(out[out.length - 1].r, it.r) === 0) out[out.length - 1].c += w; else out.push({ r: it.r, c: w }); });
  return out;
}
function modeInfo(g) {
  var max = 0n; g.forEach(function (x) { if (x.c > max) max = x.c; });
  var modes = g.filter(function (x) { return x.c === max; });
  var label = max <= 1n ? 'No mode (no value repeats)' : modes.length === 1 ? 'Unimodal' : modes.length === 2 ? 'Bimodal' : 'Multimodal (' + modes.length + ' modes)';
  if (max > 1n && modes.length === g.length && g.length > 1) label = 'Multimodal (all ' + g.length + ' distinct values tie)';
  return { max: max, modes: max <= 1n ? [] : modes, label: label };
}
function medianOfGroups(g, N) { /* g sorted groups with integer counts; N total */
  function at(p) { var cum = 0n; for (var i = 0; i < g.length; i++) { cum += g[i].c; if (cum >= p) return g[i].r; } return g[g.length - 1].r; }
  var lo = (N + 1n) / 2n, hi = N / 2n + 1n; if (N % 2n === 1n) hi = lo; else lo = N / 2n;
  return mk((at(lo).n * at(hi).d + at(hi).n * at(lo).d), 2n * at(lo).d * at(hi).d);
}
function means(list, W, dp, steps, tag) {
  /* list: [{r, w}] with w rational > 0; W = sum of weights. Returns arithmetic, geometric, harmonic and quadratic means. */
  var out = {}, sx = ZERO, sx2 = ZERO, sinv = ZERO, positive = true, firstBad = -1, allEq = true, i;
  for (i = 0; i < list.length; i++) {
    var x = list[i].r, w = list[i].w;
    sx = add(sx, mul(w, x)); sx2 = add(sx2, mul(w, mul(x, x)));
    if (sgn(x) <= 0) { if (positive) firstBad = i; positive = false; } else if (positive) sinv = add(sinv, div(w, x));
    if (cmp(x, list[0].r) !== 0) allEq = false;
  }
  out.sx = sx; out.sx2 = sx2; out.W = W;
  out.am = div(sx, W); out.rmsSq = div(sx2, W); out.positive = positive; out.firstBad = firstBad;
  if (positive) {
    out.hm = div(W, sinv);
    if (allEq) { out.gmExact = list[0].r; out.L = lnRat(list[0].r); out.gm = null; }
    else { var s = nsum(); for (i = 0; i < list.length; i++) s.add(lnRat(list[i].r) * fdiv(list[i].w.n, list[i].w.d)); out.L = s.get() / fdiv(W.n, W.d); out.gm = geoFloat(out.L, dp); }
  }
  return out;
}
function fail(msg) { return { ok: false, error: msg }; }

function analyse(opts) {
  opts = opts || {};
  var dp = parseInt(opts.decimals, 10); if (!(dp >= 0 && dp <= 12)) dp = 6;
  var wt = opts.weightType === 'analytical' ? 'analytical' : 'frequency';
  var vp = parseList(opts.values, 'Values'); if (vp.error) return fail(vp.error);
  var X = vp.items, n = X.length, hasW = String(opts.weights == null ? '' : opts.weights).trim() !== '', Wt = null, i;
  if (hasW) {
    var wp = parseList(opts.weights, 'Weights'); if (wp.error) return fail(wp.error);
    if (wp.items.length !== n) return fail('The number of weights (' + wp.items.length + ') must equal the number of values (' + n + '). Enter one weight for each value, in the same order.');
    Wt = wp.items;
    for (i = 0; i < n; i++) {
      if (sgn(Wt[i].r) < 0) return fail('Weight ' + (i + 1) + ' ("' + Wt[i].t + '") is negative. Weights must be zero or positive.');
      if (wt === 'frequency' && Wt[i].r.d !== 1n) return fail('Weight ' + (i + 1) + ' ("' + Wt[i].t + '") is not a whole number. Frequency weights are counts of repeated observations and must be whole numbers; choose analytical weights for other positive weights.');
    }
    if (!Wt.some(function (w) { return sgn(w.r) > 0; })) return fail('At least one weight must be greater than zero.');
  }
  var rows = [], steps = [], warnings = [];
  function row(group, label, value, exact, note) { rows.push({ group: group, label: label, value: value, exact: exact || null, note: note || '' }); }
  var one = { n: 1n, d: 1n }, N = big(n);
  function big(k) { return { n: BigInt(k), d: 1n }; }

  /* ----- unweighted ----- */
  var sorted = sortItems(X), plainList = X.map(function (x) { return { r: x.r, w: one }; }), m = means(plainList, N, dp);
  var sum = m.sx, g = groups(sorted), mi = modeInfo(g), med = medianOfGroups(g, BigInt(n));
  row('Data', 'Count (n)', String(n));
  row('Data', 'Sum (\u03a3x)', dataText(sum, dp));
  row('Data', 'Minimum', dataText(sorted[0].r, dp)); row('Data', 'Maximum', dataText(sorted[n - 1].r, dp));
  row('Averages', 'Arithmetic mean', showRat(m.am, dp), fracText(m.am), 'Sum of the values divided by n.');
  row('Averages', 'Median', dataText(med, dp), null, n % 2 ? 'Middle value of the sorted data.' : 'Average of the two middle values of the sorted data.');
  row('Averages', 'Mode', mi.modes.length ? mi.modes.map(function (x) { return dataText(x.r, dp); }).join(', ') : 'None', null, mi.label + (mi.modes.length ? '; each occurs ' + mi.max.toString() + ' time' + (mi.max === 1n ? '' : 's') + '.' : '.'));
  var badNote = m.positive ? '' : 'Not defined: needs strictly positive values (value ' + (m.firstBad + 1) + ' is ' + dataText(X[m.firstBad].r, dp) + ').';
  if (m.positive) {
    row('Averages', 'Geometric mean', m.gmExact ? showRat(m.gmExact, dp) : m.gm, null, m.gmExact ? 'All values are equal.' : 'exp of the mean of ln(x); shown to at most 13 significant digits.');
    row('Averages', 'Harmonic mean', showRat(m.hm, dp), fracText(m.hm), 'n divided by the sum of 1/x.');
  } else {
    row('Averages', 'Geometric mean', 'Not defined', null, badNote); row('Averages', 'Harmonic mean', 'Not defined', null, badNote);
  }
  row('Averages', 'Quadratic mean (RMS)', showSqrt(m.rmsSq, dp), null, 'Square root of the mean of the squares; the usual average for AC quantities.');
  var ordering = null;
  if (m.positive && n > 1) {
    var lh = lnRat(m.hm), la = lnRat(m.am), lr = 0.5 * lnRat(m.rmsSq), lg = m.L, tol = 1e-12;
    ordering = { ok: lh <= lg + tol && lg <= la + tol && la <= lr + tol, equalAll: !!m.gmExact };
  }
  steps.push({ title: 'Arithmetic mean', text: 'x\u0304 = \u03a3x / n = ' + dataText(sum, dp) + ' / ' + n + ' = ' + showRat(m.am, dp) });
  steps.push({ title: 'Median', text: 'Sort the ' + n + ' values. ' + (n % 2 ? 'n is odd, so the median is the value in position ' + ((n + 1) / 2) + '.' : 'n is even, so the median is the average of positions ' + (n / 2) + ' and ' + (n / 2 + 1) + '.') + ' Median = ' + dataText(med, dp) });
  steps.push({ title: 'Mode', text: 'Count how often each distinct value occurs (equal values are matched exactly, so 0.5 and 1/2 are the same). Highest count = ' + mi.max.toString() + '. ' + mi.label + '.' });
  if (m.positive) {
    steps.push({ title: 'Geometric mean', text: 'GM = (x\u2081x\u2082\u2026x\u2099)^(1/n) = exp( (1/n) \u03a3 ln x ) = exp(' + m.L.toPrecision(12) + ')' + (m.gmExact ? ' (all values equal, so GM equals that value exactly)' : '') + '. Defined for strictly positive values only, because ln x does not exist for x \u2264 0.' });
    steps.push({ title: 'Harmonic mean', text: 'HM = n / \u03a3(1/x) = ' + n + ' / ' + showRat(div(N, m.hm), Math.max(dp, 6)) + ' = ' + showRat(m.hm, dp) + '. Defined for strictly positive values only (1/x is undefined at 0 and changes sign for negative x).' });
  } else steps.push({ title: 'Geometric and harmonic means', text: badNote + ' Remove or correct that value, or use the arithmetic mean or the RMS.' });
  steps.push({ title: 'Quadratic mean (RMS)', text: 'RMS = sqrt( \u03a3x\u00b2 / n ) = sqrt( ' + dataText(m.sx2, dp) + ' / ' + n + ' ) = ' + showSqrt(m.rmsSq, dp) });

  /* ----- weighted ----- */
  var wres = null;
  if (hasW) {
    var G = 'Weighted (' + (wt === 'frequency' ? 'frequency weights' : 'analytical weights') + ')';
    var wl = [], idx = []; for (i = 0; i < n; i++) if (sgn(Wt[i].r) > 0) { wl.push({ r: X[i].r, w: Wt[i].r }); idx.push(i); }
    var Wsum = wl.reduce(function (a, x) { return add(a, x.w); }, ZERO), wm = means(wl, Wsum, dp);
    var zeroW = n - wl.length; if (zeroW) warnings.push(zeroW + ' value' + (zeroW === 1 ? ' has' : 's have') + ' weight 0 and ' + (zeroW === 1 ? 'is' : 'are') + ' left out of the weighted results (they still count in the unweighted ones above).');
    row(G, wt === 'frequency' ? 'Total count (\u03a3f)' : 'Total weight (\u03a3w)', dataText(Wsum, dp));
    row(G, 'Weighted arithmetic mean', showRat(wm.am, dp), fracText(wm.am), '\u03a3(w\u00b7x) / \u03a3w');
    if (wm.positive) {
      row(G, 'Weighted geometric mean', wm.gmExact ? showRat(wm.gmExact, dp) : wm.gm, null, 'exp( \u03a3(w\u00b7ln x) / \u03a3w )');
      row(G, 'Weighted harmonic mean', showRat(wm.hm, dp), fracText(wm.hm), '\u03a3w / \u03a3(w/x)');
    } else {
      var bn = 'Not defined: needs strictly positive values (value ' + (idx[wm.firstBad] + 1) + ' is ' + dataText(X[idx[wm.firstBad]].r, dp) + ' and has a positive weight).';
      row(G, 'Weighted geometric mean', 'Not defined', null, bn); row(G, 'Weighted harmonic mean', 'Not defined', null, bn);
    }
    row(G, 'Weighted quadratic mean (RMS)', showSqrt(wm.rmsSq, dp), null, 'sqrt( \u03a3(w\u00b7x\u00b2) / \u03a3w )');
    var wsteps = ['Weighted arithmetic mean = \u03a3(w\u00b7x) / \u03a3w = ' + dataText(wm.sx, dp) + ' / ' + dataText(Wsum, dp) + ' = ' + showRat(wm.am, dp)];
    if (wt === 'frequency') {
      var srt = wl.slice().sort(function (a, b) { return cmp(a.r, b.r); }), cnt = [];
      srt.forEach(function (x) { var c = x.w.n; if (cnt.length && cmp(cnt[cnt.length - 1].r, x.r) === 0) cnt[cnt.length - 1].c += c; else cnt.push({ r: x.r, c: c }); });
      var Ntot = Wsum.n, wmi = modeInfo(cnt), wmed = medianOfGroups(cnt, Ntot);
      row(G, 'Weighted median', dataText(wmed, dp), null, 'Median of the data with each value repeated f times.');
      row(G, 'Weighted mode', wmi.modes.length ? wmi.modes.map(function (x) { return dataText(x.r, dp); }).join(', ') : 'None', null, wmi.label + (wmi.modes.length ? '; total frequency ' + wmi.max.toString() + '.' : '.'));
      wsteps.push('Median and mode treat each value as repeated f times (N = ' + Ntot.toString() + ' observations in total).');
    }
    /* weighted spread about the weighted mean */
    var ss = ZERO, v2 = ZERO; wl.forEach(function (x) { var d = sub(x.r, wm.am); ss = add(ss, mul(x.w, mul(d, d))); v2 = add(v2, mul(x.w, x.w)); });
    var popVar = div(ss, Wsum), sd;
    row(G, 'Weighted variance (\u03a3w(x\u2212x\u0304w)\u00b2 / \u03a3w)', showRat(popVar, dp), fracText(popVar), 'Population-style: divides by the total weight.');
    row(G, 'Weighted standard deviation (population-style)', showSqrt(popVar, dp));
    var den, denTxt;
    if (wt === 'frequency') { den = sub(Wsum, one); denTxt = '\u03a3f \u2212 1'; } else { den = sub(Wsum, div(v2, Wsum)); denTxt = '\u03a3w \u2212 \u03a3w\u00b2/\u03a3w'; }
    if (sgn(den) > 0) {
      var sv = div(ss, den);
      row(G, 'Weighted sample variance (\u00f7 ' + denTxt + ')', showRat(sv, dp), fracText(sv), wt === 'frequency' ? 'Unbiased when each weight is a count of repeated observations.' : 'Unbiased for reliability (analytical) weights.');
      row(G, 'Weighted sample standard deviation', showSqrt(sv, dp));
    } else { row(G, 'Weighted sample variance', 'Not defined', null, 'The denominator (' + denTxt + ') is not positive; at least two observations with positive weight are needed.'); }
    if (wt === 'analytical') { var neff = div(mul(Wsum, Wsum), v2); row(G, 'Effective sample size', showRat(neff, dp), fracText(neff), '(\u03a3w)\u00b2 / \u03a3w\u00b2: how many equally weighted observations the weights are worth.'); }
    wsteps.push('Weighted variance = \u03a3w(x \u2212 x\u0304w)\u00b2 / \u03a3w = ' + dataText(ss, Math.max(dp, 6)) + ' / ' + dataText(Wsum, dp) + ' = ' + showRat(popVar, dp));
    if (wm.positive) wsteps.push('Weighted geometric mean = exp( \u03a3(w\u00b7ln x) / \u03a3w ) = exp(' + wm.L.toPrecision(12) + '); weighted harmonic mean = \u03a3w / \u03a3(w/x) = ' + showRat(wm.hm, dp));
    wsteps.push('Frequency weights are counts: a weight of 3 means the value was observed three times, so \u03a3f is the sample size. Analytical weights say how much each value should count (precision, importance); they do not change the sample size.');
    wsteps.forEach(function (t, k) { steps.push({ title: k === 0 ? 'Weighted means' : (k === wsteps.length - 1 ? 'Frequency weights and analytical weights' : 'Weighted calculations'), text: t }); });
    wres = { am: wm.am, hm: wm.positive ? wm.hm : null, rmsSq: wm.rmsSq, W: Wsum, positive: wm.positive, L: wm.positive ? wm.L : null };
  }
  return {
    ok: true, version: VERSION, n: n, decimals: dp, weighted: hasW, weightType: hasW ? wt : null, rows: rows, steps: steps, warnings: warnings, ordering: ordering,
    sorted: sorted.map(function (x) { return dataText(x.r, dp); }),
    raw: { am: m.am, hm: m.positive ? m.hm : null, rmsSq: m.rmsSq, median: med, sum: sum, positive: m.positive, L: m.positive ? m.L : null, gmText: m.positive ? (m.gmExact ? null : m.gm) : null, modes: mi.modes.map(function (x) { return x.r; }), modeCount: mi.max, weighted: wres }
  };
}
return { VERSION: VERSION, MAXN: MAXN, analyse: analyse, parseList: parseList, parseToken: parseToken, fmtDec: fmtDec, canon: canon, mk: mk, lnRat: lnRat, fdiv: fdiv };
}));
