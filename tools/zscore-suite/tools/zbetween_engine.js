/* Elecmetric Z-Score Calculator: engine for Mode 04 (Probability Between Two Values).
   P(z1 < Z < z2) = Phi(z2) - Phi(z1), for two z-score boundaries (mode 'z') or two raw scores of a normal distribution with mean mu and standard deviation sigma (mode 'raw'):
   each raw boundary is standardised first, z = (x - mu) / sigma, using exact rational arithmetic (tools/zscore_engine.js), and sigma must be greater than zero.
   A boundary may be open-ended: -inf, -infinity or the infinity sign on the left, +inf on the right, which gives "less than" and "greater than" questions (P(Z < z2), P(Z > z1)).
   If the left boundary is larger than the right one the two are swapped and the result says so. Equal boundaries give probability 0 (a single point of a continuous distribution).
   Results: probability between, probability outside, lower-tail area P(Z < z1), upper-tail area P(Z > z2), the z interval, the raw interval, the width in standard deviations, and whether the mean is inside.
   Between is computed from whichever tails avoid cancellation (NORM.between); outside is lower + upper; areas that underflow a double are reported from their logarithms.
   Output formats: 'both', 'decimal', 'percent', 'scientific' (same as Mode 02). Works in Node (module.exports) and in the browser (global ZB, after NORM, ZS and ZP). */
(function (root) {
  'use strict';
  var isNode = (typeof require === 'function' && typeof module !== 'undefined' && module.exports);
  var N = isNode ? require('./normal_engine.js') : root.NORM, Z = isNode ? require('./zscore_engine.js') : root.ZS, P = isNode ? require('./zprob_engine.js') : root.ZP;
  var MINUS = /[\u2212\u2013\u2014\u2012]/g;

  function parseBound(text, label) {
    var s = String(text === undefined || text === null ? '' : text).replace(MINUS, '-').replace(/\s+/g, '').toLowerCase();
    if (s === '') return { ok: false, empty: true };
    var m = /^([+-]?)(inf|infinity|\u221e)$/.exec(s);
    if (m) return { ok: true, inf: m[1] === '-' ? -1 : 1, text: (m[1] === '-' ? '\u2212' : '+') + '\u221e' };
    return Z.parseNumber(text, label);
  }
  /* log10(10^a + 10^b) and log10(10^a - 10^b), a >= b */
  function lAdd(a, b) { return a + Math.log10(1 + Math.pow(10, b - a)); }
  function lSub(a, b) { return a + Math.log10(1 - Math.pow(10, b - a)); }
  function logQ(z) { return N.logTail10(z); } /* log10 of the one-sided tail beyond |z| */

  function area(name, v, dec, format, log10) {
    var f = Z.fmtProb(v, dec, log10), sci = P.sciText(v, log10, dec);
    var r = { name: name, value: v, dec: f.dec, pct: f.pct, sci: sci, log10: f.log10 };
    r.primary = format === 'scientific' ? sci : format === 'decimal' ? f.dec : format === 'percent' ? f.pct : f.dec; r.secondary = format === 'both' ? f.pct : '';
    return r;
  }

  /* opts: { mode: 'z'|'raw', a, b, mean, sd, decimals, format } */
  function solve(opts) {
    opts = opts || {};
    var mode = opts.mode === 'raw' ? 'raw' : 'z';
    var dec = (opts.decimals === undefined || opts.decimals === null || opts.decimals === '') ? 4 : Math.floor(Number(opts.decimals));
    if (!isFinite(dec) || dec < 0 || dec > 12) return { ok: false, error: 'Decimal places must be a whole number from 0 to 12.', field: 'decimals' };
    var format = ['both', 'decimal', 'percent', 'scientific'].indexOf(opts.format) >= 0 ? opts.format : 'both';
    var pa = parseBound(opts.a, 'a'), pb = parseBound(opts.b, 'b'), pm = null, ps = null, miss = [];
    var nameA = mode === 'raw' ? 'the left boundary (x\u2081)' : 'the left boundary (z\u2081)', nameB = mode === 'raw' ? 'the right boundary (x\u2082)' : 'the right boundary (z\u2082)';
    if (pa.empty) miss.push(nameA); if (pb.empty) miss.push(nameB);
    if (mode === 'raw') { pm = Z.parseNumber(opts.mean, 'mean'); ps = Z.parseNumber(opts.sd, 'sd'); if (pm.empty) miss.push('the mean (\u03bc)'); if (ps.empty) miss.push('the standard deviation (\u03c3)'); }
    if (pa.ok === false && !pa.empty) return pa; if (pb.ok === false && !pb.empty) return pb;
    if (pm && pm.ok === false && !pm.empty) return pm; if (ps && ps.ok === false && !ps.empty) return ps;
    if (miss.length) return { ok: false, empty: true, error: 'Enter ' + miss.join(', ') + '.', hint: 'Enter ' + miss.join(', ') + '.' };
    if (mode === 'raw') {
      if (ps.n === 0n) return { ok: false, field: 'sd', error: 'The standard deviation cannot be zero: the boundaries cannot be standardised (division by zero). Enter a value greater than zero.' };
      if (ps.n < 0n) return { ok: false, field: 'sd', error: 'The standard deviation must be greater than zero. A spread cannot be negative.' };
    }
    /* order the boundaries; infinities sort to the ends */
    var key = function (p) { return p.inf ? p.inf * Infinity : Z.ratToDouble(p); };
    var cmp = function (p, q) { if (p.inf || q.inf) { var x = p.inf ? p.inf : 0, y = q.inf ? q.inf : 0; if (x !== y) return x < y ? -1 : 1; if (x !== 0) return 0; } var d = p.n * q.d - q.n * p.d; return d < 0n ? -1 : d > 0n ? 1 : 0; };
    if (pa.inf && pb.inf && pa.inf === pb.inf) return { ok: false, field: 'a', error: 'Both boundaries are ' + pa.text + '. Enter at least one finite boundary, or use \u2212\u221e and +\u221e for the whole distribution.' };
    var swapped = false, c = cmp(pa, pb);
    if (c > 0) { var t = pa; pa = pb; pb = t; swapped = true; }
    var z1r = null, z2r = null, z1, z2, z1t, z2t, rawT1, rawT2;
    function stand(p, side) {
      if (p.inf) return { z: p.inf * Infinity, t: p.text, raw: p.text };
      var zr = mode === 'raw' ? ratNorm(p, pm, ps) : { n: p.n, d: p.d };
      return { z: Z.ratToDouble(zr), t: Z.ratToFixed(zr, Math.max(dec, 2), false), raw: Z.plain({ n: p.n, d: p.d }), zr: zr };
    }
    function ratNorm(x, m, s) { /* (x - m) / s as a rational, s > 0 */ var n = x.n * m.d - m.n * x.d, d = x.d * m.d * s.n; var dd = s.d; n = n * dd; var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
    function gcd(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
    var s1 = stand(pa), s2 = stand(pb);
    z1 = s1.z; z2 = s2.z; z1t = s1.t; z2t = s2.t; rawT1 = s1.raw; rawT2 = s2.raw;
    if (Math.abs(z1) > 1e150 && isFinite(z1) || Math.abs(z2) > 1e150 && isFinite(z2)) return { ok: false, error: 'A boundary standardises to a z-score beyond 10^150, which is far outside any normal tail. Enter closer boundaries.' };
    var equal = c === 0;
    /* areas */
    var lowerV = z1 === -Infinity ? 0 : N.cdf(z1), upperV = z2 === Infinity ? 0 : N.sf(z2), between, logB, logL, logU;
    if (equal) { between = 0; }
    else if (z1 === -Infinity && z2 === Infinity) between = 1;
    else if (z1 === -Infinity) between = N.cdf(z2);
    else if (z2 === Infinity) between = N.sf(z1);
    else between = N.between(z1, z2);
    if (isFinite(z1) && Math.abs(z1) > 37) logL = z1 < 0 ? logQ(z1) : undefined;
    if (isFinite(z2) && Math.abs(z2) > 37) logU = z2 > 0 ? logQ(z2) : undefined;
    /* between that underflows: both boundaries on one side, far out */
    if (!equal && between === 0 && isFinite(z1) && isFinite(z2)) {
      var lo = z2 <= 0 ? -z2 : z1, hi = z2 <= 0 ? -z1 : z2; if (z1 < 0 && z2 > 0) lo = 0;
      var la = logQ(lo), lb = logQ(hi); if (isFinite(la) && isFinite(lb) && la > lb) logB = lSub(la, lb);
    }
    if (!equal && between === 0 && (z1 === -Infinity || z2 === Infinity)) { logB = z1 === -Infinity ? (z2 < 0 ? logQ(z2) : undefined) : (z1 > 0 ? logQ(z1) : undefined); }
    var outsideV = lowerV + upperV, logO;
    if (equal) outsideV = 1;
    if (!equal && outsideV === 0) { var ll = logL !== undefined ? logL : (lowerV > 0 ? Math.log10(lowerV) : -Infinity), lu = logU !== undefined ? logU : (upperV > 0 ? Math.log10(upperV) : -Infinity); if (isFinite(ll) && isFinite(lu)) logO = ll >= lu ? lAdd(ll, lu) : lAdd(lu, ll); else logO = isFinite(ll) ? ll : lu; }
    var A = {
      between: area('Probability between', between, dec, format, logB), outside: area('Probability outside', outsideV, dec, format, logO),
      lower: area('Lower tail, P(Z < z\u2081)', lowerV, dec, format, logL), upper: area('Upper tail, P(Z > z\u2082)', upperV, dec, format, logU)
    };
    var width = (isFinite(z1) && isFinite(z2)) ? z2 - z1 : Infinity;
    var contains = (z1 < 0 || z1 === -Infinity) && (z2 > 0 || z2 === Infinity), onEdge = z1 === 0 || z2 === 0;
    var q = function (v) { return v >= 1e-6 || v === 0 ? v.toFixed(Math.min(14, dec + 4)) : v.toExponential(4); };
    var steps = [];
    if (mode === 'raw') {
      steps.push('Standardise each boundary with z = (x \u2212 \u03bc) / \u03c3, where \u03bc = ' + Z.plain(pm) + ' and \u03c3 = ' + Z.plain(ps) + '.');
      steps.push('Left boundary: z\u2081 = (' + rawT1 + ' \u2212 ' + Z.plain(pm) + ') / ' + Z.plain(ps) + ' = ' + z1t + '. Right boundary: z\u2082 = (' + rawT2 + ' \u2212 ' + Z.plain(pm) + ') / ' + Z.plain(ps) + ' = ' + z2t + '.');
    } else steps.push('The boundaries are already z-scores: z\u2081 = ' + z1t + ' and z\u2082 = ' + z2t + '.');
    steps.push('Lower tail: P(Z < z\u2081) = \u03a6(' + z1t + ') = ' + A.lower.dec + '. Upper tail: P(Z > z\u2082) = 1 \u2212 \u03a6(' + z2t + ') = ' + A.upper.dec + '.');
    steps.push(equal ? 'The boundaries are equal, so the interval is a single point and its probability is 0 for a continuous distribution.' : 'Probability between: P(z\u2081 < Z < z\u2082) = \u03a6(z\u2082) \u2212 \u03a6(z\u2081) = ' + A.between.dec + ' (' + A.between.pct + ').');
    steps.push('Probability outside: lower tail + upper tail = ' + A.outside.dec + ', and between + outside = 1.');
    var notes = ['These areas are exact for the standard normal distribution. For raw scores they apply only if the variable is approximately normal with the stated mean and standard deviation.',
      'For a continuous distribution, P(z\u2081 < Z < z\u2082) equals P(z\u2081 \u2264 Z \u2264 z\u2082): the endpoints carry no probability.'];
    if (swapped) notes.unshift('The left boundary was larger than the right one, so the two were swapped.');
    return {
      ok: true, mode: mode, decimals: dec, format: format, swapped: swapped, equal: equal,
      bounds: { z1: z1, z2: z2, z1Text: z1t, z2Text: z2t, raw1: rawT1, raw2: rawT2 }, areas: A, widthZ: width, containsMean: contains && !onEdge, meanOnEdge: onEdge,
      steps: steps, notes: notes, intervalText: mode === 'raw' ? '(' + rawT1 + ', ' + rawT2 + ')' : '(' + z1t + ', ' + z2t + ')'
    };
  }
  root.ZB = { solve: solve, parseBound: parseBound };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ZB;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
