/* Elecmetric Sample Size Engine (Sample Size & Statistical Power platform, Mode 01: Sample Size for Proportions).
   One shared engine for every sample-size page. No dependency on other Elecmetric code.
   Critical values come from an inverse normal function that is refined to about 1e-15 (not from a lookup table of rounded values).
   API:  SS.parseNum(text)                 -> number | NaN   (accepts 1,234  5%  0.05  1e3)
         SS.zFromConfidence(clPercent)     -> two-sided critical z value
         SS.normCdf(x), SS.normQuantile(p) -> standard normal CDF / inverse CDF
         SS.solveProportion(inputs)        -> { ok, error?, field?, n, n0, z, steps, warnings, ... }
         SS.moeProportion(n, p, z, N)      -> margin of error (decimal) for a sample of n, with optional finite population correction
         SS.curveProportion(inputs, E[])   -> sample size for each margin of error in E (percentage points)
         SS.fmt(x, dec)                    -> display string                                                                 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(); else root.SS = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var SQRT2 = Math.SQRT2, SQRTPI = Math.sqrt(Math.PI);
  var CL_MIN = 50, CL_MAX = 99.999, E_MIN_PP = 0.0001, N_MAX = 1e12;

  /* ---------- normal distribution ---------- */
  /* erf by the all-positive series  erf(x) = 2/sqrt(pi) * exp(-x^2) * sum 2^n x^(2n+1) / (1*3*5*...*(2n+1)),  stable for |x| <= 3 */
  function erfSeries(x) {
    var term = x, sum = x, n = 0, x2 = x * x;
    while (Math.abs(term) > 1e-18 * Math.abs(sum) && n < 400) { n++; term *= 2 * x2 / (2 * n + 1); sum += term; }
    return 2 / SQRTPI * Math.exp(-x2) * sum;
  }
  /* erfc for x >= 2.5 by the continued fraction  erfc(x) = exp(-x^2)/sqrt(pi) * 1/(x + (1/2)/(x + 1/(x + (3/2)/(x + ...)))) */
  function erfcCF(x) {
    var f = x, k;
    for (k = 80; k >= 1; k--) f = x + (k / 2) / f;
    return Math.exp(-x * x) / SQRTPI / f;
  }
  function erfc(x) {
    if (x < 0) return 2 - erfc(-x);
    if (x < 2.5) return 1 - erfSeries(x);
    return erfcCF(x);
  }
  function normCdf(x) { return 0.5 * erfc(-x / SQRT2); }
  function normPdf(x) { return Math.exp(-0.5 * x * x) / Math.sqrt(2 * Math.PI); }

  /* Acklam's rational approximation, then Halley refinement against the accurate CDF. p must be in (0,1); small p is handled in the lower tail. */
  function normQuantile(p) {
    if (!(p > 0 && p < 1)) return NaN;
    var a = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
    var b = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
    var c = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
    var d = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
    var pl = 0.02425, x, q, r, i;
    if (p < pl) { q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else if (p > 1 - pl) { q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
    else { q = p - 0.5; r = q * q; x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
    for (i = 0; i < 3; i++) {
      var e = normCdf(x) - p, u = e / normPdf(x);
      x = x - u / (1 + x * u / 2);
    }
    return x;
  }
  /* Two-sided critical value for a confidence level given in percent. Uses the upper-tail probability (100 - CL)/200 directly, so a 99.9% level loses no precision. */
  function zFromConfidence(clPercent) {
    var tail = (100 - clPercent) / 200;
    return -normQuantile(tail);
  }

  /* ---------- parsing and formatting ---------- */
  function parseNum(s) {
    if (typeof s === 'number') return isFinite(s) ? s : NaN;
    if (s === null || s === undefined) return NaN;
    var t = String(s).trim().replace(/%$/, '').trim();
    if (t === '') return NaN;
    if (/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
    if (!/^[+-]?(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?$/.test(t)) return NaN;
    var v = Number(t); return isFinite(v) ? v : NaN;
  }
  function fmt(x, dec) {
    if (x === null || x === undefined || !isFinite(x)) return '\u2014';
    if (dec === undefined || dec === 'auto') dec = 2;
    var ax = Math.abs(x);
    if (ax >= 1e15) return x.toExponential(4);
    if (ax > 0 && ax < Math.pow(10, -dec)) return x.toPrecision(3);
    return x.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  }
  function fmtInt(x) { return isFinite(x) ? x.toLocaleString('en-US', { maximumFractionDigits: 0 }) : '\u2014'; }
  /* round a required sample size UP; the small tolerance only protects exact integers from floating-point noise (e.g. 100.00000000000001) */
  function ceilN(x) { return Math.ceil(x - 1e-9); }

  /* ---------- Mode 01: sample size for a population proportion ---------- */
  /* inputs: { cl: percent, moe: number, moeType: 'abs' (percentage points) | 'rel' (percent of p), p: percent, N: '' or population size, zMode: 'exact' | 'round3' } */
  function bad(field, msg) { return { ok: false, field: field, error: msg }; }
  function readCommon(inp) {
    var cl = parseNum(inp.cl);
    if (isNaN(cl)) return bad('cl', 'Confidence level must be a number, for example 95.');
    if (cl < CL_MIN || cl > CL_MAX) return bad('cl', 'Confidence level must be between ' + CL_MIN + '% and ' + CL_MAX + '%.');
    var z = zFromConfidence(cl); if (inp.zMode === 'round3') z = Math.round(z * 1000) / 1000;
    var Nraw = inp.N === undefined || inp.N === null ? '' : String(inp.N).trim(), N = null;
    if (Nraw !== '' && !/^(unlimited|infinite|inf|none|n\/a)$/i.test(Nraw)) {
      N = parseNum(Nraw);
      if (isNaN(N)) return bad('N', 'Population size must be a whole number, or leave it blank for an unlimited population.');
      if (N <= 0) return bad('N', 'Population size must be greater than zero. Leave it blank for an unlimited population.');
      if (Math.floor(N) !== N) return bad('N', 'Population size must be a whole number of people or items.');
      if (N > N_MAX) return bad('N', 'Population size is too large to be meaningful here. Leave it blank for an unlimited population.');
    }
    return { cl: cl, z: z, N: N };
  }
  function solveProportion(inp) {
    var c = readCommon(inp); if (c.ok === false) return c;
    var p100 = parseNum(inp.p);
    if (isNaN(p100)) return bad('p', 'Expected proportion must be a number between 0 and 100, for example 50.');
    if (p100 <= 0 || p100 >= 100) return bad('p', 'Expected proportion must be greater than 0% and less than 100%. At 0% or 100% the normal-approximation formula gives a sample size of zero. Use 50% if you have no estimate.');
    var moeIn = parseNum(inp.moe), type = inp.moeType === 'rel' ? 'rel' : 'abs';
    if (isNaN(moeIn)) return bad('moe', 'Margin of error must be a number, for example 5.');
    if (moeIn <= 0) return bad('moe', 'Margin of error must be greater than zero. A margin of zero would need the whole population.');
    var p = p100 / 100, q = 1 - p, E;
    if (type === 'rel') {
      if (moeIn > 100) return bad('moe', 'A relative margin of error cannot exceed 100% of the proportion.');
      E = moeIn / 100 * p;
    } else {
      if (moeIn >= 100) return bad('moe', 'Margin of error must be less than 100 percentage points.');
      E = moeIn / 100;
    }
    if (E * 100 < E_MIN_PP) return bad('moe', 'Margin of error is below ' + E_MIN_PP + ' percentage points, which would need an impractical sample.');
    var z = c.z, N = c.N, n0 = z * z * p * q / (E * E), nAdj = n0, fpc = 1, fpcApplied = false;
    if (N !== null) { nAdj = n0 / (1 + (n0 - 1) / N); fpc = nAdj / n0; fpcApplied = true; }
    var n = ceilN(nAdj); if (n < 1) n = 1;
    var achieved = moeProportion(n, p, z, N), warnings = [], f4 = function (x) { return fmt(x, 4); };
    var nConservative = null;
    if (type === 'abs') { var n50 = z * z * 0.25 / (E * E); if (N !== null) n50 = n50 / (1 + (n50 - 1) / N); nConservative = ceilN(n50); }
    if (p - E < 0 || p + E > 1) warnings.push('The interval p \u00b1 margin runs past 0% or 100% (' + fmt((p - E) * 100, 2) + '% to ' + fmt((p + E) * 100, 2) + '%). The margin is large compared with the expected proportion, so check that this is the precision you need.');
    if (n * p < 10 || n * q < 10) warnings.push('The normal approximation is weak when n\u00d7p or n\u00d7(1\u2212p) is below 10 (here ' + fmt(n * p, 1) + ' and ' + fmt(n * q, 1) + '). For rare or very common outcomes use an exact or Wilson-type method and treat this size as a lower estimate.');
    if (N !== null && n / N > 0.5) warnings.push('The sample is more than half of the population (' + fmt(n / N * 100, 1) + '%). Consider a full census.');
    if (type === 'abs' && p100 !== 50 && nConservative > n) warnings.push('If your estimate of the proportion is uncertain, 50% is the safe choice and needs ' + fmtInt(nConservative) + ' instead of ' + fmtInt(n) + '.');
    var steps = [];
    steps.push('Confidence level ' + fmt(c.cl, c.cl % 1 ? 3 : 0).replace(/0+$/, '').replace(/\.$/, '') + '%, so \u03b1 = ' + f4(1 - c.cl / 100) + ' and the two-sided critical value is z = ' + f4(z) + (inp.zMode === 'round3' ? ' (rounded to 3 decimals)' : '') + '.');
    steps.push('Expected proportion p = ' + f4(p) + ', so p(1 \u2212 p) = ' + f4(p * q) + '.');
    steps.push(type === 'rel' ? 'Relative margin ' + fmt(moeIn, 4).replace(/0+$/, '').replace(/\.$/, '') + '% of p gives E = ' + f4(moeIn / 100) + ' \u00d7 ' + f4(p) + ' = ' + f4(E) + ' (' + fmt(E * 100, 4) + ' percentage points).' : 'Margin of error E = ' + fmt(moeIn, 4).replace(/0+$/, '').replace(/\.$/, '') + ' percentage points = ' + f4(E) + ' as a decimal.');
    steps.push('Initial sample size n\u2080 = z\u00b2 p(1 \u2212 p) / E\u00b2 = ' + f4(z * z) + ' \u00d7 ' + f4(p * q) + ' / ' + f4(E * E).replace(/^0\.0000$/, '(very small)') + ' = ' + fmt(n0, 4) + '.');
    if (fpcApplied) steps.push('Finite population correction with N = ' + fmtInt(N) + ': n = n\u2080 / (1 + (n\u2080 \u2212 1) / N) = ' + fmt(n0, 4) + ' / (1 + ' + fmt(n0 - 1, 4) + ' / ' + fmtInt(N) + ') = ' + fmt(nAdj, 4) + '.');
    else steps.push('No population size entered, so the population is treated as unlimited and no finite population correction is applied.');
    steps.push('Round up (never to the nearest whole number): ' + fmt(nAdj, 4) + ' \u2192 ' + fmtInt(n) + ' completed observations.');
    steps.push('Check: with n = ' + fmtInt(n) + ' the margin of error is z\u221a(p(1 \u2212 p)/n)' + (fpcApplied ? '\u221a((N \u2212 n)/(N \u2212 1))' : '') + ' = ' + fmt(achieved * 100, 3) + ' percentage points.');
    return { ok: true, mode: 'proportion', cl: c.cl, z: z, zMode: inp.zMode === 'round3' ? 'round3' : 'exact', alpha: 1 - c.cl / 100, p: p, q: q, moeInput: moeIn, moeType: type, E: E, N: N, n0: n0, nAdj: nAdj, n: n, fpcApplied: fpcApplied, fpc: fpc,
      saved: ceilN(n0) - n, achieved: achieved, nConservative: nConservative, fractionSampled: N !== null ? n / N : null, warnings: warnings, steps: steps };
  }
  /* margin of error (decimal) for a proportion with sample size n, using the normal approximation; N optional (finite population correction sqrt((N-n)/(N-1))) */
  function moeProportion(n, p, z, N) {
    var se = Math.sqrt(p * (1 - p) / n);
    if (N !== null && N !== undefined && N > 1) se *= Math.sqrt(Math.max(0, (N - n) / (N - 1)));
    else if (N === 1) se = 0;
    return z * se;
  }
  /* sample size at each margin of error (percentage points) for the chart and tables; shares the formula above */
  function curveProportion(inp, Elist) {
    var c = readCommon(inp); if (c.ok === false) return [];
    var p = parseNum(inp.p) / 100; if (!(p > 0 && p < 1)) return [];
    return Elist.map(function (e) {
      var E = e / 100, n0 = c.z * c.z * p * (1 - p) / (E * E), n = n0;
      if (c.N !== null) n = n0 / (1 + (n0 - 1) / c.N);
      return { e: e, n: ceilN(n) };
    });
  }

  /* ---------- Student's t (needed for means with an estimated standard deviation) ---------- */
  function lgamma(x) {
    var c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5], y = x, tmp = x + 5.5, ser = 1.000000000190015, j;
    tmp -= (x + 0.5) * Math.log(tmp); for (j = 0; j < 6; j++) ser += c[j] / ++y;
    return -tmp + Math.log(2.5066282746310005 * ser / x);
  }
  function betacf(a, b, x) {
    var qab = a + b, qap = a + 1, qam = a - 1, c = 1, d = 1 - qab * x / qap, m, aa, del, h, FP = 1e-300;
    if (Math.abs(d) < FP) d = FP; d = 1 / d; h = d;
    for (m = 1; m <= 500; m++) {
      var m2 = 2 * m; aa = m * (b - m) * x / ((qam + m2) * (a + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; h *= d * c;
      aa = -(a + m) * (qab + m) * x / ((a + m2) * (qap + m2)); d = 1 + aa * d; if (Math.abs(d) < FP) d = FP; c = 1 + aa / c; if (Math.abs(c) < FP) c = FP; d = 1 / d; del = d * c; h *= del;
      if (Math.abs(del - 1) < 1e-16) break;
    }
    return h;
  }
  function incBeta(a, b, x) {
    if (x <= 0) return 0; if (x >= 1) return 1;
    var bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
    return x < (a + 1) / (a + b + 2) ? bt * betacf(a, b, x) / a : 1 - bt * betacf(b, a, 1 - x) / b;
  }
  /* upper-tail probability P(T > t) for t >= 0 and df degrees of freedom */
  function tUpper(t, df) { return 0.5 * incBeta(df / 2, 0.5, df / (df + t * t)); }
  /* two-sided critical value: the t with P(|T| > t) = 1 - CL */
  function tCritical(clPercent, df) {
    var tail = (100 - clPercent) / 200, lo = 0, hi = Math.max(10, zFromConfidence(clPercent) * 4), i;
    while (tUpper(hi, df) > tail && hi < 1e12) hi *= 2;
    for (i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (tUpper(mid, df) > tail) lo = mid; else hi = mid; if (hi - lo < 1e-14 * hi) break; }
    return (lo + hi) / 2;
  }

  /* ---------- Mode 02: sample size for a population mean ---------- */
  /* inputs: { cl, sd, moe, moeType: 'abs' | 'rel', mean (needed for rel), method: 'z' | 't', N, zMode, unit } */
  function solveMean(inp) {
    var c = readCommon(inp); if (c.ok === false) return c;
    var sd = parseNum(inp.sd), moeIn = parseNum(inp.moe), type = inp.moeType === 'rel' ? 'rel' : 'abs', method = inp.method === 't' ? 't' : 'z', unit = inp.unit ? String(inp.unit).trim().slice(0, 12) : '';
    if (isNaN(sd)) return bad('sd', 'Standard deviation must be a number.');
    if (sd <= 0) return bad('sd', 'Standard deviation must be greater than zero.');
    if (isNaN(moeIn)) return bad('moe', 'Margin of error must be a number.');
    if (moeIn <= 0) return bad('moe', 'Margin of error must be greater than zero.');
    var E = moeIn, mean = null;
    if (type === 'rel') {
      mean = parseNum(inp.mean);
      if (isNaN(mean) || mean === 0) return bad('mean', 'Enter the expected mean (not zero) to use a relative margin of error.');
      if (moeIn > 100) return bad('moe', 'A relative margin of error cannot exceed 100% of the mean.');
      E = moeIn / 100 * Math.abs(mean);
    }
    if (sd / E > 1e6) return bad('moe', 'Margin of error is far too small compared with the standard deviation, so the sample would be impractical.');
    var z = c.z, N = c.N, warnings = [], steps = [], f4 = function (x) { return fmt(x, 4); }, u = unit ? ' ' + unit : '';
    var n0z = Math.pow(z * sd / E, 2), nz = n0z; if (N !== null) nz = n0z / (1 + (n0z - 1) / N);
    var nZ = Math.max(2, ceilN(nz)), n0 = n0z, nAdj = nz, n = nZ, tUsed = null, iters = 0, df = null;
    steps.push('Confidence level ' + clean(c.cl) + '%, so \u03b1 = ' + f4(1 - c.cl / 100) + ' and the two-sided z = ' + f4(z) + (inp.zMode === 'round3' ? ' (rounded to 3 decimals)' : '') + '.');
    steps.push('Standard deviation \u03c3 = ' + f4(sd) + u + (method === 't' ? ' (estimated from data, so the t distribution is used)' : ' (treated as known)') + '. ' + (type === 'rel' ? 'Relative margin ' + clean(moeIn, 4) + '% of the mean ' + f4(mean) + u + ' gives E = ' + f4(E) + u + '.' : 'Margin of error E = ' + f4(E) + u + '.'));
    steps.push('Normal-based size n\u2080 = (z \u03c3 / E)\u00b2 = (' + f4(z) + ' \u00d7 ' + f4(sd) + ' / ' + f4(E) + ')\u00b2 = ' + fmt(n0z, 4) + '.');
    if (N !== null) steps.push('Finite population correction with N = ' + fmtInt(N) + ': n = n\u2080 / (1 + (n\u2080 \u2212 1) / N) = ' + fmt(nz, 4) + '.');
    if (method === 't') {
      var k = nZ, prev = [], tv, nn, history = [];
      for (iters = 1; iters <= 100; iters++) {
        df = Math.max(1, k - 1); tv = tCritical(c.cl, df); var n0t = Math.pow(tv * sd / E, 2), nt = N !== null ? n0t / (1 + (n0t - 1) / N) : n0t; nn = Math.max(2, ceilN(nt));
        history.push({ n: k, df: df, t: tv, next: nn, n0: n0t, adj: nt });
        if (nn === k) break; if (prev.indexOf(nn) >= 0) { nn = Math.max(nn, k); history.push({ n: nn, settle: true }); k = nn; break; } prev.push(k); k = nn;
      }
      var last = history.filter(function (h) { return !h.settle; }).pop(); n = k; tUsed = last.t; df = Math.max(1, n - 1);
      n0 = last.n0; nAdj = last.adj; tUsed = tCritical(c.cl, df);
      steps.push('Because \u03c3 is estimated, the critical value depends on n. Iterate n = ceil((t\u2099\u208b\u2081 \u03c3 / E)\u00b2) starting from the z-based size ' + fmtInt(nZ) + ': ' + history.filter(function (h) { return !h.settle; }).map(function (h) { return 'n = ' + fmtInt(h.n) + ' (df ' + fmtInt(h.df) + ', t = ' + fmt(h.t, 4) + ') \u2192 ' + fmtInt(h.next); }).join('; ') + '.');
      steps.push('Settled at n = ' + fmtInt(n) + ' with t = ' + fmt(tUsed, 4) + ' on ' + fmtInt(df) + ' degrees of freedom.');
    }
    var crit = method === 't' ? tUsed : z;
    var achieved = crit * sd / Math.sqrt(n); if (N !== null && N > 1) achieved *= Math.sqrt(Math.max(0, (N - n) / (N - 1)));
    steps.push('Round up (never to the nearest whole number): ' + fmtInt(n) + ' completed measurements.');
    steps.push('Check: margin of error at n = ' + fmtInt(n) + ' is ' + (method === 't' ? 't' : 'z') + ' \u03c3 / \u221an' + (N !== null ? ' \u00d7 \u221a((N \u2212 n)/(N \u2212 1))' : '') + ' = ' + fmt(achieved, 4) + u + '.');
    if (method === 'z' && n < 30) warnings.push('With fewer than about 30 observations the normal (z) result can be too small when \u03c3 is estimated. Switch to the t-based method, which gives ' + fmtInt(solveMean(Object.assign({}, inp, { method: 't' })).n || n) + '.');
    if (N !== null && n / N > 0.5) warnings.push('The sample is more than half of the population (' + fmt(n / N * 100, 1) + '%). Consider measuring every item.');
    warnings.push('If the standard deviation comes from a small pilot, treat it as uncertain: the true value may be larger, which would need more measurements. The result assumes independent, roughly normal measurements.');
    return { ok: true, mode: 'mean', method: method, cl: c.cl, z: z, zMode: inp.zMode === 'round3' ? 'round3' : 'exact', sd: sd, E: E, moeIn: moeIn, moeType: type, mean: mean, unit: unit, N: N, n0: n0, nAdj: nAdj, nZ: nZ, n: n, df: df, t: tUsed, iterations: iters, fpcApplied: N !== null,
      achieved: achieved, fractionSampled: N !== null ? n / N : null, warnings: warnings, steps: steps };
  }
  function clean(x, d) { return parseFloat(Number(x).toFixed(d === undefined ? 6 : d)).toString(); }
  function curveMean(inp, Elist) {
    var c = readCommon(inp); if (c.ok === false) return []; var sd = parseNum(inp.sd); if (!(sd > 0)) return [];
    return Elist.map(function (e) { var n0 = Math.pow(c.z * sd / e, 2), n = c.N !== null ? n0 / (1 + (n0 - 1) / c.N) : n0; return { e: e, n: Math.max(2, ceilN(n)) }; });
  }

  /* ---------- Mode 03: margin of error and confidence interval from an existing sample ---------- */
  function betaQuantile(q, a, b) {
    if (q <= 0) return 0; if (q >= 1) return 1; var lo = 0, hi = 1, i;
    for (i = 0; i < 200; i++) { var mid = (lo + hi) / 2; if (incBeta(a, b, mid) < q) lo = mid; else hi = mid; if (hi - lo < 1e-15) break; }
    return (lo + hi) / 2;
  }
  function clip01(x) { return Math.min(1, Math.max(0, x)); }
  /* intervals for a proportion with x successes in n (x may be fractional when the user typed a percentage), already scaled to the effective n when a finite population is used */
  function propIntervals(x, n, z, alpha) {
    var p = x / n, q = 1 - p, z2 = z * z, out = {}, h, d, c;
    h = z * Math.sqrt(p * q / n); out.wald = { name: 'Wald (normal approximation)', lo: clip01(p - h), hi: clip01(p + h), raw: [p - h, p + h] };
    d = 1 + z2 / n; c = (p + z2 / (2 * n)) / d; h = z * Math.sqrt(p * q / n + z2 / (4 * n * n)) / d; out.wilson = { name: 'Wilson score', lo: clip01(c - h), hi: clip01(c + h) };
    var nt = n + z2, pt = (x + z2 / 2) / nt; h = z * Math.sqrt(pt * (1 - pt) / nt); out.ac = { name: 'Agresti-Coull', lo: clip01(pt - h), hi: clip01(pt + h) };
    out.cp = { name: 'Clopper-Pearson (exact)', lo: x <= 0 ? 0 : betaQuantile(alpha / 2, x, n - x + 1), hi: x >= n ? 1 : betaQuantile(1 - alpha / 2, x + 1, n - x) };
    return out;
  }
  function readSample(inp, minN) {
    var c = readCommon(inp); if (c.ok === false) return c;
    var n = parseNum(inp.n);
    if (isNaN(n)) return bad('n', 'Sample size must be a whole number.');
    if (n < minN || Math.floor(n) !== n) return bad('n', 'Sample size must be a whole number of at least ' + minN + '.');
    if (c.N !== null && c.N < n) return bad('N', 'Population size cannot be smaller than the sample size.');
    c.n = n; return c;
  }
  function solveMoeProportion(inp) {
    var c = readSample(inp, 1); if (c.ok === false) return c;
    var n = c.n, x, p, src = inp.input === 'count' ? 'count' : 'percent';
    if (src === 'count') {
      x = parseNum(inp.x); if (isNaN(x)) return bad('x', 'Number of successes must be a whole number.');
      if (x < 0 || x > n || Math.floor(x) !== x) return bad('x', 'Number of successes must be a whole number from 0 to the sample size.'); p = x / n;
    } else {
      var p100 = parseNum(inp.p); if (isNaN(p100)) return bad('p', 'Sample proportion must be a number from 0 to 100.');
      if (p100 < 0 || p100 > 100) return bad('p', 'Sample proportion must be between 0% and 100%.'); p = p100 / 100; x = p * n;
    }
    var N = c.N, alpha = 1 - c.cl / 100, z = c.z, census = N !== null && N === n, nEff = n, fpcApplied = N !== null && N > n;
    if (fpcApplied) nEff = n * (N - 1) / (N - n);
    var xs = p * nEff, iv = census ? null : propIntervals(xs, nEff, z, alpha), warnings = [], steps = [], f4 = function (v) { return fmt(v, 4); };
    var se = census ? 0 : Math.sqrt(p * (1 - p) / n) * (fpcApplied ? Math.sqrt((N - n) / (N - 1)) : 1), moe = z * se;
    steps.push('Sample proportion p\u0302 = ' + (src === 'count' ? fmtInt(x) + ' / ' + fmtInt(n) + ' = ' : '') + f4(p) + ' (' + fmt(p * 100, 2) + '%) from n = ' + fmtInt(n) + '.');
    steps.push('Confidence level ' + clean(c.cl) + '%, critical value z = ' + f4(z) + '.');
    steps.push('Standard error SE = \u221a(p\u0302(1 \u2212 p\u0302)/n)' + (fpcApplied ? ' \u00d7 \u221a((N \u2212 n)/(N \u2212 1))' : '') + ' = ' + f4(se) + '.');
    steps.push('Margin of error (normal approximation) E = z \u00d7 SE = ' + f4(z) + ' \u00d7 ' + f4(se) + ' = ' + f4(moe) + ' (' + fmt(moe * 100, 3) + ' percentage points).');
    if (fpcApplied) steps.push('The finite population correction is applied to all four interval methods by using the effective sample size n\u2032 = n(N \u2212 1)/(N \u2212 n) = ' + fmt(nEff, 3) + '.');
    var rec = census ? null : iv.wilson;
    if (census) warnings.push('The sample is the whole population, so there is no sampling error and the margin of error is zero.');
    else {
      steps.push('Wilson score interval (recommended): ' + fmt(iv.wilson.lo * 100, 3) + '% to ' + fmt(iv.wilson.hi * 100, 3) + '%.');
      if (n * p < 10 || n * (1 - p) < 10) warnings.push('n\u00d7p\u0302 or n\u00d7(1\u2212p\u0302) is below 10, so the Wald interval can be unreliable. Prefer the Wilson or Clopper-Pearson interval.');
      if (src === 'percent' && Math.abs(x - Math.round(x)) > 1e-9) warnings.push('The percentage does not correspond to a whole number of successes (' + fmt(x, 3) + '). Results use the fractional count.');
      if (p === 0 || p === 1) warnings.push('At 0% or 100% the Wald interval has zero width, which is not credible. Use Wilson or Clopper-Pearson.');
    }
    return { ok: true, mode: 'moe-proportion', cl: c.cl, z: z, n: n, x: x, p: p, N: N, nEff: nEff, fpcApplied: fpcApplied, census: census, se: se, moe: moe, intervals: iv, recommended: rec, warnings: warnings, steps: steps, src: src };
  }
  function solveMoeMean(inp) {
    var c = readSample(inp, 2); if (c.ok === false) return c;
    var mean = parseNum(inp.mean), s = parseNum(inp.sd), n = c.n, N = c.N, method = inp.method === 'z' ? 'z' : 't', unit = inp.unit ? String(inp.unit).trim().slice(0, 12) : '';
    if (isNaN(mean)) return bad('mean', 'Sample mean must be a number.');
    if (isNaN(s)) return bad('sd', 'Standard deviation must be a number.');
    if (s <= 0) return bad('sd', 'Standard deviation must be greater than zero.');
    var df = n - 1, tc = tCritical(c.cl, df), zc = c.z, crit = method === 't' ? tc : zc, fpcApplied = N !== null && N > n, census = N !== null && N === n;
    var fpc = fpcApplied ? Math.sqrt((N - n) / (N - 1)) : census ? 0 : 1, se = s / Math.sqrt(n) * fpc, moe = crit * se, f4 = function (v) { return fmt(v, 4); }, u = unit ? ' ' + unit : '', steps = [], warnings = [];
    steps.push('Sample mean x\u0304 = ' + f4(mean) + u + ', standard deviation s = ' + f4(s) + u + ', n = ' + fmtInt(n) + '.');
    steps.push('Confidence level ' + clean(c.cl) + '%. ' + (method === 't' ? 'Student\u2019s t with ' + fmtInt(df) + ' degrees of freedom: t = ' + f4(tc) + '.' : 'Standard deviation treated as known: z = ' + f4(zc) + '.'));
    steps.push('Standard error SE = s / \u221an' + (fpcApplied ? ' \u00d7 \u221a((N \u2212 n)/(N \u2212 1))' : '') + ' = ' + f4(se) + u + '.');
    steps.push('Margin of error E = ' + (method === 't' ? 't' : 'z') + ' \u00d7 SE = ' + f4(crit) + ' \u00d7 ' + f4(se) + ' = ' + f4(moe) + u + '.');
    steps.push('Confidence interval = ' + f4(mean - moe) + ' to ' + f4(mean + moe) + u + '.');
    if (method === 'z' && n < 30) warnings.push('With n below about 30 and an estimated standard deviation, the t interval is the safer choice (it is ' + f4(tc * se) + u + ' wide on each side).');
    if (census) warnings.push('The sample is the whole population, so there is no sampling error.');
    warnings.push('Assumes independent measurements and a roughly normal distribution of the mean. Instrument bias and drift are not covered.');
    return { ok: true, mode: 'moe-mean', cl: c.cl, method: method, n: n, df: df, N: N, mean: mean, sd: s, unit: unit, t: tc, z: zc, crit: crit, se: se, moe: moe, lo: mean - moe, hi: mean + moe, zMoe: zc * se, tMoe: tc * se, fpcApplied: fpcApplied, census: census, warnings: warnings, steps: steps };
  }

  /* ---------- Mode 04: statistical power and hypothesis tests ---------- */
  /* Gauss-Legendre nodes (16 points), computed once */
  var GL = (function () { var n = 16, x = [], w = [], i, j; for (i = 0; i < n; i++) { var z = Math.cos(Math.PI * (i + 0.75) / (n + 0.5)), pp, z1; do { var p1 = 1, p2 = 0; for (j = 0; j < n; j++) { var p3 = p2; p2 = p1; p1 = ((2 * j + 1) * z * p2 - j * p3) / (j + 1); } pp = n * (z * p1 - p2) / (z * z - 1); z1 = z; z = z1 - p1 / pp; } while (Math.abs(z - z1) > 1e-15); x.push(z); w.push(2 / ((1 - z * z) * pp * pp)); } return { x: x, w: w }; })();
  /* CDF of the non-central t distribution: P(T <= t), df degrees of freedom, non-centrality delta.
     P = integral over w = sqrt(chi2) of Phi(t w / sqrt(df) - delta) times the density of w, by composite Gauss-Legendre. */
  function nctCdf(t, df, delta) {
    if (delta === 0) { var tt = Math.abs(t), up = tUpper(tt, df); return t >= 0 ? 1 - up : up; }
    var lc = Math.LN2 - df / 2 * Math.LN2 - lgamma(df / 2), c = Math.sqrt(df), a = Math.max(0, c - 9), b = c + 9, panels = Math.max(40, Math.ceil((b - a) / 0.2)), h = (b - a) / panels, s = 0, i, k;
    if (df < 30) { a = 0; b = Math.sqrt(df + 14 * Math.sqrt(2 * df) + 60); panels = Math.ceil((b - a) / 0.15); h = (b - a) / panels; }
    for (i = 0; i < panels; i++) { var lo = a + i * h, mid = lo + h / 2;
      for (k = 0; k < 16; k++) { var w = mid + GL.x[k] * h / 2; if (w <= 0) continue; var dens = Math.exp(lc + (df - 1) * Math.log(w) - w * w / 2); s += GL.w[k] * h / 2 * dens * normCdf(t * w / c - delta); } }
    return Math.min(1, Math.max(0, s));
  }
  function tCritAlpha(alpha, tails, df) { return tCritical(100 * (1 - (tails === 1 ? 2 * alpha : alpha)), df); }
  /* power of a t test; delta = non-centrality. tails 2: |T| > tc. tails 1: T > tc (effect in the stated direction). */
  function tPower(delta, df, alpha, tails) {
    var tc = tCritAlpha(alpha, tails, df), up = 1 - nctCdf(tc, df, delta);
    return tails === 2 ? Math.min(1, up + nctCdf(-tc, df, delta)) : up;
  }
  function propPower(p0, p1, n1, k, alpha, tails) {
    var n2 = n1 * k, d = Math.abs(p1 - p0), q0 = 1 - p0, q1 = 1 - p1, pb, se0, se1, za = tails === 2 ? zFromConfidence(100 * (1 - alpha)) : -normQuantile(alpha), pw;
    if (k === 0) { se0 = Math.sqrt(p0 * q0 / n1); se1 = Math.sqrt(p1 * q1 / n1); }
    else { pb = (n1 * p0 + n2 * p1) / (n1 + n2); se0 = Math.sqrt(pb * (1 - pb) * (1 / n1 + 1 / n2)); se1 = Math.sqrt(p0 * q0 / n1 + p1 * q1 / n2); }
    pw = normCdf((d - za * se0) / se1); if (tails === 2) pw += normCdf((-d - za * se0) / se1); return Math.min(1, pw);
  }
  function parseAlpha(v) { var a = parseNum(v); if (isNaN(a)) return bad('alpha', 'Significance level must be a decimal such as 0.05.'); if (a <= 0 || a >= 0.5) return bad('alpha', 'Significance level must be greater than 0 and less than 0.5, entered as a decimal (0.05 for 5%).'); return a; }
  function parsePowerTarget(v) { var q = parseNum(v); if (isNaN(q)) return bad('power', 'Target power must be a percentage such as 80.'); if (q < 50 || q > 99.9) return bad('power', 'Target power must be between 50% and 99.9%.'); return q / 100; }

  /* ---------- Mode 04 extension: correlation, one-way ANOVA and chi-square power ---------- */
  /* regularized lower incomplete gamma P(a, x) */
  function gammaP(a, x) {
    if (x <= 0) return 0;
    var lg = lgamma(a), i;
    if (x < a + 1) { var ap = a, sum = 1 / a, del = sum; for (i = 0; i < 2000; i++) { ap += 1; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-16) break; } return Math.min(1, sum * Math.exp(-x + a * Math.log(x) - lg)); }
    var b = x + 1 - a, c = 1 / 1e-300, d = 1 / b, h = d;
    for (i = 1; i < 2000; i++) { var an = -i * (i - a); b += 2; d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300; c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300; d = 1 / d; var del2 = d * c; h *= del2; if (Math.abs(del2 - 1) < 1e-16) break; }
    return Math.max(0, 1 - Math.exp(-x + a * Math.log(x) - lg) * h);
  }
  function chi2Crit(alpha, k) { var lo = 0, hi = Math.max(10, k + 40 * Math.sqrt(2 * k) + 50); while (1 - gammaP(k / 2, hi / 2) > alpha) hi *= 2; while (hi - lo > 1e-12 * Math.max(1, hi)) { var m = (lo + hi) / 2; if (1 - gammaP(k / 2, m / 2) > alpha) lo = m; else hi = m; } return (lo + hi) / 2; }
  function poissonRange(m) { var w = 12 * Math.sqrt(m) + 40; return { lo: Math.max(0, Math.floor(m - w)), hi: Math.ceil(m + w) }; }
  /* power of a chi-square test with df degrees of freedom and non-centrality lambda (= w^2 N) */
  function chiPower(lambda, df, alpha) {
    var crit = chi2Crit(alpha, df), m = lambda / 2, r = poissonRange(m), j, s = 0;
    for (j = r.lo; j <= r.hi; j++) { var lw = -m + (m > 0 ? j * Math.log(m) : (j === 0 ? 0 : -Infinity)) - lgamma(j + 1); if (j === 0 && m === 0) lw = 0; s += Math.exp(lw) * (1 - gammaP(df / 2 + j, crit / 2)); }
    return Math.min(1, Math.max(0, s));
  }
  function fCritY(alpha, d1, d2) { var lo = 0, hi = 1; while (hi - lo > 1e-15) { var m = (lo + hi) / 2; if (incBeta(d1 / 2, d2 / 2, m) < 1 - alpha) lo = m; else hi = m; } return (lo + hi) / 2; }
  /* power of the one-way ANOVA F test: df1 = k - 1, df2 = N - k, lambda = f^2 N */
  function anovaPower(lambda, d1, d2, alpha) {
    var y = fCritY(alpha, d1, d2), m = lambda / 2, r = poissonRange(m), j, s = 0;
    for (j = r.lo; j <= r.hi; j++) { var lw = -m + (m > 0 ? j * Math.log(m) : 0) - lgamma(j + 1); s += Math.exp(lw) * incBeta(d1 / 2 + j, d2 / 2, y); }
    return Math.min(1, Math.max(0, 1 - s));
  }
  /* power of the Pearson correlation test (H0: rho = 0) by the Fisher z approximation */
  function corrPower(r, n, alpha, tails) {
    var zr = Math.atanh(Math.abs(r)) * Math.sqrt(n - 3);
    if (tails === 1) return normCdf(zr + normQuantile(alpha));
    var zc = -normQuantile(alpha / 2); return Math.min(1, normCdf(zr - zc) + normCdf(-zr - zc));
  }
  function solvePowerExt(inp) {
    var test = inp.test, solve = inp.solve, steps = [], warnings = [], f4 = function (x) { return fmt(x, 4); };
    var tails = test === 'corr' && Number(inp.tails) === 1 ? 1 : 2;
    var alpha = parseAlpha(inp.alpha); if (alpha.ok === false) return alpha;
    var target = null; if (solve !== 'power') { target = parsePowerTarget(inp.power); if (target.ok === false) return target; }
    var k = null, df = null;
    if (test === 'anova') { k = parseNum(inp.k); if (isNaN(k) || Math.floor(k) !== k || k < 2 || k > 100) return bad('k', 'Number of groups must be a whole number from 2 to 100.'); }
    if (test === 'chisq') { df = parseNum(inp.df); if (isNaN(df) || Math.floor(df) !== df || df < 1 || df > 1000) return bad('df', 'Degrees of freedom must be a whole number from 1 to 1000.'); }
    var minN = test === 'corr' ? 4 : (test === 'anova' ? 2 : Math.max(2, df + 1));
    var nLabel = test === 'corr' ? 'pairs of observations' : (test === 'anova' ? 'observations per group' : 'observations in total');
    var n = null; if (solve !== 'n') { n = parseNum(inp.n); if (isNaN(n) || Math.floor(n) !== n || n < minN) return bad('n', 'Sample size must be a whole number of at least ' + minN + ' (' + nLabel + ').'); if (n > 1e9) return bad('n', 'Sample size is too large.'); }
    var x = null, xName = test === 'corr' ? 'correlation r' : (test === 'anova' ? 'Cohen\u2019s f' : 'Cohen\u2019s w');
    if (solve !== 'effect') {
      x = parseNum(inp.x); if (isNaN(x)) return bad('x', 'Enter the effect size (' + xName + ') as a number.');
      if (test === 'corr') { if (x === 0 || Math.abs(x) >= 1) return bad('x', 'Correlation r must be between \u22121 and 1 and not zero.'); x = Math.abs(x); }
      else { if (x <= 0) return bad('x', xName + ' must be greater than zero.'); if (x > 5) return bad('x', xName + ' above 5 is not realistic for planning. Check how you calculated it.'); }
    }
    var powerAt = function (nn, eff) {
      if (test === 'corr') return corrPower(eff, nn, alpha, tails);
      if (test === 'anova') { var N = k * nn; return anovaPower(eff * eff * N, k - 1, N - k, alpha); }
      return chiPower(eff * eff * nn, df, alpha);
    };
    var res = { ok: true, mode: 'power', test: test, solve: solve, alpha: alpha, tails: tails, ratio: 1, warnings: warnings, steps: steps, n2: null, k: k, df: df, xName: xName };
    var label = { corr: 'Pearson correlation test (H\u2080: \u03c1 = 0), Fisher z approximation', anova: 'one-way ANOVA F test, ' + k + ' groups of equal size', chisq: 'chi-square test with ' + df + ' degree' + (df === 1 ? '' : 's') + ' of freedom' }[test];
    steps.push('Design: ' + label + ', significance level \u03b1 = ' + f4(alpha) + (test === 'corr' ? (tails === 2 ? ', two-sided' : ', one-sided') : ' (upper tail of the test statistic)') + '.');
    var hiN;
    if (solve === 'power') { res.x = x; res.n1 = n; res.power = powerAt(n, x); steps.push('Effect: ' + xName + ' = ' + f4(x) + '.'); steps.push('Sample size: ' + fmtInt(n) + ' ' + nLabel + (test === 'anova' ? ' (total ' + fmtInt(k * n) + ')' : '') + '.'); steps.push('Power = ' + fmt(res.power * 100, 2) + '%.'); }
    else if (solve === 'n') {
      var lo = minN; hiN = Math.max(minN, 8);
      while (powerAt(hiN, x) < target && hiN < 1e9) { lo = hiN; hiN *= 2; }
      if (hiN >= 1e9) return bad('power', 'The required sample size is impractically large for this effect and power. Increase the effect size or reduce the target power.');
      if (powerAt(minN, x) >= target) hiN = minN; else { while (hiN - lo > 1) { var mid = Math.floor((lo + hiN) / 2); if (powerAt(mid, x) >= target) hiN = mid; else lo = mid; } }
      n = hiN; res.x = x; res.n1 = n; res.power = powerAt(n, x); res.target = target;
      steps.push('Effect: ' + xName + ' = ' + f4(x) + '. Target power ' + fmt(target * 100, 1) + '%.');
      steps.push('Smallest sample size whose power reaches the target: ' + fmtInt(n) + ' ' + nLabel + (test === 'anova' ? ' (total ' + fmtInt(k * n) + ' across ' + k + ' groups)' : '') + '.');
      steps.push('Power at this size = ' + fmt(res.power * 100, 2) + '%; with one fewer it would be ' + fmt(powerAt(Math.max(minN, n - 1), x) * 100, 2) + '%.');
    } else {
      var loE = 1e-9, hiE = test === 'corr' ? 1 - 1e-9 : 10; res.n1 = n; res.target = target;
      if (powerAt(n, hiE) < target) return bad('n', 'Even a very large effect would not reach the target power with this sample size.');
      while (hiE - loE > 1e-12) { var m = (loE + hiE) / 2; if (powerAt(n, m) >= target) hiE = m; else loE = m; }
      res.x = hiE; res.power = powerAt(n, hiE);
      steps.push('Sample size ' + fmtInt(n) + ' ' + nLabel + ', target power ' + fmt(target * 100, 1) + '%.'); steps.push('Smallest detectable effect: ' + xName + ' = ' + f4(res.x) + '.');
    }
    var N1 = res.n1, ex = res.x;
    if (test === 'corr') { res.fisherZ = Math.atanh(ex); res.zCrit = tails === 2 ? -normQuantile(alpha / 2) : -normQuantile(alpha); res.df = null; steps.push('Fisher transform z\u2032 = atanh(r) = ' + f4(res.fisherZ) + ', standard error 1/\u221a(n \u2212 3) = ' + f4(1 / Math.sqrt(N1 - 3)) + ', critical z = ' + f4(res.zCrit) + '.'); }
    else if (test === 'anova') { res.nTotal = k * N1; res.df1 = k - 1; res.df2 = k * N1 - k; res.lambda = ex * ex * res.nTotal; var yc = fCritY(alpha, res.df1, res.df2); res.fCrit = (yc * res.df2) / (res.df1 * (1 - yc)); steps.push('F test with ' + res.df1 + ' and ' + fmtInt(res.df2) + ' degrees of freedom: critical F = ' + f4(res.fCrit) + ', non-centrality \u03bb = f\u00b2 \u00d7 N = ' + f4(res.lambda) + '. Power is computed from the non-central F distribution.'); }
    else { res.lambda = ex * ex * N1; res.chiCrit = chi2Crit(alpha, df); steps.push('Critical \u03c7\u00b2 = ' + f4(res.chiCrit) + ' with ' + df + ' degrees of freedom, non-centrality \u03bb = w\u00b2 \u00d7 N = ' + f4(res.lambda) + '. Power is computed from the non-central chi-square distribution.'); }
    if (res.power < 0.8) warnings.push('Power below 80% is usually considered inadequate. A real effect of this size would be missed more than one time in five.');
    if (test === 'corr') { warnings.push('This uses the Fisher z approximation. It is accurate for moderate samples and slightly conservative (a sample one or two larger than the exact test) for small ones.'); if (tails === 1) warnings.push('A one-sided test only detects a correlation in the stated direction. Decide the direction before collecting data.'); }
    if (test === 'anova') { warnings.push('Assumes equal group sizes, normal data and equal variances. The ANOVA F test says whether the means differ somewhere, not which groups differ; plan any follow-up comparisons separately.'); warnings.push('Cohen\u2019s f is the standard deviation of the group means divided by the common within-group standard deviation.'); }
    if (test === 'chisq') { warnings.push('Assumes the usual large-sample chi-square approximation: aim for expected counts of at least 5 in every cell. For goodness of fit df = categories \u2212 1; for a table df = (rows \u2212 1)(columns \u2212 1).'); if (res.n1 / (df + 1) < 5) warnings.push('With ' + fmtInt(res.n1) + ' observations and ' + (df + 1) + ' or more cells, some expected counts are probably below 5. Treat the result as a guide.'); }
    warnings.push('Power calculations assume the effect size you enter is correct. Use values from earlier data or the smallest effect that matters in practice, not just a convention.');
    var nMax = Math.max(res.n1 * 2, minN + 10), pts = [], i, nn; for (i = 0; i <= 40; i++) { nn = Math.max(minN, Math.round(minN + (nMax - minN) * i / 40)); if (pts.length && pts[pts.length - 1].n === nn) continue; pts.push({ n: nn, power: powerAt(nn, res.x) }); } res.curve = pts;
    return res;
  }
  /* inputs: { test: 'one' | 'two' | 'prop1' | 'prop2', solve: 'power' | 'n' | 'effect', alpha, tails: 2|1, power (percent), n (per group, group 1), ratio (n2/n1, two-group tests), effectInput: 'd' | 'raw', d, diff, sd, p0, p1, direction: 'up' | 'down' } */
  function solvePower(inp) {
    if (inp.test === 'corr' || inp.test === 'anova' || inp.test === 'chisq') return solvePowerExt(inp);
    var test = inp.test, solve = inp.solve, tails = Number(inp.tails) === 1 ? 1 : 2, isT = test === 'one' || test === 'two', two = test === 'two' || test === 'prop2', steps = [], warnings = [], f4 = function (x) { return fmt(x, 4); };
    var alpha = parseAlpha(inp.alpha); if (alpha.ok === false) return alpha;
    var target = null; if (solve !== 'power') { target = parsePowerTarget(inp.power); if (target.ok === false) return target; }
    var ratio = 1; if (two) { ratio = parseNum(inp.ratio === '' || inp.ratio === undefined ? 1 : inp.ratio); if (isNaN(ratio) || ratio <= 0 || ratio > 20) return bad('ratio', 'Allocation ratio n2/n1 must be a number above 0 and no more than 20.'); }
    var n = null; if (solve !== 'n') { n = parseNum(inp.n); if (isNaN(n)) return bad('n', 'Sample size must be a whole number.'); var minN = isT ? (two ? 2 : 3) : 2; if (n < minN || Math.floor(n) !== n) return bad('n', 'Sample size must be a whole number of at least ' + minN + (two ? ' in group 1.' : '.')); if (two && Math.floor(n * ratio) < 2) return bad('ratio', 'Group 2 would have fewer than 2 observations.'); }
    var d = null, p0 = null, p1 = null;
    if (isT) {
      if (solve !== 'effect') {
        if (inp.effectInput === 'raw') { var diff = parseNum(inp.diff), sd = parseNum(inp.sd); if (isNaN(diff) || diff === 0) return bad('diff', 'Enter the mean difference you want to detect (not zero).'); if (isNaN(sd) || sd <= 0) return bad('sd', 'Standard deviation must be greater than zero.'); d = Math.abs(diff) / sd; }
        else { d = parseNum(inp.d); if (isNaN(d) || d <= 0) return bad('d', 'Effect size d must be a number greater than zero.'); }
        if (d > 10) return bad('d', 'Effect size d above 10 is not realistic for planning. Check the units of the difference and the standard deviation.');
      }
    } else {
      p0 = parseNum(inp.p0); if (isNaN(p0) || p0 <= 0 || p0 >= 100) return bad('p0', (test === 'prop1' ? 'Null proportion' : 'Group 1 proportion') + ' must be greater than 0% and less than 100%.'); p0 /= 100;
      if (solve !== 'effect') { p1 = parseNum(inp.p1); if (isNaN(p1) || p1 <= 0 || p1 >= 100) return bad('p1', (test === 'prop1' ? 'Alternative proportion' : 'Group 2 proportion') + ' must be greater than 0% and less than 100%.'); p1 /= 100; if (Math.abs(p1 - p0) < 1e-9) return bad('p1', 'The two proportions are equal, so there is no effect to detect.'); }
    }
    var powerAt = function (nn, eff) {
      var n2 = Math.floor(nn * ratio);
      if (isT) { var delta = two ? eff / Math.sqrt(1 / nn + 1 / n2) : eff * Math.sqrt(nn), df = two ? nn + n2 - 2 : nn - 1; return tPower(delta, df, alpha, tails); }
      return propPower(p0, eff, nn, two ? ratio : 0, alpha, tails);
    };
    var res = { ok: true, mode: 'power', test: test, solve: solve, alpha: alpha, tails: tails, ratio: ratio, warnings: warnings, steps: steps };
    var label = { one: 'one-sample or paired t test', two: 'two-sample t test (pooled variance)', prop1: 'one-proportion z test', prop2: 'two-proportion z test' }[test];
    steps.push('Design: ' + label + ', significance level \u03b1 = ' + f4(alpha) + ', ' + (tails === 2 ? 'two-sided' : 'one-sided') + (two ? ', allocation ratio n\u2082/n\u2081 = ' + f4(ratio) : '') + '.');
    if (solve === 'power') {
      var eff = isT ? d : p1, pw = powerAt(n, eff); res.power = pw; res.n1 = n; res.n2 = two ? Math.floor(n * ratio) : null; res.d = d; res.p0 = p0; res.p1 = p1; res.effectSize = isT ? d : null;
      steps.push('Effect: ' + (isT ? 'Cohen\u2019s d = ' + f4(d) : f4(p0 * 100) + '% against ' + f4(p1 * 100) + '% (difference ' + f4(Math.abs(p1 - p0) * 100) + ' percentage points)') + '.');
      steps.push('Sample size: ' + fmtInt(n) + (two ? ' in group 1 and ' + fmtInt(res.n2) + ' in group 2' : '') + '.'); steps.push('Power = ' + fmt(pw * 100, 2) + '% (probability of a significant result if the effect is real).');
    } else if (solve === 'n') {
      var eff2 = isT ? d : p1, minN2 = isT ? (two ? 2 : 3) : 2, lo = minN2, hi = Math.max(minN2, 4);
      while (powerAt(hi, eff2) < target && hi < 1e9) { lo = hi; hi *= 2; }
      if (hi >= 1e9) return bad('power', 'The required sample size is impractically large for this effect and power. Increase the effect size or reduce the target power.');
      if (powerAt(minN2, eff2) >= target) hi = minN2; else { while (hi - lo > 1) { var mid = Math.floor((lo + hi) / 2); if (powerAt(mid, eff2) >= target) hi = mid; else lo = mid; } }
      n = hi; res.n1 = n; res.n2 = two ? Math.floor(n * ratio) : null; res.power = powerAt(n, eff2); res.d = d; res.p0 = p0; res.p1 = p1; res.effectSize = isT ? d : null; res.target = target;
      steps.push('Effect: ' + (isT ? 'Cohen\u2019s d = ' + f4(d) : f4(p0 * 100) + '% against ' + f4(p1 * 100) + '%') + '. Target power ' + fmt(target * 100, 1) + '%.');
      steps.push('Smallest sample size whose exact power reaches the target: ' + fmtInt(n) + (two ? ' in group 1 and ' + fmtInt(res.n2) + ' in group 2 (total ' + fmtInt(n + res.n2) + ')' : '') + '.');
      steps.push('Power at this size = ' + fmt(res.power * 100, 2) + '%; with one fewer per group it would be ' + fmt(powerAt(n - 1, eff2) * 100, 2) + '%.');
    } else {
      var hiE, loE = 1e-9, tgt = target; res.target = target; res.n1 = n; res.n2 = two ? Math.floor(n * ratio) : null;
      if (isT) { hiE = 10; if (powerAt(n, hiE) < tgt) return bad('n', 'Even a very large effect would not reach the target power with this sample size.'); while (hiE - loE > 1e-12) { var m = (loE + hiE) / 2; if (powerAt(n, m) >= tgt) hiE = m; else loE = m; } res.d = hiE; res.effectSize = hiE; res.power = powerAt(n, hiE); }
      else {
        var up = inp.direction !== 'down', far = up ? 1 - 1e-9 : 1e-9; res.p0 = p0;
        if (powerAt(n, far) < tgt) return bad('n', 'No proportion in that direction reaches the target power with this sample size.');
        var a2 = p0, b2 = far; while (Math.abs(b2 - a2) > 1e-12) { var m2 = (a2 + b2) / 2; if (powerAt(n, m2) >= tgt) b2 = m2; else a2 = m2; } res.p1 = b2; res.power = powerAt(n, b2);
      }
      steps.push('Sample size ' + fmtInt(n) + (two ? ' in group 1 and ' + fmtInt(res.n2) + ' in group 2' : '') + ', target power ' + fmt(tgt * 100, 1) + '%.');
      steps.push(isT ? 'Smallest effect detectable with that power: Cohen\u2019s d = ' + f4(res.d) + '.' : 'Smallest detectable proportion in the chosen direction: ' + fmt(res.p1 * 100, 3) + '% (difference ' + fmt(Math.abs(res.p1 - p0) * 100, 3) + ' percentage points from ' + f4(p0 * 100) + '%).');
    }
    var N1 = res.n1, N2 = res.n2;
    if (isT) { res.df = two ? N1 + N2 - 2 : N1 - 1; res.tCrit = tCritAlpha(alpha, tails, res.df); res.delta = two ? res.d / Math.sqrt(1 / N1 + 1 / N2) : res.d * Math.sqrt(N1); steps.push('t test with ' + fmtInt(res.df) + ' degrees of freedom: critical t = ' + f4(res.tCrit) + ', non-centrality \u03b4 = ' + f4(res.delta) + '. Power is computed from the non-central t distribution.'); }
    else { res.zCrit = tails === 2 ? zFromConfidence(100 * (1 - alpha)) : -normQuantile(alpha); res.h = 2 * Math.asin(Math.sqrt(res.p1)) - 2 * Math.asin(Math.sqrt(res.p0)); steps.push('Normal approximation with critical z = ' + f4(res.zCrit) + ' and Cohen\u2019s h = ' + f4(Math.abs(res.h)) + '.'); }
    if (res.power < 0.8) warnings.push('Power below 80% is usually considered inadequate. A real effect of this size would be missed more than one time in five.');
    if (tails === 1) warnings.push('A one-sided test only detects an effect in the stated direction. Decide the direction before collecting data and justify it.');
    if (!isT && (N1 * Math.min(res.p0, res.p1) < 10 || N1 * (1 - Math.max(res.p0, res.p1)) < 10)) warnings.push('Expected counts are small (below 10). The normal approximation is rough here, so treat the result as a guide and consider an exact test.');
    warnings.push('Power calculations assume the effect size and variability you enter are correct. Use values from earlier data or the smallest effect that matters in practice, not just a convention.');
    res.curve = powerCurve(inp, res, powerAt);
    return res;
  }
  function powerCurve(inp, res, powerAt) {
    var isT = res.test === 'one' || res.test === 'two', two = res.test === 'two' || res.test === 'prop2', eff = isT ? res.d : res.p1, nMax = Math.max(res.n1 * 2, 10), minN = isT ? (two ? 2 : 3) : 2, pts = [], i, nn;
    for (i = 0; i <= 40; i++) { nn = Math.max(minN, Math.round(minN + (nMax - minN) * i / 40)); if (pts.length && pts[pts.length - 1].n === nn) continue; pts.push({ n: nn, power: powerAt(nn, eff) }); } return pts;
  }

  /* ---------- Mode 05: sample size adjustment (design effect, finite population, subgroups, eligibility, non-response, attrition) ---------- */
  /* inputs: { mode: 'forward' | 'expected', n (base completed sample, simple random sampling, unlimited population), deffType: 'direct' | 'cluster', deff, m (average cluster size), icc, N (population per group, optional),
               k (groups that each need that precision), elig, resp, ret (percent), contacts (expected mode), cl (expected mode, for the margin) } */
  function ratePct(v, field, label) {
    var x = parseNum(v); if (isNaN(x)) return bad(field, label + ' must be a percentage such as 70.');
    if (x <= 0 || x > 100) return bad(field, label + ' must be greater than 0% and at most 100%.'); return x / 100;
  }
  function solveAdjust(inp) {
    var mode = inp.mode === 'expected' ? 'expected' : 'forward', f4 = function (x) { return fmt(x, 4); }, steps = [], warnings = [];
    var n0 = null; if (mode === 'forward') { n0 = parseNum(inp.n); if (isNaN(n0) || n0 <= 0) return bad('n', 'Base sample size must be a number greater than zero.'); if (n0 > 1e9) return bad('n', 'Base sample size is too large.'); }
    var deff = 1, m = null, icc = null;
    if (inp.deffType === 'cluster') {
      m = parseNum(inp.m); icc = parseNum(inp.icc);
      if (isNaN(m) || m < 1) return bad('m', 'Average cluster size must be a number of at least 1.');
      if (isNaN(icc) || icc < 0 || icc > 1) return bad('icc', 'Intracluster correlation must be a decimal from 0 to 1, for example 0.05.');
      deff = 1 + (m - 1) * icc;
    } else {
      var dv = inp.deff === '' || inp.deff === undefined ? 1 : parseNum(inp.deff); if (isNaN(dv) || dv <= 0 || dv > 100) return bad('deff', 'Design effect must be a number above 0 and no more than 100 (1 means simple random sampling).'); deff = dv;
    }
    var N = null, Nraw = inp.N === undefined || inp.N === null ? '' : String(inp.N).trim();
    if (Nraw !== '') { N = parseNum(Nraw); if (isNaN(N) || N <= 0 || Math.floor(N) !== N) return bad('N', 'Population size must be a positive whole number, or leave it blank.'); if (N > N_MAX) return bad('N', 'Population size is too large to be meaningful here.'); }
    var kraw = inp.k === '' || inp.k === undefined ? 1 : parseNum(inp.k); if (isNaN(kraw) || kraw < 1 || Math.floor(kraw) !== kraw || kraw > 10000) return bad('k', 'Number of groups must be a whole number from 1 to 10,000.'); var k = kraw;
    var elig = ratePct(inp.elig === '' || inp.elig === undefined ? 100 : inp.elig, 'elig', 'Eligibility rate'); if (elig.ok === false) return elig;
    var resp = ratePct(inp.resp === '' || inp.resp === undefined ? 100 : inp.resp, 'resp', 'Response rate'); if (resp.ok === false) return resp;
    var ret = ratePct(inp.ret === '' || inp.ret === undefined ? 100 : inp.ret, 'ret', 'Retention (completion) rate'); if (ret.ok === false) return ret;
    var rate = elig * resp * ret;
    if (rate < 0.1) warnings.push('Only ' + fmt(rate * 100, 1) + '% of the people you contact are expected to complete. Check that these rates are realistic, because very low yields usually signal a design problem.');
    if (deff > 2) warnings.push('A design effect above 2 means clustering removes more than half of your effective sample. Check the cluster size and the intracluster correlation.');
    if (deff < 1) warnings.push('A design effect below 1 is unusual and applies only to efficient designs such as well-stratified sampling. Use it only if you have evidence for it.');
    warnings.push('Boosting the sample does not remove non-response bias. If people who respond differ from those who do not, a higher response rate matters more than a larger sample.');
    if (mode === 'forward') {
      var nD = n0 * deff, nF = N !== null ? nD / (1 + (nD - 1) / N) : nD, perGroup = Math.max(1, ceilN(nF)), completed = perGroup * k, contacts = ceilN(completed / rate), eligible = contacts * elig, responded = eligible * resp, retained = responded * ret;
      steps.push('Base sample size (completed, simple random sampling, unlimited population): ' + f4(n0) + '.');
      steps.push('Design effect ' + (inp.deffType === 'cluster' ? '= 1 + (m \u2212 1)\u03c1 = 1 + (' + f4(m) + ' \u2212 1) \u00d7 ' + f4(icc) + ' = ' + f4(deff) : '= ' + f4(deff)) + '. Adjusted size = ' + f4(n0) + ' \u00d7 ' + f4(deff) + ' = ' + f4(nD) + '.');
      if (N !== null) steps.push('Finite population correction with N = ' + fmtInt(N) + ': n = n\u2080 / (1 + (n\u2080 \u2212 1) / N) = ' + f4(nF) + '.'); else steps.push('No population size entered, so no finite population correction is applied.');
      steps.push('Round up: ' + fmtInt(perGroup) + ' completed' + (k > 1 ? ' for each of ' + fmtInt(k) + ' groups, ' + fmtInt(completed) + ' in total' : '') + '.');
      steps.push('Pipeline yield = eligibility \u00d7 response \u00d7 retention = ' + f4(elig) + ' \u00d7 ' + f4(resp) + ' \u00d7 ' + f4(ret) + ' = ' + f4(rate) + '.');
      steps.push('People to contact = ' + fmtInt(completed) + ' / ' + f4(rate) + ' = ' + fmt(completed / rate, 3) + ', rounded up to ' + fmtInt(contacts) + '.');
      if (N !== null && contacts > N * k) warnings.push('You would need to contact more people (' + fmtInt(contacts) + ') than the population holds (' + fmtInt(N * k) + '). Raise the response rate, relax the precision, or survey the whole population.');
      return { ok: true, mode: 'forward', n0: n0, deff: deff, deffType: inp.deffType === 'cluster' ? 'cluster' : 'direct', m: m, icc: icc, N: N, k: k, nD: nD, nF: nF, perGroup: perGroup, completed: completed, contacts: contacts, eligible: eligible, responded: responded, retained: retained, elig: elig, resp: resp, ret: ret, rate: rate, inflation: contacts / completed, warnings: warnings, steps: steps };
    }
    var C = parseNum(inp.contacts); if (isNaN(C) || C <= 0 || Math.floor(C) !== C) return bad('contacts', 'Number of people you can contact must be a positive whole number.');
    var exp = C * rate, perG = exp / k, cl = null, z = null, moe = null, neff = perG / deff;
    steps.push('People contacted: ' + fmtInt(C) + '. Pipeline yield = ' + f4(elig) + ' \u00d7 ' + f4(resp) + ' \u00d7 ' + f4(ret) + ' = ' + f4(rate) + '.');
    steps.push('Expected completed = ' + fmtInt(C) + ' \u00d7 ' + f4(rate) + ' = ' + fmt(exp, 1) + (k > 1 ? ', or ' + fmt(perG, 1) + ' per group across ' + fmtInt(k) + ' groups' : '') + '.');
    steps.push('Effective sample size after the design effect = ' + fmt(perG, 1) + ' / ' + f4(deff) + ' = ' + fmt(neff, 1) + (k > 1 ? ' per group' : '') + '.');
    if (inp.cl !== undefined && String(inp.cl).trim() !== '') {
      cl = parseNum(inp.cl); if (isNaN(cl) || cl < CL_MIN || cl > CL_MAX) return bad('cl', 'Confidence level must be between ' + CL_MIN + '% and ' + CL_MAX + '%.');
      z = zFromConfidence(cl); var fp = N !== null && N > 1 && perG < N ? Math.sqrt((N - perG) / (N - 1)) : 1; if (N !== null && perG >= N) fp = 0;
      moe = z * Math.sqrt(deff * 0.25 / perG) * fp; steps.push('Margin of error for a proportion of 50% at ' + clean(cl) + '% confidence = z\u221a(deff \u00d7 0.25 / n)' + (N !== null ? '\u221a((N \u2212 n)/(N \u2212 1))' : '') + ' = ' + fmt(moe * 100, 2) + ' percentage points.');
    }
    return { ok: true, mode: 'expected', deff: deff, deffType: inp.deffType === 'cluster' ? 'cluster' : 'direct', m: m, icc: icc, N: N, k: k, elig: elig, resp: resp, ret: ret, rate: rate, contacts: C, expected: exp, perGroup: perG, neff: neff, cl: cl, z: z, moe: moe, warnings: warnings, steps: steps };
  }

  /* ---------- Mode 06: comparison and research planner ---------- */
  function parseList(s, field, label, allowNull) {
    var raw = s === undefined || s === null ? '' : String(s).trim(); if (raw === '') return { ok: true, list: null };
    var toks = raw.split(/[,;\s]+/).filter(function (x) { return x !== ''; }), out = [], i;
    for (i = 0; i < toks.length; i++) {
      var tk = toks[i];
      if (allowNull && /^(unlimited|infinite|inf|none|n\/a|-|\u221e)$/i.test(tk)) { if (out.indexOf(null) < 0) out.push(null); continue; }
      var v = parseNum(tk); if (isNaN(v)) return bad(field, label + ' must be numbers separated by commas. "' + tk + '" is not a number.');
      if (out.indexOf(v) < 0) out.push(v);
    }
    if (out.length > 10) return bad(field, label + ' can hold at most 10 values.');
    return { ok: true, list: out };
  }
  /* completed observations and people to contact for one cell of a comparison table.
     o: { cl, moe, p (percent) | sd, N }; ctx: { kind: 'prop' | 'mean', method: 'z' | 't', deff, resp (percent) } */
  function planCell(ctx, o) {
    var deff = ctx.deff === undefined || ctx.deff === '' ? 1 : parseNum(ctx.deff), resp = ctx.resp === undefined || ctx.resp === '' ? 100 : parseNum(ctx.resp);
    if (isNaN(deff) || deff <= 0 || deff > 100) return bad('deff', 'Design effect must be a number above 0 and no more than 100 (1 means simple random sampling).');
    if (isNaN(resp) || resp <= 0 || resp > 100) return bad('resp', 'Response rate must be greater than 0% and at most 100%.');
    var N = o.N === null || o.N === undefined ? '' : o.N, r;
    if (ctx.kind === 'mean') {
      var sd = parseNum(o.sd); if (isNaN(sd) || sd <= 0) return bad('sd', 'Standard deviation must be greater than zero.');
      r = solveMean({ cl: o.cl, sd: sd * Math.sqrt(deff), moe: o.moe, moeType: 'abs', method: ctx.method === 't' ? 't' : 'z', N: N, zMode: 'exact' }); if (r.ok === false) return r;
      return { ok: true, n: r.n, contacts: Math.max(r.n, ceilN(r.n / (resp / 100))), n0: r.n0, z: r.z };
    }
    r = solveProportion({ cl: o.cl, moe: o.moe, moeType: 'abs', p: o.p, N: '', zMode: 'exact' }); if (r.ok === false) return r;
    var a = solveAdjust({ mode: 'forward', n: r.n0, deffType: 'direct', deff: deff, N: N, k: 1, elig: 100, resp: resp, ret: 100 }); if (a.ok === false) return a;
    return { ok: true, n: a.perGroup, contacts: a.contacts, n0: r.n0, z: r.z };
  }
  function sig(x, d) { return parseFloat(Number(x).toPrecision(d || 4)); }
  /* inputs: { kind, method, cl, moe, p, sd, N, deff, resp, listCl, listMoe, listN, listP, listSd } (percent values for cl, moe (pp) and p) */
  function buildPlan(inp) {
    var kind = inp.kind === 'mean' ? 'mean' : 'prop', ctx = { kind: kind, method: inp.method, deff: inp.deff, resp: inp.resp };
    var cl = parseNum(inp.cl), moe = parseNum(inp.moe); if (isNaN(cl) || cl < CL_MIN || cl > CL_MAX) return bad('cl', 'Confidence level must be between ' + CL_MIN + '% and ' + CL_MAX + '%.');
    if (isNaN(moe) || moe <= 0) return bad('moe', 'Margin of error must be a number above zero.');
    var Nraw = inp.N === undefined || inp.N === null ? '' : String(inp.N).trim(), N = null;
    if (Nraw !== '' && !/^(unlimited|infinite|inf|none)$/i.test(Nraw)) { N = parseNum(Nraw); if (isNaN(N) || N <= 0 || Math.floor(N) !== N) return bad('N', 'Population size must be a positive whole number, or leave it blank.'); }
    var p = kind === 'prop' ? parseNum(inp.p) : null, sd = kind === 'mean' ? parseNum(inp.sd) : null;
    if (kind === 'prop' && (isNaN(p) || p <= 0 || p >= 100)) return bad('p', 'Expected proportion must be greater than 0% and less than 100%.');
    if (kind === 'mean' && (isNaN(sd) || sd <= 0)) return bad('sd', 'Standard deviation must be greater than zero.');
    var base = planCell(ctx, { cl: cl, moe: moe, p: p, sd: sd, N: N }); if (base.ok === false) return base;
    var lc = parseList(inp.listCl, 'listCl', 'Confidence levels'); if (lc.ok === false) return lc;
    var lm = parseList(inp.listMoe, 'listMoe', 'Margins of error'); if (lm.ok === false) return lm;
    var ln = parseList(inp.listN, 'listN', 'Population sizes', true); if (ln.ok === false) return ln;
    var lp = parseList(kind === 'prop' ? inp.listP : inp.listSd, kind === 'prop' ? 'listP' : 'listSd', kind === 'prop' ? 'Expected proportions' : 'Standard deviations'); if (lp.ok === false) return lp;
    var clList = lc.list || [90, 95, 99], moeList = lm.list || (kind === 'prop' ? [3, 5, 10] : [sig(moe / 2), sig(moe), sig(moe * 2)]);
    var nList = ln.list || [null, 100, 500, 1000, 5000, 10000, 100000], pList = lp.list || (kind === 'prop' ? [5, 10, 20, 30, 50, 70, 90] : [0.5, 0.75, 1, 1.5, 2].map(function (f) { return sig(sd * f); }));
    var cell = function (o) { var r = planCell(ctx, Object.assign({ cl: cl, moe: moe, p: p, sd: sd, N: N }, o)); return r.ok === false ? { err: r.error } : { n: r.n, contacts: r.contacts }; };
    var T = {};
    T.confMargin = { rows: clList, cols: moeList, cells: clList.map(function (c) { return moeList.map(function (m) { return cell({ cl: c, moe: m }); }); }) };
    T.population = { list: nList, cells: nList.map(function (nn) { return cell({ N: nn }); }) };
    T.param = { list: pList, cells: pList.map(function (v) { return cell(kind === 'prop' ? { p: v } : { sd: v }); }) };
    var factors = [0.5, 0.6, 0.75, 1, 1.25, 1.5, 2, 3]; T.sensitivity = { list: factors.map(function (f) { return sig(moe * f); }), cells: factors.map(function (f) { return cell({ moe: sig(moe * f) }); }) };
    var curves = [], i, j; for (i = 0; i < clList.length && i < 4; i++) { var pts = []; for (j = 0; j <= 30; j++) { var e = moe / 3 + (moe * 3 - moe / 3) * j / 30, c = cell({ cl: clList[i], moe: e }); if (c.n !== undefined) pts.push({ e: e, n: c.n }); } curves.push({ cl: clList[i], pts: pts }); }
    var warnings = [];
    if (kind === 'mean' && inp.method !== 't') warnings.push('Sizes use the normal (z) method. For small samples with an estimated standard deviation choose the t method, which can be a few observations larger.');
    if (base.n < 30 && kind === 'mean') warnings.push('The base case needs fewer than 30 observations. Treat it as a guide and prefer the t method.');
    warnings.push('Every size is a planning estimate for random sampling or independent measurements. It is not an acceptance sampling plan and does not cover non-response bias.');
    return { ok: true, kind: kind, method: inp.method === 't' ? 't' : 'z', base: { cl: cl, moe: moe, p: p, sd: sd, N: N, n: base.n, contacts: base.contacts, n0: base.n0, z: base.z }, deff: ctx.deff === '' || ctx.deff === undefined ? 1 : parseNum(ctx.deff), resp: ctx.resp === '' || ctx.resp === undefined ? 100 : parseNum(ctx.resp), tables: T, curves: curves, warnings: warnings };
  }

  return { buildPlan: buildPlan, planCell: planCell, parseList: parseList, solveAdjust: solveAdjust, solvePower: solvePower, corrPower: corrPower, anovaPower: anovaPower, chiPower: chiPower, gammaP: gammaP, nctCdf: nctCdf, tPower: tPower, propPower: propPower, solveMoeProportion: solveMoeProportion, solveMoeMean: solveMoeMean, propIntervals: propIntervals, betaQuantile: betaQuantile, solveMean: solveMean, curveMean: curveMean, tCritical: tCritical, tUpper: tUpper, parseNum: parseNum, fmt: fmt, fmtInt: fmtInt, ceilN: ceilN, normCdf: normCdf, normPdf: normPdf, normQuantile: normQuantile, erfc: erfc, zFromConfidence: zFromConfidence,
    solveProportion: solveProportion, moeProportion: moeProportion, curveProportion: curveProportion, LIMITS: { CL_MIN: CL_MIN, CL_MAX: CL_MAX, E_MIN_PP: E_MIN_PP, N_MAX: N_MAX } };
});
