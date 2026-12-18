/* Elecmetric Statistics Calculator, Mode 06: Distribution Shape Analysis (engine, global SH).
   Skewness (g1 population, G1 sample-adjusted), excess and ordinary kurtosis (g2, G2), their standard errors, z-scores of every observation,
   and three normality tests (Shapiro-Wilk, Jarque-Bera, D'Agostino-Pearson K2). Moments, skewness, kurtosis, standard errors and z-scores are
   exact rational arithmetic (BigInt) with correctly rounded square roots; the normality tests are float64. Node (module.exports) and browser (global SH). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.SH = factory(); }(typeof self !== 'undefined' ? self : this, function () {
'use strict';
var VERSION = '1.0', MAXN = 5000;
function gcd(a, b) { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) { var t = a % b; a = b; b = t; } return a; }
function mk(n, d) { if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
function sgn(a) { return a.n < 0n ? -1 : a.n > 0n ? 1 : 0; }
function big(k) { return { n: BigInt(k), d: 1n }; }
function mul(a, b) { return mk(a.n * b.n, a.d * b.d); }
function div(a, b) { return mk(a.n * b.d, a.d * b.n); }
function add(a, b) { return mk(a.n * b.d + b.n * a.d, a.d * b.d); }
function sub(a, b) { return mk(a.n * b.d - b.n * a.d, a.d * b.d); }
function cmp(a, b) { var l = a.n * b.d, r = b.n * a.d; return l < r ? -1 : l > r ? 1 : 0; }
var P10c = {}; function p10(k) { return P10c[k] || (P10c[k] = 10n ** BigInt(k)); }
function bits(x) { return (x < 0n ? -x : x).toString(2).length; }
function isqrt(n) { if (n < 2n) return n; var x = 1n << BigInt(Math.ceil(bits(n) / 2)); for (;;) { var y = (x + n / x) >> 1n; if (y >= x) return x; x = y; } }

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
function sqrtQ(r, dp) { var m = isqrt(4n * r.n * p10(2 * dp) / r.d); return (m + 1n) >> 1n; } /* round(sqrt(r) * 10^dp) */
function canon(r) { var d = r.d, a = 0, b = 0; while (d % 2n === 0n) { d /= 2n; a++; } while (d % 5n === 0n) { d /= 5n; b++; } if (d !== 1n) return null; var k = Math.max(a, b), q = r.n * p10(k) / r.d; return scaled(q < 0n ? -q : q, k, q < 0n); }
function fracText(r) { if (r.d === 1n) return null; var s = r.n.toString() + '/' + r.d.toString(); return s.length <= 28 ? s : null; }
function dataText(r, dp) { var c = canon(r); if (c !== null && c.length <= 40) return c; return '\u2248 ' + fmtDec(r, Math.max(dp, 6)); }
function showRat(r, dp) { var s = fmtDec(r, dp); return s; }
/* signed square root of a rational r2 given its sign: value = sign * sqrt(r2) */
function showSigned(r2, negative, dp) { var q = sqrtQ(r2, dp); return scaled(q, dp, negative); }
function sciFloat(v, sig) { return v.toExponential(sig - 1).replace('e', ' \u00d7 10^').replace('^+', '^'); }
function fdiv(x, y) { if (x === 0n) return 0; var neg = x < 0n, ax = neg ? -x : x, k = 64 - (bits(ax) - bits(y)), q = k >= 0 ? (ax << BigInt(k)) / y : ax / (y << BigInt(-k)), v = Number(q) * Math.pow(2, -k); return neg ? -v : v; }
function toF(r) { return fdiv(r.n, r.d); }
function pText(p) { if (!(p >= 0)) return 'n/a'; if (p < 1e-4) return p === 0 ? '< 1e-99' : sciFloat(p, 3); return String(Number(p.toPrecision(4))); }

/* ---------- normal distribution helpers (float64) ---------- */
function erfcPos(x) { /* erfc for x >= 0, ~1e-14 relative */
  if (x < 2.5) { var s = x, t = x, n = 0; for (;;) { n++; t *= -x * x / n; var u = t / (2 * n + 1); s += u; if (Math.abs(u) < 1e-18 * Math.abs(s)) break; if (n > 200) break; } return 1 - 2 / Math.sqrt(Math.PI) * s; }
  var f = 0; for (var k = 60; k >= 1; k--) f = k / 2 / (x + f); return Math.exp(-x * x) / Math.sqrt(Math.PI) / (x + f);
}
function pnorm(z, upper) { var x = Math.abs(z) / Math.SQRT2, c = 0.5 * erfcPos(x), lowerTail = z < 0 ? c : 1 - c; return upper ? (z < 0 ? 1 - c : c) : lowerTail; }
function qnorm(p) { /* Acklam start + Halley refinement */
  var a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00],
    b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01],
    c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00],
    d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00], x, q, r;
  if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else if (p > 1 - 0.02425) { q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else { q = p - 0.5; r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  for (var i = 0; i < 3; i++) { var e = (x < 0 ? pnorm(x, false) : 1 - pnorm(x, true)) - p, u = e * Math.sqrt(2 * Math.PI) * Math.exp(x * x / 2); x = x - u / (1 + x * u / 2); }
  return x;
}

/* ---------- Shapiro-Wilk (Royston 1995, algorithm AS R94) ---------- */
function poly(cc, x) { var ret = cc[0]; if (cc.length > 1) { var p = x * cc[cc.length - 1]; for (var j = cc.length - 2; j >= 1; j--) p = (p + cc[j]) * x; ret += p; } return ret; }
function shapiroWilk(xs) {
  var n = xs.length, x = xs.slice().sort(function (a, b) { return a - b; }), range = x[n - 1] - x[0];
  if (n < 3) return { ok: false, error: 'needs n \u2265 3' }; if (n > 5000) return { ok: false, error: 'limited to n \u2264 5000' }; if (!(range > 0)) return { ok: false, error: 'all values are equal' };
  var nn2 = Math.floor(n / 2), a = new Array(nn2 + 1), i;
  if (n === 3) a[1] = Math.SQRT1_2;
  else {
    var an25 = n + 0.25, summ2 = 0, m = new Array(nn2 + 1);
    for (i = 1; i <= nn2; i++) { m[i] = qnorm((i - 0.375) / an25); summ2 += m[i] * m[i]; }
    summ2 *= 2; var ssumm2 = Math.sqrt(summ2), rsn = 1 / Math.sqrt(n), c1 = [0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056], c2 = [0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633];
    var a1 = poly(c1, rsn) - m[1] / ssumm2, i1, fac;
    if (n > 5) { i1 = 3; var a2 = -m[2] / ssumm2 + poly(c2, rsn); fac = Math.sqrt((summ2 - 2 * m[1] * m[1] - 2 * m[2] * m[2]) / (1 - 2 * a1 * a1 - 2 * a2 * a2)); a[2] = a2; }
    else { i1 = 2; fac = Math.sqrt((summ2 - 2 * m[1] * m[1]) / (1 - 2 * a1 * a1)); }
    a[1] = a1; for (i = i1; i <= nn2; i++) a[i] = -m[i] / fac;
  }
  /* coefficient vector: a_(n+1-k) = a[k], a_(k) = -a[k], middle 0 */
  var mean = 0, ssd = 0, num = 0; for (i = 0; i < n; i++) mean += x[i]; mean /= n;
  for (i = 0; i < n; i++) ssd += (x[i] - mean) * (x[i] - mean);
  for (i = 1; i <= nn2; i++) num += a[i] * (x[n - i] - x[i - 1]);
  var w = num * num / ssd; if (w > 1) w = 1;
  var pw;
  if (n === 3) { pw = 1.90985931710274 * (Math.asin(Math.sqrt(w)) - 1.04719755119660); if (pw < 0) pw = 0; }
  else {
    var w1 = 1 - w, y = Math.log(w1), xx = Math.log(n), mm, s;
    if (n <= 11) { var gamma = -2.273 + 0.459 * n; if (y >= gamma) return { ok: true, w: w, p: 1e-99 }; y = -Math.log(gamma - y); mm = poly([0.544, -0.39978, 0.025054, -6.714e-4], n); s = Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n)); }
    else { mm = poly([-1.5861, -0.31082, -0.083751, 0.0038915], xx); s = Math.exp(poly([-0.4803, -0.082676, 0.0030302], xx)); }
    pw = pnorm((y - mm) / s, true);
  }
  return { ok: true, w: w, p: pw };
}

/* ---------- main analysis ---------- */
function fail(msg) { return { ok: false, error: msg }; }
function analyse(opts) {
  opts = opts || {};
  var dp = parseInt(opts.decimals, 10); if (!(dp >= 0 && dp <= 12)) dp = 6;
  var conv = opts.convention === 'population' ? 'population' : 'sample', alpha = parseFloat(opts.alpha); if (!(alpha > 0 && alpha < 1)) alpha = 0.05;
  var vp = parseList(opts.values, 'Values'); if (vp.error) return fail(vp.error);
  var items = vp.items, n = items.length, i, N = BigInt(n);
  var rows = [], steps = [], warnings = [], tests = [];
  function row(g, l, v, e, nt) { rows.push({ group: g, label: l, value: v, exact: e || null, note: nt || '' }); }
  /* integer scaling: X_i = x_i * D, d_i = n X_i - S = n D (x_i - mean) */
  var D = 1n; items.forEach(function (it) { D = D / gcd(D, it.r.d) * it.r.d; });
  var X = items.map(function (it) { return it.r.n * (D / it.r.d); }), S = X.reduce(function (a, b) { return a + b; }, 0n);
  var dd = X.map(function (v) { return N * v - S; }), nD = N * D;
  var s2 = 0n, s3 = 0n, s4 = 0n; dd.forEach(function (v) { var v2 = v * v; s2 += v2; s3 += v2 * v; s4 += v2 * v2; });
  var mean = mk(S, nD), m2 = mk(s2, N * nD * nD), m3 = mk(s3, N * nD * nD * nD), m4 = mk(s4, N * nD * nD * nD * nD);
  var sorted = items.slice().sort(function (a, b) { return cmp(a.r, b.r); }), xs = sorted.map(function (s) { return s.r; });
  var med = n % 2 ? xs[(n - 1) / 2] : div(add(xs[n / 2 - 1], xs[n / 2]), big(2));
  var varPop = m2, varSam = n > 1 ? mk(s2, nD * nD * (N - 1n)) : null, flat = s2 === 0n;
  row('Data', 'Count (n)', String(n)); row('Data', 'Mean', showRat(mean, dp), fracText(mean));
  row('Data', 'Median', dataText(med, dp));
  var useSam = conv === 'sample', sdV = useSam ? varSam : varPop;
  row('Data', useSam ? 'Standard deviation (sample, n \u2212 1)' : 'Standard deviation (population, n)', sdV ? (flat ? '0' : (function () { return scaled(sqrtQ(sdV, dp), dp, false); })()) : 'Not defined', null, sdV ? '' : 'A sample standard deviation needs n \u2265 2.');
  var R = { n: n, mean: mean, median: med, m2: m2, m3: m3, m4: m4 };
  var g1sq = null, g1neg = false, g2 = null, G1sq = null, G2 = null, one = big(1);
  if (flat) warnings.push('All values are equal, so the standard deviation is 0 and skewness, kurtosis and z-scores are not defined.');
  else {
    g1sq = div(mul(m3, m3), mul(m2, mul(m2, m2))); g1neg = m3.n < 0n; g2 = sub(div(m4, mul(m2, m2)), big(3));
    if (n >= 3) G1sq = mul(g1sq, div(mul(N === 0n ? one : big(n), big(n - 1)), mul(big(n - 2), big(n - 2))));
    if (n >= 4) G2 = mul(div(big(n - 1), mul(big(n - 2), big(n - 3))), add(mul(big(n + 1), g2), big(6)));
  }
  R.g1sq = g1sq; R.g1neg = g1neg; R.g2 = g2; R.G1sq = G1sq; R.G2 = G2;
  var NA = 'Not defined', nz = 0;
  function sk(sq, neg, need, label) { if (flat) return NA; if (sq === null) return NA + ' (needs n \u2265 ' + need + ')'; return showSigned(sq, neg, dp); }
  var skewHead = useSam ? sk(G1sq, g1neg, 3) : sk(g1sq, g1neg, 1);
  row('Skewness', 'Sample skewness G1 (adjusted; Excel SKEW)', sk(G1sq, g1neg, 3), null, 'g1 \u00d7 \u221a(n(n\u22121)) / (n\u22122); needs n \u2265 3.');
  row('Skewness', 'Population skewness g1 (moment coefficient)', sk(g1sq, g1neg, 1), null, 'm3 / m2^(3/2), with moments divided by n.');
  var kurtOrd = function (v) { return v === null ? null : add(v, big(3)); };
  row('Kurtosis', 'Sample excess kurtosis G2 (adjusted; Excel KURT)', flat ? NA : G2 === null ? NA + ' (needs n \u2265 4)' : showRat(G2, dp), G2 ? fracText(G2) : null, '(n\u22121)/((n\u22122)(n\u22123)) \u00b7 ((n+1)g2 + 6); needs n \u2265 4.');
  row('Kurtosis', 'Population excess kurtosis g2', flat ? NA : showRat(g2, dp), g2 ? fracText(g2) : null, 'm4 / m2\u00b2 \u2212 3. Normal distribution = 0.');
  row('Kurtosis', 'Ordinary kurtosis (g2 + 3, population)', flat ? NA : showRat(kurtOrd(g2), dp), g2 ? fracText(kurtOrd(g2)) : null, 'Normal distribution = 3.');
  row('Kurtosis', 'Ordinary kurtosis (G2 + 3, sample)', flat || G2 === null ? NA : showRat(kurtOrd(G2), dp), G2 ? fracText(kurtOrd(G2)) : null);
  /* standard errors and z */
  var SES2 = null, SEK2 = null;
  if (n >= 3) SES2 = div(mul(big(6), mul(big(n), big(n - 1))), mul(big(n - 2), mul(big(n + 1), big(n + 3))));
  if (n >= 4) SEK2 = mul(mul(big(4), SES2), div(big(n * n - 1), mul(big(n - 3), big(n + 5))));
  row('Standard errors', 'Standard error of skewness (SES)', SES2 ? showSigned(SES2, false, dp) : NA + ' (needs n \u2265 3)', null, '\u221a(6n(n\u22121) / ((n\u22122)(n+1)(n+3)))');
  row('Standard errors', 'Standard error of kurtosis (SEK)', SEK2 ? showSigned(SEK2, false, dp) : NA + ' (needs n \u2265 4)', null, '2\u00b7SES\u00b7\u221a((n\u00b2\u22121) / ((n\u22123)(n+5)))');
  var zS = null, zK = null;
  if (!flat && G1sq && SES2) { zS = { sq: div(G1sq, SES2), neg: g1neg }; row('Standard errors', 'Skewness z (G1 / SES)', showSigned(zS.sq, zS.neg, dp), null, '|z| above about 2 suggests skewness that sampling noise alone is unlikely to explain, if the data are a random sample.'); }
  if (!flat && G2 && SEK2) { zK = { sq: div(mul(G2, G2), SEK2), neg: G2.n < 0n }; row('Standard errors', 'Kurtosis z (G2 / SEK)', showSigned(zK.sq, zK.neg, dp), null, 'Same reading as the skewness z.'); }
  R.zS = zS; R.zK = zK;
  /* symmetry checks */
  var pear = null, bow = null;
  if (!flat && varSam) { var pd = sub(mean, med); pear = { sq: div(mul(big(9), mul(pd, pd)), varSam), neg: pd.n < 0n }; row('Symmetry checks', 'Pearson median skewness 3(mean \u2212 median) / s', pd.n === 0n ? scaled(0n, dp, false) : showSigned(pear.sq, pear.neg, dp), null, 'Positive when the mean is above the median.'); }
  if (n >= 2) {
    function lin(p) { var h = add(one, mul(big(n - 1), p)), lo = h.n / h.d; if (lo >= BigInt(n)) return xs[n - 1]; var L = Number(lo), f = sub(h, big(lo)); return add(xs[L - 1], mul(f, sub(xs[L], xs[L - 1]))); }
    var q1 = lin(mk(1n, 4n)), q3 = lin(mk(3n, 4n)), q2 = lin(mk(1n, 2n));
    if (cmp(q3, q1) !== 0) { bow = div(sub(add(q3, q1), mul(big(2), q2)), sub(q3, q1)); row('Symmetry checks', 'Bowley quartile skewness (Q3 + Q1 \u2212 2Q2) / (Q3 \u2212 Q1)', showRat(bow, dp), fracText(bow), 'Quartiles by linear interpolation (as Excel QUARTILE.INC); ranges from \u22121 to 1.'); }
    else row('Symmetry checks', 'Bowley quartile skewness', NA, null, 'Q1 equals Q3.');
  }
  row('Symmetry checks', 'Mean minus median', showRat(sub(mean, med), dp), fracText(sub(mean, med)));
  R.pear = pear; R.bow = bow;
  /* interpretation */
  var interp = [];
  if (!flat) {
    var gs = useSam ? (G1sq ? { sq: G1sq, neg: g1neg } : null) : { sq: g1sq, neg: g1neg }, absS = gs ? Math.sqrt(toF(gs.sq)) : null;
    if (absS !== null) {
      var lvl = absS < 0.5 ? 'approximately symmetric' : absS < 1 ? 'moderately skewed' : 'highly skewed', dir = absS < 0.5 ? '' : (gs.neg ? ', with a longer left tail (negative skew)' : ', with a longer right tail (positive skew)');
      interp.push('Skewness (' + (useSam ? 'G1' : 'g1') + ' = ' + (gs.neg ? '-' : '') + absS.toFixed(3) + '): ' + lvl + dir + '. Common rule of thumb: |skew| < 0.5 approximately symmetric, 0.5 to 1 moderate, above 1 high. A skewness near 0 does not by itself prove symmetry.');
    } else interp.push('Skewness needs at least 3 observations for the adjusted coefficient G1.');
    var ek = useSam ? G2 : g2;
    if (ek) { var ev = toF(ek); interp.push('Excess kurtosis (' + (useSam ? 'G2' : 'g2') + ' = ' + ev.toFixed(3) + '): ' + (Math.abs(ev) < 0.5 ? 'tails close to those of a normal distribution' : ev > 0 ? 'heavier tails than a normal distribution (more extreme values than expected)' : 'lighter tails than a normal distribution (fewer extreme values than expected)') + '. Kurtosis describes tail weight, not "peakedness".'); }
    else interp.push('Kurtosis needs at least 4 observations for the adjusted coefficient G2.');
    if (n < 30) interp.push('With n = ' + n + ', skewness and kurtosis are very noisy; treat these readings as descriptive of this sample only.');
  }
  /* normality tests */
  function verdict(p) { return p < alpha ? 'Evidence against normality (p < ' + alpha + ')' : 'No evidence against normality (p \u2265 ' + alpha + ')'; }
  var xf = items.map(function (it) { return toF(it.r); });
  var sw = flat ? { ok: false, error: 'all values are equal' } : shapiroWilk(xf);
  tests.push(sw.ok ? { name: 'Shapiro\u2013Wilk', stat: 'W = ' + sw.w.toFixed(6), p: sw.p, pText: pText(sw.p), verdict: verdict(sw.p), note: 'Best power for small and medium samples (n \u2264 5000). Royston (1995) approximation of the p-value.' } : { name: 'Shapiro\u2013Wilk', stat: 'Not available', p: null, pText: 'n/a', verdict: '', note: sw.error });
  var jb = null;
  if (!flat && n >= 4) { var JB = mul(div(big(n), big(6)), add(g1sq, div(mul(g2, g2), big(4)))); jb = { stat: toF(JB), p: Math.exp(-toF(JB) / 2) }; tests.push({ name: 'Jarque\u2013Bera', stat: 'JB = ' + jb.stat.toPrecision(6), p: jb.p, pText: pText(jb.p), verdict: verdict(jb.p), note: 'Based on skewness and excess kurtosis; the p-value is asymptotic (chi-square, 2 df) and unreliable below roughly n = 30.' }); }
  else tests.push({ name: 'Jarque\u2013Bera', stat: 'Not available', p: null, pText: 'n/a', verdict: '', note: flat ? 'all values are equal' : 'needs n \u2265 4' });
  var kk = null;
  if (!flat && n >= 20) {
    var g1f = (g1neg ? -1 : 1) * Math.sqrt(toF(g1sq)), b2 = toF(g2) + 3, nf = n;
    var y = g1f * Math.sqrt((nf + 1) * (nf + 3) / (6 * (nf - 2))), beta2 = 3 * (nf * nf + 27 * nf - 70) * (nf + 1) * (nf + 3) / ((nf - 2) * (nf + 5) * (nf + 7) * (nf + 9)), W2 = -1 + Math.sqrt(2 * (beta2 - 1)), delta = 1 / Math.sqrt(0.5 * Math.log(W2)), alp = Math.sqrt(2 / (W2 - 1)), zs = delta * Math.log(y / alp + Math.sqrt((y / alp) * (y / alp) + 1));
    var E = 3 * (nf - 1) / (nf + 1), varb2 = 24 * nf * (nf - 2) * (nf - 3) / ((nf + 1) * (nf + 1) * (nf + 3) * (nf + 5)), xk = (b2 - E) / Math.sqrt(varb2), sqb1 = 6 * (nf * nf - 5 * nf + 2) / ((nf + 7) * (nf + 9)) * Math.sqrt(6 * (nf + 3) * (nf + 5) / (nf * (nf - 2) * (nf - 3))), A = 6 + 8 / sqb1 * (2 / sqb1 + Math.sqrt(1 + 4 / (sqb1 * sqb1))), t1 = 1 - 2 / (9 * A), den = 1 + xk * Math.sqrt(2 / (A - 4)), t2 = den === 0 ? NaN : (den < 0 ? -1 : 1) * Math.pow((1 - 2 / A) / Math.abs(den), 1 / 3), zk = (t1 - t2) / Math.sqrt(2 / (9 * A));
    var K2 = zs * zs + zk * zk; kk = { stat: K2, p: Math.exp(-K2 / 2), zs: zs, zk: zk };
    tests.push({ name: 'D\u2019Agostino\u2013Pearson K\u00b2', stat: 'K\u00b2 = ' + K2.toPrecision(6) + ' (z skew ' + zs.toFixed(3) + ', z kurt ' + zk.toFixed(3) + ')', p: kk.p, pText: pText(kk.p), verdict: verdict(kk.p), note: 'Omnibus test combining skewness and kurtosis; chi-square with 2 df; the kurtosis part needs n \u2265 20.' });
  } else tests.push({ name: 'D\u2019Agostino\u2013Pearson K\u00b2', stat: 'Not available', p: null, pText: 'n/a', verdict: '', note: flat ? 'all values are equal' : 'needs n \u2265 20' });
  R.sw = sw.ok ? { w: sw.w, p: sw.p } : null; R.jb = jb; R.k2 = kk;
  /* z-scores of the observations */
  var zrows = [], z2 = 0, z3 = 0;
  if (!flat && sdV) {
    var nDsq = nD * nD;
    items.forEach(function (it, k) { var zsq = mk(dd[k] * dd[k], nDsq * 1n); zsq = div(zsq, sdV); var neg = dd[k] < 0n, v = showSigned(zsq, neg, dp), f2 = cmp(zsq, big(4)) > 0, f3 = cmp(zsq, big(9)) > 0; if (f2) z2++; if (f3) z3++; zrows.push({ pos: it.i, value: dataText(it.r, dp), z: v, beyond2: f2, beyond3: f3, zsq: zsq, neg: neg }); });
    row('Z-scores', 'Observations with |z| > 2', String(z2), null, 'About 5% of a normal sample is expected beyond 2.'); row('Z-scores', 'Observations with |z| > 3', String(z3), null, 'About 0.3% of a normal sample is expected beyond 3.');
    if (z3) warnings.push(z3 + ' observation' + (z3 === 1 ? ' has' : 's have') + ' |z| > 3. Treat this as a prompt to check the value, not as a reason to delete it.');
  } else if (!flat) warnings.push('Z-scores with the sample standard deviation need n \u2265 2.');
  R.zrows = zrows;
  /* working */
  steps.push({ title: 'Moments', text: 'n = ' + n + '; mean = ' + showRat(mean, dp) + '. Central moments (divided by n): m2 = ' + (flat ? '0' : showRat(m2, Math.max(dp, 6))) + ', m3 = ' + showRat(m3, Math.max(dp, 6)) + ', m4 = ' + showRat(m4, Math.max(dp, 6)) + '. All computed exactly from the data.' });
  steps.push({ title: 'Skewness', text: 'g1 = m3 / m2^(3/2). Sample-adjusted G1 = g1 \u00d7 \u221a(n(n\u22121)) / (n\u22122). Positive: longer right tail; negative: longer left tail; near 0: roughly symmetric.' });
  steps.push({ title: 'Kurtosis', text: 'Population excess kurtosis g2 = m4/m2\u00b2 \u2212 3. Sample excess kurtosis G2 = (n\u22121)/((n\u22122)(n\u22123)) \u00b7 ((n+1)g2 + 6). Ordinary kurtosis = excess + 3. The normal distribution has excess kurtosis 0.' });
  steps.push({ title: 'Standard errors', text: 'SES = \u221a(6n(n\u22121) / ((n\u22122)(n+1)(n+3))); SEK = 2\u00b7SES\u00b7\u221a((n\u00b2\u22121) / ((n\u22123)(n+5))). The z values G1/SES and G2/SEK compare the coefficients with what sampling noise alone would give.' });
  steps.push({ title: 'Z-scores', text: 'z = (x \u2212 mean) / s, with s the ' + (useSam ? 'sample (n \u2212 1)' : 'population (n)') + ' standard deviation. z says how many standard deviations a value lies from the mean.' });
  steps.push({ title: 'Normality tests', text: 'A normality test asks whether the data are consistent with a normal distribution. A small p-value is evidence against normality; a large p-value is only a lack of evidence against it and does not prove the data are normal, especially for small samples. With very large samples, trivial departures can give small p-values. Shapiro\u2013Wilk is usually the most powerful of the three for n \u2264 5000.' });
  return { ok: true, version: VERSION, n: n, decimals: dp, convention: conv, alpha: alpha, rows: rows, tests: tests, zrows: zrows, interp: interp, steps: steps, warnings: warnings, headline: { skew: skewHead, kurt: flat ? NA : (useSam ? (G2 ? showRat(G2, dp) : NA + ' (n \u2265 4)') : showRat(g2, dp)) }, raw: R, sorted: sorted.map(function (s) { return dataText(s.r, dp); }), flat: flat };
}
return { VERSION: VERSION, MAXN: MAXN, analyse: analyse, shapiroWilk: shapiroWilk, pnorm: pnorm, qnorm: qnorm, parseList: parseList, mk: mk };
}));
