/* Elecmetric Z-Score Calculator: engine for Mode 01 (Raw Score to Z-Score).
   z = (x - mean) / sd, with the mean and standard deviation read as population parameters (mu, sigma) or as sample statistics (x-bar, s).
   Inputs are exact: decimals ("12.5", ".5", "1e-3"), fractions ("3/4", "-7/2"), mixed numbers ("1 1/2") and digit-grouped numbers ("1,250.5", "1,00,000") are read as rational numbers (BigInt),
   so (0.3 - 0.1) / 0.1 is exactly 2, not 1.9999999999999998. z is rounded once, at the end, half away from zero, to the requested number of decimals.
   The standard deviation must be strictly greater than zero. Probabilities and the percentile use the standard normal model (tools/normal_engine.js) and are labelled as such:
   a z-score is a standardised distance and can be calculated for any data, but reading it as a percentile needs an approximately normal distribution.
   Works in Node (module.exports, requires ./normal_engine.js) and in the browser (global ZS, after the global NORM). */
(function (root) {
  'use strict';
  var N = (typeof require === 'function' && typeof module !== 'undefined' && module.exports) ? require('./normal_engine.js') : root.NORM;
  var MAX_DIGITS = 300, MAX_EXP = 300, MIN_DEC = 0, MAX_DEC = 12;
  var MINUS = /[\u2212\u2013\u2014\u2012]/g;

  function fail(msg, field) { return { ok: false, error: msg, field: field || null }; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function babs(a) { return a < 0n ? -a : a; }
  function gcd(a, b) { a = babs(a); b = babs(b); while (b !== 0n) { var t = a % b; a = b; b = t; } return a; }
  function norm(n, d) { if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
  function pow10(k) { return 10n ** BigInt(k); }

  /* Parse one number into a rational {n, d} (d > 0). Returns {ok:true, n, d, text} or an error object. */
  function parseNumber(text, label) {
    var s = String(text === undefined || text === null ? '' : text).replace(MINUS, '-').replace(/\u00a0/g, ' ').trim(), m;
    if (s === '') return { ok: false, empty: true };
    /* mixed number: 1 1/2, -2 3/4 */
    if ((m = /^([+-]?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(s))) {
      if (BigInt(m[4]) === 0n) return fail('The denominator of a fraction cannot be zero (' + s + ').', label);
      var wn = BigInt(m[2]) * BigInt(m[4]) + BigInt(m[3]); var r1 = norm(m[1] === '-' ? -wn : wn, BigInt(m[4]));
      return { ok: true, n: r1.n, d: r1.d, text: s };
    }
    if ((m = /^([+-]?\d+)\s*\/\s*(\d+)$/.exec(s))) {
      if (BigInt(m[2]) === 0n) return fail('The denominator of a fraction cannot be zero (' + s + ').', label);
      var r2 = norm(BigInt(m[1]), BigInt(m[2])); return { ok: true, n: r2.n, d: r2.d, text: s };
    }
    /* digit grouping: 1,250.5 or 1,00,000 */
    if (/^[+-]?\d{1,3}(,\d{2,3})+(\.\d*)?$/.test(s)) s = s.replace(/,/g, '');
    if ((m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(s)) && (m[2] !== '' || (m[3] !== undefined && m[3] !== ''))) {
      var ip = m[2] || '', fp = m[3] || '', ex = m[4] ? parseInt(m[4], 10) : 0;
      if (Math.abs(ex) > MAX_EXP) return fail('The exponent in \u201c' + s.slice(0, 30) + '\u201d is too large (limit \u00b1' + MAX_EXP + ').', label);
      var digs = (ip + fp).replace(/^0+(?=\d)/, '');
      if (digs.length > MAX_DIGITS) return fail('A number can have at most ' + MAX_DIGITS + ' digits.', label);
      var num = BigInt(ip + fp === '' ? '0' : ip + fp), e10 = ex - fp.length, den = 1n;
      if (e10 >= 0) num *= pow10(e10); else den = pow10(-e10);
      if (m[1] === '-') num = -num;
      var r3 = norm(num, den); return { ok: true, n: r3.n, d: r3.d, text: s };
    }
    if (/,/.test(s) && !/\//.test(s)) return fail('\u201c' + s.slice(0, 30) + '\u201d: use a point for the decimal mark, and commas only to group digits (1,250.5). Separate nothing else with commas.', label);
    return fail('\u201c' + s.slice(0, 30) + '\u201d is not a number. Enter a decimal (12.5), a fraction (3/4) or a mixed number (1 1/2).', label);
  }

  /* rational -> double: both parts converted to the nearest double and divided (error about 1e-16 relative, and tiny values such as 1e-250 survive);
     falls back to a 25-decimal expansion only when a part is too large for a double */
  function ratToDouble(r) { var a = Number(r.n), b = Number(r.d); if (isFinite(a) && isFinite(b)) return a / b; return parseFloat(ratToFixed(r, 25, true)); }
  /* Round the rational to `dec` decimals, half away from zero. With `raw` the sign is kept even when the result is zero. Returns a string. */
  function ratToFixed(r, dec, raw) {
    var neg = r.n < 0n, n = babs(r.n), scale = pow10(dec), q = (n * scale * 2n + r.d) / (2n * r.d); /* floor((2 n s + d) / 2d) = round half up */
    var s = q.toString(); if (dec > 0) { while (s.length <= dec) s = '0' + s; s = s.slice(0, s.length - dec) + '.' + s.slice(s.length - dec); }
    return (neg && (raw || q !== 0n) ? '-' : '') + s;
  }
  function ratText(r) { return r.d === 1n ? r.n.toString() : r.n + '/' + r.d; }
  function plain(r) { /* a short readable form of an input rational */
    if (r.d === 1n) return r.n.toString();
    var d = r.d, t = 0, f = 0; while (d % 2n === 0n) { d /= 2n; t++; } while (d % 5n === 0n) { d /= 5n; f++; }
    if (d === 1n) return ratToFixed(r, Math.max(t, f), true);
    return ratText(r);
  }
  function sg(v) { return v > 0 ? '+' : v < 0 ? '\u2212' : ''; }
  function ordinal(x) { var i = Math.floor(Math.abs(x)), t = i % 100, u = i % 10; return (t >= 11 && t <= 13) ? 'th' : u === 1 ? 'st' : u === 2 ? 'nd' : u === 3 ? 'rd' : 'th'; }

  /* Format a probability p (0..1) as a decimal and a percentage with `dec` decimals; very small values go to scientific notation. log10 is the optional log10 of p for values that underflow. */
  function fmtProb(p, dec, log10) {
    var decText, pctText, small = (p < 1e-6);
    if (p === 0 && log10 !== undefined && isFinite(log10)) { /* the tail underflows a double: report it as mantissa x 10^exponent */
      var e = Math.floor(log10), mant = Math.pow(10, log10 - e), m = mant.toFixed(Math.min(dec, 6));
      if (m === '10.' + '0'.repeat(Math.min(dec, 6)) || m === '10') { m = (1).toFixed(Math.min(dec, 6)); e += 1; }
      return { value: 0, dec: '\u2248 ' + m + ' \u00d7 10^' + e, pct: '\u2248 ' + m + ' \u00d7 10^' + (e + 2) + '%', log10: log10 };
    }
    if (small) { decText = p === 0 ? '0' : p.toExponential(Math.min(dec, 10)); pctText = p === 0 ? '0%' : (p * 100).toExponential(Math.min(dec, 10)) + '%'; }
    else { decText = p.toFixed(Math.min(dec + 2, 14)); pctText = (p * 100 < 1e-4 ? (p * 100).toExponential(Math.min(dec, 10)) : (p * 100).toFixed(dec)) + '%'; }
    return { value: p, dec: decText, pct: pctText, log10: p > 0 ? Math.log10(p) : -Infinity };
  }

  function band(a) {
    if (a === 0) return 'exactly at the mean';
    if (a < 0.5) return 'very close to the mean';
    if (a < 1) return 'within one standard deviation of the mean (typical)';
    if (a < 2) return 'between one and two standard deviations from the mean (moderately away)';
    if (a < 3) return 'between two and three standard deviations from the mean (unusual)';
    return 'more than three standard deviations from the mean (very unusual if the data are normal; a screening heuristic, not a rule)';
  }

  /* opts: { x, mean, sd (strings or numbers), kind: 'population' | 'sample', decimals: 0..12 } */
  function solve(opts) {
    opts = opts || {};
    var kind = opts.kind === 'sample' ? 'sample' : 'population';
    var dec = (opts.decimals === undefined || opts.decimals === null || opts.decimals === '') ? 4 : Math.floor(Number(opts.decimals));
    if (!isFinite(dec) || dec < MIN_DEC || dec > MAX_DEC) return fail('Decimal places must be a whole number from ' + MIN_DEC + ' to ' + MAX_DEC + '.', 'decimals');
    var sym = kind === 'sample' ? { x: 'x', m: 'x\u0304', s: 's', mName: 'Sample mean (x\u0304)', sName: 'Sample standard deviation (s)' } : { x: 'x', m: '\u03bc', s: '\u03c3', mName: 'Population mean (\u03bc)', sName: 'Population standard deviation (\u03c3)' };
    var px = parseNumber(opts.x, 'x'), pm = parseNumber(opts.mean, 'mean'), ps = parseNumber(opts.sd, 'sd');
    var miss = [];
    if (px.empty) miss.push('the raw score (x)'); if (pm.empty) miss.push('the mean (' + sym.m + ')'); if (ps.empty) miss.push('the standard deviation (' + sym.s + ')');
    if (px.ok === false && !px.empty) return px; if (pm.ok === false && !pm.empty) return pm; if (ps.ok === false && !ps.empty) return ps;
    if (miss.length) return hint('Enter ' + miss.join(', ') + '.');
    if (ps.n === 0n) return fail('The standard deviation cannot be zero: a zero spread leaves z undefined (division by zero). Enter a value greater than zero.', 'sd');
    if (ps.n < 0n) return fail('The standard deviation must be greater than zero. A spread cannot be negative; check the sign of ' + sym.s + '.', 'sd');

    var diff = norm(px.n * pm.d - pm.n * px.d, px.d * pm.d);
    var zr = norm(diff.n * ps.d, diff.d * ps.n);
    var z = ratToDouble(zr), zText = ratToFixed(zr, dec, false), zExact = zr.n === 0n ? 0 : (z === 0 ? (zr.n > 0n ? Number.MIN_VALUE : -Number.MIN_VALUE) : z);
    var a = Math.abs(z), relation = zr.n > 0n ? 'above' : zr.n < 0n ? 'below' : 'at';
    var finite = isFinite(z) && a < 1e150;

    var P = null;
    if (finite) {
      var left = N.cdf(z), right = N.sf(z), within = N.central(z), outside = N.twoTail(z), zeroTo = N.areaZeroTo(z);
      var lt = a > 37 ? N.logTail10(z) : undefined;
      P = {
        left: fmtProb(left, dec, z < 0 ? lt : undefined), right: fmtProb(right, dec, z > 0 ? lt : undefined),
        zeroTo: fmtProb(zeroTo, dec), within: fmtProb(within, dec), outside: fmtProb(outside, dec, lt !== undefined ? lt + Math.log10(2) : undefined), twoTail: null
      };
      P.twoTail = P.outside;
      var lp = left * 100;
      P.percentile = { value: lp, text: lp >= 1e-4 ? lp.toFixed(dec) + ordinal(lp) + ' percentile' : 'percentile \u2248 ' + P.left.pct.replace('%', '').replace('\u2248 ', '') };
      P.pdf = N.pdf(z);
    }

    var xs = plain(px), ms = plain(pm), ss = plain(ps), ds = plain(diff);
    var steps = [];
    steps.push('Write the formula: z = (x \u2212 ' + sym.m + ') / ' + sym.s + '.');
    steps.push('Substitute: z = (' + xs + ' \u2212 ' + (pm.n < 0n ? '(' + ms + ')' : ms) + ') / ' + ss + '.');
    steps.push('Subtract: x \u2212 ' + sym.m + ' = ' + ds + (diff.n === 0n ? ' (the value equals the mean).' : ' (' + (diff.n > 0n ? 'above' : 'below') + ' the mean by ' + plain({ n: babs(diff.n), d: diff.d }) + ').'));
    steps.push('Divide by the standard deviation: z = ' + ds + ' / ' + ss + ' = ' + (zr.d === 1n ? zr.n.toString() : ratText(zr) + ' \u2248 ' + ratToFixed(zr, Math.max(dec, 6), false)) + '.');
    steps.push('Round to ' + dec + ' decimal place' + (dec === 1 ? '' : 's') + ': z = ' + (/[1-9]/.test(zText) && zr.n > 0n ? '+' : '') + zText + (zr.n !== 0n && !/[1-9]/.test(zText) ? ' (not exactly zero; it rounds to zero at this precision)' : '') + '.');
    steps.push(zr.n === 0n ? 'z = 0, so the value is exactly at the mean.' : 'The value is ' + (a >= 10 ? a.toPrecision(4) : ratToFixed({ n: babs(zr.n), d: zr.d }, Math.max(dec, 2), false)) + ' standard deviation' + (a === 1 ? '' : 's') + ' ' + relation + ' the mean.');
    if (P) steps.push('If the data follow a normal distribution, the percentile is \u03a6(z) = ' + P.left.pct + ' (area to the left), and the right-tail area is ' + P.right.pct + '.');

    var notes = [];
    notes.push('A z-score is a standardised distance from the mean and can be calculated for any data. Reading it as a percentile or probability needs an approximately normal distribution; a z-score alone does not show that the data are normal.');
    if (kind === 'sample') notes.push('With a sample mean and sample standard deviation this is a descriptive standardisation of an observation within the sample. It is not an inferential z-test statistic; when the population standard deviation is unknown, tests about a mean use the t-distribution.');
    else notes.push('This uses the population mean and standard deviation as known values. If they were estimated from a sample, treat the z-score as descriptive.');

    return {
      ok: true, kind: kind, decimals: dec, symbols: sym,
      inputs: { x: xs, mean: ms, sd: ss, xValue: ratToDouble(px), meanValue: ratToDouble(pm), sdValue: ratToDouble(ps) },
      difference: ds, differenceValue: ratToDouble(diff),
      z: z, zText: zText, zSigned: (/[1-9]/.test(zText) ? (zr.n > 0n ? '+' : '\u2212') : '') + zText.replace(/^-/, ''), roundsToZero: zr.n !== 0n && !/[1-9]/.test(zText), zFraction: zr.d === 1n ? null : ratText(zr), zIsInteger: zr.d === 1n,
      absZ: a, relation: relation, position: band(a), probabilities: P, finite: finite, steps: steps, notes: notes, exactRational: { n: zr.n.toString(), d: zr.d.toString() }
    };
  }

  root.ZS = { solve: solve, parseNumber: parseNumber, fmtProb: fmtProb, ratToDouble: ratToDouble, ratToFixed: ratToFixed, plain: plain, ordinal: ordinal };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.ZS;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
