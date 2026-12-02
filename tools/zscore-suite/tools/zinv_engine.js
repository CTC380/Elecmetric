/* Elecmetric Z-Score Calculator: engine for Mode 03 (Probability to Z-Score).
   Finds the z-score (critical value) from a probability, percentile or confidence level with the inverse standard normal CDF (tools/normal_engine.js: invCdf / invSf).
   Input kinds:
     left        P(Z <= z) = p                 z = PhiInv(p)
     right       P(Z >= z) = p                 z = -PhiInv(p)
     central     P(-z <= Z <= z) = c           z = PhiInv((1 + c) / 2)           (returns +/- z)
     twoTailed   P(|Z| >= z) = alpha           z = PhiInv(1 - alpha / 2)         (returns +/- z)
     percentile  the pth percentile            same as left, with p in percent
     ci          two-sided confidence level    same as central                   (also reports the one-sided value at the same level)
     ci1         one-sided confidence level    z = PhiInv(c)
   The probability is read exactly (decimal, fraction, mixed number, scientific notation, optional % sign) as a rational number, and the tail that goes into the inverse is formed
   from that rational (1 - p, (1 - c) / 2, alpha / 2 ...), so 0.999999999 or 99.9999999% does not lose digits to subtraction in floating point.
   p must be strictly between 0 and 1 (0% and 100%): z would be infinite. `unit` is 'decimal' (0 to 1) or 'percent' (0 to 100); a % sign in the text forces percent.
   critical(): the common-confidence-level table (80, 90, 95, 98, 99, 99.9 %), two-sided and one-sided, computed with the same inverse (nothing hardcoded).
   Works in Node (module.exports, requires ./normal_engine.js and ./zscore_engine.js) and in the browser (globals ZI, after NORM and ZS). */
(function (root) {
  'use strict';
  var isNode = (typeof require === 'function' && typeof module !== 'undefined' && module.exports);
  var N = isNode ? require('./normal_engine.js') : root.NORM, Z = isNode ? require('./zscore_engine.js') : root.ZS;
  var KINDS = {
    left: { name: 'Left-tail probability', sym: 'P(Z \u2264 z)', pct: false, sym2: false },
    right: { name: 'Right-tail probability', sym: 'P(Z \u2265 z)', pct: false, sym2: false },
    central: { name: 'Central probability', sym: 'P(\u2212z \u2264 Z \u2264 z)', pct: false, sym2: true },
    twoTailed: { name: 'Two-tailed probability (\u03b1)', sym: 'P(|Z| \u2265 z)', pct: false, sym2: true },
    percentile: { name: 'Percentile', sym: 'percentile of z', pct: true, sym2: false },
    ci: { name: 'Confidence level, two-sided', sym: 'central probability', pct: true, sym2: true },
    ci1: { name: 'Confidence level, one-sided', sym: 'P(Z \u2264 z)', pct: true, sym2: false }
  };
  function babs(a) { return a < 0n ? -a : a; }
  function gcd(a, b) { a = babs(a); b = babs(b); while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
  function rat(n, d) { if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
  function sub(a, b) { return rat(a.n * b.d - b.n * a.d, a.d * b.d); }
  function mul(a, b) { return rat(a.n * b.n, a.d * b.d); }
  var ONE = { n: 1n, d: 1n }, HALF = { n: 1n, d: 2n };
  function dbl(r) { return Z.ratToDouble(r); }
  function fixed(v, dec) { return (v === 0 ? 0 : v).toFixed(dec); }
  function sgn(v, dec) { var t = fixed(v, dec); return /[1-9]/.test(t) ? (v > 0 ? '+' : '\u2212') + t.replace('-', '') : t.replace('-', ''); }

  /* z for a tail: tailSmall is the exact probability (< 1/2 side) as a rational; returns the positive z with P(Z >= z) = tailSmall */
  function zFromTail(t) { return N.invSf(dbl(t)); }
  /* z >= 0 from an area from the mean d (exact rational, 0 < d < 1/2): solved directly when small, through the tail 1/2 - d otherwise */
  var FIFTH = { n: 1n, d: 5n };
  function zFromD(d) { return (d.n * FIFTH.d < FIFTH.n * d.d) ? N.invZeroTo(dbl(d)) : N.invSf(dbl(sub(HALF, d))); }
  /* z for a left-tail probability p given as a rational: |p - 1/2| small is solved from the mean */
  function zLeft(p) { var dd = sub(p, HALF), neg = dd.n < 0n; if (dd.n === 0n) return 0; var mag = neg ? rat(-dd.n, dd.d) : dd; if (mag.n * FIFTH.d < FIFTH.n * mag.d) return (neg ? -1 : 1) * N.invZeroTo(dbl(mag)); return neg ? -N.invSf(dbl(p)) : N.invSf(dbl(sub(ONE, p))); }

  /* opts: { kind, p (string or number), unit: 'decimal'|'percent', decimals 0..12 } */
  function solve(opts) {
    opts = opts || {};
    var kind = KINDS[opts.kind] ? opts.kind : 'left', K = KINDS[kind];
    var dec = (opts.decimals === undefined || opts.decimals === null || opts.decimals === '') ? 4 : Math.floor(Number(opts.decimals));
    if (!isFinite(dec) || dec < 0 || dec > 12) return { ok: false, error: 'Decimal places must be a whole number from 0 to 12.', field: 'decimals' };
    var unit = opts.unit === 'percent' ? 'percent' : (opts.unit === 'decimal' ? 'decimal' : (K.pct ? 'percent' : 'decimal'));
    var txt = String(opts.p === undefined || opts.p === null ? '' : opts.p).trim(), pctSign = false;
    if (/%$/.test(txt)) { pctSign = true; txt = txt.replace(/\s*%$/, ''); }
    var pr = Z.parseNumber(txt, 'p');
    if (pr.empty) return { ok: false, empty: true, error: 'Enter a probability.', hint: 'Enter a probability, for example ' + (unit === 'percent' ? '95 or 97.5%' : '0.95') + '.' };
    if (!pr.ok) return pr;
    var usePct = pctSign || unit === 'percent', p = rat(pr.n, pr.d);
    if (usePct) p = rat(p.n, p.d * 100n);
    var shown = Z.plain(pr) + (usePct ? '%' : '');
    if (p.n <= 0n || p.n >= p.d) {
      var edge = p.n === 0n || p.n === p.d;
      return { ok: false, field: 'p', error: edge ? 'A probability of exactly 0 or 1 (0% or 100%) corresponds to z = \u2212\u221e or +\u221e, so there is no finite z-score. Enter a value strictly between 0 and 1 (0% to 100%).' : 'A probability must be between 0 and 1 (0% and 100%). \u201c' + shown + '\u201d is outside that range.' };
    }
    var q = sub(ONE, p), zv, tail, steps = [], left, lText;
    var pT = Z.ratToFixed(p, Math.min(12, Math.max(dec + 2, 6)), false);
    switch (kind) {
      case 'left': case 'percentile': case 'ci1':
        zv = zLeft(p);
        steps.push('The ' + K.name.toLowerCase() + ' is p = ' + pT + (kind === 'left' ? '' : ' (' + shown + ')') + ', and we need z with \u03a6(z) = p.');
        steps.push('Apply the inverse standard normal CDF: z = \u03a6\u207b\u00b9(' + pT + ').');
        break;
      case 'right':
        zv = -zLeft(p);
        steps.push('The right-tail probability is p = ' + pT + ', so the left-tail probability is 1 \u2212 p = ' + Z.ratToFixed(q, Math.min(12, Math.max(dec + 2, 6)), false) + '.');
        steps.push('Apply the inverse standard normal CDF: z = \u03a6\u207b\u00b9(1 \u2212 p).');
        break;
      case 'central': case 'ci':
        tail = mul(q, HALF); zv = zFromD(sub(HALF, tail));
        steps.push('The central probability is c = ' + pT + ', so each tail holds (1 \u2212 c) / 2 = ' + Z.ratToFixed(tail, Math.min(14, Math.max(dec + 3, 8)), false) + '.');
        steps.push('The critical value is z = \u03a6\u207b\u00b9((1 + c) / 2) = \u03a6\u207b\u00b9(1 \u2212 ' + Z.ratToFixed(tail, Math.min(14, Math.max(dec + 3, 8)), false) + '); the interval is \u2212z to +z.');
        break;
      case 'twoTailed':
        tail = mul(p, HALF); zv = zFromD(sub(HALF, tail));
        steps.push('The two-tailed probability is \u03b1 = ' + pT + ', so each tail holds \u03b1 / 2 = ' + Z.ratToFixed(tail, Math.min(14, Math.max(dec + 3, 8)), false) + '.');
        steps.push('The critical value is z = \u03a6\u207b\u00b9(1 \u2212 \u03b1 / 2); the two cut-offs are \u2212z and +z.');
        break;
    }
    var az = Math.abs(zv), symmetric = K.sym2;
    var zr = symmetric ? az : zv;
    steps.push('Result: z = ' + (symmetric ? '\u00b1' + fixed(az, dec) : sgn(zv, dec)) + '.');
    /* check by running the probability forward */
    var chk = {};
    chk.left = N.cdf(zr); chk.right = N.sf(zr); chk.central = N.central(zr); chk.twoTail = N.twoTail(zr);
    var back = kind === 'left' || kind === 'percentile' || kind === 'ci1' ? chk.left : kind === 'right' ? chk.right : kind === 'central' || kind === 'ci' ? chk.central : chk.twoTail;
    steps.push('Check: running z forward through the CDF gives ' + K.sym + ' = ' + back.toFixed(Math.min(14, Math.max(dec + 4, 8))) + (usePct ? ' (' + (back * 100).toFixed(Math.min(12, Math.max(dec + 2, 6))) + '%)' : '') + '.');
    var extra = null;
    if (kind === 'ci') { extra = { text: 'The one-sided critical value at the same confidence level is z = ' + fixed(N.invSf(dbl(sub(ONE, p))), dec) + ' (a one-sided ' + shown + ' bound), not \u00b1' + fixed(az, dec) + '.', oneSided: N.invSf(dbl(sub(ONE, p))) }; }
    if (kind === 'ci1') { extra = { text: 'A two-sided interval at the same ' + shown + ' confidence level uses z = \u00b1' + fixed(zFromTail(mul(sub(ONE, p), HALF)), dec) + ' instead.', twoSided: zFromTail(mul(sub(ONE, p), HALF)) }; }
    var notes = ['The inverse normal CDF gives the z-score for the stated probability under the standard normal distribution. For real data it applies only when the data are approximately normal.',
      'One-sided and two-sided critical values differ: for 95%, the one-sided value is about 1.6449 and the two-sided (central) value is about 1.9600.'];
    return {
      ok: true, kind: kind, kindName: K.name, symbol: K.sym, symmetric: symmetric, decimals: dec, unit: usePct ? 'percent' : 'decimal', input: shown, probability: dbl(p),
      z: zr, zText: symmetric ? '\u00b1' + fixed(az, dec) : sgn(zv, dec), zAbs: az, zNegative: symmetric ? -az : null,
      forward: { left: chk.left, right: chk.right, central: chk.central, twoTail: chk.twoTail, backCheck: back },
      steps: steps, extra: extra, notes: notes, shown: shown
    };
  }

  var LEVELS = ['0.80', '0.90', '0.95', '0.98', '0.99', '0.999'];
  function critical(dec) {
    dec = dec === undefined ? 4 : dec;
    return LEVELS.map(function (c) {
      var pr = Z.parseNumber(c), cc = rat(pr.n, pr.d), al = sub(ONE, cc);
      var two = zFromTail(mul(al, HALF)), one = zFromTail(al);
      return { confidence: (parseFloat(c) * 100).toString().replace(/(\.\d*?)0+$/, '$1') + '%', alpha: Z.ratToFixed(al, 3, false).replace(/0+$/, '').replace(/\.$/, ''), twoSided: two, oneSided: one, twoText: '\u00b1' + two.toFixed(dec), oneText: one.toFixed(dec) };
    });
  }
  root.ZI = { solve: solve, critical: critical, KINDS: KINDS };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ZI;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
