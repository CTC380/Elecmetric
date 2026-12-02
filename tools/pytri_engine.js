/* Elecmetric Right Triangle & Engineering Geometry Calculator: exact engine for Mode 03 (Right Triangle Analysis).
   Enter two or three sides of a right triangle (legs a and b, hypotenuse c). With two sides the third is found (Mode 01); with three sides they must satisfy a^2 + b^2 = c^2
   exactly (Mode 02 explains any other case). The engine then gives the full set of properties:
     angle A = asin(a/c) = atan(a/b), angle B = 90 deg - A, the right angle C = 90 deg, area ab/2, perimeter a+b+c, semi-perimeter,
     altitude to the hypotenuse ab/c, the two segments of the hypotenuse a^2/c and b^2/c, inradius (a+b-c)/2, circumradius c/2 (= the median to the hypotenuse).
   Angles are given in degrees, radians and degrees-minutes-seconds.
   Exactness: at most one side of a right triangle with exactly-typed rational data is irrational, always of the form q*sqrt(m). Every length, area and radius therefore lies in
   the field Q(sqrt m), written r + s*sqrt(m) with r and s exact fractions (BigInt), so each property is returned as an exact value (for example 3/2 + sqrt34/4) and as a decimal.
   Angles are computed in fixed-point BigInt arithmetic: atan by argument halving and a Taylor series, pi by Machin's formula, with 40 guard digits beyond the places asked.
   Special angles (30, 45, 60 degrees) are recognised exactly and shown with their exact radians (pi/6, pi/4, pi/3).
   Works in Node (module.exports) and in the browser (global PythTri, after Quad, SquareRoot and PythSolver). */
(function (root) {
  'use strict';
  var Q = typeof require === 'function' && typeof module !== 'undefined' ? require('./quad_engine.js') : root.Quad;
  var SQ = typeof require === 'function' && typeof module !== 'undefined' ? require('./sqrt_engine.js') : root.SquareRoot;
  var PS = typeof require === 'function' && typeof module !== 'undefined' ? require('./pyth_engine.js') : root.PythSolver;
  var R = Q.R, O = Q.ops, rs = Q.rs, UNITS = PS.UNITS, MAXPLACES = 50, DEFPLACES = 4, GUARD = 40, ZERO = R(0n), ONE = R(1n), TWO = R(2n);
  var EXAMPLES = [
    { label: '3, 4', a: '3', b: '4', c: '', note: 'Two legs, the 3-4-5 triangle' },
    { label: '5, 12, 13', a: '5', b: '12', c: '13', note: 'All three sides' },
    { label: 'a = 5, c = 13', a: '5', b: '', c: '13', note: 'Leg and hypotenuse' },
    { label: '1, 1 (45\u00b0)', a: '1', b: '1', c: '', note: 'Isosceles right triangle, exact 45\u00b0' },
    { label: 'a = 1, c = 2 (30\u00b0)', a: '1', b: '', c: '2', note: 'The 30-60-90 triangle' },
    { label: '7, 24', a: '7', b: '24', c: '', note: 'Integer triple 7-24-25' },
    { label: '2.5 ft and 18 in', a: '2.5', b: '18', c: '', ua: 'ft', ub: 'in', uout: 'ft', note: 'Mixed units, radical hypotenuse' },
    { label: '1/2 and 3/4', a: '1/2', b: '3/4', c: '', note: 'Fractions' },
    { label: 'Panel 600 \u00d7 800 mm', a: '600', b: '800', c: '', ua: 'mm', ub: 'mm', uout: 'mm', note: 'Panel diagonal and angles' },
    { label: '12 ft and 5 ft', a: '12', b: '5', c: '', ua: 'ft', ub: 'ft', uout: 'ft', note: 'Sloping run, 13 ft' }
  ];

  function fail(msg, extra) { var r = { ok: false, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function blank(s) { return String(s === undefined || s === null ? '' : s).trim() === ''; }
  function parsePlaces(v) { if (v === undefined || v === null || v === '' || v === 'auto') return DEFPLACES; var p = Number(v); if (!isFinite(p) || p !== Math.floor(p) || p < 0 || p > MAXPLACES) return null; return p; }
  function mn(s) { return Q.mn(s); }
  function ratq(t) { var m = /^(-?\d+)(?:\/(\d+))?$/.exec(String(t)); return R(BigInt(m[1]), BigInt(m[2] || '1')); }

  /* ---- numbers in Q(sqrt m): {r, s}, value r + s*sqrt(m); m is shared by every number of one calculation ---- */
  function N(r, s) { return { r: r, s: s || ZERO }; }
  function ctx(m) {
    var nz = function (x) { return O.sgn(x.s) === 0; };
    var c = {
      m: m, mR: R(m),
      add: function (x, y) { return N(O.add(x.r, y.r), O.add(x.s, y.s)); }, sub: function (x, y) { return N(O.sub(x.r, y.r), O.sub(x.s, y.s)); },
      mul: function (x, y) { return N(O.add(O.mul(x.r, y.r), O.mul(O.mul(x.s, y.s), R(m))), O.add(O.mul(x.r, y.s), O.mul(x.s, y.r))); },
      scale: function (x, q) { return N(O.mul(x.r, q), O.mul(x.s, q)); },
      inv: function (x) { var d = O.sub(O.mul(x.r, x.r), O.mul(O.mul(x.s, x.s), R(m))); return N(O.div(x.r, d), O.neg(O.div(x.s, d))); },
      eq: function (x, y) { return O.eq(x.r, y.r) && O.eq(x.s, y.s); },
      sign: function (x) {
        var sr = O.sgn(x.r), ss = O.sgn(x.s); if (ss === 0) return sr; if (sr === 0) return ss; if (sr === ss) return sr;
        var d = O.sgn(O.sub(O.mul(x.r, x.r), O.mul(O.mul(x.s, x.s), R(m)))); return sr > 0 ? d : -d;
      }
    };
    c.div = function (x, y) { return c.mul(x, c.inv(y)); };
    c.rational = nz; return c;
  }
  function radPiece(q, m) { var n = q.n < 0n ? -q.n : q.n; return (n === 1n ? '' : String(n)) + '\u221a' + m + (q.d === 1n ? '' : '/' + q.d); }
  function fmt(x, m) {
    if (O.sgn(x.s) === 0) return rs(x.r);
    var neg = O.sgn(x.s) < 0, piece = radPiece(x.s, m);
    if (O.sgn(x.r) === 0) return (neg ? '-' : '') + piece;
    if (O.sgn(x.r) < 0 && !neg) return piece + ' \u2212 ' + rs(O.neg(x.r));
    return rs(x.r) + (neg ? ' \u2212 ' : ' + ') + piece;
  }
  /* decimal of a rational at p places, half away from zero */
  function fxq(q, p) {
    var neg = q.n < 0n, n = neg ? -q.n : q.n, S = 10n ** BigInt(p), sc = (n * S * 2n + q.d) / (q.d * 2n), ip = sc / S, fp = String(sc % S);
    fp = p ? '0'.repeat(Math.max(0, p - fp.length)) + fp : '';
    return (neg && sc !== 0n ? '-' : '') + String(ip) + (p ? '.' + fp : '');
  }
  function terminating(q) { var d = q.d; while (d % 2n === 0n) d /= 2n; while (d % 5n === 0n) d /= 5n; return d === 1n; }
  function wu(v) { return /( \+ | \u2212 )/.test(v.exact) ? '(' + v.exact + ')' : v.exact; }
  function fixedToText(sc, G, p) {
    var neg = sc < 0n, n = neg ? -sc : sc, drop = G - p, d = 10n ** BigInt(drop), v = (n * 2n + d) / (d * 2n), S = 10n ** BigInt(p), ip = v / S, fp = String(v % S);
    fp = p ? '0'.repeat(Math.max(0, p - fp.length)) + fp : '';
    return (neg && v !== 0n ? '-' : '') + String(ip) + (p ? '.' + fp : '');
  }

  /* shared fixed-point angle kit: atan by argument halving and a Taylor series, pi by Machin's formula, sin by Taylor series, all scaled by 10^G (used by Modes 03 and 05) */
  function angleKit(G) {
    var S = 10n ** BigInt(G);
    function atanSmall(T) { /* atan of a fixed-point T in [0, S/10] */
      var T2 = T * T / S, term = T, sum = T, n = 1n, sgn = -1n; while (term !== 0n) { term = term * T2 / S; n += 2n; sum += sgn * (term / n); sgn = -sgn; } return sum; }
    function atanFix(T) {
      if (T === 0n) return { v: 0n, inv: false }; var inv = T > S, k2 = 0;
      if (inv) T = S * S / T;
      while (T > S / 10n) { var sq1 = Q.isqrt(S * S + T * T); T = T * S / (S + sq1); k2++; }
      var r = atanSmall(T) << BigInt(k2); return { v: r, inv: inv };
    }
    function atanInv(n) { var n2 = BigInt(n) * BigInt(n), term = S / BigInt(n), sum = term, k2 = 1n, sgn = -1n; while (term !== 0n) { term = term / n2; sum += sgn * (term / (2n * k2 + 1n)); sgn = -sgn; k2++; } return sum; }
    var PI = 16n * atanInv(5) - 4n * atanInv(239), HALF_PI = PI / 2n;
    function sinFix(x) { var x2 = x * x / S, term = x, sum = x, k2 = 1n; while (term !== 0n) { term = -(term * x2 / S) / ((2n * k2) * (2n * k2 + 1n)); sum += term; k2++; } return sum; }
    function angleOfFix(nf, df) { var T = nf * S / df, r = atanFix(T); return r.inv ? HALF_PI - r.v : r.v; }
    return { G: G, S: S, PI: PI, HALF_PI: HALF_PI, atanFix: atanFix, sinFix: sinFix, angleOfFix: angleOfFix };
  }
  /* shared exact-number field Q(sqrt m) with its fixed-point value and its display ({exact, decimal, decimalExact}) at `places` places */
  function makeField(m, places) {
    var C = ctx(m), G = places + GUARD + 6, S = 10n ** BigInt(G), sqm = null;
    function valFix(x) { if (C.rational(x)) return x.r.n * S / x.r.d; if (sqm === null) sqm = SQ.sqrtDecimal(R(m), G).scaled; return x.r.n * S / x.r.d + x.s.n * sqm / x.s.d; }
    function show(x) {
      var ex = fmt(x, m);
      if (C.rational(x)) { var q = x.r; if (terminating(q) && q.d !== 1n || q.d === 1n) { var t = fxq(q, 30); if (t.indexOf('.') >= 0) t = t.replace(/0+$/, '').replace(/\.$/, ''); return { exact: ex, decimal: t, decimalExact: true }; } return { exact: ex, decimal: fxq(q, places), decimalExact: false }; }
      return { exact: ex, decimal: fixedToText(valFix(x), G, places), decimalExact: false };
    }
    return { C: C, G: G, S: S, valFix: valFix, show: show };
  }

  function solve(input) {
    input = input || {};
    var places = parsePlaces(input.places);
    if (places === null) return fail('Decimal places must be a whole number from 0 to ' + MAXPLACES + '.');
    var outKey = input.uout || 'm'; if (!UNITS[outKey]) return fail('Choose an output unit from the list.');
    var out = UNITS[outKey][2], keys = ['a', 'b', 'c'], filled = keys.filter(function (k) { return !blank(input[k]); });
    if (filled.length === 0) return hint('Enter two or three sides of a right triangle. For example legs a = 3 and b = 4, or all three sides 5, 12 and 13.');
    if (filled.length === 1) return hint('Enter at least one more side. Two sides are enough: the third is found by the Pythagorean theorem.');

    /* sides and exact squares in the output unit, from the Mode 01 solver (two sides) or from the typed values (three sides) */
    var sq = {}, i, k, P1;
    if (filled.length === 2) {
      P1 = PS.solve(input); if (!P1.ok) return P1.empty ? hint(P1.hint) : fail(P1.error, { field: P1.field, impossible: P1.impossible });
      keys.forEach(function (x) { sq[x] = ratq(P1.sides[x].square); });
    } else {
      var vs = {}, MAXV = 10n ** 15n;
      for (i = 0; i < 3; i++) {
        k = keys[i]; var uk = input['u' + k] || 'm'; if (!UNITS[uk]) return fail('Side ' + k + ': choose a unit from the list.', { field: k });
        var pp = Q.parseNum(input[k]); if (pp.error) return fail('Side ' + k + ': ' + pp.error, { field: k });
        if (O.sgn(pp.v) <= 0) return fail('Side ' + k + ' must be greater than zero. A side of a triangle cannot be zero or negative.', { field: k });
        if (pp.v.n > MAXV * pp.v.d) return fail('Side ' + k + ' is too large. Enter a value up to 1,000,000,000,000,000 in its own unit.', { field: k });
        vs[k] = O.div(O.mul(pp.v, R(UNITS[uk][0], UNITS[uk][1])), R(UNITS[outKey][0], UNITS[outKey][1]));
      }
      keys.forEach(function (x) { sq[x] = O.mul(vs[x], vs[x]); });
      if (!O.eq(O.add(sq.a, sq.b), sq.c)) {
        var srt = keys.slice().sort(function (x, y) { return O.sgn(O.sub(vs[x], vs[y])); }), L = srt[2], lhsS = O.add(sq[srt[0]], sq[srt[1]]);
        if (L !== 'c' && O.eq(lhsS, sq[L])) return fail('These three sides do form a right triangle, but side ' + L + ' is the longest, so it is the hypotenuse. Enter it as side c and the other two as the legs a and b.', { field: L });
        var cmp = O.sgn(O.sub(O.add(sq[srt[0]], sq[srt[1]]), sq[L])), tri = O.sgn(O.sub(O.add(vs[srt[0]], vs[srt[1]]), vs[L]));
        return fail('These sides do not form a right triangle: a\u00b2 + b\u00b2 = ' + rs(sq.a) + ' + ' + rs(sq.b) + ' = ' + rs(O.add(sq.a, sq.b)) + ' but c\u00b2 = ' + rs(sq.c) + '. ' + (tri <= 0 ? 'They do not even form a triangle. ' : cmp > 0 ? 'The triangle is acute. ' : 'The triangle is obtuse. ') + 'The Right Triangle Checker (Mode 02) classifies any three sides, and the Triangle Calculator handles a triangle without a right angle.', { field: 'c', notRight: true });
      }
    }
    var res = {}, irr = null, i2;
    for (i2 = 0; i2 < 3; i2++) { k = keys[i2]; res[k] = SQ.solve({ radicand: rs(sq[k]), places: places }); if (!res[k].ok) return fail('The result could not be calculated: ' + res[k].error); if (!res[k].perfect) { if (irr !== null && irr !== k) return fail('Internal error: two irrational sides.'); irr = k; } }
    var m = irr ? BigInt(res[irr].under) : 1n, C = ctx(m), sd = {}, partial = irr ? res[irr].full === false : false;
    keys.forEach(function (x) { sd[x] = x === irr ? N(ZERO, ratq(res[x].coeff)) : N(ratq(res[x].rational)); });
    var a = sd.a, b = sd.b, c = sd.c, half = R(1n, 2n);
    var area = C.scale(C.mul(a, b), half), perim = C.add(C.add(a, b), c), semi = C.scale(perim, half), alt = C.div(C.mul(a, b), c), pseg = C.div(C.mul(a, a), c), qseg = C.div(C.mul(b, b), c);
    var inr = C.scale(C.sub(C.add(a, b), c), half), circ = C.scale(c, half);

    /* ---- angles: fixed point at G = places + GUARD digits ---- */
    var FL = makeField(m, places), G = FL.G, S = FL.S, valFix = FL.valFix, show = FL.show, K = angleKit(G), PI = K.PI, HALF_PI = K.HALF_PI, sinFix = K.sinFix;
    function angleOf(num, den) { return K.angleOfFix(valFix(num), valFix(den)); }
    var angA = angleOf(a, b), angB = angleOf(b, a);
    /* exact special angles */
    var spec = null;
    if (C.eq(a, b)) spec = { A: 45, B: 45 }; else if (C.eq(C.scale(a, TWO), c)) spec = { A: 30, B: 60 }; else if (C.eq(C.scale(b, TWO), c)) spec = { A: 60, B: 30 };
    function degOf(rad) { return rad * 180n * S / PI; }
    function dmsOf(deg, sdp) { /* deg scaled by S; seconds rounded half up to sdp places */
      var D = 10n ** BigInt(sdp), tot = (deg * 3600n * D * 2n + S) / (S * 2n), whole = tot / (3600n * D), rem = tot % (3600n * D), mi = rem / (60n * D), se = rem % (60n * D), sf = String(se % D);
      sf = sdp ? '0'.repeat(Math.max(0, sdp - sf.length)) + sf : '';
      return { d: whole, m: mi, s: String(se / D) + (sdp ? '.' + sf : ''), text: whole + '\u00b0 ' + mi + '\u2032 ' + String(se / D) + (sdp ? '.' + sf : '') + '\u2033' };
    }
    var sdp = Math.min(places, 4);
    function angInfo(rad, specDeg, label) {
      if (specDeg) { var rt = { 30: '\u03c0/6', 45: '\u03c0/4', 60: '\u03c0/3', 90: '\u03c0/2' }[specDeg]; return { label: label, deg: String(specDeg), rad: rt + ' \u2248 ' + fixedToText(PI * BigInt(specDeg) / 180n, G, places), radExact: rt, dms: specDeg + '\u00b0 0\u2032 0' + (sdp ? '.' + '0'.repeat(sdp) : '') + '\u2033', exact: true }; }
      var dg = degOf(rad); return { label: label, deg: fixedToText(dg, G, places), rad: fixedToText(rad, G, places), dms: dmsOf(dg, sdp).text, exact: false };
    }
    var A = angInfo(angA, spec && spec.A, 'A'), B = angInfo(angB, spec && spec.B, 'B'), Cc = { label: 'C', deg: '90', rad: '\u03c0/2 \u2248 ' + fixedToText(HALF_PI, G, places), radExact: '\u03c0/2', dms: '90\u00b0 0\u2032 0' + (sdp ? '.' + '0'.repeat(sdp) : '') + '\u2033', exact: true };

    /* ---- number display ---- */
    var V = { a: show(a), b: show(b), c: show(c), area: show(area), perimeter: show(perim), semi: show(semi), altitude: show(alt), segP: show(pseg), segQ: show(qseg), inradius: show(inr), circumradius: show(circ) };

    /* ---- checks: exact where the numbers are exact, fixed-point bounds for the angles ---- */
    var verify = [], ok = true; function chk(l, v) { verify.push([l, !!v]); if (!v) ok = false; }
    var tolFix = 10n ** BigInt(G - places - 8) > 1n ? 10n ** BigInt(G - places - 8) : 1n;
    chk('Exact test: a\u00b2 + b\u00b2 = c\u00b2, that is ' + rs(sq.a) + ' + ' + rs(sq.b) + ' = ' + rs(sq.c), O.eq(O.add(sq.a, sq.b), sq.c));
    chk('Area two ways: ab/2 equals c \u00d7 altitude / 2', C.eq(area, C.scale(C.mul(c, alt), half)));
    chk('Inradius two ways: (a + b \u2212 c)/2 equals area / semi-perimeter', C.eq(inr, C.div(area, semi)));
    chk('The altitude splits the hypotenuse: a\u00b2/c + b\u00b2/c = c', C.eq(C.add(pseg, qseg), c));
    chk('Altitude squared equals the product of the two segments: h\u00b2 = (a\u00b2/c)(b\u00b2/c)', C.eq(C.mul(alt, alt), C.mul(pseg, qseg)));
    chk('Euler inequality holds: circumradius R is at least twice the inradius r', C.sign(C.sub(circ, C.scale(inr, TWO))) >= 0);
    chk('Angles add to 90\u00b0: A + B = \u03c0/2 within the working precision', (angA + angB - HALF_PI < tolFix) && (HALF_PI - angA - angB < tolFix));
    var sA = sinFix(angA), aF = valFix(a), cF = valFix(c), dsin = sA * cF / S - aF; if (dsin < 0n) dsin = -dsin;
    chk('Independent angle check: sin A \u00d7 c reproduces side a within the working precision', dsin < tolFix * 10n);
    var fin = verify.every(function (v) { return v[1]; }); ok = fin;

    /* ---- working ---- */
    var steps = [], listIn = filled.map(function (x) { return 'side ' + x + ' = ' + mn(String(input[x]).trim().replace(/,/g, '')) + ' ' + UNITS[input['u' + x] || 'm'][2]; }).join(', ');
    steps.push('Read the inputs: ' + listIn + '.');
    if (filled.length === 2) { var mk = keys.filter(function (x) { return filled.indexOf(x) < 0; })[0]; steps.push('The third side, ' + mk + ', follows from the Pythagorean theorem a\u00b2 + b\u00b2 = c\u00b2: ' + mk + '\u00b2 = ' + rs(sq[mk]) + ', so ' + mk + ' = ' + wu(V[mk]) + ' ' + out + (V[mk].decimalExact ? '' : ' \u2248 ' + V[mk].decimal + ' ' + out) + '. (Mode 01 shows this step in full.)'); }
    else steps.push('Check that the sides form a right triangle: a\u00b2 + b\u00b2 = ' + rs(sq.a) + ' + ' + rs(sq.b) + ' = ' + rs(sq.c) + ' = c\u00b2. The test is exact, so c is the hypotenuse and the angle opposite it is 90\u00b0.');
    steps.push('All lengths in ' + out + ': a = ' + V.a.exact + ', b = ' + V.b.exact + ', c = ' + V.c.exact + '.');
    steps.push('Angle A, opposite a: A = sin\u207b\u00b9(a/c) = tan\u207b\u00b9(a/b)' + (spec ? ' = ' + spec.A + '\u00b0 exactly (the sine is ' + (spec.A === 45 ? '\u221a2/2' : spec.A === 30 ? '1/2' : '\u221a3/2') + ')' : ' \u2248 ' + A.deg + '\u00b0 = ' + A.rad + ' rad = ' + A.dms) + '.');
    steps.push('Angle B, opposite b: B = 90\u00b0 \u2212 A' + (spec ? ' = ' + spec.B + '\u00b0 exactly' : ' \u2248 ' + B.deg + '\u00b0 = ' + B.rad + ' rad = ' + B.dms) + '. The right angle is C = 90\u00b0 = \u03c0/2 rad.');
    steps.push('Area = ab/2 = (' + V.a.exact + ' \u00d7 ' + V.b.exact + ')/2 = ' + wu(V.area) + ' ' + out + '\u00b2.');
    steps.push('Perimeter = a + b + c = ' + wu(V.perimeter) + ' ' + out + ', so the semi-perimeter is ' + wu(V.semi) + ' ' + out + '.');
    steps.push('Altitude to the hypotenuse h = ab/c = ' + wu(V.altitude) + ' ' + out + '. It cuts the hypotenuse into a\u00b2/c = ' + V.segP.exact + ' and b\u00b2/c = ' + wu(V.segQ) + ' ' + out + '.');
    steps.push('Inradius r = (a + b \u2212 c)/2 = ' + wu(V.inradius) + ' ' + out + '. Circumradius R = c/2 = ' + wu(V.circumradius) + ' ' + out + ': the circumcentre is the midpoint of the hypotenuse.');

    function row(q, v, note) { return [q, wu(v) + ' ' + out + (v.decimalExact ? '' : ' \u2248 ' + v.decimal + ' ' + out), note]; }
    var u2 = out + '\u00b2';
    var rows = [row('Side a', V.a, filled.indexOf('a') >= 0 ? 'Given' : 'Calculated'), row('Side b', V.b, filled.indexOf('b') >= 0 ? 'Given' : 'Calculated'), row('Hypotenuse c', V.c, filled.indexOf('c') >= 0 ? 'Given' : 'Calculated'),
      ['Angle A', A.deg + '\u00b0', A.rad + ' rad; ' + A.dms + (A.exact ? ' (exact)' : '')], ['Angle B', B.deg + '\u00b0', B.rad + ' rad; ' + B.dms + (B.exact ? ' (exact)' : '')], ['Right angle C', '90\u00b0', '\u03c0/2 rad; 90\u00b0 0\u2032 0\u2033'],
      ['Area', wu(V.area) + ' ' + u2 + (V.area.decimalExact ? '' : ' \u2248 ' + V.area.decimal + ' ' + u2), 'ab/2'], row('Perimeter', V.perimeter, 'a + b + c'), row('Semi-perimeter', V.semi, '(a + b + c)/2'),
      row('Altitude to hypotenuse', V.altitude, 'ab/c'), row('Hypotenuse segment next to B', V.segP, 'a\u00b2/c'), row('Hypotenuse segment next to A', V.segQ, 'b\u00b2/c'),
      row('Inradius', V.inradius, '(a + b \u2212 c)/2'), row('Circumradius', V.circumradius, 'c/2, also the median to the hypotenuse')];
    var sentence = listIn.replace(/side /g, '') + ' \u2192 A = ' + (A.exact ? A.deg : '\u2248 ' + A.deg) + '\u00b0, B = ' + (B.exact ? B.deg : '\u2248 ' + B.deg) + '\u00b0, area = ' + wu(V.area) + ' ' + u2;
    var summary = ['Right triangle analysis (a\u00b2 + b\u00b2 = c\u00b2)', 'Given: ' + listIn, 'Output unit: ' + out,
      'a = ' + wu(V.a) + ' ' + out, 'b = ' + wu(V.b) + ' ' + out, 'c = ' + wu(V.c) + ' ' + out,
      'Angle A = ' + A.deg + '\u00b0 = ' + A.rad + ' rad = ' + A.dms, 'Angle B = ' + B.deg + '\u00b0 = ' + B.rad + ' rad = ' + B.dms, 'Angle C = 90\u00b0 = \u03c0/2 rad',
      'Area = ' + wu(V.area) + ' ' + u2, 'Perimeter = ' + wu(V.perimeter) + ' ' + out, 'Altitude to hypotenuse = ' + wu(V.altitude) + ' ' + out,
      'Inradius = ' + wu(V.inradius) + ' ' + out, 'Circumradius = ' + wu(V.circumradius) + ' ' + out].join('\n');
    var gA = Number(valFix(a) * 1000000000000000n / valFix(c)) / 1e15, gB = Number(valFix(b) * 1000000000000000n / valFix(c)) / 1e15;
    return {
      ok: true, unit: out, places: places, title: 'Angle A ' + (A.exact ? '= ' : '\u2248 ') + A.deg + '\u00b0, angle B ' + (B.exact ? '= ' : '\u2248 ') + B.deg + '\u00b0', sentence: sentence, summary: summary,
      given: filled, found: keys.filter(function (x) { return filled.indexOf(x) < 0; })[0] || null, radicand: irr ? String(m) : null, irrationalSide: irr,
      sides: { a: V.a, b: V.b, c: V.c }, area: V.area, perimeter: V.perimeter, semiperimeter: V.semi, altitude: V.altitude, segments: { next_to_B: V.segP, next_to_A: V.segQ }, inradius: V.inradius, circumradius: V.circumradius,
      angles: { A: A, B: B, C: Cc }, special: spec, squares: { a: rs(sq.a), b: rs(sq.b), c: rs(sq.c) },
      /* shared with Mode 04 (rectangle diagonal): the rectangle on the same legs, and the working angle values as fixed-point integers (strings) at G digits */
      rect: { area: show(C.mul(a, b)), perimeter: show(C.scale(C.add(a, b), TWO)) }, raw: { G: G, A: String(angA), B: String(angB), PI: String(PI) },
      geom: { a: gA, b: gB, c: 1 }, rows: rows, steps: steps, verify: verify, verifyOk: ok, warnings: partial ? ['The radical was not fully factored because the number is very large, so it may not be in simplest form. The value is still exact.'] : [],
      notes: ['These formulas are for a triangle with a right angle. Any other triangle needs the law of sines and cosines (Triangle Calculator).']
    };
  }
  var api = { solve: solve, EXAMPLES: EXAMPLES, MAXPLACES: MAXPLACES, DEFPLACES: DEFPLACES, angleKit: angleKit, makeField: makeField, N: N, fmt: fmt, wu: wu, fixedToText: fixedToText, fxq: fxq, terminating: terminating };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PythTri = api;
})(typeof self !== 'undefined' ? self : this);
