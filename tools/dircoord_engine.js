/* Elecmetric Distance Platform: exact engine for Mode 05 (Midpoint, Direction & Coordinate Analysis).
   One workflow in 2D or 3D, with every coordinate read exactly as a rational number (integers, decimals, fractions such as 3/4, scientific notation).
   Task "analyze": two endpoints P1 and P2 give the midpoint M = (P1 + P2) / 2, the distance from each endpoint to M (each is d/2), the coordinate differences,
     the distance d as an exact radical and a correctly rounded decimal, the direction (2D: angle atan2(dy, dx) counter-clockwise from +X, bearing clockwise from +Y;
     3D: unit direction vector (dx, dy, dz) / d in exact radical form, direction angles to the axes, plan bearing and elevation), the slope (2D only), and the line-segment
     equations (2D: slope-intercept, point-slope, integer general form, parametric, perpendicular bisector; 3D: vector, parametric, symmetric form, perpendicular bisector plane).
   Task "missing": the midpoint M and one endpoint P give the other endpoint Q = 2M - P exactly, followed by the same analysis of the segment P to Q.
   Conventions: direction angle 0 <= theta < 360 (counter-clockwise from +X), bearing 0 <= b < 360 (clockwise from +Y), elevation -90..90 (positive upward).
   The slope is dy/dx and is undefined for a vertical line or for identical points. Works in Node (module.exports) and in the browser (global DirCoord). */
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


  var PI = Math.PI;
  var gcdAll = function (arr) { var g = 0n; arr.forEach(function (x) { g = gcd(g, x); }); return g; };
  var lcm2 = function (a, b) { return a / gcd(a, b) * b; };
  /* scale rational coefficients to coprime integers, first non-zero coefficient positive */
  function integerForm(cs) {
    var L = 1n; cs.forEach(function (c) { L = lcm2(L, c.d); });
    var v = cs.map(function (c) { return c.n * (L / c.d); }), g = gcdAll(v);
    if (g > 1n) v = v.map(function (x) { return x / g; });
    for (var i = 0; i < v.length; i++) { if (v[i] !== 0n) { if (v[i] < 0n) v = v.map(function (x) { return -x; }); break; } }
    return v;
  }
  function linText(c, vars) {
    var s = '', first = true;
    for (var i = 0; i < c.length; i++) {
      var n = c[i], isConst = i === c.length - 1; if (n === 0n) continue;
      var a = n < 0n ? -n : n, body = isConst ? a.toString() : (a === 1n ? '' : a.toString()) + vars[i];
      s += first ? (n < 0n ? '\u2212' : '') + body : (n < 0n ? ' \u2212 ' : ' + ') + body; first = false;
    }
    return (s === '' ? '0' : s) + ' = 0';
  }
  /* coefficient text: integer or terminating decimal as is, otherwise (n/d) */
  var coef = function (r) { var t = fmt(r); return t.indexOf('/') >= 0 ? '(' + t + ')' : t; };
  function unitText(c, b) {
    /* c * sqrt(b) with c rational */
    if (sgn(c) === 0) return '0';
    var neg = sgn(c) < 0, n = abs(c.n), d = c.d, core;
    if (b === 1n) return (neg ? '\u2212' : '') + (d === 1n ? n.toString() : n + '/' + d);
    core = (n === 1n ? '' : n.toString()) + '\u221a' + b;
    return (neg ? '\u2212' : '') + (d === 1n ? core : '(' + core + ')/' + d);
  }
  var NAMES = { analyze: [['x\u2081', 'y\u2081', 'z\u2081'], ['x\u2082', 'y\u2082', 'z\u2082']], missing: [['x of M', 'y of M', 'z of M'], ['x of P', 'y of P', 'z of P']] };

  function calc(o) {
    o = o || {};
    var dim = Number(o.dim) === 3 ? 3 : 2, task = o.task === 'missing' ? 'missing' : 'analyze';
    var prec = o.precision === undefined || o.precision === null || o.precision === '' ? 4 : Number(o.precision);
    if (!(prec >= 0 && prec <= MAXPREC && Math.floor(prec) === prec)) return { ok: false, error: 'Decimal places must be a whole number from 0 to ' + MAXPREC + '.', field: -1 };
    var A = (o.a || []).slice(0, dim), B = (o.b || []).slice(0, dim), nm = NAMES[task], raw0 = A.concat(B), lab = nm[0].slice(0, dim).concat(nm[1].slice(0, dim));
    while (A.length < dim) A.push(''); while (B.length < dim) B.push('');
    if (A.concat(B).every(isBlank)) return { ok: false, empty: true, hint: task === 'analyze' ? 'Enter the coordinates of two endpoints.' : 'Enter the midpoint and one endpoint to find the other endpoint.' };
    var v = [], all = A.concat(B);
    for (var i = 0; i < all.length; i++) {
      if (isBlank(all[i])) return { ok: false, error: lab[i] + ' is empty. Enter a number, or 0.', field: i };
      var rd = readNum(all[i], lab[i]); if (rd.err) return { ok: false, error: rd.err, field: i }; v.push(rd.r);
    }
    var PA = v.slice(0, dim), PB = v.slice(dim), P1, P2, M, Qm = null, twoM = null, miss = null;
    if (task === 'analyze') { P1 = PA; P2 = PB; }
    else { M = PA; P1 = PB; P2 = PA.map(function (m, i) { return sub(mul(rat(2n, 1n), m), PB[i]); }); miss = P2; }
    var half = rat(1n, 2n), mid = P1.map(function (p, i) { return mul(add(p, P2[i]), half); }), dv = P2.map(function (p, i) { return sub(p, P1[i]); });
    var Q = dv.reduce(function (s, c) { return add(s, mul(c, c)); }, rat(0n, 1n)), same = sgn(Q) === 0, k = prec;
    var D = radOf(Q, k), Hf = radOf(mul(Q, rat(1n, 4n)), k);
    var d1 = P1.reduce(function (s, p, i) { var t = sub(mid[i], p); return add(s, mul(t, t)); }, rat(0n, 1n)), d2 = P2.reduce(function (s, p, i) { var t = sub(mid[i], p); return add(s, mul(t, t)); }, rat(0n, 1n));
    var h1 = radOf(d1, k), h2 = radOf(d2, k), notes = [], warnings = [];
    if (!D.full) warnings.push('The exact form is not fully simplified: the square-free part of the number under the root could not be established for this size of input. The decimals are still exact to the places shown.');
    /* unit direction vector, exact: u_i = dv_i * q / (a * b) * sqrt(b) with d = a sqrt(b) / q */
    var unit = null, ra = BigInt(D.rad.a), rb = BigInt(D.rad.b), rq = BigInt(D.rad.q);
    if (!same) unit = dv.map(function (c) {
      var cc = rat(c.n * rq, c.d * ra * rb), t = sqrtVal(div(mul(c, c), Q), k);
      return { exact: unitText(cc, rb), coef: cc, dec: (sgn(c) < 0 && t.s.replace(/[0.]/g, '') !== '' ? '-' : '') + t.s };
    });
    var ka = Math.min(k, MAXANGPREC), dir = null, ang3 = null;
    var planDeg = dim === 2 || true ? angleOf(dv[0], dv[1]) : null;
    if (!same && dim === 2) { var th = planDeg, br = mod360(90 - th), rv = mod360(th + 180); dir = { deg: th, degText: fixed(th, ka), bearing: br, bearingText: fixed(br, ka), reverse: rv, reverseText: fixed(rv, ka), rad: th * PI / 180, radText: fixed(th * PI / 180, Math.min(k, 12)) }; }
    if (!same && dim === 3) {
      var H2 = add(mul(dv[0], dv[0]), mul(dv[1], dv[1])), plumb = sgn(H2) === 0, hf = Math.sqrt(toNum(H2)), zf = toNum(dv[2]), e = plumb ? (sgn(dv[2]) > 0 ? 90 : -90) : sgn(dv[2]) === 0 ? 0 : deg(Math.atan2(zf, hf));
      ang3 = { elev: e, elevText: fixed(e, ka), plan: planDeg === null ? null : { deg: planDeg, degText: fixed(planDeg, ka), bearing: mod360(90 - planDeg), bearingText: fixed(mod360(90 - planDeg), ka) }, axes: dv.map(function (c) { var a = deg(Math.atan2(Math.sqrt(toNum(sub(Q, mul(c, c)))), toNum(c))); return { deg: a, text: fixed(a, ka) }; }) };
    }
    var slope = dim === 2 && sgn(dv[0]) !== 0 ? div(dv[1], dv[0]) : null, vars = ['x', 'y', 'z'], eq = { dim: dim };
    /* line / segment equations and the perpendicular bisector, all exact */
    var lineChecks = [];
    if (!same) {
      var par = [0, 1, 2].slice(0, dim).map(function (i) { return vars[i] + ' = ' + (sgn(P1[i]) === 0 ? '' : fmt(P1[i]) + (sgn(dv[i]) === 0 ? '' : ' ')) + (sgn(dv[i]) === 0 ? (sgn(P1[i]) === 0 ? '0' : '') : (sgn(dv[i]) < 0 ? (sgn(P1[i]) === 0 ? '\u2212' : '\u2212 ') : (sgn(P1[i]) === 0 ? '' : '+ ')) + (function () { var a = abs(dv[i].n), t = fmt(rat(a, dv[i].d)); return (t === '1' ? '' : (t.indexOf('/') >= 0 ? '(' + t + ')' : t)) + 't'; })()); });
      eq.parametric = par.map(mn); eq.parametricRange = '0 \u2264 t \u2264 1 (t = 0 is point 1, t = 1 is point 2, t = \u00bd is the midpoint)';
      eq.vector = 'r = (' + mn(P1.map(fmt).join(', ')) + ') + t \u00b7 (' + mn(dv.map(fmt).join(', ')) + ')';
      var pb = dv.concat([rat(0n, 1n)]); var bis = dv.map(function (c) { return c; }); var rhs = dv.reduce(function (s, c, i) { return add(s, mul(c, mid[i])); }, rat(0n, 1n));
      var bi = integerForm(dv.concat([mul(rat(-1n, 1n), rhs)])); eq.bisector = linText(bi, vars.slice(0, dim)); eq.bisectorInt = bi.map(String);
      eq.bisectorKind = dim === 2 ? 'Perpendicular bisector (the line through the midpoint at right angles to the segment)' : 'Perpendicular bisector plane (the plane through the midpoint at right angles to the segment)';
      var evalB = function (p) { return p.reduce(function (s, c, i) { return add(s, mul(rat(bi[i], 1n), c)); }, rat(bi[dim], 1n)); };
      lineChecks.push(['The midpoint lies on the perpendicular bisector' + (dim === 3 ? ' plane' : ''), sgn(evalB(mid)) === 0]);
      lineChecks.push(['The two endpoints are on opposite sides of the bisector at equal distance from it (equal and opposite residuals)', sgn(add(evalB(P1), evalB(P2))) === 0 && sgn(evalB(P1)) !== 0]);
      if (dim === 2) {
        var gen = integerForm([dv[1], mul(rat(-1n, 1n), dv[0]), sub(mul(dv[0], P1[1]), mul(dv[1], P1[0]))]); eq.general = linText(gen, ['x', 'y']); eq.generalInt = gen.map(String);
        var evalG = function (p) { return add(add(mul(rat(gen[0], 1n), p[0]), mul(rat(gen[1], 1n), p[1])), rat(gen[2], 1n)); };
        lineChecks.push(['Both endpoints and the midpoint satisfy the general-form equation of the line', sgn(evalG(P1)) === 0 && sgn(evalG(P2)) === 0 && sgn(evalG(mid)) === 0]);
        if (slope === null) { eq.kind = 'vertical'; eq.slopeIntercept = 'x = ' + mn(fmt(P1[0])); eq.pointSlope = eq.slopeIntercept; var yl = sgn(sub(P1[1], P2[1])) <= 0 ? P1[1] : P2[1], yh = sgn(sub(P1[1], P2[1])) <= 0 ? P2[1] : P1[1]; eq.domain = mn(fmt(yl) + ' \u2264 y \u2264 ' + fmt(yh)); }
        else {
          var bint = sub(P1[1], mul(slope, P1[0])), xl = sgn(sub(P1[0], P2[0])) <= 0 ? P1[0] : P2[0], xh = sgn(sub(P1[0], P2[0])) <= 0 ? P2[0] : P1[0];
          eq.kind = sgn(slope) === 0 ? 'horizontal' : 'oblique'; eq.slopeIntercept = 'y = ' + (sgn(slope) === 0 ? mn(fmt(bint)) : mn((function () { var m = slope, t = (sgn(m) < 0 ? '\u2212' : '') + (abs(m.n) === 1n && m.d === 1n ? '' : coef(rat(abs(m.n), m.d))) + 'x'; if (sgn(bint) === 0) return t; return t + (sgn(bint) < 0 ? ' \u2212 ' : ' + ') + fmt(rat(abs(bint.n), bint.d)); })()));
          var sh = function (v, p) { return sgn(p) === 0 ? v : v + (sgn(p) < 0 ? ' + ' + fmt(rat(abs(p.n), p.d)) : ' \u2212 ' + fmt(p)); }, xt = sh('x', P1[0]), mcoef = sgn(slope) < 0 ? (slope.n === -1n && slope.d === 1n ? '\u2212' : '\u2212' + coef(rat(abs(slope.n), slope.d))) : (slope.n === 1n && slope.d === 1n ? '' : coef(slope));
          eq.pointSlope = sgn(slope) === 0 ? mn(sh('y', P1[1]) + ' = 0') : mn(sh('y', P1[1]) + ' = ' + mcoef + (xt === 'x' || mcoef === '' ? xt : '(' + xt + ')'));
          eq.domain = mn(fmt(xl) + ' \u2264 x \u2264 ' + fmt(xh)); eq.slopeInterceptB = raw(bint);
          lineChecks.push(['Both endpoints satisfy y = mx + b exactly', raw(add(mul(slope, P1[0]), bint)) === raw(P1[1]) && raw(add(mul(slope, P2[0]), bint)) === raw(P2[1])]);
        }
      } else {
        eq.symmetric = dv.map(function (c, i) { var t = vars[i] + (sgn(P1[i]) === 0 ? '' : sgn(P1[i]) < 0 ? ' + ' + fmt(rat(abs(P1[i].n), P1[i].d)) : ' \u2212 ' + fmt(P1[i])); if (sgn(c) === 0) return vars[i] + ' = ' + fmt(P1[i]); var den = raw(c) === '1' ? '' : ' / ' + coef(c); return den === '' ? t : '(' + t + ')' + den; }).map(mn);
        eq.symmetricNote = dv.some(function (c) { return sgn(c) === 0; }) ? 'A zero direction component means that coordinate stays constant along the segment.' : '';
        eq.directionVector = '(' + mn(dv.map(fmt).join(', ')) + ')';
      }
      /* parametric t = 1/2 gives the midpoint, t = 0 and 1 the endpoints */
      var atT = function (t) { return P1.map(function (p, i) { return add(p, mul(t, dv[i])); }); };
      lineChecks.push(['The parametric form gives point 1 at t = 0, the midpoint at t = \u00bd and point 2 at t = 1', atT(rat(0n, 1n)).every(function (c, i) { return raw(c) === raw(P1[i]); }) && atT(rat(1n, 2n)).every(function (c, i) { return raw(c) === raw(mid[i]); }) && atT(rat(1n, 1n)).every(function (c, i) { return raw(c) === raw(P2[i]); })]);
    }
    /* checks */
    var verify = [], ok = true, chk = function (l, c) { verify.push([l, !!c]); if (!c) ok = false; };
    chk('The midpoint is the same distance from both endpoints, and that distance is exactly half the total (squared: d\u00b2/4)', raw(d1) === raw(d2) && raw(d1) === raw(mul(Q, rat(1n, 4n))));
    chk('Endpoint 1 + endpoint 2 = 2 \u00d7 midpoint on every axis', P1.every(function (p, i) { return raw(add(p, P2[i])) === raw(mul(rat(2n, 1n), mid[i])); }));
    chk('The exact form squared equals the squared distance', D.ok && Hf.ok);
    if (unit) chk('The exact unit vector has length 1 (sum of squared components, exactly)', raw(unit.reduce(function (s, u) { return add(s, mul(mul(u.coef, u.coef), rat(rb, 1n))); }, rat(0n, 1n))) === '1');
    if (unit) chk('The exact components agree with the rounded components (squared exact component = \u0394\u00b2 / d\u00b2)', dv.every(function (c, i) { return raw(mul(mul(unit[i].coef, unit[i].coef), rat(rb, 1n))) === raw(div(mul(c, c), Q)); }));
    lineChecks.forEach(function (c) { chk(c[0], c[1]); });
    var df = Math.sqrt(dv.reduce(function (s, c) { var f = toNum(c); return s + f * f; }, 0));
    if (dir && isFinite(df) && df > 0) chk('d\u00b7cos \u03b8 = \u0394x and d\u00b7sin \u03b8 = \u0394y', Math.abs(df * Math.cos(dir.rad) - toNum(dv[0])) <= 1e-9 * df && Math.abs(df * Math.sin(dir.rad) - toNum(dv[1])) <= 1e-9 * df);
    if (ang3 && isFinite(df) && df > 0) chk('The squared direction cosines add up to 1', Math.abs(ang3.axes.reduce(function (s, a) { return s + Math.pow(Math.cos(a.deg * PI / 180), 2); }, 0) - 1) < 1e-12);
    if (task === 'missing') { chk('The missing endpoint satisfies Q = 2M \u2212 P, and Q \u2212 M = M \u2212 P on every axis', P2.every(function (q, i) { return raw(sub(q, M[i])) === raw(sub(M[i], P1[i])); })); chk('The midpoint of P and Q is the midpoint you entered', mid.every(function (c, i) { return raw(c) === raw(M[i]); })); }
    /* working */
    var steps = [], axn = ['x', 'y', 'z'], sq = function (r) { return P(r) + '\u00b2'; };
    if (task === 'missing') {
      axn.slice(0, dim).forEach(function (a, i) { steps.push(a + ' of Q = 2 \u00d7 ' + a + ' of M \u2212 ' + a + ' of P = 2 \u00d7 ' + mn(P(M[i])) + ' \u2212 ' + mn(P(P1[i])) + ' = ' + mn(fmt(P2[i]))); });
      steps.push('Missing endpoint Q = (' + mn(P2.map(fmt).join(', ')) + ').');
    }
    axn.slice(0, dim).forEach(function (a, i) { steps.push('\u0394' + a + ' = ' + a + '\u2082 \u2212 ' + a + '\u2081 = ' + mn(P(P2[i]) + ' \u2212 ' + P(P1[i]) + ' = ' + fmt(dv[i]))); });
    steps.push('Midpoint M = (' + axn.slice(0, dim).map(function (a) { return '(' + a + '\u2081 + ' + a + '\u2082) / 2'; }).join(', ') + ') = (' + mn(mid.map(fmt).join(', ')) + ')');
    steps.push('d\u00b2 = ' + axn.slice(0, dim).map(function (a, i) { return '\u0394' + a + '\u00b2'; }).join(' + ') + ' = ' + mn(dv.map(function (c) { return sq(c); }).join(' + ') + ' = ' + fmt(Q)));
    if (same) steps.push('d = 0: the two points are the same point, so there is no direction and no unique line.');
    else { var qs = Q.d === 1n ? Q.n.toString() : '(' + fmt(Q) + ')', rt = '\u221a' + qs; steps.push('d = ' + rt + (D.exact !== rt ? ' = ' + D.exact : '') + (D.approx ? ' \u2248 ' : ' = ') + D.dec + '; each endpoint is d / 2 = ' + Hf.exact + (Hf.approx ? ' \u2248 ' : ' = ') + Hf.dec + ' from the midpoint.'); }
    if (dir) steps.push('Direction angle \u03b8 = atan2(\u0394y, \u0394x) = ' + dir.degText + '\u00b0 from +X (counter-clockwise); bearing ' + dir.bearingText + '\u00b0 clockwise from +Y.');
    if (slope !== null) steps.push('Slope m = \u0394y / \u0394x = ' + mn(P(dv[1]) + ' / ' + P(dv[0]) + ' = ' + (isInt(slope) || terminates(slope.d) ? fmt(slope) : raw(slope) + ' \u2248 ' + ratDec(slope, k).s)));
    else if (dim === 2 && !same) steps.push('Slope: undefined (\u0394x = 0, a vertical line).');
    if (unit) steps.push('Unit direction vector = (' + dv.map(function (c, i) { return '\u0394' + axn[i]; }).join(', ') + ') / d = (' + unit.map(function (u) { return mn(u.exact); }).join(', ') + ') \u2248 (' + mn(unit.map(function (u) { return u.dec; }).join(', ')) + ')');
    if (ang3) steps.push('Elevation = ' + mn(ang3.elevText) + '\u00b0' + (ang3.plan ? ', plan bearing = ' + ang3.plan.bearingText + '\u00b0 clockwise from +Y.' : ' (a vertical line has no plan direction).'));
    if (same) notes.push('The two points are identical: the distance is 0 and the direction, slope and line are undefined.');
    else if (dim === 2 && slope === null) notes.push('The x-coordinates are equal: a vertical line. The slope is undefined and the line is x = constant.');
    else if (dim === 2 && sgn(slope) === 0) notes.push('The y-coordinates are equal: a horizontal line with slope 0.');
    var cs = function (p) { return '(' + mn(p.map(fmt).join(', ')) + ')'; };
    var summary = [(task === 'missing' ? 'Missing endpoint (' + dim + 'D): Q = 2M \u2212 P' : 'Midpoint and direction analysis (' + dim + 'D)'), task === 'missing' ? 'M = ' + cs(M) + ', P = ' + cs(P1) + ', Q = ' + cs(P2) : 'P1 = ' + cs(P1) + ', P2 = ' + cs(P2), 'Midpoint = ' + cs(mid), 'Differences = ' + cs(dv), 'Distance d = ' + D.exact + (D.rational ? '' : ' \u2248 ' + D.dec) + '; each endpoint to midpoint = ' + Hf.exact + (Hf.rational ? '' : ' \u2248 ' + Hf.dec)]
      .concat(dim === 2 ? ['Slope = ' + (slope === null ? 'undefined' : mn(fmt(slope))), 'Direction angle = ' + (dir ? dir.degText + '\u00b0 from +X' : 'undefined')] : ['Unit vector = ' + (unit ? '(' + mn(unit.map(function (u) { return u.dec; }).join(', ')) + ')' : 'undefined')]).concat(eq.slopeIntercept ? ['Line: ' + eq.slopeIntercept] : (eq.symmetric ? ['Line: ' + eq.symmetric.join(' ; ')] : [])).join('\n');
    return {
      ok: true, verifyOk: ok, verify: verify, steps: steps, notes: notes, warnings: warnings, summary: summary, same: same, dim: dim, task: task, places: k,
      p1: P1.map(fmt), p2: P2.map(fmt), mid: mid.map(fmt), diff: dv.map(fmt), q: fmt(Q),
      dist: D, half: Hf, toMid: [h1, h2], unit: unit ? unit.map(function (u) { return { exact: u.exact, dec: u.dec }; }) : null, dir: dir, ang3: ang3,
      slope: slope === null ? null : { exact: raw(slope), text: fmt(slope), dec: isInt(slope) || terminates(slope.d) ? null : ratDec(slope, k).s }, eq: eq, missing: miss ? miss.map(fmt) : null,
      raw: { p1: P1.map(raw), p2: P2.map(raw), mid: mid.map(raw), diff: dv.map(raw), q: raw(Q), slope: slope === null ? null : raw(slope), toMid: [raw(d1), raw(d2)], unitCoef: unit ? unit.map(function (u) { return raw(u.coef); }) : null },
      plot: { p1: P1.map(toNum), p2: P2.map(toNum), mid: mid.map(toNum), d: df }
    };
  }
  var api = { calc: calc, readNum: readNum, isBlank: isBlank, UNITS: UNITS, MAXPREC: MAXPREC, MAXMANT: MAXMANT, MAXEXP: MAXEXP, integerForm: integerForm };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.DirCoord = api;
})(typeof window !== 'undefined' ? window : this);
