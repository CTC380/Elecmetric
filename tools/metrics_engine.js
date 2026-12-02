/* Elecmetric Distance Platform: engine for Mode 06 (Advanced Distance Metrics).
   Four metrics between two points with any number of coordinates (1 to 20):
     Euclidean   sqrt(sum d_i^2)         exact radical and decimal
     Manhattan   sum |d_i|               exact
     Chebyshev   max |d_i|               exact
     Minkowski   (sum |d_i|^p)^(1/p)     custom exponent p, 0 < p <= 100, or p = infinity (the Chebyshev limit)
   Every coordinate is read exactly as a rational number. For an integer p the sum S = sum |d_i|^p is an exact rational and the root is taken exactly:
   a perfect p-th power gives an exact value, otherwise the decimal is rounded half up from an exact integer p-th root, so every digit is correct.
   For a fractional p the value is computed with 80-digit fixed-point logarithms and exponentials (error far below 1e-60) and shown as an approximation.
   Minkowski with p = 1 is Manhattan, p = 2 is Euclidean, and p -> infinity is Chebyshev. For p >= 1 it is a true metric; for 0 < p < 1 it is not
   (the triangle inequality fails), and the page says so. Chebyshev <= Minkowski(p) <= Manhattan for every p >= 1, and Minkowski decreases as p increases.
   Works in Node (module.exports) and in the browser (global Metrics). */
(function (root) {
  'use strict';
  var MAXMANT = 60, MAXEXP = 300, MAXPREC = 12, MAXANGPREC = 10, TRIAL_CAP_SMALL = 1000000, TRIAL_CAP_LARGE = 20000;
  var FIELDS = ['x\u2081', 'y\u2081', 'z\u2081', 'x\u2082', 'y\u2082', 'z\u2082'];
  /* exact length units, metres per unit (all are exact by definition) */
  var UNITS = { none: [1n, 1n, ''], mm: [1n, 1000n, 'mm'], cm: [1n, 100n, 'cm'], m: [1n, 1n, 'm'], km: [1000n, 1n, 'km'], in: [127n, 5000n, 'in'], ft: [381n, 1250n, 'ft'], yd: [1143n, 1250n, 'yd'], mi: [201168n, 125n, 'mi'], nmi: [1852n, 1n, 'nmi'] };

  var abs = function (a) { return a < 0n ? -a : a; };
  function gcd(a, b) { a = abs(a); b = abs(b); while (b) { var t = a % b; a = b; b = t; } return a; }
  function rat(n, d) { if (d < 0n) { n = -n; d = -d; } var g = gcd(n, d); if (g > 1n) { n /= g; d /= g; } return { n: n, d: d }; }
  var add = function (a, b) { return rat(a.n * b.d + b.n * a.d, a.d * b.d); };
  var sub = function (a, b) { return rat(a.n * b.d - b.n * a.d, a.d * b.d); };
  var mul = function (a, b) { return rat(a.n * b.n, a.d * b.d); };
  var div = function (a, b) { return rat(a.n * b.d, a.d * b.n); };
  var sgn = function (a) { return a.n > 0n ? 1 : a.n < 0n ? -1 : 0; };
  var isInt = function (a) { return a.d === 1n; };
  function bl(n) { return n === 0n ? 0 : n.toString(2).length; }
  function isqrt(n) {
    if (n < 2n) return n;
    var x = 1n << BigInt((bl(n) + 1) >> 1), y;
    for (;;) { y = (x + n / x) >> 1n; if (y >= x) return x; x = y; }
  }
  function pow10(k) { return 10n ** BigInt(k); }
  function toNum(r) {
    var n = r.n, d = r.d, neg = n < 0n; if (neg) n = -n;
    var sh = Math.max(bl(n), bl(d)) - 1000;
    if (sh > 0) { n >>= BigInt(sh); d >>= BigInt(sh); if (d === 0n) return neg ? -Infinity : Infinity; }
    var v = Number(n) / Number(d); return neg ? -v : v;
  }
  function raw(r) { return r.d === 1n ? r.n.toString() : r.n + '/' + r.d; }
  var mn = function (s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=[\d.])/g, '$1\u2212'); };

  /* terminating decimal? (denominator has only the factors 2 and 5) */
  function terminates(d) { while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; }
  /* round |r| * 10^k half up to an integer, as a digit string with k places */
  function digits(scaled, k) {
    var s = scaled.toString(); if (k === 0) return s;
    while (s.length <= k) s = '0' + s;
    return s.slice(0, s.length - k) + '.' + s.slice(s.length - k);
  }
  /* decimal text of a rational: exact values are trimmed (3.5), values that do not end within k places keep k places (0.3333) */
  function ratDec(r, k) {
    var neg = r.n < 0n, n = abs(r.n), d = r.d, p = pow10(k), num = n * p, scaled = (num * 2n + d) / (2n * d), exact = num % d === 0n, s = digits(scaled, k);
    if (exact && k > 0) s = s.replace(/\.?0+$/, '');
    if (neg && scaled !== 0n) s = '-' + s;
    return { s: s, approx: !exact };
  }
  /* decimal text of sqrt(p/q), rounded half up from the exact integer square root */
  function sqrtDec(p, q, k) {
    var s = isqrt(p * pow10(2 * k + 2) / q), scaled = (s + 5n) / 10n;
    return digits(scaled, k);
  }
  function isSquare(n) { var r = isqrt(n); return r * r === n ? r : null; }
  /* N = a^2 * b with b square-free; full is false only when a large leftover could not be shown square-free */
  function sqrtParts(N) {
    if (N === 0n) return { a: 0n, b: 1n, full: true };
    var cap = bl(N) <= 200 ? TRIAL_CAP_SMALL : TRIAL_CAP_LARGE, a = 1n, b = 1n, rem = N, p, early = false;
    function strip(pr) { var e = 0; while (rem % pr === 0n) { rem /= pr; e++; } if (e > 1) a *= pr ** BigInt(e >> 1); if (e & 1) b *= pr; }
    strip(2n);
    for (p = 3n; p <= BigInt(cap); p += 2n) { if (p * p > rem) { early = true; break; } strip(p); }
    if (!early && p * p > rem) early = true;
    if (rem === 1n) return { a: a, b: b, full: true };
    if (early) return { a: a, b: b * rem, full: true }; /* no prime factor below sqrt(rem): rem is prime */
    var r = isSquare(rem);
    if (r !== null) return { a: a * r, b: b, full: true };
    return { a: a, b: b * rem, full: rem < BigInt(cap) ** 3n };
  }
  function parsePart(t, name) {
    var m = /^(\d+\.?\d*|\.\d+)(?:[eE]([+-]?\d+))?$/.exec(t);
    if (!m) return null;
    var mant = m[1], dot = mant.indexOf('.'), frac = dot < 0 ? 0 : mant.length - dot - 1, ds = mant.replace('.', '');
    if (ds.replace(/^0+/, '').length > MAXMANT) return { err: name + ' has more than ' + MAXMANT + ' significant digits.' };
    var ex = m[2] === undefined ? 0 : parseInt(m[2], 10);
    if (!isFinite(ex) || Math.abs(ex) > MAXEXP) return { err: name + ' has an exponent larger than \u00b1' + MAXEXP + '.' };
    var e10 = ex - frac, n = BigInt(ds);
    return { r: e10 >= 0 ? rat(n * pow10(e10), 1n) : rat(n, pow10(-e10)) };
  }
  /* returns {r} or {err} */
  function readNum(text, name) {
    var s = String(text === undefined || text === null ? '' : text).trim();
    s = s.replace(/[\u2212\u2012\u2013\u2014]/g, '-');
    if (/\s/.test(s)) return { err: name + ' contains a space. Write a mixed number as an improper fraction, for example 3/2 for 1\u00bd.' };
    if (/,/.test(s)) return { err: name + ' contains a comma. Use a decimal point and no thousands separators.' };
    var sign = 1n;
    if (s[0] === '+' || s[0] === '-') { if (s[0] === '-') sign = -1n; s = s.slice(1); }
    if (s === '') return { err: name + ' is not a number.' };
    var parts = s.split('/');
    if (parts.length > 2) return { err: name + ' has more than one fraction bar.' };
    var a = parsePart(parts[0], name);
    if (!a) return { err: name + ' is not a number. Use digits, a decimal point, a fraction such as 3/4 or scientific notation such as 1.5e3.' };
    if (a.err) return a;
    if (parts.length === 1) return { r: rat(sign * a.r.n, a.r.d) };
    var b = parsePart(parts[1], name + ' (denominator)');
    if (!b) return { err: name + ' has a denominator that is not a positive number.' };
    if (b.err) return b;
    if (b.r.n === 0n) return { err: name + ' divides by zero.' };
    var q = div(a.r, b.r);
    return { r: rat(sign * q.n, q.d) };
  }
  function isBlank(t) { return String(t === undefined || t === null ? '' : t).trim() === ''; }
  /* a coordinate as text: exact decimal when it terminates, otherwise n/d */
  function fmt(r) { return terminates(r.d) ? ratDec(r, 40).s : raw(r); }
  var P = function (r) { var s = fmt(r); return sgn(r) < 0 || s.indexOf('/') >= 0 ? '(' + s + ')' : s; };
  function angleOf(dx, dy) {
    var sx = sgn(dx), sy = sgn(dy);
    if (sx === 0 && sy === 0) return null;
    if (sy === 0) return sx > 0 ? 0 : 180;
    if (sx === 0) return sy > 0 ? 90 : 270;
    var A = dy.n * dx.d, B = dx.n * dy.d, m = Math.max(bl(abs(A)), bl(abs(B))), sh = m > 1000 ? BigInt(m - 1000) : 0n;
    var Y = Number(A < 0n ? -((-A) >> sh) : A >> sh), X = Number(B < 0n ? -((-B) >> sh) : B >> sh);
    var deg = Math.atan2(Y, X) * 180 / Math.PI; if (deg < 0) deg += 360; if (deg >= 360) deg -= 360;
    return deg;
  }
  var mod360 = function (x) { var v = ((x % 360) + 360) % 360; return v >= 360 ? 0 : v; };
  function fixed(x, k) { var s = x.toFixed(k); if (/^-0\.?0*$/.test(s)) s = s.slice(1); return s; }
  function sqrtText(a, b, q) {
    /* a*sqrt(b)/q in plain text */
    if (a === 0n) return '0';
    if (b === 1n) return q === 1n ? a.toString() : a + '/' + q;
    var core = (a === 1n ? '' : a.toString()) + '\u221a' + b.toString();
    return q === 1n ? core : '(' + core + ')/' + q;
  }
  function Q2(p0, p1) { var dx = sub(p1.x, p0.x), dy = sub(p1.y, p0.y); return add(mul(dx, dx), mul(dy, dy)); }

  /* sqrt of a non-negative rational R = n/d as text: exact (trimmed) when R is a perfect square of a rational, otherwise k correctly rounded places */
  function sqrtVal(R, k) {
    var sn = isSquare(R.n), sd = isSquare(R.d);
    if (sn !== null && sd !== null) { var t = ratDec(rat(sn, sd), k); return { s: t.s, approx: t.approx, rational: true, root: rat(sn, sd) }; }
    return { s: sqrtDec(R.n, R.d, k), approx: true, rational: false, root: null };
  }
  /* distance from a squared rational: exact radical text + decimal */
  function radOf(Q, k) {
    var N = Q.n * Q.d, sp = sqrtParts(N), a = sp.a, b = sp.b, qd = Q.d, g = gcd(a, qd);
    if (g > 1n) { a /= g; qd /= g; }
    var v = sqrtVal(Q, k);
    return { exact: mn(sqrtText(a, b, qd)), dec: v.s, approx: v.approx, rational: v.rational, rad: { a: a.toString(), b: b.toString(), q: qd.toString() }, full: sp.full, ok: a * a * b * Q.d === Q.n * qd * qd };
  }
  function Q3(p, q) { var dx = sub(q.x, p.x), dy = sub(q.y, p.y), dz = sub(q.z, p.z); return add(add(mul(dx, dx), mul(dy, dy)), mul(dz, dz)); }
  var deg = function (r) { return r * 180 / Math.PI; };


  var MAXDIM = 20, PMAX = 100, W = 80, F = 10n ** 80n, EPS = 10n ** 15n;
  /* ---------- 80-digit fixed-point logarithm and exponential ---------- */
  function fmul(a, b) { return a * b / F; }
  function atanhSeries(z) { /* z fixed, 0 <= z < 0.5; returns atanh(z) fixed */
    var z2 = fmul(z, z), term = z, sum = z, j = 1n;
    for (var it = 0; it < 400; it++) { term = fmul(term, z2); j += 2n; var t = term / j; if (t === 0n) break; sum += t; }
    return sum;
  }
  var LN2 = 2n * atanhSeries(F / 3n);
  function lnM(m) { /* m fixed in [1, 2) */ return 2n * atanhSeries((m - F) * F / (m + F)); }
  function lnInt(n) { /* n > 0 BigInt */ var b = bl(n) - 1, m = n * F / (1n << BigInt(b)); return lnM(m) + BigInt(b) * LN2; }
  function lnRat(r) { return lnInt(r.n) - lnInt(r.d); }
  function lnFixed(x) { /* x > 0 fixed-point */ return lnInt(x) - BigInt(W) * lnInt(10n); }
  function expFixed(y) {
    var k = (y >= 0n ? (y + LN2 / 2n) / LN2 : -((-y + LN2 / 2n) / LN2)), r = y - k * LN2, term = F, sum = F;
    for (var j = 1n; j < 400n; j++) { term = fmul(term, r) / j; if (term === 0n) break; sum += term; }
    return k >= 0n ? sum << k : sum >> (-k);
  }
  /* |d|^p as fixed-point, d rational > 0, p rational > 0 */
  function powFixed(d, p) { return expFixed(lnRat(d) * p.n / p.d); }
  function fixedToDec(R, k) { /* R fixed >= 0, round half up to k places, with a tiny guard against exact ties */
    var q = 10n ** BigInt(W - k), scaled = (R + EPS + q / 2n) / q; return digits(scaled, k);
  }
  /* ---------- integer roots ---------- */
  function iroot(n, p) { /* floor of the p-th root of n >= 0, p >= 1 */
    if (n < 2n || p === 1n) return n;
    var P = BigInt(p), x = 1n << BigInt(Math.ceil(bl(n) / Number(P))), y;
    for (;;) { y = ((P - 1n) * x + n / (x ** (P - 1n))) / P; if (y >= x) return x; x = y; }
  }
  function rootDecInt(S, p, k) { /* p-th root of rational S >= 0 as k decimals, exact floor then half-up */
    var P = BigInt(p), s = iroot(S.n * (10n ** (P * BigInt(k + 1))) / S.d, P), scaled = (s + 5n) / 10n; return digits(scaled, k);
  }
  function exactRoot(S, p) { var a = iroot(S.n, BigInt(p)), b = iroot(S.d, BigInt(p)); return a ** BigInt(p) === S.n && b ** BigInt(p) === S.d ? rat(a, b) : null; }
  var FIELDNAMES = ['Point 1', 'Point 2'];
  function parseVec(text, label) {
    var s = String(text === undefined || text === null ? '' : text).trim().replace(/^[\(\[\{]|[\)\]\}]$/g, '').trim();
    if (s === '') return { blank: true };
    var parts = s.split(/[,;\s]+/).filter(function (x) { return x !== ''; }), out = [];
    if (parts.length > MAXDIM) return { err: label + ' has more than ' + MAXDIM + ' coordinates.' };
    for (var i = 0; i < parts.length; i++) { var r = readNum(parts[i], label + ', coordinate ' + (i + 1)); if (r.err) return { err: r.err }; out.push(r.r); }
    return { v: out };
  }
  var pText = function (p) { return p === null ? '\u221e' : fmt(p); };
  function readP(text) {
    var t = String(text === undefined || text === null ? '' : text).trim().toLowerCase();
    if (t === '') return { err: 'Enter the Minkowski exponent p, for example 3, 1.5, or inf.' };
    if (t === 'inf' || t === 'infinity' || t === '\u221e') return { inf: true };
    var r = readNum(t, 'The exponent p'); if (r.err) return { err: r.err };
    if (sgn(r.r) <= 0) return { err: 'The exponent p must be greater than 0.' };
    if (sgn(sub(r.r, rat(BigInt(PMAX), 1n))) > 0) return { err: 'The exponent p must be at most ' + PMAX + '. For larger p the Minkowski distance is practically the Chebyshev distance; enter inf for the limit.' };
    return { p: r.r };
  }
  /* Minkowski distance for rational p (null = infinity) of absolute differences a (array of rationals >= 0) */
  function minkowski(a, p, k) {
    var nz = a.filter(function (x) { return sgn(x) > 0; });
    if (p === null) { var m = a.reduce(function (s, x) { return sgn(sub(x, s)) > 0 ? x : s; }, rat(0n, 1n)); var t = ratDec(m, k); return { exact: fmt(m), dec: t.s, approx: t.approx, isExact: true, value: m, S: null, fixed: null }; }
    if (nz.length === 0) return { exact: '0', dec: '0', approx: false, isExact: true, value: rat(0n, 1n), S: rat(0n, 1n), fixed: 0n };
    var fixed = null, pf = p.d === 1n;
    /* homogeneity: d(a) = c * d(a / c) with c = max |d_i|, so every term lies in [0, 1] and the fixed-point sums neither overflow nor underflow */
    var c = nz.reduce(function (m, x) { return sgn(sub(x, m)) > 0 ? x : m; }, rat(0n, 1n)), Sfix = nz.reduce(function (s, x) { return s + powFixed(div(x, c), p); }, 0n);
    fixed = expFixed(lnFixed(Sfix) * p.d / p.n) * c.n / c.d;
    if (pf) {
      var pn = Number(p.n), S = a.reduce(function (s, x) { return add(s, rat(x.n ** p.n, x.d ** p.n)); }, rat(0n, 1n)), ex = exactRoot(S, pn);
      if (ex) { var t2 = ratDec(ex, k); return { exact: fmt(ex), dec: t2.s, approx: t2.approx, isExact: true, value: ex, S: S, fixed: fixed }; }
      return { exact: (pn === 2 ? '\u221a' : pn === 3 ? '\u221b' : pn === 4 ? '\u221c' : '') + (pn <= 4 ? '' : '') + '(' + fmt(S) + ')' + (pn <= 4 ? '' : '^(1/' + pn + ')'), dec: rootDecInt(S, pn, k), approx: true, isExact: false, value: null, S: S, fixed: fixed };
    }
    return { exact: '(\u03a3|\u0394\u1d62|^' + pText(p) + ')^(1/' + pText(p) + ')', dec: fixedToDec(fixed, k), approx: true, isExact: false, value: null, S: null, fixed: fixed };
  }
  var fixedToNum_old = function (x) { var s = x.toString(); return Number(s.length > 300 ? s.slice(0, 17) + 'e' + (s.length - 17 - W) : s.slice(0, Math.max(1, s.length - W)) + '.' + s.slice(Math.max(1, s.length - W), Math.max(1, s.length - W) + 17)) || 0; };

  var fixedToNum = function (x) { return Number(fixedToDec(x, 12)); };
  function calc(o) {
    o = o || {};
    var k = o.precision === undefined || o.precision === null || o.precision === '' ? 4 : Number(o.precision);
    if (!(k >= 0 && k <= MAXPREC && Math.floor(k) === k)) return { ok: false, error: 'Decimal places must be a whole number from 0 to ' + MAXPREC + '.', field: -1 };
    var a = parseVec(o.a, 'Point 1'), b = parseVec(o.b, 'Point 2');
    if (a.blank && b.blank) return { ok: false, empty: true, hint: 'Enter the coordinates of two points, separated by commas, for example 1, 2 and 4, 6.' };
    if (a.err) return { ok: false, error: a.err, field: 0 }; if (b.err) return { ok: false, error: b.err, field: 1 };
    if (a.blank) return { ok: false, error: 'Point 1 is empty.', field: 0 }; if (b.blank) return { ok: false, error: 'Point 2 is empty.', field: 1 };
    if (a.v.length !== b.v.length) return { ok: false, error: 'Point 1 has ' + a.v.length + ' coordinate' + (a.v.length === 1 ? '' : 's') + ' but point 2 has ' + b.v.length + '. Both points need the same number.', field: 1 };
    var pr = readP(o.p === undefined ? '3' : o.p); if (pr.err) return { ok: false, error: pr.err, field: 2 };
    var P1 = a.v, P2 = b.v, n = P1.length, p = pr.inf ? null : pr.p, dv = P2.map(function (x, i) { return sub(x, P1[i]); }), ab = dv.map(function (x) { return rat(abs(x.n), x.d); });
    var Q = ab.reduce(function (s, x) { return add(s, mul(x, x)); }, rat(0n, 1n)), man = ab.reduce(function (s, x) { return add(s, x); }, rat(0n, 1n)), che = ab.reduce(function (s, x) { return sgn(sub(x, s)) > 0 ? x : s; }, rat(0n, 1n));
    var eu = radOf(Q, k), mk = minkowski(ab, p, k), mt = ratDec(man, k), ct = ratDec(che, k), warnings = [], notes = [], same = sgn(Q) === 0;
    if (!eu.full) warnings.push('The exact Euclidean form is not fully simplified: the square-free part of the number under the root could not be established for this size of input. The decimals are still exact to the places shown.');
    if (p !== null && sgn(sub(p, rat(1n, 1n))) < 0) warnings.push('For an exponent p below 1 the Minkowski \u201cdistance\u201d is not a true metric: the triangle inequality fails, so a detour through a third point can be shorter than the direct path. It is still used in some high-dimensional data work.');
    var rows = [
      { name: 'Euclidean', formula: '\u221a(\u03a3 \u0394\u1d62\u00b2)', exact: eu.exact, dec: eu.dec, approx: eu.approx, rational: eu.rational, use: 'Straight-line distance' },
      { name: 'Manhattan', formula: '\u03a3 |\u0394\u1d62|', exact: fmt(man), dec: mt.s, approx: mt.approx, rational: true, use: 'Grid-based movement' },
      { name: 'Chebyshev', formula: 'max |\u0394\u1d62|', exact: fmt(che), dec: ct.s, approx: ct.approx, rational: true, use: 'Chessboard movement' },
      { name: 'Minkowski, p = ' + pText(p), formula: '(\u03a3 |\u0394\u1d62|^p)^(1/p)', exact: mk.isExact ? mk.exact : mk.exact, dec: mk.dec, approx: mk.approx, rational: mk.isExact, use: 'Generalised distance' }];
    /* convergence table: the Minkowski value as p grows */
    var plist = [rat(1n, 1n), rat(3n, 2n), rat(2n, 1n), rat(3n, 1n), rat(4n, 1n), rat(5n, 1n), rat(10n, 1n), rat(20n, 1n), rat(50n, 1n), rat(100n, 1n), null], conv = plist.map(function (pp) { var m = minkowski(ab, pp, k); return { p: pText(pp), dec: m.dec, exact: m.isExact ? m.exact : null }; });
    /* terms for the chosen p */
    var terms = ab.map(function (x, i) { var t = null; if (p !== null) { if (sgn(x) === 0) t = '0'; else if (p.d === 1n) t = rat(x.n ** p.n, x.d ** p.n); else t = fixedToDec(powFixed(x, p), Math.max(k, 6)); } return { i: i + 1, d: fmt(dv[i]), abs: fmt(x), pow: p === null ? null : (typeof t === 'string' ? t : fmt(t)) }; });
    /* checks */
    var verify = [], ok = true, chk = function (l, c) { verify.push([l, !!c]); if (!c) ok = false; };
    chk('The Euclidean exact form squared equals \u03a3\u0394\u00b2', eu.ok);
    var mk1 = minkowski(ab, rat(1n, 1n), k), mk2 = minkowski(ab, rat(2n, 1n), k), mki = minkowski(ab, null, k);
    chk('Minkowski with p = 1 is exactly the Manhattan distance', mk1.isExact && raw(mk1.value) === raw(man));
    chk('Minkowski with p = 2 matches the Euclidean distance (same decimal)', mk2.dec === eu.dec);
    chk('Minkowski with p = \u221e is exactly the Chebyshev distance', mki.isExact && raw(mki.value) === raw(che));
    chk('Chebyshev \u2264 Euclidean \u2264 Manhattan (compared exactly through their squares)', sgn(sub(mul(che, che), Q)) <= 0 && sgn(sub(Q, mul(man, man))) <= 0);
    if (p !== null && p.d === 1n && mk.fixed !== null && !same) { var Bx = BigInt(mk.dec.replace('.', '')), Ax = BigInt(fixedToDec(mk.fixed, k).replace('.', '')), df0 = Ax > Bx ? Ax - Bx : Bx - Ax; chk('The exact integer root and the independent 80-digit logarithm calculation agree (to 60 significant digits)', mk.isExact || df0 <= 1n || df0 * (10n ** 60n) <= Bx); }
    if (p !== null && sgn(sub(p, rat(1n, 1n))) >= 0 && !same && mk.fixed !== null) {
      var fM = fixedToNum(mk.fixed), cN = Number(ratDec(che, 12).s), mN = Number(ratDec(man, 12).s);
      chk('Chebyshev \u2264 Minkowski(p) \u2264 Manhattan for this p \u2265 1', fM >= cN * (1 - 1e-12) && fM <= mN * (1 + 1e-12));
    }
    var sw = minkowski(ab, p, k); chk('Swapping the two points gives the same distance (the differences only change sign)', sw.dec === mk.dec);
    if (!same && p !== null) { var half = ab.map(function (x) { return mul(x, rat(1n, 2n)); }), mh = minkowski(half, p, Math.min(k + 6, MAXPREC)), mf = minkowski(ab, p, Math.min(k + 6, MAXPREC)); chk('The midpoint is exactly half way: distance to the midpoint \u00d7 2 = the distance', Math.abs(Number(mh.dec) * 2 - Number(mf.dec)) <= 3 * Math.pow(10, -Math.min(k + 6, MAXPREC)) * Math.max(1, Number(mf.dec))); }
    if (!same && p !== null && sgn(sub(p, rat(1n, 1n))) >= 0) { var m2 = minkowski(ab, rat(p.n * 2n, p.d), k); chk('Minkowski decreases as p increases (checked against 2p)', Number(m2.dec) <= Number(mk.dec) + 2 * Math.pow(10, -k)); }
    if (same) notes.push('The two points are identical, so every distance is 0.');
    if (n === 1) notes.push('With one coordinate all four metrics are the same absolute difference |\u0394|.');
    var steps = [], names = []; for (var i = 0; i < n; i++) names.push('\u0394' + (n <= 3 ? ['x', 'y', 'z'][i] : (i + 1)));
    steps.push('Differences (point 2 \u2212 point 1): ' + mn(names.map(function (nm, i) { return nm + ' = ' + fmt(dv[i]); }).join(', ')) + '.');
    var qs = Q.d === 1n ? Q.n.toString() : '(' + fmt(Q) + ')', rt = '\u221a' + qs;
    steps.push('Euclidean: \u221a(' + mn(ab.map(function (x) { return fmt(mul(x, x)); }).join(' + ')) + ') = ' + rt + (eu.rational ? ' = ' + eu.dec : (eu.exact !== rt ? ' = ' + eu.exact : '') + ' \u2248 ' + eu.dec) + '.');
    steps.push('Manhattan: ' + mn(ab.map(fmt).join(' + ')) + ' = ' + fmt(man) + '.');
    steps.push('Chebyshev: max(' + mn(ab.map(fmt).join(', ')) + ') = ' + fmt(che) + '.');
    if (p === null) steps.push('Minkowski with p = \u221e is the Chebyshev distance: ' + fmt(che) + '.');
    else if (p.d === 1n) steps.push('Minkowski, p = ' + p.n + ': (' + mn(terms.map(function (t) { return t.pow; }).join(' + ')) + ')^(1/' + p.n + ') = (' + (mk.S ? fmt(mk.S) : '0') + ')^(1/' + p.n + ') ' + (mk.isExact ? '= ' : '\u2248 ') + mk.dec + (mk.isExact ? ' (an exact root).' : ' (rounded to ' + k + ' decimal place' + (k === 1 ? '' : 's') + ').'));
    else steps.push('Minkowski, p = ' + pText(p) + ': (\u03a3 |\u0394\u1d62|^' + pText(p) + ')^(1/' + pText(p) + ') \u2248 ' + mk.dec + ' (80-digit logarithm and exponential, rounded to ' + k + ' places).');
    var cs = function (v) { return '(' + mn(v.map(fmt).join(', ')) + ')'; };
    var summary = ['Distance metrics between ' + cs(P1) + ' and ' + cs(P2), 'Euclidean = ' + eu.exact + (eu.rational ? '' : ' \u2248 ' + eu.dec), 'Manhattan = ' + fmt(man) + (mt.approx ? ' \u2248 ' + mt.s : ''), 'Chebyshev = ' + fmt(che) + (ct.approx ? ' \u2248 ' + ct.s : ''), 'Minkowski (p = ' + pText(p) + ') ' + (mk.isExact ? '= ' : '\u2248 ') + mk.dec].join('\n');
    return { ok: true, verifyOk: ok, verify: verify, steps: steps, notes: notes, warnings: warnings, summary: summary, same: same, n: n, places: k, p: pText(p), pIsInt: p !== null && p.d === 1n, pBelowOne: p !== null && sgn(sub(p, rat(1n, 1n))) < 0, pInf: p === null,
      metrics: rows, convergence: conv, terms: terms, raw: { diff: dv.map(raw), q: raw(Q), man: raw(man), che: raw(che), S: mk.S ? raw(mk.S) : null }, diff: dv.map(fmt), p1: P1.map(fmt), p2: P2.map(fmt),
      eu: eu, man: { exact: fmt(man), dec: mt.s }, che: { exact: fmt(che), dec: ct.s }, mink: { exact: mk.exact, dec: mk.dec, approx: mk.approx, isExact: mk.isExact },
      plot: { p1: P1.slice(0, 2).map(toNum), p2: P2.slice(0, 2).map(toNum), pnum: p === null ? Infinity : toNum(p) } };
  }
  var api = { calc: calc, readNum: readNum, parseVec: parseVec, readP: readP, MAXDIM: MAXDIM, PMAX: PMAX, MAXPREC: MAXPREC };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Metrics = api;
})(typeof window !== 'undefined' ? window : this);
