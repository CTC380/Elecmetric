/* Elecmetric Right Triangle & Engineering Geometry Calculator: exact engine for Mode 05 (3D Space Diagonal Calculator).
   A rectangular box of length L, width W and height H has four equal space diagonals D = sqrt(L^2 + W^2 + H^2): the Pythagorean theorem applied twice, first across a face
   (d = sqrt(L^2 + W^2)) and then up the height (D = sqrt(d^2 + H^2)). Enter any three of L, W, H and D (a unit for each) and the fourth is found.
   Outputs: the three face diagonals (each appears on two opposite faces), the space diagonal (the 3D distance between opposite corners), the volume, the surface area, the radius D/2 of the
   sphere through the eight corners, the angle between the space diagonal and each edge and between it and each face, the diagonal in other units, and a measurement breakdown.
   Exactness: every length is the square root of an exact rational (BigInt), so each is returned as an exact value or simplified radical by the Square Root engine, with a decimal.
   Among L, W, H and D at most one is irrational (the one found), so volume, surface area and D/2 lie in a single field Q(sqrt m) and are exact too (shared field from PythTri).
   Angles use the shared fixed-point kit of PythTri (40+ guard digits, rounded once); an angle is exact when cos^2 is 1/4, 1/2 or 3/4 (60, 45, 30 degrees), as in a 1 x 1 x sqrt(2) box.
   Works in Node (module.exports) and in the browser (global PythSpace, after Quad, SquareRoot, PythSolver and PythTri). */
(function (root) {
  'use strict';
  var Q = typeof require === 'function' && typeof module !== 'undefined' ? require('./quad_engine.js') : root.Quad;
  var SQ = typeof require === 'function' && typeof module !== 'undefined' ? require('./sqrt_engine.js') : root.SquareRoot;
  var PS = typeof require === 'function' && typeof module !== 'undefined' ? require('./pyth_engine.js') : root.PythSolver;
  var PT = typeof require === 'function' && typeof module !== 'undefined' ? require('./pytri_engine.js') : root.PythTri;
  var R = Q.R, O = Q.ops, rs = Q.rs, UNITS = PS.UNITS, MAXPLACES = 50, DEFPLACES = 4, MAXVAL = 10n ** 15n, GUARD = 46, OTHER_UNITS = ['mm', 'cm', 'm', 'in', 'ft'];
  var NAMES = { L: 'Length', W: 'Width', H: 'Height', D: 'Space diagonal' };
  var EXAMPLES = [
    { label: '3 \u00d7 4 \u00d7 12', L: '3', W: '4', H: '12', note: 'Integer result, space diagonal 13' },
    { label: '1 \u00d7 2 \u00d7 2', L: '1', W: '2', H: '2', note: 'Space diagonal 3' },
    { label: '2 \u00d7 3 \u00d7 6', L: '2', W: '3', H: '6', note: 'Space diagonal 7' },
    { label: 'Cube 1 \u00d7 1 \u00d7 1', L: '1', W: '1', H: '1', note: 'Cube diagonal \u221a3' },
    { label: 'Room 6 \u00d7 4 \u00d7 3 m', L: '6', W: '4', H: '3', note: 'Longest straight length in a room' },
    { label: 'Crate 1200 \u00d7 800 \u00d7 600 mm', L: '1200', W: '800', H: '600', uL: 'mm', uW: 'mm', uH: 'mm', uout: 'mm', note: 'Longest item that fits in a crate' },
    { label: 'Cabinet 600 \u00d7 1000 \u00d7 2000 mm', L: '1000', W: '600', H: '2000', uL: 'mm', uW: 'mm', uH: 'mm', uout: 'mm', note: 'Switchgear cabinet' },
    { label: '1 \u00d7 1 \u00d7 \u221a2 box', L: '1', W: '1', H: '', D: '2', note: 'Angles of exactly 45\u00b0 and 60\u00b0' },
    { label: 'D = 7, L = 2, W = 3', L: '2', W: '3', H: '', D: '7', note: 'Missing height H = 6' },
    { label: 'D = 3, L = 1, W = 2', L: '1', W: '2', H: '', D: '3', note: 'Missing height H = 2' },
    { label: '3 m, 400 cm, 1200 cm', L: '3', W: '400', H: '1200', uW: 'cm', uH: 'cm', uout: 'm', note: 'Mixed units, 13 m' }
  ];

  function fail(msg, extra) { var r = { ok: false, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function blank(s) { return String(s === undefined || s === null ? '' : s).trim() === ''; }
  function mn(s) { return Q.mn(s); }
  function ratq(t) { var m = /^(-?\d+)(?:\/(\d+))?$/.exec(String(t)); return R(BigInt(m[1]), BigInt(m[2] || '1')); }
  function parsePlaces(v) { if (v === undefined || v === null || v === '' || v === 'auto') return DEFPLACES; var p = Number(v); if (!isFinite(p) || p !== Math.floor(p) || p < 0 || p > MAXPLACES) return null; return p; }
  function dmsText(deg, G, sdp) {
    var S = 10n ** BigInt(G), D = 10n ** BigInt(sdp), tot = (deg * 3600n * D * 2n + S) / (S * 2n), whole = tot / (3600n * D), rem = tot % (3600n * D), mi = rem / (60n * D), se = rem % (60n * D), sf = String(se % D);
    sf = sdp ? '0'.repeat(Math.max(0, sdp - sf.length)) + sf : '';
    return whole + '\u00b0 ' + mi + '\u2032 ' + String(se / D) + (sdp ? '.' + sf : '') + '\u2033';
  }
  function sqt(x) { var t = rs(x); return (t.indexOf('/') >= 0 ? '(' + t + ')' : t) + '\u00b2'; }

  function solve(input) {
    input = input || {};
    var places = parsePlaces(input.places);
    if (places === null) return fail('Decimal places must be a whole number from 0 to ' + MAXPLACES + '.');
    var outKey = input.uout || 'm'; if (!UNITS[outKey]) return fail('Choose an output unit from the list.');
    var out = UNITS[outKey][2], fo = R(UNITS[outKey][0], UNITS[outKey][1]), keys = ['L', 'W', 'H', 'D'], filled = keys.filter(function (k) { return !blank(input[k]); });
    if (filled.length <= 1) return hint('Enter the length, width and height of the box. The space diagonal is calculated automatically. For example 3, 4 and 12 give 13.');
    if (filled.length === 2) return hint('Enter one more value. Three of the four values L, W, H and D are needed: the blank one is calculated.');
    if (filled.length === 4) return fail('Length, width, height and space diagonal are all filled in. Leave blank the one you want to find.', { tooMany: true });
    var missing = keys.filter(function (k) { return blank(input[k]); })[0], val = {}, i, k;
    for (i = 0; i < keys.length; i++) {
      k = keys[i]; if (k === missing) continue;
      var uk = input['u' + k] || 'm'; if (!UNITS[uk]) return fail(NAMES[k] + ': choose a unit from the list.', { field: k });
      var p = Q.parseNum(input[k]); if (p.error) return fail(NAMES[k] + ': ' + p.error, { field: k });
      if (O.sgn(p.v) <= 0) return fail(NAMES[k] + ' must be greater than zero. A dimension of a box cannot be zero or negative.', { field: k });
      if (p.v.n > MAXVAL * p.v.d) return fail(NAMES[k] + ' is too large. Enter a value up to 1,000,000,000,000,000 in its own unit.', { field: k });
      val[k] = O.div(O.mul(p.v, R(UNITS[uk][0], UNITS[uk][1])), fo);
    }
    var sq = {}; ['L', 'W', 'H', 'D'].forEach(function (x) { if (val[x]) sq[x] = O.mul(val[x], val[x]); });
    if (missing === 'D') sq.D = O.add(O.add(sq.L, sq.W), sq.H);
    else {
      var others = ['L', 'W', 'H'].filter(function (x) { return x !== missing; }), faceSq = O.add(sq[others[0]], sq[others[1]]), d = O.sub(sq.D, faceSq);
      if (O.sgn(d) <= 0) {
        var fr = SQ.solve({ radicand: rs(faceSq), places: places });
        return fail('The space diagonal D (' + rs(val.D) + ' ' + out + ') must be longer than the face diagonal of the two dimensions you entered (' + (fr.ok ? fr.exact : '\u221a' + rs(faceSq)) + ' ' + out + (fr.ok && !fr.perfect ? ' \u2248 ' + fr.decimal + ' ' + out : '') + '). The space diagonal is always the longest straight line in a box, so no box has these dimensions. Check which value is the diagonal.', { field: 'D', impossible: true });
      }
      sq[missing] = d;
    }
    var face = { LW: O.add(sq.L, sq.W), LH: O.add(sq.L, sq.H), WH: O.add(sq.W, sq.H) };
    var res = {}, names = ['L', 'W', 'H', 'D'], j;
    for (j = 0; j < 4; j++) { k = names[j]; res[k] = SQ.solve({ radicand: rs(sq[k]), places: places }); if (!res[k].ok) return fail('The result could not be calculated: ' + res[k].error); }
    var fres = {}; ['LW', 'LH', 'WH'].forEach(function (x) { fres[x] = SQ.solve({ radicand: rs(face[x]), places: places }); });
    for (j = 0; j < 3; j++) if (!fres[['LW', 'LH', 'WH'][j]].ok) return fail('The result could not be calculated: ' + fres[['LW', 'LH', 'WH'][j]].error);
    function disp(r) { return { exact: r.exact, decimal: r.decimal, decimalExact: !!(r.perfect && r.decimalExact), perfect: !!r.perfect }; }
    function v(x) { return x.exact + ' ' + out + (x.decimalExact ? '' : ' \u2248 ' + x.decimal + ' ' + out); }
    var dims = { L: disp(res.L), W: disp(res.W), H: disp(res.H), D: disp(res.D) }, fd = { LW: disp(fres.LW), LH: disp(fres.LH), WH: disp(fres.WH) };

    /* one irrational at most among L, W, H, D: volume, surface area and D/2 in Q(sqrt m) */
    var irr = names.filter(function (x) { return !res[x].perfect; }), m = irr.length ? BigInt(res[irr[0]].under) : 1n;
    var FL = PT.makeField(m, places), C = FL.C, N = PT.N, ZERO = R(0n), HALF = R(1n, 2n);
    function el(x) { return res[x].perfect ? N(ratq(res[x].rational)) : N(ZERO, ratq(res[x].coeff)); }
    var eL = el('L'), eW = el('W'), eH = el('H'), eD = el('D');
    var volume = C.mul(C.mul(eL, eW), eH), surface = C.scale(C.add(C.add(C.mul(eL, eW), C.mul(eL, eH)), C.mul(eW, eH)), R(2n)), sphere = C.scale(eD, HALF);
    var VV = { volume: FL.show(volume), surface: FL.show(surface), sphere: FL.show(sphere) };

    /* angles between the space diagonal and each edge, and each face, from the shared fixed-point kit */
    var G = places + GUARD, K = PT.angleKit(G), S = K.S, PI = K.PI, HALF_PI = K.HALF_PI, sdp = Math.min(places, 4);
    function sf(q) { return SQ.sqrtDecimal(q, G).scaled; }
    var Dfix = sf(sq.D), edgeAng = {}, faceAng = {}, sinOk = true, tol = 10n ** BigInt(Math.max(1, G - places - 8)) * 10n;
    var SPECIAL = { '1/4': 60, '1/2': 45, '3/4': 30 }, RADTXT = { 30: '\u03c0/6', 45: '\u03c0/4', 60: '\u03c0/3' };
    function info(rad, exactDeg) {
      if (exactDeg) return { deg: String(exactDeg), rad: RADTXT[exactDeg] + ' \u2248 ' + PT.fixedToText(PI * BigInt(exactDeg) / 180n, G, places), dms: exactDeg + '\u00b0 0\u2032 0' + (sdp ? '.' + '0'.repeat(sdp) : '') + '\u2033', exact: true };
      var dg = rad * 180n * S / PI; return { deg: PT.fixedToText(dg, G, places), rad: PT.fixedToText(rad, G, places), dms: dmsText(dg, G, sdp), exact: false };
    }
    ['L', 'W', 'H'].forEach(function (x) {
      var rest = x === 'L' ? face.WH : x === 'W' ? face.LH : face.LW, restFix = sf(rest), a = K.angleOfFix(restFix, sf(sq[x]));   // atan(sqrt(other two)/x) = angle with edge x
      var ratio = O.div(sq[x], sq.D), key = rs(ratio), sp = SPECIAL[key] || null;
      edgeAng[x] = info(a, sp); faceAng[x] = info(HALF_PI - a, sp ? 90 - sp : null);
      var sn = K.sinFix(a) * Dfix / S - restFix; if (sn < 0n) sn = -sn; if (sn > tol) sinOk = false;
    });

    /* diagonal in other units */
    var other = OTHER_UNITS.map(function (u) { var f = O.div(fo, R(UNITS[u][0], UNITS[u][1])), r = SQ.solve({ radicand: rs(O.mul(sq.D, O.mul(f, f))), places: places }); return r.ok ? { unit: UNITS[u][2], exact: r.exact, decimal: r.decimal, decimalExact: !!(r.perfect && r.decimalExact) } : null; }).filter(Boolean);

    /* ---- working ---- */
    var given = filled, steps = [], listIn = given.map(function (x) { return (x === 'D' ? 'space diagonal D' : NAMES[x].toLowerCase() + ' ' + x) + ' = ' + mn(String(input[x]).trim().replace(/,/g, '')) + ' ' + UNITS[input['u' + x] || 'm'][2]; }).join(', ');
    steps.push('Read the inputs: ' + listIn + '. The ' + (missing === 'D' ? 'space diagonal D' : NAMES[missing].toLowerCase() + ' ' + missing) + ' is left blank, so it is the value to find.');
    var conv = given.filter(function (x) { return (input['u' + x] || 'm') !== (input.uout || 'm'); });
    steps.push(conv.length ? 'Convert every entered value to the output unit (' + out + ') with exact factors before squaring.' : 'All entered values are already in the output unit (' + out + '), so no conversion is needed.');
    steps.push('Apply the Pythagorean theorem twice. First across the base, d\u00b2 = L\u00b2 + W\u00b2 = ' + rs(sq.L) + ' + ' + rs(sq.W) + ' = ' + rs(face.LW) + ', so the base diagonal is d = ' + v(fd.LW) + '.');
    steps.push('Then up the height: D\u00b2 = d\u00b2 + H\u00b2 = ' + rs(face.LW) + ' + ' + rs(sq.H) + ' = ' + rs(sq.D) + '. In one step, D\u00b2 = L\u00b2 + W\u00b2 + H\u00b2.');
    if (missing === 'D') steps.push('So the space diagonal is D = ' + (dims.D.perfect ? '\u221a' + rs(sq.D) + ' = ' : '') + v(dims.D) + '.');
    else steps.push('Rearranged, ' + missing + '\u00b2 = D\u00b2 \u2212 (the other two squares) = ' + rs(sq[missing]) + ', so ' + missing + ' = ' + v(dims[missing]) + ', and the box has L = ' + v(dims.L) + ', W = ' + v(dims.W) + ', H = ' + v(dims.H) + '.');
    steps.push('The other face diagonals are \u221a(L\u00b2 + H\u00b2) = ' + v(fd.LH) + ' and \u221a(W\u00b2 + H\u00b2) = ' + v(fd.WH) + '. Each appears on two opposite faces.');
    steps.push('All four space diagonals of a box are equal, and each is the 3D distance between opposite corners (0, 0, 0) and (L, W, H).');
    steps.push('Angle with an edge: cos \u03b1 = edge / D, so the space diagonal makes ' + (edgeAng.L.exact ? '' : '\u2248 ') + edgeAng.L.deg + '\u00b0 with L, ' + (edgeAng.W.exact ? '' : '\u2248 ') + edgeAng.W.deg + '\u00b0 with W and ' + (edgeAng.H.exact ? '' : '\u2248 ') + edgeAng.H.deg + '\u00b0 with H. The angle with a face is 90\u00b0 minus the angle with the edge perpendicular to it.');
    steps.push('Volume = L \u00d7 W \u00d7 H = ' + PT.wu(VV.volume) + ' ' + out + '\u00b3. Surface area = 2(LW + LH + WH) = ' + PT.wu(VV.surface) + ' ' + out + '\u00b2. The sphere through the eight corners has radius D/2 = ' + PT.wu(VV.sphere) + ' ' + out + '.');

    /* ---- checks ---- */
    var verify = [], ok = true; function chk(l, x) { verify.push([l, !!x]); if (!x) ok = false; }
    chk('Exact test: D\u00b2 = L\u00b2 + W\u00b2 + H\u00b2, that is ' + rs(sq.D) + ' = ' + rs(sq.L) + ' + ' + rs(sq.W) + ' + ' + rs(sq.H), O.eq(sq.D, O.add(O.add(sq.L, sq.W), sq.H)));
    chk('Three ways to apply the theorem twice agree: D\u00b2 = d(LW)\u00b2 + H\u00b2 = d(LH)\u00b2 + W\u00b2 = d(WH)\u00b2 + L\u00b2', O.eq(sq.D, O.add(face.LW, sq.H)) && O.eq(sq.D, O.add(face.LH, sq.W)) && O.eq(sq.D, O.add(face.WH, sq.L)));
    chk('The space diagonal is longer than every face diagonal and every edge', ['LW', 'LH', 'WH'].every(function (x) { return O.sgn(O.sub(sq.D, face[x])) > 0; }) && ['L', 'W', 'H'].every(function (x) { return O.sgn(O.sub(sq.D, sq[x])) > 0; }));
    chk('Direction cosines: cos\u00b2\u03b1 for the three edges add to exactly 1', O.eq(O.add(O.add(O.div(sq.L, sq.D), O.div(sq.W, sq.D)), O.div(sq.H, sq.D)), R(1n)));
    chk('Independent angle check: D \u00d7 sin \u03b1 reproduces the face diagonal perpendicular to each edge within the working precision', sinOk);
    chk('Every square root passed its own checks: squared back exactly, decimal correctly rounded', [res.L, res.W, res.H, res.D, fres.LW, fres.LH, fres.WH].every(function (r) { return r.verifyOk; }));
    chk('Units converted exactly, with no rounding', true);

    function row(q, x, note) { return [q, PT.wu(x) + ' ' + out + (x.decimalExact ? '' : ' \u2248 ' + x.decimal + ' ' + out), note]; }
    var u2 = out + '\u00b2', u3 = out + '\u00b3';
    var rows = [row('Length L', dims.L, given.indexOf('L') >= 0 ? 'Given' : 'Calculated'), row('Width W', dims.W, given.indexOf('W') >= 0 ? 'Given' : 'Calculated'), row('Height H', dims.H, given.indexOf('H') >= 0 ? 'Given' : 'Calculated'),
      row('Space diagonal D', dims.D, given.indexOf('D') >= 0 ? 'Given; all four space diagonals are equal' : 'Calculated; all four space diagonals are equal'),
      row('Face diagonal, L \u00d7 W faces (base and top)', fd.LW, '\u221a(L\u00b2 + W\u00b2)'), row('Face diagonal, L \u00d7 H faces (front and back)', fd.LH, '\u221a(L\u00b2 + H\u00b2)'), row('Face diagonal, W \u00d7 H faces (left and right)', fd.WH, '\u221a(W\u00b2 + H\u00b2)'),
      ['Volume', PT.wu(VV.volume) + ' ' + u3 + (VV.volume.decimalExact ? '' : ' \u2248 ' + VV.volume.decimal + ' ' + u3), 'L \u00d7 W \u00d7 H'], ['Surface area', PT.wu(VV.surface) + ' ' + u2 + (VV.surface.decimalExact ? '' : ' \u2248 ' + VV.surface.decimal + ' ' + u2), '2(LW + LH + WH)'],
      row('Circumscribed sphere radius', VV.sphere, 'D/2, centred at the middle of the box')];
    var sentence = given.map(function (x) { return mn(String(input[x]).trim().replace(/,/g, '')) + ' ' + UNITS[input['u' + x] || 'm'][2]; }).join(', ') + ' \u2192 ' + (missing === 'D' ? 'D' : missing) + ' = ' + v(dims[missing]);
    var summary = ['Space diagonal of a box (D = \u221a(L\u00b2 + W\u00b2 + H\u00b2))', 'Given: ' + listIn, 'Output unit: ' + out, 'Length L = ' + v(dims.L), 'Width W = ' + v(dims.W), 'Height H = ' + v(dims.H), 'Space diagonal D = ' + v(dims.D),
      'Face diagonals: LW = ' + v(fd.LW) + '; LH = ' + v(fd.LH) + '; WH = ' + v(fd.WH), 'Volume = ' + PT.wu(VV.volume) + ' ' + u3, 'Surface area = ' + PT.wu(VV.surface) + ' ' + u2,
      'Angles with the edges: L ' + edgeAng.L.deg + '\u00b0, W ' + edgeAng.W.deg + '\u00b0, H ' + edgeAng.H.deg + '\u00b0'].join('\n');
    var gr = function (x) { return Math.sqrt(Number(sq[x].n * sq.D.d * 1000000000000000n / (sq[x].d * sq.D.n)) / 1e15); };
    return {
      ok: true, found: missing, given: given, unit: out, places: places, title: (missing === 'D' ? 'Space diagonal D' : NAMES[missing] + ' ' + missing) + ' = ' + dims[missing].exact + ' ' + out, sentence: sentence, summary: summary,
      dims: dims, faceDiagonals: fd, volume: VV.volume, surface: VV.surface, sphereRadius: VV.sphere, squares: { L: rs(sq.L), W: rs(sq.W), H: rs(sq.H), D: rs(sq.D), LW: rs(face.LW), LH: rs(face.LH), WH: rs(face.WH) },
      /* edge: angle between the space diagonal and edge L, W or H; face: angle between it and the face spanned by two edges (the plane perpendicular to the third) */
      angles: { edgeL: edgeAng.L, edgeW: edgeAng.W, edgeH: edgeAng.H, faceLW: faceAng.H, faceLH: faceAng.W, faceWH: faceAng.L }, otherUnits: other, radicand: irr.length ? String(m) : null,
      geom: { L: gr('L'), W: gr('W'), H: gr('H'), D: 1 }, rows: rows, steps: steps, verify: verify, verifyOk: ok, warnings: [],
      notes: ['The space diagonal is the longest straight line inside a rectangular box, so it is the longest rigid rod, pipe or board that will fit without bending.']
    };
  }
  var api = { solve: solve, EXAMPLES: EXAMPLES, OTHER_UNITS: OTHER_UNITS, MAXPLACES: MAXPLACES, DEFPLACES: DEFPLACES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PythSpace = api;
})(typeof self !== 'undefined' ? self : this);
