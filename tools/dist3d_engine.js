/* Elecmetric Distance Platform: exact engine for Mode 02 (3D Distance Calculator).
   Input is two points (x1, y1, z1) and (x2, y2, z2), read exactly as rationals (integers, decimals, fractions such as 3/4, scientific notation).
   d = sqrt(dx^2 + dy^2 + dz^2); the squared distance is an exact rational and d is shown as a simplified radical and a correctly rounded decimal.
   Three separate measurements are reported, because they answer different questions: the horizontal plan distance H = sqrt(dx^2 + dy^2),
   the vertical difference dz, and the spatial (3D straight-line) distance d, with d^2 = H^2 + dz^2.
   Also: spatial midpoint, unit direction vector (dx, dy, dz)/d, plan direction angle (counter-clockwise from +X), plan bearing (clockwise from +Y / north),
   elevation angle atan2(dz, H) (positive upward), grade dz/H in percent, and the direction angles to the three axes (acos of the unit-vector components).
   Every axis must be in the same unit; the unit selector only labels the result and converts the lengths by exact definitions.
   Works in Node (module.exports) and in the browser (global Dist3D). */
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

  function calc(o) {
    o = o || {};
    var prec = o.precision === undefined || o.precision === null || o.precision === '' ? 4 : Number(o.precision);
    if (!(prec >= 0 && prec <= MAXPREC && Math.floor(prec) === prec)) return { ok: false, error: 'Decimal places must be a whole number from 0 to ' + MAXPREC + '.', field: -1 };
    var uin = o.unitIn === undefined || o.unitIn === '' ? 'none' : String(o.unitIn), uout = o.unitOut === undefined || o.unitOut === '' ? uin : String(o.unitOut);
    if (!UNITS[uin] || !UNITS[uout]) return { ok: false, error: 'Unknown unit.', field: -1 };
    if ((uin === 'none') !== (uout === 'none')) uout = uin;
    var vals = [o.x1, o.y1, o.z1, o.x2, o.y2, o.z2];
    if (vals.every(isBlank)) return { ok: false, empty: true, hint: 'Enter the x, y and z coordinates of two points to find the distance between them.' };
    var v = [];
    for (var i = 0; i < 6; i++) {
      if (isBlank(vals[i])) return { ok: false, error: FIELDS[i] + ' is empty. Enter a number, or 0 (use 0 for z when a point is at the reference level).', field: i };
      var rd = readNum(vals[i], FIELDS[i]);
      if (rd.err) return { ok: false, error: rd.err, field: i };
      v.push(rd.r);
    }
    var p1 = { x: v[0], y: v[1], z: v[2] }, p2 = { x: v[3], y: v[4], z: v[5] };
    var dx = sub(p2.x, p1.x), dy = sub(p2.y, p1.y), dz = sub(p2.z, p1.z), H2 = add(mul(dx, dx), mul(dy, dy)), Q = add(H2, mul(dz, dz));
    var same = sgn(Q) === 0, level = sgn(dz) === 0, plumb = sgn(H2) === 0;
    var D = radOf(Q, prec), Hh = radOf(H2, prec), vz = rat(abs(dz.n), dz.d), Vd = ratDec(vz, prec);
    var warnings = [], notes = [];
    if (!D.full || !Hh.full) warnings.push('The exact form is not fully simplified: the square-free part of the number under the root could not be established for this size of input. The decimals are still exact to the places shown.');
    var conv = null;
    if (uin !== 'none' && uout !== uin) {
      var f = rat(UNITS[uin][0] * UNITS[uout][1], UNITS[uin][1] * UNITS[uout][0]), f2 = mul(f, f);
      conv = { unit: UNITS[uout][2], d: sqrtVal(mul(Q, f2), prec).s, h: sqrtVal(mul(H2, f2), prec).s, v: ratDec(mul(vz, f), prec).s, factor: raw(f) };
    }
    var mid = { x: rat(p1.x.n * p2.x.d + p2.x.n * p1.x.d, 2n * p1.x.d * p2.x.d), y: rat(p1.y.n * p2.y.d + p2.y.n * p1.y.d, 2n * p1.y.d * p2.y.d), z: rat(p1.z.n * p2.z.d + p2.z.n * p1.z.d, 2n * p1.z.d * p2.z.d) };
    /* unit vector components: sign(dc) * sqrt(dc^2 / Q) */
    var unit = null;
    if (!same) unit = [dx, dy, dz].map(function (c) { var t = sqrtVal(div(mul(c, c), Q), prec); return { s: (sgn(c) < 0 && t.s.replace(/[0.]/g, '') !== '' ? '-' : '') + t.s, exactRational: t.rational ? rat(BigInt(sgn(c)) * t.root.n, t.root.d) : null }; });
    var ka = Math.min(prec, MAXANGPREC), plan = null, elev = null, axes = null, grade = null;
    var planDeg = angleOf(dx, dy);
    if (planDeg !== null) { var br = mod360(90 - planDeg); plan = { deg: planDeg, degText: fixed(planDeg, ka), bearing: br, bearingText: fixed(br, ka) }; }
    if (!same) {
      var hf = Math.sqrt(toNum(H2)), zf = toNum(dz), e = plumb ? (sgn(dz) > 0 ? 90 : -90) : level ? 0 : deg(Math.atan2(zf, hf));
      elev = { deg: e, text: fixed(e, ka) };
      var df = Math.sqrt(toNum(Q));
      axes = [dx, dy, dz].map(function (c) { var a = deg(Math.atan2(Math.sqrt(toNum(sub(Q, mul(c, c)))), toNum(c))); return { deg: a, text: fixed(a, ka) }; });
    }
    if (!same && !plumb) { var Gq = div(mul(rat(100n, 1n), mul(rat(100n, 1n), mul(dz, dz))), H2), gt = sqrtVal(Gq, Math.min(prec, 6)); grade = { text: (sgn(dz) < 0 && gt.s.replace(/[0.]/g, '') !== '' ? '-' : '') + gt.s }; }
    /* checks */
    var verify = [], ok = true, chk = function (l, c) { verify.push([l, !!c]); if (!c) ok = false; };
    chk('The exact form squared equals the squared distance', D.ok && Hh.ok);
    chk('Horizontal\u00b2 + vertical\u00b2 = spatial\u00b2 (right-triangle relationship)', raw(add(H2, mul(dz, dz))) === raw(Q));
    var S = BigInt(D.dec.replace('.', '').replace('-', '') || '0'), kk = D.dec.indexOf('.') < 0 ? 0 : D.dec.length - D.dec.indexOf('.') - 1, s10 = pow10(kk);
    chk('The decimal squared is within half a unit of the last place of the squared distance', (S === 0n || (2n * S - 1n) * (2n * S - 1n) * Q.d <= 4n * Q.n * s10 * s10) && 4n * Q.n * s10 * s10 <= (2n * S + 1n) * (2n * S + 1n) * Q.d);
    chk('Swapping the two points gives the same squared distance', raw(Q3(p2, p1)) === raw(Q));
    chk('Moving point 1 to the origin gives the same squared distance', raw(Q3({ x: rat(0n, 1n), y: rat(0n, 1n), z: rat(0n, 1n) }, { x: dx, y: dy, z: dz })) === raw(Q));
    var fx = toNum(dx), fy = toNum(dy), fz = toNum(dz), hy = Math.sqrt(fx * fx + fy * fy + fz * fz);
    if (isFinite(hy) && hy > 0) {
      var dn = Number(sqrtDec(Q.n, Q.d, 9));
      chk('Floating-point \u221a(\u0394x\u00b2 + \u0394y\u00b2 + \u0394z\u00b2) agrees to 8 significant digits', Math.abs(hy - dn) <= 1e-8 * Math.max(1, hy));
      var un = [fx, fy, fz].map(function (c) { return c / hy; });
      chk('The unit vector has length 1 and d \u00d7 unit vector = (\u0394x, \u0394y, \u0394z)', Math.abs(un[0] * un[0] + un[1] * un[1] + un[2] * un[2] - 1) < 1e-12 && Math.abs(unit[0].s * 1 * hy - fx) <= Math.max(1e-6 * hy, hy * Math.pow(10, -prec) * 2) + 1e-300);
      chk('The squared direction cosines add up to 1', Math.abs(axes.reduce(function (s0, a) { return s0 + Math.pow(Math.cos(a.deg * Math.PI / 180), 2); }, 0) - 1) < 1e-12);
    }
    var ax = rat(abs(dx.n), dx.d), ay = rat(abs(dy.n), dy.d), az = vz, man = add(add(ax, ay), az), mx2 = sgn(sub(ax, ay)) >= 0 ? ax : ay; mx2 = sgn(sub(mx2, az)) >= 0 ? mx2 : az;
    chk('Chebyshev max(|\u0394|) \u2264 distance \u2264 Manhattan sum of |\u0394|', sgn(sub(Q, mul(mx2, mx2))) >= 0 && sgn(sub(mul(man, man), Q)) >= 0);
    /* working */
    var steps = [], sq = function (r) { return P(r) + '\u00b2'; };
    steps.push('\u0394x = x\u2082 \u2212 x\u2081 = ' + mn(P(p2.x) + ' \u2212 ' + P(p1.x) + ' = ' + fmt(dx)));
    steps.push('\u0394y = y\u2082 \u2212 y\u2081 = ' + mn(P(p2.y) + ' \u2212 ' + P(p1.y) + ' = ' + fmt(dy)));
    steps.push('\u0394z = z\u2082 \u2212 z\u2081 = ' + mn(P(p2.z) + ' \u2212 ' + P(p1.z) + ' = ' + fmt(dz)));
    var hq = H2.d === 1n ? H2.n.toString() : '(' + fmt(H2) + ')', hrt = '\u221a' + hq;
    steps.push('Horizontal distance H = \u221a(\u0394x\u00b2 + \u0394y\u00b2) = \u221a(' + mn(fmt(mul(dx, dx)) + ' + ' + fmt(mul(dy, dy))) + ') = ' + hrt + (Hh.rational ? ' = ' + Hh.dec : (Hh.exact !== hrt ? ' = ' + Hh.exact : '') + ' \u2248 ' + Hh.dec));
    steps.push('Vertical difference |\u0394z| = ' + Vd.s);
    steps.push('d\u00b2 = \u0394x\u00b2 + \u0394y\u00b2 + \u0394z\u00b2 = ' + mn(sq(dx) + ' + ' + sq(dy) + ' + ' + sq(dz) + ' = ' + fmt(mul(dx, dx)) + ' + ' + fmt(mul(dy, dy)) + ' + ' + fmt(mul(dz, dz)) + ' = ' + fmt(Q)));
    if (same) steps.push('d = \u221a0 = 0, because the two points are the same point.');
    else { var qs = Q.d === 1n ? Q.n.toString() : '(' + fmt(Q) + ')', rt = '\u221a' + qs; steps.push('d = ' + rt + (D.exact !== rt ? ' = ' + D.exact : '') + (D.approx ? ' \u2248 ' : ' = ') + D.dec + (uin === 'none' ? '' : ' ' + UNITS[uin][2]) + (D.rational ? ' (a perfect square, so the distance is exact).' : ' (rounded to ' + prec + ' decimal place' + (prec === 1 ? '' : 's') + ').')); }
    steps.push('Midpoint = ((x\u2081 + x\u2082) / 2, (y\u2081 + y\u2082) / 2, (z\u2081 + z\u2082) / 2) = (' + mn(fmt(mid.x) + ', ' + fmt(mid.y) + ', ' + fmt(mid.z)) + ')');
    if (unit) steps.push('Unit direction vector = (\u0394x, \u0394y, \u0394z) / d = (' + mn(unit.map(function (u) { return u.s; }).join(', ')) + ')');
    if (elev) steps.push('Elevation angle = atan2(\u0394z, H) = ' + mn(elev.text) + '\u00b0' + (plan ? ' above the horizontal; plan bearing ' + plan.bearingText + '\u00b0 clockwise from +Y.' : ' (the line is vertical, so there is no plan direction).'));
    if (same) notes.push('The two points are identical, so every length is 0 and the directions are undefined.');
    else if (plumb) notes.push('Both points have the same x and y: the line is vertical (plumb). The horizontal distance is 0 and the spatial distance equals |\u0394z|.');
    else if (level) notes.push('Both points are at the same z: the line is level. The spatial distance equals the horizontal distance.');
    notes.push('All three axes must use the same length unit. A dataset with x and y in metres and z in millimetres must be converted before the distance is meaningful.');
    var u = uin === 'none' ? '' : ' ' + UNITS[uin][2];
    var cs = function (p) { return '(' + mn(fmt(p.x) + ', ' + fmt(p.y) + ', ' + fmt(p.z)) + ')'; };
    var sentence = 'Distance between ' + cs(p1) + ' and ' + cs(p2) + ' = ' + D.exact + (D.rational ? '' : ' \u2248 ' + D.dec) + u;
    var summary = ['3D distance: ' + cs(p1) + ' to ' + cs(p2), 'Spatial distance d = ' + D.exact + (D.rational ? '' : ' \u2248 ' + D.dec) + u, 'Horizontal distance = ' + Hh.exact + (Hh.rational ? '' : ' \u2248 ' + Hh.dec) + u, 'Vertical difference \u0394z = ' + mn(fmt(dz)) + u, '\u0394x = ' + mn(fmt(dx)) + ', \u0394y = ' + mn(fmt(dy)), 'Midpoint = (' + mn(fmt(mid.x) + ', ' + fmt(mid.y) + ', ' + fmt(mid.z)) + ')', 'Elevation angle = ' + (elev ? mn(elev.text) + '\u00b0' : 'undefined')].join('\n');
    return {
      ok: true, verifyOk: ok, verify: verify, steps: steps, notes: notes, warnings: warnings, sentence: sentence, summary: summary, same: same, level: level, plumb: plumb, places: prec, unitLabel: u.trim(), conv: conv,
      p1: { x: fmt(p1.x), y: fmt(p1.y), z: fmt(p1.z) }, p2: { x: fmt(p2.x), y: fmt(p2.y), z: fmt(p2.z) },
      dx: fmt(dx), dy: fmt(dy), dz: fmt(dz), q: fmt(Q), h2: fmt(H2),
      dist: D, horiz: Hh, vert: { dec: Vd.s, signed: fmt(dz) },
      mid: { x: fmt(mid.x), y: fmt(mid.y), z: fmt(mid.z) },
      unit: unit ? unit.map(function (x) { return x.s; }) : null, unitExact: unit && unit.every(function (x) { return x.exactRational; }) ? unit.map(function (x) { return fmt(x.exactRational); }) : null,
      plan: plan, elev: elev, axes: axes, grade: grade,
      raw: { dx: raw(dx), dy: raw(dy), dz: raw(dz), q: raw(Q), h2: raw(H2), mx: raw(mid.x), my: raw(mid.y), mz: raw(mid.z) },
      plot: { x1: toNum(p1.x), y1: toNum(p1.y), z1: toNum(p1.z), x2: toNum(p2.x), y2: toNum(p2.y), z2: toNum(p2.z), h: Math.sqrt(toNum(H2)), v: toNum(dz), d: Math.sqrt(toNum(Q)) }
    };
  }
  var api = { calc: calc, readNum: readNum, isBlank: isBlank, sqrtParts: sqrtParts, isqrt: isqrt, sqrtDec: sqrtDec, ratDec: ratDec, UNITS: UNITS, MAXPREC: MAXPREC, MAXMANT: MAXMANT, MAXEXP: MAXEXP };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Dist3D = api;
})(typeof window !== 'undefined' ? window : this);
