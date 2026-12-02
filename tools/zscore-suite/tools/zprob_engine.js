/* Elecmetric Z-Score Calculator: engine for Mode 02 (Z-Score to Probability).
   From one z-score it returns every standard-normal area a z-table is used for:
     left tail      P(Z <= z)               = Phi(z)
     right tail     P(Z >= z)               = 1 - Phi(z)
     central        P(-|z| <= Z <= |z|)     = 2 Phi(|z|) - 1
     two-tailed     P(|Z| >= |z|)           = 2 [1 - Phi(|z|)]
     mean to z      P(0 <= Z <= |z|)        = Phi(|z|) - 1/2          (the "area from zero" table convention)
   plus the percentile, the density at z, and the z-table conversion (left = 0.5 +/- area from zero).
   z is read exactly (decimals, fractions, mixed numbers, scientific notation, grouped digits) through ZS.parseNumber (tools/zscore_engine.js).
   Every area is computed from the tail directly (tools/normal_engine.js), never as 1 - something close to 1, so tiny probabilities keep full precision;
   a tail that underflows a double is reported as mantissa x 10^exponent from its logarithm.
   Output formats: 'both' (decimal and percent), 'decimal', 'percent', 'scientific' (every area as d.ddd x 10^e with `decimals` digits after the point).
   Works in Node (module.exports, requires ./normal_engine.js and ./zscore_engine.js) and in the browser (globals ZP, after NORM and ZS). */
(function (root) {
  'use strict';
  var isNode = (typeof require === 'function' && typeof module !== 'undefined' && module.exports);
  var N = isNode ? require('./normal_engine.js') : root.NORM, Z = isNode ? require('./zscore_engine.js') : root.ZS;
  var MAX_DEC = 12;

  function sciText(p, log10, dec) {
    if (p === 0 && log10 !== undefined && isFinite(log10)) {
      var e = Math.floor(log10), m = Math.pow(10, log10 - e), ms = m.toFixed(dec);
      if (parseFloat(ms) >= 10) { ms = (1).toFixed(dec); e++; }
      return '\u2248 ' + ms + ' \u00d7 10^' + e;
    }
    if (p === 0) return '0';
    var t = p.toExponential(dec), k = t.indexOf('e'), ex = parseInt(t.slice(k + 1), 10);
    return t.slice(0, k) + ' \u00d7 10^' + ex;
  }

  /* opts: { z (string or number), decimals 0..12, format } */
  function solve(opts) {
    opts = opts || {};
    var dec = (opts.decimals === undefined || opts.decimals === null || opts.decimals === '') ? 4 : Math.floor(Number(opts.decimals));
    if (!isFinite(dec) || dec < 0 || dec > MAX_DEC) return { ok: false, error: 'Decimal places must be a whole number from 0 to ' + MAX_DEC + '.', field: 'decimals' };
    var format = ['both', 'decimal', 'percent', 'scientific'].indexOf(opts.format) >= 0 ? opts.format : 'both';
    var pz = Z.parseNumber(opts.z, 'z');
    if (pz.empty) return { ok: false, empty: true, error: 'Enter a z-score.', hint: 'Enter a z-score, for example 1.5, \u22121.96 or 3/2.' };
    if (!pz.ok) return pz;
    var z = Z.ratToDouble(pz), zr = { n: pz.n, d: pz.d };
    var a = Math.abs(z), finite = isFinite(z) && a < 1e150;
    if (!finite) return { ok: false, error: 'That z-score is far beyond any normal tail (|z| above 10^150). Enter a smaller value.', field: 'z' };
    var zText = Z.ratToFixed(zr, Math.max(dec, 2), false), zShow = (pz.n > 0n ? '' : '') + zText;
    var lt = a > 37 ? N.logTail10(z) : undefined, ltTwo = lt !== undefined ? lt + Math.log10(2) : undefined;
    var A = {
      left: N.cdf(z), right: N.sf(z), central: N.central(z), twoTail: N.twoTail(z), zeroTo: N.areaZeroTo(z)
    };
    var logs = { left: z < 0 ? lt : undefined, right: z > 0 ? lt : undefined, central: undefined, twoTail: ltTwo, zeroTo: undefined };
    var names = { left: 'Left tail, P(Z \u2264 z)', right: 'Right tail, P(Z \u2265 z)', central: 'Central, P(\u2212|z| \u2264 Z \u2264 |z|)', twoTail: 'Two-tailed, P(|Z| \u2265 |z|)', zeroTo: 'Area from the mean to z, P(0 \u2264 Z \u2264 |z|)' };
    var out = {};
    Object.keys(A).forEach(function (k) {
      var f = Z.fmtProb(A[k], dec, logs[k]);
      out[k] = { name: names[k], value: A[k], dec: f.dec, pct: f.pct, sci: sciText(A[k], logs[k], dec), log10: f.log10 };
      out[k].primary = format === 'scientific' ? out[k].sci : format === 'decimal' ? out[k].dec : format === 'percent' ? out[k].pct : out[k].dec;
      out[k].secondary = format === 'both' ? out[k].pct : '';
    });
    var lp = A.left * 100;
    var percentile = lp >= 1e-4 ? lp.toFixed(dec) + Z.ordinal(lp) + ' percentile' : 'percentile \u2248 ' + out.left.pct.replace('%', '').replace('\u2248 ', '');
    var d6 = function (v) { return v >= 1e-6 ? v.toFixed(Math.min(Math.max(dec + 2, 6), 14)) : sciText(v, undefined, 4); };
    var zs = zText, az = Z.ratToFixed({ n: pz.n < 0n ? -pz.n : pz.n, d: pz.d }, Math.max(dec, 2), false);
    var steps = [
      'Write the standard-score probabilities in terms of the standard normal CDF \u03a6: left tail \u03a6(z), right tail 1 \u2212 \u03a6(z), central 2\u03a6(|z|) \u2212 1, two-tailed 2[1 \u2212 \u03a6(|z|)].',
      'Evaluate \u03a6 at z = ' + zText + ' with a numerical normal-CDF algorithm (no table lookup): \u03a6(' + zs + ') = ' + out.left.dec + '.',
      'Right tail: P(Z \u2265 ' + zs + ') = 1 \u2212 \u03a6(' + zs + ') = ' + out.right.dec + (A.right === A.left ? ' (the same, by symmetry at z = 0)' : '') + '.',
      'Central: P(\u2212' + az + ' \u2264 Z \u2264 ' + az + ') = 2\u03a6(' + az + ') \u2212 1 = ' + out.central.dec + '.',
      'Two-tailed: P(|Z| \u2265 ' + az + ') = 2[1 \u2212 \u03a6(' + az + ')] = ' + out.twoTail.dec + ', which is 1 \u2212 central.',
      'Area from the mean: P(0 \u2264 Z \u2264 ' + az + ') = \u03a6(' + az + ') \u2212 0.5 = ' + out.zeroTo.dec + '.'
    ];
    var tableNote = z === 0 ? 'At z = 0 the area from the mean is 0 and the left-tail probability is exactly 0.5.'
      : 'If your z-table lists the area from zero (0.5 + area gives the left tail): for z = ' + zText + ', area from zero = ' + out.zeroTo.dec + ', so the left-tail probability is ' + (z > 0 ? '0.5 + ' + out.zeroTo.dec : '0.5 \u2212 ' + out.zeroTo.dec) + ' = ' + out.left.dec + '.';
    var notes = ['These probabilities are exact for the standard normal distribution. They apply to real data only if the data are approximately normal; a z-score alone does not show that.',
      'Two-sided and one-sided are different: the two-tailed area is twice the one-tailed area beyond |z|, and a 95% one-sided cutoff (z \u2248 1.6449) is not the 95% central cutoff (z \u2248 1.9600).'];
    return { ok: true, z: z, zText: zText, zSigned: (z > 0 ? '+' : z < 0 ? '\u2212' : '') + zText.replace(/^-/, ''), absZ: a, decimals: dec, format: format, areas: out, percentile: percentile, pdf: N.pdf(z), tableNote: tableNote, steps: steps, notes: notes, d6: d6(A.left) };
  }
  root.ZP = { solve: solve, sciText: sciText };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ZP;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
