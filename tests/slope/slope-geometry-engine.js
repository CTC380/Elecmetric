/* ELECMETRIC Coordinate Geometry Engine
 * Shared by the Slope, Gradient & Line Equation modes.
 * v1.6.0 - Mode 01 (Slope Between Two Points), Mode 02 (Point & Slope), Mode 03 (Slope, Angle & Gradient Converter), Mode 04 (Line Equation), Mode 05 (Midpoint, Distance & Intercepts), Mode 06 (Parallel & Perpendicular Lines), Mode 07 (Engineering Gradient).
 * Exact rational arithmetic on BigInt, so fractions such as 1/3 and decimals such as 0.1 are never
 * rounded before the slope is formed. No dependencies. Works in a browser and in Node 18+.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ElecmetricCoordGeometry = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var VERSION = '1.6.0';
  var ZERO = 0n, ONE = 1n, TWO = 2n, TEN = 10n;
  var MAX_EXP = 300, MAX_DIGITS = 400;

  /* ---------- BigInt rationals {n, d}, d > 0, lowest terms ---------- */
  function babs(a) { return a < ZERO ? -a : a; }
  function gcd(a, b) { a = babs(a); b = babs(b); while (b !== ZERO) { var t = a % b; a = b; b = t; } return a; }
  function R(n, d) {
    if (d === undefined) d = ONE;
    if (d === ZERO) throw new RangeError('zero denominator');
    if (d < ZERO) { n = -n; d = -d; }
    var g = gcd(n, d);
    if (g > ONE) { n = n / g; d = d / g; }
    return { n: n, d: d };
  }
  function rAdd(a, b) { return R(a.n * b.d + b.n * a.d, a.d * b.d); }
  function rSub(a, b) { return R(a.n * b.d - b.n * a.d, a.d * b.d); }
  function rMul(a, b) { return R(a.n * b.n, a.d * b.d); }
  function rDiv(a, b) { return R(a.n * b.d, a.d * b.n); }
  function rNeg(a) { return { n: -a.n, d: a.d }; }
  function rAbs(a) { return { n: babs(a.n), d: a.d }; }
  function rSign(a) { return a.n > ZERO ? 1 : (a.n < ZERO ? -1 : 0); }
  function rIsZero(a) { return a.n === ZERO; }
  function rCmp(a, b) { var l = a.n * b.d, r = b.n * a.d; return l < r ? -1 : (l > r ? 1 : 0); }
  function rInt(n) { return { n: BigInt(n), d: ONE }; }

  /* ---------- parsing ---------- */
  function parseDecimal(str) {
    var m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(str);
    if (!m) return null;
    var ip = m[2] || '', fp = m[3] || '';
    if (ip === '' && fp === '') return null;
    var exp = m[4] ? parseInt(m[4], 10) : 0;
    if (Math.abs(exp) > MAX_EXP || ip.length + fp.length > MAX_DIGITS) return null;
    var n = BigInt(ip + fp), d = TEN ** BigInt(fp.length);
    if (exp > 0) n = n * TEN ** BigInt(exp); else if (exp < 0) d = d * TEN ** BigInt(-exp);
    if (m[1] === '-') n = -n;
    return R(n, d);
  }

  /* Accepts: 3  -2.5  .5  1e-3  7/3  -7/3  1.5/2  1 1/2  -1 1/2  (U+2212 minus allowed). */
  function parseNumber(raw) {
    if (raw === null || raw === undefined) return { ok: false, error: 'empty' };
    var s = String(raw).trim().replace(/[\u2212\u2013\u2014]/g, '-').replace(/\u00A0/g, ' ');
    if (s === '') return { ok: false, error: 'empty' };
    if (s.indexOf(',') >= 0) return { ok: false, error: 'comma' };
    var mm = /^([+-]?)\s*(\d+)\s+(\d+)\s*\/\s*(\d+)$/.exec(s);
    if (mm) {
      var den = BigInt(mm[4]);
      if (den === ZERO) return { ok: false, error: 'zero-denominator' };
      var mv = R(BigInt(mm[2]) * den + BigInt(mm[3]), den);
      return { ok: true, value: mm[1] === '-' ? rNeg(mv) : mv };
    }
    s = s.replace(/\s+/g, '');
    var slash = s.indexOf('/');
    if (slash >= 0) {
      if (s.indexOf('/', slash + 1) >= 0) return { ok: false, error: 'invalid' };
      var a = parseDecimal(s.slice(0, slash)), b = parseDecimal(s.slice(slash + 1));
      if (!a || !b) return { ok: false, error: 'invalid' };
      if (rIsZero(b)) return { ok: false, error: 'zero-denominator' };
      return { ok: true, value: rDiv(a, b) };
    }
    var v = parseDecimal(s);
    return v ? { ok: true, value: v } : { ok: false, error: 'invalid' };
  }

  /* ---------- number formatting ---------- */
  function trimZeros(s) { return s.replace(/0+$/, ''); }

  /* digits/exponent of |r| rounded (half up) to `sig` significant digits */
  function sigDigits(r, sig) {
    if (r.n === ZERO) return { neg: false, digits: '0', exp: 0 };
    var neg = r.n < ZERO, n = babs(r.n), d = r.d;
    var e = n.toString().length - d.toString().length;
    for (var it = 0; it < 8; it++) {
      var shift = sig - 1 - e, num = n, den = d;
      if (shift >= 0) num = n * TEN ** BigInt(shift); else den = d * TEN ** BigInt(-shift);
      var q = num / den, rem = num % den;
      if (rem * TWO >= den) q = q + ONE;
      var s = q.toString();
      if (s.length === sig) return { neg: neg, digits: s, exp: e };
      e += (s.length > sig) ? 1 : -1;
    }
    return { neg: neg, digits: s, exp: e };
  }
  function fromSig(o) {
    if (o.digits === '0') return '0';
    var ds = o.digits, e = o.exp, out;
    if (e >= 21 || e < -7) {
      var t = trimZeros(ds);
      out = t.charAt(0) + (t.length > 1 ? '.' + t.slice(1) : '') + 'e' + e;
    } else if (e >= 0) {
      while (ds.length < e + 1) ds += '0';
      var fr = trimZeros(ds.slice(e + 1));
      out = ds.slice(0, e + 1) + (fr ? '.' + fr : '');
    } else {
      out = '0.' + new Array(-e).join('0') + trimZeros(ds);
    }
    return (o.neg ? '-' : '') + out;
  }
  function fmtSig(r, sig) { return fromSig(sigDigits(r, sig || 12)); }

  /* dp decimal places, trailing zeros removed; very large or very small values go to scientific so
     that a real value is never shown as 0 */
  function fmtFixed(r, dp) {
    if (r.n === ZERO) return '0';
    var neg = r.n < ZERO, n = babs(r.n), d = r.d;
    if (n >= d * TEN ** 15n) return fmtSig(r, 12);
    var q = (n * TEN ** BigInt(dp) * TWO + d) / (TWO * d);
    if (q === ZERO) return fmtSig(r, Math.max(dp, 4));
    var s = q.toString();
    while (s.length <= dp) s = '0' + s;
    var ip = s.slice(0, s.length - dp), fp = trimZeros(s.slice(s.length - dp));
    return (neg ? '-' : '') + ip + (fp ? '.' + fp : '');
  }

  /* exact decimal when the fraction terminates (denominator 2^a 5^b), else null */
  function decimalExact(r, maxDigits) {
    var dd = r.d, a = 0, b = 0;
    while (dd % TWO === ZERO) { dd = dd / TWO; a++; }
    while (dd % 5n === ZERO) { dd = dd / 5n; b++; }
    if (dd !== ONE) return null;
    var k = Math.max(a, b);
    if (k > (maxDigits || 12)) return null;
    var q = babs(r.n) * TEN ** BigInt(k) / r.d, s = q.toString();
    while (s.length <= k) s = '0' + s;
    var ip = s.slice(0, s.length - k), fp = k ? trimZeros(s.slice(s.length - k)) : '';
    return (r.n < ZERO ? '-' : '') + ip + (fp ? '.' + fp : '');
  }
  function fracText(r) { return r.d === ONE ? r.n.toString() : r.n.toString() + '/' + r.d.toString(); }

  /* how an input value is shown in the working: an exact decimal if it terminates, else n/d */
  function friendly(r) {
    var dec = decimalExact(r, 10);
    var s = dec !== null ? dec : fracText(r);
    return s.length > 28 ? fmtSig(r, 10) : s;
  }
  function paren(r) { var s = friendly(r); return s.charAt(0) === '-' ? '(' + s + ')' : s; }

  function ratToNumber(r) { return Number(fmtSig(r, 17)); }
  function numToRat(x) {
    if (!isFinite(x)) return null;
    return parseDecimal(x.toPrecision(17).replace(/^\+/, ''));
  }
  function fmtNum(x, dp) { var r = numToRat(x); return r ? fmtFixed(r, dp) : String(x); }

  /* ---------- square roots ---------- */
  function isqrt(n) {
    if (n < ZERO) throw new RangeError('negative');
    if (n < TWO) return n;
    var x = ONE << BigInt((n.toString(2).length + 1) >> 1);
    for (;;) { var y = (x + n / x) >> ONE; if (y >= x) return x; x = y; }
  }
  /* sqrt of a non-negative rational: exact when possible, otherwise coef * sqrt(radicand) / 1 */
  function sqrtRat(r) {
    var N = r.n * r.d, s = isqrt(N);
    if (s * s === N) return { exact: true, value: R(s, r.d) };
    var c = ONE, k = N, p = 2n;
    while (p <= 10000n && p * p <= k) {
      var pp = p * p;
      while (k % pp === ZERO) { k = k / pp; c = c * p; }
      p = p + (p === 2n ? ONE : TWO);
    }
    var s2 = isqrt(k);
    if (s2 * s2 === k) { c = c * s2; k = ONE; }
    var approx = R(isqrt(N * TEN ** 80n), TEN ** 40n * r.d);
    return { exact: k === ONE, value: k === ONE ? R(c, r.d) : approx, coef: R(c, r.d), radicand: k, approx: approx };
  }
  function sqrtText(sq) {
    if (sq.exact) return friendly(sq.value);
    var c = sq.coef, cs = '';
    if (!(c.n === ONE && c.d === ONE)) cs = c.d === ONE ? c.n.toString() : '(' + fracText(c) + ')';
    return cs + '\u221a' + sq.radicand.toString();
  }

  /* ---------- angle conventions ---------- */
  var DEG = 180 / Math.PI;
  /* inclination angle theta = atan(m), in (-90, 90]; vertical = 90 */
  function inclinationDeg(m, vertical) {
    if (vertical) return 90;
    var mn = ratToNumber(m);
    if (!isFinite(mn)) return mn > 0 ? 90 : -90;
    return Math.atan(mn) * DEG;
  }

  var UNITS = { '': '', mm: 'mm', cm: 'cm', m: 'm', km: 'km', 'in': 'in', ft: 'ft', yd: 'yd' };

  var FIELD_LABEL = { x1: 'Point A, x\u2081', y1: 'Point A, y\u2081', x2: 'Point B, x\u2082', y2: 'Point B, y\u2082' };
  function parseMessage(field, code) {
    var l = FIELD_LABEL[field] || field;
    if (code === 'empty') return l + ': enter a number.';
    if (code === 'comma') return l + ': use a decimal point, not a comma (for example 2.5), or a fraction such as 5/2.';
    if (code === 'zero-denominator') return l + ': a fraction cannot have a denominator of zero.';
    return l + ': \u201c' + '\u201d is not a number. Use a value such as 3, -2.5, 7/3, 1 1/2 or 1e-3.';
  }

  function clampInt(v, lo, hi, dflt) {
    var n = parseInt(v, 10);
    if (!isFinite(n)) return dflt;
    return Math.min(hi, Math.max(lo, n));
  }

  /* ---------- MODE 01: slope between two points ---------- */
  var TYPES = {
    positive: { name: 'Positive slope', cond: 'm > 0', text: 'The line rises from left to right.' },
    negative: { name: 'Negative slope', cond: 'm < 0', text: 'The line falls from left to right.' },
    zero: { name: 'Zero slope', cond: 'm = 0', text: 'The line is horizontal.' },
    undefined: { name: 'Undefined slope', cond: '\u0394x = 0', text: 'The line is vertical.' }
  };

  function slopeBetweenPoints(inp) {
    inp = inp || {};
    var dp = clampInt(inp.dp, 0, 12, 4);
    var unit = UNITS.hasOwnProperty(inp.unit || '') ? UNITS[inp.unit || ''] : '';
    var ul = unit ? ' ' + unit : '';
    var errors = [], vals = {};
    ['x1', 'y1', 'x2', 'y2'].forEach(function (k) {
      var p = parseNumber(inp[k]);
      if (!p.ok) {
        var msg = parseMessage(k, p.error);
        if (p.error === 'invalid') msg = FIELD_LABEL[k] + ': \u201c' + String(inp[k]).trim() + '\u201d is not a number. Use a value such as 3, -2.5, 7/3, 1 1/2 or 1e-3.';
        errors.push({ field: k, message: msg });
      } else vals[k] = p.value;
    });
    if (errors.length) return { ok: false, errors: errors };

    var x1 = vals.x1, y1 = vals.y1, x2 = vals.x2, y2 = vals.y2;
    var dx = rSub(x2, x1), dy = rSub(y2, y1);
    var D2 = rAdd(rMul(dx, dx), rMul(dy, dy));
    var dist = sqrtRat(D2);
    var distNum = ratToNumber(dist.exact ? dist.value : dist.approx);
    var F = function (r) { return fmtFixed(r, dp); };
    var res = {
      ok: true, version: VERSION, dp: dp, unit: unit,
      pts: { x1: x1, y1: y1, x2: x2, y2: y2 },
      rise: dy, run: dx, dist: dist, distNum: distNum,
      warnings: [], steps: []
    };
    var steps = res.steps, warn = res.warnings;
    var P1 = '(' + friendly(x1) + ', ' + friendly(y1) + ')', P2 = '(' + friendly(x2) + ', ' + friendly(y2) + ')';
    res.labelA = P1; res.labelB = P2;

    steps.push('Rise  \u0394y = y\u2082 \u2212 y\u2081 = ' + friendly(y2) + ' \u2212 ' + paren(y1) + ' = ' + friendly(dy));
    steps.push('Run  \u0394x = x\u2082 \u2212 x\u2081 = ' + friendly(x2) + ' \u2212 ' + paren(x1) + ' = ' + friendly(dx));

    /* identical points: no line at all (not the same as a vertical line) */
    if (rIsZero(dx) && rIsZero(dy)) {
      res.status = 'identical';
      res.type = null;
      res.fmt = { slope: 'No unique line', rise: '0' + ul, run: '0' + ul, dist: '0' + ul, angle: '\u2014', grade: '\u2014', ratio: '\u2014' };
      steps.push('Both the rise and the run are 0, so the two points are the same point. Infinitely many lines pass through a single point, so there is no one slope. This is not a vertical line.');
      res.summary = 'Points A ' + P1 + ' and B ' + P2 + ' are identical: no unique line, so no slope. Distance 0.';
      return res;
    }

    var vertical = rIsZero(dx), horizontal = rIsZero(dy);
    res.vertical = vertical; res.horizontal = horizontal;
    var m = null, theta;

    if (vertical) {
      res.status = 'vertical'; res.type = 'undefined';
      theta = 90;
      steps.push('Slope  m = \u0394y / \u0394x = ' + friendly(dy) + ' / 0, which is undefined (division by zero). The two points have the same x, so the line is vertical.');
      steps.push('Angle of inclination  \u03b8 = 90\u00b0 (vertical)');
    } else {
      m = rDiv(dy, dx);
      res.m = m;
      res.status = horizontal ? 'horizontal' : 'line';
      res.type = horizontal ? 'zero' : (rSign(m) > 0 ? 'positive' : 'negative');
      var dec = decimalExact(m, 12);
      var mline = 'Slope  m = \u0394y / \u0394x = ' + friendly(dy) + ' / ' + paren(dx) + ' = ' + (m.d === ONE ? m.n.toString() : fracText(m)) + (m.d === ONE ? '' : ' = ' + F(m));
      if (m.d !== ONE && dec !== null && dec === F(m)) mline = 'Slope  m = \u0394y / \u0394x = ' + friendly(dy) + ' / ' + paren(dx) + ' = ' + fracText(m) + ' = ' + dec;
      steps.push(mline);
      theta = inclinationDeg(m, false);
      if (horizontal) steps.push('Angle of inclination  \u03b8 = tan\u207b\u00b9(0) = 0\u00b0 (horizontal)');
      else steps.push('Angle of inclination  \u03b8 = tan\u207b\u00b9(m) = tan\u207b\u00b9(' + F(m) + ') = ' + fmtNum(theta, dp) + '\u00b0' + (theta < 0 ? '  (equivalently ' + fmtNum(180 + theta, dp) + '\u00b0 measured anticlockwise from the +x axis)' : ''));
    }
    res.theta = theta;
    res.thetaRad = theta / DEG;
    res.direction180 = theta < 0 ? 180 + theta : theta;

    /* distance */
    var dxs = friendly(rAbs(dx)), dys = friendly(rAbs(dy));
    var dline = 'Distance  d = \u221a(\u0394x\u00b2 + \u0394y\u00b2) = \u221a(' + dxs + '\u00b2 + ' + dys + '\u00b2) = \u221a' + friendly(D2);
    if (dist.exact) dline += ' = ' + friendly(dist.value);
    else {
      var rt = sqrtText(dist);
      if (rt !== '\u221a' + friendly(D2)) dline += ' = ' + rt;
      dline += ' \u2248 ' + F(dist.approx);
    }
    steps.push(dline);

    /* grade and ratio */
    var gradeTxt = '\u2014', ratioTxt = '\u2014';
    if (!vertical) {
      var grade = rMul(m, rInt(100));
      res.grade = grade;
      gradeTxt = F(grade) + '%';
      steps.push('Percentage grade = m \u00d7 100 = ' + F(grade) + '%   (rise divided by horizontal run, not by the sloping length)');
      if (!horizontal) {
        var n = rAbs(rDiv(dx, dy));
        res.ratioN = n;
        ratioTxt = '1 : ' + F(n);
        steps.push('Gradient ratio = 1 : n with n = |\u0394x / \u0394y| = ' + F(n) + ', that is 1 unit of rise for every ' + F(n) + (F(n) === '1' ? ' unit' : ' units') + ' of run');
      } else {
        steps.push('Gradient ratio: there is no rise, so no \u201c1 : n\u201d ratio exists for a level line.');
      }
    } else {
      steps.push('Percentage grade and gradient ratio are not defined for a vertical line.');
    }

    var angTxt = fmtNum(theta, dp) + '\u00b0';
    res.fmt = {
      slope: vertical ? 'Undefined' : F(m),
      slopeFraction: (!vertical && m.d !== ONE) ? fracText(m) : '',
      rise: friendly(dy) + ul, run: friendly(dx) + ul,
      riseNum: F(dy), runNum: F(dx),
      dist: (dist.exact ? friendly(dist.value) : F(dist.approx)) + ul,
      distExact: dist.exact ? '' : sqrtText(dist),
      angle: angTxt, grade: gradeTxt, ratio: ratioTxt,
      type: TYPES[res.type].name, typeText: TYPES[res.type].text
    };
    if (res.fmt.riseNum !== friendly(dy) && friendly(dy).length < 24) res.fmt.rise = friendly(dy) + ul;

    /* near-horizontal / near-vertical advisories: shown, never used to change the calculation */
    if (!vertical && !horizontal) {
      var at = Math.abs(theta);
      if (at < 0.01) warn.push('This line is almost horizontal. The exact slope is shown and has not been rounded to zero.');
      else if (at > 89.99) warn.push('This line is almost vertical. The exact slope is shown; it is not treated as undefined.');
    }
    if (unit) warn.push('Rise, run and distance are in ' + unit + '. The slope, grade, ratio and angle have no unit and do not change with the length unit.');
    if (res.type === 'positive') steps.push('m > 0, so moving from left to right the line rises.');
    else if (res.type === 'negative') steps.push('m < 0, so moving from left to right the line falls.');
    else if (res.type === 'zero') steps.push('m = 0, so the line is horizontal.');
    else steps.push('\u0394x = 0, so the slope is undefined and the line is vertical.');

    res.summary = 'A ' + P1 + ' to B ' + P2 + ': rise ' + res.fmt.rise + ', run ' + res.fmt.run +
      (vertical ? ', slope undefined (vertical line)' : ', slope ' + (res.fmt.slopeFraction ? res.fmt.slopeFraction + ' = ' : '') + res.fmt.slope) +
      ', angle ' + res.fmt.angle + ', distance ' + res.fmt.dist + (res.fmt.distExact ? ' (' + res.fmt.distExact + ')' : '') +
      (vertical ? '' : ', grade ' + gradeTxt) + '.';
    return res;
  }


  /* ---------- MODE 02: point and slope ---------- */
  function minusSign(s) { return s.charAt(0) === '-' ? '\u2212' + s.slice(1) : s; }
  function absText(r) {
    var a = rAbs(r), dec = decimalExact(a, 6), s = dec !== null ? dec : fracText(a);
    return s.length > 20 ? fmtSig(a, 10) : s;
  }
  function wrapIfFraction(a, s) { return (a.d !== ONE && decimalExact(a, 6) === null) ? '(' + s + ')' : s; }
  function coefX(r, v) {
    var a = rAbs(r);
    if (a.n === ONE && a.d === ONE) return v;
    return wrapIfFraction(a, absText(a)) + v;
  }
  function eqSlopeIntercept(m, b) {
    if (rIsZero(m)) return 'y = ' + minusSign(friendly(b));
    var s = 'y = ' + (rSign(m) < 0 ? '\u2212' : '') + coefX(m, 'x');
    if (rSign(b) > 0) s += ' + ' + absText(b); else if (rSign(b) < 0) s += ' \u2212 ' + absText(b);
    return s;
  }
  function eqPointSlope(x1, y1, m) {
    var left = rIsZero(y1) ? 'y' : (rSign(y1) > 0 ? 'y \u2212 ' + absText(y1) : 'y + ' + absText(y1));
    var xp = rIsZero(x1) ? 'x' : (rSign(x1) > 0 ? '(x \u2212 ' + absText(x1) + ')' : '(x + ' + absText(x1) + ')');
    var right;
    if (rIsZero(m)) right = '0';
    else {
      var a = rAbs(m), neg = rSign(m) < 0 ? '\u2212' : '';
      right = (a.n === ONE && a.d === ONE) ? neg + xp : neg + wrapIfFraction(a, absText(a)) + xp;
    }
    return left + ' = ' + right;
  }
  /* Ax + By = C with integer A, B, C in lowest terms and A > 0 (or A = 0 and B > 0) */
  function standardForm(x1, y1, m, vertical) {
    var A, B, C;
    if (vertical) { A = x1.d; B = ZERO; C = x1.n; }
    else {
      var Cr = rSub(rMul(R(m.n), x1), rMul(R(m.d), y1));
      A = m.n * Cr.d; B = -m.d * Cr.d; C = Cr.n;
    }
    var g = gcd(gcd(A, B), C); if (g > ONE) { A = A / g; B = B / g; C = C / g; }
    if (A < ZERO || (A === ZERO && B < ZERO)) { A = -A; B = -B; C = -C; }
    var terms = '';
    if (A !== ZERO) terms += (A === ONE ? 'x' : (A === -ONE ? '\u2212x' : (A < ZERO ? '\u2212' + (-A).toString() : A.toString()) + 'x'));
    if (B !== ZERO) {
      var bt = (babs(B) === ONE ? 'y' : babs(B).toString() + 'y');
      if (terms === '') terms = (B < ZERO ? '\u2212' : '') + bt;
      else terms += (B < ZERO ? ' \u2212 ' : ' + ') + bt;
    }
    return { A: A, B: B, C: C, text: terms + ' = ' + (C < ZERO ? '\u2212' + (-C).toString() : C.toString()) };
  }
  function lineForms(x1, y1, m, vertical) {
    var f = { vertical: vertical, m: m };
    f.std = standardForm(x1, y1, m, vertical);
    if (vertical) {
      f.slopeIntercept = null; f.pointSlope = null; f.b = null;
      f.eq = 'x = ' + minusSign(friendly(x1));
      f.yint = rIsZero(x1) ? { kind: 'all' } : { kind: 'none' };
      f.xint = { kind: 'value', value: x1 };
    } else {
      f.b = rSub(y1, rMul(m, x1));
      f.slopeIntercept = eqSlopeIntercept(m, f.b);
      f.pointSlope = eqPointSlope(x1, y1, m);
      f.eq = f.slopeIntercept;
      f.yint = { kind: 'value', value: f.b };
      f.xint = rIsZero(m) ? (rIsZero(y1) ? { kind: 'all' } : { kind: 'none' }) : { kind: 'value', value: rNeg(rDiv(f.b, m)) };
    }
    return f;
  }
  function radText(coef, rad) {
    var a = rAbs(coef);
    var cs = (a.n === ONE && a.d === ONE) ? '' : (a.d === ONE ? a.n.toString() : '(' + fracText(a) + ')');
    return cs + '\u221a' + rad.toString();
  }
  function addText(base, sign, rt) {
    if (rIsZero(base)) return (sign < 0 ? '\u2212' : '') + rt;
    return friendly(base) + (sign < 0 ? ' \u2212 ' : ' + ') + rt;
  }

  var FIND = { equation: 1, dx: 1, dy: 1, dist: 1, atx: 1, aty: 1 };
  var FIND_LABEL = { dx: 'Horizontal run \u0394x', dy: 'Vertical rise \u0394y', dist: 'Distance d along the line', atx: 'x value', aty: 'y value' };

  function pointSlope(inp) {
    inp = inp || {};
    var dp = clampInt(inp.dp, 0, 12, 4), find = FIND[inp.find] ? inp.find : 'equation';
    var dir = inp.dir === 'pos' || inp.dir === 'neg' ? inp.dir : 'both';
    var unit = UNITS.hasOwnProperty(inp.unit || '') ? UNITS[inp.unit || ''] : '', ul = unit ? ' ' + unit : '';
    var vertical = !!inp.vertical, errors = [], v = {};
    var labels = { x1: 'Known point, x\u2081', y1: 'Known point, y\u2081', m: 'Slope m', val: FIND_LABEL[find] || 'Value' };
    function take(k, raw) {
      var p = parseNumber(raw);
      if (p.ok) { v[k] = p.value; return; }
      var msg = p.error === 'empty' ? labels[k] + ': enter a number.' : p.error === 'comma' ? labels[k] + ': use a decimal point, not a comma (for example 2.5), or a fraction such as 5/2.' : p.error === 'zero-denominator' ? labels[k] + ': a fraction cannot have a denominator of zero.' : labels[k] + ': \u201c' + String(raw).trim() + '\u201d is not a number. Use a value such as 3, -2.5, 7/3, 1 1/2 or 1e-3.';
      errors.push({ field: k, message: msg });
    }
    take('x1', inp.x1); take('y1', inp.y1);
    if (!vertical) take('m', inp.m);
    if (find !== 'equation') take('val', inp.val);
    if (!errors.length && find === 'dist' && rSign(v.val) <= 0) errors.push({ field: 'val', message: 'Distance d: enter a number greater than zero. A distance is never negative; use the direction setting to choose which side of the point.' });
    if (errors.length) return { ok: false, errors: errors };

    var x1 = v.x1, y1 = v.y1, m = vertical ? null : v.m;
    var F = function (r) { return fmtFixed(r, dp); };
    var res = { ok: true, version: VERSION, mode: 'pointSlope', find: find, dp: dp, unit: unit, vertical: vertical, A: { x: x1, y: y1 }, m: m, warnings: [], steps: [], points: [] };
    var L = lineForms(x1, y1, m, vertical); res.line = L;
    var steps = res.steps, A = '(' + friendly(x1) + ', ' + friendly(y1) + ')';
    res.labelA = A;
    res.horizontal = !vertical && rIsZero(m);
    res.fmt = {
      slope: vertical ? 'Undefined' : F(m), slopeFraction: (!vertical && m.d !== ONE) ? fracText(m) : '',
      eq: L.eq, slopeIntercept: L.slopeIntercept, pointSlope: L.pointSlope, standard: L.std.text,
      yint: L.yint.kind === 'value' ? F(L.yint.value) : (L.yint.kind === 'all' ? 'Every point (the line is the y-axis)' : 'None'),
      xint: L.xint.kind === 'value' ? F(L.xint.value) : (L.xint.kind === 'all' ? 'Every point (the line is the x-axis)' : 'None'),
      yintPoint: L.yint.kind === 'value' ? '(0, ' + friendly(L.yint.value) + ')' : '', xintPoint: L.xint.kind === 'value' ? '(' + friendly(L.xint.value) + ', 0)' : '',
      yintFrac: (L.yint.kind === 'value' && L.yint.value.d !== ONE) ? fracText(L.yint.value) : '', xintFrac: (L.xint.kind === 'value' && L.xint.value.d !== ONE) ? fracText(L.xint.value) : ''
    };

    /* the line itself */
    steps.push('Known point A = ' + A + (vertical ? ', vertical line (slope undefined)' : ', slope m = ' + friendly(m) + (m.d !== ONE && decimalExact(m, 12) === null ? ' = ' + F(m) : '')));
    if (vertical) {
      steps.push('A vertical line keeps the same x for every point, so its equation is x = x\u2081:  ' + L.eq);
      steps.push('Point-slope and slope-intercept forms do not exist for a vertical line, because they need a slope. Standard form: ' + L.std.text);
      steps.push('x-intercept = ' + friendly(x1) + (L.yint.kind === 'all' ? '; the line is the y-axis, so every point on it is a y-intercept' : '; the line never meets the y-axis, so there is no y-intercept'));
    } else {
      steps.push('Point-slope form  y \u2212 y\u2081 = m(x \u2212 x\u2081)  gives  ' + L.pointSlope);
      steps.push('y-intercept  b = y\u2081 \u2212 m x\u2081 = ' + friendly(y1) + ' \u2212 ' + paren(m) + ' \u00d7 ' + paren(x1) + ' = ' + friendly(L.b));
      steps.push('Slope-intercept form  y = mx + b  gives  ' + L.slopeIntercept);
      steps.push('Standard form  Ax + By = C  (whole numbers, A \u2265 0): ' + L.std.text);
      if (L.xint.kind === 'value') steps.push('x-intercept: set y = 0, so x = \u2212b / m = ' + fracOrDec(L.xint.value) + '   (point ' + res.fmt.xintPoint + ')');
      else if (L.xint.kind === 'all') steps.push('The line is y = 0, the x-axis itself, so every point on it is an x-intercept.');
      else steps.push('The line is horizontal and does not lie on the x-axis, so it never crosses it: no x-intercept.');
    }

    /* second point(s) */
    function addPoint(label, x, y, extra) {
      var dx = rSub(x, x1), dy = rSub(y, y1), d2 = rAdd(rMul(dx, dx), rMul(dy, dy)), sq = sqrtRat(d2);
      var pt = { label: label, x: x, y: y, dx: dx, dy: dy, dist: sq, distText: (sq.exact ? friendly(sq.value) : F(sq.approx)) + ul };
      if (extra) for (var k in extra) pt[k] = extra[k];
      pt.xText = pt.xText || friendly(x); pt.yText = pt.yText || friendly(y);
      res.points.push(pt); return pt;
    }
    if (find === 'dx') {
      if (vertical) { res.status = 'error'; return fail('A vertical line has no horizontal run: every point on it has the same x. Choose the vertical rise \u0394y instead.'); }
      var dy1 = rMul(m, v.val);
      addPoint('B', rAdd(x1, v.val), rAdd(y1, dy1));
      steps.push('Run \u0394x = ' + friendly(v.val) + '. Rise \u0394y = m \u0394x = ' + paren(m) + ' \u00d7 ' + paren(v.val) + ' = ' + friendly(dy1));
      steps.push('B = (x\u2081 + \u0394x, y\u2081 + \u0394y) = (' + friendly(x1) + ' + ' + paren(v.val) + ', ' + friendly(y1) + ' + ' + paren(dy1) + ') = ' + '(' + friendly(res.points[0].x) + ', ' + friendly(res.points[0].y) + ')');
    } else if (find === 'dy') {
      if (vertical) addPoint('B', x1, rAdd(y1, v.val));
      else if (rIsZero(m)) {
        if (!rIsZero(v.val)) return fail('A horizontal line never changes height, so no other point on it has a different y. Enter a rise of 0, or use the horizontal run \u0394x.');
        addPoint('B', x1, y1);
      } else addPoint('B', rAdd(x1, rDiv(v.val, m)), rAdd(y1, v.val));
      var pb = res.points[0];
      steps.push('Rise \u0394y = ' + friendly(v.val) + (vertical ? '. A vertical line has no run (\u0394x = 0).' : '. Run \u0394x = \u0394y / m = ' + friendly(v.val) + ' / ' + paren(m) + ' = ' + friendly(pb.dx)));
      steps.push('B = (x\u2081 + \u0394x, y\u2081 + \u0394y) = (' + friendly(pb.x) + ', ' + friendly(pb.y) + ')');
      if (rIsZero(v.val) && rIsZero(pb.dx)) res.warnings.push('The rise is 0, so B is the same point as A.');
    } else if (find === 'dist') {
      var d = v.val, signs = dir === 'both' ? [1, -1] : (dir === 'pos' ? [1] : [-1]);
      var unitWord = vertical ? ['upward (y increasing)', 'downward (y decreasing)'] : ['to the right (x increasing)', 'to the left (x decreasing)'];
      if (vertical) {
        steps.push('On a vertical line only y changes, so \u0394x = 0 and \u0394y = \u00b1d = \u00b1' + friendly(d));
        signs.forEach(function (sg, i) { addPoint(signs.length === 2 ? 'B' + (i + 1) : 'B', x1, sg > 0 ? rAdd(y1, d) : rSub(y1, d), { dirText: sg > 0 ? unitWord[0] : unitWord[1] }); });
      } else if (rIsZero(m)) {
        steps.push('On a horizontal line only x changes, so \u0394y = 0 and \u0394x = \u00b1d = \u00b1' + friendly(d));
        signs.forEach(function (sg, i) { addPoint(signs.length === 2 ? 'B' + (i + 1) : 'B', sg > 0 ? rAdd(x1, d) : rSub(x1, d), y1, { dirText: sg > 0 ? unitWord[0] : unitWord[1] }); });
      } else {
        var K = R(m.n * m.n + m.d * m.d), sk = sqrtRat(K);           /* 1 + m^2 = K / q^2, so sqrt(1 + m^2) = sqrt(K) / q */
        steps.push('Along the line \u0394y = m \u0394x, so d\u00b2 = \u0394x\u00b2 (1 + m\u00b2) and \u0394x = \u00b1 d / \u221a(1 + m\u00b2)');
        var onePlus = rAdd(rInt(1), rMul(m, m));
        steps.push('1 + m\u00b2 = 1 + ' + paren(m) + '\u00b2 = ' + friendly(onePlus) + '   so   \u221a(1 + m\u00b2) = ' + sqrtText(sqrtRat(onePlus)) + (sqrtRat(onePlus).exact ? '' : ' \u2248 ' + F(sqrtRat(onePlus).approx)));
        var root = sqrtRat(onePlus), rootVal = root.exact ? root.value : root.approx;
        var dxAbs = rDiv(d, rootVal);                                  /* |dx| (approximate when the root is irrational) */
        var exactAxis = root.exact;
        signs.forEach(function (sg, i) {
          var dxv = sg > 0 ? dxAbs : rNeg(dxAbs), dyv = rMul(m, dxv), px = rAdd(x1, dxv), py = rAdd(y1, dyv), ex = {};
          ex.dirText = sg > 0 ? unitWord[0] : unitWord[1];
          if (!exactAxis) {
            /* exact: |dx| = d / sqrt(1+m^2) = (d / (c r)) sqrt(r) with sqrt(1+m^2) = c sqrt(r) */
            var cr = rMul(root.coef, R(root.radicand)), cx = rDiv(d, cr), cy = rMul(m, cx);
            ex.xText = addText(x1, sg, radText(cx, root.radicand)) + ' \u2248 ' + F(px);
            ex.yText = addText(y1, sg * rSign(m), radText(cy, root.radicand)) + ' \u2248 ' + F(py);
            ex.exactForm = true;
          }
          addPoint(signs.length === 2 ? 'B' + (i + 1) : 'B', px, py, ex);
        });
        steps.push('\u0394x = \u00b1 ' + friendly(d) + ' / ' + (root.exact ? friendly(root.value) : sqrtText(root)) + ' = \u00b1' + F(dxAbs) + '   and   \u0394y = m \u0394x = \u00b1' + F(rAbs(rMul(m, dxAbs))) + (rSign(m) < 0 ? ' with the opposite sign to \u0394x' : ''));
      }
      res.points.forEach(function (p) { steps.push(p.label + ' = (' + p.xText + ', ' + p.yText + ')   ' + p.dirText); });
      if (signs.length === 2) res.warnings.push('A distance has no direction, so two points on the line are exactly ' + friendly(d) + ul + ' from A: one on each side. Use the direction setting if you want only one.');
    } else if (find === 'atx') {
      if (vertical) {
        if (rCmp(v.val, x1) === 0) { res.status = 'all'; steps.push('x = ' + friendly(v.val) + ' is the line itself, so y can be any value: every point on the line has this x.'); }
        else { res.status = 'none'; steps.push('A vertical line has x = ' + friendly(x1) + ' everywhere, so no point on it has x = ' + friendly(v.val) + '.'); }
      } else {
        var yy = rAdd(y1, rMul(m, rSub(v.val, x1)));
        addPoint('B', v.val, yy);
        steps.push('y = y\u2081 + m(x \u2212 x\u2081) = ' + friendly(y1) + ' + ' + paren(m) + ' \u00d7 (' + friendly(v.val) + ' \u2212 ' + paren(x1) + ') = ' + friendly(yy));
      }
    } else if (find === 'aty') {
      if (res.horizontal) {
        if (rCmp(v.val, y1) === 0) { res.status = 'all'; steps.push('y = ' + friendly(v.val) + ' is the line itself, so x can be any value.'); }
        else { res.status = 'none'; steps.push('A horizontal line has y = ' + friendly(y1) + ' everywhere, so no point on it has y = ' + friendly(v.val) + '.'); }
      } else if (vertical) { addPoint('B', x1, v.val); steps.push('On the vertical line x = ' + friendly(x1) + ', the point at y = ' + friendly(v.val) + ' is (' + friendly(x1) + ', ' + friendly(v.val) + ').'); }
      else {
        var xx = rAdd(x1, rDiv(rSub(v.val, y1), m));
        addPoint('B', xx, v.val);
        steps.push('x = x\u2081 + (y \u2212 y\u2081) / m = ' + friendly(x1) + ' + (' + friendly(v.val) + ' \u2212 ' + paren(y1) + ') / ' + paren(m) + ' = ' + friendly(xx));
      }
    }
    if (!res.status) res.status = 'ok';
    if (unit && res.points.length) res.warnings.push('Run, rise and distance are in ' + unit + '. The slope has no unit.');

    var pts = res.points.map(function (p) { return p.label + ' (' + p.xText.replace(/ \u2248.*/, '') + ', ' + p.yText.replace(/ \u2248.*/, '') + ')'; }).join(' and ');
    res.summary = 'Line through A ' + A + (vertical ? ' with undefined slope: ' : ' with slope ' + (res.fmt.slopeFraction || res.fmt.slope) + ': ') + L.eq + '.' +
      (res.status === 'all' ? ' Every point on the line matches the value entered.' : (res.status === 'none' ? ' No point on the line matches the value entered.' : (pts ? ' ' + pts + '.' : '')));
    return res;
    function fail(msg) { return { ok: false, errors: [{ field: 'val', message: msg }] }; }
  }
  function fracOrDec(r) { var d = decimalExact(r, 8); return r.d === ONE ? r.n.toString() : (d !== null ? d : fracText(r) + ' = ' + fmtSig(r, 8)); }


  /* ---------- MODE 03: slope, angle and gradient converter ---------- */
  var SOURCES = { slope: 1, angle: 1, grade: 1, riserun: 1, ratio: 1 };
  var ANGLE_UNITS = { deg: 1, rad: 1, grad: 1 };

  function toDMS(deg, dec) {
    var neg = deg < 0, a = Math.abs(deg), d = Math.floor(a), rest = (a - d) * 60, mi = Math.floor(rest), sec = Number(((rest - mi) * 60).toFixed(dec));
    if (sec >= 60) { sec -= 60; mi += 1; } if (mi >= 60) { mi -= 60; d += 1; }
    return (neg ? '-' : '') + d + '\u00b0 ' + mi + '\u2032 ' + sec.toFixed(dec).replace(/\.?0+$/, '') + '\u2033';
  }
  function cleanField(raw, chars) { return String(raw === undefined || raw === null ? '' : raw).replace(chars, '').trim(); }

  function convertGradient(inp) {
    inp = inp || {};
    var src = SOURCES[inp.from] ? inp.from : 'slope', dp = clampInt(inp.dp, 0, 12, 4);
    var au = ANGLE_UNITS[inp.angleUnit] ? inp.angleUnit : 'deg';
    var unit = UNITS.hasOwnProperty(inp.unit || '') ? UNITS[inp.unit || ''] : '', ul = unit ? ' ' + unit : '';
    var errors = [], v = {};
    var LAB = { slope: { a: 'Slope m' }, angle: { a: 'Angle' }, grade: { a: 'Percentage grade' }, riserun: { a: 'Rise', b: 'Run' }, ratio: { a: 'Rise part of the ratio', b: 'Run part of the ratio' } }[src];
    function take(k, raw, label) {
      var p = parseNumber(raw);
      if (p.ok) { v[k] = p.value; return; }
      var msg = p.error === 'empty' ? label + ': enter a number.' : p.error === 'comma' ? label + ': use a decimal point, not a comma (for example 2.5), or a fraction such as 5/2.' : p.error === 'zero-denominator' ? label + ': a fraction cannot have a denominator of zero.' : label + ': \u201c' + String(raw).trim() + '\u201d is not a number. Use a value such as 3, -2.5, 7/3 or 1e-3.';
      errors.push({ field: k, message: msg });
    }
    if (src === 'grade') take('a', cleanField(inp.a, /%/g), LAB.a);
    else if (src === 'angle') take('a', cleanField(inp.a, /\u00b0|deg$/gi), LAB.a);
    else take('a', inp.a, LAB.a);
    if (LAB.b) take('b', inp.b, LAB.b);
    var scale = null;
    if (String(inp.scale === undefined ? '' : inp.scale).trim() !== '') {
      var sp = parseNumber(inp.scale);
      if (sp.ok) scale = sp.value; else errors.push({ field: 'scale', message: 'Horizontal run to scale to: ' + (sp.error === 'invalid' ? '\u201c' + String(inp.scale).trim() + '\u201d is not a number.' : 'enter a valid number.') });
    }
    var angDeg = null;
    if (!errors.length && src === 'angle') {
      var av = ratToNumber(v.a);
      angDeg = au === 'deg' ? av : (au === 'rad' ? av * DEG : av * 0.9);
      if (Math.abs(angDeg) > 90 + 1e-12) errors.push({ field: 'a', message: 'Angle: a line\u2019s angle of inclination must be between \u221290\u00b0 and 90\u00b0 (\u2212100 to 100 gradians, \u2212\u03c0/2 to \u03c0/2 radians). Subtract 180\u00b0 from an angle between 90\u00b0 and 180\u00b0.' });
    }
    if (!errors.length && (src === 'riserun' || src === 'ratio') && rIsZero(v.a) && rIsZero(v.b)) errors.push({ field: 'b', message: src === 'riserun' ? 'Rise and run are both 0: there is no line and no slope.' : 'Both parts of the ratio are 0: there is no slope.' });
    if (errors.length) return { ok: false, errors: errors };

    var res = { ok: true, version: VERSION, mode: 'gradient', from: src, dp: dp, unit: unit, warnings: [], steps: [] };
    var steps = res.steps, warn = res.warnings, F = function (r) { return fmtFixed(r, dp); };
    var m = null, vertical = false, approx = false, theta;

    if (src === 'slope') { m = v.a; steps.push('Given slope m = ' + friendly(m)); }
    else if (src === 'grade') { m = rDiv(v.a, rInt(100)); steps.push('Slope m = grade / 100 = ' + friendly(v.a) + ' / 100 = ' + friendly(m)); }
    else if (src === 'riserun') {
      if (rIsZero(v.b)) { vertical = true; steps.push('Run = 0, so m = rise / 0 is undefined: the line is vertical.'); }
      else { m = rDiv(v.a, v.b); steps.push('Slope m = rise / run = ' + friendly(v.a) + ' / ' + paren(v.b) + ' = ' + (m.d === ONE ? m.n.toString() : fracText(m) + ' = ' + F(m))); }
    } else if (src === 'ratio') {
      if (rIsZero(v.b)) { vertical = true; steps.push('Ratio ' + friendly(v.a) + ' : 0 has no run, so the line is vertical and the slope is undefined.'); }
      else { m = rDiv(v.a, v.b); steps.push('Slope m = rise part / run part = ' + friendly(v.a) + ' / ' + paren(v.b) + ' = ' + (m.d === ONE ? m.n.toString() : fracText(m) + ' = ' + F(m))); }
    } else {
      theta = angDeg;
      if (Math.abs(theta) >= 90 - 1e-12) { vertical = true; theta = theta < 0 ? -90 : 90; steps.push('\u03b8 = ' + (theta < 0 ? '\u2212' : '') + '90\u00b0, a vertical line: tan \u03b8 is undefined, so the slope is undefined.'); }
      else {
        var tn = Math.tan(theta / DEG); m = parseDecimal(tn.toPrecision(15)); approx = !(m.d === ONE && babs(m.n) <= ONE);
        steps.push('\u03b8 = ' + fmtNum(theta, dp) + '\u00b0' + (au === 'deg' ? '' : ' (converted from ' + friendly(v.a) + (au === 'rad' ? ' rad' : ' grad') + ')') + '.  Slope m = tan \u03b8 = ' + fmtSig(m, 10));
      }
    }
    res.vertical = vertical; res.horizontal = !vertical && rIsZero(m); res.m = m; res.approx = approx;
    if (theta === undefined) theta = inclinationDeg(m, vertical);
    res.theta = theta; res.thetaRad = theta / DEG;
    var thetaRad = src === 'angle' && au === 'rad' && !vertical ? ratToNumber(v.a) : res.thetaRad;
    res.thetaRad = thetaRad;

    var f = res.fmt = {}, mT = approx && m ? fmtSig(m, 10) : (m ? F(m) : '');
    if (vertical) {
      res.type = 'undefined'; f.slope = 'Undefined'; f.slopeFraction = ''; f.grade = 'Undefined'; f.ratio = '1 : 0'; f.ratioNote = 'no run'; f.permille = 'Undefined'; f.oneIn = '\u2014';
      f.sinPct = '100%'; f.secant = 'Undefined'; f.direction = 'Vertical: neither uphill nor downhill in the left-to-right sense.';
      steps.push('Percentage grade, per mille and the ratio 1 : n do not exist for a vertical line (infinite grade).');
    } else {
      res.type = res.horizontal ? 'zero' : (rSign(m) > 0 ? 'positive' : 'negative');
      f.slope = (approx ? '\u2248 ' : '') + F(m); f.slopeFraction = (!approx && m.d !== ONE) ? fracText(m) : '';
      var grade = rMul(m, rInt(100)); res.grade = grade; f.grade = (approx ? '\u2248 ' : '') + F(grade) + '%';
      steps.push('Percentage grade = m \u00d7 100 = ' + mT + ' \u00d7 100 = ' + F(grade) + '%   (vertical change divided by horizontal run, not by sloping length)');
      if (src !== 'angle') steps.push('Angle  \u03b8 = tan\u207b\u00b9(m) = tan\u207b\u00b9(' + F(m) + ') = ' + fmtNum(theta, dp) + '\u00b0');
      if (res.horizontal) { f.ratio = 'Level'; f.ratioNote = 'no rise'; f.oneIn = '\u2014'; steps.push('Gradient ratio: a level line has no rise, so there is no 1 : n ratio.'); }
      else {
        var n = rAbs(rDiv(rInt(1), m)); res.ratioN = n; f.ratio = (approx ? '\u2248 ' : '') + '1 : ' + F(n); f.ratioNote = '1 vertical to ' + F(n) + ' horizontal'; f.oneIn = '1 in ' + F(n);
        steps.push('Gradient ratio  1 : n  with n = 1 / |m| = 1 / ' + (approx ? fmtSig(rAbs(m), 10) : F(rAbs(m))) + ' = ' + F(n));
      }
      var pm = rMul(m, rInt(1000)); res.permille = pm; f.permille = (approx ? '\u2248 ' : '') + F(pm) + '\u2030';
      var mn = ratToNumber(m), secv = Math.hypot(1, mn); res.secant = secv; f.secant = fmtNum(secv, dp + 2);
      f.sinPct = fmtNum(Math.abs(Math.sin(thetaRad)) * 100, dp) + '%';
      f.direction = res.horizontal ? 'Level: no rise in either direction.' : (rSign(m) > 0 ? 'Uphill travelling left to right (increasing x); downhill travelling right to left.' : 'Downhill travelling left to right (increasing x); uphill travelling right to left.');
    }
    f.angleDeg = fmtNum(theta, dp) + '\u00b0'; f.angleRad = fmtNum(thetaRad, Math.max(dp, 4)) + ' rad'; f.angleGrad = fmtNum(theta / 0.9, dp) + ' grad'; f.angleDMS = toDMS(theta, 2);
    f.type = TYPES[res.type].name; f.typeText = TYPES[res.type].text;
    steps.push('Angle in other units: ' + f.angleRad + ', ' + f.angleGrad + ', ' + f.angleDMS);

    /* scaling to a real horizontal run */
    if (scale !== null && !vertical) {
      var rise = rMul(m, scale), len = Math.hypot(ratToNumber(scale), ratToNumber(rise));
      res.scaled = { run: scale, rise: rise, length: len };
      f.scaleRun = friendly(scale) + ul; f.scaleRise = (approx ? '\u2248 ' : '') + F(rise) + ul; f.scaleLen = fmtNum(len, dp) + ul;
      steps.push('For a horizontal run of ' + friendly(scale) + ul + ': rise = m \u00d7 run = ' + F(rise) + ul + ', and the sloping length = \u221a(run\u00b2 + rise\u00b2) = ' + fmtNum(len, dp) + ul);
    } else if (scale !== null && vertical) warn.push('A vertical line has no horizontal run, so the scaling was skipped.');

    var ag = Math.abs(theta);
    if (!vertical && !res.horizontal) {
      if (ag < 0.01) warn.push('This gradient is almost level. The exact value is shown; it is not rounded to zero.');
      else if (ag > 89.99) warn.push('This gradient is almost vertical. The exact value is shown; it is not treated as undefined.');
      if (Math.abs(ratToNumber(res.grade)) > 100) warn.push('A grade above 100% means the rise is larger than the run (steeper than 45\u00b0). It is valid, and different from 100% of the sloping length.');
    }
    if (approx) warn.push('The slope is tan \u03b8, which for most angles does not end as a decimal, so the slope, grade, per mille and ratio are rounded values (15 significant digits internally).');
    if (unit && res.scaled) warn.push('Rise, run and sloping length are in ' + unit + '. Slope, grade, ratio and angle have no unit.');
    res.summary = (vertical ? 'Vertical line: slope undefined, angle ' + f.angleDeg + '.' : 'Slope ' + f.slope + (f.slopeFraction ? ' (' + f.slopeFraction + ')' : '') + ', grade ' + f.grade + ', angle ' + f.angleDeg + ', ratio ' + f.ratio + '. ' + f.direction);
    return res;
  }


  /* ---------- MODE 04: line equation ---------- */
  function lcmBig(a, b) { return a === ZERO || b === ZERO ? ZERO : babs(a * b) / gcd(a, b); }
  function stdTerms(A, B) {
    var t = '';
    if (A !== ZERO) t += (A === ONE ? 'x' : (A === -ONE ? '\u2212x' : (A < ZERO ? '\u2212' + (-A).toString() : A.toString()) + 'x'));
    if (B !== ZERO) {
      var bt = (babs(B) === ONE ? 'y' : babs(B).toString() + 'y');
      if (t === '') t = (B < ZERO ? '\u2212' : '') + bt; else t += (B < ZERO ? ' \u2212 ' : ' + ') + bt;
    }
    return t;
  }
  /* normalise rational Ax + By = C to whole numbers, lowest terms, A > 0 (or A = 0, B > 0) */
  function normStd(A, B, C) {
    var den = lcmBig(lcmBig(A.d, B.d), C.d), a = A.n * (den / A.d), b = B.n * (den / B.d), c = C.n * (den / C.d);
    var g = gcd(gcd(a, b), c); if (g > ONE) { a = a / g; b = b / g; c = c / g; }
    if (a < ZERO || (a === ZERO && b < ZERO)) { a = -a; b = -b; c = -c; }
    var terms = stdTerms(a, b), rhs = c < ZERO ? '\u2212' + (-c).toString() : c.toString();
    var gen = terms + (c === ZERO ? '' : (c > ZERO ? ' \u2212 ' + c.toString() : ' + ' + (-c).toString())) + ' = 0';
    return { A: a, B: b, C: c, text: terms + ' = ' + rhs, general: gen };
  }
  function interceptForm(xi, yi) {
    function den(r, first) { var t = friendly(rAbs(r)); if (r.d !== ONE && decimalExact(rAbs(r), 6) === null) t = '(' + t + ')'; return t; }
    var xs = 'x/' + (rSign(xi) < 0 ? '(' + friendly(xi) + ')' : den(xi)).replace('(-', '(\u2212');
    return xs + (rSign(yi) < 0 ? ' \u2212 ' : ' + ') + 'y/' + den(yi) + ' = 1';
  }

  /* ----- linear equation parser: x and y, + - * /, parentheses, implicit multiplication ----- */
  function ParseErr(code, msg) { this.code = code; this.msg = msg; }
  function pConst(r) { return { x: R(ZERO), y: R(ZERO), c: r }; }
  function pAdd(a, b) { return { x: rAdd(a.x, b.x), y: rAdd(a.y, b.y), c: rAdd(a.c, b.c) }; }
  function pNeg(a) { return { x: rNeg(a.x), y: rNeg(a.y), c: rNeg(a.c) }; }
  function pIsConst(a) { return rIsZero(a.x) && rIsZero(a.y); }
  function pScale(a, k) { return { x: rMul(a.x, k), y: rMul(a.y, k), c: rMul(a.c, k) }; }
  function pMul(a, b) {
    if (pIsConst(a)) return pScale(b, a.c);
    if (pIsConst(b)) return pScale(a, b.c);
    throw new ParseErr('nonlinear', 'Two terms with x or y are multiplied together (for example x\u00b7y or x\u00b7x). A straight line has only x and y on their own, never x\u00b2, xy or y\u00b2.');
  }
  function pDiv(a, b) {
    if (!pIsConst(b)) throw new ParseErr('nonlinear', 'Dividing by an expression that contains x or y does not give a straight line.');
    if (rIsZero(b.c)) throw new ParseErr('zero-divide', 'Division by zero.');
    return pScale(a, rDiv(rInt(1), b.c));
  }
  function tokenize(src) {
    var s = String(src).replace(/[\u2212\u2013\u2014]/g, '-').replace(/[\u00d7\u00b7\u22c5]/g, '*').replace(/\u00f7/g, '/').replace(/[\[\{]/g, '(').replace(/[\]\}]/g, ')');
    var toks = [], i = 0, m;
    while (i < s.length) {
      var ch = s.charAt(i);
      if (/\s/.test(ch)) { i++; continue; }
      if ((m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(i)))) { var v = parseDecimal(m[1]); if (!v) throw new ParseErr('syntax', 'Could not read the number \u201c' + m[1] + '\u201d.'); toks.push({ t: 'num', v: v, at: i }); i += m[1].length; continue; }
      if (ch === 'x' || ch === 'X') { toks.push({ t: 'var', v: 'x', at: i }); i++; continue; }
      if (ch === 'y' || ch === 'Y') { toks.push({ t: 'var', v: 'y', at: i }); i++; continue; }
      if (ch === '+' || ch === '-' || ch === '*' || ch === '/') { toks.push({ t: 'op', v: ch, at: i }); i++; continue; }
      if (ch === '(') { toks.push({ t: 'lp', at: i }); i++; continue; }
      if (ch === ')') { toks.push({ t: 'rp', at: i }); i++; continue; }
      if (ch === '=') { toks.push({ t: 'eq', at: i }); i++; continue; }
      if (ch === '^' || ch === '\u00b2' || ch === '\u00b3') throw new ParseErr('nonlinear', 'Powers such as x\u00b2 are not allowed: a straight line has x and y only to the first power.');
      if (/[a-zA-Z]/.test(ch)) throw new ParseErr('variables', 'The letter \u201c' + ch + '\u201d is not allowed. Use only x and y.');
      if (ch === ',') throw new ParseErr('syntax', 'Use a decimal point, not a comma.');
      throw new ParseErr('syntax', 'Unexpected character \u201c' + ch + '\u201d.');
    }
    return toks;
  }
  function parseSide(toks) {
    var pos = 0;
    function peek() { return toks[pos]; }
    function startsFactor(t) { return t && (t.t === 'num' || t.t === 'var' || t.t === 'lp'); }
    function primary() {
      var t = toks[pos++];
      if (!t) throw new ParseErr('syntax', 'The expression ends too soon.');
      if (t.t === 'num') return pConst(t.v);
      if (t.t === 'var') return t.v === 'x' ? { x: rInt(1), y: R(ZERO), c: R(ZERO) } : { x: R(ZERO), y: rInt(1), c: R(ZERO) };
      if (t.t === 'lp') { var e = expr(); var c = toks[pos++]; if (!c || c.t !== 'rp') throw new ParseErr('syntax', 'A closing bracket is missing.'); return e; }
      throw new ParseErr('syntax', 'Expected a number, x, y or a bracket here.');
    }
    function unary() {
      var t = peek();
      if (t && t.t === 'op' && (t.v === '+' || t.v === '-')) { pos++; var u = unary(); return t.v === '-' ? pNeg(u) : u; }
      return primary();
    }
    function term() {
      var v = unary();
      for (;;) {
        var t = peek();
        if (t && t.t === 'op' && (t.v === '*' || t.v === '/')) { pos++; var w = unary(); v = t.v === '*' ? pMul(v, w) : pDiv(v, w); }
        else if (startsFactor(t)) {
          if (t.t === 'num' && toks[pos - 1] && toks[pos - 1].t === 'num') throw new ParseErr('syntax', 'Two numbers in a row. Put an operator between them, or write a mixed number as an improper fraction.');
          var w2 = unary(); v = pMul(v, w2);
        } else break;
      }
      return v;
    }
    function expr() {
      var v = term();
      for (;;) { var t = peek(); if (t && t.t === 'op' && (t.v === '+' || t.v === '-')) { pos++; var w = term(); v = t.v === '+' ? pAdd(v, w) : pAdd(v, pNeg(w)); } else break; }
      return v;
    }
    var out = expr();
    if (pos < toks.length) throw new ParseErr('syntax', 'Could not read the part of the equation starting at \u201c' + (toks[pos].v !== undefined && toks[pos].v.n === undefined ? toks[pos].v : (toks[pos].t === 'rp' ? ')' : toks[pos].t === 'lp' ? '(' : '?')) + '\u201d.');
    return out;
  }
  /* returns {ok, A, B, C} as rationals for Ax + By = C, or {ok:false, code, message} */
  function parseLinearEquation(text) {
    if (text === null || text === undefined || String(text).trim() === '') return { ok: false, code: 'empty', message: 'Enter an equation such as y = 2x + 3, 4x - 3y = 0 or y - 4 = 4/3(x - 3).' };
    try {
      var toks = tokenize(text), eqs = toks.filter(function (t) { return t.t === 'eq'; }).length;
      if (eqs === 0) return { ok: false, code: 'no-equals', message: 'An equation needs an equals sign, for example y = 2x + 3.' };
      if (eqs > 1) return { ok: false, code: 'multiple-equals', message: 'Use exactly one equals sign.' };
      var k = toks.findIndex(function (t) { return t.t === 'eq'; }), L = toks.slice(0, k), Rr = toks.slice(k + 1);
      if (!L.length || !Rr.length) return { ok: false, code: 'syntax', message: 'Both sides of the equals sign need something.' };
      var l = parseSide(L), r = parseSide(Rr);
      var A = rSub(l.x, r.x), B = rSub(l.y, r.y), C = rSub(r.c, l.c);
      if (rIsZero(A) && rIsZero(B)) return { ok: false, code: rIsZero(C) ? 'identity' : 'contradiction', message: rIsZero(C) ? 'Both sides are always equal (0 = 0), so every point satisfies this and it is not a line.' : 'No point can satisfy this equation, because x and y cancel and what is left is false. It is not a line.' };
      return { ok: true, A: A, B: B, C: C };
    } catch (e) {
      if (e instanceof ParseErr) return { ok: false, code: e.code, message: e.msg };
      throw e;
    }
  }

  var LE_FROM = { points: 1, pointslope: 1, slopeint: 1, standard: 1, text: 1 };
  function lineEquation(inp) {
    inp = inp || {};
    var src = LE_FROM[inp.from] ? inp.from : 'points', dp = clampInt(inp.dp, 0, 12, 4), errors = [], v = {};
    var LAB = { x1: 'Point 1, x\u2081', y1: 'Point 1, y\u2081', x2: 'Point 2, x\u2082', y2: 'Point 2, y\u2082', m: 'Slope m', b: 'y-intercept b', A: 'A', B: 'B', C: 'C', refx: 'Reference x' };
    function take(k, raw) {
      var p = parseNumber(raw);
      if (p.ok) { v[k] = p.value; return; }
      var msg = p.error === 'empty' ? LAB[k] + ': enter a number.' : p.error === 'comma' ? LAB[k] + ': use a decimal point, not a comma, or a fraction such as 5/2.' : p.error === 'zero-denominator' ? LAB[k] + ': a fraction cannot have a denominator of zero.' : LAB[k] + ': \u201c' + String(raw).trim() + '\u201d is not a number.';
      errors.push({ field: k, message: msg });
    }
    var vertical = false, m = null, ref = null, std = null, steps = [], F = function (r) { return fmtFixed(r, dp); };
    var refxRaw = inp.refx === undefined || inp.refx === null ? '' : String(inp.refx).trim();
    if (src === 'points') { take('x1', inp.x1); take('y1', inp.y1); take('x2', inp.x2); take('y2', inp.y2); }
    else if (src === 'pointslope') { take('x1', inp.x1); take('y1', inp.y1); if (!inp.vertical) take('m', inp.m); }
    else if (src === 'slopeint') { take('m', inp.m); take('b', inp.b); }
    else if (src === 'standard') { take('A', inp.A); take('B', inp.B); take('C', inp.C); }
    var parsed = null;
    if (src === 'text') { parsed = parseLinearEquation(inp.text); if (!parsed.ok) errors.push({ field: 'text', message: parsed.message }); }
    if (!errors.length && refxRaw !== '' && src !== 'points' && src !== 'pointslope') take('refx', refxRaw);
    if (!errors.length && src === 'standard' && rIsZero(v.A) && rIsZero(v.B)) errors.push({ field: 'B', message: 'A and B cannot both be 0. With A = B = 0 the equation is ' + (rIsZero(v.C) ? '0 = 0, true for every point, not a line.' : '0 = ' + friendly(v.C) + ', which no point satisfies.') });
    if (!errors.length && src === 'points' && rCmp(v.x1, v.x2) === 0 && rCmp(v.y1, v.y2) === 0) errors.push({ field: 'x2', message: 'The two points are identical, so they do not define a line. Enter two different points.' });
    if (errors.length) return { ok: false, errors: errors };

    var x1, y1, labelRef = null;
    if (src === 'points') {
      var dx = rSub(v.x2, v.x1), dy = rSub(v.y2, v.y1); x1 = v.x1; y1 = v.y1;
      vertical = rIsZero(dx); m = vertical ? null : rDiv(dy, dx);
      steps.push('Two points: P\u2081 = (' + friendly(v.x1) + ', ' + friendly(v.y1) + ') and P\u2082 = (' + friendly(v.x2) + ', ' + friendly(v.y2) + ')');
      steps.push(vertical ? 'Same x for both points, so the line is vertical: x = ' + friendly(v.x1) : 'Slope m = (y\u2082 \u2212 y\u2081) / (x\u2082 \u2212 x\u2081) = (' + friendly(v.y2) + ' \u2212 ' + paren(v.y1) + ') / (' + friendly(v.x2) + ' \u2212 ' + paren(v.x1) + ') = ' + friendly(dy) + ' / ' + paren(dx) + ' = ' + (m.d === ONE ? m.n.toString() : fracText(m)));
      labelRef = 'P\u2081';
    } else if (src === 'pointslope') {
      x1 = v.x1; y1 = v.y1; vertical = !!inp.vertical; m = vertical ? null : v.m;
      steps.push('Point (' + friendly(x1) + ', ' + friendly(y1) + ')' + (vertical ? ' on a vertical line' : ' with slope m = ' + friendly(m)));
      labelRef = 'the given point';
    } else {
      var A0, B0, C0;
      if (src === 'slopeint') { A0 = v.m; B0 = rInt(-1); C0 = rNeg(v.b); steps.push('Slope-intercept form y = mx + b with m = ' + friendly(v.m) + ' and b = ' + friendly(v.b)); }
      else if (src === 'standard') { A0 = v.A; B0 = v.B; C0 = v.C; steps.push('Standard form  ' + friendly(v.A) + 'x + ' + paren(v.B) + 'y = ' + friendly(v.C)); }
      else { A0 = parsed.A; B0 = parsed.B; C0 = parsed.C; steps.push('Read the equation as A x + B y = C with A = ' + friendly(A0) + ', B = ' + friendly(B0) + ', C = ' + friendly(C0)); }
      if (rIsZero(B0)) { vertical = true; x1 = rDiv(C0, A0); y1 = rInt(0); m = null; steps.push('B = 0, so x = C / A = ' + friendly(x1) + ': a vertical line.'); }
      else {
        m = rNeg(rDiv(A0, B0)); var b0 = rDiv(C0, B0);
        steps.push('Solve for y:  y = (\u2212A/B)x + C/B  gives  m = ' + friendly(m) + ',  b = ' + friendly(b0));
        if (refxRaw !== '') { x1 = v.refx; y1 = rAdd(rMul(m, x1), b0); labelRef = 'x = ' + friendly(x1); }
        else { x1 = rInt(0); y1 = b0; labelRef = 'the y-intercept'; }
      }
      if (vertical) labelRef = 'the x-intercept';
    }
    var L = lineForms(x1, y1, m, vertical);
    var S = normStd(vertical ? rInt(1) : m, vertical ? R(ZERO) : rInt(-1), vertical ? x1 : rSub(rMul(m, x1), y1));
    var res = { ok: true, version: VERSION, mode: 'lineEquation', from: src, dp: dp, vertical: vertical, horizontal: !vertical && rIsZero(m), m: m, ref: { x: x1, y: y1 }, refLabel: labelRef, line: L, std: S, warnings: [], steps: steps };
    var forms = res.forms = {};
    forms.slopeIntercept = L.slopeIntercept; forms.pointSlope = L.pointSlope ? L.pointSlope : null; forms.standard = S.text; forms.general = S.general; forms.vertical = vertical ? L.eq : null;
    forms.intercept = (L.xint.kind === 'value' && L.yint.kind === 'value' && !rIsZero(L.xint.value) && !rIsZero(L.yint.value)) ? interceptForm(L.xint.value, L.yint.value) : null;

    if (vertical) {
      steps.push('Equation: ' + L.eq + '. Slope-intercept and point-slope forms need a slope, so they do not exist for a vertical line.');
      steps.push('Standard form: ' + S.text + '   General form: ' + S.general);
    } else {
      if (src !== 'slopeint') steps.push('y-intercept  b = y\u2081 \u2212 m x\u2081 = ' + friendly(y1) + ' \u2212 ' + paren(m) + ' \u00d7 ' + paren(x1) + ' = ' + friendly(L.b));
      steps.push('Slope-intercept form:  ' + L.slopeIntercept);
      steps.push('Point-slope form through ' + labelRef + ' (' + friendly(x1) + ', ' + friendly(y1) + '):  ' + L.pointSlope);
      steps.push('Standard form (whole numbers, A \u2265 0):  m x \u2212 y = m x\u2081 \u2212 y\u2081, cleared of fractions, gives  ' + S.text);
      if (forms.intercept) steps.push('Intercept form:  ' + forms.intercept);
    }
    steps.push('Intercepts: ' + (L.xint.kind === 'value' ? 'x-intercept ' + friendly(L.xint.value) : (L.xint.kind === 'all' ? 'the line is the x-axis' : 'no x-intercept')) + '; ' + (L.yint.kind === 'value' ? 'y-intercept ' + friendly(L.yint.value) : (L.yint.kind === 'all' ? 'the line is the y-axis' : 'no y-intercept')) + '.');

    /* vectors */
    var dxv = S.B, dyv = -S.A; if (dxv < ZERO || (dxv === ZERO && dyv < ZERO)) { dxv = -dxv; dyv = -dyv; }
    var gd = gcd(dxv, dyv); if (gd > ONE) { dxv = dxv / gd; dyv = dyv / gd; }
    res.direction = [dxv, dyv]; res.normal = [S.A, S.B];
    /* angle */
    res.theta = inclinationDeg(m, vertical);
    /* sample points */
    res.samples = [];
    for (var k = -2; k <= 2; k++) {
      var sx, sy;
      if (vertical) { sx = x1; sy = rInt(k); } else { sx = rInt(k); sy = rAdd(rMul(m, sx), L.b); }
      res.samples.push({ x: sx, y: sy });
    }
    /* round trip: every printed form must parse back to the same line */
    var rt = [], names = [['Slope-intercept', forms.slopeIntercept], ['Point-slope', forms.pointSlope], ['Standard', forms.standard], ['General', forms.general], ['Vertical line', forms.vertical], ['Intercept', forms.intercept]], allOk = true;
    names.forEach(function (nv) {
      if (!nv[1]) return;
      var pr = parseLinearEquation(nv[1]), same = false;
      if (pr.ok) { var q = normStd(pr.A, pr.B, pr.C); same = q.A === S.A && q.B === S.B && q.C === S.C; }
      if (!same) allOk = false; rt.push({ name: nv[0], text: nv[1], ok: same });
    });
    res.roundTrip = { ok: allOk, rows: rt };
    /* what the graph shows */
    res.markers = src === 'points' ? [{ id: 'P\u2081', x: v.x1, y: v.y1, drag: 'p1' }, { id: 'P\u2082', x: v.x2, y: v.y2, drag: 'p2' }] : [{ id: src === 'pointslope' ? 'P' : 'R', x: x1, y: y1, drag: null }];
    res.fmt = {
      slope: vertical ? 'Undefined' : F(m), slopeFraction: (!vertical && m.d !== ONE) ? fracText(m) : '',
      angle: fmtNum(res.theta, dp) + '\u00b0',
      yint: L.yint.kind === 'value' ? F(L.yint.value) : (L.yint.kind === 'all' ? 'Every point (the y-axis)' : 'None'),
      xint: L.xint.kind === 'value' ? F(L.xint.value) : (L.xint.kind === 'all' ? 'Every point (the x-axis)' : 'None'),
      yintFrac: (L.yint.kind === 'value' && L.yint.value.d !== ONE) ? fracText(L.yint.value) : '', xintFrac: (L.xint.kind === 'value' && L.xint.value.d !== ONE) ? fracText(L.xint.value) : '',
      yintPoint: L.yint.kind === 'value' ? '(0, ' + friendly(L.yint.value) + ')' : '', xintPoint: L.xint.kind === 'value' ? '(' + friendly(L.xint.value) + ', 0)' : '',
      direction: '(' + dxv.toString() + ', ' + dyv.toString() + ')', normal: '(' + S.A.toString() + ', ' + S.B.toString() + ')'
    };
    if (!allOk) res.warnings.push('Internal check: one of the printed forms did not read back to the same line. Please report this input.');
    res.summary = (vertical ? 'Vertical line ' + L.eq : 'Line ' + L.slopeIntercept + ', or ' + S.text + ' in standard form') + (L.xint.kind === 'value' ? '; x-intercept ' + friendly(L.xint.value) : '') + (L.yint.kind === 'value' ? '; y-intercept ' + friendly(L.yint.value) : '') + '.';
    return res;
  }


  /* ---------- MODE 05: midpoint, distance and intercepts ---------- */
  function pf(r) { var t = friendly(r); return (r.d !== ONE || t.charAt(0) === '-') ? '(' + t + ')' : t; }
  function ptText(x, y) { return '(' + friendly(x) + ', ' + friendly(y) + ')'; }
  function midpointDistance(inp) {
    inp = inp || {};
    var mode = inp.mode === 'endpoint' ? 'endpoint' : 'points', dp = clampInt(inp.dp, 0, 12, 4);
    var unit = UNITS.hasOwnProperty(inp.unit || '') ? UNITS[inp.unit || ''] : '', ul = unit ? ' ' + unit : '';
    var errors = [], v = {}, F = function (r) { return fmtFixed(r, dp); };
    var LAB = { x1: mode === 'endpoint' ? 'Known endpoint, x\u2081' : 'Point A, x\u2081', y1: mode === 'endpoint' ? 'Known endpoint, y\u2081' : 'Point A, y\u2081', x2: 'Point B, x\u2082', y2: 'Point B, y\u2082', mx: 'Midpoint, x', my: 'Midpoint, y', ra: 'Ratio, first part', rb: 'Ratio, second part' };
    function take(k, raw) {
      var p = parseNumber(raw);
      if (p.ok) { v[k] = p.value; return; }
      var msg = p.error === 'empty' ? LAB[k] + ': enter a number.' : p.error === 'comma' ? LAB[k] + ': use a decimal point, not a comma, or a fraction such as 5/2.' : p.error === 'zero-denominator' ? LAB[k] + ': a fraction cannot have a denominator of zero.' : LAB[k] + ': \u201c' + String(raw).trim() + '\u201d is not a number. Use a value such as 3, -2.5, 7/3, 1 1/2 or 1e-3.';
      errors.push({ field: k, message: msg });
    }
    take('x1', inp.x1); take('y1', inp.y1);
    if (mode === 'points') { take('x2', inp.x2); take('y2', inp.y2); } else { take('mx', inp.mx); take('my', inp.my); }
    var raRaw = String(inp.ra === undefined || inp.ra === null ? '' : inp.ra).trim(), rbRaw = String(inp.rb === undefined || inp.rb === null ? '' : inp.rb).trim(), useRatio = raRaw !== '' || rbRaw !== '';
    if (useRatio) { take('ra', raRaw); take('rb', rbRaw); }
    if (!errors.length && useRatio) {
      if (rSign(v.ra) < 0 || rSign(v.rb) < 0) errors.push({ field: rSign(v.ra) < 0 ? 'ra' : 'rb', message: 'Ratio: both parts must be 0 or greater. (This calculator divides the segment between A and B; it does not extend it.)' });
      else if (rIsZero(v.ra) && rIsZero(v.rb)) errors.push({ field: 'rb', message: 'Ratio: the two parts cannot both be 0.' });
    }
    if (errors.length) return { ok: false, errors: errors };

    var x1 = v.x1, y1 = v.y1, x2, y2, steps = [];
    if (mode === 'endpoint') {
      x2 = rSub(rMul(rInt(2), v.mx), x1); y2 = rSub(rMul(rInt(2), v.my), y1);
      steps.push('Known endpoint A = ' + ptText(x1, y1) + ' and midpoint M = ' + ptText(v.mx, v.my));
      steps.push('The midpoint is the average of the endpoints, so  B = 2M \u2212 A = (2 \u00d7 ' + paren(v.mx) + ' \u2212 ' + paren(x1) + ', 2 \u00d7 ' + paren(v.my) + ' \u2212 ' + paren(y1) + ') = ' + ptText(x2, y2));
    } else { x2 = v.x2; y2 = v.y2; steps.push('Point A = ' + ptText(x1, y1) + ' and point B = ' + ptText(x2, y2)); }
    var dx = rSub(x2, x1), dy = rSub(y2, y1), D2 = rAdd(rMul(dx, dx), rMul(dy, dy)), dist = sqrtRat(D2);
    var mx = R(x1.n * x2.d + x2.n * x1.d, TWO * x1.d * x2.d), my = R(y1.n * y2.d + y2.n * y1.d, TWO * y1.d * y2.d);
    var identical = rIsZero(dx) && rIsZero(dy), vertical = !identical && rIsZero(dx), horizontal = !identical && rIsZero(dy);
    var res = { ok: true, version: VERSION, mode: mode, dp: dp, unit: unit, A: { x: x1, y: y1 }, B: { x: x2, y: y2 }, M: { x: mx, y: my }, dx: dx, dy: dy, D2: D2, dist: dist, distNum: ratToNumber(dist.exact ? dist.value : dist.approx), identical: identical, vertical: vertical, horizontal: horizontal, warnings: [], steps: steps };
    steps.push('Midpoint  M = ((x\u2081 + x\u2082)/2, (y\u2081 + y\u2082)/2) = ((' + friendly(x1) + ' + ' + paren(x2) + ')/2, (' + friendly(y1) + ' + ' + paren(y2) + ')/2) = ' + ptText(mx, my));
    var dl = 'Distance  d = \u221a(\u0394x\u00b2 + \u0394y\u00b2) = \u221a(' + friendly(rAbs(dx)) + '\u00b2 + ' + friendly(rAbs(dy)) + '\u00b2) = \u221a' + friendly(D2);
    if (dist.exact) dl += ' = ' + friendly(dist.value); else { var rt = sqrtText(dist); if (rt !== '\u221a' + friendly(D2)) dl += ' = ' + rt; dl += ' \u2248 ' + F(dist.approx); }
    steps.push(dl);
    var f = res.fmt = {
      mid: ptText(mx, my), midX: friendly(mx), midY: friendly(my), midDec: '(' + F(mx) + ', ' + F(my) + ')',
      dist: (dist.exact ? friendly(dist.value) : F(dist.approx)) + ul, distExact: dist.exact ? '' : sqrtText(dist), dist2: friendly(D2) + (unit ? ' ' + unit + '\u00b2' : ''),
      dx: friendly(dx) + ul, dy: friendly(dy) + ul, half: (dist.exact ? friendly(rMul(dist.value, R(ONE, TWO))) : F(rMul(dist.approx, R(ONE, TWO)))) + ul
    };
    steps.push('Each half of the segment is d / 2 = ' + f.half + ' (A to M, and M to B).');

    /* line through the points, intercepts, perpendicular bisector */
    if (identical) {
      res.line = null; f.slope = 'No unique line'; f.xint = 'No unique line'; f.yint = 'No unique line'; f.bis = null;
      steps.push('The two points are the same point: the distance is 0, the midpoint is that point, and no unique line passes through it, so there is no slope, no intercept and no perpendicular bisector.');
      res.summary = 'A and B are the same point ' + ptText(x1, y1) + '. Distance 0, midpoint ' + f.mid + '. No unique line.';
      return res;
    }
    var m = vertical ? null : rDiv(dy, dx), L = lineForms(x1, y1, m, vertical); res.line = L; res.m = m;
    f.slope = vertical ? 'Undefined' : (m.d !== ONE && decimalExact(m, 12) === null ? F(m) : friendly(m)); f.slopeFraction = (!vertical && m.d !== ONE) ? fracText(m) : ''; f.eq = L.eq; f.standard = L.std.text;
    function ic(r, axis) { return r.kind === 'value' ? friendly(r.value) : (r.kind === 'all' ? 'Every point (the line is the ' + axis + '-axis)' : 'None'); }
    f.xint = ic(L.xint, 'x'); f.yint = ic(L.yint, 'y'); f.xintPoint = L.xint.kind === 'value' ? '(' + friendly(L.xint.value) + ', 0)' : ''; f.yintPoint = L.yint.kind === 'value' ? '(0, ' + friendly(L.yint.value) + ')' : '';
    f.xintDec = L.xint.kind === 'value' && L.xint.value.d !== ONE ? F(L.xint.value) : ''; f.yintDec = L.yint.kind === 'value' && L.yint.value.d !== ONE ? F(L.yint.value) : '';
    if (vertical) {
      steps.push('Same x for both points, so the line is vertical: ' + L.eq + '. It crosses the x-axis at (' + friendly(x1) + ', 0) and ' + (L.yint.kind === 'all' ? 'is the y-axis itself.' : 'never meets the y-axis, so there is no y-intercept.'));
    } else {
      steps.push('Slope  m = \u0394y / \u0394x = ' + friendly(dy) + ' / ' + paren(dx) + ' = ' + (m.d === ONE ? m.n.toString() : fracText(m)));
      if (rIsZero(m)) steps.push('Horizontal line ' + L.eq + '. It meets the y-axis at (0, ' + friendly(y1) + ') and ' + (L.xint.kind === 'all' ? 'is the x-axis itself, so every point on it is an x-intercept.' : 'never meets the x-axis, so there is no x-intercept (dividing by the zero slope is not attempted).'));
      else {
        steps.push('y-intercept  b = y\u2081 \u2212 m x\u2081 = ' + friendly(y1) + ' \u2212 ' + pf(m) + ' \u00d7 ' + pf(x1) + ' = ' + friendly(L.b) + '   (point (0, ' + friendly(L.b) + '))');
        steps.push('x-intercept  x = \u2212b / m = ' + (rIsZero(L.b) ? '0' : '\u2212' + pf(L.b)) + ' / ' + pf(m) + ' = ' + friendly(L.xint.value) + '   (point (' + friendly(L.xint.value) + ', 0))');
      }
    }
    /* does the segment itself reach the axes? */
    function crossing(a1, a2, b1, kind) { /* parameter t where coordinate a = 0 along A->B */
      if (rIsZero(rSub(a2, a1))) return rIsZero(a1) ? 'along' : 'none';
      var t = rDiv(rNeg(a1), rSub(a2, a1)); return (rSign(t) >= 0 && rCmp(t, rInt(1)) <= 0) ? 'yes' : 'no';
    }
    res.segX = crossing(y1, y2); res.segY = crossing(x1, x2);
    var segTxt = { yes: 'The segment itself crosses it', no: 'The line crosses it outside the segment', none: 'Neither the segment nor the line meets it', along: 'The segment lies along it' };
    f.segXNote = L.xint.kind === 'none' ? segTxt.none : segTxt[res.segX]; f.segYNote = L.yint.kind === 'none' ? segTxt.none : segTxt[res.segY];
    steps.push('The x-axis: ' + f.segXNote.toLowerCase() + '. The y-axis: ' + f.segYNote.toLowerCase() + '.');

    /* perpendicular bisector: through M, perpendicular to AB */
    var bm = null, bvert = false;
    if (vertical) bm = rInt(0); else if (horizontal) bvert = true; else bm = rNeg(rDiv(dx, dy));
    var BL = lineForms(mx, my, bm, bvert); res.bisector = BL;
    f.bis = { eq: BL.eq, standard: BL.std.text, slope: bvert ? 'Undefined' : (bm.d !== ONE && decimalExact(bm, 12) === null ? F(bm) : friendly(bm)), slopeFraction: (!bvert && bm.d !== ONE) ? fracText(bm) : '', pointSlope: BL.pointSlope };
    steps.push('Perpendicular bisector: through M ' + f.mid + ' at right angles to AB. ' + (vertical ? 'AB is vertical, so the bisector is horizontal: ' : (horizontal ? 'AB is horizontal, so the bisector is vertical: ' : 'Its slope is the negative reciprocal \u2212\u0394x/\u0394y = ' + fracText(bm) + ': ')) + BL.eq + '   (standard form ' + BL.std.text + ')');

    /* division point */
    if (useRatio) {
      var sum = rAdd(v.ra, v.rb), px = rDiv(rAdd(rMul(v.rb, x1), rMul(v.ra, x2)), sum), py = rDiv(rAdd(rMul(v.rb, y1), rMul(v.ra, y2)), sum);
      res.division = { x: px, y: py, ra: v.ra, rb: v.rb, t: rDiv(v.ra, sum) };
      f.division = ptText(px, py); f.divisionDec = '(' + F(px) + ', ' + F(py) + ')'; f.divisionRatio = friendly(v.ra) + ' : ' + friendly(v.rb); f.divisionFrac = fracText(res.division.t);
      steps.push('Point P dividing AB in the ratio AP : PB = ' + f.divisionRatio + ':  P = (b\u00b7A + a\u00b7B) / (a + b) = (' + friendly(v.rb) + ' \u00d7 ' + ptText(x1, y1) + ' + ' + friendly(v.ra) + ' \u00d7 ' + ptText(x2, y2) + ') / ' + friendly(sum) + ' = ' + f.division + '   (' + fracText(res.division.t) + ' of the way from A to B)');
    }
    if (unit) res.warnings.push('Distances are in ' + unit + '. Coordinates and the slope have no unit.');
    res.summary = 'A ' + ptText(x1, y1) + ', B ' + ptText(x2, y2) + ': midpoint ' + f.mid + ', distance ' + f.dist + (f.distExact ? ' (' + f.distExact + ')' : '') + ', x-intercept ' + f.xint + ', y-intercept ' + f.yint + '.';
    return res;
  }


  /* ---------- MODE 06: parallel and perpendicular lines ---------- */
  function slopeTxt(m) { return m === null ? 'Undefined' : friendly(m); }
  function lineInfo(r) {
    var st = r.std;
    return { eq: r.line.eq, std: st.text, general: st.general, vertical: r.vertical, horizontal: r.horizontal, m: r.m, A: st.A, B: st.B, C: st.C, slope: slopeTxt(r.m), source: r };
  }
  function lineRelations(inp) {
    inp = inp || {};
    var mode = inp.mode === 'compare' ? 'compare' : 'through', dp = clampInt(inp.dp, 0, 12, 4), errors = [], F = function (r) { return fmtFixed(r, dp); };
    var unit = UNITS.hasOwnProperty(inp.unit || '') ? UNITS[inp.unit || ''] : '', ul = unit ? ' ' + unit : '';
    function spec(obj, prefix, label) {
      var r = lineEquation(Object.assign({}, obj || {}, { dp: dp }));
      if (!r.ok) { r.errors.forEach(function (e) { errors.push({ field: prefix + '_' + e.field, message: label + ': ' + e.message }); }); return null; }
      return r;
    }
    var res = { ok: true, version: VERSION, mode: mode, dp: dp, warnings: [], steps: [], unit: unit }, steps = res.steps, f = res.fmt = {};

    if (mode === 'through') {
      var r0 = spec(inp.ref, 'r', 'Reference line'), px = null, py = null;
      var pa = parseNumber(inp.px), pb = parseNumber(inp.py);
      if (!pa.ok) errors.push({ field: 'px', message: 'Point P, x: ' + (pa.error === 'empty' ? 'enter a number.' : pa.error === 'comma' ? 'use a decimal point, not a comma.' : pa.error === 'zero-denominator' ? 'a fraction cannot have a denominator of zero.' : '\u201c' + String(inp.px).trim() + '\u201d is not a number.') }); else px = pa.value;
      if (!pb.ok) errors.push({ field: 'py', message: 'Point P, y: ' + (pb.error === 'empty' ? 'enter a number.' : pb.error === 'comma' ? 'use a decimal point, not a comma.' : pb.error === 'zero-denominator' ? 'a fraction cannot have a denominator of zero.' : '\u201c' + String(inp.py).trim() + '\u201d is not a number.') }); else py = pb.value;
      if (errors.length) return { ok: false, errors: errors };
      var kind = inp.kind === 'parallel' || inp.kind === 'perpendicular' ? inp.kind : 'both';
      var L = lineInfo(r0); res.ref = L; res.P = { x: px, y: py }; res.kind = kind;
      var Ar = R(L.A), Br = R(L.B), Cr = R(L.C);
      var tt = rSub(rAdd(rMul(Ar, px), rMul(Br, py)), Cr), K = L.A * L.A + L.B * L.B;
      var onLine = rIsZero(tt); res.onLine = onLine;
      var d2 = R(tt.n * tt.n, tt.d * tt.d * K), dist = sqrtRat(d2); res.dist = dist; res.distNum = ratToNumber(dist.exact ? dist.value : dist.approx);
      var foot = { x: rSub(px, rDiv(rMul(tt, Ar), R(K))), y: rSub(py, rDiv(rMul(tt, Br), R(K))) }; res.foot = foot;
      steps.push('Reference line: ' + L.eq + '   (standard form ' + L.std + ')' + (L.vertical ? '. It is vertical, so its slope is undefined.' : '. Its slope is m = ' + slopeTxt(L.m) + '.'));
      steps.push('Point P = ' + ptText(px, py));
      /* parallel */
      var par = lineForms(px, py, L.m, L.vertical), parStd = normStd(Ar, Br, rAdd(rMul(Ar, px), rMul(Br, py)));
      res.parallel = { eq: par.eq, std: parStd.text, slope: slopeTxt(L.m), pointSlope: par.pointSlope, vertical: L.vertical, m: L.m, forms: par, A: parStd.A, B: parStd.B, C: parStd.C };
      steps.push('Parallel line: it has the same slope' + (L.vertical ? ' (both are vertical)' : ' m = ' + friendly(L.m)) + ' and passes through P. ' + (L.vertical ? 'Equation: ' : 'Point-slope form gives ') + (L.vertical ? par.eq : par.pointSlope + ', which simplifies to ' + par.slopeIntercept) + '   (standard form ' + parStd.text + ')');
      /* perpendicular */
      var pm = null, pv = false;
      if (L.vertical) pm = rInt(0); else if (L.horizontal) pv = true; else pm = rNeg(rDiv(rInt(1), L.m));
      var perp = lineForms(px, py, pm, pv), perpStd = normStd(R(-L.B), R(L.A), rAdd(rMul(R(-L.B), px), rMul(Ar, py)));
      res.perpendicular = { eq: perp.eq, std: perpStd.text, slope: slopeTxt(pm), pointSlope: perp.pointSlope, vertical: pv, m: pm, forms: perp, A: perpStd.A, B: perpStd.B, C: perpStd.C };
      steps.push('Perpendicular line: ' + (L.vertical ? 'the reference is vertical, so the perpendicular is horizontal (slope 0), ' : (L.horizontal ? 'the reference is horizontal (slope 0), so the perpendicular is vertical, with undefined slope, ' : 'its slope is the negative reciprocal \u22121 / m = \u22121 / ' + pf(L.m) + ' = ' + friendly(pm) + ', ')) + 'through P. ' + (pv ? 'Equation: ' + perp.eq : (L.vertical ? 'Equation: ' + perp.eq : 'Point-slope form gives ' + perp.pointSlope + ', which simplifies to ' + perp.slopeIntercept)) + '   (standard form ' + perpStd.text + ')');
      if (!L.vertical && !L.horizontal) steps.push('Check: m \u00d7 (perpendicular slope) = ' + pf(L.m) + ' \u00d7 ' + pf(pm) + ' = ' + friendly(rMul(L.m, pm)) + '. The product of perpendicular slopes is \u22121.');
      else steps.push('A vertical line and a horizontal line are perpendicular, even though the negative-reciprocal rule \u22121/m cannot be used when one slope is 0 or undefined.');
      /* distance and foot */
      steps.push(onLine ? 'P lies on the reference line (A x + B y = C holds), so the parallel line is the reference line itself, the foot of the perpendicular is P, and the distance is 0.' : 'Distance from P to the reference line: d = |A x\u2080 + B y\u2080 \u2212 C| / \u221a(A\u00b2 + B\u00b2) = |' + friendly(tt) + '| / \u221a' + K.toString() + ' = ' + (dist.exact ? friendly(dist.value) : sqrtText(dist) + ' \u2248 ' + F(dist.approx)) + '. This is also the distance between the reference line and the parallel line through P.');
      if (!onLine) steps.push('Foot of the perpendicular (where the perpendicular through P meets the reference line): F = P \u2212 t(A, B)/(A\u00b2 + B\u00b2), with t = ' + friendly(tt) + ', gives F = ' + ptText(foot.x, foot.y));
      f.dist = (dist.exact ? friendly(dist.value) : F(dist.approx)) + ul; f.distExact = dist.exact ? '' : sqrtText(dist); f.foot = ptText(foot.x, foot.y); f.footDec = '(' + F(foot.x) + ', ' + F(foot.y) + ')'; f.onLine = onLine;
      f.product = (!L.vertical && !L.horizontal) ? friendly(rMul(L.m, pm)) : 'not used (vertical or horizontal)';
      res.draw = { lines: [{ id: 'ref', A: L.A, B: L.B, C: L.C, label: 'Reference' }], markers: [{ id: 'P', x: px, y: py, drag: 'P' }] };
      if (kind !== 'perpendicular') res.draw.lines.push({ id: 'par', A: parStd.A, B: parStd.B, C: parStd.C, label: 'Parallel' });
      if (kind !== 'parallel') res.draw.lines.push({ id: 'perp', A: perpStd.A, B: perpStd.B, C: perpStd.C, label: 'Perpendicular' });
      if (!onLine) res.draw.markers.push({ id: 'F', x: foot.x, y: foot.y, drag: null });
      res.draw.foot = onLine ? null : foot;
      if (unit) res.warnings.push('Distances are in ' + unit + '. Slopes and coordinates have no unit.');
      res.summary = 'Through P ' + ptText(px, py) + ': parallel line ' + par.eq + '; perpendicular line ' + perp.eq + '. Distance from P to the reference line (' + L.eq + ') is ' + f.dist + (f.distExact ? ' (' + f.distExact + ')' : '') + '.';
      return res;
    }

    /* ---- compare two lines ---- */
    var a = spec(inp.l1, 'a', 'Line 1'), b = spec(inp.l2, 'b', 'Line 2');
    if (errors.length) return { ok: false, errors: errors };
    var L1 = lineInfo(a), L2 = lineInfo(b); res.l1 = L1; res.l2 = L2;
    var A1 = L1.A, B1 = L1.B, C1 = L1.C, A2 = L2.A, B2 = L2.B, C2 = L2.C;
    var det = A1 * B2 - A2 * B1, dot = A1 * A2 + B1 * B2, coincident = det === ZERO && (A1 * C2 - A2 * C1) === ZERO && (B1 * C2 - B2 * C1) === ZERO;
    var relation = coincident ? 'coincident' : (det === ZERO ? 'parallel' : (dot === ZERO ? 'perpendicular' : 'intersecting'));
    res.relation = relation; res.det = det; res.dot = dot;
    f.relation = { coincident: 'Coincident: the same line', parallel: 'Parallel: the lines never meet', perpendicular: 'Perpendicular: the lines meet at 90\u00b0', intersecting: 'Intersecting: the lines meet at one point, not at 90\u00b0' }[relation];
    steps.push('Line 1: ' + L1.eq + '   (standard form ' + L1.std + ').  Slope ' + L1.slope + '.');
    steps.push('Line 2: ' + L2.eq + '   (standard form ' + L2.std + ').  Slope ' + L2.slope + '.');
    steps.push('Parallel test: A\u2081B\u2082 \u2212 A\u2082B\u2081 = ' + A1 + '\u00d7' + (B2 < ZERO ? '(' + B2 + ')' : B2) + ' \u2212 ' + (A2 < ZERO ? '(' + A2 + ')' : A2) + '\u00d7' + (B1 < ZERO ? '(' + B1 + ')' : B1) + ' = ' + det.toString() + (det === ZERO ? ' (zero: the lines have the same direction)' : ' (not zero: the directions differ)'));
    steps.push('Perpendicular test: A\u2081A\u2082 + B\u2081B\u2082 = ' + dot.toString() + (dot === ZERO ? ' (zero: the lines are at right angles)' : ' (not zero: not at right angles)'));
    if (L1.m !== null && L2.m !== null) steps.push('Slope product m\u2081 \u00d7 m\u2082 = ' + pf(L1.m) + ' \u00d7 ' + pf(L2.m) + ' = ' + friendly(rMul(L1.m, L2.m)) + (relation === 'perpendicular' ? ', as expected for perpendicular lines' : '  (perpendicular lines give \u22121; equal slopes give parallel lines)'));
    var special = '';
    if (L1.vertical && L2.vertical) special = 'Both lines are vertical. Their slopes are undefined, but vertical lines are parallel' + (coincident ? ', and here they are the same line.' : '.');
    else if ((L1.vertical && L2.horizontal) || (L2.vertical && L1.horizontal)) special = 'One line is vertical and the other horizontal, so they are perpendicular even though the formula m\u2081m\u2082 = \u22121 cannot be applied (a vertical line has no slope).';
    else if (L1.vertical || L2.vertical) special = 'One line is vertical, so its slope is undefined, and the other is neither horizontal nor vertical, so the lines intersect but are not perpendicular.';
    else if (L1.horizontal && L2.horizontal) special = 'Both lines are horizontal (slope 0): parallel' + (coincident ? ', and here the same line.' : '.');
    res.special = special; if (special) steps.push(special);
    var drawLines = [{ id: 'l1', A: A1, B: B1, C: C1, label: 'Line 1' }, { id: 'l2', A: A2, B: B2, C: C2, label: 'Line 2' }];
    res.draw = { lines: drawLines, markers: [] };
    if (det !== ZERO) {
      var ix = R(C1 * B2 - C2 * B1, det), iy = R(A1 * C2 - A2 * C1, det); res.intersection = { x: ix, y: iy };
      f.intersection = ptText(ix, iy); f.intersectionDec = '(' + F(ix) + ', ' + F(iy) + ')';
      steps.push('Intersection (Cramer\u2019s rule): x = (C\u2081B\u2082 \u2212 C\u2082B\u2081) / det = ' + friendly(ix) + ',  y = (A\u2081C\u2082 \u2212 A\u2082C\u2081) / det = ' + friendly(iy) + '  gives  ' + f.intersection);
      var ang = dot === ZERO ? 90 : Math.atan2(ratToNumber(R(det < ZERO ? -det : det)), ratToNumber(R(dot < ZERO ? -dot : dot))) * DEG; res.angle = ang; f.angle = fmtNum(ang, dp) + '\u00b0';
      steps.push('Angle between the lines (the acute angle): tan\u207b\u00b9(|det| / |A\u2081A\u2082 + B\u2081B\u2082|) = ' + f.angle);
      res.draw.markers.push({ id: 'X', x: ix, y: iy, drag: null });
    } else {
      res.angle = 0; f.angle = '0\u00b0'; f.intersection = coincident ? 'Every point (same line)' : 'None';
      if (!coincident) {
        var x0 = B1 !== ZERO ? rInt(0) : R(C1, A1), y0 = B1 !== ZERO ? R(C1, B1) : rInt(0);
        var tg = rSub(rAdd(rMul(R(A2), x0), rMul(R(B2), y0)), R(C2)), K2 = A2 * A2 + B2 * B2, dd = sqrtRat(R(tg.n * tg.n, tg.d * tg.d * K2)); res.gap = dd;
        f.gap = (dd.exact ? friendly(dd.value) : F(dd.approx)) + ul; f.gapExact = dd.exact ? '' : sqrtText(dd);
        steps.push('Distance between the parallel lines: take the point ' + ptText(x0, y0) + ' on line 1 and find its distance to line 2: |A\u2082x\u2080 + B\u2082y\u2080 \u2212 C\u2082| / \u221a(A\u2082\u00b2 + B\u2082\u00b2) = |' + friendly(tg) + '| / \u221a' + K2.toString() + ' = ' + (dd.exact ? friendly(dd.value) : sqrtText(dd) + ' \u2248 ' + F(dd.approx)));
        res.draw.markers.push({ id: 'Q', x: x0, y: y0, drag: null, hidden: true });
      } else steps.push('The two equations describe the same line, so every point of one is on the other.');
    }
    if (unit && res.gap) res.warnings.push('The gap is in ' + unit + '.');
    res.summary = f.relation + '. Line 1: ' + L1.eq + '. Line 2: ' + L2.eq + '.' + (res.intersection ? ' Intersection ' + f.intersection + ', angle ' + f.angle + '.' : (res.gap ? ' Distance between them ' + f.gap + '.' : ''));
    return res;
  }


  /* ---------- MODE 07: engineering gradient ---------- */
  var APPS = { route: 1, ramp: 1, roof: 1, profile: 1, surface: 1 };
  var RAMP_KNOW = { rise_run: ['Rise', 'Run'], rise_len: ['Rise', 'Ramp length'], run_len: ['Run', 'Ramp length'], rise_grade: ['Rise', 'Gradient (%)'], run_grade: ['Run', 'Gradient (%)'], len_grade: ['Ramp length', 'Gradient (%)'], rise_angle: ['Rise', 'Angle (\u00b0)'], run_angle: ['Run', 'Angle (\u00b0)'], len_angle: ['Ramp length', 'Angle (\u00b0)'] };
  var ROOF_GIVEN = { x12: 1, riserun: 1, angle: 1, grade: 1, ratio: 1 };

  function lenText(r, dp, ul, approx) { return (approx ? '\u2248 ' : '') + fmtFixed(r, dp) + ul; }
  function gradeBundle(m, dp, approx) {
    var c = convertGradient({ from: 'slope', a: approx ? fmtSig(m, 15) : fracText(m), dp: dp }), f = c.fmt, pre = approx ? '\u2248 ' : '';
    return { c: c, slope: pre + f.slope, grade: pre + f.grade.replace('\u2248 ', ''), angle: f.angleDeg, angleRad: f.angleRad, ratio: (approx && f.ratio.charAt(0) !== '\u2248' && f.ratio !== 'Level' ? pre : '') + f.ratio, permille: pre + f.permille.replace('\u2248 ', ''), secant: f.secant, sinPct: f.sinPct, theta: c.theta };
  }
  function limitCheck(gradeAbs, limRaw, dp) {
    var p = parseNumber(limRaw); if (!p.ok) return { error: true };
    if (rSign(p.value) <= 0) return { error: true, nonpos: true };
    var diff = rSub(gradeAbs, p.value), within = rSign(diff) <= 0;
    return { within: within, limit: p.value, text: within ? 'Within the limit you entered: ' + fmtFixed(gradeAbs, dp) + '% is not more than ' + friendly(p.value) + '%.' : 'Exceeds the limit you entered: ' + fmtFixed(gradeAbs, dp) + '% is above ' + friendly(p.value) + '% by ' + fmtFixed(diff, dp) + (rCmp(diff, rInt(1)) === 0 ? ' percentage point.' : ' percentage points.') };
  }
  var APP_DISCLAIMER = 'Gradient limits for roads, ramps, drainage, accessibility and airfield surfaces come from the applicable standard and the project specification. This calculator does the arithmetic and checks against a limit you type in; it does not know or approve any limit.';

  function engineeringGradient(inp) {
    inp = inp || {};
    var app = APPS[inp.app] ? inp.app : 'route', dp = clampInt(inp.dp, 0, 12, 4), unit = UNITS.hasOwnProperty(inp.unit || '') ? UNITS[inp.unit || ''] : '', ul = unit ? ' ' + unit : '';
    var errors = [], F = function (r) { return fmtFixed(r, dp); };
    var labels = {
      route: { e1: 'Starting elevation', e2: 'Ending elevation', d: 'Distance', atd: 'Distance for the elevation', ate: 'Elevation to reach', lim: 'Limit' },
      ramp: { a: 'First value', b: 'Second value', lim: 'Limit' },
      roof: { a: 'Pitch', b: 'Run', run: 'Horizontal run' },
      profile: { e1: 'Starting elevation', g: 'Gradient', step: 'Interval', n: 'Number of intervals', c0: 'Starting chainage', atc: 'Chainage for the elevation', ate: 'Elevation to reach', lim: 'Limit' },
      surface: { l: 'Longitudinal slope', c: 'Cross slope', w: 'Width', len: 'Length', lim: 'Limit' }
    }[app];
    function rd(k, optional) {
      var raw = inp[k]; if (optional && String(raw === undefined || raw === null ? '' : raw).trim() === '') return null;
      var p = parseNumber(raw); if (p.ok) return p.value;
      var l = labels[k] || k, msg = p.error === 'empty' ? l + ': enter a number.' : p.error === 'comma' ? l + ': use a decimal point, not a comma, or a fraction such as 5/2.' : p.error === 'zero-denominator' ? l + ': a fraction cannot have a denominator of zero.' : l + ': \u201c' + String(raw).trim() + '\u201d is not a number.';
      errors.push({ field: k, message: msg }); return undefined;
    }
    function err(k, msg) { errors.push({ field: k, message: msg }); }
    var res = { ok: true, version: VERSION, mode: 'engineering', app: app, dp: dp, unit: unit, warnings: [], steps: [], tiles: [], disclaimer: APP_DISCLAIMER }, steps = res.steps, T = res.tiles;
    function tile(k, v, sub) { T.push({ k: k, v: v, s: sub || '' }); }
    function finishLimit(gradeAbsPct, limKey) {
      var raw = inp[limKey]; if (raw === undefined || raw === null || String(raw).trim() === '') return;
      var lc = limitCheck(gradeAbsPct, raw, dp);
      if (lc.error) { err(limKey, 'Limit: enter a number greater than 0 (a gradient in %), or leave it blank.'); return; }
      res.limit = lc; steps.push('Comparison with your limit: ' + lc.text); tile('Against your limit', lc.within ? 'Within' : 'Exceeds', lc.text);
    }

    /* ===== A/D. route / ground gradient ===== */
    if (app === 'route') {
      var e1 = rd('e1'), e2 = rd('e2'), d = rd('d'), atd = rd('atd', true), ate = rd('ate', true), kind = inp.kind === 'slope' ? 'slope' : 'horizontal';
      if (errors.length) return { ok: false, errors: errors };
      var de = rSub(e2, e1), run, approx = false;
      if (kind === 'slope') {
        if (rSign(d) <= 0) err('d', 'Distance: enter a number greater than zero.');
        else if (rCmp(rAbs(de), d) > 0) err('d', 'Distance along the slope (' + friendly(d) + ') cannot be shorter than the elevation change (' + friendly(rAbs(de)) + '). Check the values.');
        else { var rr = sqrtRat(rSub(rMul(d, d), rMul(de, de))); run = rr.exact ? rr.value : rr.approx; approx = !rr.exact; if (rIsZero(run)) err('d', 'The distance along the slope equals the elevation change, so the route is vertical and has no gradient. Enter a horizontal distance greater than zero.'); }
      } else if (rSign(d) <= 0) err('d', 'Horizontal distance: enter a number greater than zero. A horizontal distance of 0 would be a vertical drop, which has no gradient.');
      else run = d;
      if (errors.length) return { ok: false, errors: errors };
      var m = rDiv(de, run), gb = gradeBundle(m, dp, approx), sl = kind === 'slope' ? { exact: true, value: d } : sqrtRat(rAdd(rMul(run, run), rMul(de, de)));
      res.m = m; res.rise = de; res.run = run; res.grade = rMul(m, rInt(100)); res.gb = gb; res.slopeLength = sl.exact ? sl.value : sl.approx;
      var dirTxt = rSign(de) > 0 ? 'Rises' : (rSign(de) < 0 ? 'Falls' : 'Level');
      steps.push('Elevation change (rise) = ending \u2212 starting = ' + friendly(e2) + ' \u2212 ' + paren(e1) + ' = ' + friendly(de) + ul + '   (' + dirTxt.toLowerCase() + ' along the direction of travel)');
      if (kind === 'slope') steps.push('The distance given is along the slope, so the horizontal distance is \u221a(distance\u00b2 \u2212 rise\u00b2) = \u221a(' + friendly(d) + '\u00b2 \u2212 ' + friendly(rAbs(de)) + '\u00b2) = ' + (rr.exact ? friendly(rr.value) : sqrtText(rr) + ' \u2248 ' + F(rr.approx)) + ul);
      steps.push('Gradient (slope) = rise / horizontal distance = ' + friendly(de) + ' / ' + (approx ? fmtSig(run, 10) : friendly(run)) + ' = ' + (approx ? fmtSig(m, 10) : (m.d === ONE ? m.n.toString() : fracText(m) + ' = ' + F(m))));
      steps.push('Percentage grade = slope \u00d7 100 = ' + gb.grade + ';  angle = tan\u207b\u00b9(slope) = ' + gb.angle + ';  ratio ' + gb.ratio + (rIsZero(de) ? '' : ' (1 unit of rise for every ' + gb.ratio.replace(/^\u2248 /, '').replace('1 : ', '') + ' of run)'));
      steps.push('Sloping (3-D) length = \u221a(horizontal\u00b2 + rise\u00b2) = ' + (sl.exact ? friendly(sl.value) : sqrtText(sl) + ' \u2248 ' + F(sl.approx)) + ul);
      tile('Rise (elevation change)', (rSign(de) > 0 ? '+' : '') + friendly(de) + ul, dirTxt);
      tile('Gradient', gb.grade, 'slope ' + gb.slope);
      tile('Angle', gb.angle, 'tan\u207b\u00b9(slope)');
      tile('Ratio', gb.ratio, '1 vertical : n horizontal');
      tile('Horizontal distance', lenText(run, dp, ul, approx), kind === 'slope' ? 'from the slope distance' : 'as entered');
      tile('Sloping length', (sl.exact ? friendly(sl.value) : F(sl.approx)) + ul, sl.exact ? '' : 'exact: ' + sqrtText(sl));
      tile('Direction', dirTxt, rSign(de) === 0 ? 'no change in elevation' : (rSign(de) > 0 ? 'ending is higher' : 'ending is lower'));
      if (atd !== null && atd !== undefined) {
        var ev = rAdd(e1, rMul(m, atd)); res.atDist = { d: atd, e: ev };
        steps.push('Elevation at ' + friendly(atd) + ul + ' from the start = starting elevation + slope \u00d7 distance = ' + friendly(e1) + ' + ' + paren(m.d === ONE ? m : m) + ' \u00d7 ' + paren(atd) + ' = ' + (approx ? fmtSig(ev, 10) : friendly(ev)) + ul);
        tile('Elevation at ' + friendly(atd) + ul, (approx ? '\u2248 ' : '') + F(ev) + ul, 'starting elevation + slope \u00d7 distance');
        if (rSign(atd) < 0) res.warnings.push('The distance for the elevation is negative, so that point is before the start of the section (extrapolated).'); else if (rCmp(atd, run) > 0) res.warnings.push('The distance for the elevation is beyond the end of the section, so the value is extrapolated along the same gradient.');
      }
      if (ate !== null && ate !== undefined) {
        if (rIsZero(m)) { res.atElev = { none: true }; steps.push('The route is level at ' + friendly(e1) + ul + ', so it ' + (rCmp(ate, e1) === 0 ? 'is at that elevation everywhere.' : 'never reaches ' + friendly(ate) + ul + '.')); tile('Distance to reach ' + friendly(ate) + ul, rCmp(ate, e1) === 0 ? 'Everywhere' : 'Never', 'level route'); }
        else { var dd = rDiv(rSub(ate, e1), m); res.atElev = { e: ate, d: dd }; steps.push('Distance to reach elevation ' + friendly(ate) + ul + ' = (target \u2212 starting) / slope = (' + friendly(ate) + ' \u2212 ' + paren(e1) + ') / ' + paren(m) + ' = ' + friendly(dd) + ul); tile('Distance to reach ' + friendly(ate) + ul, (approx ? '\u2248 ' : '') + F(dd) + ul, rSign(dd) < 0 ? 'behind the start' : (rCmp(dd, run) > 0 ? 'beyond the end of the section' : 'within the section')); if (rSign(dd) < 0) res.warnings.push('That elevation is reached only before the start of the section (negative distance), extrapolating backwards.'); else if (rCmp(dd, run) > 0) res.warnings.push('That elevation is reached only beyond the end of the section, extrapolating forwards.'); }
      }
      finishLimit(rAbs(res.grade), 'lim');
      if (errors.length) return { ok: false, errors: errors };
      res.draw = { kind: 'profile', A: [0, ratToNumber(e1)], B: [ratToNumber(run), ratToNumber(e2)], run: ratToNumber(run), rise: ratToNumber(de), runText: F(run) + ul, riseText: (rSign(de) > 0 ? '+' : '') + friendly(de) + ul, angleText: gb.angle, gradeText: gb.grade, startText: friendly(e1) + ul, endText: friendly(e2) + ul, theta: gb.theta, datum: true, marks: res.atDist ? [{ x: ratToNumber(res.atDist.d), y: ratToNumber(res.atDist.e), label: 'at ' + friendly(res.atDist.d) + ul + ': ' + F(res.atDist.e) + ul }] : (res.atElev && res.atElev.d ? [{ x: ratToNumber(res.atElev.d), y: ratToNumber(res.atElev.e), label: F(res.atElev.e) + ul + ' at ' + F(res.atElev.d) + ul }] : []), drag: true, xlabel: 'distance', ylabel: 'elevation' };
      res.summary = 'Rise ' + friendly(de) + ul + ' over ' + (approx ? F(run) : friendly(run)) + ul + ': gradient ' + gb.grade + ', angle ' + gb.angle + ', ratio ' + gb.ratio + ' (' + dirTxt.toLowerCase() + ').';
      return res;
    }

    /* ===== B. ramp ===== */
    if (app === 'ramp') {
      var know = RAMP_KNOW[inp.know] ? inp.know : 'rise_run', a = rd('a'), b = rd('b');
      if (errors.length) return { ok: false, errors: errors };
      var kn = RAMP_KNOW[know], isAngle = know.slice(-5) === 'angle', isGrade = know.slice(-5) === 'grade';
      if (rSign(a) <= 0) err('a', kn[0] + ': enter a number greater than zero.'); if (rSign(b) <= 0) err('b', kn[1] + ': enter a number greater than zero.');
      if (!errors.length && isAngle && ratToNumber(b) >= 90) err('b', 'Angle: a ramp angle must be between 0\u00b0 and 90\u00b0.');
      if (errors.length) return { ok: false, errors: errors };
      var rise, runv, len, lenExact = null, aRise = false, aRun = false, aLen = false, aM = false, mAngle = null;
      function nearly(rt) { return rt.exact ? rt.value : rt.approx; }
      if (know === 'rise_run') { rise = a; runv = b; lenExact = sqrtRat(rAdd(rMul(rise, rise), rMul(runv, runv))); len = nearly(lenExact); }
      else if (know === 'rise_len') { if (rCmp(b, a) <= 0) err('b', 'Ramp length must be longer than the rise (the sloping length is the hypotenuse).'); else { rise = a; len = b; var r0 = sqrtRat(rSub(rMul(b, b), rMul(a, a))); runv = nearly(r0); aRun = !r0.exact; aM = !r0.exact; } }
      else if (know === 'run_len') { if (rCmp(b, a) <= 0) err('b', 'Ramp length must be longer than the run (the sloping length is the hypotenuse).'); else { runv = a; len = b; var r1 = sqrtRat(rSub(rMul(b, b), rMul(a, a))); rise = nearly(r1); aRise = !r1.exact; aM = !r1.exact; } }
      else if (know === 'rise_grade' || know === 'run_grade' || know === 'len_grade') {
        var mg = rDiv(b, rInt(100));
        if (know === 'rise_grade') { rise = a; runv = rDiv(rise, mg); lenExact = sqrtRat(rAdd(rMul(rise, rise), rMul(runv, runv))); len = nearly(lenExact); }
        else if (know === 'run_grade') { runv = a; rise = rMul(mg, runv); lenExact = sqrtRat(rAdd(rMul(rise, rise), rMul(runv, runv))); len = nearly(lenExact); }
        else { len = a; var sq = sqrtRat(rAdd(rInt(1), rMul(mg, mg))); runv = rDiv(len, nearly(sq)); rise = rMul(mg, runv); aRun = !sq.exact; aRise = !sq.exact; }
      } else {
        var th = ratToNumber(b) / DEG, tn = Math.tan(th), sn = Math.sin(th), cs = Math.cos(th);
        function nr(x) { return parseDecimal(x.toPrecision(15)); }
        var tnR = nr(tn), exactTan = tnR.d === ONE && babs(tnR.n) <= ONE; aM = !exactTan; mAngle = tnR;
        if (know === 'rise_angle') { rise = a; runv = rDiv(a, tnR); len = rDiv(a, nr(sn)); aRun = !exactTan; aLen = true; }
        else if (know === 'run_angle') { runv = a; rise = rMul(a, tnR); len = rDiv(a, nr(cs)); aRise = !exactTan; aLen = true; }
        else { len = a; rise = rMul(a, nr(sn)); runv = rMul(a, nr(cs)); aRise = true; aRun = true; }
      }
      if (errors.length) return { ok: false, errors: errors };
      var mr = isGrade && know !== 'len_grade' ? rDiv(b, rInt(100)) : rDiv(rise, runv);
      if (know === 'len_grade') mr = rDiv(b, rInt(100));
      if (mAngle !== null) mr = mAngle;
      var gr = gradeBundle(mr, dp, aM);
      res.m = mr; res.rise = rise; res.run = runv; res.length = len; res.grade = rMul(mr, rInt(100)); res.gb = gr; res.lenExact = lenExact;
      var S10 = function (r, ap) { return ap ? fmtSig(r, 10) : friendly(r); };
      steps.push('Known: ' + kn[0].toLowerCase() + ' = ' + friendly(a) + ul + ' and ' + kn[1].replace(' (%)', '').replace(' (\u00b0)', '').toLowerCase() + ' = ' + friendly(b) + (isGrade ? '%' : (isAngle ? '\u00b0' : ul)));
      if (know === 'rise_run') steps.push('Ramp length = \u221a(rise\u00b2 + run\u00b2) = \u221a(' + friendly(rise) + '\u00b2 + ' + friendly(runv) + '\u00b2) = ' + (lenExact.exact ? friendly(lenExact.value) : sqrtText(lenExact) + ' \u2248 ' + F(lenExact.approx)) + ul);
      else if (know === 'rise_len') steps.push('Run = \u221a(length\u00b2 \u2212 rise\u00b2) = \u221a(' + friendly(len) + '\u00b2 \u2212 ' + friendly(rise) + '\u00b2) = ' + (aRun ? '\u2248 ' : '') + F(runv) + ul);
      else if (know === 'run_len') steps.push('Rise = \u221a(length\u00b2 \u2212 run\u00b2) = \u221a(' + friendly(len) + '\u00b2 \u2212 ' + friendly(runv) + '\u00b2) = ' + (aRise ? '\u2248 ' : '') + F(rise) + ul);
      else if (know === 'rise_grade') steps.push('Run = rise / (grade/100) = ' + friendly(rise) + ' / ' + friendly(mg0(b)) + ' = ' + F(runv) + ul + ';  length = \u221a(rise\u00b2 + run\u00b2) = ' + (lenExact.exact ? friendly(lenExact.value) : sqrtText(lenExact) + ' \u2248 ' + F(lenExact.approx)) + ul);
      else if (know === 'run_grade') steps.push('Rise = run \u00d7 grade/100 = ' + friendly(runv) + ' \u00d7 ' + friendly(mg0(b)) + ' = ' + F(rise) + ul + ';  length = \u221a(rise\u00b2 + run\u00b2) = ' + (lenExact.exact ? friendly(lenExact.value) : sqrtText(lenExact) + ' \u2248 ' + F(lenExact.approx)) + ul);
      else if (know === 'len_grade') steps.push('Run = length / \u221a(1 + slope\u00b2) = ' + (aRun ? '\u2248 ' : '') + F(runv) + ul + ';  rise = run \u00d7 slope = ' + (aRise ? '\u2248 ' : '') + F(rise) + ul);
      else if (know === 'rise_angle') steps.push('Run = rise / tan \u03b8 = \u2248 ' + F(runv) + ul + ';  length = rise / sin \u03b8 = \u2248 ' + F(len) + ul);
      else if (know === 'run_angle') steps.push('Rise = run \u00d7 tan \u03b8 = \u2248 ' + F(rise) + ul + ';  length = run / cos \u03b8 = \u2248 ' + F(len) + ul);
      else steps.push('Rise = length \u00d7 sin \u03b8 = \u2248 ' + F(rise) + ul + ';  run = length \u00d7 cos \u03b8 = \u2248 ' + F(runv) + ul);
      steps.push('Gradient = rise / run = ' + (aM ? fmtSig(mr, 10) : (mr.d === ONE ? mr.n.toString() : fracText(mr) + ' = ' + F(mr))) + ';  percentage ' + gr.grade + ';  angle ' + gr.angle + ';  ratio ' + gr.ratio);
      tile('Rise', lenText(rise, dp, ul, aRise), ''); tile('Horizontal run', lenText(runv, dp, ul, aRun), '');
      tile('Ramp length', lenText(len, dp, ul, aLen), lenExact && !lenExact.exact ? 'exact: ' + sqrtText(lenExact) : 'sloping length');
      tile('Gradient', gr.grade, 'slope ' + gr.slope); tile('Inclination angle', gr.angle, 'tan\u207b\u00b9(rise / run)'); tile('Ratio 1 : n', gr.ratio, '1 vertical : n horizontal');
      finishLimit(rAbs(res.grade), 'lim');
      if (errors.length) return { ok: false, errors: errors };
      res.draw = { kind: 'profile', A: [0, 0], B: [ratToNumber(runv), ratToNumber(rise)], run: ratToNumber(runv), rise: ratToNumber(rise), runText: F(runv) + ul, riseText: F(rise) + ul, angleText: gr.angle, gradeText: gr.grade, startText: '', endText: '', theta: gr.theta, datum: false, marks: [], lengthText: 'length ' + F(len) + ul, drag: false, xlabel: 'run', ylabel: 'rise' };
      if (unit) res.warnings.push('Rise, run and ramp length are in ' + unit + '. Gradient, angle and ratio have no unit.');
      if (aRise || aRun || aLen || aM) res.warnings.push('Values marked \u2248 come from a square root or trigonometric function and are rounded; the values you entered are used exactly.');
      res.summary = 'Ramp: rise ' + F(rise) + ul + ', run ' + F(runv) + ul + ', length ' + F(len) + ul + ', gradient ' + gr.grade + ', angle ' + gr.angle + ', ratio ' + gr.ratio + '.';
      return res;
    }
    function mg0(b) { return rDiv(b, rInt(100)); }

    /* ===== C. roof pitch ===== */
    if (app === 'roof') {
      var given = ROOF_GIVEN[inp.given] ? inp.given : 'x12', ra = rd('a'), rb = (given === 'riserun') ? rd('b') : null, rrun = rd('run', true);
      if (errors.length) return { ok: false, errors: errors };
      var mm, apx = false, gl = { x12: 'Rise per 12 of run', riserun: 'Rise', angle: 'Angle (\u00b0)', grade: 'Percentage', ratio: 'Ratio 1 : n (n)' }[given];
      if (given === 'x12') mm = rDiv(ra, rInt(12));
      else if (given === 'riserun') { if (rIsZero(rb)) err('b', 'Run: a run of 0 is a vertical wall, not a roof pitch.'); else mm = rDiv(ra, rb); }
      else if (given === 'angle') { var av = ratToNumber(ra); if (!(av > -90 && av < 90)) err('a', 'Angle: enter an angle between \u221290\u00b0 and 90\u00b0 (not including 90\u00b0).'); else { mm = parseDecimal(Math.tan(av / DEG).toPrecision(15)); apx = !(mm.d === ONE && babs(mm.n) <= ONE); } }
      else if (given === 'grade') mm = rDiv(ra, rInt(100));
      else { if (rSign(ra) <= 0) err('a', 'Ratio: n must be greater than zero (a ratio of 1 : n).'); else mm = rDiv(rInt(1), ra); }
      if (!errors.length && rSign(mm) < 0) res.warnings.push('The pitch is negative. For a roof, the sign only says which way the slope runs; the magnitude is what matters.');
      if (errors.length) return { ok: false, errors: errors };
      var gv = gradeBundle(mm, dp, apx), x12v = rMul(mm, rInt(12)), secv = Math.hypot(1, ratToNumber(mm));
      res.m = mm; res.grade = rMul(mm, rInt(100)); res.gb = gv; res.x12 = x12v;
      var roofExpr = given === 'x12' ? friendly(ra) + ' / 12' : (given === 'riserun' ? friendly(ra) + ' / ' + paren(rb) : (given === 'angle' ? 'tan(' + friendly(ra) + '\u00b0)' : (given === 'grade' ? friendly(ra) + ' / 100' : '1 / ' + friendly(ra))));
      steps.push('Slope (rise / run) = ' + roofExpr + ' = ' + (apx ? fmtSig(mm, 10) : (mm.d === ONE ? mm.n.toString() : fracText(mm) + ' = ' + F(mm))));
      steps.push('Inches of rise per foot of run (the \u201cx in 12\u201d pitch) = slope \u00d7 12 = ' + (apx ? fmtSig(x12v, 10) : F(x12v)) + ' in 12.  Percentage = ' + gv.grade + ';  angle = ' + gv.angle + ';  ratio ' + gv.ratio);
      steps.push('Rafter length factor = \u221a(1 + slope\u00b2) = ' + fmtNum(secv, dp + 2) + ' (rafter length per unit of horizontal run).');
      tile('Pitch', (apx ? '\u2248 ' : '') + F(x12v) + ' in 12', 'inches of rise per foot of run'); tile('Slope (rise / run)', gv.slope, res.horizontal ? '' : (mm.d !== ONE && !apx ? 'exact: ' + fracText(mm) : ''));
      tile('Percentage', gv.grade, 'slope \u00d7 100'); tile('Angle', gv.angle, 'tan\u207b\u00b9(slope)'); tile('Ratio 1 : n', gv.ratio, '1 vertical : n horizontal'); tile('Rafter length factor', fmtNum(secv, dp + 2), 'length \u00f7 horizontal run');
      var runForDraw = rrun !== null && rrun !== undefined ? rrun : rInt(12), riseR = rMul(mm, runForDraw), rafter = Math.hypot(ratToNumber(runForDraw), ratToNumber(riseR));
      res.rafter = rafter; res.riseAtRun = riseR; res.sec = secv;
      if (rrun !== null && rrun !== undefined) {
        steps.push('For a horizontal run of ' + friendly(rrun) + ul + ': rise = slope \u00d7 run = ' + F(riseR) + ul + ', and rafter (sloping) length = run \u00d7 \u221a(1 + slope\u00b2) = ' + fmtNum(rafter, dp) + ul);
        tile('Rise over ' + friendly(rrun) + ul + ' run', (apx ? '\u2248 ' : '') + F(riseR) + ul, 'slope \u00d7 run'); tile('Rafter length', fmtNum(rafter, dp) + ul, 'sloping length of that run');
      }
      res.draw = { kind: 'profile', A: [0, 0], B: [ratToNumber(runForDraw), ratToNumber(riseR)], run: ratToNumber(runForDraw), rise: ratToNumber(riseR), runText: friendly(runForDraw) + (rrun !== null && rrun !== undefined ? ul : '') , riseText: (rrun !== null && rrun !== undefined ? F(riseR) + ul : F(x12v)), angleText: gv.angle, gradeText: gv.grade, startText: '', endText: '', theta: gv.theta, datum: false, marks: [], lengthText: rrun !== null && rrun !== undefined ? 'rafter ' + fmtNum(rafter, dp) + ul : '', drag: false, xlabel: 'run', ylabel: 'rise', roof: true };
      if (rrun === null || rrun === undefined) res.draw.runText = '12'; 
      if (unit && rrun !== null && rrun !== undefined) res.warnings.push('Run, rise and rafter length are in ' + unit + '. Pitch, slope, percentage, angle and ratio have no unit.');
      res.summary = 'Roof pitch ' + (apx ? '\u2248 ' : '') + F(x12v) + ' in 12: slope ' + gv.slope + ', ' + gv.grade + ', ' + gv.angle + ', ratio ' + gv.ratio + '.';
      return res;
    }

    /* ===== D/E. drainage and trench profile ===== */
    if (app === 'profile') {
      var pe1 = rd('e1'), pg = rd('g'), pstep = rd('step'), pn = rd('n'), pc0 = rd('c0', true), patc = rd('atc', true), pate = rd('ate', true), gk = inp.gk === 'ratio' ? 'ratio' : 'grade', dir = inp.dir === 'rise' ? 'rise' : 'fall';
      if (errors.length) return { ok: false, errors: errors };
      if (rSign(pstep) <= 0) err('step', 'Interval: enter a number greater than zero.');
      if (pn.d !== ONE || rSign(pn) < 1 || pn.n > 500n) err('n', 'Number of intervals: enter a whole number from 1 to 500.');
      if (gk === 'ratio' && rSign(pg) <= 0) err('g', 'Gradient: for a 1 : n ratio, n must be greater than zero.');
      if (errors.length) return { ok: false, errors: errors };
      var c0 = pc0 === null || pc0 === undefined ? rInt(0) : pc0, pm = gk === 'grade' ? rDiv(pg, rInt(100)) : (dir === 'fall' ? rNeg(rDiv(rInt(1), pg)) : rDiv(rInt(1), pg));
      var nn = Number(pn.n), total = rMul(pstep, pn), gpb = gradeBundle(pm, dp, false), rows = [];
      for (var i = 0; i <= nn; i++) { var ch = rAdd(c0, rMul(pstep, rInt(i))), el = rAdd(pe1, rMul(pm, rSub(ch, c0))); rows.push({ chainage: ch, elevation: el, change: rMul(pm, rSub(ch, c0)) }); }
      var e2p = rows[nn].elevation; res.m = pm; res.grade = rMul(pm, rInt(100)); res.gb = gpb; res.rows = rows; res.endElevation = e2p; res.total = total;
      var dirP = rSign(pm) > 0 ? 'Rising' : (rSign(pm) < 0 ? 'Falling' : 'Level');
      steps.push('Gradient = ' + (gk === 'grade' ? friendly(pg) + '% = ' + friendly(pm) + ' (a negative grade falls in the direction of increasing chainage)' : '1 in ' + friendly(pg) + ', ' + (dir === 'fall' ? 'falling' : 'rising') + ' = ' + friendly(pm)) + '.  ' + dirP + '.  Angle ' + gpb.angle);
      steps.push('Elevation at any chainage = starting elevation + slope \u00d7 (chainage \u2212 starting chainage) = ' + friendly(pe1) + ' + ' + paren(pm) + ' \u00d7 (chainage \u2212 ' + friendly(c0) + ')');
      steps.push('Over ' + friendly(total) + ul + ' (' + nn + ' intervals of ' + friendly(pstep) + ul + ') the elevation changes by ' + friendly(rMul(pm, total)) + ul + ', from ' + friendly(pe1) + ul + ' to ' + friendly(e2p) + ul + '.');
      tile('Gradient', gpb.grade, 'slope ' + gpb.slope); tile('Direction', dirP, rSign(pm) < 0 ? 'elevation falls as chainage increases' : (rSign(pm) > 0 ? 'elevation rises as chainage increases' : 'no change')); tile('Ratio', gpb.ratio, ''); tile('Angle', gpb.angle, '');
      tile('Total change', (rSign(rMul(pm, total)) > 0 ? '+' : '') + friendly(rMul(pm, total)) + ul, 'over ' + friendly(total) + ul); tile('Ending elevation', F(e2p) + ul, 'at chainage ' + friendly(rows[nn].chainage));
      if (patc !== null && patc !== undefined) { var ea = rAdd(pe1, rMul(pm, rSub(patc, c0))); res.atChain = { c: patc, e: ea }; steps.push('Elevation at chainage ' + friendly(patc) + ' = ' + friendly(pe1) + ' + ' + paren(pm) + ' \u00d7 (' + friendly(patc) + ' \u2212 ' + paren(c0) + ') = ' + friendly(ea) + ul); tile('Elevation at chainage ' + friendly(patc), F(ea) + ul, ''); if (rCmp(patc, c0) < 0 || rCmp(patc, rows[nn].chainage) > 0) res.warnings.push('That chainage is outside the table range, so the elevation is extrapolated along the same gradient.'); }
      if (pate !== null && pate !== undefined) {
        if (rIsZero(pm)) { steps.push('The profile is level, so it ' + (rCmp(pate, pe1) === 0 ? 'is at that elevation everywhere.' : 'never reaches ' + friendly(pate) + ul + '.')); tile('Chainage at elevation ' + friendly(pate), rCmp(pate, pe1) === 0 ? 'Everywhere' : 'Never', 'level profile'); }
        else { var cc = rAdd(c0, rDiv(rSub(pate, pe1), pm)); res.atElev = { e: pate, c: cc }; steps.push('Chainage at elevation ' + friendly(pate) + ul + ' = starting chainage + (target \u2212 starting elevation) / slope = ' + friendly(c0) + ' + (' + friendly(pate) + ' \u2212 ' + paren(pe1) + ') / ' + paren(pm) + ' = ' + friendly(cc)); tile('Chainage at elevation ' + friendly(pate) + ul, F(cc), rCmp(cc, c0) < 0 || rCmp(cc, rows[nn].chainage) > 0 ? 'outside the table range' : 'within the table range'); if (rCmp(cc, c0) < 0 || rCmp(cc, rows[nn].chainage) > 0) res.warnings.push('That elevation is reached outside the table range, extrapolating along the same gradient.'); }
      }
      finishLimit(rAbs(res.grade), 'lim');
      if (errors.length) return { ok: false, errors: errors };
      var marks = rows.map(function (r0) { return { x: ratToNumber(r0.chainage), y: ratToNumber(r0.elevation), label: '' }; });
      res.draw = { kind: 'profile', A: [ratToNumber(c0), ratToNumber(pe1)], B: [ratToNumber(rows[nn].chainage), ratToNumber(e2p)], run: ratToNumber(total), rise: ratToNumber(rMul(pm, total)), runText: friendly(total) + ul, riseText: (rSign(pm) > 0 ? '+' : '') + friendly(rMul(pm, total)) + ul, angleText: gpb.angle, gradeText: gpb.grade, startText: friendly(pe1) + ul, endText: friendly(e2p) + ul, theta: gpb.theta, datum: true, marks: marks, drag: false, xlabel: 'chainage', ylabel: 'elevation', stations: true };
      if (res.atChain) res.draw.extra = [{ x: ratToNumber(res.atChain.c), y: ratToNumber(res.atChain.e), label: F(res.atChain.e) + ul + ' at ' + friendly(res.atChain.c) }];
      res.summary = 'Profile at ' + gpb.grade + ' (' + dirP.toLowerCase() + '): elevation goes from ' + friendly(pe1) + ul + ' to ' + friendly(e2p) + ul + ' over ' + friendly(total) + ul + '.';
      return res;
    }

    /* ===== E. surface: longitudinal and cross slopes ===== */
    var sl1 = rd('l'), sc1 = rd('c'), sw = rd('w', true), slen = rd('len', true);
    if (errors.length) return { ok: false, errors: errors };
    var s2 = rAdd(rMul(sl1, sl1), rMul(sc1, sc1)), resultant = sqrtRat(s2), resv = resultant.exact ? resultant.value : resultant.approx, resApprox = !resultant.exact;
    var mres = rDiv(resv, rInt(100)), grS = gradeBundle(mres, dp, resApprox);
    function norm360(x) { x = x % 360; if (x < 0) x += 360; return x >= 360 - 1e-12 ? 0 : x; }
    var ascDeg = rIsZero(s2) ? 0 : norm360(Math.atan2(ratToNumber(sc1), ratToNumber(sl1)) * DEG), flowDeg = rIsZero(s2) ? 0 : norm360(Math.atan2(-ratToNumber(sc1), -ratToNumber(sl1)) * DEG);
    res.l = sl1; res.c = sc1; res.resultant = resultant; res.m = mres; res.grade = resv; res.gb = grS; res.ascDeg = ascDeg; res.flowDeg = flowDeg;
    steps.push('Longitudinal slope (along the direction of increasing chainage) = ' + friendly(sl1) + '%.  Cross slope = ' + friendly(sc1) + '%.  Positive = rising in the +x direction (along) or the +y direction (across, to the left when looking along +x).');
    steps.push('The steepest slope of a plane is the resultant  S = \u221a(S_long\u00b2 + S_cross\u00b2) = \u221a(' + friendly(sl1) + '\u00b2 + ' + friendly(sc1) + '\u00b2) = \u221a' + friendly(s2) + ' = ' + (resultant.exact ? friendly(resultant.value) : sqrtText(resultant) + ' \u2248 ' + F(resultant.approx)) + '%  (this is not simply the sum of the two).');
    steps.push('Resultant angle = tan\u207b\u00b9(S/100) = ' + grS.angle + ';  ratio ' + grS.ratio);
    steps.push(rIsZero(s2) ? 'Both slopes are 0: the surface is level and there is no steepest direction.' : 'Direction of steepest ascent = atan2(cross, longitudinal) = ' + fmtNum(ascDeg, dp) + '\u00b0 measured anticlockwise from the +x axis (plan view, +y to the left); water flows the opposite way, steepest descent = ' + fmtNum(flowDeg, dp) + '\u00b0.');
    tile('Resultant slope', (resApprox ? '\u2248 ' : '') + F(resv) + '%', resultant.exact ? 'exact' : 'exact: ' + sqrtText(resultant) + '%'); tile('Resultant angle', grS.angle, 'tan\u207b\u00b9(S/100)'); tile('Resultant ratio', grS.ratio, '1 : n');
    tile('Longitudinal slope', friendly(sl1) + '%', rSign(sl1) > 0 ? 'rising along +x' : (rSign(sl1) < 0 ? 'falling along +x' : 'level along x')); tile('Cross slope', friendly(sc1) + '%', rSign(sc1) > 0 ? 'rising to the left' : (rSign(sc1) < 0 ? 'falling to the left (rising to the right)' : 'level across'));
    tile('Flow direction', rIsZero(s2) ? 'None (level)' : fmtNum(flowDeg, dp) + '\u00b0', rIsZero(s2) ? '' : 'steepest descent, anticlockwise from +x');
    if (sw !== null && sw !== undefined) { var cf = rMul(rDiv(sc1, rInt(100)), sw); steps.push('Cross fall over a width of ' + friendly(sw) + ul + ' = ' + friendly(sc1) + '% \u00d7 ' + friendly(sw) + ' = ' + friendly(cf) + ul); tile('Change across ' + friendly(sw) + ul, friendly(cf) + ul, 'cross slope \u00d7 width'); }
    if (slen !== null && slen !== undefined) { var lf = rMul(rDiv(sl1, rInt(100)), slen); steps.push('Longitudinal change over a length of ' + friendly(slen) + ul + ' = ' + friendly(sl1) + '% \u00d7 ' + friendly(slen) + ' = ' + friendly(lf) + ul); tile('Change along ' + friendly(slen) + ul, friendly(lf) + ul, 'longitudinal slope \u00d7 length'); }
    finishLimit(resv, 'lim'); if (errors.length) return { ok: false, errors: errors };
    res.draw = { kind: 'plan', sl: ratToNumber(sl1), sc: ratToNumber(sc1), asc: ascDeg, flow: flowDeg, level: rIsZero(s2), resText: F(resv) + '%', flowText: fmtNum(flowDeg, dp) + '\u00b0' };
    if (resApprox) res.warnings.push('The resultant needs a square root, so it is shown rounded (exact form given).');
    res.summary = 'Longitudinal ' + friendly(sl1) + '% and cross ' + friendly(sc1) + '% give a resultant slope of ' + (resApprox ? '\u2248 ' : '') + F(resv) + '% (' + grS.angle + ')' + (rIsZero(s2) ? '' : ', water flowing at ' + fmtNum(flowDeg, dp) + '\u00b0 from the +x axis') + '.';
    return res;
  }

  return {
    VERSION: VERSION,
    TYPES: TYPES,
    UNITS: UNITS,
    DEG: DEG,
    R: R, rAdd: rAdd, rSub: rSub, rMul: rMul, rDiv: rDiv, rNeg: rNeg, rAbs: rAbs, rSign: rSign, rIsZero: rIsZero, rCmp: rCmp, rInt: rInt,
    parseNumber: parseNumber,
    fmtFixed: fmtFixed, fmtSig: fmtSig, fmtNum: fmtNum, friendly: friendly, fracText: fracText, decimalExact: decimalExact,
    ratToNumber: ratToNumber, numToRat: numToRat,
    isqrt: isqrt, sqrtRat: sqrtRat, sqrtText: sqrtText,
    inclinationDeg: inclinationDeg,
    slopeBetweenPoints: slopeBetweenPoints,
    lineForms: lineForms, standardForm: standardForm, eqSlopeIntercept: eqSlopeIntercept, eqPointSlope: eqPointSlope,
    pointSlope: pointSlope,
    convertGradient: convertGradient, toDMS: toDMS,
    lineEquation: lineEquation, parseLinearEquation: parseLinearEquation, normStd: normStd,
    midpointDistance: midpointDistance,
    lineRelations: lineRelations,
    engineeringGradient: engineeringGradient
  };
}));
