/* Elecmetric Distance Platform: engine for Mode 08 (Engineering & Surveying Distance).
   Site coordinates (easting E, northing N, height H) in a projected or local grid, in one length unit, read exactly as rationals.
   Four tools, all keeping horizontal, vertical and spatial distance SEPARATE (horizontal = sqrt(dE^2 + dN^2), vertical = dH, spatial = sqrt(H^2 + dH^2)):
     twoPoint   point-to-point survey distance with azimuth (clockwise from grid north), back azimuth, quadrant bearing, slope, midpoint and a grid-to-ground correction
                (ground horizontal distance = grid horizontal distance / combined scale factor, a number you supply);
     layout     equipment layout: nearest neighbour, minimum and maximum separation, average spacing, distance from a reference point, the installation route in
                listed order (horizontal, vertical and spatial totals);
     deviation  as-built minus design coordinates: dE, dN, dH, horizontal and 3D deviation, mean offset, RMS, and a tolerance check;
     geographic conversion between latitude/longitude and WGS84 UTM (Kruger n-series, tools/utm_core.js), grid convergence, point scale factor, and a comparison
                of the UTM grid distance with the WGS84 geodesic distance (grid versus geodesic).
   Lengths are straight-line (not route or road) distances. Units: m, km, ft (international), US survey ft, mi, nmi, plus mm, cm, in, yd. Everything exact is
   computed with BigInt rationals; decimals are correctly rounded. UTM is computed in double precision (nanometre-level, verified in tests/eng_test.js).
   Works in Node (module.exports) and in the browser (global EngDist, after GeoDist and UTMCore). */
(function (root) {
  'use strict';
  var G = typeof module !== 'undefined' && module.exports ? require('./geodist_engine.js') : root.GeoDist, U = typeof module !== 'undefined' && module.exports ? require('./utm_core.js') : root.UTMCore;
  var MAXMANT = 60, MAXEXP = 300, MAXPREC = 12, MAXANGPREC = 10, TRIAL_CAP_SMALL = 1000000, TRIAL_CAP_LARGE = 20000;
  var FIELDS = ['x\u2081', 'y\u2081', 'z\u2081', 'x\u2082', 'y\u2082', 'z\u2082'];
  /* exact length units, metres per unit (all are exact by definition) */
  var UNITS = { usft: [1200n, 3937n, 'US ft'], none: [1n, 1n, ''], mm: [1n, 1000n, 'mm'], cm: [1n, 100n, 'cm'], m: [1n, 1n, 'm'], km: [1000n, 1n, 'km'], in: [127n, 5000n, 'in'], ft: [381n, 1250n, 'ft'], yd: [1143n, 1250n, 'yd'], mi: [201168n, 125n, 'mi'], nmi: [1852n, 1n, 'nmi'] };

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


  var UL = ['m', 'km', 'ft', 'usft', 'mi', 'nmi', 'mm', 'cm', 'in', 'yd'], MAXPTS = 100, WD = 40, FW = 10n ** 40n;
  var NOTE_BEAR = 'Azimuth is measured clockwise from grid north, 0\u00b0 \u2264 azimuth < 360\u00b0. The back azimuth is the azimuth plus 180\u00b0.';
  var NOTE_LEN = 'These are straight-line distances between coordinates. A cable, duct or pipe quantity must use the actual route geometry, not the straight separation between equipment.';
  var sqrtFixed = function (Q) { return isqrt(Q.n * FW * FW / Q.d); };
  function fixedStr(x, k) { var neg = x < 0n, a = neg ? -x : x, q = 10n ** BigInt(WD - k), sc = (a + q / 2n) / q, st = digits(sc, k); return (neg && sc !== 0n ? '-' : '') + st; }
  var cmp = function (a, b) { var d = sub(a, b); return sgn(d); };
  var fxs = function (x, k) { var s = x.toFixed(k); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; };
  function ufac(uin, uout) { return rat(UNITS[uin][0] * UNITS[uout][1], UNITS[uin][1] * UNITS[uout][0]); }
  function unitsOf(o) {
    var uin = o.unit === undefined || o.unit === '' ? 'm' : String(o.unit), uout = o.outUnit === undefined || o.outUnit === '' ? uin : String(o.outUnit);
    if (UL.indexOf(uin) < 0 || UL.indexOf(uout) < 0) return { err: 'Unknown unit.' }; return { uin: uin, uout: uout, f: ufac(uin, uout), label: UNITS[uout][2], inLabel: UNITS[uin][2] };
  }
  function csfOf(t) {
    var s = t === undefined || t === null || String(t).trim() === '' ? '1' : t, r = readNum(s, 'The combined scale factor'); if (r.err) return { err: r.err };
    if (sgn(sub(r.r, rat(1n, 2n))) < 0 || sgn(sub(r.r, rat(3n, 2n))) > 0) return { err: 'The combined scale factor must be between 0.5 and 1.5 (a typical value is 0.9996 to 1.0004).' };
    var dev = sgn(sub(rat(abs(sub(r.r, rat(1n, 1n)).n), sub(r.r, rat(1n, 1n)).d), rat(1n, 500n))) > 0; return { r: r.r, unusual: dev };
  }
  function precOf(o) { var k = o.places === undefined || o.places === null || o.places === '' ? 3 : Number(o.places); return k >= 0 && k <= 12 && Math.floor(k) === k ? k : null; }
  function readCoords(arr, labels, need) {
    var out = [];
    for (var i = 0; i < need; i++) { if (isBlank(arr[i])) return { err: labels[i] + ' is empty.', col: i }; var r = readNum(arr[i], labels[i]); if (r.err) return { err: r.err, col: i }; out.push(r.r); }
    return { v: out };
  }
  var dq = function (r) { return mul(r, r); };
  function dec(Q, f, k) { return sqrtVal(mul(Q, mul(f, f)), k).s; }
  function azOf(dE, dN) { var a = angleOf(dE, dN); return a === null ? null : mod360(90 - a); }
  function dmsTxt(x, k) { var d = Math.floor(x), m = Math.floor((x - d) * 60), s = (x - d - m / 60) * 3600, q = Math.pow(10, k), s2 = Math.round(s * q) / q; if (s2 >= 60) { s2 -= 60; m += 1; } if (m >= 60) { m -= 60; d += 1; } return d + '\u00b0' + (m < 10 ? '0' : '') + m + '\u2032' + (s2 < 10 ? '0' : '') + s2.toFixed(k) + '\u2033'; }
  function quadrant(az) {
    if (az === 0) return 'Due north'; if (az === 90) return 'Due east'; if (az === 180) return 'Due south'; if (az === 270) return 'Due west';
    var ns = (az < 90 || az > 270) ? 'N' : 'S', ew = az < 180 ? 'E' : 'W', ang = az < 90 ? az : az < 180 ? 180 - az : az < 270 ? az - 180 : 360 - az; return ns + ' ' + dmsTxt(ang, 1) + ' ' + ew;
  }
  var cs = function (v) { return '(' + mn(v.join(', ')) + ')'; };
  var AXN = ['E', 'N', 'H'];

  /* ---------- A. two-point survey distance ---------- */
  function twoPoint(o) {
    o = o || {}; var k = precOf(o); if (k === null) return { ok: false, error: 'Decimal places must be a whole number from 0 to 12.', field: -1 };
    var u = unitsOf(o); if (u.err) return { ok: false, error: u.err, field: -1 }; var c = csfOf(o.csf); if (c.err) return { ok: false, error: c.err, field: -2 };
    var a = o.a || [], b = o.b || []; if (a.concat(b).every(isBlank)) return { ok: false, empty: true, hint: 'Enter the easting, northing and height of two points.' };
    var warnings = [], notes = [], hBlank = false;
    var names = ['Easting E\u2081', 'Northing N\u2081', 'Height H\u2081', 'Easting E\u2082', 'Northing N\u2082', 'Height H\u2082'];
    var vals = [a[0], a[1], isBlank(a[2]) ? '0' : a[2], b[0], b[1], isBlank(b[2]) ? '0' : b[2]]; if (isBlank(a[2]) && isBlank(b[2])) hBlank = true; else if (isBlank(a[2]) !== isBlank(b[2])) return { ok: false, error: 'Enter both heights or leave both blank (a plan-only measurement).', field: isBlank(a[2]) ? 2 : 5 };
    var v = []; for (var i = 0; i < 6; i++) { if (isBlank(vals[i])) return { ok: false, error: names[i] + ' is empty.', field: i }; var r = readNum(vals[i], names[i]); if (r.err) return { ok: false, error: r.err, field: i }; v.push(r.r); }
    var A = v.slice(0, 3), B = v.slice(3), dE = sub(B[0], A[0]), dN = sub(B[1], A[1]), dH = sub(B[2], A[2]), H2 = add(dq(dE), dq(dN)), Q = add(H2, dq(dH)), f = u.f, k2 = k;
    var csf2 = dq(c.r), Hg2 = div(H2, csf2), Qg = add(Hg2, dq(dH)), same = sgn(Q) === 0, plumb = sgn(H2) === 0;
    var rH = radOf(H2, k), rS = radOf(Q, k), rHg = radOf(Hg2, k), rSg = radOf(Qg, k);
    if (c.unusual) warnings.push('The combined scale factor is further from 1 than usual (typical values are 0.9996 to 1.0004). Check that it is grid-to-ground and not its inverse.');
    if (hBlank) notes.push('No heights were entered, so the vertical difference is taken as 0 and the spatial distance equals the horizontal distance.');
    var az = plumb ? null : azOf(dE, dN), res = { ok: true, kind: 'two', places: k, units: { coord: u.inLabel, out: u.label }, csf: fmt(c.r), warnings: warnings, notes: notes };
    var out = function (R) { return sqrtVal(mul(R, mul(f, f)), k); };
    res.d = { dE: fmt(dE), dN: fmt(dN), dH: fmt(dH) };
    res.horizontal = { exact: rH.exact, grid: out(H2).s, ground: out(Hg2).s, groundExact: rHg.exact }; res.vertical = { signed: fmt(dH), abs: ratDec(mul(rat(abs(dH.n), dH.d), f), k).s }; res.spatial = { exact: rS.exact, grid: out(Q).s, ground: out(Qg).s, groundExact: rSg.exact };
    res.mid = [0, 1, 2].map(function (i) { return fmt(mul(add(A[i], B[i]), rat(1n, 2n))); });
    res.pts = { a: A.map(fmt), b: B.map(fmt) }; res.same = same; res.plumb = plumb;
    if (az !== null) { var back = mod360(az + 180); res.azimuth = { deg: az, text: fixed(az, Math.min(k + 2, 8)), dms: dmsTxt(az, 1), back: back, backText: fixed(back, Math.min(k + 2, 8)), quadrant: quadrant(az) }; }
    if (!plumb && !same) { var Hf = Math.sqrt(toNum(H2)), zf = toNum(dH), el = sgn(dH) === 0 ? 0 : deg(Math.atan2(zf, Hf)), gr = sqrtVal(div(dq(dH), H2), 6); res.slope = { gradePct: (sgn(dH) < 0 && gr.s.replace(/[0.]/g, '') !== '' ? '-' : '') + sqrtVal(mul(div(dq(dH), H2), rat(10000n, 1n)), Math.min(k, 6)).s, elev: fixed(el, Math.min(k + 2, 8)), elevNum: el, ratio: sgn(dH) === 0 ? null : sqrtVal(div(H2, dq(dH)), Math.min(k, 6)).s }; }
    if (plumb && !same) notes.push('Both points have the same easting and northing: a vertical line. The horizontal distance is 0 and the azimuth is undefined.');
    if (same) notes.push('The two points are identical: every distance is 0.');
    notes.push(NOTE_BEAR); notes.push(NOTE_LEN);
    var verify = [], ok = true, chk = function (l, t) { verify.push([l, !!t]); if (!t) ok = false; };
    chk('Horizontal\u00b2 + vertical\u00b2 = spatial\u00b2 (grid distances, exactly)', raw(add(H2, dq(dH))) === raw(Q)); chk('Ground horizontal\u00b2 + vertical\u00b2 = ground spatial\u00b2 (exactly)', raw(add(Hg2, dq(dH))) === raw(Qg));
    chk('Each exact radical form squared equals its squared distance', rH.ok && rS.ok && rHg.ok && rSg.ok); chk('Swapping the two points gives the same squared distances', raw(add(dq(sub(A[0], B[0])), dq(sub(A[1], B[1])))) === raw(H2));
    chk('The midpoint is the same distance from both points (exactly half the spatial distance, squared: S\u00b2/4)', (function () { var m = [0, 1, 2].map(function (i) { return mul(add(A[i], B[i]), rat(1n, 2n)); }), d1 = [0, 1, 2].reduce(function (s2, i) { return add(s2, dq(sub(m[i], A[i]))); }, rat(0n, 1n)); return raw(d1) === raw(mul(Q, rat(1n, 4n))); })());
    if (raw(c.r) === '1') chk('With a scale factor of 1 the ground distances equal the grid distances', raw(Hg2) === raw(H2));
    if (res.azimuth && !same) { var rev = azOf(sub(A[0], B[0]), sub(A[1], B[1])); chk('The azimuth from point 2 back to point 1 equals the azimuth plus 180\u00b0', Math.abs(((rev - res.azimuth.back + 540) % 360) - 180) < 1e-9); }
    if (res.slope) { var hf2 = Math.sqrt(toNum(H2)), tz = Math.tan(res.slope.elevNum * PI / 180) * hf2; chk('The elevation angle and the height difference agree (tan(angle) \u00d7 horizontal = \u0394H)', Math.abs(tz - toNum(dH)) <= 1e-9 * Math.max(1, Math.abs(toNum(dH)))); }
    res.verify = verify; res.verifyOk = ok; res.summary = reportTwo(res, o); return res;
  }
  var PI = Math.PI;
  function metaLines(o) { var L = []; if (o.project) L.push('Project: ' + o.project); L.push('Reference coordinate system: ' + (o.crs && String(o.crs).trim() ? o.crs : 'not stated (record it before using these results)')); return L; }
  function reportTwo(r, o) {
    var uo = r.units.out, L = ['Engineering distance report: point to point'].concat(metaLines(o || {}));
    L.push('Coordinate unit: ' + r.units.coord + '; lengths shown in ' + uo + '; combined scale factor (grid to ground): ' + r.csf);
    L.push('Point 1 (E, N, H): ' + cs(r.pts.a)); L.push('Point 2 (E, N, H): ' + cs(r.pts.b));
    L.push('Horizontal distance: grid ' + r.horizontal.grid + ' ' + uo + ' (' + r.horizontal.exact + ' ' + r.units.coord + '), ground ' + r.horizontal.ground + ' ' + uo);
    L.push('Vertical difference (H2 \u2212 H1): ' + mn(r.vertical.signed) + ' ' + r.units.coord + ' (absolute ' + r.vertical.abs + ' ' + uo + ')');
    L.push('Spatial distance: grid ' + r.spatial.grid + ' ' + uo + ' (' + r.spatial.exact + ' ' + r.units.coord + '), ground ' + r.spatial.ground + ' ' + uo);
    if (r.azimuth) L.push('Azimuth: ' + r.azimuth.text + '\u00b0 (' + r.azimuth.dms + '), back azimuth ' + r.azimuth.backText + '\u00b0, ' + r.azimuth.quadrant);
    if (r.slope) L.push('Slope: ' + r.slope.gradePct + ' %, elevation angle ' + r.slope.elev + '\u00b0');
    L.push('Midpoint (E, N, H): ' + cs(r.mid)); L.push('Method: exact rational arithmetic; horizontal = \u221a(\u0394E\u00b2 + \u0394N\u00b2), vertical = \u0394H, spatial = \u221a(horizontal\u00b2 + \u0394H\u00b2); ground horizontal = grid horizontal / scale factor.'); L.push(NOTE_BEAR); L.push(NOTE_LEN);
    return L.join('\n').replace(/-(?=\d)/g, '\u2212');
  }

  /* ---------- B. equipment layout ---------- */
  function layout(o) {
    o = o || {}; var k = precOf(o); if (k === null) return { ok: false, error: 'Decimal places must be a whole number from 0 to 12.' }; var u = unitsOf(o); if (u.err) return { ok: false, error: u.err }; var c = csfOf(o.csf); if (c.err) return { ok: false, error: c.err };
    var is3 = !!o.use3d, basis = o.basis === 'spatial' && is3 ? 'spatial' : 'horizontal', rows = (o.points || []).filter(function (p) { return !p.c.every(isBlank); });
    if (rows.length === 0) return { ok: false, empty: true, hint: 'Enter the coordinates of at least two equipment points.' };
    if ((o.points || []).length > MAXPTS) return { ok: false, error: 'This tool holds up to ' + MAXPTS + ' points.' };
    var need = is3 ? 3 : 2, P = [], nm = [], pts = o.points;
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i]; if (p.c.every(isBlank)) return { ok: false, error: 'Point ' + (i + 1) + ' is empty. Fill it in or remove the row.', row: i };
      var rc = readCoords(p.c, AXN.slice(0, need).map(function (a) { return 'Point ' + (i + 1) + ' ' + (a === 'E' ? 'easting' : a === 'N' ? 'northing' : 'height'); }), need); if (rc.err) return { ok: false, error: rc.err, row: i, col: rc.col };
      P.push(rc.v); nm.push(String(p.name || '').trim() || String(i + 1));
    }
    var n = P.length; if (n < 2) return { ok: false, error: 'Enter at least two points.', few: true, row: -1 };
    var ref = null; if (o.ref && !o.ref.c.every(isBlank)) { var rr = readCoords(o.ref.c, AXN.slice(0, need).map(function (a) { return 'The reference ' + (a === 'E' ? 'easting' : a === 'N' ? 'northing' : 'height'); }), need); if (rr.err) return { ok: false, error: rr.err, refCol: rr.col }; ref = { v: rr.v, name: String(o.ref.name || '').trim() || 'Reference' }; }
    var f2 = dq(u.f), csf2 = dq(c.r);
    var H2 = function (a, b) { return add(dq(sub(b[0], a[0])), dq(sub(b[1], a[1]))); }, V = function (a, b) { return is3 ? sub(b[2], a[2]) : rat(0n, 1n); };
    var QH = function (a, b) { return div(H2(a, b), csf2); }, QB = function (a, b) { var q = QH(a, b); return basis === 'spatial' ? add(q, dq(V(a, b))) : q; };
    var show = function (Qv) { return fixedStr(sqrtFixed(mul(Qv, f2)), k); }, num = function (Qv) { return sqrtFixed(mul(Qv, f2)); };
    var nn = [], minQ = null, maxQ = null, minPair = null, maxPair = null, sumPair = 0n, npairs = 0, sumNN = 0n, matrix = null, i2, j2;
    for (i2 = 0; i2 < n; i2++) { var best = null, bj = -1; for (j2 = 0; j2 < n; j2++) { if (j2 === i2) continue; var Qv = QB(P[i2], P[j2]); if (best === null || cmp(Qv, best) < 0) { best = Qv; bj = j2; } if (j2 > i2) { sumPair += num(Qv); npairs++; if (minQ === null || cmp(Qv, minQ) < 0) { minQ = Qv; minPair = [i2, j2]; } if (maxQ === null || cmp(Qv, maxQ) > 0) { maxQ = Qv; maxPair = [i2, j2]; } } } nn.push({ i: i2, name: nm[i2], to: nm[bj], toIdx: bj, Q: best, d: show(best) }); sumNN += num(best); }
    if (n <= 25) { matrix = []; for (i2 = 0; i2 < n; i2++) { matrix.push([]); for (j2 = 0; j2 < n; j2++) matrix[i2].push(i2 === j2 ? '0' : show(QB(P[i2], P[j2]))); } }
    /* installation route in listed order */
    var segs = [], totH = 0n, totV = rat(0n, 1n), totS = 0n, totB = 0n, cum = 0n, minS = null, maxS = null, sumSeg = 0n;
    for (i2 = 0; i2 + 1 < n; i2++) { var qh = QH(P[i2], P[i2 + 1]), vv = V(P[i2], P[i2 + 1]), qs = add(qh, dq(vv)), qb = basis === 'spatial' ? qs : qh; totH += num(qh); totV = add(totV, rat(abs(vv.n), vv.d)); totS += num(qs); totB += num(qb); cum += num(qb); sumSeg += num(qb); if (minS === null || cmp(qb, minS) < 0) minS = qb; if (maxS === null || cmp(qb, maxS) > 0) maxS = qb; segs.push({ i: i2 + 1, from: nm[i2], to: nm[i2 + 1], len: show(qb), horizontal: show(qh), vertical: ratDec(mul(rat(abs(vv.n), vv.d), u.f), k).s, spatial: show(qs), cum: fixedStr(cum, k) }); }
    var refRows = null, refNear = null; if (ref) { refRows = P.map(function (p, i3) { var Qv = QB(ref.v, p); return { name: nm[i3], d: show(Qv), Q: Qv, dE: fmt(sub(p[0], ref.v[0])), dN: fmt(sub(p[1], ref.v[1])), dH: is3 ? fmt(sub(p[2], ref.v[2])) : null }; }); refNear = refRows.reduce(function (b2, r2) { return b2 === null || cmp(r2.Q, b2.Q) < 0 ? r2 : b2; }, null); }
    var res = { ok: true, kind: 'layout', n: n, places: k, basis: basis, use3d: is3, csf: fmt(c.r), units: { coord: u.inLabel, out: u.label }, names: nm, pts: P.map(function (p) { return p.map(fmt); }), warnings: [], notes: [] };
    if (c.unusual) res.warnings.push('The combined scale factor is further from 1 than usual (typical values are 0.9996 to 1.0004).');
    res.nn = nn.map(function (x) { return { name: x.name, to: x.to, d: x.d }; }); res.minSep = { d: show(minQ), a: nm[minPair[0]], b: nm[minPair[1]] }; res.maxSep = { d: show(maxQ), a: nm[maxPair[0]], b: nm[maxPair[1]] };
    res.meanPair = fixedStr(sumPair / BigInt(npairs), k); res.meanNN = fixedStr(sumNN / BigInt(n), k); res.pairs = npairs; res.matrix = matrix;
    res.route = { segs: segs, total: fixedStr(totB, k), totalHorizontal: fixedStr(totH, k), totalVertical: fixedStr(ratFixedLocal(totV) * u.f.n / u.f.d, k), totalSpatial: fixedStr(totS, k), minSeg: show(minS), maxSeg: show(maxS), meanSeg: fixedStr(sumSeg / BigInt(segs.length), k) };
    if (ref) res.ref = { name: ref.name, rows: refRows.map(function (r4) { return { name: r4.name, d: r4.d, dE: r4.dE, dN: r4.dN, dH: r4.dH }; }), nearest: { name: refNear.name, d: refNear.d } };
    res.notes.push('Distances are ' + (basis === 'spatial' ? 'spatial (3D, ground-corrected horizontal plus height)' : 'horizontal plan distances' + (is3 ? ' (heights are listed separately in the route table)' : '')) + ' in ' + u.label + '.'); res.notes.push(NOTE_LEN);
    var verify = [], ok = true, chk = function (l, t) { verify.push([l, !!t]); if (!t) ok = false; };
    var allNN = nn.reduce(function (b2, x) { return b2 === null || cmp(x.Q, b2) < 0 ? x.Q : b2; }, null);
    chk('The minimum separation equals the smallest nearest-neighbour distance (exactly)', raw(allNN) === raw(minQ));
    chk('Minimum \u2264 mean nearest-neighbour \u2264 mean of all pairs \u2264 maximum', sumNN * BigInt(npairs) <= sumPair * BigInt(n) * 1n + BigInt(n * npairs) && sumPair <= num(maxQ) * BigInt(npairs) && num(minQ) * BigInt(n) <= sumNN + BigInt(n));
    var revTot = 0n; for (i2 = n - 1; i2 > 0; i2--) { var qh2 = QH(P[i2], P[i2 - 1]), qs2 = add(qh2, dq(V(P[i2], P[i2 - 1]))); revTot += num(basis === 'spatial' ? qs2 : qh2); } chk('Reversing the route gives the same total length', revTot === totB);
    chk('The running total at the last point equals the total route length', fixedStr(cum, k) === res.route.total);
    chk('Horizontal total \u2264 spatial total \u2264 horizontal total + vertical total', totH <= totS + BigInt(n) && totS <= totH + ratFixedLocal(totV) * u.f.n / u.f.d + BigInt(n) * 100n);
    var nnOK = true; for (i2 = 0; i2 < n; i2++) { for (j2 = 0; j2 < n; j2++) if (j2 !== i2 && cmp(QB(P[i2], P[j2]), nn[i2].Q) < 0) nnOK = false; } chk('No other point is closer than the reported nearest neighbour of any point', nnOK);
    res.verify = verify; res.verifyOk = ok; res.summary = reportLayout(res, o); return res;
  }
  function ratFixedLocal(r) { return r.n * FW / r.d; }
  function reportLayout(r, o) {
    var uo = r.units.out, L = ['Engineering distance report: equipment layout'].concat(metaLines(o || {})); L.push('Coordinate unit: ' + r.units.coord + '; lengths in ' + uo + '; scale factor ' + r.csf + '; distances are ' + r.basis + '; ' + r.n + ' points');
    r.names.forEach(function (nme, i) { L.push('Point ' + nme + ': ' + cs(r.pts[i])); });
    L.push('Minimum separation: ' + r.minSep.d + ' ' + uo + ' (' + r.minSep.a + ' to ' + r.minSep.b + ')'); L.push('Maximum separation: ' + r.maxSep.d + ' ' + uo + ' (' + r.maxSep.a + ' to ' + r.maxSep.b + ')');
    L.push('Average nearest-neighbour distance: ' + r.meanNN + ' ' + uo); L.push('Average of all pair distances: ' + r.meanPair + ' ' + uo + ' (' + r.pairs + ' pairs)'); L.push('Average spacing along the listed order: ' + r.route.meanSeg + ' ' + uo + ' (minimum ' + r.route.minSeg + ', maximum ' + r.route.maxSeg + ')');
    r.route.segs.forEach(function (s) { L.push('Segment ' + s.from + ' to ' + s.to + ': ' + s.len + ' ' + uo + ' (horizontal ' + s.horizontal + ', vertical ' + s.vertical + ', spatial ' + s.spatial + '), running total ' + s.cum); });
    L.push('Total installation route (listed order): ' + r.route.total + ' ' + uo + (r.use3d ? '; horizontal ' + r.route.totalHorizontal + ', vertical ' + r.route.totalVertical + ', spatial ' + r.route.totalSpatial : ''));
    if (r.ref) L.push('Nearest to reference ' + r.ref.name + ': ' + r.ref.nearest.name + ' at ' + r.ref.nearest.d + ' ' + uo);
    L.push('Method: exact rational arithmetic with correctly rounded decimals; ground horizontal = grid horizontal / scale factor.'); L.push(NOTE_LEN); return L.join('\n').replace(/-(?=\d)/g, '\u2212');
  }

  /* ---------- C. deviation from design ---------- */
  function deviation(o) {
    o = o || {}; var k = precOf(o); if (k === null) return { ok: false, error: 'Decimal places must be a whole number from 0 to 12.' }; var u = unitsOf(o); if (u.err) return { ok: false, error: u.err };
    var rowsIn = (o.rows || []), nonEmpty = rowsIn.filter(function (r) { return !r.d.concat(r.b).every(isBlank); }); if (nonEmpty.length === 0) return { ok: false, empty: true, hint: 'Enter design and as-built coordinates for at least one point.' };
    if (rowsIn.length > MAXPTS) return { ok: false, error: 'This tool holds up to ' + MAXPTS + ' points.' };
    var tolH = null, tolV = null; if (!isBlank(o.tolH)) { var th = readNum(o.tolH, 'The horizontal tolerance'); if (th.err) return { ok: false, error: th.err, field: 'tolH' }; if (sgn(th.r) < 0) return { ok: false, error: 'The horizontal tolerance cannot be negative.', field: 'tolH' }; tolH = th.r; } if (!isBlank(o.tolV)) { var tv = readNum(o.tolV, 'The vertical tolerance'); if (tv.err) return { ok: false, error: tv.err, field: 'tolV' }; if (sgn(tv.r) < 0) return { ok: false, error: 'The vertical tolerance cannot be negative.', field: 'tolV' }; tolV = tv.r; }
    var lab = ['design easting', 'design northing', 'design height', 'as-built easting', 'as-built northing', 'as-built height'], R = [], n = rowsIn.length, f = u.f, f2 = dq(f), is3 = !!o.use3d;
    for (var i = 0; i < n; i++) { var r = rowsIn[i], c = r.d.slice(0, is3 ? 3 : 2).concat(r.b.slice(0, is3 ? 3 : 2)); if (c.every(isBlank)) return { ok: false, error: 'Point ' + (i + 1) + ' is empty. Fill it in or remove the row.', row: i };
      var vals = []; for (var j = 0; j < c.length; j++) { var idx = j < c.length / 2 ? j : j - c.length / 2 + 3 * 0, nameIdx = j < c.length / 2 ? j : (is3 ? 3 : 2) + (j - c.length / 2) - (is3 ? 0 : 0); var lb = 'Point ' + (i + 1) + ' ' + (j < c.length / 2 ? 'design ' : 'as-built ') + ['easting', 'northing', 'height'][j % (c.length / 2)]; if (isBlank(c[j])) return { ok: false, error: lb + ' is empty.', row: i, col: j }; var rd = readNum(c[j], lb); if (rd.err) return { ok: false, error: rd.err, row: i, col: j }; vals.push(rd.r); }
      var h = vals.length / 2; R.push({ name: String(r.name || '').trim() || String(i + 1), d: vals.slice(0, h), b: vals.slice(h) }); }
    var rowsOut = [], sumDE = rat(0n, 1n), sumDN = rat(0n, 1n), sumDH = rat(0n, 1n), sumH2 = rat(0n, 1n), sumV2 = rat(0n, 1n), sumHf = 0n, maxH = null, maxV = null, out = 0, anyTol = tolH !== null || tolV !== null;
    R.forEach(function (r, i2) {
      var dE = sub(r.b[0], r.d[0]), dN = sub(r.b[1], r.d[1]), dH = is3 ? sub(r.b[2], r.d[2]) : rat(0n, 1n), H2 = add(dq(dE), dq(dN)), S2 = add(H2, dq(dH)), hr = radOf(H2, k), az = sgn(H2) === 0 ? null : azOf(dE, dN), pass = true;
      if (tolH !== null && cmp(H2, dq(tolH)) > 0) pass = false; if (tolV !== null && is3 && cmp(dq(dH), dq(tolV)) > 0) pass = false; if (!pass) out++;
      sumDE = add(sumDE, dE); sumDN = add(sumDN, dN); sumDH = add(sumDH, dH); sumH2 = add(sumH2, H2); sumV2 = add(sumV2, dq(dH)); sumHf += sqrtFixed(mul(H2, f2)); if (maxH === null || cmp(H2, maxH.H2) > 0) maxH = { i: i2, H2: H2 }; if (maxV === null || cmp(dq(dH), maxV.V2) > 0) maxV = { i: i2, V2: dq(dH) };
      rowsOut.push({ name: r.name, design: r.d.map(fmt), built: r.b.map(fmt), dE: fmt(dE), dN: fmt(dN), dH: is3 ? fmt(dH) : null, dEout: ratDec(mul(dE, f), k).s, dNout: ratDec(mul(dN, f), k).s, dHout: is3 ? ratDec(mul(dH, f), k).s : null, horizontal: sqrtVal(mul(H2, f2), k).s, horizontalExact: hr.exact, spatial: is3 ? sqrtVal(mul(S2, f2), k).s : null, azimuth: az === null ? null : fixed(az, Math.min(k + 2, 8)), pass: anyTol ? pass : null, H2: H2 });
    });
    var nB = BigInt(n), nR = rat(nB, 1n), rmsH = radOf(div(sumH2, nR), k), rmsV = radOf(div(sumV2, nR), k), meanDE = div(sumDE, nR), meanDN = div(sumDN, nR), meanDH = div(sumDH, nR);
    var res = { ok: true, kind: 'deviation', n: n, places: k, use3d: is3, units: { coord: u.inLabel, out: u.label }, rows: rowsOut.map(function (x) { var y = {}; for (var kk in x) if (kk !== 'H2') y[kk] = x[kk]; return y; }), warnings: [], notes: [] };
    res.stats = { maxHorizontal: { name: R[maxH.i].name, d: sqrtVal(mul(maxH.H2, f2), k).s }, meanHorizontal: fixedStr(sumHf / nB, k), rmsHorizontal: sqrtVal(mul(div(sumH2, nR), f2), k).s, rmsHorizontalExact: rmsH.exact, meanDE: ratDec(mul(meanDE, f), k).s, meanDN: ratDec(mul(meanDN, f), k).s, tolH: tolH === null ? null : fmt(tolH), tolV: tolV === null ? null : fmt(tolV), outside: anyTol ? out : null };
    if (is3) res.stats.vertical = { maxAbs: { name: R[maxV.i].name, d: sqrtVal(mul(maxV.V2, f2), k).s }, rms: sqrtVal(mul(div(sumV2, nR), f2), k).s, meanDH: ratDec(mul(meanDH, f), k).s };
    var shiftH2 = add(dq(meanDE), dq(meanDN)); res.stats.meanOffset = sqrtVal(mul(shiftH2, f2), k).s; res.stats.meanOffsetAz = sgn(shiftH2) === 0 ? null : fixed(azOf(meanDE, meanDN), Math.min(k + 2, 8));
    res.notes.push('Deviation = as-built minus design on each axis. The azimuth is the direction from the design position to the as-built position, clockwise from grid north.'); res.notes.push('The mean offset is the average shift of all points; a large mean offset with a small scatter points to a systematic error (datum, setting-out or benchmark), not random placement error.');
    if (!anyTol) res.notes.push('No tolerance was entered, so no pass or fail is shown.'); res.notes.push('Tolerances are yours to set from the project specification or the applicable standard; this tool only applies the values you enter.');
    var verify = [], ok = true, chk = function (l, t) { verify.push([l, !!t]); if (!t) ok = false; };
    chk('The mean of the horizontal deviations is no larger than the RMS horizontal deviation', sumHf * 1n <= nB * sqrtFixed(mul(div(sumH2, nR), f2)) + nB * 10n);
    chk('The RMS horizontal deviation is no larger than the largest horizontal deviation', cmp(div(sumH2, nR), maxH.H2) <= 0);
    chk('RMS\u00b2 \u00d7 n equals the sum of the squared horizontal deviations (exactly)', raw(mul(div(sumH2, nR), nR)) === raw(sumH2));
    chk('The mean offset is no larger than the mean horizontal deviation', sqrtFixed(mul(shiftH2, f2)) <= sumHf / nB + 10n);
    var sumDeSum = rowsOut.reduce(function (s2, r3) { return add(s2, readNum(r3.dE, 'x').r); }, rat(0n, 1n)); chk('The sum of the individual \u0394E values equals n \u00d7 the mean \u0394E (exactly)', raw(sumDeSum) === raw(sumDE));
    if (anyTol) chk('The number of points outside tolerance matches the pass and fail flags', rowsOut.filter(function (r4) { return r4.pass === false; }).length === out);
    res.verify = verify; res.verifyOk = ok; res.summary = reportDev(res, o); return res;
  }
  function reportDev(r, o) {
    var uo = r.units.out, L = ['Engineering distance report: deviation from design'].concat(metaLines(o || {})); L.push('Coordinate unit: ' + r.units.coord + '; deviations in ' + uo + '; ' + r.n + ' points' + (r.stats.tolH !== null ? '; horizontal tolerance ' + r.stats.tolH : '') + (r.stats.tolV !== null ? '; vertical tolerance ' + r.stats.tolV : ''));
    r.rows.forEach(function (x) { L.push(x.name + ': design ' + cs(x.design) + ', as-built ' + cs(x.built) + ', dE ' + x.dEout + ', dN ' + x.dNout + (x.dHout !== null ? ', dH ' + x.dHout : '') + ', horizontal ' + x.horizontal + (x.spatial ? ', spatial ' + x.spatial : '') + (x.azimuth ? ' at azimuth ' + x.azimuth + '\u00b0' : '') + (x.pass === null ? '' : x.pass ? ' PASS' : ' FAIL')); });
    L.push('Largest horizontal deviation: ' + r.stats.maxHorizontal.d + ' ' + uo + ' (' + r.stats.maxHorizontal.name + '); mean ' + r.stats.meanHorizontal + '; RMS ' + r.stats.rmsHorizontal + ' ' + uo); L.push('Mean offset: dE ' + r.stats.meanDE + ', dN ' + r.stats.meanDN + (r.stats.meanOffsetAz ? ' (' + r.stats.meanOffset + ' ' + uo + ' at azimuth ' + r.stats.meanOffsetAz + '\u00b0)' : ''));
    if (r.stats.outside !== null) L.push('Points outside tolerance: ' + r.stats.outside + ' of ' + r.n); L.push('Method: deviation = as-built minus design; horizontal = \u221a(dE\u00b2 + dN\u00b2) exactly; RMS = \u221a(mean of squared deviations).'); return L.join('\n').replace(/-(?=\d)/g, '\u2212');
  }

  /* ---------- D. geographic <-> UTM and grid versus geodesic ---------- */
  var BANDS = 'CDEFGHJKLMNPQRSTUVWX';
  function zoneOf(lat, lon) {
    var z = Math.floor((lon + 180) / 6) + 1; if (z > 60) z = 60; if (z < 1) z = 1;
    if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) z = 32;
    if (lat >= 72 && lat < 84) { if (lon >= 0 && lon < 9) z = 31; else if (lon >= 9 && lon < 21) z = 33; else if (lon >= 21 && lon < 33) z = 35; else if (lon >= 33 && lon < 42) z = 37; }
    return z;
  }
  var bandOf = function (lat) { return BANDS[Math.min(19, Math.max(0, Math.floor((lat + 80) / 8)))]; };
  var cmOf = function (z) { return -183 + 6 * z; };
  function geoToUTM(lat, lon, zoneOverride) {
    if (!(lat >= -80 && lat <= 84)) return { err: 'UTM is defined from latitude \u221280\u00b0 to 84\u00b0. Outside that range use the polar stereographic (UPS) system, which this tool does not provide.' };
    var z = zoneOverride ? Number(zoneOverride) : zoneOf(lat, lon); if (!(z >= 1 && z <= 60 && Math.floor(z) === z)) return { err: 'The UTM zone must be a whole number from 1 to 60.' };
    var lon0 = cmOf(z), f = U.forward(lat, lon, lon0), south = lat < 0, E = f.x + U.FE, N = f.y + (south ? 1e7 : 0), dl = G.wrap180(lon - lon0);
    return { zone: z, hemi: south ? 'S' : 'N', band: bandOf(lat), E: E, N: N, gamma: f.gamma, k: f.k, lon0: lon0, offsetFromCM: dl, outsideZone: Math.abs(dl) > 3.0001 };
  }
  function utmToGeo(zone, hemi, E, N) {
    var z = Number(zone); if (!(z >= 1 && z <= 60 && Math.floor(z) === z)) return { err: 'The UTM zone must be a whole number from 1 to 60.' }; if (hemi !== 'N' && hemi !== 'S') return { err: 'Choose the northern (N) or southern (S) hemisphere.' };
    if (!(E >= 0 && E <= 1000000)) return { err: 'The easting must be between 0 and 1,000,000 m (the usual range is 166,000 to 834,000 m).' }; if (!(N >= 0 && N <= 10000000)) return { err: 'The northing must be between 0 and 10,000,000 m.' };
    var lon0 = cmOf(z), g = U.inverse(E - U.FE, N - (hemi === 'S' ? 1e7 : 0), lon0), f = U.forward(g.lat, g.lon, lon0); if (!(g.lat >= -80.5 && g.lat <= 84.5)) return { err: 'These coordinates fall outside the latitude range of UTM (\u221280\u00b0 to 84\u00b0).' };
    return { lat: g.lat, lon: G.wrap180(g.lon), zone: z, hemi: hemi, band: bandOf(g.lat), gamma: f.gamma, k: f.k, lon0: lon0, outsideZone: Math.abs(G.wrap180(g.lon - lon0)) > 3.0001 };
  }
  function gridVsGeodesic(lat1, lon1, lat2, lon2, zoneOverride) {
    var a = geoToUTM(lat1, lon1, zoneOverride); if (a.err) return { err: a.err }; var b = geoToUTM(lat2, lon2, a.zone); if (b.err) return { err: b.err };
    var shiftN = (a.hemi === 'S') !== (b.hemi === 'S') ? (a.hemi === 'S' ? -1e7 : 1e7) : 0, dE = b.E - a.E, dN = b.N - a.N + (b.hemi === 'S' && a.hemi === 'N' ? 0 : 0);
    var nb = b.N - (b.hemi === 'S' && a.hemi === 'N' ? 1e7 : 0) + (b.hemi === 'N' && a.hemi === 'S' ? 1e7 : 0); dN = nb - a.N;
    var grid = Math.hypot(dE, dN), geo = G.inverse(lat1, lon1, lat2, lon2), s = geo.s12, warn = [];
    if (a.outsideZone || b.outsideZone) warn.push('A point is more than 3\u00b0 from the central meridian of zone ' + a.zone + ': it lies outside the normal zone, so the grid scale error is larger.');
    var azg = grid > 0 ? mod360(90 - Math.atan2(dN, dE) * 180 / PI) : null;
    return { zone: a.zone, hemi: a.hemi, a: a, b: b, grid: grid, geodesic: s, diff: grid - s, ratio: s > 0 ? grid / s : null, ppm: s > 0 ? (grid / s - 1) * 1e6 : null, gridAzimuth: azg, trueAzimuth: geo.azi1, warnings: warn };
  }
  function convertLength(value, from, to, k) {
    var r = readNum(value, 'The value'); if (r.err) return { err: r.err }; if (UL.indexOf(from) < 0 || UL.indexOf(to) < 0) return { err: 'Unknown unit.' }; var f = ufac(from, to), res = mul(r.r, f); return { value: ratDec(res, k === undefined ? 6 : k).s, exact: fmt(res), factor: raw(f) };
  }
  function csvLayoutRoute(r) { var h = ['segment', 'from', 'to', 'length_' + r.units.out, 'horizontal_' + r.units.out, 'vertical_' + r.units.out, 'spatial_' + r.units.out, 'running_total_' + r.units.out]; return [h.join(',')].concat(r.route.segs.map(function (s) { return [s.i, s.from, s.to, s.len, s.horizontal, s.vertical, s.spatial, s.cum].join(','); })).join('\n') + '\n'; }
  function csvDeviation(r) { var h = ['point', 'design_E', 'design_N'].concat(r.use3d ? ['design_H'] : [], ['built_E', 'built_N'], r.use3d ? ['built_H'] : [], ['dE_' + r.units.out, 'dN_' + r.units.out], r.use3d ? ['dH_' + r.units.out] : [], ['horizontal_' + r.units.out], r.use3d ? ['spatial_' + r.units.out] : [], ['azimuth_deg', 'tolerance']); return [h.join(',')].concat(r.rows.map(function (x) { return [x.name].concat(x.design, x.built, [x.dEout, x.dNout], r.use3d ? [x.dHout] : [], [x.horizontal], r.use3d ? [x.spatial] : [], [x.azimuth === null ? '' : x.azimuth, x.pass === null ? '' : x.pass ? 'PASS' : 'FAIL']).map(function (c2) { return /[",\n]/.test(String(c2)) ? '"' + String(c2).replace(/"/g, '""') + '"' : c2; }).join(','); })).join('\n') + '\n'; }
  var api = { twoPoint: twoPoint, layout: layout, deviation: deviation, geoToUTM: geoToUTM, utmToGeo: utmToGeo, gridVsGeodesic: gridVsGeodesic, zoneOf: zoneOf, bandOf: bandOf, convertLength: convertLength, csvLayoutRoute: csvLayoutRoute, csvDeviation: csvDeviation, readNum: readNum, isBlank: isBlank, UL: UL, UNITS: UNITS, MAXPTS: MAXPTS, NOTE_LEN: NOTE_LEN, NOTE_BEAR: NOTE_BEAR, parseAngle: G.parseAngle };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EngDist = api;
})(typeof window !== 'undefined' ? window : this);
