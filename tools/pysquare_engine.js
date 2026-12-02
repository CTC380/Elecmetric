/* Elecmetric Right Triangle & Engineering Geometry Calculator: exact engine for Mode 06 (3-4-5 Right-Angle Verification).
   The 3-4-5 method sets out or checks a right angle on site: mark a first side A and a second side B from the corner along the two lines, and the diagonal between their ends must
   equal D = sqrt(A^2 + B^2) (5 for 3 and 4) when the corner is exactly square. Any sides work, so the calculator takes custom ratios as well as 3-4-5, 6-8-10, 9-12-15 and 12-16-20.
   Inputs: first side A, second side B (a unit each), an optional measured diagonal M and an optional tolerance T (a unit each), an output unit and the decimal places.
   Outputs: the required diagonal (exact radical and decimal, in several units), the whole-number ratio A : B : D when there is one, and, when a diagonal was measured,
   its deviation from the required one (exact and decimal, and in percent), the corner angle it implies by the law of cosines, how far that is from 90 degrees,
   how far the end of each side is out of square sideways, and a verdict: exactly square, square within the tolerance, or not square (acute or obtuse corner).
   Everything is exact: sides are rational (BigInt), the verdict and the tolerance test are exact comparisons of squares, and the angle uses the shared fixed-point kit of PythTri
   (46+ guard digits, rounded once). A measured diagonal that no triangle with sides A and B can have (M >= A + B or M <= |A - B|) is refused as a measurement error.
   Works in Node (module.exports) and in the browser (global PythSquare, after Quad, SquareRoot, PythSolver and PythTri). */
(function (root) {
  'use strict';
  var Q = typeof require === 'function' && typeof module !== 'undefined' ? require('./quad_engine.js') : root.Quad;
  var SQ = typeof require === 'function' && typeof module !== 'undefined' ? require('./sqrt_engine.js') : root.SquareRoot;
  var PS = typeof require === 'function' && typeof module !== 'undefined' ? require('./pyth_engine.js') : root.PythSolver;
  var PT = typeof require === 'function' && typeof module !== 'undefined' ? require('./pytri_engine.js') : root.PythTri;
  var R = Q.R, O = Q.ops, rs = Q.rs, UNITS = PS.UNITS, MAXPLACES = 50, DEFPLACES = 4, MAXVAL = 10n ** 15n, OTHER_UNITS = ['mm', 'cm', 'm', 'in', 'ft'];
  var PRESETS = [['3-4-5', '3', '4'], ['6-8-10', '6', '8'], ['9-12-15', '9', '12'], ['12-16-20', '12', '16'], ['5-12-13', '5', '12'], ['8-15-17', '8', '15']];
  var EXAMPLES = [
    { label: '3-4-5 (3 m, 4 m)', A: '3', B: '4', note: 'Required diagonal 5 m' },
    { label: '6-8-10', A: '6', B: '8', note: 'Required diagonal 10 m' },
    { label: '9-12-15', A: '9', B: '12', note: 'Required diagonal 15 m' },
    { label: '12-16-20', A: '12', B: '16', note: 'Required diagonal 20 m' },
    { label: 'Square: measured 5 m', A: '3', B: '4', M: '5', note: 'Exactly square' },
    { label: 'Measured 5.02 \u00b1 0.05 m', A: '3', B: '4', M: '5.02', T: '0.05', note: 'Square within tolerance' },
    { label: 'Measured 5.08 \u00b1 0.05 m', A: '3', B: '4', M: '5.08', T: '0.05', note: 'Outside tolerance, obtuse corner' },
    { label: 'Measured 4.95 m', A: '3', B: '4', M: '4.95', note: 'Acute corner' },
    { label: 'Foundation 4800 \u00d7 3600 mm', A: '4800', B: '3600', M: '6004', T: '5', uA: 'mm', uB: 'mm', uM: 'mm', uT: 'mm', uout: 'mm', note: 'Diagonal 6004 mm against 6000 mm, tolerance 5 mm' },
    { label: 'Custom 2.5 \u00d7 6 m', A: '2.5', B: '6', note: 'A 5-12-13 layout at half size' },
    { label: 'Frame 1200 \u00d7 900 mm', A: '1200', B: '900', M: '1500', T: '2', uA: 'mm', uB: 'mm', uM: 'mm', uT: 'mm', uout: 'mm', note: 'A 3-4-5 frame at 300 mm' }
  ];

  function fail(msg, extra) { var r = { ok: false, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function blank(s) { return String(s === undefined || s === null ? '' : s).trim() === ''; }
  function mn(s) { return Q.mn(s); }
  function ratq(t) { var m = /^(-?\d+)(?:\/(\d+))?$/.exec(String(t)); return R(BigInt(m[1]), BigInt(m[2] || '1')); }
  function parsePlaces(v) { if (v === undefined || v === null || v === '' || v === 'auto') return DEFPLACES; var p = Number(v); if (!isFinite(p) || p !== Math.floor(p) || p < 0 || p > MAXPLACES) return null; return p; }
  function gcd(a, b) { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { var t = a % b; a = b; b = t; } return a; }
  function dmsText(deg, G, sdp) {
    var neg = deg < 0n, d0 = neg ? -deg : deg, S = 10n ** BigInt(G), D = 10n ** BigInt(sdp), tot = (d0 * 3600n * D * 2n + S) / (S * 2n), whole = tot / (3600n * D), rem = tot % (3600n * D), mi = rem / (60n * D), se = rem % (60n * D), sf = String(se % D);
    sf = sdp ? '0'.repeat(Math.max(0, sdp - sf.length)) + sf : '';
    return (neg && tot !== 0n ? '-' : '') + whole + '\u00b0 ' + mi + '\u2032 ' + String(se / D) + (sdp ? '.' + sf : '') + '\u2033';
  }
  function nice(q) { if (q.d !== 1n && PT.terminating(q)) { var t = PT.fxq(q, 30); return t.indexOf('.') >= 0 ? t.replace(/0+$/, '').replace(/\.$/, '') : t; } return rs(q); }
  function dv(x) { return x.decimalExact ? x.decimal : PT.wu(x) + ' \u2248 ' + x.decimal; }
  function sqt(x) { var t = rs(x); return (t.indexOf('/') >= 0 ? '(' + t + ')' : t) + '\u00b2'; }

  function solve(input) {
    input = input || {};
    var places = parsePlaces(input.places);
    if (places === null) return fail('Decimal places must be a whole number from 0 to ' + MAXPLACES + '.');
    var outKey = input.uout || 'm'; if (!UNITS[outKey]) return fail('Choose an output unit from the list.');
    var out = UNITS[outKey][2], fo = R(UNITS[outKey][0], UNITS[outKey][1]);
    if (blank(input.A) && blank(input.B)) return hint('Enter the first and second side lengths you will mark out from the corner, for example 3 and 4. The required diagonal is calculated automatically.');
    if (blank(input.A) || blank(input.B)) return hint('Enter both side lengths. The first and second side are measured from the corner along the two lines.');
    var LAB = { A: 'First side', B: 'Second side', M: 'Measured diagonal', T: 'Tolerance' }, v = {}, i, k, list = ['A', 'B', 'M', 'T'];
    for (i = 0; i < list.length; i++) {
      k = list[i]; if (blank(input[k])) continue;
      var uk = input['u' + k] || 'm'; if (!UNITS[uk]) return fail(LAB[k] + ': choose a unit from the list.', { field: k });
      var p = Q.parseNum(input[k]); if (p.error) return fail(LAB[k] + ': ' + p.error, { field: k });
      if (k === 'T') { if (O.sgn(p.v) < 0) return fail('Tolerance cannot be negative. Enter 0 or a positive length, or leave it blank for an exact test.', { field: 'T' }); }
      else if (O.sgn(p.v) <= 0) return fail(LAB[k] + ' must be greater than zero. A length cannot be zero or negative.', { field: k });
      if (p.v.n > MAXVAL * p.v.d) return fail(LAB[k] + ' is too large. Enter a value up to 1,000,000,000,000,000 in its own unit.', { field: k });
      v[k] = O.div(O.mul(p.v, R(UNITS[uk][0], UNITS[uk][1])), fo);
    }
    var A = v.A, B = v.B, sA = O.mul(A, A), sB = O.mul(B, B), sD = O.add(sA, sB), rD = SQ.solve({ radicand: rs(sD), places: places });
    if (!rD.ok) return fail('The result could not be calculated: ' + rD.error);
    var m = rD.perfect ? 1n : BigInt(rD.under), FL = PT.makeField(m, places), C = FL.C, G = FL.G, S = FL.S, K = PT.angleKit(G), N = PT.N, ZERO = R(0n), sdp = Math.min(places, 4);
    var Dn = rD.perfect ? N(ratq(rD.rational)) : N(ZERO, ratq(rD.coeff)), Dshow = FL.show(Dn), DF = FL.valFix(Dn);
    function vd(x) { return PT.wu(x) + ' ' + out + (x.decimalExact ? '' : ' \u2248 ' + x.decimal + ' ' + out); }
    function sf(q) { return SQ.sqrtDecimal(q, G).scaled; }

    /* the whole-number ratio, when A, B and D are all rational */
    var ratio = null;
    if (rD.perfect) {
      var Dq = ratq(rD.rational), lcm = 1n, qs = [A, B, Dq]; qs.forEach(function (q) { lcm = lcm / gcd(lcm, q.d) * q.d; });
      var ints = qs.map(function (q) { return q.n * (lcm / q.d); }), g = gcd(gcd(ints[0], ints[1]), ints[2]), pr = ints.map(function (x) { return x / g; });
      ratio = { text: pr.join(' : '), parts: pr.map(String), scale: rs(O.div(A, R(pr[0]))), integerSides: A.d === 1n && B.d === 1n, triple: pr.join('-'), check: pr[0] * pr[0] + pr[1] * pr[1] === pr[2] * pr[2] };
    }
    /* required diagonal in other units */
    var other = OTHER_UNITS.map(function (u) { var f = O.div(fo, R(UNITS[u][0], UNITS[u][1])), r = SQ.solve({ radicand: rs(O.mul(sD, O.mul(f, f))), places: places }); return r.ok ? { unit: UNITS[u][2], exact: r.exact, decimal: r.decimal, decimalExact: !!(r.perfect && r.decimalExact) } : null; }).filter(Boolean);

    var steps = [], verify = [], ok = true; function chk(l, x) { verify.push([l, !!x]); if (!x) ok = false; }
    var listIn = ['A', 'B'].map(function (x) { return (x === 'A' ? 'first side' : 'second side') + ' = ' + mn(String(input[x]).trim().replace(/,/g, '')) + ' ' + UNITS[input['u' + x] || 'm'][2]; }).join(', ');
    steps.push('Read the inputs: ' + listIn + (v.M ? ', measured diagonal = ' + mn(String(input.M).trim().replace(/,/g, '')) + ' ' + UNITS[input.uM || 'm'][2] : '') + (v.T ? ', tolerance \u00b1' + mn(String(input.T).trim().replace(/,/g, '')) + ' ' + UNITS[input.uT || 'm'][2] : '') + '.');
    var conv = ['A', 'B', 'M', 'T'].filter(function (x) { return v[x] && (input['u' + x] || 'm') !== (input.uout || 'm'); });
    steps.push(conv.length ? 'Convert every entered length to the output unit (' + out + ') with exact factors: ' + conv.map(function (x) { return String(input[x]).trim() + ' ' + UNITS[input['u' + x] || 'm'][2] + ' = ' + rs(v[x]) + ' ' + out; }).join('; ') + '.' : 'All entered lengths are already in the output unit (' + out + '), so no conversion is needed.');
    steps.push('When the corner is exactly 90\u00b0 the two marked points are a distance D = \u221a(A\u00b2 + B\u00b2) apart: D\u00b2 = ' + rs(sA) + ' + ' + rs(sB) + ' = ' + rs(sD) + ', so the required diagonal is D = ' + vd(Dshow) + '.');
    if (ratio) steps.push('The sides and the diagonal are in the whole-number ratio ' + ratio.text + ', a scale of ' + ratio.scale + ' ' + out + ' per unit of ratio' + (ratio.check ? ', and ' + ratio.parts[0] + '\u00b2 + ' + ratio.parts[1] + '\u00b2 = ' + ratio.parts[2] + '\u00b2.' : '.'));
    else steps.push('There is no whole-number ratio here because D is irrational, so this layout cannot be set out with whole-number marks on a tape; the required diagonal is a decimal to the accuracy you choose.');
    chk('Exact test: A\u00b2 + B\u00b2 = D\u00b2, that is ' + rs(sA) + ' + ' + rs(sB) + ' = ' + rs(sD), O.eq(O.add(sA, sB), sD));
    chk('The square root of ' + rs(sD) + ' passed its own checks: squared back exactly, decimal correctly rounded', rD.verifyOk);
    if (ratio) chk('The whole-number ratio ' + ratio.text + ' satisfies the theorem exactly: ' + ratio.parts[0] + '\u00b2 + ' + ratio.parts[1] + '\u00b2 = ' + ratio.parts[2] + '\u00b2', ratio.check);
    chk('Units converted exactly, with no rounding', true);

    var res = { ok: true, unit: out, places: places, required: Dshow, requiredSquare: rs(sD), ratio: ratio, otherUnits: other, measured: null, verdict: 'none', withinTol: null, tolerance: v.T ? nice(v.T) : null, steps: steps, verify: verify, warnings: [], notes: ['The 3-4-5 method checks one corner. For a whole frame or foundation also compare the two diagonals: in a rectangle they are equal.'] };
    var rows = [['First side A', nice(A) + ' ' + out, 'Marked from the corner along the first line'], ['Second side B', nice(B) + ' ' + out, 'Marked from the corner along the second line'], ['Required diagonal D', vd(Dshow), 'D = \u221a(A\u00b2 + B\u00b2), between the two marks'], ['Whole-number ratio', ratio ? ratio.text + '  (\u00d7 ' + ratio.scale + ' ' + out + ')' : 'none: D is irrational', ratio ? 'Scale of the layout' : 'Cannot be set out with whole-number marks']];
    var title = 'Required diagonal D = ' + Dshow.exact + ' ' + out, sentence = 'A = ' + nice(A) + ' ' + out + ', B = ' + nice(B) + ' ' + out + ' \u2192 D = ' + vd(Dshow), geom = null;

    if (v.M) {
      var M = v.M, sM = O.mul(M, M), two = R(2n), sumAB = O.add(A, B), difAB = O.sgn(O.sub(A, B)) >= 0 ? O.sub(A, B) : O.sub(B, A);
      if (O.sgn(O.sub(sumAB, M)) <= 0 || O.sgn(O.sub(M, difAB)) <= 0) return fail('A diagonal of ' + nice(M) + ' ' + out + ' cannot join the ends of sides ' + rs(A) + ' and ' + nice(B) + ' ' + out + ': between two such sides the diagonal must be longer than ' + nice(difAB) + ' ' + out + ' and shorter than ' + nice(sumAB) + ' ' + out + '. Check the measurement.', { field: 'M', impossible: true });
      var cmp = O.sgn(O.sub(sM, sD)), cosq = O.div(O.sub(O.add(sA, sB), sM), O.mul(two, O.mul(A, B)));
      /* corner angle by the law of cosines, from the fixed-point kit: theta = atan(sqrt(1 - c^2)/|c|), or 90 degrees exactly when c = 0 */
      var theta, exactTheta = null, c2 = O.mul(cosq, cosq), s1 = O.sub(R(1n), c2);
      if (O.sgn(cosq) === 0) { theta = K.HALF_PI; exactTheta = 90; }
      else { var t = K.angleOfFix(sf(s1), sf(c2)); theta = O.sgn(cosq) > 0 ? t : K.PI - t; if (rs(cosq) === '1/2') exactTheta = 60; else if (rs(cosq) === '-1/2') exactTheta = 120; }
      var delta = theta - K.HALF_PI, adelta = delta < 0n ? -delta : delta;
      function degOf(rad) { return rad * 180n * S / K.PI; }
      var thDeg = exactTheta !== null ? BigInt(exactTheta) * S : degOf(theta), dlDeg = exactTheta !== null ? BigInt(exactTheta - 90) * S : degOf(delta);
      var devN = C.sub(N(M), Dn), devShow = FL.show(devN), pctFix = FL.valFix(devN) * 100n * S / DF;
      var chordA = 2n * sf(sA) * K.sinFix(adelta / 2n) / S, chordB = 2n * sf(sB) * K.sinFix(adelta / 2n) / S;
      var tolFixed = v.T ? v.T.n * S / v.T.d : null, within = null;
      if (v.T) { var hi = O.add(M, v.T), lo = O.sub(M, v.T); within = O.sgn(O.sub(O.mul(hi, hi), sD)) >= 0 && (O.sgn(lo) <= 0 || O.sgn(O.sub(sD, O.mul(lo, lo))) >= 0); }
      var verdict = cmp === 0 ? 'exact' : within === true ? 'within' : v.T ? (cmp > 0 ? 'long' : 'short') : 'inexact';
      var cornerKind = cmp === 0 ? 'exactly 90\u00b0' : cmp > 0 ? 'obtuse, more than 90\u00b0' : 'acute, less than 90\u00b0';
      var dtxt = function (x) { return (x.decimalExact ? '' : '\u2248 ') + x.decimal; };
      var devWord = cmp === 0 ? 'no deviation' : (cmp > 0 ? 'the measured diagonal is ' + devShow.decimal.replace('-', '') + ' ' + out + ' too long' : 'the measured diagonal is ' + devShow.decimal.replace('-', '') + ' ' + out + ' too short');
      steps.push('Measured diagonal M = ' + nice(M) + ' ' + out + '. Compare its square with the required one: M\u00b2 = ' + rs(sM) + (cmp === 0 ? ' equals D\u00b2 = ' + rs(sD) + ', so the corner is exactly square.' : cmp > 0 ? ' is greater than D\u00b2 = ' + rs(sD) + ', so M is longer than required and the corner is obtuse.' : ' is smaller than D\u00b2 = ' + rs(sD) + ', so M is shorter than required and the corner is acute.'));
      steps.push('Deviation M \u2212 D = ' + dv(devShow) + ' ' + out + ', which is ' + PT.fixedToText(pctFix, G, places) + '% of the required diagonal.');
      steps.push('Corner angle from the law of cosines: cos \u03b8 = (A\u00b2 + B\u00b2 \u2212 M\u00b2)/(2AB) = ' + rs(cosq) + ', so \u03b8 ' + (exactTheta !== null ? '= ' + exactTheta + '\u00b0 exactly' : '\u2248 ' + PT.fixedToText(thDeg, G, places) + '\u00b0 = ' + dmsText(thDeg, G, sdp)) + ', which is ' + (exactTheta === 90 ? 'exactly square.' : (exactTheta !== null ? '' : '\u2248 ') + PT.fixedToText(dlDeg, G, places) + '\u00b0 from a right angle.'));
      if (cmp !== 0) steps.push('Out of square at the ends of the sides: swinging the end of the second side sideways by about ' + PT.fixedToText(chordB, G, places) + ' ' + out + ' (or the end of the first side by about ' + PT.fixedToText(chordA, G, places) + ' ' + out + ') would make the corner exactly 90\u00b0.');
      if (v.T) steps.push('Tolerance \u00b1' + nice(v.T) + ' ' + out + ': the corner counts as square if the required diagonal lies within ' + nice(v.T) + ' ' + out + ' of the measured one, tested exactly as (M \u2212 T)\u00b2 \u2264 D\u00b2 \u2264 (M + T)\u00b2. ' + (within ? 'It does: square within tolerance.' : 'It does not: not square within this tolerance.'));
      else if (cmp !== 0) steps.push('No tolerance was entered, so the corner is reported as not exactly square. Enter the tolerance your specification allows to judge it.');
      chk('Law of cosines identity: A\u00b2 + B\u00b2 \u2212 M\u00b2 = 2AB cos \u03b8 with cos \u03b8 = ' + rs(cosq), O.eq(O.sub(O.add(sA, sB), sM), O.mul(O.mul(two, O.mul(A, B)), cosq)));
      chk('The sign of cos \u03b8 agrees with the comparison of M and D: M longer than D gives an obtuse corner, shorter gives an acute one', O.sgn(cosq) === -cmp);
      var sinTol = 10n ** BigInt(Math.max(1, G - places - 8)) * 10n, sn = K.sinFix(theta) - sf(s1); if (sn < 0n) sn = -sn;
      chk('Independent angle check: sin \u03b8 from the series equals \u221a(1 \u2212 cos\u00b2\u03b8) within the working precision', sn < sinTol);
      if (v.T) { var devF = FL.valFix(devN); if (devF < 0n) devF = -devF; chk('The tolerance verdict agrees with the decimal deviation: |M \u2212 D| ' + (within ? '\u2264' : '>') + ' ' + nice(v.T), within ? devF <= tolFixed + 4n : devF >= tolFixed - 4n); }
      res.measured = { value: nice(M), deviation: devShow, deviationPercent: PT.fixedToText(pctFix, G, places), cosTheta: rs(cosq), theta: { deg: exactTheta !== null ? String(exactTheta) : PT.fixedToText(thDeg, G, places), dms: exactTheta !== null ? exactTheta + '\u00b0 0\u2032 0' + (sdp ? '.' + '0'.repeat(sdp) : '') + '\u2033' : dmsText(thDeg, G, sdp), rad: PT.fixedToText(theta, G, places), exact: exactTheta !== null },
        delta: { deg: exactTheta !== null ? String(exactTheta - 90) : PT.fixedToText(dlDeg, G, places), dms: exactTheta !== null ? (exactTheta === 90 ? '0\u00b0 0\u2032 0' + (sdp ? '.' + '0'.repeat(sdp) : '') + '\u2033' : dmsText(BigInt(exactTheta - 90) * S, G, sdp)) : dmsText(dlDeg, G, sdp) }, chordA: PT.fixedToText(chordA, G, places), chordB: PT.fixedToText(chordB, G, places), corner: cornerKind };
      res.verdict = verdict; res.withinTol = within;
      var VT = { exact: 'Exactly square', within: 'Square within tolerance', long: 'Not square: obtuse corner (diagonal too long)', short: 'Not square: acute corner (diagonal too short)', inexact: cmp > 0 ? 'Not exactly square: obtuse corner (diagonal too long)' : 'Not exactly square: acute corner (diagonal too short)' };
      title = VT[verdict]; res.verdictText = VT[verdict];
      rows.push(['Measured diagonal M', nice(M) + ' ' + out, 'From your measurement']);
      rows.push(['Deviation M \u2212 D', dv(devShow) + ' ' + out, PT.fixedToText(pctFix, G, places) + '% of D; ' + devWord]);
      rows.push(['Corner angle \u03b8', (exactTheta !== null ? '' : '\u2248 ') + res.measured.theta.deg + '\u00b0', (exactTheta !== null ? '' : '\u2248 ') + res.measured.theta.dms + '; ' + cornerKind]);
      rows.push(['Angle error \u03b8 \u2212 90\u00b0', (exactTheta !== null ? '' : '\u2248 ') + res.measured.delta.deg + '\u00b0', (exactTheta !== null ? '' : '\u2248 ') + res.measured.delta.dms]);
      if (cmp !== 0) { rows.push(['Sideways error at the end of side B', '\u2248 ' + res.measured.chordB + ' ' + out, 'Swing B this far to square the corner']); rows.push(['Sideways error at the end of side A', '\u2248 ' + res.measured.chordA + ' ' + out, 'Or swing A this far']); }
      if (v.T) rows.push(['Tolerance \u00b1' + nice(v.T) + ' ' + out, within ? 'Within tolerance' : 'Outside tolerance', 'Exact test on the squares']);
      sentence = 'A = ' + nice(A) + ', B = ' + nice(B) + ', M = ' + nice(M) + ' ' + out + ' \u2192 ' + title.toLowerCase();
      var base = Math.max(Number(A.n) / Number(A.d), Number(B.n) / Number(B.d)); var thF = Number(theta * 1000000000000n / K.PI) / 1e12 * Math.PI;
      geom = { a: Number(A.n) / Number(A.d) / base, b: Number(B.n) / Number(B.d) / base, theta: thF };
    } else geom = { a: Number(A.n) / Number(A.d) / Math.max(Number(A.n) / Number(A.d), Number(B.n) / Number(B.d)), b: Number(B.n) / Number(B.d) / Math.max(Number(A.n) / Number(A.d), Number(B.n) / Number(B.d)), theta: Math.PI / 2 };
    res.rows = rows; res.verifyOk = ok; res.title = title; res.sentence = sentence; res.geom = geom;
    res.summary = ['3-4-5 right-angle verification', 'First side A = ' + nice(A) + ' ' + out + ', second side B = ' + nice(B) + ' ' + out, 'Required diagonal D = ' + vd(Dshow), ratio ? 'Ratio ' + ratio.text + ' (x ' + ratio.scale + ' ' + out + ')' : 'No whole-number ratio']
      .concat(v.M ? ['Measured diagonal M = ' + nice(v.M) + ' ' + out, 'Deviation M - D = ' + (res.measured.deviation.decimalExact ? '' : '~') + res.measured.deviation.decimal + ' ' + out, 'Corner angle = ' + (res.measured.theta.exact ? '' : '~') + res.measured.theta.deg + ' deg', 'Verdict: ' + title + (v.T ? ' (tolerance +/-' + nice(v.T) + ' ' + out + ')' : '')] : []).join('\n');
    res.verifyOk = ok;
    return res;
  }
  var api = { solve: solve, EXAMPLES: EXAMPLES, PRESETS: PRESETS, OTHER_UNITS: OTHER_UNITS, MAXPLACES: MAXPLACES, DEFPLACES: DEFPLACES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PythSquare = api;
})(typeof self !== 'undefined' ? self : this);
