/* Elecmetric Distance Platform: exact engine for Mode 01 (2D Distance Calculator).
   Input is two points (x1, y1) and (x2, y2). Every coordinate is read exactly as a rational number (BigInt numerator and denominator): integers,
   decimals (-2.5, .75), scientific notation (1.5e3) and fractions (3/4, -7/2, 1.5/2). Nothing is rounded until the result is displayed.
   Formula: d = sqrt((x2 - x1)^2 + (y2 - y1)^2). The squared distance Q = dx^2 + dy^2 is an exact rational p/q, so
     d = sqrt(p/q) = sqrt(p*q)/q = a*sqrt(b)/q   with b square-free (the exact radical form, for example sqrt(13) or 3*sqrt(2)),
   and the decimal value is rounded half up from an exact integer square root, so every digit shown is correct.
   Conventions, all stated on the page:
     - coordinates are plain numbers in one common unit (the unit selector only labels the result and converts the distance);
     - the direction angle is measured counter-clockwise from the +X axis, 0 <= theta < 360 (atan2(dy, dx));
     - the bearing is measured clockwise from the +Y axis (north on a map), 0 <= bearing < 360;
     - the slope is dy/dx, and is undefined for a vertical line or for two identical points;
     - never use latitude and longitude here: degrees of longitude are not the same length as degrees of latitude (use the GPS mode).
   Works in Node (module.exports) and in the browser (global Dist2D). */
(function (root) {
  'use strict';
  var MAXMANT = 60, MAXEXP = 300, MAXPREC = 12, MAXANGPREC = 10, TRIAL_CAP_SMALL = 1000000, TRIAL_CAP_LARGE = 20000;
  var FIELDS = ['x\u2081', 'y\u2081', 'x\u2082', 'y\u2082'];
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

  function calc(o) {
    o = o || {};
    var prec = o.precision === undefined || o.precision === null || o.precision === '' ? 4 : Number(o.precision);
    if (!(prec >= 0 && prec <= MAXPREC && Math.floor(prec) === prec)) return { ok: false, error: 'Decimal places must be a whole number from 0 to ' + MAXPREC + '.', field: -1 };
    var uin = o.unitIn === undefined || o.unitIn === '' ? 'none' : String(o.unitIn), uout = o.unitOut === undefined || o.unitOut === '' ? uin : String(o.unitOut);
    if (!UNITS[uin] || !UNITS[uout]) return { ok: false, error: 'Unknown unit.', field: -1 };
    if ((uin === 'none') !== (uout === 'none')) { uout = uin; }
    var vals = [o.x1, o.y1, o.x2, o.y2];
    if (vals.every(isBlank)) return { ok: false, empty: true, hint: 'Enter the coordinates of two points to find the distance between them.' };
    var v = [];
    for (var i = 0; i < 4; i++) {
      if (isBlank(vals[i])) return { ok: false, error: FIELDS[i] + ' is empty. Enter a number, or 0.', field: i };
      var rd = readNum(vals[i], FIELDS[i]);
      if (rd.err) return { ok: false, error: rd.err, field: i };
      v.push(rd.r);
    }
    var p1 = { x: v[0], y: v[1] }, p2 = { x: v[2], y: v[3] };
    var dx = sub(p2.x, p1.x), dy = sub(p2.y, p1.y), Q = add(mul(dx, dx), mul(dy, dy));
    var N = Q.n * Q.d, sp = sqrtParts(N), a = sp.a, b = sp.b, qd = Q.d, g = gcd(a, qd);
    if (g > 1n) { a /= g; qd /= g; }
    var rational = b === 1n && sp.full, radText = sqrtText(a, b, qd);
    var distRat = rational ? rat(a, qd) : null;
    var dist, same = sgn(Q) === 0;
    if (rational) { var rd2 = ratDec(distRat, prec); dist = { dec: rd2.s, approx: rd2.approx }; }
    else dist = { dec: sqrtDec(Q.n, Q.d, prec), approx: true };
    var notes = [], warnings = [];
    if (!sp.full) warnings.push('The exact form is not fully simplified: the square-free part of the number under the root could not be established for this size of input. The decimal value is still exact to the places shown.');
    /* conversion of the distance into another unit */
    var conv = null;
    if (uin !== 'none' && uout !== uin) {
      var f = rat(UNITS[uin][0] * UNITS[uout][1], UNITS[uin][1] * UNITS[uout][0]), Qc = mul(Q, mul(f, f)), sn = isSquare(Qc.n), sd = isSquare(Qc.d);
      conv = { unit: UNITS[uout][2], dec: sn !== null && sd !== null ? ratDec(rat(sn, sd), prec).s : sqrtDec(Qc.n, Qc.d, prec), factor: raw(f) };
    }
    var type = same ? 'identical' : sgn(dy) === 0 ? 'horizontal' : sgn(dx) === 0 ? 'vertical' : 'oblique';
    var quad = function (p) { var sx = sgn(p.x), sy = sgn(p.y); return sx === 0 && sy === 0 ? 'the origin' : sy === 0 ? 'the x-axis' : sx === 0 ? 'the y-axis' : sx > 0 && sy > 0 ? 'quadrant I' : sx < 0 && sy > 0 ? 'quadrant II' : sx < 0 ? 'quadrant III' : 'quadrant IV'; };
    var mid = { x: rat(p1.x.n * p2.x.d + p2.x.n * p1.x.d, 2n * p1.x.d * p2.x.d), y: rat(p1.y.n * p2.y.d + p2.y.n * p1.y.d, 2n * p1.y.d * p2.y.d) };
    var slope = sgn(dx) === 0 ? null : div(dy, dx);
    var ang = angleOf(dx, dy), ka = Math.min(prec, MAXANGPREC), angle = null;
    if (ang !== null) {
      var br = mod360(90 - ang), rad = ang * Math.PI / 180;
      angle = { deg: ang, degText: fixed(ang, ka), rad: rad, radText: fixed(rad, Math.min(prec, 12)), bearing: br, bearingText: fixed(br, ka), places: ka };
    }
    /* checks, none of which reuses the radical or the rounding code that produced the result */
    var verify = [], ok = true, chk = function (l, c) { verify.push([l, !!c]); if (!c) ok = false; };
    chk('The exact form squared equals the squared distance (' + (rational ? 'a/q' : 'a\u00b2 \u00d7 b') + ')', a * a * b * Q.d === Q.n * qd * qd);
    var S = BigInt(dist.dec.replace('.', '').replace('-', '') || '0'), kk = dist.dec.indexOf('.') < 0 ? 0 : dist.dec.length - dist.dec.indexOf('.') - 1, s10 = pow10(kk);
    chk('The decimal squared is within half a unit of the last place of the squared distance', (S === 0n || (2n * S - 1n) * (2n * S - 1n) * Q.d <= 4n * Q.n * s10 * s10) && 4n * Q.n * s10 * s10 <= (2n * S + 1n) * (2n * S + 1n) * Q.d);
    chk('Swapping the two points gives the same squared distance', raw(Q2(p2, p1)) === raw(Q));
    chk('Moving point 1 to the origin gives the same squared distance', raw(Q2({ x: rat(0n, 1n), y: rat(0n, 1n) }, { x: dx, y: dy })) === raw(Q));
    var dxf = toNum(dx), dyf = toNum(dy), df = Math.hypot(dxf, dyf);
    if (isFinite(df) && df > 0) {
      var dnum = Number(sqrtDec(Q.n, Q.d, 9));
      chk('Floating-point hypot(\u0394x, \u0394y) agrees to 8 significant digits', Math.abs(df - dnum) <= 1e-8 * Math.max(1, df));
      if (ang !== null) chk('d\u00b7cos \u03b8 = \u0394x and d\u00b7sin \u03b8 = \u0394y', Math.abs(df * Math.cos(angle.rad) - dxf) <= 1e-9 * df && Math.abs(df * Math.sin(angle.rad) - dyf) <= 1e-9 * df);
    }
    var ax = rat(abs(dx.n), dx.d), ay = rat(abs(dy.n), dy.d), man = add(ax, ay), che = sgn(sub(ax, ay)) >= 0 ? ax : ay;
    chk('Chebyshev max(|\u0394x|, |\u0394y|) \u2264 distance \u2264 Manhattan |\u0394x| + |\u0394y|', sgn(sub(Q, mul(che, che))) >= 0 && sgn(sub(mul(man, man), Q)) >= 0);
    /* working */
    var steps = [];
    steps.push('\u0394x = x\u2082 \u2212 x\u2081 = ' + mn(P(p2.x) + ' \u2212 ' + P(p1.x) + ' = ' + fmt(dx)));
    steps.push('\u0394y = y\u2082 \u2212 y\u2081 = ' + mn(P(p2.y) + ' \u2212 ' + P(p1.y) + ' = ' + fmt(dy)));
    var sx = mul(dx, dx), sy = mul(dy, dy);
    steps.push('d\u00b2 = \u0394x\u00b2 + \u0394y\u00b2 = ' + mn(P(dx) + '\u00b2 + ' + P(dy) + '\u00b2 = ' + fmt(sx) + ' + ' + fmt(sy) + ' = ' + fmt(Q)));
    if (same) steps.push('d = \u221a0 = 0, because the two points are the same point.');
    else if (rational) steps.push('d = \u221a' + (terminates(Q.d) && Q.d === 1n ? Q.n : '(' + fmt(Q) + ')') + ' = ' + radText + ' (a perfect square, so the distance is exact).');
    else {
      var qs = Q.d === 1n ? Q.n.toString() : '(' + fmt(Q) + ')', rt = '\u221a' + qs;
      steps.push('d = ' + rt + (radText !== rt ? ' = ' + radText : '') + (dist.approx ? ' \u2248 ' : ' = ') + dist.dec + (uin === 'none' ? '' : ' ' + UNITS[uin][2]) + ' (rounded to ' + prec + ' decimal place' + (prec === 1 ? '' : 's') + ').');
    }
    steps.push('Midpoint = ((x\u2081 + x\u2082) / 2, (y\u2081 + y\u2082) / 2) = (' + mn(fmt(mid.x) + ', ' + fmt(mid.y)) + ')');
    var slopeText = function (m) { if (isInt(m) || terminates(m.d)) return fmt(m); return raw(m) + ' \u2248 ' + ratDec(m, prec).s; };
    steps.push(slope === null ? 'Slope: undefined (\u0394x = 0, ' + (same ? 'the points are identical' : 'a vertical line') + ').' : 'Slope m = \u0394y / \u0394x = ' + mn(P(dy) + ' / ' + P(dx) + ' = ' + slopeText(slope)));
    steps.push(angle ? 'Direction angle \u03b8 = atan2(\u0394y, \u0394x) = ' + angle.degText + '\u00b0 from the +X axis (counter-clockwise). Bearing = ' + angle.bearingText + '\u00b0 clockwise from the +Y axis.' : 'Direction angle: undefined for two identical points.');
    if (same) notes.push('The two points are identical, so the distance is 0. The slope and the direction are undefined.');
    else if (type === 'horizontal') notes.push('The y-coordinates are equal: the segment is horizontal and the distance is |\u0394x|.');
    else if (type === 'vertical') notes.push('The x-coordinates are equal: the segment is vertical and the distance is |\u0394y|; the slope is undefined.');
    notes.push('Point 1 is on ' + quad(p1) + ' and point 2 is on ' + quad(p2) + '. The distance is the same in every quadrant.');
    var u = uin === 'none' ? '' : ' ' + UNITS[uin][2];
    var cs = function (p) { return '(' + mn(fmt(p.x) + ', ' + fmt(p.y)) + ')'; };
    var sentence = 'Distance between ' + cs(p1) + ' and ' + cs(p2) + ' = ' + mn(radText) + (rational ? '' : ' \u2248 ' + dist.dec) + u;
    var summary = ['2D distance: ' + cs(p1) + ' to ' + cs(p2), 'Distance d = ' + mn(radText) + (rational ? '' : ' \u2248 ' + dist.dec) + u, 'Squared distance d\u00b2 = ' + fmt(Q), '\u0394x = ' + mn(fmt(dx)) + ', \u0394y = ' + mn(fmt(dy)), 'Midpoint = (' + mn(fmt(mid.x) + ', ' + fmt(mid.y)) + ')', 'Slope = ' + (slope === null ? 'undefined' : mn(fmt(slope))), 'Direction angle = ' + (angle ? angle.degText + '\u00b0 from +X' : 'undefined')].join('\n');
    return {
      ok: true, verifyOk: ok, verify: verify, steps: steps, notes: notes, warnings: warnings, sentence: sentence, summary: summary, type: type, same: same, places: prec,
      unit: u.trim(), conv: conv,
      p1: { x: fmt(p1.x), y: fmt(p1.y), where: quad(p1) }, p2: { x: fmt(p2.x), y: fmt(p2.y), where: quad(p2) },
      dx: fmt(dx), dy: fmt(dy), q: fmt(Q),
      dist: { exact: mn(radText), dec: dist.dec, approx: dist.approx, rational: rational, rad: { a: a.toString(), b: b.toString(), q: qd.toString() }, full: sp.full },
      mid: { x: fmt(mid.x), y: fmt(mid.y) },
      slope: slope === null ? null : { exact: raw(slope), text: fmt(slope), dec: isInt(slope) || terminates(slope.d) ? null : ratDec(slope, prec).s },
      angle: angle,
      raw: { dx: raw(dx), dy: raw(dy), q: raw(Q), mx: raw(mid.x), my: raw(mid.y), slope: slope === null ? null : raw(slope), x1: raw(p1.x), y1: raw(p1.y), x2: raw(p2.x), y2: raw(p2.y) },
      plot: { x1: toNum(p1.x), y1: toNum(p1.y), x2: toNum(p2.x), y2: toNum(p2.y), mx: toNum(mid.x), my: toNum(mid.y) }
    };
  }
  var api = { calc: calc, readNum: readNum, isBlank: isBlank, sqrtParts: sqrtParts, isqrt: isqrt, sqrtDec: sqrtDec, ratDec: ratDec, UNITS: UNITS, MAXPREC: MAXPREC, MAXMANT: MAXMANT, MAXEXP: MAXEXP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Dist2D = api;
})(typeof window !== 'undefined' ? window : this);
