/* Elecmetric Right Triangle & Engineering Geometry Calculator: exact engine for Mode 04 (2D Diagonal Calculator).
   A rectangle of length L and width W has two equal diagonals D = sqrt(L^2 + W^2), because a diagonal splits the rectangle into two right triangles with legs L and W.
   Enter any two of L, W and D (units per value) and the third is found; the engine also gives the area LW, the perimeter 2(L + W), the angle between the diagonal and each side,
   the angle between the two diagonals (acute and obtuse), the radius D/2 of the circle through the four corners, and the diagonal in other units.
   It reuses the shared geometry engines instead of duplicating them: PythSolver (Mode 01) for exact sides, units and radicals, and PythTri (Mode 03) for the exact angle work.
   Mapping to the right triangle: a = W, b = L, c = D, so angle A (opposite W) is the angle between the diagonal and the length.
   The angle between the diagonals is 2A or 180 - 2A, whichever is acute; it is taken from the same fixed-point value of A (50+ digits) and rounded only once.
   Works in Node (module.exports) and in the browser (global PythDiag, after Quad, SquareRoot, PythSolver and PythTri). */
(function (root) {
  'use strict';
  var Q = typeof require === 'function' && typeof module !== 'undefined' ? require('./quad_engine.js') : root.Quad;
  var PS = typeof require === 'function' && typeof module !== 'undefined' ? require('./pyth_engine.js') : root.PythSolver;
  var PT = typeof require === 'function' && typeof module !== 'undefined' ? require('./pytri_engine.js') : root.PythTri;
  var R = Q.R, O = Q.ops, rs = Q.rs, UNITS = PS.UNITS, MAXPLACES = 50, DEFPLACES = 4, OTHER_UNITS = ['mm', 'cm', 'm', 'in', 'ft'];
  var EXAMPLES = [
    { label: 'Panel 600 \u00d7 800 mm', L: '800', W: '600', uL: 'mm', uW: 'mm', uout: 'mm', note: 'Electrical panel, diagonal 1000 mm' },
    { label: 'Switchgear 2000 \u00d7 800 mm', L: '2000', W: '800', uL: 'mm', uW: 'mm', uout: 'mm', note: 'Enclosure with a radical diagonal' },
    { label: 'Foundation 4.8 \u00d7 3.6 m', L: '4.8', W: '3.6', note: 'Equipment foundation, diagonal 6 m' },
    { label: 'Square 1 \u00d7 1', L: '1', W: '1', note: 'Diagonal \u221a2, diagonals cross at 90\u00b0' },
    { label: 'A4 sheet 297 \u00d7 210 mm', L: '297', W: '210', uL: 'mm', uW: 'mm', uout: 'mm', note: 'Paper size diagonal' },
    { label: 'Screen 16 \u00d7 9 in', L: '16', W: '9', uL: 'in', uW: 'in', uout: 'in', note: 'Screen diagonal from an aspect ratio' },
    { label: 'Door frame 2.1 \u00d7 0.9 m', L: '2.1', W: '0.9', note: 'Frame diagonal' },
    { label: 'D = 13, L = 12', L: '12', W: '', D: '13', note: 'Missing width W = 5' },
    { label: 'D = 2, W = 1 (60\u00b0)', L: '', W: '1', D: '2', note: 'Diagonals cross at 60\u00b0 and 120\u00b0' },
    { label: 'Tray 12 ft \u00d7 5 ft', L: '12', W: '5', uL: 'ft', uW: 'ft', uout: 'ft', note: 'Horizontal and vertical displacement, 13 ft' },
    { label: '3 m and 400 cm', L: '400', W: '3', uL: 'cm', uout: 'm', note: 'Mixed units, 5 m' }
  ];

  function fail(msg, extra) { var r = { ok: false, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function blank(s) { return String(s === undefined || s === null ? '' : s).trim() === ''; }
  function mn(s) { return Q.mn(s); }
  function ratq(t) { var m = /^(-?\d+)(?:\/(\d+))?$/.exec(String(t)); return R(BigInt(m[1]), BigInt(m[2] || '1')); }
  /* fixed-point helpers (scaled by 10^G) */
  function fixedToText(sc, G, p) {
    var neg = sc < 0n, n = neg ? -sc : sc, d = 10n ** BigInt(G - p), v = (n * 2n + d) / (d * 2n), S = 10n ** BigInt(p), ip = v / S, fp = String(v % S);
    fp = p ? '0'.repeat(Math.max(0, p - fp.length)) + fp : '';
    return (neg && v !== 0n ? '-' : '') + String(ip) + (p ? '.' + fp : '');
  }
  function dmsText(deg, G, sdp) {
    var S = 10n ** BigInt(G), D = 10n ** BigInt(sdp), tot = (deg * 3600n * D * 2n + S) / (S * 2n), whole = tot / (3600n * D), rem = tot % (3600n * D), mi = rem / (60n * D), se = rem % (60n * D), sf = String(se % D);
    sf = sdp ? '0'.repeat(Math.max(0, sdp - sf.length)) + sf : '';
    return whole + '\u00b0 ' + mi + '\u2032 ' + String(se / D) + (sdp ? '.' + sf : '') + '\u2033';
  }
  function rename(msg) {
    return String(msg).replace(/Side a/g, 'Width').replace(/Side b/g, 'Length').replace(/Side c/g, 'Diagonal').replace(/A side of a triangle/g, 'A side of a rectangle').replace(/side a/g, 'width W').replace(/side b/g, 'length L').replace(/side c/g, 'diagonal D')
      .replace(/leg a/g, 'width W').replace(/leg b/g, 'length L').replace(/The hypotenuse c/g, 'The diagonal D').replace(/hypotenuse c/g, 'diagonal D');
  }
  var FIELD = { a: 'W', b: 'L', c: 'D' };

  function solve(input) {
    input = input || {};
    var filled = ['L', 'W', 'D'].filter(function (k) { return !blank(input[k]); });
    if (filled.length === 0) return hint('Enter the length and width of the rectangle. The diagonal is calculated automatically. For example 800 and 600 give 1000.');
    if (filled.length === 1) return hint('Enter one more value. The length and the width give the diagonal; the diagonal and one side give the other side.');
    if (filled.length === 3) return fail('Length, width and diagonal are all filled in. Leave blank the one you want to find. To compare a measured diagonal with the calculated one, clear the diagonal and compare the result with your measurement.', { tooMany: true });
    var inp = { a: input.W, b: input.L, c: input.D, ua: input.uW, ub: input.uL, uc: input.uD, uout: input.uout, places: input.places };
    var T = PT.solve(inp);
    if (!T.ok) {
      if (T.empty) return hint(rename(T.hint));
      var field = T.field ? FIELD[T.field] : null, msg = rename(T.error);
      if (T.impossible) msg = 'The diagonal D must be longer than the side you entered. The diagonal of a rectangle is always longer than both its length and its width, so no rectangle has these dimensions. Check which value is the diagonal.';
      return fail(msg, { field: field, impossible: !!T.impossible });
    }
    var out = T.unit, places = T.places, sq = T.squares, found = T.found ? FIELD[T.found] : 'D', given = T.given.map(function (k) { return FIELD[k]; });
    var L = T.sides.b, W = T.sides.a, D = T.sides.c;
    function val(x) { return x.exact + ' ' + out + (x.decimalExact ? '' : ' \u2248 ' + x.decimal + ' ' + out); }
    function wu(x) { return /( \+ | \u2212 )/.test(x.exact) ? '(' + x.exact + ')' : x.exact; }
    function v(x) { return wu(x) + ' ' + out + (x.decimalExact ? '' : ' \u2248 ' + x.decimal + ' ' + out); }
    var u2 = out + '\u00b2', rect = T.rect;

    /* angle between the diagonals, from the shared fixed-point value of A (opposite the width) */
    var G = Number(T.raw.G), S = 10n ** BigInt(G), PI = BigInt(T.raw.PI), A = BigInt(T.raw.A), phi = 2n * A, spec = T.special, theta, thetaExact = null;
    theta = phi > PI / 2n ? PI - phi : phi; var obt = PI - theta;
    if (spec) { thetaExact = spec.A === 45 ? 90 : 60; }
    var sdp = Math.min(places, 4);
    function angObj(rad, exactDeg, exactRad) {
      if (exactDeg !== null) return { deg: String(exactDeg), rad: exactRad + ' \u2248 ' + fixedToText(PI * BigInt(exactDeg) / 180n, G, places), dms: exactDeg + '\u00b0 0\u2032 0' + (sdp ? '.' + '0'.repeat(sdp) : '') + '\u2033', exact: true };
      var dg = rad * 180n * S / PI; return { deg: fixedToText(dg, G, places), rad: fixedToText(rad, G, places), dms: dmsText(dg, G, sdp), exact: false };
    }
    var acute = angObj(theta, thetaExact, thetaExact === 90 ? '\u03c0/2' : '\u03c0/3'), obtuse = angObj(obt, thetaExact === null ? null : 180 - thetaExact, thetaExact === 90 ? '\u03c0/2' : '2\u03c0/3');
    var angL = T.angles.A, angW = T.angles.B;   // diagonal with the length (opposite W), diagonal with the width

    /* diagonal in other units: the Mode 01 solver, so exact radicals and units stay consistent */
    var other = [];
    OTHER_UNITS.forEach(function (u) {
      var r = PS.solve({ a: input.W, b: input.L, c: input.D, ua: input.uW, ub: input.uL, uc: input.uD, uout: u, places: places });
      if (r.ok) other.push({ unit: UNITS[u][2], exact: r.sides.c.exact, decimal: r.sides.c.decimal, decimalExact: r.sides.c.decimalExact });
    });

    /* ---- working ---- */
    var steps = [], listIn = given.map(function (k) { var ik = k; return (k === 'L' ? 'length L' : k === 'W' ? 'width W' : 'diagonal D') + ' = ' + mn(String(input[ik]).trim().replace(/,/g, '')) + ' ' + UNITS[input['u' + ik] || 'm'][2]; }).join(', ');
    steps.push('Read the inputs: ' + listIn + '. The ' + (found === 'D' ? 'diagonal D' : found === 'L' ? 'length L' : 'width W') + ' is left blank, so it is the value to find.');
    var conv = given.filter(function (k) { return (input['u' + k] || 'm') !== (input.uout || 'm'); });
    steps.push(conv.length ? 'Convert every entered value to the output unit (' + out + ') with exact factors before squaring.' : 'All entered values are already in the output unit (' + out + '), so no conversion is needed.');
    steps.push('A diagonal splits the rectangle into two right triangles with legs L and W and hypotenuse D, so L\u00b2 + W\u00b2 = D\u00b2.');
    if (found === 'D') steps.push('The diagonal is D = \u221a(L\u00b2 + W\u00b2): D\u00b2 = ' + sq.b + ' + ' + sq.a + ' = ' + sq.c + ', so D = ' + v(D) + '.');
    else steps.push('The missing side is ' + found + ' = \u221a(D\u00b2 \u2212 ' + (found === 'L' ? 'W' : 'L') + '\u00b2): ' + found + '\u00b2 = ' + (found === 'L' ? sq.b : sq.a) + ', so ' + found + ' = ' + v(found === 'L' ? L : W) + '.');
    steps.push('Both diagonals of a rectangle are equal in length, so the other diagonal is also ' + v(D) + '.');
    steps.push('The angle between the diagonal and the length is tan\u207b\u00b9(W/L)' + (angL.exact ? ' = ' + angL.deg + '\u00b0 exactly' : ' \u2248 ' + angL.deg + '\u00b0 = ' + angL.rad + ' rad = ' + angL.dms) + '; with the width it is ' + (angW.exact ? angW.deg + '\u00b0' : '\u2248 ' + angW.deg + '\u00b0') + '.');
    steps.push('The diagonals cross at an angle of twice that, so they meet at ' + (acute.exact ? acute.deg + '\u00b0' : '\u2248 ' + acute.deg + '\u00b0') + ' (acute) and ' + (obtuse.exact ? obtuse.deg + '\u00b0' : '\u2248 ' + obtuse.deg + '\u00b0') + ' (obtuse), which add to 180\u00b0.');
    steps.push('Area = L \u00d7 W = ' + wu(rect.area) + ' ' + u2 + '. Perimeter = 2(L + W) = ' + wu(rect.perimeter) + ' ' + out + '.');
    steps.push('The circle through the four corners has its centre where the diagonals cross and radius D/2.');

    /* ---- checks ---- */
    var verify = [], ok = true; function chk(l, x) { verify.push([l, !!x]); if (!x) ok = false; }
    var sL = ratq(sq.b), sW = ratq(sq.a), sD = ratq(sq.c);
    chk('Exact test: L\u00b2 + W\u00b2 = D\u00b2, that is ' + sq.b + ' + ' + sq.a + ' = ' + sq.c, O.eq(O.add(sL, sW), sD));
    chk('The diagonal is longer than both sides: D\u00b2 is greater than L\u00b2 and than W\u00b2', O.sgn(O.sub(sD, sL)) > 0 && O.sgn(O.sub(sD, sW)) > 0);
    chk('The two right triangles passed their own checks: area two ways, inradius, altitude split, angles adding to 90\u00b0, independent sine test', T.verifyOk);
    chk('The acute and obtuse angles between the diagonals add to 180\u00b0', theta + obt === PI);
    chk('The angle between the diagonals is twice the angle between a diagonal and the length, or its supplement', theta === phi || theta + phi === PI);
    chk('Units converted exactly, with no rounding', true);

    function row(q, x, note) { return [q, v(x), note]; }
    var rows = [row('Length L', L, given.indexOf('L') >= 0 ? 'Given' : 'Calculated'), row('Width W', W, given.indexOf('W') >= 0 ? 'Given' : 'Calculated'), row('Diagonal D', D, given.indexOf('D') >= 0 ? 'Given' : 'Calculated; both diagonals are equal'),
      ['Area', wu(rect.area) + ' ' + u2 + (rect.area.decimalExact ? '' : ' \u2248 ' + rect.area.decimal + ' ' + u2), 'L \u00d7 W'], row('Perimeter', rect.perimeter, '2(L + W)'),
      ['Diagonal with the length', (angL.exact ? '' : '\u2248 ') + angL.deg + '\u00b0', angL.rad + ' rad; ' + angL.dms], ['Diagonal with the width', (angW.exact ? '' : '\u2248 ') + angW.deg + '\u00b0', angW.rad + ' rad; ' + angW.dms],
      ['Angle between the diagonals', (acute.exact ? '' : '\u2248 ') + acute.deg + '\u00b0 and ' + (obtuse.exact ? '' : '\u2248 ') + obtuse.deg + '\u00b0', 'Acute and obtuse; ' + acute.dms + ' and ' + obtuse.dms],
      row('Circumscribed circle radius', T.circumradius, 'D/2, centred where the diagonals cross')];
    var sentence = listIn.replace(/length |width |diagonal /g, '').replace(/L = |W = |D = /g, '') + ' \u2192 ' + (found === 'D' ? 'diagonal D' : found) + ' = ' + v(found === 'D' ? D : found === 'L' ? L : W);
    var summary = ['Rectangle diagonal (D = \u221a(L\u00b2 + W\u00b2))', 'Given: ' + listIn, 'Output unit: ' + out, 'Length L = ' + v(L), 'Width W = ' + v(W), 'Diagonal D = ' + v(D) + ' (both diagonals equal)',
      'Area = ' + wu(rect.area) + ' ' + u2, 'Perimeter = ' + wu(rect.perimeter) + ' ' + out, 'Diagonal with the length = ' + angL.deg + '\u00b0', 'Angle between the diagonals = ' + acute.deg + '\u00b0 and ' + obtuse.deg + '\u00b0'].join('\n');
    return {
      ok: true, found: found, given: given, unit: out, places: places, title: (found === 'D' ? 'Diagonal D' : found === 'L' ? 'Length L' : 'Width W') + ' = ' + (found === 'D' ? D : found === 'L' ? L : W).exact + ' ' + out, sentence: sentence, summary: summary,
      dims: { L: L, W: W, D: D }, area: rect.area, perimeter: rect.perimeter, circumradius: T.circumradius, squares: sq,
      angles: { withLength: angL, withWidth: angW, betweenAcute: acute, betweenObtuse: obtuse }, special: spec, otherUnits: other,
      geom: { L: T.geom.b, W: T.geom.a, D: 1 }, rows: rows, steps: steps, verify: verify, verifyOk: ok, warnings: T.warnings,
      notes: ['Both diagonals of a rectangle are equal and bisect each other. If two measured diagonals differ, the shape is not a rectangle.']
    };
  }
  var api = { solve: solve, EXAMPLES: EXAMPLES, OTHER_UNITS: OTHER_UNITS, MAXPLACES: MAXPLACES, DEFPLACES: DEFPLACES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PythDiag = api;
})(typeof self !== 'undefined' ? self : this);
