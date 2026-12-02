/* Elecmetric Distance Platform: engine for Mode 07 (Polyline & Route Distance).
   D_total = sum over i of d(P_i, P_i+1) for a route through any practical number of waypoints (up to 500 here).
   Three kinds of route:
     plane2  site or projected (x, y) coordinates: every coordinate is read exactly as a rational number, each segment is an exact radical, the total is an exact sum of
             like radicals (for example 7 + 3√2) and its decimal is correct to the places shown (40-digit fixed-point sums);
     plane3  the same in (x, y, z), with the horizontal total, the vertical total and the net elevation change as well;
     geo     latitude and longitude: each segment is the WGS84 ellipsoidal geodesic (Mode 03 engine) or a great circle on a chosen sphere.
   Reported: each segment length, the running total along the route (chainage), the total route length, the direct distance from the first to the last point,
   the additional route distance, the route-to-direct ratio, and an optional allowance (percentage and fixed amount, for slack, bends or terminations).
   Segment lengths are straight-line (or geodesic) legs between the waypoints you enter. This is NOT a road-network, navigation or driving distance.
   Works in Node (module.exports) and in the browser (global RouteDist, after GeoDist). */
(function (root) {
  'use strict';
  var G = typeof module !== 'undefined' && module.exports ? require('./geodist_engine.js') : root.GeoDist;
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


  var MAXPTS = 500, WD = 40, FW = 10n ** 40n, MSG = 'Route length is the sum of straight (or geodesic) segments between your waypoints. It is not a road-network, navigation or driving distance.';
  var sqrtFixed = function (Q) { return isqrt(Q.n * FW * FW / Q.d); };
  function fixedStr(x, k) { var neg = x < 0n, a = neg ? -x : x, q = 10n ** BigInt(WD - k), sc = (a + q / 2n) / q, st = digits(sc, k); return (neg && sc !== 0n ? '-' : '') + st; }
  function ratFixed(r) { return r.n * FW / r.d; }
  var fxs = function (x, k) { var s = x.toFixed(k); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; };
  /* total as a sum of like radicals: rational part + sum c_b * sqrt(b) */
  function radSum(list) {
    var map = {}, order = [];
    list.forEach(function (d) { var key = d.b.toString(); if (!map[key]) { map[key] = rat(0n, 1n); order.push(d.b); } map[key] = add(map[key], rat(d.a, d.q)); });
    order.sort(function (x, y) { return x < y ? -1 : x > y ? 1 : 0; });
    var rational = map['1'] || rat(0n, 1n), parts = [], onlyRational = order.every(function (b) { return b === 1n; });
    order.forEach(function (b) { if (b === 1n) return; var c = map[b.toString()]; if (sgn(c) === 0) return; var t = (c.d === 1n ? (c.n === 1n ? '' : c.n.toString()) : '(' + raw(c) + ')') + '\u221a' + b; parts.push(t); });
    var txt = ''; if (sgn(rational) !== 0 || parts.length === 0) txt = fmt(rational); if (parts.length) txt += (txt ? ' + ' : '') + parts.join(' + ');
    return { text: txt, rational: rational, onlyRational: onlyRational || parts.length === 0 };
  }
  function toks(line, mode) {
    var l = line.trim(); if (l === '') return null;
    if (l.indexOf('\t') >= 0) return l.split('\t').map(function (x) { return x.trim(); });
    if (/[,;]/.test(l)) return l.split(/[,;]/).map(function (x) { return x.trim(); });
    return mode === 'geo' ? l.split(/\s{2,}/).map(function (x) { return x.trim(); }) : l.split(/\s+/);
  }
  /* paste or CSV text -> waypoints. A leading non-numeric field is taken as a label; a non-numeric first line is a header and is skipped. */
  function parsePoints(text, mode) {
    var dim = mode === 'plane3' ? 3 : 2, lines = String(text || '').split(/\r?\n/), pts = [], errs = [], skipped = null, isNum = function (t) { return mode === 'geo' ? !G.parseAngle(t, 'lat', 'x').err && !G.parseAngle(t, 'lat', 'x').empty : !readNum(t, 'x').err; };
    for (var i = 0; i < lines.length; i++) {
      var t = toks(lines[i], mode); if (t === null) continue;
      var label = '';
      if (t.length === dim + 1) { label = t[0]; t = t.slice(1); }
      else if (t.length > dim + 1 && !isNum(t[0])) { label = t[0]; t = t.slice(1, dim + 1); }
      if (t.length !== dim) { if (pts.length === 0 && skipped === null && t.every(function (x) { return !isNum(x); })) { skipped = lines[i]; continue; } errs.push('Line ' + (i + 1) + ' has ' + t.length + ' coordinate' + (t.length === 1 ? '' : 's') + ', expected ' + dim + '.'); continue; }
      if (pts.length === 0 && skipped === null && t.every(function (x) { return !isNum(x); })) { skipped = lines[i]; continue; }
      if (pts.length >= MAXPTS) { errs.push('Only the first ' + MAXPTS + ' points are kept.'); break; }
      pts.push({ label: label, c: t });
    }
    return { points: pts, errors: errs, header: skipped };
  }
  var UL = function (u) { return u === 'none' ? '' : ' ' + UNITS[u][2]; };
  function calc(o) {
    o = o || {};
    var mode = o.mode === 'plane3' ? 'plane3' : o.mode === 'geo' ? 'geo' : 'plane2', dim = mode === 'plane3' ? 3 : 2, k = o.places === undefined || o.places === null || o.places === '' ? 3 : Number(o.places);
    if (!(k >= 0 && k <= 12 && Math.floor(k) === k)) return { ok: false, error: 'Decimal places must be a whole number from 0 to 12.', field: -1 };
    var pts = o.points || [], rows = pts.filter(function (p) { return !p.c.every(isBlank); });
    if (rows.length === 0) return { ok: false, empty: true, hint: 'Add at least two waypoints to measure a route.' };
    if (pts.length > MAXPTS) return { ok: false, error: 'This calculator holds up to ' + MAXPTS + ' waypoints.', field: -1 };
    var pctR = readNum(o.allowancePct === undefined || String(o.allowancePct).trim() === '' ? '0' : o.allowancePct, 'The allowance percentage'), fixR = readNum(o.allowanceFixed === undefined || String(o.allowanceFixed).trim() === '' ? '0' : o.allowanceFixed, 'The fixed allowance');
    if (pctR.err) return { ok: false, error: pctR.err, field: -2 }; if (fixR.err) return { ok: false, error: fixR.err, field: -3 };
    if (sgn(pctR.r) < 0 || sgn(sub(pctR.r, rat(1000n, 1n))) > 0) return { ok: false, error: 'The allowance percentage must be between 0 and 1000.', field: -2 }; if (sgn(fixR.r) < 0) return { ok: false, error: 'The fixed allowance cannot be negative.', field: -3 };
    var P = [], names = mode === 'geo' ? ['Latitude', 'Longitude'] : ['x', 'y', 'z'].slice(0, dim);
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], c = p.c; if (c.every(isBlank)) return { ok: false, error: 'Point ' + (i + 1) + ' is empty. Fill it in or remove the row.', row: i, field: -1 };
      var vv = [];
      for (var j = 0; j < dim; j++) {
        if (isBlank(c[j])) return { ok: false, error: 'Point ' + (i + 1) + ': ' + names[j].toLowerCase() + ' is empty.', row: i, col: j };
        if (mode === 'geo') { var pr = G.parseAngle(c[j], j === 0 ? 'lat' : 'lon', 'Point ' + (i + 1) + ' ' + names[j].toLowerCase()); if (pr.err) return { ok: false, error: pr.err, row: i, col: j }; vv.push(pr.deg); }
        else { var rd = readNum(c[j], 'Point ' + (i + 1) + ' ' + names[j]); if (rd.err) return { ok: false, error: rd.err, row: i, col: j }; vv.push(rd.r); }
      }
      P.push({ v: vv, label: p.label || '' });
    }
    if (P.length < 2) return { ok: false, error: 'A route needs at least two waypoints.', row: -1, field: -1, few: true };
    var n = P.length, segs = [], notes = [], warnings = [], verify = [], ok = true, chk = function (l, c2) { verify.push([l, !!c2]); if (!c2) ok = false; };
    var lab = function (i) { return P[i].label || String(i + 1); };
    var res = { ok: true, mode: mode, n: n, places: k, measure: MSG, notes: notes, warnings: warnings };
    if (mode === 'geo') {
      var unit = o.unit === undefined || o.unit === '' ? 'km' : String(o.unit); if (!M_PER_G(unit)) return { ok: false, error: 'Unknown unit.', field: -1 };
      var model = o.model === 'sphere' ? 'sphere' : 'ellipsoid', radKey = o.radius || 'mean', R = G.RADII[radKey] ? G.RADII[radKey][0] : 6371008.8, cum = 0, totE = 0, totS = 0, cumE = 0, cumS = 0;
      for (var s2 = 0; s2 + 1 < n; s2++) {
        var a = P[s2].v, b = P[s2 + 1].v, e = G.inverse(a[0], a[1], b[0], b[1]), sp = G.sphere(a[0], a[1], b[0], b[1], R), m = model === 'sphere' ? sp.d : e.s12;
        totE += e.s12; totS += sp.d; cum += m;
        segs.push({ i: s2 + 1, from: lab(s2), to: lab(s2 + 1), a: a, b: b, m: m, ell: e.s12, sph: sp.d, cum: cum, azi1: model === 'sphere' ? sp.init : e.azi1, azi2: model === 'sphere' ? sp.fin : e.azi2, same: !!e.same, resid: e.residual || 0 });
      }
      var f0 = P[0].v, l0 = P[n - 1].v, de = G.inverse(f0[0], f0[1], l0[0], l0[1]), ds = G.sphere(f0[0], f0[1], l0[0], l0[1], R), direct = model === 'sphere' ? ds.d : de.s12, total = model === 'sphere' ? totS : totE, fu = G.M_PER[unit];
      var rev = 0; for (var q2 = n - 1; q2 > 0; q2--) { var u = P[q2].v, w = P[q2 - 1].v; rev += model === 'sphere' ? G.sphere(u[0], u[1], w[0], w[1], R).d : G.inverse(u[0], u[1], w[0], w[1]).s12; }
      chk('Reversing the route gives the same total (to 1 micrometre per segment)', Math.abs(rev - total) < 1e-6 * Math.max(1, n));
      chk('The running total at the last point equals the total', Math.abs(segs[segs.length - 1].cum - total) < 1e-6);
      chk('The route is at least as long as the direct distance from the first to the last point', total + 1e-6 >= direct);
      chk('Every segment was solved to better than 1e-12 radians', segs.every(function (x) { return x.resid < 1e-12; }));
      var first = G.calc({ lat1: String(P[0].v[0]), lon1: String(P[0].v[1]), lat2: String(P[1].v[0]), lon2: String(P[1].v[1]), places: 3 }); chk('The first segment agrees with the latitude and longitude calculator (Mode 03), whose own checks pass', first.ok && first.verifyOk && Math.abs(first.ellipsoid.m - segs[0].ell) < 1e-6);
      var allowM = total * (1 + Number(ratDec(pctR.r, 12).s) / 100) + Number(ratDec(fixR.r, 12).s) * fu;
      res.geo = { unit: unit, model: model, radiusM: R, totalEllipsoid: totE, totalSphere: totS, total: total, direct: direct, additional: total - direct, ratio: direct > 0 ? total / direct : null, allowance: allowM, directAz1: model === 'sphere' ? ds.init : de.azi1, directAz2: model === 'sphere' ? ds.fin : de.azi2 };
      res.segs = segs.map(function (x) { return { i: x.i, from: x.from, to: x.to, a: x.a, b: x.b, len: fxs(x.m / fu, k), cum: fxs(x.cum / fu, k), azi1: x.same ? null : fxs(x.azi1, Math.min(k, 6)), azi2: x.same ? null : fxs(x.azi2, Math.min(k, 6)), m: x.m, cumM: x.cum, same: x.same }; });
      res.totals = { total: fxs(total / fu, k), direct: fxs(direct / fu, k), additional: fxs((total - direct) / fu, k), ratio: direct > 0 ? (total / direct).toFixed(Math.max(k, 4)) : null, allowance: fxs(allowM / fu, k), totalEllipsoid: fxs(totE / fu, k), totalSphere: fxs(totS / fu, k) };
      var anyAM = segs.some(function (x) { return Math.abs(x.b[1] - x.a[1]) > 180; }); if (anyAM) notes.push('One or more segments cross the 180\u00b0 meridian; each is measured the short way round.');
      if (segs.some(function (x) { return x.same; })) notes.push('Some consecutive waypoints are identical (zero-length segments).');
      if (segs.some(function (x) { return G.sphere(x.a[0], x.a[1], x.b[0], x.b[1], 1).cDeg > 179; })) warnings.push('A segment joins nearly antipodal points, where the shortest path and its bearings are very sensitive to small changes.');
      res.unitLabel = unit; res.plot = { pts: P.map(function (p) { return p.v.slice(); }) };
    } else {
      var uin = o.unitIn === undefined || o.unitIn === '' ? 'none' : String(o.unitIn), uout = o.unitOut === undefined || o.unitOut === '' ? uin : String(o.unitOut);
      if (!UNITS[uin] || !UNITS[uout]) return { ok: false, error: 'Unknown unit.', field: -1 }; if ((uin === 'none') !== (uout === 'none')) uout = uin;
      var fct = uin === 'none' ? rat(1n, 1n) : rat(UNITS[uin][0] * UNITS[uout][1], UNITS[uin][1] * UNITS[uout][0]), cumRat = rat(0n, 1n), totF = 0n, cumF = 0n, horF = 0n, vert = rat(0n, 1n), net = rat(0n, 1n), rads = [], horRads = [], sumQ = rat(0n, 1n);
      for (var s3 = 0; s3 + 1 < n; s3++) {
        var A = P[s3].v, B2 = P[s3 + 1].v, dv = A.map(function (x, i2) { return sub(B2[i2], x); }), Q = dv.reduce(function (t, c3) { return add(t, mul(c3, c3)); }, rat(0n, 1n)), rd2 = radOf(Q, k), fx2 = sqrtFixed(Q);
        totF += fx2; cumF += fx2; var H2 = dim === 3 ? add(mul(dv[0], dv[0]), mul(dv[1], dv[1])) : Q; horF += sqrtFixed(H2); if (dim === 3) { vert = add(vert, rat(abs(dv[2].n), dv[2].d)); net = add(net, dv[2]); horRads.push(radOf(H2, k)); }
        rads.push({ a: BigInt(rd2.rad.a), b: BigInt(rd2.rad.b), q: BigInt(rd2.rad.q) }); sumQ = add(sumQ, Q); if (cumRat !== null) cumRat = rd2.rational ? add(cumRat, rat(BigInt(rd2.rad.a), BigInt(rd2.rad.q))) : null;
        if (!rd2.full) warnings.push('Segment ' + (s3 + 1) + ': the exact radical form is not fully simplified for this size of input; the decimals are still correct.');
        segs.push({ i: s3 + 1, from: lab(s3), to: lab(s3 + 1), a: A, b: B2, dv: dv, Q: Q, rad: rd2, fx: fx2, cumF: cumF, cumRat: cumRat, rational: rd2.rational, dz: dim === 3 ? dv[2] : null });
      }
      var Af = P[0].v, Bl = P[n - 1].v, dd = Af.map(function (x, i3) { return sub(Bl[i3], x); }), Qd = dd.reduce(function (t, c4) { return add(t, mul(c4, c4)); }, rat(0n, 1n)), dRad = radOf(Qd, k), dFix = sqrtFixed(Qd), sum = radSum(rads), totalFix = totF;
      var conv = function (fx3) { return fx3 * fct.n / fct.d; }, dec = function (fx3) { return fixedStr(conv(fx3), k); }, onlyRat = sum.onlyRational, totalDec = onlyRat ? ratDec(mul(sum.rational, fct), k).s : dec(totalFix);
      var directDec = dRad.rational ? ratDec(mul(dRad.rational ? rat(BigInt(dRad.rad.a), BigInt(dRad.rad.q)) : rat(0n, 1n), fct), k).s : dec(dFix), addFix = totalFix - dFix, addDec = onlyRat && dRad.rational ? ratDec(mul(sub(sum.rational, rat(BigInt(dRad.rad.a), BigInt(dRad.rad.q))), fct), k).s : dec(addFix);
      var ratioTxt = null; if (dFix > 0n) { if (onlyRat && dRad.rational) { var rr = div(sum.rational, rat(BigInt(dRad.rad.a), BigInt(dRad.rad.q))); ratioTxt = { exact: fmt(rr), dec: ratDec(rr, Math.max(k, 4)).s }; } else { var q4 = totalFix * FW / dFix; ratioTxt = { exact: null, dec: fixedStr(q4, Math.max(k, 4)) }; } }
      /* allowance */
      var pctF = ratFixed(div(pctR.r, rat(100n, 1n))), fixOut = ratFixed(fixR.r), allowFix = conv(totalFix) + conv(totalFix) * pctF / FW + fixOut;
      /* checks */
      var revF = 0n; for (var q3 = n - 1; q3 > 0; q3--) { var U = P[q3].v, V = P[q3 - 1].v, Qr = U.reduce(function (t, x, i4) { var dq = sub(V[i4], x); return add(t, mul(dq, dq)); }, rat(0n, 1n)); revF += sqrtFixed(Qr); }
      chk('Reversing the route gives the same total', revF === totalFix);
      chk('The running total at the last point equals the total', segs[segs.length - 1].cumF === totalFix);
      chk('Each segment\u2019s exact form squared equals its squared length', segs.every(function (x) { return x.rad.ok; }));
      chk('The route is at least as long as the direct distance (compared exactly: (route)\u00b2 \u2265 direct\u00b2 using the 40-digit sum)', totalFix >= dFix);
      chk('The exact total and the decimal total agree (exact sum of like radicals, evaluated independently)', (function () { var v = ratFixed(sum.rational); rads.forEach(function (r4) { if (r4.b !== 1n) v += r4.a * sqrtFixed(rat(r4.b, 1n)) / r4.q; }); var diff = v > totalFix ? v - totalFix : totalFix - v; var tolb = BigInt(n) * 100n; rads.forEach(function (r5) { tolb += r5.a / r5.q + 2n; }); return diff <= tolb; })());
      if (dim === 3) { var hv = horF, vv2 = ratFixed(vert); chk('max(horizontal total, vertical total) \u2264 total \u2264 horizontal total + vertical total', totalFix * 1n + BigInt(n) * 100n >= (hv > vv2 ? hv : vv2) && totalFix <= hv + vv2 + BigInt(n) * 100n); }
      res.plane = { dim: dim, unitIn: uin, unitOut: uout, factor: raw(fct), onlyRational: onlyRat };
      res.segs = segs.map(function (x) { var cnv = x.rational ? ratDec(mul(rat(BigInt(x.rad.rad.a), BigInt(x.rad.rad.q)), fct), k).s : dec(x.fx); return { i: x.i, from: x.from, to: x.to, a: x.a.map(fmt), b: x.b.map(fmt), exact: x.rad.exact, len: cnv, cum: x.cumRat ? ratDec(mul(x.cumRat, fct), k).s : dec(x.cumF), dv: x.dv.map(fmt), dz: x.dz ? fmt(x.dz) : null, rational: x.rational }; });
      res.totals = { total: totalDec, totalExact: sum.text, direct: directDec, directExact: dRad.exact, additional: addDec, ratio: ratioTxt ? ratioTxt.dec : null, ratioExact: ratioTxt ? ratioTxt.exact : null, allowance: (sgn(pctR.r) === 0 && sgn(fixR.r) === 0) ? totalDec : fixedStr(allowFix, k), exactRational: onlyRat };
      if (dim === 3) { res.totals.horizontal = dec(horF); res.totals.vertical = fixedStr(ratFixed(vert) * fct.n / fct.d, k); res.totals.net = fixedStr(ratFixed(net) * fct.n / fct.d, k); }
      res.unitLabel = uout === 'none' ? '' : UNITS[uout][2]; res.unitIn = uin === 'none' ? '' : UNITS[uin][2];
      res.plot = { pts: P.map(function (p5) { return p5.v.map(toNum); }) };
      if (uin !== 'none' && uin !== uout) notes.push('Lengths are shown in ' + UNITS[uout][2] + '; the exact forms are in ' + UNITS[uin][2] + ' (the coordinate unit).');
    }
    var stats = res.segs.map(function (x) { return Number(x.len); }), longest = Math.max.apply(0, stats), shortest = Math.min.apply(0, stats);
    res.stats = { segments: res.segs.length, longest: longest, shortest: shortest, longestIdx: stats.indexOf(longest) + 1, shortestIdx: stats.indexOf(shortest) + 1 };
    res.closed = mode === 'geo' ? res.geo.direct < 1e-6 : res.totals.direct === '0' || Number(res.totals.direct) === 0;
    if (res.closed) notes.push('The first and last waypoints coincide, so the route is closed: the direct distance is 0 and the route-to-direct ratio is undefined.');
    notes.push(MSG); res.verify = verify; res.verifyOk = ok; res.labels = P.map(function (p6, i5) { return lab(i5); });
    res.summary = summaryText(res);
    return res;
  }
  function M_PER_G(u) { return G.M_PER[u]; }
  function coordText(p, mode) { return mode === 'geo' ? fxs(p[0], 6) + ', ' + fxs(p[1], 6) : p.join(', '); }
  function summaryText(r) {
    var u = r.mode === 'geo' ? r.unitLabel : r.unitLabel, us = u ? ' ' + u : '', L = ['Polyline and route distance (' + (r.mode === 'geo' ? 'geographic, ' + (r.geo.model === 'ellipsoid' ? 'WGS84 ellipsoid' : 'sphere R = ' + (r.geo.radiusM / 1000).toFixed(4) + ' km') : r.mode === 'plane3' ? '3D site coordinates' : '2D site coordinates') + ', ' + r.n + ' waypoints)', MSG];
    r.segs.forEach(function (s) { L.push('Segment ' + s.from + ' to ' + s.to + ': ' + s.len + us + (r.mode !== 'geo' && !s.rational ? ' (' + s.exact + ')' : '') + (r.mode === 'geo' && s.azi1 !== null ? ', initial bearing ' + s.azi1 + '\u00b0, final ' + s.azi2 + '\u00b0' : '') + ', running total ' + s.cum + us); });
    L.push('Total route length: ' + r.totals.total + us + (r.totals.totalExact && !r.totals.exactRational ? ' (' + r.totals.totalExact + ')' : ''));
    L.push('Direct distance, first to last: ' + r.totals.direct + us); L.push('Additional route distance: ' + r.totals.additional + us); L.push('Route / direct ratio: ' + (r.totals.ratio === null ? 'undefined (closed route)' : r.totals.ratio));
    if (r.mode === 'plane3') { L.push('Horizontal total: ' + r.totals.horizontal + us + '; vertical total |\u0394z|: ' + r.totals.vertical + us + '; net elevation change: ' + r.totals.net + us); }
    return L.join('\n').replace(/-(?=\d)/g, '\u2212');
  }
  var q = function (s) { return /[",\n]/.test(String(s)) ? '"' + String(s).replace(/"/g, '""') + '"' : String(s); };
  function csv(r) {
    var geo = r.mode === 'geo', dim = r.mode === 'plane3' ? 3 : 2, h = ['segment', 'from', 'to'], ax = geo ? ['lat', 'lon'] : ['x', 'y', 'z'].slice(0, dim);
    ax.forEach(function (a) { h.push('from_' + a); }); ax.forEach(function (a) { h.push('to_' + a); }); h.push('length' + (r.unitLabel ? '_' + r.unitLabel : ''), 'running_total' + (r.unitLabel ? '_' + r.unitLabel : '')); if (geo) h.push('initial_bearing_deg', 'final_bearing_deg'); else h.push('exact_length');
    var rows = [h.join(',')];
    r.segs.forEach(function (s) { var f = [s.i, s.from, s.to]; (geo ? s.a.map(function (x) { return fxs(x, 6); }) : s.a).forEach(function (x) { f.push(x); }); (geo ? s.b.map(function (x) { return fxs(x, 6); }) : s.b).forEach(function (x) { f.push(x); }); f.push(s.len, s.cum); if (geo) f.push(s.azi1 === null ? '' : s.azi1, s.azi2 === null ? '' : s.azi2); else f.push(s.exact); rows.push(f.map(q).join(',')); });
    var tot = ['total', '', '']; for (var i = 0; i < ax.length * 2; i++) tot.push(''); tot.push(r.totals.total, ''); if (geo) tot.push('', ''); else tot.push(r.totals.totalExact || ''); rows.push(tot.map(q).join(','));
    return rows.join('\n') + '\n';
  }
  function tsv(r) { return csv(r).trim().split('\n').map(function (l) { var out = [], cur = '', inq = false; for (var i = 0; i < l.length; i++) { var ch = l[i]; if (inq) { if (ch === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') inq = false; else cur += ch; } else if (ch === '"') inq = true; else if (ch === ',') { out.push(cur); cur = ''; } else cur += ch; } out.push(cur); return out.join('\t'); }).join('\n') + '\n'; }
  function geojson(r) {
    if (r.mode !== 'geo') return null; var pts = r.plot.pts, f = [{ type: 'Feature', properties: { name: 'Route through the waypoints (the measured legs are geodesics)', total_m: Math.round(r.geo.total * 1000) / 1000, model: r.geo.model }, geometry: { type: 'LineString', coordinates: pts.map(function (p) { return [Number(fxs(p[1], 7)), Number(fxs(p[0], 7))]; }) } }];
    pts.forEach(function (p, i) { f.push({ type: 'Feature', properties: { index: i + 1, label: r.labels[i] }, geometry: { type: 'Point', coordinates: [Number(fxs(p[1], 7)), Number(fxs(p[0], 7))] } }); });
    return JSON.stringify({ type: 'FeatureCollection', features: f }, null, 1);
  }
  var api = { calc: calc, parsePoints: parsePoints, csv: csv, tsv: tsv, geojson: geojson, MAXPTS: MAXPTS, MSG: MSG, UNITS: UNITS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.RouteDist = api;
})(typeof window !== 'undefined' ? window : this);
