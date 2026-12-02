/* Elecmetric Normal Distribution Engine (shared by every Z-Score & Normal Distribution mode).
   Standard normal: pdf, cdf (left tail), sf (right tail), central and two-tailed areas, area between two points, and the inverse cdf (quantile).
   No hardcoded z-table. erfc is computed two ways that meet at |x| = 1.5:
     |x| < 1.5   the all-positive series  erf(x) = 2/sqrt(pi) * exp(-x^2) * sum_{n>=0} 2^n x^(2n+1) / (1*3*5*...*(2n+1))   (no cancellation)
     |x| >= 1.5  the continued fraction   erfc(x) = exp(-x^2)/sqrt(pi) * 1/(x + (1/2)/(x + 1/(x + (3/2)/(x + 2/(x + ...)))))   (evaluated by the modified Lentz method)
   Tails are computed directly (never as 1 - cdf), so Phi(-8) = 6.2209605742717841e-16 keeps full relative accuracy, down to the double-precision limit (about z = -37.5).
   logTail10(z) returns log10 of the one-sided tail beyond |z| and stays finite for any z (used when the tail underflows to 0).
   invCdf(p): Acklam's rational approximation (relative error about 1e-9) followed by Halley refinement against the accurate tail functions, which gives full double precision
   for 1e-300 < p < 1 - 1e-16.  invSf(p) is invCdf(1 - p) computed without cancellation.
   Works in Node (module.exports) and in the browser (global NORM). */
(function (root) {
  'use strict';
  var SQRT2 = Math.SQRT2, SQRT2PI = Math.sqrt(2 * Math.PI), SQRTPI = Math.sqrt(Math.PI), LN10 = Math.LN10;

  /* ---- erf / erfc ---- */
  function erfSeries(x) { /* |x| < 1.5 */
    var term = x, sum = x, n = 0, x2 = x * x;
    while (Math.abs(term) > 1e-18 * Math.abs(sum) && n < 200) { n++; term *= 2 * x2 / (2 * n + 1); sum += term; }
    return 2 / SQRTPI * Math.exp(-x2) * sum;
  }
  /* continued fraction K = 1/(x + (1/2)/(x + 1/(x + (3/2)/(x + ...)))), x >= 1.5; returns the fraction part (without exp(-x^2)/sqrt(pi)) */
  function erfcCF(x) {
    var tiny = 1e-300, f = x, C = x, D = 0, k, a, delta;
    if (f === 0) f = tiny;
    for (k = 1; k < 2000; k++) {
      a = k / 2;
      D = x + a * D; if (D === 0) D = tiny;
      C = x + a / C; if (C === 0) C = tiny;
      D = 1 / D; delta = C * D; f *= delta;
      if (Math.abs(delta - 1) < 1e-16) break;
    }
    return 1 / f;
  }
  /* exp(-x^2) without the rounding error of forming x*x: split x = xh + (x - xh) with xh a multiple of 1/16 (so xh*xh is exact) */
  function expNegSq(x) { var xh = Math.trunc(x * 16) / 16, d = (x - xh) * (x + xh); return Math.exp(-xh * xh) * Math.exp(-d); }
  function erfc(x) {
    if (x !== x) return NaN;
    if (x === Infinity) return 0; if (x === -Infinity) return 2;
    var ax = Math.abs(x), r;
    if (ax < 1.5) { r = 1 - erfSeries(x); return r; }
    if (ax > 27.3) r = 0; else r = expNegSq(ax) / SQRTPI * erfcCF(ax);
    return x > 0 ? r : 2 - r;
  }
  function erf(x) { var ax = Math.abs(x); if (ax < 1.5) return erfSeries(x); var r = 1 - erfc(ax); return x < 0 ? -r : r; }

  /* ---- standard normal ---- */
  /* exp(-z^2/2) without the rounding error of forming z*z: z = zh + (z - zh) with zh a multiple of 1/16, so zh*zh is exact */
  function expNegHalfSq(z) { var a = Math.abs(z), h = Math.trunc(a * 16) / 16, d = (a - h) * (a + h); return Math.exp(-h * h / 2) * Math.exp(-d / 2); }
  var T = 2.1;  /* below T the erf series is used, from T up the Mills-ratio continued fraction */
  /* Mills ratio continued fraction: Q(z) = phi(z) / (z + 1/(z + 2/(z + 3/(z + ...)))), z >= T. Returns 1/(z + 1/(z + ...)) by modified Lentz. */
  function mills(z) {
    var tiny = 1e-300, f = z, C = z, D = 0, k, delta;
    for (k = 1; k < 3000; k++) {
      D = z + k * D; if (D === 0) D = tiny;
      C = z + k / C; if (C === 0) C = tiny;
      D = 1 / D; delta = C * D; f *= delta;
      if (Math.abs(delta - 1) < 1e-16) break;
    }
    return 1 / f;
  }
  function pdf(z) { return expNegHalfSq(z) / SQRT2PI; }
  function upper(a) { return expNegHalfSq(a) / SQRT2PI * mills(a); } /* Q(a) for a >= T */
  function cdf(z) { /* P(Z <= z) */
    if (z <= -T) return upper(-z);
    if (z >= T) return 1 - upper(z);
    return 0.5 * erfc(-z / SQRT2);
  }
  function sf(z) { /* P(Z >= z) */
    if (z >= T) return upper(z);
    if (z <= -T) return 1 - upper(-z);
    return 0.5 * erfc(z / SQRT2);
  }
  function central(z) { var a = Math.abs(z); return a >= T ? 1 - 2 * upper(a) : erf(a / SQRT2); }      /* P(-|z| <= Z <= |z|) */
  function twoTail(z) { var a = Math.abs(z); return a >= T ? 2 * upper(a) : erfc(a / SQRT2); }          /* P(|Z| >= |z|) */
  /* area from 0 to |z|: P(0 <= Z <= |z|) */
  function areaZeroTo(z) { var a = Math.abs(z); return a >= T ? 0.5 - upper(a) : 0.5 * erf(a / SQRT2); }
  /* P(a < Z < b), a <= b, computed from whichever tails avoid cancellation */
  function between(a, b) {
    if (a > b) { var t = a; a = b; b = t; }
    if (a >= 0) return sf(a) - sf(b);
    if (b <= 0) return cdf(b) - cdf(a);
    return 1 - cdf(a) - sf(b);
  }
  /* log10 of the one-sided tail P(Z >= |z|); finite for every z */
  function logTail10(z) {
    var a = Math.abs(z);
    if (a < T) return Math.log(0.5 * erfc(a / SQRT2)) / LN10;
    return (-a * a / 2 - Math.log(SQRT2PI) + Math.log(mills(a))) / LN10;
  }

  /* ---- inverse ---- */
  var A = [-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02, 1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00];
  var B = [-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02, 6.680131188771972e+01, -1.328068155288572e+01];
  var C = [-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00, -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00];
  var D = [7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00, 3.754408661907416e+00];
  function acklam(p) {
    var q, r;
    if (p < 0.02425) { q = Math.sqrt(-2 * Math.log(p)); return (((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) / ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1); }
    if (p > 1 - 0.02425) { q = Math.sqrt(-2 * Math.log(1 - p)); return -(((((C[0] * q + C[1]) * q + C[2]) * q + C[3]) * q + C[4]) * q + C[5]) / ((((D[0] * q + D[1]) * q + D[2]) * q + D[3]) * q + 1); }
    q = p - 0.5; r = q * q;
    return (((((A[0] * r + A[1]) * r + A[2]) * r + A[3]) * r + A[4]) * r + A[5]) * q / (((((B[0] * r + B[1]) * r + B[2]) * r + B[3]) * r + B[4]) * r + 1);
  }
  /* z such that P(Z <= z) = p, 0 < p < 1.  Works on the smaller tail so that p near 1 does not lose digits. */
  function invCdf(p) {
    if (!(p > 0 && p < 1)) { if (p === 0) return -Infinity; if (p === 1) return Infinity; return NaN; }
    if (p === 0.5) return 0;
    if (p > 0.5) return -invCdf(1 - p); /* 1 - p is exact for p >= 0.5 in binary floating point */
    var z = acklam(p), i, e, u;
    for (i = 0; i < 4; i++) { /* Halley step on f(z) = cdf(z) - p, z <= 0 so cdf is the accurate tail */
      e = cdf(z) - p; u = e * SQRT2PI * Math.exp(z * z / 2);
      var dz = u / (1 + z * u / 2);
      z -= dz; if (Math.abs(dz) < 1e-16 * Math.max(1, Math.abs(z))) break;
    }
    return z;
  }
  /* z >= 0 such that P(0 <= Z <= z) = d, 0 < d < 1/2. Solves the area from the mean directly (Newton on 0.5 erf(z / sqrt 2), which is accurate for small z),
     so d near 0 (or a left-tail probability near 1/2, a central probability near 0, a two-tailed probability near 1) keeps full relative accuracy instead of losing digits to 0.5 - d.
     The area from the mean is concave and increasing, so Newton started at sqrt(2 pi) d (a lower bound) climbs monotonically to the root. */
  function invZeroTo(d) {
    if (!(d > 0 && d < 0.5)) return d === 0 ? 0 : NaN;
    var z = SQRT2PI * d, i, dz, g;
    for (i = 0; i < 60; i++) { g = 0.5 * erf(z / SQRT2); dz = (d - g) * SQRT2PI * Math.exp(z * z / 2); z += dz; if (Math.abs(dz) <= 1e-16 * z) break; }
    return z;
  }
  /* z such that P(Z >= z) = p (right-tail probability) */
  function invSf(p) { if (!(p > 0 && p < 1)) { if (p === 0) return Infinity; if (p === 1) return -Infinity; return NaN; } return -invCdf(p); }

  root.NORM = {
    erf: erf, erfc: erfc, pdf: pdf, cdf: cdf, sf: sf, central: central, twoTail: twoTail, areaZeroTo: areaZeroTo, between: between,
    logTail10: logTail10, invCdf: invCdf, invSf: invSf, invZeroTo: invZeroTo
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.NORM;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
