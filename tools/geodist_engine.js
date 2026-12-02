/* Elecmetric Distance Platform: engine for Mode 03 (GPS & Geographical Distance Calculator).
   Two Earth models are calculated side by side:
     1. Great-circle distance on a sphere (haversine, with the central angle also checked by a vector formula), radius selectable.
     2. Ellipsoidal geodesic distance on the WGS84 ellipsoid (a = 6378137 m, 1/f = 298.257223563), the shortest path on the surface.
   The ellipsoidal inverse problem is solved with the exact auxiliary-sphere formulation of the geodesic (Bessel/Helmert; the same equations as in
   Karney, "Algorithms for geodesics", J. Geodesy 87 (2013)):
        s / b      = integral over sigma of sqrt(1 + k^2 sin^2 sigma)
        lambda     = omega - f sin(alpha0) * integral over sigma of (2 - f) / (1 + (1 - f) sqrt(1 + k^2 sin^2 sigma))
        sin(alpha0) = sin(alpha1) cos(beta1),   k^2 = e'^2 cos^2(alpha0),   beta = reduced latitude
   The integrals are evaluated by composite 16-point Gauss-Legendre quadrature (exact to double precision for these smooth integrands) and the
   initial azimuth is found by bracketing and bisection after Karney's canonical reduction of the problem. This is an independent implementation,
   NOT a copy of GeographicLib; tests/geodist_test.js checks it against a landing test with high-precision numerical integration of the geodesic
   differential equations, published values, the meridian and equatorial closed forms, and the spherical limit f = 0.
   Coordinates: decimal degrees or degrees-minutes-seconds with N/S/E/W, in any common layout. Latitude -90..90, longitude -180..180.
   Bearings are clockwise from true north, 0 <= bearing < 360. The result is the shortest path over the Earth's surface; it is not a driving,
   walking, flight-routing or cable-installation distance. Works in Node (module.exports) and in the browser (global GeoDist). */
(function (root) {
  'use strict';
  var PI = Math.PI, D2R = PI / 180, R2D = 180 / PI, TINY = 1e-150;
  var WGS84 = { a: 6378137, f: 1 / 298.257223563 };
  var RADII = { mean: [6371008.8, 'Mean radius (IUGG) 6371.0088 km'], equatorial: [6378137, 'Equatorial radius (WGS84) 6378.137 km'], authalic: [6371007.2, 'Authalic radius 6371.0072 km'], polar: [6356752.314245, 'Polar radius (WGS84) 6356.7523 km'] };
  var M_PER = { m: 1, km: 1000, mi: 1609.344, nmi: 1852, ft: 0.3048 };
  var COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];

  /* ---------- Gauss-Legendre nodes (16 points), computed once ---------- */
  var GLN = 16, GLX = [], GLW = [];
  (function () {
    for (var i = 0; i < GLN; i++) {
      var z = Math.cos(PI * (i + 0.75) / (GLN + 0.5)), pp = 0, p1, p2, p3;
      for (var it = 0; it < 100; it++) {
        p1 = 1; p2 = 0;
        for (var j = 0; j < GLN; j++) { p3 = p2; p2 = p1; p1 = ((2 * j + 1) * z * p2 - j * p3) / (j + 1); }
        pp = GLN * (z * p1 - p2) / (z * z - 1);
        var z1 = z; z = z1 - p1 / pp; if (Math.abs(z - z1) < 1e-16) break;
      }
      GLX.push(z); GLW.push(2 / ((1 - z * z) * pp * pp));
    }
  })();
  function quad(fn, lo, hi) {
    var span = hi - lo; if (span === 0) return 0;
    var panels = Math.max(1, Math.ceil(Math.abs(span) / (PI / 6))), h = span / panels, sum = 0;
    for (var p = 0; p < panels; p++) {
      var c = lo + (p + 0.5) * h, hh = h / 2;
      for (var i = 0; i < GLN; i++) sum += GLW[i] * fn(c + hh * GLX[i]);
    }
    return sum * (span / panels) / 2;
  }
  function sincosd(x) {
    var r = x % 360, q = Math.round(r / 90); r = (r - 90 * q) * D2R;
    var s = Math.sin(r), c = Math.cos(r); q = ((q % 4) + 4) % 4;
    if (q === 0) return [s, c]; if (q === 1) return [c, -s]; if (q === 2) return [-s, -c]; return [-c, s];
  }
  var wrap180 = function (x) { var y = x % 360; if (y > 180) y -= 360; else if (y <= -180) y += 360; return y; };
  var norm360 = function (x) { var y = ((x % 360) + 360) % 360; return y >= 360 ? 0 : y; };

  /* ---------- ellipsoidal inverse geodesic ---------- */
  /* canonical problem: sb1 <= 0, |sb2| <= |sb1|, 0 <= L <= pi (L in radians); sb/cb are sin/cos of the reduced latitudes */
  function canonical(sb1, cb1, sb2, cb2, L, a, f) {
    var b = a * (1 - f), e2 = f * (2 - f), ep2 = e2 / (1 - e2), TWO_PI = 2 * PI;
    function at(salp1, calp1) {
      var sa0 = salp1 * cb1, ca0 = Math.hypot(calp1, salp1 * sb1), k2 = ep2 * ca0 * ca0;
      var t = (calp1 * cb1) * (calp1 * cb1) + (cb1 < -sb1 ? (cb2 - cb1) * (cb2 + cb1) : (sb1 - sb2) * (sb1 + sb2)), calp2 = Math.sqrt(Math.max(0, t)) / cb2, salp2 = sa0 / cb2;
      var sig1 = Math.atan2(sb1, calp1 * cb1), sig2 = Math.atan2(sb2, calp2 * cb2), sig12 = sig2 - sig1;
      if (sig12 < 0) sig12 += TWO_PI;
      sig2 = sig1 + sig12;
      var om1 = Math.atan2(sa0 * Math.sin(sig1), Math.cos(sig1)), om2 = Math.atan2(sa0 * Math.sin(sig2), Math.cos(sig2)), om12 = om2 - om1;
      if (om12 < 0) om12 += TWO_PI;
      var g1 = function (s) { var q = Math.sin(s); return Math.sqrt(1 + k2 * q * q); };
      var g3 = function (s) { var q = Math.sin(s); return (2 - f) / (1 + (1 - f) * Math.sqrt(1 + k2 * q * q)); };
      var I1 = quad(g1, sig1, sig2), I3 = quad(g3, sig1, sig2);
      return { lam: om12 - f * sa0 * I3, s: b * I1, salp1: salp1, calp1: calp1, salp2: salp2, calp2: calp2, sig12: sig12 };
    }
    var N = 360, pts = [], i, ang, sc;
    for (i = 0; i <= N; i++) {
      if (i === 0) sc = [0, 1]; else if (i === N) sc = [0, -1]; else { ang = PI * i / N; sc = [Math.sin(ang), Math.cos(ang)]; }
      pts.push(sc);
    }
    var vals = pts.map(function (p) { return at(p[0], p[1]); }), best = null;
    function consider(r) { if (r && (best === null || r.s < best.s)) best = r; }
    for (i = 0; i <= N; i++) { if (vals[i].lam === L) consider(vals[i]); }
    for (i = 0; i < N; i++) {
      var h0 = vals[i].lam - L, h1 = vals[i + 1].lam - L;
      if ((h0 < 0 && h1 > 0) || (h0 > 0 && h1 < 0)) {
        var lo = pts[i], hi = pts[i + 1], rmid = null;
        for (var it = 0; it < 300; it++) {
          var sm, cm;
          if (Math.abs(lo[1]) < 0.75 && Math.abs(hi[1]) < 0.75) { cm = (lo[1] + hi[1]) / 2; sm = Math.sqrt((1 - cm) * (1 + cm)); }
          else { sm = lo[0] + hi[0]; cm = lo[1] + hi[1]; var hh = Math.hypot(sm, cm); sm /= hh; cm /= hh; }
          if ((sm === lo[0] && cm === lo[1]) || (sm === hi[0] && cm === hi[1])) break;
          var rr = at(sm, cm), hm = rr.lam - L; rmid = rr;
          if ((hm < 0) === (h0 < 0)) lo = [sm, cm]; else hi = [sm, cm];
          if (hm === 0) break;
        }
        consider(rmid || vals[i]);
      }
    }
    return best;
  }
  /* inverse(lat1, lon1, lat2, lon2) in degrees; returns {s12, azi1, azi2 (forward azimuths in degrees at each end), residual, clairaut} */
  function inverse(lat1, lon1, lat2, lon2, a, f) {
    a = a === undefined ? WGS84.a : a; f = f === undefined ? WGS84.f : f;
    var lon12 = wrap180(lon2 - lon1);
    if (lat1 === lat2 && lon12 === 0) return { s12: 0, azi1: null, azi2: null, residual: 0, clairaut: 0, same: true };
    if (lat1 === 0 && lat2 === 0 && Math.abs(lon12) <= (1 - f) * 180) { var ea = lon12 >= 0 ? 90 : 270; return { s12: a * Math.abs(lon12) * D2R, azi1: ea, azi2: ea, residual: 0, clairaut: 0, equatorial: true }; }
    var mirrorEW = false, swapped = false, mirrorNS = false;
    if (lon12 < 0) { mirrorEW = true; lon12 = -lon12; }
    if (Math.abs(lat1) < Math.abs(lat2)) { var t = lat1; lat1 = lat2; lat2 = t; swapped = true; mirrorEW = !mirrorEW; }
    if (lat1 > 0) { mirrorNS = true; lat1 = -lat1; lat2 = -lat2; }
    var s1 = sincosd(lat1), s2 = sincosd(lat2);
    var sb1 = (1 - f) * s1[0], cb1 = Math.max(s1[1], 0), sb2 = (1 - f) * s2[0], cb2 = Math.max(s2[1], 0), h;
    h = Math.hypot(sb1, cb1); sb1 /= h; cb1 /= h; h = Math.hypot(sb2, cb2); sb2 /= h; cb2 /= h;
    cb1 = Math.max(cb1, TINY); cb2 = Math.max(cb2, TINY);
    sb1 = -Math.abs(sb1);
    if (sb1 === 0 || Math.abs(sb1) < 1e-14) { sb1 = -1e-14; cb1 = Math.sqrt(1 - sb1 * sb1); if (Math.abs(sb2) > 1e-14) sb2 = sb2 < 0 ? -1e-14 : 1e-14; cb2 = Math.sqrt(1 - sb2 * sb2); }
    var r = canonical(sb1, cb1, sb2, cb2, lon12 * D2R, a, f);
    if (r === null) return { error: 'The geodesic solver did not converge.' };
    var sa1 = r.salp1, ca1 = r.calp1, sa2 = r.salp2, ca2 = r.calp2;
    if (mirrorNS) { ca1 = -ca1; ca2 = -ca2; }
    if (swapped) { var ts = sa1, tc = ca1; sa1 = -sa2; ca1 = -ca2; sa2 = -ts; ca2 = -tc; }
    if (mirrorEW) { sa1 = -sa1; sa2 = -sa2; }
    return { s12: r.s, azi1: norm360(Math.atan2(sa1, ca1) * R2D), azi2: norm360(Math.atan2(sa2, ca2) * R2D), residual: Math.abs(r.lam - lon12 * D2R), sig12: r.sig12 };
  }
  /* ---------- sphere ---------- */
  function sphere(lat1, lon1, lat2, lon2, R) {
    var p1 = lat1 * D2R, p2 = lat2 * D2R, dl = wrap180(lon2 - lon1) * D2R, dp = p2 - p1;
    var sdp = Math.sin(dp / 2), sdl = Math.sin(dl / 2), a = sdp * sdp + Math.cos(p1) * Math.cos(p2) * sdl * sdl;
    a = Math.min(1, Math.max(0, a));
    var c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    var xyz = function (la, lo) { return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]; }, A = xyz(p1, lon1 * D2R), B = xyz(p2, lon2 * D2R);
    var cr = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], cv = Math.atan2(Math.hypot(cr[0], cr[1], cr[2]), A[0] * B[0] + A[1] * B[1] + A[2] * B[2]);
    var brg = function (la1, la2, d) { var y = Math.sin(d) * Math.cos(la2), x = Math.cos(la1) * Math.sin(la2) - Math.sin(la1) * Math.cos(la2) * Math.cos(d); return norm360(Math.atan2(y, x) * R2D); };
    var same = lat1 === lat2 && wrap180(lon2 - lon1) === 0, init = same ? null : brg(p1, p2, dl), fin = same ? null : norm360(brg(p2, p1, -dl) + 180);
    return { c: c, d: R * c, cVector: cv, dVector: R * cv, init: init, fin: fin };
  }
  function deg2dms(x, k) {
    var s = x < 0 ? -1 : 1, v = Math.abs(x), d = Math.floor(v), m = Math.floor((v - d) * 60), sec = (v - d - m / 60) * 3600;
    var q = Math.pow(10, k); sec = Math.round(sec * q) / q;
    if (sec >= 60) { sec = 0; m += 1; } if (m >= 60) { m = 0; d += 1; }
    return { sign: s, d: d, m: m, s: sec };
  }
  function fmtDMS(x, kind, k) {
    var o = deg2dms(x, k), h = kind === 'lat' ? (x < 0 ? 'S' : 'N') : (x < 0 ? 'W' : 'E');
    if (x === 0) h = kind === 'lat' ? 'N' : 'E';
    return o.d + '\u00b0 ' + o.m + '\u2032 ' + o.s.toFixed(k) + '\u2033 ' + h;
  }
  /* ---------- coordinate parser ---------- */
  function parseAngle(text, kind, name) {
    var raw = String(text === undefined || text === null ? '' : text).trim();
    if (raw === '') return { empty: true };
    var s = raw.replace(/[\u2212\u2012\u2013\u2014]/g, '-').replace(/[\u00b0\u00ba\u02da]/g, '\u00b0').replace(/[\u2032\u2019\u2018\u00b4`]/g, "'").replace(/[\u2033\u201d\u201c]/g, '"').replace(/''/g, '"');
    var hem = null, m;
    m = /^([NSEWnsew])\s*(.*)$/.exec(s); if (m) { hem = m[1].toUpperCase(); s = m[2]; }
    m = /^(.*?)\s*([NSEWnsew])$/.exec(s); if (m) { if (hem) return { err: name + ' has two hemisphere letters.' }; hem = m[2].toUpperCase(); s = m[1]; }
    if (hem && ((kind === 'lat' && (hem === 'E' || hem === 'W')) || (kind === 'lon' && (hem === 'N' || hem === 'S')))) return { err: name + ' uses ' + hem + ', but a ' + (kind === 'lat' ? 'latitude needs N or S' : 'longitude needs E or W') + '.' };
    var neg = false; s = s.trim();
    if (s[0] === '-') { neg = true; s = s.slice(1).trim(); } else if (s[0] === '+') s = s.slice(1).trim();
    if (neg && hem) return { err: name + ' has both a minus sign and a hemisphere letter. Use one or the other.' };
    if (/,/.test(s)) return { err: name + ' contains a comma. Use a decimal point and separate degrees, minutes and seconds with spaces or the \u00b0 \u2032 \u2033 symbols.' };
    if (!/^[0-9.\u00b0'":dDmMsS\s]+$/.test(s) || s === '') return { err: name + ' is not a valid coordinate. Examples: 40.7128, -74.0060, 40\u00b042\u203246\u2033N, 40 42 46 N.' };
    var t = s.replace(/[dD]/g, '\u00b0').replace(/[mM]/g, "'").replace(/[sS]/g, '"').replace(/:/g, ' ').replace(/[\u00b0'"]/g, ' ').trim(), parts = t.split(/\s+/);
    if (parts.length > 3 || parts.some(function (p) { return !/^(\d+\.?\d*|\.\d+)$/.test(p); })) return { err: name + ' is not a valid coordinate. Examples: 40.7128, -74.0060, 40\u00b042\u203246\u2033N, 40 42 46 N.' };
    if (parts.length === 1 && /['"mMsS]/.test(s)) return { err: name + ' has a minutes or seconds mark but no degrees. Write degrees first, for example 40\u00b0 42\u2032 46\u2033.' };
    var nums = parts.map(Number), val, fmt = 'dd';
    if (nums.length === 1) val = nums[0];
    else {
      fmt = nums.length === 2 ? 'ddm' : 'dms';
      if (!/^\d+$/.test(parts[0])) return { err: name + ': with minutes or seconds, the degrees must be a whole number.' };
      if (nums.length === 3 && !/^\d+$/.test(parts[1])) return { err: name + ': with seconds, the minutes must be a whole number.' };
      if (nums[1] >= 60) return { err: name + ': minutes must be less than 60.' };
      if (nums.length === 3 && nums[2] >= 60) return { err: name + ': seconds must be less than 60.' };
      val = nums[0] + nums[1] / 60 + (nums.length === 3 ? nums[2] / 3600 : 0);
    }
    if (neg || hem === 'S' || hem === 'W') val = -val;
    var lim = kind === 'lat' ? 90 : 180;
    if (Math.abs(val) > lim) return { err: name + ' must be between \u2212' + lim + ' and ' + lim + ' degrees.' };
    return { deg: val === 0 ? 0 : val, fmt: fmt };
  }
  var isBlank = function (t) { return String(t === undefined || t === null ? '' : t).trim() === ''; };
  var FIELDS = ['Latitude 1', 'Longitude 1', 'Latitude 2', 'Longitude 2'], KINDS = ['lat', 'lon', 'lat', 'lon'];
  var fx = function (x, k) { var s = x.toFixed(k); return /^-0\.?0*$/.test(s) ? s.slice(1) : s; };
  var compass = function (b) { return COMPASS[Math.round(b / 22.5) % 16]; };
  var mn = function (s) { return String(s).replace(/(^|[^A-Za-z0-9])-(?=\d)/g, '$1\u2212'); };

  function calc(o) {
    o = o || {};
    var k = o.places === undefined || o.places === null || o.places === '' ? 3 : Number(o.places);
    if (!(k >= 0 && k <= 8 && Math.floor(k) === k)) return { ok: false, error: 'Decimal places must be a whole number from 0 to 8.', field: -1 };
    var unit = o.unit === undefined || o.unit === '' ? 'km' : String(o.unit);
    if (!M_PER[unit]) return { ok: false, error: 'Unknown unit.', field: -1 };
    var model = o.model === undefined || o.model === '' ? 'ellipsoid' : String(o.model);
    if (model !== 'ellipsoid' && model !== 'sphere') return { ok: false, error: 'Unknown Earth model.', field: -1 };
    var radiusKey = o.radius === undefined || o.radius === '' ? 'mean' : String(o.radius), R;
    if (radiusKey === 'custom') {
      var cr = Number(String(o.customRadiusKm).replace(/\s/g, ''));
      if (!(isFinite(cr) && cr >= 100 && cr <= 100000) || String(o.customRadiusKm).trim() === '') return { ok: false, error: 'Custom radius must be a number of kilometres between 100 and 100000.', field: 4 };
      R = cr * 1000;
    } else if (RADII[radiusKey]) R = RADII[radiusKey][0]; else return { ok: false, error: 'Unknown sphere radius.', field: -1 };
    var vals = [o.lat1, o.lon1, o.lat2, o.lon2];
    if (vals.every(isBlank)) return { ok: false, empty: true, hint: 'Enter the latitude and longitude of two places, in decimal degrees or degrees, minutes and seconds.' };
    var v = [], fm = [];
    for (var i = 0; i < 4; i++) {
      if (isBlank(vals[i])) return { ok: false, error: FIELDS[i] + ' is empty.', field: i };
      var pa = parseAngle(vals[i], KINDS[i], FIELDS[i]);
      if (pa.err) return { ok: false, error: pa.err, field: i };
      v.push(pa.deg); fm.push(pa.fmt);
    }
    var lat1 = v[0], lon1 = v[1], lat2 = v[2], lon2 = v[3];
    var geo = inverse(lat1, lon1, lat2, lon2, WGS84.a, WGS84.f);
    if (geo.error) return { ok: false, error: geo.error, field: -1 };
    var sph = sphere(lat1, lon1, lat2, lon2, R), same = !!geo.same;
    var sphMean = sphere(lat1, lon1, lat2, lon2, 6371008.8);
    var dLonRaw = lon2 - lon1, dLon = wrap180(dLonRaw), dLat = lat2 - lat1, crossesAM = Math.abs(dLonRaw) > 180;
    var primary = model === 'ellipsoid' ? geo.s12 : sph.d, conv = function (m) { return m / M_PER[unit]; };
    var warnings = [], notes = [];
    var anti = !same && (sph.c * R2D > 179.0);
    if (anti) warnings.push('The points are nearly antipodal (on opposite sides of the Earth). Many paths are almost equally short, so the bearings are very sensitive to tiny changes in the coordinates.');
    if (same) notes.push('The two places are the same, so the distance is 0 and the bearings are undefined.');
    if (crossesAM) notes.push('The shorter way between these longitudes crosses the 180\u00b0 meridian (the antimeridian), so the longitude difference is taken as ' + fx(dLon, k) + '\u00b0 rather than ' + fx(dLonRaw, k) + '\u00b0.');
    if (Math.abs(lat1) === 90 || Math.abs(lat2) === 90) notes.push('A point is at a geographic pole, where longitude has no meaning and every direction from it is a meridian.');
    notes.push('This is the shortest distance over the Earth\u2019s surface between two coordinates. It is not a driving, walking, flying or cable-route distance, which are all longer.');
    /* checks */
    var verify = [], ok = true, chk = function (l, c) { verify.push([l, !!c]); if (!c) ok = false; };
    var rev = inverse(lat2, lon2, lat1, lon1, WGS84.a, WGS84.f);
    chk('Swapping the two places gives the same ellipsoidal distance (to 1 micrometre)', Math.abs(rev.s12 - geo.s12) < 1e-6);
    chk('The haversine central angle agrees with the vector (cross and dot product) formula', Math.abs(sph.c - sph.cVector) <= 1e-12 + 1e-10 * sph.c);
    var f0 = inverse(lat1, lon1, lat2, lon2, 6371008.8, 0);
    chk('With flattening set to zero the geodesic solver reproduces the haversine distance', Math.abs(f0.s12 - sphMean.d) <= 1e-6 + 1e-10 * sphMean.d);
    chk('The geodesic solver met the longitude difference to better than 1e-12 radians', geo.residual < 1e-12);
    if (!same) {
      var b1 = Math.atan((1 - WGS84.f) * Math.tan(lat1 * D2R)), b2 = Math.atan((1 - WGS84.f) * Math.tan(lat2 * D2R));
      chk('Clairaut\u2019s relation holds: sin(azimuth) \u00d7 cos(reduced latitude) is the same at both ends', Math.abs(Math.sin(geo.azi1 * D2R) * Math.cos(b1) - Math.sin(geo.azi2 * D2R) * Math.cos(b2)) < 1e-12);
    }
    chk('The ellipsoidal and spherical distances differ by less than 0.7 %', same || Math.abs(geo.s12 - sphMean.d) <= 0.007 * sphMean.d + 1e-9);
    var dm = same ? 0 : (sph.d - geo.s12);
    var dists = function (m) { return { m: m, km: m / 1000, mi: m / 1609.344, nmi: m / 1852, ft: m / 0.3048 }; };
    var steps = [], rad = function (d) { return fx(d * D2R, 6); };
    steps.push('Convert to decimal degrees: place 1 = (' + mn(fx(lat1, 6) + ', ' + fx(lon1, 6)) + '), place 2 = (' + mn(fx(lat2, 6) + ', ' + fx(lon2, 6)) + ').');
    steps.push('\u0394\u03c6 = ' + mn(fx(dLat, 6)) + '\u00b0, \u0394\u03bb = ' + mn(fx(dLon, 6)) + '\u00b0' + (crossesAM ? ' (taken across the antimeridian)' : '') + '.');
    steps.push('Haversine: a = sin\u00b2(\u0394\u03c6/2) + cos \u03c6\u2081 cos \u03c6\u2082 sin\u00b2(\u0394\u03bb/2) = ' + (same ? '0' : sph.d / R === 0 ? '0' : (Math.sin(sph.c / 2) * Math.sin(sph.c / 2)).toPrecision(10)) + '.');
    steps.push('Central angle c = 2 atan2(\u221aa, \u221a(1 \u2212 a)) = ' + fx(sph.c * R2D, 6) + '\u00b0 = ' + sph.c.toFixed(10) + ' rad.');
    steps.push('Sphere distance d = R \u00d7 c = ' + fx(R / 1000, 4) + ' km \u00d7 ' + sph.c.toFixed(10) + ' = ' + fx(sph.d / 1000, Math.max(k, 3)) + ' km.');
    steps.push('WGS84 ellipsoid (a = 6378137 m, 1/f = 298.257223563): the shortest surface path is found by solving the inverse geodesic problem, giving s = ' + fx(geo.s12, Math.max(k, 3)) + ' m = ' + fx(geo.s12 / 1000, Math.max(k, 3)) + ' km.');
    if (!same) steps.push('Initial bearing (ellipsoid) = ' + fx(geo.azi1, 6) + '\u00b0, final bearing = ' + fx(geo.azi2, 6) + '\u00b0 (the direction of travel on arrival, so it differs from the initial bearing along a long path).');
    steps.push('Difference between the models = sphere \u2212 ellipsoid = ' + mn(fx(dm, 3)) + ' m (' + mn(fx(same ? 0 : dm / geo.s12 * 100, 4)) + ' %).');
    var sentence = 'Distance from (' + mn(fx(lat1, 6) + ', ' + fx(lon1, 6)) + ') to (' + mn(fx(lat2, 6) + ', ' + fx(lon2, 6)) + ') = ' + fx(conv(primary), k) + ' ' + unit + (model === 'ellipsoid' ? ' (WGS84 ellipsoid)' : ' (sphere, R = ' + fx(R / 1000, 4) + ' km)');
    var summary = ['Geographic distance: (' + mn(fx(lat1, 6) + ', ' + fx(lon1, 6)) + ') to (' + mn(fx(lat2, 6) + ', ' + fx(lon2, 6)) + ')',
      'Ellipsoidal geodesic distance (WGS84) = ' + fx(geo.s12 / 1000, k) + ' km = ' + fx(geo.s12 / 1609.344, k) + ' mi = ' + fx(geo.s12 / 1852, k) + ' nmi',
      'Great-circle distance (R = ' + fx(R / 1000, 4) + ' km) = ' + fx(sph.d / 1000, k) + ' km',
      'Initial bearing = ' + (same ? 'undefined' : fx(geo.azi1, k) + '\u00b0 (' + compass(geo.azi1) + ')') + ', final bearing = ' + (same ? 'undefined' : fx(geo.azi2, k) + '\u00b0'),
      '\u0394latitude = ' + mn(fx(dLat, k)) + '\u00b0, \u0394longitude = ' + mn(fx(dLon, k)) + '\u00b0'].join('\n');
    return {
      ok: true, verifyOk: ok, verify: verify, steps: steps, notes: notes, warnings: warnings, sentence: sentence, summary: summary, same: same, places: k, unit: unit, model: model, crossesAM: crossesAM, antipodal: anti,
      p1: { lat: lat1, lon: lon1, latDMS: fmtDMS(lat1, 'lat', 2), lonDMS: fmtDMS(lon1, 'lon', 2), fmtLat: fm[0], fmtLon: fm[1] }, p2: { lat: lat2, lon: lon2, latDMS: fmtDMS(lat2, 'lat', 2), lonDMS: fmtDMS(lon2, 'lon', 2), fmtLat: fm[2], fmtLon: fm[3] },
      radiusM: R, ellipsoid: { m: geo.s12, d: dists(geo.s12), azi1: geo.azi1, azi2: geo.azi2, compass1: same ? null : compass(geo.azi1), compass2: same ? null : compass(geo.azi2), residual: geo.residual },
      sphere: { m: sph.d, d: dists(sph.d), c: sph.c, cDeg: sph.c * R2D, init: sph.init, fin: sph.fin, compass1: same ? null : compass(sph.init), compass2: same ? null : compass(sph.fin) },
      primary: { m: primary, value: conv(primary) }, diffM: dm, diffPct: same ? 0 : dm / geo.s12 * 100, dLat: dLat, dLon: dLon, dLonRaw: dLonRaw,
      plot: { lat1: lat1, lon1: lon1, lat2: lat2, lon2: lon2 }
    };
  }
  function greatCircle(lat1, lon1, lat2, lon2, n) {
    var xyz = function (la, lo) { la *= D2R; lo *= D2R; return [Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la)]; }, A = xyz(lat1, lon1), B = xyz(lat2, lon2);
    var dot = Math.max(-1, Math.min(1, A[0] * B[0] + A[1] * B[1] + A[2] * B[2])), om = Math.acos(dot), out = [], so = Math.sin(om);
    for (var i = 0; i <= n; i++) {
      var t = i / n, p;
      if (so < 1e-12) p = A; else { var w1 = Math.sin((1 - t) * om) / so, w2 = Math.sin(t * om) / so; p = [w1 * A[0] + w2 * B[0], w1 * A[1] + w2 * B[1], w1 * A[2] + w2 * B[2]]; }
      out.push([Math.atan2(p[2], Math.hypot(p[0], p[1])) * R2D, Math.atan2(p[1], p[0]) * R2D]);
    }
    return out;
  }
  var api = { calc: calc, inverse: inverse, sphere: sphere, parseAngle: parseAngle, greatCircle: greatCircle, fmtDMS: fmtDMS, WGS84: WGS84, RADII: RADII, M_PER: M_PER, wrap180: wrap180 };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.GeoDist = api;
})(typeof window !== 'undefined' ? window : this);
