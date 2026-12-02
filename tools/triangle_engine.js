/* Elecmetric Triangle Geometry Engine (Triangle Calculator, Mode 01 to 07).
   One file, no dependencies, no DOM. Inlined into each triangle page; required by tests/triangle_test.js.

   Conventions
   - Sides a, b, c are opposite angles A, B, C. Angles are kept in radians internally, unrounded.
   - Vertices: B = (0,0), C = (a,0), A = (c cos B, c sin B).
   - Documented tolerances (relative unless stated):
       TOL_DEGENERATE  1e-12  a+b-c at or below this share of the longest side is a flat (degenerate) triangle
       TOL_ASIN        1e-12  an arcsine argument above 1 by no more than this is clamped to 1 (a right-angle SSA case)
       TOL_ANGLE_SUM   1e-12  radians, margin for "angle sum below 180 degrees"
       TOL_EQUAL_SIDES 1e-9   two sides are called equal when they differ by less than this share of the longer
       TOL_RIGHT       1e-9   an angle is called 90 degrees when it is within this many radians of pi/2
   - Nothing is silently repaired: invalid geometry returns { ok:false, error }.                                  */
(function (root) {
  'use strict';
  var PI = Math.PI, DEG = PI / 180;
  var LIM_MIN = 1e-60, LIM_MAX = 1e60;     /* a side outside this range would overflow the squared and fourth-power terms: refused, not wrapped */
  var TOL = { degenerate: 1e-12, asin: 1e-12, angleSum: 1e-12, equalSides: 1e-9, right: 1e-9 };

  /* ---------- units ---------- */
  var LEN = { mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144 };
  function lenFactor(from, to) { return LEN[from] / LEN[to]; }
  function toRad(v, unit) { return unit === 'rad' ? v : v * DEG; }
  function fromRad(v, unit) { return unit === 'rad' ? v : v / DEG; }

  /* ---------- parsing ---------- */
  /* Accepts 1.5, 1,5? no: a comma is not a decimal mark here. Accepts 1e-3, pi, pi/2, 2pi/3, π/4 for radians. */
  function parseNum(text, allowPi) {
    var s = String(text == null ? '' : text).trim().replace(/\u03c0/g, 'pi').replace(/\s+/g, '');
    if (s === '') return { empty: true };
    if (allowPi && /pi/i.test(s)) {
      var m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)?\*?pi(?:\/([+-]?(?:\d+\.?\d*|\.\d+)))?$/i.exec(s);
      if (!m) return { error: '\u2018' + text + '\u2019 is not a number. Use a number such as 1.5 or an expression such as pi/2.' };
      var k = m[1] === undefined || m[1] === '' ? 1 : parseFloat(m[1]), d = m[2] === undefined ? 1 : parseFloat(m[2]);
      if (d === 0) return { error: 'Division by zero in \u2018' + text + '\u2019.' };
      return { v: k * PI / d };
    }
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) return { error: '\u2018' + text + '\u2019 is not a number. Use digits only, for example 12.5.' };
    var v = parseFloat(s);
    if (!isFinite(v)) return { error: '\u2018' + text + '\u2019 is too large.' };
    return { v: v };
  }

  /* ---------- stable helpers ---------- */
  /* Kahan's area formula: sides sorted a >= b >= c, brackets kept as written. Stable for needle triangles. */
  function heron(a, b, c) {
    var m = Math.max(a, b, c), t = [a / m, b / m, c / m].sort(function (x, y) { return y - x; }), x = t[0], y = t[1], z = t[2];   /* scaled by the longest side, so nothing overflows */
    var q = (x + (y + z)) * (z - (x - y)) * (z + (x - y)) * (x + (y - z));
    return q <= 0 ? 0 : Math.sqrt(q) / 4 * m * m;
  }
  function acosClamp(x) { return Math.acos(x > 1 ? 1 : x < -1 ? -1 : x); }

  /* ---------- building a full triangle from a consistent set ---------- */
  function mk(a, b, c, A, B, C) { return { a: a, b: b, c: c, A: A, B: B, C: C }; }
  var SIDE = ['a', 'b', 'c'], ANG = ['A', 'B', 'C'];

  /* s - a, s - b, s - c and s for given sides, without the cancellation of s - a when a is close to b + c.
     Sorted x >= y >= z:  s-x = (z-(x-y))/2,  s-y = (z+(x-y))/2,  s-z = (x+(y-z))/2,  s = (x+(y+z))/2   (Kahan's brackets) */
  function sParts(a, b, c) {
    var idx = [0, 1, 2], v = [a, b, c];
    idx.sort(function (i, j) { return v[j] - v[i]; });
    var x = v[idx[0]], y = v[idx[1]], z = v[idx[2]], out = [0, 0, 0];
    out[idx[0]] = (z - (x - y)) / 2; out[idx[1]] = (z + (x - y)) / 2; out[idx[2]] = (x + (y - z)) / 2;
    return { sa: out[0], sb: out[1], sc: out[2], s: (x + (y + z)) / 2 };
  }
  /* SSS: half-angle form with the stable s - side values, so small angles keep their digits */
  function fromSSS(a, b, c) {
    var p = sParts(a, b, c), s = p.s, sa = p.sa, sb = p.sb, sc = p.sc;
    var A = 2 * Math.atan2(Math.sqrt(sb * sc), Math.sqrt(s * sa));
    var B = 2 * Math.atan2(Math.sqrt(sa * sc), Math.sqrt(s * sb));
    var C = 2 * Math.atan2(Math.sqrt(sa * sb), Math.sqrt(s * sc));
    var t = mk(a, b, c, A, B, C); t.mode = 'sss'; return t;
  }
  /* SAS: sides at indexes p,q with the included angle at index r (opposite the third side). */
  function fromSAS(sp, sq, R, p, q, r) {
    /* c^2 = (p - q)^2 + 4 p q sin^2(R/2): the same cosine law without the cancellation of p^2 + q^2 - 2pq cos R for a small R */
    var hs = Math.sin(R / 2), sr = Math.sqrt((sp - sq) * (sp - sq) + 4 * sp * sq * hs * hs);
    /* sq - sp cos R = (sq - sp) + 2 sp sin^2(R/2): no cancellation for a small R */
    var P = Math.atan2(sp * Math.sin(R), (sq - sp) + 2 * sp * hs * hs);
    var Q = Math.atan2(sq * Math.sin(R), (sp - sq) + 2 * sq * hs * hs);
    var S = [0, 0, 0], An = [0, 0, 0];
    S[p] = sp; S[q] = sq; S[r] = sr; An[p] = P; An[q] = Q; An[r] = R;
    return mk(S[0], S[1], S[2], An[0], An[1], An[2]);
  }
  /* All three angles known and one side: law of sines. idx is the side index, ang the angles array. */
  function fromAngles(An, idx, side) {
    var sn = sines(An[0], An[1], An[2]), k = side / sn[idx];
    return mk(k * sn[0], k * sn[1], k * sn[2], An[0], An[1], An[2]);
  }

  /* ---------- validation of the six fields ---------- */
  /* vals: { a,b,c,A,B,C } numbers or null; angles already in radians. Returns { ok, error } or { ok, kind, known } */
  function detect(vals) {
    var sides = [], angs = [], i;
    for (i = 0; i < 3; i++) { if (vals[SIDE[i]] != null) sides.push(i); if (vals[ANG[i]] != null) angs.push(i); }
    var n = sides.length + angs.length;
    if (n < 3) return { ok: false, error: 'Enter three known values (' + n + ' entered). At least one must be a side.' };
    if (n > 3) return { ok: false, error: 'Enter exactly three known values (' + n + ' entered). A triangle is fixed by three; extra values are not cross-checked. Clear the others.' };
    if (!sides.length) return { ok: false, scale: true, error: 'Three angles fix the shape of a triangle, not its size. Enter at least one side length.' };
    var kind;
    if (sides.length === 3) kind = 'SSS';
    else if (sides.length === 2) {
      var inc = 3 - sides[0] - sides[1];            /* index of the included angle (opposite the unknown side) */
      kind = angs[0] === inc ? 'SAS' : 'SSA';
    } else {
      var oppOfSide = sides[0];                      /* the side's opposite angle has the same index */
      kind = angs.indexOf(oppOfSide) >= 0 ? 'AAS' : 'ASA';
    }
    return { ok: true, kind: kind, sides: sides, angs: angs };
  }

  /* ---------- the universal solver ---------- */
  /* solve({ a,b,c,A,B,C, angleUnit:'deg'|'rad' }) -> { ok, kind, solutions:[tri...], notes:[], steps:[[]...] } */
  function solve(inp) {
    var unit = inp.angleUnit === 'rad' ? 'rad' : 'deg', vals = {}, i, k;
    for (i = 0; i < 3; i++) {
      k = SIDE[i]; vals[k] = inp[k] == null || inp[k] === '' ? null : +inp[k];
      k = ANG[i]; vals[k] = inp[k] == null || inp[k] === '' ? null : toRad(+inp[k], unit);
    }
    for (i = 0; i < 3; i++) {
      k = SIDE[i]; if (vals[k] != null) { if (!isFinite(vals[k])) return { ok: false, error: 'Side ' + k + ' is not a finite number.' }; if (vals[k] <= 0) return { ok: false, error: 'Side ' + k + ' must be greater than zero (it is ' + inp[k] + ').' }; }
      k = ANG[i]; if (vals[k] != null) {
        if (!isFinite(vals[k])) return { ok: false, error: 'Angle ' + k + ' is not a finite number.' };
        if (vals[k] <= 0) return { ok: false, error: 'Angle ' + k + ' must be greater than zero (it is ' + inp[k] + ' ' + (unit === 'rad' ? 'rad' : 'degrees') + ').' };
        if (vals[k] >= PI) return { ok: false, error: 'Angle ' + k + ' must be less than 180 degrees (pi radians); it is ' + fmt(fromRad(vals[k], 'deg')) + ' degrees.' };
      }
    }
    for (i = 0; i < 3; i++) { k = SIDE[i]; if (vals[k] != null && (vals[k] > LIM_MAX || vals[k] < LIM_MIN)) return { ok: false, error: 'Side ' + k + ' is outside the supported range 1e-60 to 1e60. Rescale the triangle (change the length unit) and solve again.' }; }
    var d = detect(vals); if (!d.ok) return d;
    var kind = d.kind, sol = [], notes = [], tri, S = d.sides, An = d.angs;

    if (kind === 'SSS') {
      var a = vals.a, b = vals.b, c = vals.c, mx = Math.max(a, b, c), gap = a + b + c - 2 * mx;
      if (gap <= 0) return { ok: false, error: 'Not a triangle: the longest side (' + fmt(mx) + ') is not shorter than the other two added together (' + fmt(a + b + c - mx) + ').', kind: kind };
      if (gap <= TOL.degenerate * mx) return { ok: false, error: 'Degenerate triangle: the two shorter sides add up to the longest side, so all three points lie on one line.', kind: kind };
      sol.push(fromSSS(a, b, c));
    } else if (kind === 'SAS') {
      var p = S[0], q = S[1], r = An[0];
      if (vals[ANG[r]] >= PI) return { ok: false, error: 'Included angle must be less than 180 degrees.', kind: kind };
      sol.push(fromSAS(vals[SIDE[p]], vals[SIDE[q]], vals[ANG[r]], p, q, r));
    } else if (kind === 'ASA' || kind === 'AAS') {
      var sum = vals[ANG[An[0]]] + vals[ANG[An[1]]];
      if (sum >= PI - TOL.angleSum) return { ok: false, error: 'The two angles add up to ' + fmt(fromRad(sum, 'deg')) + ' degrees. They must total less than 180 degrees so a third angle remains.', kind: kind };
      var third = 3 - An[0] - An[1], A3 = [0, 0, 0];
      A3[An[0]] = vals[ANG[An[0]]]; A3[An[1]] = vals[ANG[An[1]]]; A3[third] = PI - sum;
      sol.push(fromAngles(A3, S[0], vals[SIDE[S[0]]]));
    } else { /* SSA: known side x with opposite angle X, other known side y */
      var ix = An[0], X = vals[ANG[ix]], x = vals[SIDE[ix]], iy = S[0] === ix ? S[1] : S[0], y = vals[SIDE[iy]], iz = 3 - ix - iy;
      var sinY = y * Math.sin(X) / x, h = y * Math.sin(X);
      if (sinY > 1 + TOL.asin) {
        return { ok: false, kind: kind, none: true, error: 'No triangle: side ' + SIDE[ix] + ' (' + fmt(x) + ') is shorter than the height needed to reach the other side. The smallest side ' + SIDE[ix] + ' that works here is ' + fmt(h) + '.' };
      }
      var ys = [];
      if (Math.abs(sinY - 1) <= TOL.asin) { ys.push(PI / 2); notes.push('Side ' + SIDE[ix] + ' equals the height exactly, so angle ' + ANG[iy] + ' is 90 degrees and there is one (right) triangle.'); }
      else {
        var Y1 = Math.asin(sinY), Y2 = PI - Y1;
        if (X + Y1 < PI - TOL.angleSum) ys.push(Y1);
        if (X + Y2 < PI - TOL.angleSum && Math.abs(Y2 - Y1) > 1e-12) ys.push(Y2);
      }
      if (!ys.length) return { ok: false, kind: kind, none: true, error: 'No triangle satisfies these values.' };
      ys.forEach(function (Y) {
        var Z = PI - X - Y, Ar = [0, 0, 0]; Ar[ix] = X; Ar[iy] = Y; Ar[iz] = Z;
        sol.push(fromAngles(Ar, ix, x));
      });
      if (sol.length === 2) notes.push('Ambiguous case: two different triangles fit these three values. Both are shown.');
      else if (!notes.length) notes.push('Only one triangle fits: the side opposite the given angle is at least as long as the other known side, or the second angle would push the total past 180 degrees.');
      sol.ssa = { ix: ix, iy: iy, height: h, sinY: sinY };
    }
    var out = { ok: true, kind: kind, solutions: sol.map(function (t) { return analyse(t); }), notes: notes, given: { sides: S.map(function (i) { return SIDE[i]; }), angles: An.map(function (i) { return ANG[i]; }) }, ssa: sol.ssa || null };
    return out;
  }

  /* ---------- classification ---------- */
  function classify(t) {
    var m = Math.max(t.a, t.b, t.c), eq = function (u, v) { return Math.abs(u - v) <= TOL.equalSides * Math.max(u, v); };
    var ab = eq(t.a, t.b), bc = eq(t.b, t.c), ac = eq(t.a, t.c);
    var side = ab && bc ? 'Equilateral' : (ab || bc || ac) ? 'Isosceles' : 'Scalene';
    var big = Math.max(t.A, t.B, t.C), right = Math.abs(big - PI / 2) <= TOL.right;
    var ang = right ? 'Right' : big > PI / 2 ? 'Obtuse' : 'Acute';
    var special = '';
    var sorted = [t.A, t.B, t.C].sort(function (u, v) { return u - v; }).map(function (x) { return x / DEG; });
    if (side === 'Equilateral') special = 'Equilateral (equiangular, 60-60-60)';
    else if (right && Math.abs(sorted[0] - 45) < 1e-7) special = '45-45-90 right triangle';
    else if (right && Math.abs(sorted[0] - 30) < 1e-7) special = '30-60-90 right triangle';
    else if (right) {
      var s3 = [t.a, t.b, t.c].sort(function (u, v) { return u - v; }), r0 = s3[0] / s3[0];
      if (Math.abs(s3[1] / s3[0] - 4 / 3) < 1e-9 && Math.abs(s3[2] / s3[0] - 5 / 3) < 1e-9) special = '3-4-5 right triangle';
    }
    return { side: side, angle: ang, text: side + ' ' + ang.toLowerCase(), equiangular: side === 'Equilateral', special: special, right: right };
  }

  /* centroid, incentre, circumcentre, orthocentre, nine-point centre and excentres of the triangle with vertices P.A, P.B, P.C (sides a, b, c opposite A, B, C) */
  function centresOf(P, a, b, c) {
    var per = a + b + c;
    var G = [(P.A[0] + P.B[0] + P.C[0]) / 3, (P.A[1] + P.B[1] + P.C[1]) / 3];
    var I = [(a * P.A[0] + b * P.B[0] + c * P.C[0]) / per, (a * P.A[1] + b * P.B[1] + c * P.C[1]) / per];
    /* circumcentre by the standard determinant form, with the first vertex moved to the origin so large coordinates do not cancel */
    var bx = P.B[0] - P.A[0], by = P.B[1] - P.A[1], cx = P.C[0] - P.A[0], cy = P.C[1] - P.A[1];
    var D = 2 * (bx * cy - by * cx), b2 = bx * bx + by * by, c2 = cx * cx + cy * cy;
    var U = [P.A[0] + (cy * b2 - by * c2) / D, P.A[1] + (bx * c2 - cx * b2) / D];
    var H = [P.A[0] + P.B[0] + P.C[0] - 2 * U[0], P.A[1] + P.B[1] + P.C[1] - 2 * U[1]];   /* H = A + B + C - 2 O */
    var ex = function (wa, wb, wc, den) { return [(wa * P.A[0] + wb * P.B[0] + wc * P.C[0]) / den, (wa * P.A[1] + wb * P.B[1] + wc * P.C[1]) / den]; };
    return { centroid: G, incenter: I, circumcenter: U, orthocenter: H, ninePoint: [(U[0] + H[0]) / 2, (U[1] + H[1]) / 2],
             excenters: { A: ex(-a, b, c, -a + b + c), B: ex(a, -b, c, a - b + c), C: ex(a, b, -c, a + b - c) } };
  }

  /* ---------- properties of one triangle ---------- */
  /* sines without the loss near 0 or pi: an angle above 90 degrees takes its sine from the sum of the other two */
  function sines(A, B, C) {
    var an = [A, B, C], o = [0, 0, 0], i;
    for (i = 0; i < 3; i++) o[i] = an[i] <= PI / 2 ? Math.sin(an[i]) : Math.sin(an[(i + 1) % 3] + an[(i + 2) % 3]);
    return o;
  }
  /* area and s - a, s - b, s - c for a triangle built from angles (every case but SSS): from the angles and one well-conditioned ratio k = a / sin A = 2R */
  function angleParts(t) {
    var an = [t.A, t.B, t.C], sd = [t.a, t.b, t.c], sn = sines(t.A, t.B, t.C), m = 0, i;
    for (i = 1; i < 3; i++) if (Math.abs(an[i] - PI / 2) < Math.abs(an[m] - PI / 2)) m = i;
    var k = sd[m] / sn[m], hs = [0, 0, 0], hc = [0, 0, 0];
    for (i = 0; i < 3; i++) { hs[i] = Math.sin(an[i] / 2); hc[i] = Math.sin((an[(i + 1) % 3] + an[(i + 2) % 3]) / 2); }   /* cos(A/2) = sin((B+C)/2) */
    return { area: k * k / 2 * sn[0] * sn[1] * sn[2],
             sa: 2 * k * hc[0] * hs[1] * hs[2], sb: 2 * k * hc[1] * hs[0] * hs[2], sc: 2 * k * hc[2] * hs[0] * hs[1],
             s: (sd[0] + sd[1] + sd[2]) / 2 };
  }
  function analyse(t) {
    var a = t.a, b = t.b, c = t.c, A = t.A, B = t.B, C = t.C;
    var sp = t.mode === 'sss' ? sParts(a, b, c) : angleParts(t);
    var area = t.area0 != null ? t.area0 : t.mode === 'sss' ? heron(a, b, c) : sp.area, per = a + b + c, s = per / 2;
    var o = { a: a, b: b, c: c, A: A, B: B, C: C, area: area, perimeter: per, semi: s };
    o.areaSAS = 0.5 * a * b * Math.sin(C);              /* second route, kept for the self-check */
    o.ha = 2 * area / a; o.hb = 2 * area / b; o.hc = 2 * area / c;
    o.ma = 0.5 * Math.sqrt(Math.max(0, 2 * b * b + 2 * c * c - a * a));
    o.mb = 0.5 * Math.sqrt(Math.max(0, 2 * a * a + 2 * c * c - b * b));
    o.mc = 0.5 * Math.sqrt(Math.max(0, 2 * a * a + 2 * b * b - c * c));
    /* l_a = sqrt(b c ((b+c)^2 - a^2)) / (b+c), with (b+c)^2 - a^2 = (b+c+a)(b+c-a) = 2 s * 2 (s-a) */
    o.la = Math.sqrt(b * c * 4 * s * sp.sa) / (b + c);
    o.lb = Math.sqrt(a * c * 4 * s * sp.sb) / (a + c);
    o.lc = Math.sqrt(a * b * 4 * s * sp.sc) / (a + b);
    o.r = area / s; o.R = (a * b / (4 * area)) * c;
    o.ra = area / sp.sa; o.rb = area / sp.sb; o.rc = area / sp.sc;
    o.class = classify(t);
    /* coordinates: B at origin, C on the x axis */
    var P = { B: [0, 0], C: [a, 0], A: [c * Math.cos(B), c * Math.sin(B)] };
    o.pts = P;
    var cc = centresOf(P, a, b, c);
    o.centroid = cc.centroid; o.incenter = cc.incenter; o.circumcenter = cc.circumcenter; o.orthocenter = cc.orthocenter;
    o.ninePoint = cc.ninePoint; o.ninePointR = o.R / 2; o.excenters = cc.excenters;
    return o;
  }

  /* ---------- formatting helpers shared by the pages ---------- */
  function fmt(v, dp) {
    if (v == null || !isFinite(v)) return String(v);
    dp = dp == null ? 6 : dp;
    var av = Math.abs(v);
    if (av !== 0 && (av >= 1e9 || av < 1e-6)) return v.toExponential(Math.min(dp, 8)).replace(/\.?0+e/, 'e');
    var s = v.toFixed(dp);
    if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return s === '-0' ? '0' : s;
  }

  /* ---------- scaled SVG diagram (pure string) ----------
     opts: { w,h, unit:'deg'|'rad', dp, labels:true, angles:true, tickEqual:true, altitudes, medians, bisectors, centres, incircle, circumcircle, coords } */
  /* label with a white halo drawn as a separate element underneath (works in every SVG renderer) */
  function lab(x, y, size, wt, fill, txt) {
    var at = ' x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="middle" font-size="' + size + '"' + (wt ? ' font-weight="' + wt + '"' : '');
    return '<text' + at + ' fill="#fff" stroke="#fff" stroke-width="3.5" stroke-linejoin="round">' + txt + '</text><text' + at + ' fill="' + fill + '">' + txt + '</text>';
  }
  /* the window of the plane that a diagram of t needs: [xmin, xmax, ymin, ymax], covering the vertices and whatever extra points and circles the options draw */
  function svgBounds(t, o) {
    o = o || {}; var P = t.pts, xs = [P.A[0], P.B[0], P.C[0]], ys = [P.A[1], P.B[1], P.C[1]];
    var ex = [Math.min.apply(0, xs), Math.max.apply(0, xs), Math.min.apply(0, ys), Math.max.apply(0, ys)];
    var extra = [];                                   /* points that are drawn outside the triangle must stay inside the picture */
    if (o.centres) extra.push(t.centroid, t.incenter, t.circumcenter, t.orthocenter);
    if (o.altitudes) { [['A', 'B', 'C'], ['B', 'A', 'C'], ['C', 'A', 'B']].forEach(function (z) { var v = P[z[0]], p0 = P[z[1]], r0 = P[z[2]], dx = r0[0] - p0[0], dy = r0[1] - p0[1], tt = ((v[0] - p0[0]) * dx + (v[1] - p0[1]) * dy) / (dx * dx + dy * dy); extra.push([p0[0] + tt * dx, p0[1] + tt * dy]); }); }
    extra.forEach(function (q) { ex[0] = Math.min(ex[0], q[0]); ex[1] = Math.max(ex[1], q[0]); ex[2] = Math.min(ex[2], q[1]); ex[3] = Math.max(ex[3], q[1]); });
    var circs = [];
    if (o.circumcircle) circs.push([t.circumcenter, t.R]);
    if (o.ninepoint) circs.push([t.ninePoint, t.R / 2]);
    if (o.excircles) { circs.push([t.excenters.A, t.ra], [t.excenters.B, t.rb], [t.excenters.C, t.rc]); }
    circs.forEach(function (z) { ex[0] = Math.min(ex[0], z[0][0] - z[1]); ex[1] = Math.max(ex[1], z[0][0] + z[1]); ex[2] = Math.min(ex[2], z[0][1] - z[1]); ex[3] = Math.max(ex[3], z[0][1] + z[1]); });
    return ex;
  }
  /* o.view = [xmin, xmax, ymin, ymax] fixes the window (zoom and pan); otherwise the window fits the drawing. The root carries data-map="ox,oy,scale,width,height" so a page can turn a pointer position back into plane coordinates. */
  function svg(t, o) {
    o = o || {}; var W = o.w || 520, Hh = o.h || 340, pad = 46, P = t.pts;
    var ex = o.view ? o.view.slice() : svgBounds(t, o);
    var bw = ex[1] - ex[0], bh = ex[3] - ex[2], sc = Math.min((W - 2 * pad) / bw, (Hh - 2 * pad) / bh);
    var ox = (W - bw * sc) / 2 - ex[0] * sc, oy = (Hh + bh * sc) / 2 + ex[2] * sc;
    var X = function (p) { return ox + p[0] * sc; }, Y = function (p) { return oy - p[1] * sc; };
    var dp = o.dp == null ? 4 : o.dp, u = o.unit === 'rad' ? 'rad' : 'deg';
    var e = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); };
    var q = function (p) { return X(p).toFixed(2) + ',' + Y(p).toFixed(2); };
    var g = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + Hh + '" data-map="' + [ox, oy, sc, W, Hh].join(',') + '" class="tri-svg" role="img" aria-label="' + e(o.alt || ('Triangle drawn to scale: ' + t.class.text)) + '" font-family="system-ui,sans-serif">';
    var gridStep = 0;
    if (o.grid) {                                     /* scale grid on "nice" steps (1, 2, 5 times a power of ten) over the visible window, with the numbers on the edges */
      var gx0 = -ox / sc, gx1 = (W - ox) / sc, gy0 = (oy - Hh) / sc, gy1 = oy / sc, span = Math.max(gx1 - gx0, gy1 - gy0), raw = span / 9, mag = Math.pow(10, Math.floor(Math.log10(raw))), rr = raw / mag;
      var mant = rr < 1.5 ? 1 : rr < 3.5 ? 2 : rr < 7.5 ? 5 : 10, step = mant * mag, gi, kk = Math.round(Math.log10(mag));
      gridStep = step;
      /* labels are multiples of the step, so they need exactly -k decimals (step = mantissa x 10^k); extreme magnitudes use exponent form so no digit is lost */
      var glab = function (i2) { var v = i2 * mant; if (v === 0) return '0'; return (kk < -6 || kk > 9) ? v + 'e' + kk : (kk >= 0 ? String(v * Math.pow(10, kk)) : (v * Math.pow(10, kk)).toFixed(-kk)); };
      for (gi = Math.ceil(gx0 / step); gi <= Math.floor(gx1 / step) && gi - Math.ceil(gx0 / step) < 80; gi++) { var gxv = gi * step, sx = ox + gxv * sc; g += '<line x1="' + sx.toFixed(1) + '" y1="0" x2="' + sx.toFixed(1) + '" y2="' + Hh + '" stroke="' + (gi === 0 ? '#9FB0CF' : '#DCE3F0') + '" stroke-width="' + (gi === 0 ? 1.2 : 0.8) + '"/><text x="' + (sx + 2).toFixed(1) + '" y="' + (Hh - 3) + '" font-size="9.5" fill="#6A7C9F">' + glab(gi) + '</text>'; }
      for (gi = Math.ceil(gy0 / step); gi <= Math.floor(gy1 / step) && gi - Math.ceil(gy0 / step) < 80; gi++) { var gyv = gi * step, sy = oy - gyv * sc; g += '<line x1="0" y1="' + sy.toFixed(1) + '" x2="' + W + '" y2="' + sy.toFixed(1) + '" stroke="' + (gi === 0 ? '#9FB0CF' : '#DCE3F0') + '" stroke-width="' + (gi === 0 ? 1.2 : 0.8) + '"/><text x="3" y="' + (sy - 2).toFixed(1) + '" font-size="9.5" fill="#6A7C9F">' + glab(gi) + '</text>'; }
    }
    var line = function (p, r, col, dash, wd) { return '<line x1="' + X(p).toFixed(2) + '" y1="' + Y(p).toFixed(2) + '" x2="' + X(r).toFixed(2) + '" y2="' + Y(r).toFixed(2) + '" stroke="' + col + '" stroke-width="' + (wd || 1.5) + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>'; };
    var dot = function (p, col, lab) { return '<circle cx="' + X(p).toFixed(2) + '" cy="' + Y(p).toFixed(2) + '" r="3.5" fill="' + col + '"/>' + (lab ? '<text x="' + (X(p) + 6).toFixed(1) + '" y="' + (Y(p) - 6).toFixed(1) + '" font-size="11" fill="' + col + '">' + lab + '</text>' : ''); };
    var foot = function (V, p, r) { var dx = r[0] - p[0], dy = r[1] - p[1], tt = ((V[0] - p[0]) * dx + (V[1] - p[1]) * dy) / (dx * dx + dy * dy); return [p[0] + tt * dx, p[1] + tt * dy]; };
    if (o.circumcircle) g += '<circle cx="' + X(t.circumcenter).toFixed(2) + '" cy="' + Y(t.circumcenter).toFixed(2) + '" r="' + (t.R * sc).toFixed(2) + '" fill="none" stroke="#0062DE" stroke-width="1.2" stroke-dasharray="5 4"/>';
    if (o.excircles) [['A', t.ra], ['B', t.rb], ['C', t.rc]].forEach(function (z) { g += '<circle cx="' + X(t.excenters[z[0]]).toFixed(2) + '" cy="' + Y(t.excenters[z[0]]).toFixed(2) + '" r="' + (z[1] * sc).toFixed(2) + '" fill="none" stroke="#1B7F4B" stroke-width="1" stroke-dasharray="2 3"/>'; });
    if (o.ninepoint) g += '<circle cx="' + X(t.ninePoint).toFixed(2) + '" cy="' + Y(t.ninePoint).toFixed(2) + '" r="' + (t.R / 2 * sc).toFixed(2) + '" fill="none" stroke="#7A3E9D" stroke-width="1.3" stroke-dasharray="7 3"/>';
    if (o.incircle) g += '<circle cx="' + X(t.incenter).toFixed(2) + '" cy="' + Y(t.incenter).toFixed(2) + '" r="' + (t.r * sc).toFixed(2) + '" fill="none" stroke="#B34A00" stroke-width="1.4"/>';
    g += '<polygon points="' + q(P.A) + ' ' + q(P.B) + ' ' + q(P.C) + '" fill="rgba(4,59,121,.08)" stroke="#043B79" stroke-width="2.2" stroke-linejoin="round"/>';
    if (o.radii) {
      var tc = t.touchPts || (function () { var out = []; [['B', 'C'], ['A', 'C'], ['A', 'B']].forEach(function (z) { var p0 = P[z[0]], r0 = P[z[1]], dx = r0[0] - p0[0], dy = r0[1] - p0[1], tt = ((t.incenter[0] - p0[0]) * dx + (t.incenter[1] - p0[1]) * dy) / (dx * dx + dy * dy); out.push([p0[0] + tt * dx, p0[1] + tt * dy]); }); return out; })();
      tc.forEach(function (q) { g += line(t.incenter, q, '#B34A00', '', 1.3) + '<circle cx="' + X(q).toFixed(2) + '" cy="' + Y(q).toFixed(2) + '" r="3" fill="#B34A00"/>'; });
      ['A', 'B', 'C'].forEach(function (k) { g += line(t.circumcenter, P[k], '#0062DE', '3 3', 1.1); });
    }
    if (o.altitudes) { g += line(P.A, foot(P.A, P.B, P.C), '#B34A00', '4 3') + line(P.B, foot(P.B, P.A, P.C), '#B34A00', '4 3') + line(P.C, foot(P.C, P.A, P.B), '#B34A00', '4 3'); }
    if (o.medians) { var m = function (p, r) { return [(p[0] + r[0]) / 2, (p[1] + r[1]) / 2]; }; g += line(P.A, m(P.B, P.C), '#1B7F4B', '') + line(P.B, m(P.A, P.C), '#1B7F4B', '') + line(P.C, m(P.A, P.B), '#1B7F4B', ''); }
    if (o.bisectors) { var bs = function (V, p, r, wp, wr) { return [(wp * p[0] + wr * r[0]) / (wp + wr), (wp * p[1] + wr * r[1]) / (wp + wr)]; }; g += line(P.A, bs(P.A, P.B, P.C, t.c, t.b), '#7A3E9D', '2 2') + line(P.B, bs(P.B, P.A, P.C, t.c, t.a), '#7A3E9D', '2 2') + line(P.C, bs(P.C, P.A, P.B, t.b, t.a), '#7A3E9D', '2 2'); }
    if (o.euler && Math.hypot(t.orthocenter[0] - t.circumcenter[0], t.orthocenter[1] - t.circumcenter[1]) * sc >= 3) {   /* a line shorter than 3 px (an almost equilateral triangle) would only be a speck */ var ea = t.circumcenter, eb = t.orthocenter, ed = [eb[0] - ea[0], eb[1] - ea[1]]; g += line([ea[0] - ed[0] * 0.25, ea[1] - ed[1] * 0.25], [eb[0] + ed[0] * 0.25, eb[1] + ed[1] * 0.25], '#7A3E9D', '9 4 2 4', 1.2); }
    if (o.centres) { g += dot(t.centroid, '#1B7F4B', 'G') + dot(t.incenter, '#B34A00', 'I') + dot(t.circumcenter, '#0062DE', 'O') + dot(t.orthocenter, '#7A3E9D', 'H') + (o.ninepoint ? dot(t.ninePoint, '#7A3E9D', 'N') : ''); }
    /* right-angle marker, equal-side ticks, angle arcs */
    var V = { A: P.A, B: P.B, C: P.C }, Nm = { A: [P.B, P.C], B: [P.A, P.C], C: [P.A, P.B] }, ang = { A: t.A, B: t.B, C: t.C };
    var cent = [(P.A[0] + P.B[0] + P.C[0]) / 3, (P.A[1] + P.B[1] + P.C[1]) / 3];
    ['A', 'B', 'C'].forEach(function (k) {
      var v = V[k], n1 = Nm[k][0], n2 = Nm[k][1], d1 = [n1[0] - v[0], n1[1] - v[1]], d2 = [n2[0] - v[0], n2[1] - v[1]], l1 = Math.hypot(d1[0], d1[1]), l2 = Math.hypot(d2[0], d2[1]);
      var u1 = [d1[0] / l1, d1[1] / l1], u2 = [d2[0] / l2, d2[1] / l2], rr = Math.min(l1, l2) * sc * 0.22; rr = Math.max(14, Math.min(rr, 30));
      var ok = Math.abs(ang[k] - PI / 2) <= TOL.right;
      var p1 = [X(v) + u1[0] * rr, Y(v) - u1[1] * rr], p2 = [X(v) + u2[0] * rr, Y(v) - u2[1] * rr];
      if (ok) { var p3 = [p1[0] + (p2[0] - X(v)), p1[1] + (p2[1] - Y(v))]; g += '<polyline points="' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' ' + p3[0].toFixed(1) + ',' + p3[1].toFixed(1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1) + '" fill="none" stroke="#B34A00" stroke-width="1.5"/>'; }
      else if (o.angles !== false) {
        var cross = u1[0] * u2[1] - u1[1] * u2[0], sw = cross > 0 ? 0 : 1; /* screen y is flipped, so sign inverts */
        g += '<path d="M' + p1[0].toFixed(1) + ',' + p1[1].toFixed(1) + ' A' + rr + ',' + rr + ' 0 0 ' + (cross > 0 ? 0 : 1) + ' ' + p2[0].toFixed(1) + ',' + p2[1].toFixed(1) + '" fill="none" stroke="#B34A00" stroke-width="1.3"/>';
      }
    });
    if (o.tickEqual !== false) {
      var sd = [['a', P.B, P.C], ['b', P.A, P.C], ['c', P.A, P.B]], sl = { a: t.a, b: t.b, c: t.c }, grp = [];
      sd.forEach(function (s) { var gi = -1; grp.forEach(function (G2, i) { if (Math.abs(sl[G2[0]] - sl[s[0]]) <= TOL.equalSides * Math.max(sl[G2[0]], sl[s[0]])) gi = i; }); if (gi < 0) grp.push([s[0]]); else grp[gi].push(s[0]); });
      var n = 0; grp.forEach(function (G2) { if (G2.length < 2) return; n++; G2.forEach(function (k) { var s = sd.filter(function (z) { return z[0] === k; })[0], mp = [(s[1][0] + s[2][0]) / 2, (s[1][1] + s[2][1]) / 2], dx = s[2][0] - s[1][0], dy = s[2][1] - s[1][1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, tx = dx / l, ty = dy / l;
        for (var i = 0; i < n; i++) { var off = (i - (n - 1) / 2) * 5, cx = X(mp) + tx * off * 1, cy = Y(mp) - ty * off; g += '<line x1="' + (cx - nx * 5).toFixed(1) + '" y1="' + (cy + ny * 5).toFixed(1) + '" x2="' + (cx + nx * 5).toFixed(1) + '" y2="' + (cy - ny * 5).toFixed(1) + '" stroke="#043B79" stroke-width="1.6"/>'; } }); });
    }
    if (o.labels !== false) {
      ['A', 'B', 'C'].forEach(function (k) {
        var v = V[k], dx = X(v) - X(cent), dy = Y(v) - Y(cent), l = Math.hypot(dx, dy) || 1;
        if (o.vertexLabels !== false) g += lab(X(v) + dx / l * 15, Y(v) + dy / l * 15 + 5, 17, 700, '#0A2347', k);
        if (o.angles !== false) {
          var n1 = Nm[k][0], n2 = Nm[k][1], bx = (n1[0] - v[0]) / Math.hypot(n1[0] - v[0], n1[1] - v[1]) + (n2[0] - v[0]) / Math.hypot(n2[0] - v[0], n2[1] - v[1]), by = (n1[1] - v[1]) / Math.hypot(n1[0] - v[0], n1[1] - v[1]) + (n2[1] - v[1]) / Math.hypot(n2[0] - v[0], n2[1] - v[1]), bl = Math.hypot(bx, by) || 1;
          var txt = Math.abs(ang[k] - PI / 2) <= TOL.right ? '90' + (u === 'deg' ? '\u00b0' : '') : fmt(fromRad(ang[k], u), Math.min(dp, 2)) + (u === 'deg' ? '\u00b0' : ' rad');
          var dd = Math.min(Math.max(40, 22 / Math.sin(ang[k] / 2)), 0.5 * Math.min(Math.hypot(n1[0] - v[0], n1[1] - v[1]), Math.hypot(n2[0] - v[0], n2[1] - v[1])) * sc); dd = Math.max(dd, 34);
          g += lab(X(v) + bx / bl * dd, Y(v) - by / bl * dd + 4, 11.5, 0, '#B34A00', txt);
        }
      });
      if (o.sides !== false) [['a', P.B, P.C], ['b', P.A, P.C], ['c', P.A, P.B]].forEach(function (s) {
        var mp = [(s[1][0] + s[2][0]) / 2, (s[1][1] + s[2][1]) / 2], ex2 = X(s[2]) - X(s[1]), ey2 = Y(s[2]) - Y(s[1]), l = Math.hypot(ex2, ey2) || 1, nx = -ey2 / l, ny = ex2 / l;
        if (nx * (X(mp) - X(cent)) + ny * (Y(mp) - Y(cent)) < 0) { nx = -nx; ny = -ny; }          /* outward normal */
        g += lab(X(mp) + nx * 17, Y(mp) + ny * 17 + 4, 12, 600, '#043B79', o.sideLabels === false ? s[0] : s[0] + ' = ' + fmt(t[s[0]], Math.min(dp, 4)) + (o.lenUnit ? ' ' + o.lenUnit : ''));
      });
    }
    if (o.coords) { ['A', 'B', 'C'].forEach(function (k) { var dx = X(V[k]) - X(cent), dy = Y(V[k]) - Y(cent), l = Math.hypot(dx, dy) || 1; g += lab(X(V[k]) + dx / l * 20, Y(V[k]) + dy / l * 34 + 4, 10, 0, '#4B5F86', '(' + fmt(V[k][0], 3) + ', ' + fmt(V[k][1], 3) + ')'); }); }
    if (o.handles) { g += '<g class="tri-handles">'; ['A', 'B', 'C'].forEach(function (k) { g += '<circle class="tri-h" data-v="' + k + '" cx="' + X(V[k]).toFixed(2) + '" cy="' + Y(V[k]).toFixed(2) + '" r="15" fill="rgba(179,74,0,.001)" stroke="none" tabindex="0" role="button" aria-label="Vertex ' + k + ' at (' + fmt(V[k][0], 4) + ', ' + fmt(V[k][1], 4) + '). Drag it, or use the arrow keys to move it." style="cursor:grab"/>'; }); g += '</g>'; }
    g += '</svg>';
    return gridStep ? g.replace('class="tri-svg"', 'data-step="' + gridStep + '" class="tri-svg"') : g;
  }


  /* ---------- exact radical results (integers or up to 2 decimals only) ---------- */
  function scaleInts(vals) {      /* -> { k, ints } with every value times 10^k an integer (k = 0..2) and at most 20000, or null */
    for (var k = 0; k <= 2; k++) {
      var f = Math.pow(10, k), ok = vals.every(function (v) { var x = v * f; return isFinite(v) && v > 0 && Math.abs(x - Math.round(x)) < 1e-9 * Math.max(1, x) && Math.round(x) <= 20000; });
      if (ok) return { k: k, f: f, ints: vals.map(function (v) { return Math.round(v * f); }) };
    }
    return null;
  }
  function gcd(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { var t = a % b; a = b; b = t; } return a; }
  function isqrtBig(n) { if (n < 2n) return n; var x = BigInt(Math.floor(Math.sqrt(Number(n)))); while (x * x > n) x--; while ((x + 1n) * (x + 1n) <= n) x++; return x; }
  /* sqrt(N) = m * sqrt(r), r square-free */
  function simplifySqrt(N) {
    var m = 1n, sf = 1n, w = N, p = 2n;
    while (p * p * p <= w) {                        /* strip every small prime completely; what is left has at most two prime factors */
      var e = 0; while (w % p === 0n) { w /= p; e++; }
      if (e) { m *= p ** BigInt(e >> 1); if (e & 1) sf *= p; }
      p += p === 2n ? 1n : 2n;
    }
    var q = isqrtBig(w); if (q * q === w) { m *= q; w = 1n; }
    return [m, sf * w];
  }
  function radText(m, r, d) {      /* m sqrt(r) / d, reduced */
    var g = gcd(m, d); m /= g; d /= g;
    if (r === 1n) return d === 1n ? String(m) : m + '/' + d;
    var core = (m === 1n ? '' : String(m)) + '\u221a' + r;
    return d === 1n ? core : '(' + core + ')/' + d;
  }
  /* exact area of a triangle with integer or short-decimal sides: area = sqrt(16 A^2) / 4, 16 A^2 = (a+b+c)(-a+b+c)(a-b+c)(a+b-c) */
  function exactArea(a, b, c) {
    var sc = scaleInts([a, b, c]); if (!sc) return null;
    var x = BigInt(sc.ints[0]), y = BigInt(sc.ints[1]), z = BigInt(sc.ints[2]), N = (x + y + z) * (-x + y + z) * (x - y + z) * (x + y - z);
    if (N <= 0n) return null;
    var sm = simplifySqrt(N), f = BigInt(Math.round(sc.f)), d = 4n * f * f, t = radText(sm[0], sm[1], d);
    return { text: t, units: sc.k ? '' : '' };
  }
  /* exact third side for SAS when the included angle is 60, 90 or 120 degrees: c^2 = p^2 + q^2 - 2 p q cos C */
  function exactSAS(p, q, Cdeg) {
    var kind = Math.abs(Cdeg - 60) < 1e-9 ? 60 : Math.abs(Cdeg - 90) < 1e-9 ? 90 : Math.abs(Cdeg - 120) < 1e-9 ? 120 : 0; if (!kind) return null;
    var sc = scaleInts([p, q]); if (!sc) return null;
    var x = BigInt(sc.ints[0]), y = BigInt(sc.ints[1]), N = kind === 60 ? x * x + y * y - x * y : kind === 90 ? x * x + y * y : x * x + y * y + x * y;
    var sm = simplifySqrt(N), f = BigInt(Math.round(sc.f));
    return { text: radText(sm[0], sm[1], f), sq: kind === 60 ? 'p\u00b2 + q\u00b2 \u2212 pq' : kind === 90 ? 'p\u00b2 + q\u00b2' : 'p\u00b2 + q\u00b2 + pq', N: N, f: f };
  }

  /* ---------- right triangle (Mode 02) ----------
     The right angle is C. Legs a, b; hypotenuse c; acute angles A (opposite a) and B (opposite b).
     solveRight({ a,b,c,A,B,K,P, angleUnit }) takes exactly TWO of: a, b, c, A, B, K (area), P (perimeter). */
  var RKEYS = ['a', 'b', 'c', 'A', 'B', 'K', 'P'];
  function solveRight(inp) {
    var unit = inp.angleUnit === 'rad' ? 'rad' : 'deg', v = {}, names = [], i, k;
    for (i = 0; i < RKEYS.length; i++) { k = RKEYS[i]; v[k] = inp[k] == null || inp[k] === '' ? null : +inp[k]; if (v[k] != null) names.push(k); }
    var fail = function (m, extra) { var o = { ok: false, error: m }; if (extra) for (var q in extra) o[q] = extra[q]; return o; };
    var lab = { a: 'Leg a', b: 'Leg b', c: 'Hypotenuse c', K: 'Area', P: 'Perimeter' };
    for (i = 0; i < names.length; i++) {
      k = names[i];
      if (!isFinite(v[k])) return fail((lab[k] || 'Angle ' + k) + ' is not a finite number.');
      if (k === 'A' || k === 'B') {
        var r = toRad(v[k], unit);
        if (r <= 0) return fail('Angle ' + k + ' must be greater than zero (it is ' + inp[k] + ').');
        if (r >= PI / 2) return fail('Angle ' + k + ' must be less than 90 degrees. The right angle is already 90 degrees, so each acute angle is smaller.');
        v[k] = r;
      } else {
        if (v[k] <= 0) return fail(lab[k] + ' must be greater than zero (it is ' + inp[k] + ').');
        var lim = k === 'K' ? [LIM_MIN * LIM_MIN, LIM_MAX * LIM_MAX] : [LIM_MIN, LIM_MAX];
        if (v[k] < lim[0] || v[k] > lim[1]) return fail(lab[k] + ' is outside the supported range. Rescale the triangle (change the length unit) and solve again.');
      }
    }
    if (names.length < 2) return fail('Enter two known values (' + names.length + ' entered).');
    if (names.length > 2) return fail('Enter exactly two known values (' + names.length + ' entered). A right triangle is fixed by two; extra values are not cross-checked. Clear the others.');
    if (v.A != null && v.B != null) return fail('The two acute angles of a right triangle always add up to 90 degrees, so they fix the shape but not the size. Enter one side, the area or the perimeter with one angle.', { scale: true });
    var key = names.join(','), a, b, c, notes = [], sw = false;
    var tn = Math.tan, sn = Math.sin, cs = Math.cos;
    var legC = function (x, h, nm) { if (h <= x) return fail('The hypotenuse c (' + fmt(h) + ') must be longer than leg ' + nm + ' (' + fmt(x) + ').'); return Math.sqrt((h - x) * (h + x)); };
    switch (key) {
      case 'a,b': a = v.a; b = v.b; c = Math.hypot(a, b); break;
      case 'a,c': a = v.a; c = v.c; b = legC(a, c, 'a'); if (b.ok === false) return b; break;
      case 'b,c': b = v.b; c = v.c; a = legC(b, c, 'b'); if (a.ok === false) return a; break;
      case 'a,A': a = v.a; c = a / sn(v.A); b = a / tn(v.A); break;
      case 'a,B': a = v.a; b = a * tn(v.B); c = a / cs(v.B); break;
      case 'b,A': b = v.b; a = b * tn(v.A); c = b / cs(v.A); break;
      case 'b,B': b = v.b; a = b / tn(v.B); c = b / sn(v.B); break;
      case 'c,A': c = v.c; a = c * sn(v.A); b = c * cs(v.A); break;
      case 'c,B': c = v.c; b = c * sn(v.B); a = c * cs(v.B); break;
      case 'a,K': a = v.a; b = 2 * v.K / a; c = Math.hypot(a, b); break;
      case 'b,K': b = v.b; a = 2 * v.K / b; c = Math.hypot(a, b); break;
      case 'c,K': {
        c = v.c; var d2 = c * c - 4 * v.K, tl = 1e-12 * c * c;
        if (d2 < -tl) return fail('No right triangle: the largest area a right triangle can have with hypotenuse ' + fmt(c) + ' is c\u00b2/4 = ' + fmt(c * c / 4) + ' (the isosceles one), and ' + fmt(v.K) + ' is more.', { none: true });
        var sum = Math.sqrt(c * c + 4 * v.K), df = Math.sqrt(Math.max(0, d2)); a = (sum + df) / 2; b = (sum - df) / 2; sw = true;
        if (d2 <= tl) notes.push('The area equals c\u00b2/4, so the legs are equal (isosceles right triangle).'); break; }
      case 'A,K': a = Math.sqrt(2 * v.K * tn(v.A)); b = 2 * v.K / a; c = Math.hypot(a, b); break;
      case 'B,K': b = Math.sqrt(2 * v.K * tn(v.B)); a = 2 * v.K / b; c = Math.hypot(a, b); break;
      case 'a,P': a = v.a; if (v.P <= 2 * a) return fail('No right triangle: the perimeter (' + fmt(v.P) + ') must exceed twice the leg (' + fmt(2 * a) + ').', { none: true }); b = v.P * (v.P - 2 * a) / (2 * (v.P - a)); c = v.P - a - b; break;
      case 'b,P': b = v.b; if (v.P <= 2 * b) return fail('No right triangle: the perimeter (' + fmt(v.P) + ') must exceed twice the leg (' + fmt(2 * b) + ').', { none: true }); a = v.P * (v.P - 2 * b) / (2 * (v.P - b)); c = v.P - a - b; break;
      case 'c,P': {
        c = v.c; var s1 = v.P - c;
        if (s1 <= c) return fail('No right triangle: the perimeter (' + fmt(v.P) + ') must exceed twice the hypotenuse (' + fmt(2 * c) + ').', { none: true });
        var dd = 2 * c * c - s1 * s1;
        if (dd < -1e-12 * c * c) return fail('No right triangle: with hypotenuse ' + fmt(c) + ' the perimeter cannot exceed c(1 + \u221a2) = ' + fmt(c * (1 + Math.SQRT2)) + ' (the isosceles one).', { none: true });
        /* a and b are the roots of t^2 - s1 t + ab with ab = (s1^2 - c^2) / 2, so the discriminant is 2c^2 - s1^2 */
        var dsc = Math.sqrt(Math.max(0, dd)); a = (s1 + dsc) / 2; b = (s1 - dsc) / 2; sw = true;
        if (dd <= 1e-12 * c * c) notes.push('The perimeter is c(1 + \u221a2), so the legs are equal (isosceles right triangle).'); break; }
      case 'A,P': c = v.P / (1 + sn(v.A) + cs(v.A)); a = c * sn(v.A); b = c * cs(v.A); break;
      case 'B,P': c = v.P / (1 + sn(v.B) + cs(v.B)); b = c * sn(v.B); a = c * cs(v.B); break;
      case 'K,P': {
        var S1 = (v.P * v.P + 4 * v.K) / (2 * v.P), D = S1 * S1 - 8 * v.K;
        if (D < -1e-12 * S1 * S1) return fail('No right triangle has area ' + fmt(v.K) + ' and perimeter ' + fmt(v.P) + ': for this perimeter the area cannot exceed ' + fmt(v.P * v.P / (4 * (3 + 2 * Math.SQRT2))) + ' (the isosceles right triangle).', { none: true });
        var Dq = Math.sqrt(Math.max(0, D)); a = (S1 + Dq) / 2; b = (S1 - Dq) / 2; c = v.P - S1; sw = true;
        if (D <= 1e-12 * S1 * S1) notes.push('The area is the largest possible for this perimeter, so the legs are equal (isosceles right triangle).'); break; }
      default: return fail('These two values do not determine a right triangle.');
    }
    if (!(a > 0 && b > 0 && c > 0 && isFinite(a + b + c))) return fail('These two values do not give a valid right triangle.', { none: true });
    if (sw) notes.push('The legs are labelled so that a is the longer one. Swapping them gives the same triangle mirrored.');
    var Ang = v.A != null ? v.A : Math.atan2(a, b), Bng = v.B != null ? v.B : (v.A != null ? PI / 2 - v.A : Math.atan2(b, a));
    var t = analyse(mk(a, b, c, Ang, Bng, PI / 2));
    var rat = { A: null, B: null };
    rat.A = { sin: a / c, cos: b / c, tan: a / b, csc: c / a, sec: c / b, cot: b / a };
    rat.B = { sin: b / c, cos: a / c, tan: b / a, csc: c / b, sec: c / a, cot: a / b };
    var extra = { altitude: a * b / c, segB: a * a / c, segA: b * b / c, median: c / 2 };
    var tri = pythTriple(a, b, c);
    return { ok: true, kind: 'RIGHT', pair: key, given: names, solution: t, ratios: rat, extra: extra, triple: tri, notes: notes };
  }
  /* integer sides forming a Pythagorean triple -> { text, primitive } */
  function pythTriple(a, b, c) {
    var sc = scaleInts([a, b, c]); if (!sc || sc.k) return null;
    var x = BigInt(sc.ints[0]), y = BigInt(sc.ints[1]), z = BigInt(sc.ints[2]);
    if (x * x + y * y !== z * z) return null;
    var g = gcd(gcd(x, y), z), s = [x, y, z].sort(function (p, q) { return p < q ? -1 : p > q ? 1 : 0; });
    return { text: '(' + s.join(', ') + ')', primitive: g === 1n, factor: String(g) };
  }
  /* exact third side by Pythagoras: kind 'hyp' = sqrt(x^2 + y^2) from two legs; 'leg' = sqrt(x^2 - y^2) from hypotenuse x and leg y */
  function exactPyth(kind, x, y) {
    var sc = scaleInts([x, y]); if (!sc) return null;
    var X = BigInt(sc.ints[0]), Y = BigInt(sc.ints[1]), N = kind === 'hyp' ? X * X + Y * Y : X * X - Y * Y;
    if (N <= 0n) return null;
    var sm = simplifySqrt(N); return { text: radText(sm[0], sm[1], BigInt(Math.round(sc.f))), N: N, f: BigInt(Math.round(sc.f)) };
  }

  /* ---------- area and perimeter (Mode 03) ---------- */
  var AREA_UNITS = [['mm\u00b2', 1e-6], ['cm\u00b2', 1e-4], ['m\u00b2', 1], ['km\u00b2', 1e6], ['in\u00b2', 0.0254 * 0.0254], ['ft\u00b2', 0.3048 * 0.3048], ['yd\u00b2', 0.9144 * 0.9144], ['acre', 4046.8564224], ['hectare', 10000]];
  var LEN_UNITS = [['mm', 0.001], ['cm', 0.01], ['m', 1], ['km', 1000], ['in', 0.0254], ['ft', 0.3048], ['yd', 0.9144]];
  /* an area in the square of the length unit `from`, expressed in every unit of the table */
  function areaUnits(area, from) { var m2 = area * LEN[from] * LEN[from]; return AREA_UNITS.map(function (u) { return [u[0], m2 / u[1]]; }); }
  function lenUnits(len, from) { var m = len * LEN[from]; return LEN_UNITS.map(function (u) { return [u[0], m / u[1]]; }); }

  function scaleAny(vals, maxAbs) {     /* like scaleInts but zero and negative values are allowed (coordinates) */
    for (var k = 0; k <= 2; k++) {
      var f = Math.pow(10, k), ok = vals.every(function (v) { var x = v * f; return isFinite(v) && Math.abs(x - Math.round(x)) < 1e-9 * Math.max(1, Math.abs(x)) && Math.abs(Math.round(x)) <= maxAbs; });
      if (ok) return { k: k, f: f, ints: vals.map(function (v) { return Math.round(v * f); }) };
    }
    return null;
  }
  function exactRational(m, d) { return radText(m < 0n ? -m : m, 1n, d); }
  /* exact area 1/2 b h for integer or short-decimal values */
  function exactBH(b, h) { var sc = scaleInts([b, h]); if (!sc) return null; var f = BigInt(Math.round(sc.f)); return { text: exactRational(BigInt(sc.ints[0]) * BigInt(sc.ints[1]), 2n * f * f) }; }
  /* exact area 1/2 p q sin C when sin C is a surd: C = 30, 45, 60, 90, 120, 135, 150 degrees */
  function exactSASArea(p, q, Cdeg) {
    var tab = [[30, 1n, 1n, 2n], [150, 1n, 1n, 2n], [90, 1n, 1n, 1n], [45, 1n, 2n, 2n], [135, 1n, 2n, 2n], [60, 1n, 3n, 2n], [120, 1n, 3n, 2n]], row = null, i;
    for (i = 0; i < tab.length; i++) if (Math.abs(Cdeg - tab[i][0]) < 1e-9) row = tab[i];
    if (!row) return null;
    var sc = scaleInts([p, q]); if (!sc) return null; var f = BigInt(Math.round(sc.f));
    return { text: radText(BigInt(sc.ints[0]) * BigInt(sc.ints[1]) * row[1], row[2], 2n * f * f * row[3]) };
  }
  /* exact area from three points with integer or short-decimal coordinates (shoelace) */
  function exactShoelace(P) {
    var sc = scaleAny([P[0][0], P[0][1], P[1][0], P[1][1], P[2][0], P[2][1]], 10000000); if (!sc) return null;
    var q = sc.ints.map(BigInt), f = BigInt(Math.round(sc.f)), N = q[0] * (q[3] - q[5]) + q[2] * (q[5] - q[1]) + q[4] * (q[1] - q[3]);
    if (N === 0n) return null; return { text: exactRational(N < 0n ? -N : N, 2n * f * f) };
  }
  /* exact height of an equilateral triangle: s sqrt(3) / 2 */
  function exactEqHeight(s) { var sc = scaleInts([s]); if (!sc) return null; return radText(BigInt(sc.ints[0]), 3n, 2n * BigInt(Math.round(sc.f))); }

  /* solveArea({ method, ... }) methods:
       bh      { b, h }                     area = 1/2 b h (no perimeter)
       sss     { a, b, c }                  Heron
       sas     { a, b, C, angleUnit }       1/2 a b sin C, third side by the law of cosines
       angles  { A, B, side:'a'|'b'|'c', value, angleUnit }   ASA (side c) or AAS (side a or b)
       coords  { x1, y1, x2, y2, x3, y3 }   shoelace
       eq      { s }                        equilateral
     Result: { ok, method, area, perimeter, semi, tri, exact:{area}, check:[[label, value]], notes } or { ok:false, error } */
  function solveArea(inp) {
    var m = inp.method, notes = [], fail = function (e) { return { ok: false, error: e, method: m }; }, res;
    var pos = function (v, nm) { if (v == null || v === '') return nm + ' is required.'; if (!isFinite(+v)) return nm + ' is not a finite number.'; if (+v <= 0) return nm + ' must be greater than zero (it is ' + v + ').'; if (+v > LIM_MAX || +v < LIM_MIN) return nm + ' is outside the supported range 1e-60 to 1e60.'; return ''; };
    var e;
    if (m === 'bh') {
      e = pos(inp.b, 'Base') || pos(inp.h, 'Height'); if (e) return fail(e);
      var b = +inp.b, h = +inp.h, ex = exactBH(b, h);
      return { ok: true, method: m, area: 0.5 * b * h, perimeter: null, semi: null, tri: null, exact: { area: ex && ex.text }, check: [], notes: ['Base and height give the area only. The perimeter needs the other two sides: use Three sides or another method.'] };
    }
    var r, exA = null;
    if (m === 'sss') { e = pos(inp.a, 'Side a') || pos(inp.b, 'Side b') || pos(inp.c, 'Side c'); if (e) return fail(e); r = solve({ a: inp.a, b: inp.b, c: inp.c }); if (!r.ok) return fail(r.error); exA = exactArea(+inp.a, +inp.b, +inp.c); }
    else if (m === 'eq') { e = pos(inp.s, 'Side'); if (e) return fail(e); r = solve({ a: inp.s, b: inp.s, c: inp.s }); if (!r.ok) return fail(r.error); exA = exactArea(+inp.s, +inp.s, +inp.s); }
    else if (m === 'sas') {
      e = pos(inp.a, 'Side a') || pos(inp.b, 'Side b'); if (e) return fail(e); if (inp.C == null || inp.C === '') return fail('Angle C is required.');
      r = solve({ a: inp.a, b: inp.b, C: inp.C, angleUnit: inp.angleUnit }); if (!r.ok) return fail(r.error); exA = exactSASArea(+inp.a, +inp.b, fromRad(toRad(+inp.C, inp.angleUnit), 'deg'));
    } else if (m === 'angles') {
      if (['a', 'b', 'c'].indexOf(inp.side) < 0) return fail('Say which side you know: a, b or c.'); e = pos(inp.value, 'Side ' + inp.side); if (e) return fail(e);
      if (inp.A == null || inp.A === '' || inp.B == null || inp.B === '') return fail('Both angles A and B are required.');
      var o = { A: inp.A, B: inp.B, angleUnit: inp.angleUnit }; o[inp.side] = inp.value; r = solve(o); if (!r.ok) return fail(r.error);
    } else if (m === 'coords') {
      var P = [[inp.x1, inp.y1], [inp.x2, inp.y2], [inp.x3, inp.y3]], i, j;
      for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) { if (P[i][j] == null || P[i][j] === '') return fail('Enter all six coordinates.'); P[i][j] = +P[i][j]; if (!isFinite(P[i][j])) return fail('A coordinate is not a finite number.'); if (Math.abs(P[i][j]) > 1e30) return fail('A coordinate is outside the supported range (1e30).'); }
      var ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], cr = ux * vy - uy * vx;
      var sa = Math.hypot(P[1][0] - P[2][0], P[1][1] - P[2][1]), sb = Math.hypot(P[0][0] - P[2][0], P[0][1] - P[2][1]), sc2 = Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]);
      if (sa === 0 || sb === 0 || sc2 === 0) return fail('Two of the points are the same, so there is no triangle.');
      var mx = Math.max(sa, sb, sc2);
      if (Math.abs(cr) <= TOL.degenerate * mx * mx || sa + sb + sc2 - 2 * mx <= TOL.degenerate * mx) return fail('The three points lie on one straight line, so the area is zero and there is no triangle.');
      if (mx > LIM_MAX || Math.min(sa, sb, sc2) < LIM_MIN) return fail('The side lengths are outside the supported range 1e-60 to 1e60.');
      var t = fromSSS(sa, sb, sc2); t.area0 = Math.abs(cr) / 2; var an = analyse(t);
      var ex2 = exactShoelace(P);
      return { ok: true, method: m, area: an.area, perimeter: an.perimeter, semi: an.semi, tri: an, exact: { area: ex2 && ex2.text }, ccw: cr > 0, pts: { A: P[0], B: P[1], C: P[2] },
               check: crossChecks(an, Math.abs(cr) / 2), notes: ['The points are taken as vertices A, B and C in the order entered, so side a runs from B to C, b from A to C and c from A to B.'] };
    } else return fail('Unknown method.');
    var tri = r.solutions[0];
    if (r.solutions.length > 1) notes.push('More than one triangle fits.');
    return { ok: true, method: m, area: tri.area, perimeter: tri.perimeter, semi: tri.semi, tri: tri, kind: r.kind, exact: { area: exA && exA.text }, check: crossChecks(tri), notes: notes.concat(r.notes) };
  }
  function crossChecks(t, shoelace) {
    var o = [['Heron (stable form)', heron(t.a, t.b, t.c)], ['\u00bd a b sin C', 0.5 * t.a * t.b * Math.sin(t.C)], ['\u00bd b c sin A', 0.5 * t.b * t.c * Math.sin(t.A)], ['\u00bd a c sin B', 0.5 * t.a * t.c * Math.sin(t.B)]];
    if (shoelace != null) o.unshift(['Shoelace from the points', shoelace]);
    return o;
  }

  /* ---------- heights, medians, angle bisectors and centres (Mode 04) ---------- */
  /* put an analysed triangle into another frame: new vertices P = [A, B, C] as [x, y] pairs; the centres follow */
  function reframe(t, P) {
    t.pts = { A: P[0], B: P[1], C: P[2] };
    var cc = centresOf(t.pts, t.a, t.b, t.c);
    t.centroid = cc.centroid; t.incenter = cc.incenter; t.circumcenter = cc.circumcenter; t.orthocenter = cc.orthocenter; t.ninePoint = cc.ninePoint; t.excenters = cc.excenters;
    return t;
  }
  /* triangle from three points: { ok, tri (frame = the points), ccw } or { ok:false, error } */
  function triFromPoints(Pin) {
    var P = [], i, j;
    for (i = 0; i < 3; i++) { P[i] = []; for (j = 0; j < 2; j++) { var v = Pin[i][j]; if (v == null || v === '') return { ok: false, error: 'Enter all six coordinates.' }; v = +v; if (!isFinite(v)) return { ok: false, error: 'A coordinate is not a finite number.' }; if (Math.abs(v) > 1e30) return { ok: false, error: 'A coordinate is outside the supported range (1e30).' }; P[i][j] = v; } }
    var ux = P[1][0] - P[0][0], uy = P[1][1] - P[0][1], vx = P[2][0] - P[0][0], vy = P[2][1] - P[0][1], cr = ux * vy - uy * vx;
    var sa = Math.hypot(P[1][0] - P[2][0], P[1][1] - P[2][1]), sb = Math.hypot(P[0][0] - P[2][0], P[0][1] - P[2][1]), sc = Math.hypot(P[0][0] - P[1][0], P[0][1] - P[1][1]);
    if (sa === 0 || sb === 0 || sc === 0) return { ok: false, error: 'Two of the points are the same, so there is no triangle.' };
    var mx = Math.max(sa, sb, sc);
    if (Math.abs(cr) <= TOL.degenerate * mx * mx || sa + sb + sc - 2 * mx <= TOL.degenerate * mx) return { ok: false, error: 'The three points lie on one straight line, so there is no triangle.' };
    if (mx > LIM_MAX || Math.min(sa, sb, sc) < LIM_MIN) return { ok: false, error: 'The side lengths are outside the supported range 1e-60 to 1e60.' };
    var t = fromSSS(sa, sb, sc); t.area0 = Math.abs(cr) / 2; var an = analyse(t); reframe(an, P);
    return { ok: true, tri: an, ccw: cr > 0 };
  }
  /* altitudes, medians and angle bisectors from each vertex, with the foot on the opposite side and how it splits that side.
     Everything is in the frame of t.pts. from[X] is the distance from the foot to the vertex X on the opposite side (negative when the foot lies beyond X). */
  function cevians(t) {
    var P = t.pts, V = { A: P.A, B: P.B, C: P.C }, opp = { A: ['B', 'C'], B: ['A', 'C'], C: ['A', 'B'] }, sd = { A: t.a, B: t.b, C: t.c };
    var H = { A: t.ha, B: t.hb, C: t.hc }, Md = { A: t.ma, B: t.mb, C: t.mc }, Bs = { A: t.la, B: t.lb, C: t.lc };
    var out = { alt: {}, med: {}, bis: {} };
    ['A', 'B', 'C'].forEach(function (k) {
      var n0 = opp[k][0], n1 = opp[k][1], p = V[n0], q = V[n1], v = V[k], L = sd[k], dx = q[0] - p[0], dy = q[1] - p[1];
      var tt = ((v[0] - p[0]) * dx + (v[1] - p[1]) * dy) / (L * L), foot = [p[0] + tt * dx, p[1] + tt * dy], at = function (x) { return Math.abs(x) <= 1e-9; };
      var fr = {}; fr[n0] = tt * L; fr[n1] = (1 - tt) * L;
      out.alt[k] = { len: H[k], foot: foot, from: fr, inside: tt > 1e-9 && tt < 1 - 1e-9, atVertex: at(tt) ? n0 : at(tt - 1) ? n1 : null, beyond: tt < -1e-9 ? n0 : tt > 1 + 1e-9 ? n1 : null };
      var mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; var fm = {}; fm[n0] = L / 2; fm[n1] = L / 2;
      out.med[k] = { len: Md[k], foot: mid, from: fm };
      var w0 = sd[n0], w1 = sd[n1], den = w0 + w1, bf = [(w0 * p[0] + w1 * q[0]) / den, (w0 * p[1] + w1 * q[1]) / den], fb = {}; fb[n0] = L * w1 / den; fb[n1] = L * w0 / den;
      out.bis[k] = { len: Bs[k], foot: bf, from: fb };
    });
    return out;
  }
  /* Euler line: centroid G, circumcentre O, orthocentre H are collinear with GH = 2 GO; they coincide for an equilateral triangle */
  function euler(t) {
    var d = function (p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); }, G = t.centroid, O = t.circumcenter, H = t.orthocenter;
    var dOH = d(O, H), same = dOH <= 1e-9 * t.R, o = { dGO: d(G, O), dGH: d(G, H), dOH: dOH, coincide: same, dOHformula: Math.sqrt(Math.max(0, 9 * t.R * t.R - (t.a * t.a + t.b * t.b + t.c * t.c))) };
    var big = Math.max(t.A, t.B, t.C), right = Math.abs(big - PI / 2) <= TOL.right;
    o.orthoWhere = right ? 'at the right-angle vertex' : big > PI / 2 ? 'outside the triangle (obtuse)' : 'inside the triangle (acute)';
    o.circumWhere = right ? 'at the midpoint of the hypotenuse' : big > PI / 2 ? 'outside the triangle (obtuse)' : 'inside the triangle (acute)';
    return o;
  }
  /* solveCevians({ kind:'any', a,b,c,A,B,C, angleUnit } | { kind:'coords', x1,y1,x2,y2,x3,y3 }) -> { ok, kind, triangles:[{ tri, cev, euler }], notes } */
  function solveCevians(inp) {
    var triangles = [], notes = [], kind;
    if (inp.kind === 'coords') {
      var r = triFromPoints([[inp.x1, inp.y1], [inp.x2, inp.y2], [inp.x3, inp.y3]]); if (!r.ok) return r;
      triangles = [r.tri]; kind = 'coords'; notes.push('The points are taken as vertices A, B and C in the order entered, so side a runs from B to C, b from A to C and c from A to B.'); var cc = r.ccw;
    } else {
      var q = solve(inp); if (!q.ok) return q; triangles = q.solutions; kind = q.kind; notes = q.notes.slice();
      notes.push('Coordinates use B = (0, 0) with C on the positive x-axis and A above it.');
    }
    return { ok: true, kind: kind, ccw: cc, triangles: triangles.map(function (t) { return { tri: t, cev: cevians(t), euler: euler(t) }; }), notes: notes };
  }

  /* ---------- inradius, circumradius and the circles (Mode 05) ---------- */
  /* exact r, R, exradii and nine-point radius for integer or two-decimal sides (N = 16 area^2 scaled; sqrt N = m sqrt rho) */
  function exactRadii(a, b, c) {
    var sc = scaleInts([a, b, c]); if (!sc) return null;
    var x = BigInt(sc.ints[0]), y = BigInt(sc.ints[1]), z = BigInt(sc.ints[2]), f = BigInt(Math.round(sc.f)), N = (x + y + z) * (-x + y + z) * (x - y + z) * (x + y - z);
    if (N <= 0n) return null;
    var sm = simplifySqrt(N), m = sm[0], rho = sm[1], per = x + y + z;
    return { r: radText(m, rho, 2n * f * per), R: radText(x * y * z, rho, f * m * rho), ra: radText(m, rho, 2n * f * (-x + y + z)), rb: radText(m, rho, 2n * f * (x - y + z)), rc: radText(m, rho, 2n * f * (x + y - z)), nine: radText(x * y * z, rho, 2n * f * m * rho) };
  }
  /* where the incircle touches each side, and the tangent lengths s-a, s-b, s-c from the vertices */
  function incircleTouch(t) {
    var P = t.pts, I = t.incenter, out = {}, sa = t.semi - t.a, sb = t.semi - t.b, sc = t.semi - t.c;
    var proj = function (p, q) { var dx = q[0] - p[0], dy = q[1] - p[1], tt = ((I[0] - p[0]) * dx + (I[1] - p[1]) * dy) / (dx * dx + dy * dy); return [p[0] + tt * dx, p[1] + tt * dy]; };
    out.a = { pt: proj(P.B, P.C), from: { B: t.semi - t.b, C: t.semi - t.c } };
    out.b = { pt: proj(P.A, P.C), from: { A: t.semi - t.a, C: t.semi - t.c } };
    out.c = { pt: proj(P.A, P.B), from: { A: t.semi - t.a, B: t.semi - t.b } };
    out.tangent = { A: sa, B: sb, C: sc };
    return out;
  }
  function circleData(t) {
    var d = function (p, q) { return Math.hypot(p[0] - q[0], p[1] - q[1]); }, r = t.r, R = t.R, dOI = d(t.incenter, t.circumcenter);
    var sp = t.mode === 'sss' ? sParts(t.a, t.b, t.c) : angleParts(t);
    return { r: r, R: R, ratio: R / (2 * r), dOI: dOI, dOIformula: Math.sqrt(Math.max(0, R * (R - 2 * r))), eulerEq: R / (2 * r) - 1 <= 1e-9,
      incircleArea: PI * r * r, incircleCirc: 2 * PI * r, circumArea: PI * R * R, circumCirc: 2 * PI * R, incircleShare: PI * r * r / t.area,
      ra: t.ra, rb: t.rb, rc: t.rc, excenters: t.excenters, nineR: R / 2, nineC: t.ninePoint, touch: incircleTouch(t), exact: exactRadii(t.a, t.b, t.c),
      id: { rByAngles: 4 * R * Math.sin(t.A / 2) * Math.sin(t.B / 2) * Math.sin(t.C / 2), exSum: t.ra + t.rb + t.rc, exSumFormula: 4 * R + r, recip: 1 / t.ra + 1 / t.rb + 1 / t.rc, recipFormula: 1 / r, sa: sp.sa, sb: sp.sb, sc: sp.sc } };
  }
  /* solveCircles({ kind:'any'|'coords', ... }) -> { ok, kind, triangles:[{ tri, circ, euler }], notes } */
  function solveCircles(inp) {
    var q = solveCevians(inp); if (!q.ok) return q;
    return { ok: true, kind: q.kind, ccw: q.ccw, notes: q.notes, triangles: q.triangles.map(function (x) { return { tri: x.tri, circ: circleData(x.tri), euler: x.euler }; }) };
  }

  /* ---------- classification and special triangles (Mode 06) ----------
     Two independent systems: by sides (equilateral, isosceles, scalene) and by angles (acute, right, obtuse). They are reported separately and combined.
     Documented tolerances (user-selectable on the page, exact by default):
       sideTol  two sides are equal when |u - v| <= sideTol * max(u, v)          default 1e-9 (relative)
       angTol   an angle is 90 degrees when |angle - 90 deg| <= angTol; obtuse above 90 deg + angTol; angles are equal when they differ by <= angTol;
                the 36-72-72, 30-60-90 and 45-45-90 shapes use the same angTol      default 1e-9 radian
     "Isosceles" here means exactly two equal sides; "at least two equal sides" (the inclusive definition) is reported too, so an equilateral triangle is both. */
  function sidesTable(a, b, c) {
    var mx = Math.max(a, b, c), rows = [['a + b > c', a + b, c], ['a + c > b', a + c, b], ['b + c > a', b + c, a]], ok = true, flat = false, bad = false;
    var out = rows.map(function (r) {
      var margin = r[1] - r[2], rel = margin / mx, pass = margin > TOL.degenerate * mx, isFlat = Math.abs(margin) <= TOL.degenerate * mx;
      if (!pass) { ok = false; if (isFlat) flat = true; else bad = true; }
      return { text: r[0], sum: r[1], other: r[2], margin: margin, rel: rel, pass: pass, flat: isFlat };
    });
    return { ok: ok, degenerate: flat && !bad, rows: out };
  }
  var PHI = (1 + Math.sqrt(5)) / 2;
  var PRIMS = (function () {                      /* primitive Pythagorean triples with hypotenuse up to 500, smallest leg first */
    var o = [], m, n; for (m = 2; m < 23; m++) for (n = 1; n < m; n++) { if ((m - n) % 2 === 0) continue; var g = (function g(x, y) { return y ? g(y, x % y) : x; })(m, n); if (g !== 1) continue; var a = m * m - n * n, b = 2 * m * n, c = m * m + n * n; if (c > 500) continue; o.push([Math.min(a, b), Math.max(a, b), c]); }
    return o.sort(function (x, y) { return x[2] - y[2]; });
  })();
  var NAMED = { '3,4,5': 'the 3-4-5 (Egyptian) triangle', '5,12,13': 'the 5-12-13 triangle', '8,15,17': 'the 8-15-17 triangle', '7,24,25': 'the 7-24-25 triangle', '20,21,29': 'the 20-21-29 triangle' };
  function isHeronian(a, b, c) {                  /* integer sides with an integer area */
    var sc = scaleInts([a, b, c]); if (!sc || sc.k) return false;
    var x = BigInt(sc.ints[0]), y = BigInt(sc.ints[1]), z = BigInt(sc.ints[2]), N = (x + y + z) * (-x + y + z) * (x - y + z) * (x + y - z);
    if (N <= 0n) return false; var q = isqrtBig(N); return q * q === N && q % 4n === 0n;
  }
  /* classify an analysed triangle t (or { A, B, C } angles only, sides unknown) */
  function classifyDetail(t, opts) {
    opts = opts || {}; var sideTol = opts.sideTol == null ? 1e-9 : opts.sideTol, angTol = opts.angTol == null ? 1e-9 : opts.angTol, hasSides = t.a != null;
    var An = [t.A, t.B, t.C], Sd = hasSides ? [t.a, t.b, t.c] : null, i, j, o = { sideTol: sideTol, angTol: angTol, hasSides: hasSides };
    var eqS = function (u, v) { return Math.abs(u - v) <= sideTol * Math.max(u, v); }, eqA = function (u, v) { return Math.abs(u - v) <= angTol; };
    var pairs = [[0, 1], [0, 2], [1, 2]], L = ['a', 'b', 'c'], AL = ['A', 'B', 'C'];
    o.equalAnglePairs = pairs.filter(function (z) { return eqA(An[z[0]], An[z[1]]); }).map(function (z) { return AL[z[0]] + AL[z[1]]; });
    o.equalSidePairs = hasSides ? pairs.filter(function (z) { return eqS(Sd[z[0]], Sd[z[1]]); }).map(function (z) { return L[z[0]] + L[z[1]]; }) : pairs.filter(function (z) { return eqA(An[z[0]], An[z[1]]); }).map(function (z) { return L[z[0]] + L[z[1]]; });
    var nEq = hasSides ? (function () { var cnt = 0; pairs.forEach(function (z) { if (eqS(Sd[z[0]], Sd[z[1]])) cnt++; }); return cnt; })() : o.equalAnglePairs.length;
    /* three pairs equal means all three equal; with tolerance a chain a~b, b~c need not give a~c, so equilateral needs all three pairs */
    o.side = nEq >= 3 ? 'Equilateral' : nEq >= 1 ? 'Isosceles' : 'Scalene';
    o.atLeastTwoEqual = nEq >= 1; o.equiangular = o.equalAnglePairs.length >= 3;
    var big = Math.max.apply(0, An), bi = An.indexOf(big);
    o.largest = { label: AL[bi], angle: big, dev: big - PI / 2 };
    o.angle = Math.abs(big - PI / 2) <= angTol ? 'Right' : big > PI / 2 ? 'Obtuse' : 'Acute';
    o.right = o.angle === 'Right'; o.text = o.side + ' ' + o.angle.toLowerCase();
    if (hasSides) { var sorted = Sd.slice().sort(function (u, v) { return u - v; }); o.pyth = { residual: (sorted[0] * sorted[0] + sorted[1] * sorted[1] - sorted[2] * sorted[2]) / (sorted[2] * sorted[2]), hyp: sorted[2] }; }
    /* special triangles */
    var sp = [], sd = An.map(function (x) { return x / DEG; }).sort(function (u, v) { return u - v; }), tolDeg = angTol / DEG, near = function (u, v) { return Math.abs(u - v) <= tolDeg; };
    if (o.side === 'Equilateral' || o.equiangular) sp.push({ id: 'equilateral', name: 'Equilateral triangle', why: hasSides ? 'all three sides are equal' : 'all three angles are equal, so the sides are equal too' });
    if (o.right && o.side !== 'Scalene' && near(sd[0], 45) && near(sd[1], 45)) sp.push({ id: '45-45-90', name: 'Isosceles right triangle (45\u00b0-45\u00b0-90\u00b0)', why: 'angles 45\u00b0, 45\u00b0, 90\u00b0; sides in the ratio 1 : 1 : \u221a2' });
    if (o.right && near(sd[0], 30) && near(sd[1], 60)) sp.push({ id: '30-60-90', name: '30\u00b0-60\u00b0-90\u00b0 triangle', why: 'angles 30\u00b0, 60\u00b0, 90\u00b0; sides in the ratio 1 : \u221a3 : 2' });
    if (near(sd[0], 36) && near(sd[1], 72) && near(sd[2], 72)) sp.push({ id: 'golden', name: 'Golden triangle (36\u00b0-72\u00b0-72\u00b0)', why: 'isosceles with apex 36\u00b0; the long side is \u03c6 \u2248 1.618 times the base' });
    if (near(sd[0], 36) && near(sd[1], 36) && near(sd[2], 108)) sp.push({ id: 'gnomon', name: 'Golden gnomon (36\u00b0-36\u00b0-108\u00b0)', why: 'isosceles with apex 108\u00b0; the base is \u03c6 \u2248 1.618 times the equal sides' });
    if (hasSides) {
      var s2 = Sd.slice().sort(function (u, v) { return u - v; }), r1 = s2[0] / s2[2], r2 = s2[1] / s2[2], relEq = function (u, v) { return Math.abs(u - v) <= sideTol * Math.max(Math.abs(v), 1e-300) || Math.abs(u - v) <= 1e-12; };
      if (o.right) {
        for (i = 0; i < PRIMS.length; i++) { var q = PRIMS[i]; if (relEq(r1, q[0] / q[2]) && relEq(r2, q[1] / q[2])) { var k = s2[2] / q[2], nm = NAMED[q.join(',')] || ('the ' + q.join('-') + ' triangle'); sp.push({ id: 'triple', name: 'Pythagorean shape: ' + q.join('-') + ' family', why: 'the sides are ' + (Math.abs(k - 1) < 1e-9 ? '' : fmt(k, 6) + ' \u00d7 ') + nm.replace(/^the /, 'the ') + ' (' + q.join(', ') + ')', primitiveTriple: q, scale: k }); break; } }
        if (relEq(r1, 1 / PHI) && relEq(r2, Math.sqrt(1 / PHI))) sp.push({ id: 'kepler', name: 'Kepler triangle', why: 'right triangle with sides in the ratio 1 : \u221a\u03c6 : \u03c6' });
      }
      var tr = pythTriple(Sd[0], Sd[1], Sd[2]); if (tr) { o.triple = tr; }
      if (isHeronian(Sd[0], Sd[1], Sd[2])) sp.push({ id: 'heronian', name: 'Heronian triangle', why: 'integer sides and an integer area' });
    }
    o.special = sp;
    return o;
  }
  /* solveClassify({ method:'sides'|'any'|'angles'|'coords', ..., angleUnit, sideTol, angTol }) -> { ok, method, items:[{ tri | angles, cls, exact, differs }], ineq, notes } */
  function solveClassify(inp) {
    var m = inp.method, sideTol = inp.sideTol == null ? 1e-9 : +inp.sideTol, angTol = inp.angTol == null ? 1e-9 : +inp.angTol, notes = [];
    if (!(sideTol >= 0 && sideTol < 0.5) || !(angTol >= 0 && angTol < 0.5)) return { ok: false, error: 'The tolerances must be between 0 and 0.5.' };
    var done = function (list, extra) { var items = list.map(function (t) { var cls = classifyDetail(t, { sideTol: sideTol, angTol: angTol }), ex = (sideTol === 1e-9 && angTol === 1e-9) ? cls : classifyDetail(t, {}); return { tri: t, cls: cls, exact: ex, differs: ex.text !== cls.text || ex.special.length !== cls.special.length }; }); var o = { ok: true, method: m, items: items, notes: notes, sideTol: sideTol, angTol: angTol }; for (var k in extra) o[k] = extra[k]; return o; };
    if (m === 'sides') {
      var v = [inp.a, inp.b, inp.c], nm = ['a', 'b', 'c'], i; for (i = 0; i < 3; i++) { if (v[i] == null || v[i] === '') return { ok: false, error: 'Enter all three sides.' }; if (!isFinite(+v[i])) return { ok: false, error: 'Side ' + nm[i] + ' is not a finite number.' }; if (+v[i] <= 0) return { ok: false, error: 'Side ' + nm[i] + ' must be greater than zero (it is ' + v[i] + ').' }; if (+v[i] > LIM_MAX || +v[i] < LIM_MIN) return { ok: false, error: 'Side ' + nm[i] + ' is outside the supported range 1e-60 to 1e60.' }; }
      var a = +v[0], b = +v[1], c = +v[2], tb = sidesTable(a, b, c);
      if (!tb.ok) return { ok: false, ineq: tb, sides: [a, b, c], error: tb.degenerate ? 'Degenerate triangle: the two shorter sides add up to the longest, so the three points lie on one line.' : 'Not a triangle: the longest side is not shorter than the other two added together.' };
      var t = analyse(fromSSS(a, b, c)); return done([t], { ineq: tb });
    }
    if (m === 'any') { var r = solve(Object.assign({}, inp, { method: undefined })); if (!r.ok) return r; notes = r.notes.slice(); return done(r.solutions, { kind: r.kind, ineq: r.kind === 'SSS' ? sidesTable(r.solutions[0].a, r.solutions[0].b, r.solutions[0].c) : null }); }
    if (m === 'coords') { var q = triFromPoints([[inp.x1, inp.y1], [inp.x2, inp.y2], [inp.x3, inp.y3]]); if (!q.ok) return q; notes.push('The points are taken as vertices A, B and C in the order entered.'); return done([q.tri], { ccw: q.ccw }); }
    if (m === 'angles') {
      var unit = inp.angleUnit === 'rad' ? 'rad' : 'deg', an = {}, cnt = 0, K = ['A', 'B', 'C'], j;
      for (j = 0; j < 3; j++) { var x = inp[K[j]]; if (x == null || x === '') continue; x = +x; if (!isFinite(x)) return { ok: false, error: 'Angle ' + K[j] + ' is not a finite number.' }; var rr = toRad(x, unit); if (rr <= 0) return { ok: false, error: 'Angle ' + K[j] + ' must be greater than zero (it is ' + inp[K[j]] + ').' }; if (rr >= PI) return { ok: false, error: 'Angle ' + K[j] + ' must be less than 180 degrees (pi radians).' }; an[K[j]] = rr; cnt++; }
      if (cnt < 2) return { ok: false, error: 'Enter at least two angles (' + cnt + ' entered). The third follows from the 180 degree total.' };
      if (cnt === 3) { var tot = an.A + an.B + an.C, slack = Math.max(angTol, 1e-9); if (Math.abs(tot - PI) > slack) return { ok: false, error: 'The three angles add up to ' + fmt(fromRad(tot, 'deg'), 9) + ' degrees. They must total 180 degrees (within ' + (slack === 1e-9 ? '10\u207b\u2079 radian' : fmt(fromRad(slack, 'deg'), 6) + ' degrees') + ').', total: tot }; }
      else { var missing = K.filter(function (k) { return an[k] == null; })[0], sum2 = K.reduce(function (z, k) { return an[k] != null ? z + an[k] : z; }, 0); if (sum2 >= PI - TOL.angleSum) return { ok: false, error: 'The two angles add up to ' + fmt(fromRad(sum2, 'deg'), 9) + ' degrees. They must total less than 180 degrees so a third angle remains.' }; an[missing] = PI - sum2; notes.push('Angle ' + missing + ' = 180\u00b0 \u2212 the other two = ' + fmt(fromRad(an[missing], 'deg'), 9) + '\u00b0.'); }
      notes.push('Only angles are known, so side lengths are unknown. Equal angles mean equal opposite sides, so the side class is exact; the sides themselves cannot be given.');
      return done([{ A: an.A, B: an.B, C: an.C }], {});
    }
    return { ok: false, error: 'Unknown method.' };
  }

  var api = { solveClassify: solveClassify, classifyDetail: classifyDetail, sidesTable: sidesTable, isHeronian: isHeronian, PRIMS: PRIMS, solveCircles: solveCircles, circleData: circleData, incircleTouch: incircleTouch, exactRadii: exactRadii, solveCevians: solveCevians, cevians: cevians, euler: euler, reframe: reframe, triFromPoints: triFromPoints, centresOf: centresOf, solveArea: solveArea, areaUnits: areaUnits, lenUnits: lenUnits, exactBH: exactBH, exactSASArea: exactSASArea, exactShoelace: exactShoelace, exactEqHeight: exactEqHeight, AREA_UNITS: AREA_UNITS, LEN_UNITS: LEN_UNITS, solveRight: solveRight, pythTriple: pythTriple, exactPyth: exactPyth, exactArea: exactArea, exactSAS: exactSAS, solve: solve, analyse: analyse, classify: classify, detect: detect, heron: heron, sParts: sParts, fromSSS: fromSSS, fromSAS: fromSAS, fromAngles: fromAngles,
              parseNum: parseNum, toRad: toRad, fromRad: fromRad, lenFactor: lenFactor, LEN: LEN, fmt: fmt, svg: svg, svgBounds: svgBounds, TOL: TOL, DEG: DEG };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Tri = api;
})(typeof window !== 'undefined' ? window : this);
