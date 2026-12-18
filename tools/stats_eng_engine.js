/* Elecmetric Statistics Calculator, Mode 08: Engineering Statistical Analysis (engine + SVG charts, global EA).
   Three workflows: repeated readings (repeatability, confidence intervals, reference bias, tolerance, outliers, drift), batch / quality analysis
   (per-batch statistics, specification limits, one-way ANOVA, Brown-Forsythe, variance components) and comparison of two datasets (Welch, pooled, paired).
   Means, variances, standard deviations, CV, ANOVA statistics, trend slope and t statistics are exact rational arithmetic (BigInt) with correctly rounded
   square roots; p-values, critical values and intervals use float64 Student-t, F and chi-square functions validated against scipy.
   It does NOT compute Cp, Cpk, Pp, Ppk or control charts: capability needs a stable process, defined subgroups and specification limits. Node and browser (global EA). */
(function (root, factory) { if (typeof module === 'object' && module.exports) module.exports = factory(); else root.EA = factory(); }(typeof self !== 'undefined' ? self : this, function () {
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
function sgn(a) { return a.n < 0n ? -1 : a.n > 0n ? 1 : 0; }
function abs(a) { return a.n < 0n ? { n: -a.n, d: a.d } : a; }
var ZERO = big(0), ONE = big(1);
var P10c = {}; function p10(k) { return P10c[k] || (P10c[k] = 10n ** BigInt(k)); }
function bits(x) { return (x < 0n ? -x : x).toString(2).length; }
function isqrt(n) { if (n < 2n) return n; var x = 1n << BigInt(Math.ceil(bits(n) / 2)); for (;;) { var y = (x + n / x) >> 1n; if (y >= x) return x; x = y; } }
function pow2(k) { var r = 1; while (k > 1000) { r *= Math.pow(2, 1000); k -= 1000; } while (k < -1000) { r *= Math.pow(2, -1000); k += 1000; } return r * Math.pow(2, k); }
function fdiv(x, y) { if (x === 0n) return 0; var neg = x < 0n, ax = neg ? -x : x, k = 64 - (bits(ax) - bits(y)), q = k >= 0 ? (ax << BigInt(k)) / y : ax / (y << BigInt(-k)), v = Number(q) * pow2(-k); return neg ? -v : v; }
function toF(r) { return fdiv(r.n, r.d); }
function floorR(r) { var q = r.n / r.d; if (r.n < 0n && q * r.d !== r.n) q -= 1n; return q; }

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
function optNum(txt, what) { var s = String(txt == null ? '' : txt).trim(); if (s === '') return { none: true }; var p = parseToken(s); if (p.err) return { error: what + ' ("' + s.slice(0, 20) + '") ' + p.err + '.' }; return { r: p.r }; }
function scaled(q, dp, neg) { var s = q.toString(); if (dp > 0) { s = s.padStart(dp + 1, '0'); s = s.slice(0, s.length - dp) + '.' + s.slice(s.length - dp); } return (neg && q !== 0n ? '-' : '') + s; }
function fmtDec(r, dp) { var neg = r.n < 0n, n = neg ? -r.n : r.n; return scaled((n * p10(dp) * 2n + r.d) / (2n * r.d), dp, neg); }
function sqrtQ(r, dp) { var m = isqrt(4n * r.n * p10(2 * dp) / r.d); return (m + 1n) >> 1n; }
function canon(r) { var d = r.d, a = 0, b = 0; while (d % 2n === 0n) { d /= 2n; a++; } while (d % 5n === 0n) { d /= 5n; b++; } if (d !== 1n) return null; var k = Math.max(a, b), q = r.n * p10(k) / r.d; return scaled(q < 0n ? -q : q, k, q < 0n); }
function fracText(r) { if (r.d === 1n) return null; var s = r.n.toString() + '/' + r.d.toString(); return s.length <= 28 ? s : null; }
function dataText(r, dp) { var c = canon(r); if (c !== null && c.length <= 40) return c; return '\u2248 ' + fmtDec(r, Math.max(dp, 6)); }
function sciRat(r, sig) {
  var neg = r.n < 0n, a = neg ? { n: -r.n, d: r.d } : r, k = Math.floor((bits(a.n) - bits(a.d)) * 0.30103);
  function ge(k) { return k >= 0 ? a.n >= p10(k) * a.d : a.n * p10(-k) >= a.d; }
  while (!ge(k)) k--; while (ge(k + 1)) k++;
  var e = sig - 1 - k, num = e >= 0 ? a.n * p10(e) : a.n, den = e >= 0 ? a.d : a.d * p10(-e), q = (num * 2n + den) / (2n * den);
  if (q >= p10(sig)) { q /= 10n; k++; }
  var s = q.toString(); return (neg ? '-' : '') + s[0] + (sig > 1 ? '.' + s.slice(1) : '') + ' \u00d7 10^' + k;
}
function showR(r, dp) { var s = fmtDec(r, dp); if (r.n !== 0n && /^-?[0.]*$/.test(s)) return '\u2248 ' + sciRat(r, 6); if (s.replace(/^-/, '').split('.')[0].length > 15) return '\u2248 ' + sciRat(r, 10); return s; }
function showSq(r2, neg, dp) { var q = sqrtQ(r2, dp), s = scaled(q, dp, neg); if (r2.n !== 0n && q === 0n) return '\u2248 ' + (neg ? '-' : '') + Math.sqrt(toF(r2)).toExponential(5).replace('e', ' \u00d7 10^').replace('^+', '^'); if (s.replace(/^-/, '').split('.')[0].length > 15) return '\u2248 ' + (neg ? '-' : '') + Math.sqrt(toF(r2)).toExponential(9).replace('e', ' \u00d7 10^').replace('^+', '^'); return s; }
function showF(v, dp) { if (!isFinite(v)) return 'n/a'; if (v !== 0 && Math.abs(v) < Math.pow(10, -dp)) return v.toExponential(5).replace('e', ' \u00d7 10^').replace('^+', '^').replace('^-', '^-'); return v.toFixed(dp); }
function pText(p) { if (!(p >= 0)) return 'n/a'; if (p < 1e-4) return p === 0 ? '< 1e-300' : p.toExponential(3).replace('e', ' \u00d7 10^').replace('^+', '^'); return String(Number(p.toPrecision(4))); }

/* ---------- distributions (float64) ---------- */
function lgamma(x) { if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x); x -= 1; var c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7], a = c[0], t = x + 7.5; for (var i = 1; i < 9; i++) a += c[i] / (x + i); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); }
function betacf(a, b, x) { var FP = 1e-300, qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap; if (Math.abs(d) < FP) d = FP; d = 1 / d; var h = d; for (var m = 1; m <= 1000; m++) { var m2 = 2 * m, aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c; aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; var del = d * c; h *= del; if (Math.abs(del - 1) < 3e-16) break; } return h; }
function ibeta(x, a, b) { if (x <= 0) return 0; if (x >= 1) return 1; var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x)); return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b; }
function tTwo(t, df) { return ibeta(df / (df + t * t), df / 2, 0.5); }                       /* two-sided p-value */
function tInvUpper(q, df) { /* t with upper-tail probability q (0 < q < 0.5], bisection on the two-sided tail */
  var target = 2 * q, hi = 1; while (tTwo(hi, df) > target && hi < 1e12) hi *= 2; var lo = 0;
  for (var i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (tTwo(mid, df) > target) lo = mid; else hi = mid; if (hi - lo < 1e-15 * hi) break; } return (lo + hi) / 2;
}
function fUpper(F, d1, d2) { if (!(F > 0)) return 1; return ibeta(d2 / (d2 + d1 * F), d2 / 2, d1 / 2); }
function gammaP(a, x) { if (x <= 0) return 0; if (x < a + 1) { var ap = a, s = 1 / a, del = s; for (var n = 0; n < 2000; n++) { ap += 1; del *= x / ap; s += del; if (Math.abs(del) < Math.abs(s) * 1e-16) break; } return s * Math.exp(-x + a * Math.log(x) - lgamma(a)); } var b = x + 1 - a, c = 1e300, d = 1 / b, h = d; for (var i = 1; i < 2000; i++) { var an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; var dl = d * c; h *= dl; if (Math.abs(dl - 1) < 1e-16) break; } return 1 - Math.exp(-x + a * Math.log(x) - lgamma(a)) * h; }
function chi2Cdf(x, df) { return gammaP(df / 2, x / 2); }
function chi2Inv(p, df) { var hi = Math.max(1, df); while (chi2Cdf(hi, df) < p && hi < 1e12) hi *= 2; var lo = 0; for (var i = 0; i < 300; i++) { var mid = (lo + hi) / 2; if (chi2Cdf(mid, df) < p) lo = mid; else hi = mid; if (hi - lo < 1e-15 * hi) break; } return (lo + hi) / 2; }

/* ---------- exact summary of a list of rationals ---------- */
function summarize(items) {
  var n = items.length, xs = items.map(function (it) { return it.r; }), sorted = items.slice().sort(function (a, b) { return cmp(a.r, b.r); }), sx = sorted.map(function (s) { return s.r; });
  var sum = xs.reduce(function (a, b) { return add(a, b); }, ZERO), mean = div(sum, big(n)), ss = xs.reduce(function (a, x) { var d = sub(x, mean); return add(a, mul(d, d)); }, ZERO);
  var med = n % 2 ? sx[(n - 1) / 2] : div(add(sx[n / 2 - 1], sx[n / 2]), big(2)), varS = n > 1 ? div(ss, big(n - 1)) : null;
  function lin(p) { var h = add(ONE, mul(big(n - 1), p)), lo = floorR(h); if (lo >= BigInt(n)) return sx[n - 1]; var L = Number(lo), f = sub(h, big(lo)); return add(sx[L - 1], mul(f, sub(sx[L], sx[L - 1]))); }
  return { n: n, items: items, xs: xs, sorted: sorted, sx: sx, sum: sum, mean: mean, ss: ss, median: med, varS: varS, min: sx[0], max: sx[n - 1], range: sub(sx[n - 1], sx[0]), q1: lin(mk(1n, 4n)), q3: lin(mk(3n, 4n)), meanF: toF(mean), sdF: varS ? Math.sqrt(toF(varS)) : null };
}
function lvl(x) { var l = parseFloat(x); return l > 0 && l < 1 ? l : 0.95; }
function dpOf(x) { var d = parseInt(x, 10); return d >= 0 && d <= 12 ? d : 6; }
function fail(m) { return { ok: false, error: m }; }
function bound(name, o, dp) { var t = optNum(o, name); return t; }

/* ---------- 1. repeated readings ---------- */
function readings(opts) {
  opts = opts || {}; var dp = dpOf(opts.decimals), L = lvl(opts.level), alpha = parseFloat(opts.alpha); if (!(alpha > 0 && alpha < 1)) alpha = 0.05;
  var vp = parseList(opts.values, 'Readings'); if (vp.error) return fail(vp.error);
  var S = summarize(vp.items), n = S.n, rows = [], steps = [], warnings = [], model = { n: n, y: S.items.map(function (it) { return toF(it.r); }), mean: S.meanF };
  var ref = optNum(opts.reference, 'Reference value'); if (ref.error) return fail(ref.error);
  var lsl = optNum(opts.lsl, 'Lower limit'), usl = optNum(opts.usl, 'Upper limit'); if (lsl.error) return fail(lsl.error); if (usl.error) return fail(usl.error);
  var tolMode = opts.tolMode === 'abs' || opts.tolMode === 'pct' ? opts.tolMode : 'none', tol = optNum(opts.tol, 'Tolerance'); if (tol.error) return fail(tol.error);
  if (tolMode !== 'none' && (tol.none || sgn(tol.r) < 0)) return fail('Enter a tolerance of zero or more, or set the tolerance type to "none".');
  if (tolMode !== 'none' && ref.none) return fail('A tolerance about a reference needs a reference value.');
  var lo = lsl.none ? null : lsl.r, hi = usl.none ? null : usl.r, limSource = 'limits entered';
  if (lo === null && hi === null && tolMode !== 'none') { var half = tolMode === 'abs' ? tol.r : div(mul(abs(ref.r), tol.r), big(100)); lo = sub(ref.r, half); hi = add(ref.r, half); limSource = 'reference \u00b1 tolerance'; }
  if (lo !== null && hi !== null && cmp(lo, hi) > 0) return fail('The lower limit is above the upper limit.');
  var NA = function (need) { return 'Not defined (needs n \u2265 ' + need + ')'; };
  function row(g, l, v, e, nt) { rows.push({ group: g, label: l, value: v, exact: e || null, note: nt || '' }); }
  var G1 = 'Dataset'; row(G1, 'Count (n)', String(n)); row(G1, 'Mean', showR(S.mean, dp), fracText(S.mean)); row(G1, 'Median', dataText(S.median, dp));
  row(G1, 'Sample standard deviation (s)', S.varS ? showSq(S.varS, false, dp) : NA(2)); row(G1, 'Sample variance', S.varS ? showR(S.varS, dp) : NA(2), S.varS ? fracText(S.varS) : null);
  row(G1, 'Minimum', dataText(S.min, dp)); row(G1, 'Maximum', dataText(S.max, dp)); row(G1, 'Range (max \u2212 min)', dataText(S.range, dp));
  var cv = null; if (S.varS && sgn(S.mean) !== 0) { cv = { r2: div(mul(S.varS, big(10000)), mul(S.mean, S.mean)) }; row(G1, 'Coefficient of variation (CV = s / |mean|)', showSq(cv.r2, false, dp) + ' %', null, 'Also called %RSD. Meaningful for ratio-scale data with a mean well away from zero.'); }
  else row(G1, 'Coefficient of variation (CV = s / |mean|)', S.varS ? 'Not defined (mean is 0)' : NA(2));
  var seR = S.varS ? div(S.varS, big(n)) : null, seF = seR ? Math.sqrt(toF(seR)) : null, df = n - 1, tc = null, moe = null, G2 = 'Repeatability and confidence interval';
  row(G2, 'Repeatability standard deviation', S.varS ? showSq(S.varS, false, dp) : NA(2), null, 'Standard deviation of repeated readings taken under the same conditions.');
  row(G2, 'Standard error of the mean (Type A standard uncertainty)', seR ? showSq(seR, false, dp) : NA(2), null, 's / \u221an. This is one component only, not a full uncertainty budget.');
  row(G2, 'Degrees of freedom', n > 1 ? String(df) : NA(2));
  if (seR) {
    tc = tInvUpper((1 - L) / 2, df); moe = tc * seF; var lowC = S.meanF - moe, upC = S.meanF + moe, pc = (L * 100).toFixed(L * 100 % 1 ? 1 : 0);
    row(G2, 'Critical t (' + pc + '%, ' + df + ' df)', showF(tc, 6)); row(G2, 'Margin of error', showF(moe, dp)); row(G2, pc + '% confidence interval for the mean: lower', showF(lowC, dp), null, 'Student t interval; assumes independent readings from an approximately normal distribution.'); row(G2, pc + '% confidence interval for the mean: upper', showF(upC, dp));
    var cl = chi2Inv((1 - L) / 2, df), cu = chi2Inv(1 - (1 - L) / 2, df); row(G2, pc + '% confidence interval for the standard deviation: lower', showF(S.sdF * Math.sqrt(df / cu), dp), null, 'Chi-square interval; sensitive to non-normality.'); row(G2, pc + '% confidence interval for the standard deviation: upper', showF(S.sdF * Math.sqrt(df / cl), dp));
    model.ci = [lowC, upC]; model.tc = tc;
  }
  var refRes = null;
  if (!ref.none) {
    var G3 = 'Comparison with the reference', bias = sub(S.mean, ref.r); row(G3, 'Reference value', dataText(ref.r, dp)); row(G3, 'Bias (mean \u2212 reference)', showR(bias, dp), fracText(bias));
    if (sgn(ref.r) !== 0) row(G3, 'Bias as % of reference', showR(div(mul(bias, big(100)), abs(ref.r)), dp) + ' %'); else row(G3, 'Bias as % of reference', 'Not defined (reference is 0)');
    if (seR && sgn(seR) > 0) { var t2 = div(mul(bias, bias), seR), tt = Math.sqrt(toF(t2)) * (sgn(bias) < 0 ? -1 : 1), p = tTwo(Math.abs(tt), df); row(G3, 't statistic (mean vs reference)', showSq(t2, sgn(bias) < 0, 4)); row(G3, 'p-value (two-sided)', pText(p), null, 'A small p-value means the mean differs from the reference by more than readings scatter alone would explain.'); refRes = { t: tt, p: p }; row(G3, 'Reference inside the ' + (L * 100) + '% interval?', (toF(ref.r) >= model.ci[0] && toF(ref.r) <= model.ci[1]) ? 'Yes' : 'No'); }
    model.ref = toF(ref.r);
  }
  var lim = null;
  if (lo !== null || hi !== null) {
    var G4 = 'Limits (' + limSource + ')', below = 0, above = 0, outPos = []; S.items.forEach(function (it) { if (lo !== null && cmp(it.r, lo) < 0) { below++; outPos.push(it.i); } else if (hi !== null && cmp(it.r, hi) > 0) { above++; outPos.push(it.i); } });
    if (lo !== null) row(G4, 'Lower limit', dataText(lo, dp)); if (hi !== null) row(G4, 'Upper limit', dataText(hi, dp));
    row(G4, 'Readings below the lower limit', lo === null ? 'n/a' : String(below)); row(G4, 'Readings above the upper limit', hi === null ? 'n/a' : String(above)); row(G4, 'Readings outside the limits', String(below + above) + ' of ' + n + ' (' + (100 * (below + above) / n).toFixed(1) + ' %)');
    var meanIn = (lo === null || cmp(S.mean, lo) >= 0) && (hi === null || cmp(S.mean, hi) <= 0); row(G4, 'Mean within the limits?', meanIn ? 'Yes' : 'No', null, 'A simple comparison of observed values with the limits. It applies no guard band and does not account for measurement uncertainty; a conformity decision must follow your laboratory\u2019s decision rule.');
    lim = { lo: lo, hi: hi, below: below, above: above, outPos: outPos }; model.lo = lo === null ? null : toF(lo); model.hi = hi === null ? null : toF(hi);
  }
  var G5 = 'Outliers', grubbs = null;
  if (n >= 3 && S.varS && sgn(S.varS) > 0) {
    var gmax = ZERO, gi = 0; S.items.forEach(function (it, k) { var d = abs(sub(it.r, S.mean)); if (cmp(d, gmax) > 0) { gmax = d; gi = k; } });
    var g2 = div(mul(gmax, gmax), S.varS), G = Math.sqrt(toF(g2)), tcg = tInvUpper(alpha / (2 * n), n - 2), crit = (n - 1) / Math.sqrt(n) * Math.sqrt(tcg * tcg / (n - 2 + tcg * tcg));
    grubbs = { G: G, crit: crit, pos: S.items[gi].i, r: S.items[gi].r, flag: G > crit };
    row(G5, 'Grubbs test statistic G (largest |x \u2212 mean| / s)', showSq(g2, false, 4)); row(G5, 'Grubbs critical value (two-sided, \u03b1 = ' + alpha + ')', showF(crit, 4)); row(G5, 'Most extreme reading', dataText(S.items[gi].r, dp) + ' (position ' + S.items[gi].i + ')');
    row(G5, 'Grubbs result', G > crit ? 'Reading ' + S.items[gi].i + ' is a statistical outlier at \u03b1 = ' + alpha : 'No single outlier detected at \u03b1 = ' + alpha, null, 'Assumes the other readings are approximately normal; tests one suspect value. A flagged value should be investigated, not automatically removed.');
    if (G > crit) warnings.push('Reading ' + S.items[gi].i + ' (' + dataText(S.items[gi].r, dp) + ') is flagged by the Grubbs test. Check for a transcription slip or a disturbed measurement before deciding anything.'); model.grubbs = S.items[gi].i;
  } else row(G5, 'Grubbs test', n < 3 ? NA(3) : 'Not defined (all readings are equal)');
  if (n >= 4) { var iqr = sub(S.q3, S.q1), lf = sub(S.q1, mul(mk(3n, 2n), iqr)), uf = add(S.q3, mul(mk(3n, 2n), iqr)), op = S.items.filter(function (it) { return cmp(it.r, lf) < 0 || cmp(it.r, uf) > 0; }).map(function (it) { return it.i; }); row(G5, 'Outside the 1.5\u00d7IQR fences', op.length ? op.length + ' (positions ' + op.join(', ') + ')' : 'none', null, 'Fences ' + dataText(lf, dp) + ' to ' + dataText(uf, dp) + ' (quartiles by linear interpolation).'); model.iqrOut = op; }
  var G6 = 'Trend over reading order (drift check)', trend = null;
  if (n >= 3) {
    var xbar = mk(BigInt(n + 1), 2n), sxx = ZERO, sxy = ZERO; S.items.forEach(function (it, k) { var dx = sub(big(k + 1), xbar); sxx = add(sxx, mul(dx, dx)); sxy = add(sxy, mul(dx, sub(it.r, S.mean))); });
    var slope = div(sxy, sxx), sse = sub(S.ss, mul(slope, sxy));
    if (sgn(S.ss) === 0) row(G6, 'Slope per reading', '0', null, 'All readings are equal.');
    else { var r2 = div(mul(sxy, sxy), mul(sxx, S.ss)); row(G6, 'Slope per reading (least squares)', showR(slope, Math.max(dp, 6)), fracText(slope), 'Change in the reading per step in reading order.'); row(G6, 'Total change over the series (slope \u00d7 (n \u2212 1))', showR(mul(slope, big(n - 1)), dp));
      if (n >= 3 && sgn(sse) > 0) { var seb2 = div(div(sse, big(n - 2)), sxx), t2b = div(mul(slope, slope), seb2), pb = tTwo(Math.sqrt(toF(t2b)), n - 2); row(G6, 'p-value for the slope (two-sided)', pText(pb), null, 'Small p suggests a systematic drift. Assumes independent errors; ordered readings are often correlated.'); trend = { slope: slope, p: pb }; if (pb < alpha) warnings.push('The readings show a statistically significant trend with reading order (p = ' + pText(pb) + '): possible drift or warm-up. The mean and SD above then describe a changing process.'); } else { row(G6, 'p-value for the slope', 'Not defined (perfect straight line)'); if (sgn(slope) !== 0) warnings.push('The readings fall exactly on a straight line with reading order: a clear trend (drift) rather than random scatter.'); }
      row(G6, 'R\u00b2 of the trend', fmtDec(r2, 4)); }
  } else row(G6, 'Trend', NA(3));
  steps.push({ title: 'Repeatability and standard error', text: 'Mean = ' + showR(S.mean, dp) + '; s = sqrt(\u03a3(x \u2212 mean)\u00b2 / (n \u2212 1)) = ' + (S.varS ? showSq(S.varS, false, dp) : 'n/a') + '; standard error = s / \u221an = ' + (seR ? showSq(seR, false, dp) : 'n/a') + '. All computed exactly.' });
  steps.push({ title: 'Confidence interval', text: 'mean \u00b1 t(' + (1 - (1 - L) / 2).toFixed(4) + ', n \u2212 1) \u00d7 standard error' + (tc ? ' = ' + showF(S.meanF, dp) + ' \u00b1 ' + showF(tc, 6) + ' \u00d7 ' + showF(seF, dp) : '') + '. The interval describes where the true mean of the process generating these readings may lie; it is not the range of individual readings.' });
  steps.push({ title: 'Grubbs outlier test', text: 'G = max|x \u2212 mean| / s, compared with ((n \u2212 1)/\u221an) \u00b7 \u221a(t\u00b2 / (n \u2212 2 + t\u00b2)), where t is the upper \u03b1/(2n) point of Student t with n \u2212 2 degrees of freedom. It detects at most one outlier in approximately normal data.' });
  steps.push({ title: 'What this page does not do', text: 'It does not compute Cp, Cpk, Pp or Ppk or draw control charts. Process capability needs a demonstrably stable process, defined subgroups and specification limits, and a standard deviation alone cannot establish capability or product acceptance. It also does not build a full measurement uncertainty budget.' });
  return { ok: true, kind: 'readings', n: n, decimals: dp, level: L, rows: rows, steps: steps, warnings: warnings, model: model, raw: { S: S, tc: tc, moe: moe, seF: seF, ref: refRes, grubbs: grubbs, trend: trend, lim: lim, cv: cv, se2: seR } };
}

/* ---------- 2. batches ---------- */
function parseBatches(text) {
  var lines = String(text == null ? '' : text).split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
  if (!lines.length) return { error: 'Enter at least two batches, one batch per line (for example "Batch A: 10.1 10.2 9.9").' };
  var out = [], total = 0;
  for (var i = 0; i < lines.length; i++) {
    var ln = lines[i], name = 'Batch ' + (i + 1), ci = ln.indexOf(':');
    if (ci > 0 && !/^[\s\d.,;+\-eE\/]*$/.test(ln.slice(0, ci))) { name = ln.slice(0, ci).trim().slice(0, 40); ln = ln.slice(ci + 1); }
    var p = parseList(ln, name); if (p.error) return { error: 'Line ' + (i + 1) + ' (' + name + '): ' + p.error.replace(/^[^:]*: /, '') };
    total += p.items.length; out.push({ name: name, items: p.items });
  }
  if (total > MAXN) return { error: 'The batches contain ' + total + ' values; the limit is ' + MAXN + '.' };
  return { batches: out };
}
function anova(groups) { /* groups: arrays of rationals; returns exact SSB, SSW, df, F */
  var k = groups.length, N = groups.reduce(function (a, g) { return a + g.length; }, 0), all = ZERO; groups.forEach(function (g) { g.forEach(function (x) { all = add(all, x); }); });
  var M = div(all, big(N)), ssb = ZERO, ssw = ZERO, means = groups.map(function (g) { return div(g.reduce(function (a, b) { return add(a, b); }, ZERO), big(g.length)); });
  groups.forEach(function (g, i) { ssb = add(ssb, mul(big(g.length), mul(sub(means[i], M), sub(means[i], M)))); g.forEach(function (x) { var d = sub(x, means[i]); ssw = add(ssw, mul(d, d)); }); });
  var dfb = k - 1, dfw = N - k, msb = div(ssb, big(dfb)), msw = dfw > 0 ? div(ssw, big(dfw)) : null, F = msw && sgn(msw) > 0 ? div(msb, msw) : null;
  return { k: k, N: N, M: M, means: means, ssb: ssb, ssw: ssw, dfb: dfb, dfw: dfw, msb: msb, msw: msw, F: F, p: F ? fUpper(toF(F), dfb, dfw) : null };
}
function batches(opts) {
  opts = opts || {}; var dp = dpOf(opts.decimals), L = lvl(opts.level), alpha = parseFloat(opts.alpha); if (!(alpha > 0 && alpha < 1)) alpha = 0.05;
  var bp = parseBatches(opts.text); if (bp.error) return fail(bp.error); if (bp.batches.length < 2) return fail('Enter at least two batches, one per line.');
  var lsl = optNum(opts.lsl, 'Lower limit'), usl = optNum(opts.usl, 'Upper limit'); if (lsl.error) return fail(lsl.error); if (usl.error) return fail(usl.error);
  var lo = lsl.none ? null : lsl.r, hi = usl.none ? null : usl.r; if (lo !== null && hi !== null && cmp(lo, hi) > 0) return fail('The lower limit is above the upper limit.');
  var warnings = [], steps = [], rows = [], per = [];
  bp.batches.forEach(function (b) {
    var S = summarize(b.items), n = S.n, below = 0, above = 0; S.items.forEach(function (it) { if (lo !== null && cmp(it.r, lo) < 0) below++; else if (hi !== null && cmp(it.r, hi) > 0) above++; });
    var se2 = S.varS ? div(S.varS, big(n)) : null, tc = n > 1 ? tInvUpper((1 - L) / 2, n - 1) : null, moe = se2 ? tc * Math.sqrt(toF(se2)) : null, cv2 = S.varS && sgn(S.mean) !== 0 ? div(mul(S.varS, big(10000)), mul(S.mean, S.mean)) : null;
    per.push({ name: b.name, n: n, S: S, mean: S.mean, meanF: S.meanF, sd: S.varS ? showSq(S.varS, false, dp) : 'n/a', sdF: S.sdF, cv: cv2 ? showSq(cv2, false, 3) : 'n/a', min: dataText(S.min, dp), max: dataText(S.max, dp), range: dataText(S.range, dp), below: below, above: above, ciLo: moe === null ? null : S.meanF - moe, ciHi: moe === null ? null : S.meanF + moe, y: S.items.map(function (it) { return toF(it.r); }), varS: S.varS, cv2: cv2 });
  });
  var k = per.length, N = per.reduce(function (a, b) { return a + b.n; }, 0);
  per.forEach(function (b) { if (b.n < 2) warnings.push(b.name + ' has only one value: its standard deviation, CV and interval are not defined.'); });
  var G = 'Batch summary', gm = null, A = null, bf = null, comp = null;
  var zero = per.filter(function (b) { return b.sdF === 0; }).length; if (zero) warnings.push(zero + ' batch' + (zero === 1 ? ' has' : 'es have') + ' zero spread (all values equal).');
  var groups = per.map(function (b) { return b.S.xs; });
  if (N - k >= 1) {
    A = anova(groups); gm = A.M;
    rows.push({ group: 'Batch-to-batch comparison (one-way ANOVA)', label: 'Grand mean', value: showR(A.M, dp), exact: fracText(A.M), note: '' });
    if (A.F) {
      rows.push({ group: 'Batch-to-batch comparison (one-way ANOVA)', label: 'F statistic (between / within)', value: showR(A.F, 4), exact: fracText(A.F), note: 'df = ' + A.dfb + ', ' + A.dfw });
      rows.push({ group: 'Batch-to-batch comparison (one-way ANOVA)', label: 'p-value', value: pText(A.p), exact: null, note: A.p < alpha ? 'Batch means differ by more than within-batch scatter explains (at \u03b1 = ' + alpha + ').' : 'No evidence that the batch means differ (at \u03b1 = ' + alpha + '). This is not proof that they are equal.' });
      rows.push({ group: 'Batch-to-batch comparison (one-way ANOVA)', label: 'Share of variation between batches (\u03b7\u00b2 = SSB / SST)', value: showR(mul(div(A.ssb, add(A.ssb, A.ssw)), big(100)), 2) + ' %', exact: null, note: 'Effect size: how much of the total variation is explained by the batch.' });
    } else rows.push({ group: 'Batch-to-batch comparison (one-way ANOVA)', label: 'F statistic', value: 'Not defined', exact: null, note: 'There is no within-batch variation to compare with.' });
    /* variance components */
    var n0 = div(sub(big(N), div(big(per.reduce(function (a, b) { return a + b.n * b.n; }, 0)), big(N))), big(k - 1)), within = A.msw, between = sub(A.msb, A.msw); between = div(between, n0); var neg = sgn(between) < 0; if (neg) between = ZERO;
    var total = add(within, between); comp = { within: within, between: between, total: total, neg: neg };
    var GP = 'Process variation (variance components)';
    rows.push({ group: GP, label: 'Within-batch standard deviation', value: showSq(within, false, dp), exact: null, note: 'Pooled: \u221aMSW.' }); rows.push({ group: GP, label: 'Between-batch standard deviation', value: showSq(between, false, dp), exact: null, note: neg ? 'The estimate was negative, so it is shown as 0: no between-batch variation beyond the within-batch scatter.' : 'Estimated from (MSB \u2212 MSW) / n\u2080.' });
    rows.push({ group: GP, label: 'Total standard deviation (within + between)', value: showSq(total, false, dp), exact: null, note: 'Not a capability index. It describes these batches only.' });
    /* Brown-Forsythe */
    var bfGroups = per.map(function (b) { return b.S.xs.map(function (x) { return abs(sub(x, b.S.median)); }); });
    if (N - k >= 1) { bf = anova(bfGroups); if (bf.F) { rows.push({ group: 'Equality of batch variances (Brown\u2013Forsythe)', label: 'Test statistic W', value: showR(bf.F, 4), exact: null, note: 'df = ' + bf.dfb + ', ' + bf.dfw }); rows.push({ group: 'Equality of batch variances (Brown\u2013Forsythe)', label: 'p-value', value: pText(bf.p), exact: null, note: bf.p < alpha ? 'The batches differ in spread.' : 'No evidence that the batch spreads differ.' }); } }
  } else warnings.push('ANOVA needs at least one batch with two or more values.');
  var sds = per.filter(function (b) { return b.sdF !== null && b.sdF > 0; }); if (sds.length >= 2) { var mx = sds.reduce(function (a, b) { return b.sdF > a.sdF ? b : a; }), mn = sds.reduce(function (a, b) { return b.sdF < a.sdF ? b : a; }); rows.push({ group: 'Batch summary', label: 'Largest / smallest batch SD', value: (mx.sdF / mn.sdF).toFixed(3), exact: null, note: mx.name + ' / ' + mn.name }); }
  var out = per.reduce(function (a, b) { return a + b.below + b.above; }, 0);
  if (lo !== null || hi !== null) rows.push({ group: 'Limits', label: 'Values outside the limits (all batches)', value: out + ' of ' + N + ' (' + (100 * out / N).toFixed(1) + ' %)', exact: null, note: 'Observed counts only; no capability or acceptance decision is implied.' });
  steps.push({ title: 'Batch statistics', text: 'For each batch: mean = \u03a3x / n, s = sqrt(\u03a3(x \u2212 mean)\u00b2 / (n \u2212 1)), CV = s / |mean|, interval = mean \u00b1 t \u00d7 s/\u221an. Computed exactly.' });
  steps.push({ title: 'One-way ANOVA', text: 'SSB = \u03a3 n\u1d62 (mean\u1d62 \u2212 grand mean)\u00b2, SSW = \u03a3\u03a3 (x \u2212 mean\u1d62)\u00b2; F = (SSB/(k \u2212 1)) / (SSW/(N \u2212 k)). It tests whether all batch means are equal; it assumes roughly normal data with similar spread.' });
  steps.push({ title: 'Process variation', text: 'Within-batch variance = MSW. Between-batch variance = (MSB \u2212 MSW) / n\u2080 with n\u2080 = (N \u2212 \u03a3n\u1d62\u00b2/N)/(k \u2212 1). They show how much variation comes from batch-to-batch shifts versus scatter inside a batch.' });
  steps.push({ title: 'What this page does not do', text: 'It does not compute Cp, Cpk, Pp or Ppk or draw control charts. Capability needs a demonstrably stable process, defined subgroups and specification limits; a batch comparison cannot establish it.' });
  return { ok: true, kind: 'batches', k: k, N: N, decimals: dp, level: L, alpha: alpha, per: per, rows: rows, steps: steps, warnings: warnings, model: { per: per.map(function (b) { return { name: b.name, y: b.y, mean: b.meanF, lo: b.ciLo, hi: b.ciHi }; }), lo: lo === null ? null : toF(lo), hi: hi === null ? null : toF(hi), grand: gm ? toF(gm) : null }, raw: { A: A, bf: bf, comp: comp, gm: gm } };
}

/* ---------- 3. compare two datasets ---------- */
function compare(opts) {
  opts = opts || {}; var dp = dpOf(opts.decimals), L = lvl(opts.level), method = opts.method === 'pooled' || opts.method === 'paired' ? opts.method : 'welch';
  var ap = parseList(opts.a, 'Dataset A'), bp = parseList(opts.b, 'Dataset B'); if (ap.error) return fail(ap.error); if (bp.error) return fail(bp.error);
  var A = summarize(ap.items), B = summarize(bp.items), rows = [], steps = [], warnings = [];
  function row(g, l, v, e, nt) { rows.push({ group: g, label: l, value: v, exact: e || null, note: nt || '' }); }
  [['Dataset A', A], ['Dataset B', B]].forEach(function (p) { var S = p[1]; row(p[0], 'Count (n)', String(S.n)); row(p[0], 'Mean', showR(S.mean, dp), fracText(S.mean)); row(p[0], 'Sample standard deviation', S.varS ? showSq(S.varS, false, dp) : 'Not defined (needs n \u2265 2)'); row(p[0], 'Median', dataText(S.median, dp)); });
  var pc = (L * 100).toFixed(L * 100 % 1 ? 1 : 0), G = 'Difference in means (A \u2212 B)', res = { ok: true, kind: 'compare', decimals: dp, level: L, method: method, rows: rows, steps: steps, warnings: warnings, raw: { A: A, B: B } };
  if (method === 'paired') {
    if (A.n !== B.n) return fail('Paired analysis needs the same number of readings in A and B (A has ' + A.n + ', B has ' + B.n + '). Each A reading is paired with the B reading in the same position.');
    if (A.n < 2) return fail('Paired analysis needs at least 2 pairs.');
    var D = summarize(A.items.map(function (it, k) { return { r: sub(it.r, B.items[k].r), i: k + 1 }; })), se2 = div(D.varS, big(D.n)), df = D.n - 1;
    row(G, 'Mean difference (mean of the paired differences)', showR(D.mean, dp), fracText(D.mean)); row(G, 'Standard deviation of the differences', showSq(D.varS, false, dp)); row(G, 'Standard error', showSq(se2, false, dp)); row(G, 'Degrees of freedom', String(df));
    var tcr = tInvUpper((1 - L) / 2, df), moe = tcr * Math.sqrt(toF(se2)); row(G, 'Critical t (' + pc + '%)', showF(tcr, 6)); row(G, pc + '% confidence interval: lower', showF(D.meanF - moe, dp)); row(G, pc + '% confidence interval: upper', showF(D.meanF + moe, dp));
    if (sgn(se2) > 0) { var t2 = div(mul(D.mean, D.mean), se2), p = tTwo(Math.sqrt(toF(t2)), df); row(G, 't statistic', showSq(t2, sgn(D.mean) < 0, 4)); row(G, 'p-value (two-sided)', pText(p), null, p < 0.05 ? 'The two sets differ by more than paired scatter explains (at 0.05).' : 'No evidence of a difference (at 0.05). This is not proof that they agree.'); res.raw.t2 = t2; res.raw.p = p; res.raw.df = df; res.raw.diff = D.mean; res.raw.ci = [D.meanF - moe, D.meanF + moe]; } else row(G, 't statistic', 'Not defined (all differences are equal)');
    steps.push({ title: 'Paired t method', text: 'Differences d = A \u2212 B, then a one-sample t interval on the differences: mean(d) \u00b1 t \u00d7 s(d)/\u221an. Use it when each pair is the same item measured twice (before/after, two instruments on the same item).' });
  } else {
    if (A.n < 2 || B.n < 2) return fail('Each dataset needs at least 2 readings for a t method.');
    var diff = sub(A.mean, B.mean), va = div(A.varS, big(A.n)), vb = div(B.varS, big(B.n)), se2u, dfr, dfv;
    if (method === 'welch') { se2u = add(va, vb); dfr = sgn(se2u) > 0 ? div(mul(se2u, se2u), add(div(mul(va, va), big(A.n - 1)), div(mul(vb, vb), big(B.n - 1)))) : null; }
    else { var sp2 = div(add(mul(big(A.n - 1), A.varS), mul(big(B.n - 1), B.varS)), big(A.n + B.n - 2)); se2u = mul(sp2, add(div(ONE, big(A.n)), div(ONE, big(B.n)))); dfr = big(A.n + B.n - 2); row(G, 'Pooled standard deviation', showSq(sp2, false, dp)); }
    row(G, 'Mean difference', showR(diff, dp), fracText(diff)); row(G, 'Standard error of the difference', showSq(se2u, false, dp));
    if (dfr) {
      dfv = toF(dfr); row(G, 'Degrees of freedom' + (method === 'welch' ? ' (Welch\u2013Satterthwaite)' : ''), method === 'welch' ? dfv.toFixed(4) : String(A.n + B.n - 2), method === 'welch' ? fracText(dfr) : null);
      var tcr2 = tInvUpper((1 - L) / 2, dfv), moe2 = tcr2 * Math.sqrt(toF(se2u)); row(G, 'Critical t (' + pc + '%)', showF(tcr2, 6)); row(G, pc + '% confidence interval: lower', showF(toF(diff) - moe2, dp)); row(G, pc + '% confidence interval: upper', showF(toF(diff) + moe2, dp));
      var t2b = div(mul(diff, diff), se2u), pb = tTwo(Math.sqrt(toF(t2b)), dfv); row(G, 't statistic', showSq(t2b, sgn(diff) < 0, 4)); row(G, 'p-value (two-sided)', pText(pb), null, pb < 0.05 ? 'The means differ by more than readings scatter alone explains (at 0.05).' : 'No evidence that the means differ (at 0.05). This is not proof that they are equal.');
      res.raw.t2 = t2b; res.raw.p = pb; res.raw.df = dfv; res.raw.diff = diff; res.raw.ci = [toF(diff) - moe2, toF(diff) + moe2];
    } else { row(G, 't statistic', 'Not defined (no spread in either dataset)'); }
    steps.push({ title: method === 'welch' ? 'Welch t method' : 'Pooled t method', text: method === 'welch' ? 'SE = \u221a(s\u2090\u00b2/n\u2090 + s\u1d66\u00b2/n\u1d66); df by Welch\u2013Satterthwaite. It does not assume equal variances and is the safer default for two independent sets of readings.' : 'Pooled variance s\u209a\u00b2 = ((n\u2090\u22121)s\u2090\u00b2 + (n\u1d66\u22121)s\u1d66\u00b2)/(n\u2090+n\u1d66\u22122), SE = s\u209a\u221a(1/n\u2090 + 1/n\u1d66). Use only when the two variances can reasonably be taken as equal.' });
    var GV = 'Spread comparison'; if (sgn(B.varS) > 0 && sgn(A.varS) > 0) { var Fr = div(A.varS, B.varS), Ff = toF(Fr), pu = fUpper(Ff, A.n - 1, B.n - 1), pF = 2 * Math.min(pu, 1 - pu); row(GV, 'Variance ratio F = s\u2090\u00b2 / s\u1d66\u00b2', showR(Fr, 4), fracText(Fr), 'df = ' + (A.n - 1) + ', ' + (B.n - 1)); row(GV, 'p-value (two-sided F test)', pText(pF), null, 'Sensitive to non-normality; do not use it to choose between Welch and pooled.'); res.raw.F = Fr; res.raw.pF = pF; }
    var sp = sgn(A.varS) > 0 || sgn(B.varS) > 0 ? div(add(mul(big(A.n - 1), A.varS), mul(big(B.n - 1), B.varS)), big(A.n + B.n - 2)) : null;
    if (sp && sgn(sp) > 0) { var d2 = div(mul(diff, diff), sp); row('Effect size', 'Cohen\u2019s d (difference / pooled SD)', showSq(d2, sgn(diff) < 0, 3), null, 'About 0.2 small, 0.5 medium, 0.8 large (rules of thumb); judge against your engineering tolerance, not these labels.'); }
  }
  steps.push({ title: 'How to read the result', text: 'A confidence interval for the difference that excludes 0 means the data show a difference; an interval that includes 0 means the data do not rule out no difference. Whether a difference matters depends on your tolerance and measurement uncertainty, not on the p-value.' });
  return res;
}

/* ---------- SVG charts ---------- */
function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function f2(v) { return isFinite(v) ? v.toFixed(2) : 'NaN'; }
function niceTicks(lo, hi, target) {
  if (!(hi > lo)) { lo -= 0.5; hi += 0.5; } var span = hi - lo, raw = span / Math.max(1, target || 6), mag = Math.pow(10, Math.floor(Math.log10(raw))), nm = raw / mag, step = (nm <= 1 ? 1 : nm <= 2 ? 2 : nm <= 5 ? 5 : 10) * mag;
  var ks = Math.floor(lo / step + 1e-9), ke = Math.ceil(hi / step - 1e-9), ticks = []; for (var i = ks; i <= ke; i++) ticks.push(Number((i * step).toPrecision(15))); return { ticks: ticks, step: step, min: ticks[0], max: ticks[ticks.length - 1] };
}
function fmtTick(v, step) { var d = step >= 1 ? 0 : Math.min(10, Math.ceil(-Math.log10(step) - 1e-9)), s = v.toFixed(d); if (/^-0(\.0*)?$/.test(s)) s = s.slice(1); return s; }
var LIGHT = { bg: '#ffffff', fg: '#0f2a4a', mut: '#51627a', grid: '#d5deea', bar: '#2f6fb3', accent: '#d95f02', second: '#1b7a4b', bad: '#b3261e' };
var DARK = { bg: '#142238', fg: '#e6edf8', mut: '#9fb2cc', grid: '#2a3f5f', bar: '#6fa8ff', accent: '#ffa24a', second: '#5fd39a', bad: '#ff8a80' };
function frame(o, theme, xdom, ydom, xcat) {
  var W = 720, H = 400, M = { l: 72, r: 24, t: 46, b: 62 }, PW = W - M.l - M.r, PH = H - M.t - M.b, parts = [], xt = xcat ? null : niceTicks(xdom[0], xdom[1], 8), yt = niceTicks(ydom[0], ydom[1], 6);
  var X0 = xcat ? xdom[0] : xt.min, X1 = xcat ? xdom[1] : xt.max, Y0 = yt.min, Y1 = yt.max, sx = function (v) { return M.l + (v - X0) / (X1 - X0 || 1) * PW; }, sy = function (v) { return M.t + PH - (v - Y0) / (Y1 - Y0 || 1) * PH; };
  function T(x, y, s, a) { a = a || {}; parts.push('<text x="' + f2(x) + '" y="' + f2(y) + '" fill="' + (a.fill || theme.fg) + '" font-size="' + (a.size || 12) + '" text-anchor="' + (a.anchor || 'middle') + '"' + (a.weight ? ' font-weight="' + a.weight + '"' : '') + (a.rot ? ' transform="rotate(' + a.rot + ' ' + f2(x) + ' ' + f2(y) + ')"' : '') + '>' + esc(s) + '</text>'); }
  function L(x1, y1, x2, y2, c, w, d) { parts.push('<line x1="' + f2(x1) + '" y1="' + f2(y1) + '" x2="' + f2(x2) + '" y2="' + f2(y2) + '" stroke="' + c + '" stroke-width="' + (w || 1) + '"' + (d ? ' stroke-dasharray="' + d + '"' : '') + '/>'); }
  parts.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="' + theme.bg + '"/>'); T(W / 2, 26, o.title, { size: 16, weight: 700 });
  yt.ticks.forEach(function (v) { var y = sy(v); L(M.l, y, M.l + PW, y, theme.grid, 1); T(M.l - 8, y + 4, fmtTick(v, yt.step), { anchor: 'end', size: 11, fill: theme.mut }); });
  if (xt) xt.ticks.forEach(function (v) { var x = sx(v); L(x, M.t + PH, x, M.t + PH + 5, theme.mut, 1); T(x, M.t + PH + 19, fmtTick(v, xt.step), { size: 11, fill: theme.mut }); });
  L(M.l, M.t + PH, M.l + PW, M.t + PH, theme.fg, 1.2); L(M.l, M.t, M.l, M.t + PH, theme.fg, 1.2); T(M.l + PW / 2, H - 12, o.xLabel, { size: 13 }); T(18, M.t + PH / 2, o.yLabel, { size: 13, rot: -90 });
  parts.push('<defs><clipPath id="pa"><rect x="' + M.l + '" y="' + M.t + '" width="' + PW + '" height="' + PH + '"/></clipPath></defs>');
  return { W: W, H: H, M: M, PW: PW, PH: PH, parts: parts, sx: sx, sy: sy, T: T, L: L, Y0: Y0, Y1: Y1 };
}
function finish(F, title, desc) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + F.W + ' ' + F.H + '" width="' + F.W + '" height="' + F.H + '" role="img" aria-labelledby="ct cd" font-family="system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif"><title id="ct">' + esc(title) + '</title><desc id="cd">' + esc(desc) + '</desc>' + F.parts.join('') + '</svg>'; }
function legendBox(F, theme, items) { var lx = F.M.l + F.PW - 8, w = Math.max.apply(null, items.map(function (g) { return g.t.length; })) * 6.4 + 34, ly = F.M.t + 8; F.parts.push('<rect x="' + f2(lx - w) + '" y="' + f2(ly - 6) + '" width="' + f2(w) + '" height="' + (items.length * 18 + 4) + '" fill="' + theme.bg + '" fill-opacity="0.88" stroke="' + theme.grid + '"/>'); items.forEach(function (g, i) { var y = ly + 8 + i * 18; if (g.dot) F.parts.push('<circle cx="' + f2(lx - w + 14) + '" cy="' + f2(y - 4) + '" r="5" fill="' + g.c + '"/>'); else F.L(lx - w + 4, y - 4, lx - w + 24, y - 4, g.c, 2.5, g.d); F.T(lx - w + 30, y, g.t, { size: 11, anchor: 'start' }); }); }
function chartReadings(res, theme, o) {
  theme = theme || LIGHT; o = o || {}; var m = res.model, n = m.n, ys = m.y.slice(), extra = [m.mean]; if (m.lo != null) extra.push(m.lo); if (m.hi != null) extra.push(m.hi); if (m.ref != null) extra.push(m.ref); if (m.ci) extra.push(m.ci[0], m.ci[1]);
  var lo = Math.min.apply(null, ys.concat(extra)), hi = Math.max.apply(null, ys.concat(extra)), pad = (hi - lo) * 0.08 || 0.5, F = frame({ title: o.title || 'Readings in order', xLabel: o.xLabel || 'Reading number', yLabel: o.yLabel || 'Reading' }, theme, [0.5, n + 0.5], [lo - pad, hi + pad]), leg = [];
  F.parts.push('<g clip-path="url(#pa)">');
  if (m.ci) { F.parts.push('<rect x="' + F.M.l + '" y="' + f2(F.sy(m.ci[1])) + '" width="' + F.PW + '" height="' + f2(Math.max(0, F.sy(m.ci[0]) - F.sy(m.ci[1]))) + '" fill="' + theme.bar + '" fill-opacity="0.15"/>'); leg.push({ c: theme.bar, t: (res.level * 100) + '% CI of the mean', d: '' }); }
  F.L(F.M.l, F.sy(m.mean), F.M.l + F.PW, F.sy(m.mean), theme.accent, 2, '6 4'); leg.push({ c: theme.accent, d: '6 4', t: 'Mean' });
  if (m.ref != null) { F.L(F.M.l, F.sy(m.ref), F.M.l + F.PW, F.sy(m.ref), theme.second, 2, '2 3'); leg.push({ c: theme.second, d: '2 3', t: 'Reference' }); }
  if (m.lo != null) { F.L(F.M.l, F.sy(m.lo), F.M.l + F.PW, F.sy(m.lo), theme.bad, 2, '8 4'); } if (m.hi != null) F.L(F.M.l, F.sy(m.hi), F.M.l + F.PW, F.sy(m.hi), theme.bad, 2, '8 4'); if (m.lo != null || m.hi != null) leg.push({ c: theme.bad, d: '8 4', t: 'Limits' });
  F.parts.push('<polyline fill="none" stroke="' + theme.bar + '" stroke-width="1.5" stroke-opacity="0.6" points="' + ys.map(function (y, i) { return f2(F.sx(i + 1)) + ',' + f2(F.sy(y)); }).join(' ') + '"/>');
  var flagged = {}; (m.iqrOut || []).forEach(function (p) { flagged[p] = 1; }); if (m.grubbs) flagged[m.grubbs] = 1;
  ys.forEach(function (y, i) { var f = flagged[i + 1]; F.parts.push('<circle cx="' + f2(F.sx(i + 1)) + '" cy="' + f2(F.sy(y)) + '" r="' + (f ? 6 : 4) + '" fill="' + (f ? theme.accent : theme.bar) + '" stroke="' + theme.bg + '"><title>Reading ' + (i + 1) + ': ' + esc(Number(y.toPrecision(8))) + '</title></circle>'); });
  F.parts.push('</g>'); if (Object.keys(flagged).length) leg.push({ c: theme.accent, dot: true, t: 'Flagged reading' }); legendBox(F, theme, leg);
  return finish(F, o.title || 'Readings in order', 'Run chart of ' + n + ' readings with the mean' + (m.ci ? ', its confidence interval' : '') + (m.lo != null || m.hi != null ? ' and limits' : '') + '.');
}
function chartBatches(res, theme, o) {
  theme = theme || LIGHT; o = o || {}; var per = res.model.per, k = per.length, all = []; per.forEach(function (b) { all = all.concat(b.y); if (b.lo != null) all.push(b.lo, b.hi); }); if (res.model.lo != null) all.push(res.model.lo); if (res.model.hi != null) all.push(res.model.hi);
  var lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = (hi - lo) * 0.08 || 0.5, F = frame({ title: o.title || 'Batch comparison', xLabel: o.xLabel || 'Batch', yLabel: o.yLabel || 'Value' }, theme, [0.5, k + 0.5], [lo - pad, hi + pad], true), leg = [];
  F.parts.push('<g clip-path="url(#pa)">');
  if (res.model.lo != null) F.L(F.M.l, F.sy(res.model.lo), F.M.l + F.PW, F.sy(res.model.lo), theme.bad, 2, '8 4'); if (res.model.hi != null) F.L(F.M.l, F.sy(res.model.hi), F.M.l + F.PW, F.sy(res.model.hi), theme.bad, 2, '8 4'); if (res.model.lo != null || res.model.hi != null) leg.push({ c: theme.bad, d: '8 4', t: 'Limits' });
  if (res.model.grand != null) { F.L(F.M.l, F.sy(res.model.grand), F.M.l + F.PW, F.sy(res.model.grand), theme.second, 1.5, '2 3'); leg.push({ c: theme.second, d: '2 3', t: 'Grand mean' }); }
  per.forEach(function (b, i) { var cx = F.sx(i + 1), counts = {};
    b.y.forEach(function (y, j) { var key = y.toPrecision(10), c = counts[key] || 0; counts[key] = c + 1; var off = (c % 2 ? 1 : -1) * Math.ceil(c / 2) * 7; F.parts.push('<circle cx="' + f2(cx + off + (b.lo != null ? 0 : 0)) + '" cy="' + f2(F.sy(y)) + '" r="3.5" fill="' + theme.bar + '" fill-opacity="0.65"/>'); });
    if (b.lo != null) { var x2 = cx + 30; F.L(x2, F.sy(b.lo), x2, F.sy(b.hi), theme.accent, 2); F.L(x2 - 5, F.sy(b.lo), x2 + 5, F.sy(b.lo), theme.accent, 2); F.L(x2 - 5, F.sy(b.hi), x2 + 5, F.sy(b.hi), theme.accent, 2); }
    var my = F.sy(b.mean), mx = cx + (b.lo != null ? 30 : 0); F.parts.push('<polygon points="' + f2(mx) + ',' + f2(my - 7) + ' ' + f2(mx + 7) + ',' + f2(my) + ' ' + f2(mx) + ',' + f2(my + 7) + ' ' + f2(mx - 7) + ',' + f2(my) + '" fill="' + theme.accent + '" stroke="' + theme.bg + '"><title>' + esc(b.name) + ' mean ' + esc(Number(b.mean.toPrecision(8))) + '</title></polygon>'); });
  F.parts.push('</g>'); per.forEach(function (b, i) { F.T(F.sx(i + 1), F.M.t + F.PH + 19, b.name.length > 14 ? b.name.slice(0, 13) + '\u2026' : b.name, { size: 11, fill: theme.mut }); });
  leg.push({ c: theme.accent, dot: true, t: 'Mean with ' + (res.level * 100) + '% CI' }); leg.push({ c: theme.bar, dot: true, t: 'Individual values' }); legendBox(F, theme, leg);
  return finish(F, o.title || 'Batch comparison', 'Individual values, batch means with confidence intervals' + (res.model.lo != null || res.model.hi != null ? ' and limits' : '') + ' for ' + k + ' batches.');
}
return { VERSION: VERSION, MAXN: MAXN, LIGHT: LIGHT, DARK: DARK, readings: readings, batches: batches, compare: compare, chartReadings: chartReadings, chartBatches: chartBatches, parseBatches: parseBatches, dist: { tTwo: tTwo, tInvUpper: tInvUpper, fUpper: fUpper, chi2Cdf: chi2Cdf, chi2Inv: chi2Inv, ibeta: ibeta, lgamma: lgamma }, esc: esc, niceTicks: niceTicks };
}));
