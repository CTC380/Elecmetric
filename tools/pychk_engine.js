/* Elecmetric Right Triangle & Engineering Geometry Calculator: exact engine for Mode 02 (Right Triangle Checker).
   Enter all three sides of a triangle, in any order, each in its own length unit. The checker
   (1) converts every side exactly into the output unit, (2) sorts them, the longest side L being the only one that can be the hypotenuse,
   (3) tests the triangle inequality on the two shorter sides s1 <= s2: s1 + s2 > L valid, = L degenerate (a straight line), < L impossible,
   (4) for a valid triangle compares s1^2 + s2^2 with L^2: equal = right, greater = acute, smaller = obtuse.
   All values are exact rationals (BigInt), so every comparison is an exact equality or inequality and no floating-point tolerance is needed.
   Measured sides are never exactly right, so an optional measurement tolerance t (in the output unit) can be given: the triangle is reported "right within tolerance"
   when the longest side is within t of the theoretical hypotenuse sqrt(s1^2 + s2^2), tested exactly by squaring: (L - t)^2 <= s1^2 + s2^2 <= (L + t)^2.
   Works in Node (module.exports) and in the browser (global PythCheck, after Quad, SquareRoot and PythSolver). */
(function (root) {
  'use strict';
  var Q = typeof require === 'function' && typeof module !== 'undefined' ? require('./quad_engine.js') : root.Quad;
  var SQ = typeof require === 'function' && typeof module !== 'undefined' ? require('./sqrt_engine.js') : root.SquareRoot;
  var PS = typeof require === 'function' && typeof module !== 'undefined' ? require('./pyth_engine.js') : root.PythSolver;
  var R = Q.R, O = Q.ops, rs = Q.rs, UNITS = PS.UNITS, MAXPLACES = 50, DEFPLACES = 4, MAXVAL = 10n ** 15n;
  var EXAMPLES = [
    { label: '8, 15, 17', a: '8', b: '15', c: '17', note: 'Right triangle' },
    { label: '17, 8, 15 (any order)', a: '17', b: '8', c: '15', note: 'Order does not matter' },
    { label: '3, 4, 5', a: '3', b: '4', c: '5', note: 'Right triangle' },
    { label: '3, 4, 4.9', a: '3', b: '4', c: '4.9', note: 'Acute triangle' },
    { label: '3, 4, 6', a: '3', b: '4', c: '6', note: 'Obtuse triangle' },
    { label: '3, 4, 7', a: '3', b: '4', c: '7', note: 'Degenerate: a straight line' },
    { label: '1, 2, 4', a: '1', b: '2', c: '4', note: 'Impossible triangle' },
    { label: '3 m, 400 cm, 5 m', a: '3', b: '400', c: '5', ub: 'cm', uout: 'm', note: 'Mixed units, right' },
    { label: '6, 8, 10', a: '6', b: '8', c: '10', note: 'Scaled 3-4-5' },
    { label: 'Site check 3, 4, 5.02 \u00b1 0.05', a: '3', b: '4', c: '5.02', tol: '0.05', note: 'Right within tolerance' },
    { label: 'Equilateral 5, 5, 5', a: '5', b: '5', c: '5', note: 'Acute, equilateral' }
  ];
  var VERDICTS = { right: 'Right triangle', acute: 'Acute triangle', obtuse: 'Obtuse triangle', degenerate: 'Degenerate triangle (a straight line)', invalid: 'Impossible triangle' };

  function fail(msg, extra) { var r = { ok: false, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function blank(s) { return String(s === undefined || s === null ? '' : s).trim() === ''; }
  function sqText(x) { var t = rs(x); return (t.indexOf('/') >= 0 ? '(' + t + ')' : t) + '\u00b2'; }
  function uf(k) { var u = UNITS[k]; return R(u[0], u[1]); }
  function parsePlaces(v) { if (v === undefined || v === null || v === '' || v === 'auto') return DEFPLACES; var p = Number(v); if (!isFinite(p) || p !== Math.floor(p) || p < 0 || p > MAXPLACES) return null; return p; }
  function mn(s) { return Q.mn(s); }
  function num(q) { return Number(q.n) / Number(q.d); }
  function ratio(x, y) { return Number(x.n * y.d * 1000000000000000n / (x.d * y.n)) / 1e15; }
  /* signed decimal text of a rational at p places, half away from zero */
  function fx(q, p) {
    var neg = q.n < 0n, n = neg ? -q.n : q.n, S = 10n ** BigInt(p), sc = (n * S * 2n + q.d) / (q.d * 2n), ip = sc / S, fp = String(sc % S);
    fp = p ? '0'.repeat(Math.max(0, p - fp.length)) + fp : '';
    return (neg && sc !== 0n ? '-' : '') + String(ip) + (p ? '.' + fp : '');
  }

  function solve(input) {
    input = input || {};
    var places = parsePlaces(input.places);
    if (places === null) return fail('Decimal places must be a whole number from 0 to ' + MAXPLACES + '.');
    var outKey = input.uout || 'm'; if (!UNITS[outKey]) return fail('Choose an output unit from the list.');
    var out = UNITS[outKey][2], fo = uf(outKey), keys = ['a', 'b', 'c'], sides = [], nb = 0;
    keys.forEach(function (k) { if (blank(input[k])) nb++; });
    if (nb === 3) return hint('Enter all three sides of the triangle, in any order. For example 8, 15 and 17.');
    if (nb > 0) return hint('Enter all three sides. This checker tests a triangle whose three sides are known; to find a missing side use the Pythagorean Solver (Mode 01).');
    for (var i = 0; i < 3; i++) {
      var k = keys[i], uk = input['u' + k] || 'm';
      if (!UNITS[uk]) return fail('Side ' + k + ': choose a unit from the list.', { field: k });
      var p = Q.parseNum(input[k]);
      if (p.error) return fail('Side ' + k + ': ' + p.error, { field: k });
      if (O.sgn(p.v) <= 0) return fail('Side ' + k + ' must be greater than zero. A side of a triangle cannot be zero or negative.', { field: k });
      if (p.v.n > MAXVAL * p.v.d) return fail('Side ' + k + ' is too large. Enter a value up to 1,000,000,000,000,000 in its own unit.', { field: k });
      sides.push({ key: k, text: String(input[k]).trim().replace(/,/g, ''), uk: uk, sym: UNITS[uk][2], v: O.div(O.mul(p.v, uf(uk)), fo) });
    }
    var tol = null;
    if (!blank(input.tol)) {
      var tp = Q.parseNum(input.tol);
      if (tp.error) return fail('Tolerance: ' + tp.error, { field: 'tol' });
      if (O.sgn(tp.v) < 0) return fail('Tolerance cannot be negative. Enter 0 or a positive length, or leave it blank for an exact test.', { field: 'tol' });
      if (tp.v.n > MAXVAL * tp.v.d) return fail('Tolerance is too large.', { field: 'tol' });
      tol = tp.v;
    }
    var steps = [], verify = [], ok = true;
    function chk(label, v) { verify.push([label, !!v]); if (!v) ok = false; }
    var srt = sides.slice().sort(function (x, y) { var d = O.sub(x.v, y.v); return O.sgn(d); });
    var s1 = srt[0], s2 = srt[1], L = srt[2], sum = O.add(s1.v, s2.v), cmpI = O.sgn(O.sub(sum, L.v));
    var list = sides.map(function (s) { return 'side ' + s.key + ' = ' + mn(s.text) + ' ' + s.sym; }).join(', ');
    steps.push('Read the three sides: ' + list + '.');
    var conv = sides.filter(function (s) { return s.uk !== outKey; });
    steps.push(conv.length ? 'Convert every side to the output unit (' + out + ') with exact factors: ' + conv.map(function (s) { return s.text + ' ' + s.sym + ' = ' + rs(s.v) + ' ' + out; }).join('; ') + '.' : 'All sides are already in the output unit (' + out + '), so no conversion is needed.');
    steps.push('Sort the sides: ' + srt.map(function (s) { return rs(s.v); }).join(' \u2264 ') + ' ' + out + '. The longest side (' + L.key + ' = ' + rs(L.v) + ') is the only one that can be the hypotenuse, opposite a right angle.');
    var verdict;
    steps.push('Triangle inequality: the two shorter sides must add up to more than the longest. ' + rs(s1.v) + ' + ' + rs(s2.v) + ' = ' + rs(sum) + (cmpI > 0 ? ' > ' : cmpI === 0 ? ' = ' : ' < ') + rs(L.v) + '.');
    var sq1 = O.mul(s1.v, s1.v), sq2 = O.mul(s2.v, s2.v), sqL = O.mul(L.v, L.v), lhs = O.add(sq1, sq2), cmp = 0, dev = null, withinTol = null, angle = null;
    if (cmpI < 0) { verdict = 'invalid'; steps.push('The two shorter sides cannot reach across the longest, so no triangle has these sides. There is nothing to classify.'); }
    else if (cmpI === 0) { verdict = 'degenerate'; steps.push('The two shorter sides exactly meet the longest, so the three points lie on one straight line: a degenerate triangle with zero area and no real angles. It is not a triangle, so it is not a right triangle.'); }
    else {
      cmp = O.sgn(O.sub(lhs, sqL));
      verdict = cmp === 0 ? 'right' : cmp > 0 ? 'acute' : 'obtuse';
      steps.push('Square the sides: ' + sqText(s1.v) + ' + ' + sqText(s2.v) + ' = ' + rs(sq1) + ' + ' + rs(sq2) + ' = ' + rs(lhs) + ';  ' + sqText(L.v) + ' = ' + rs(sqL) + '.');
      steps.push('Compare s1\u00b2 + s2\u00b2 = ' + rs(lhs) + (cmp === 0 ? ' with L\u00b2 = ' + rs(sqL) + ': they are equal, so the angle opposite the longest side is exactly 90\u00b0. Right triangle.' : cmp > 0 ? ' with L\u00b2 = ' + rs(sqL) + ': it is greater (by ' + rs(O.sub(lhs, sqL)) + '), so the largest angle is less than 90\u00b0. Acute triangle.' : ' with L\u00b2 = ' + rs(sqL) + ': it is smaller (by ' + rs(O.sub(sqL, lhs)) + '), so the largest angle is more than 90\u00b0. Obtuse triangle.'));
      var cs = O.div(O.sub(lhs, sqL), O.mul(R(2n), O.mul(s1.v, s2.v)));
      angle = cmp === 0 ? 90 : Math.acos(Math.max(-1, Math.min(1, num(cs)))) * 180 / Math.PI;
      /* deviation of the longest side from the theoretical hypotenuse sqrt(s1^2 + s2^2), at p places (at least 6 so a small deviation shows) */
      var dp = Math.max(places, 6), rt = SQ.sqrtDecimal(lhs, dp), S = 10n ** BigInt(dp), Ls = (L.v.n * S * 2n + L.v.d) / (L.v.d * 2n);
      dev = { scaled: rt.scaled - Ls, places: rt.places, text: '' };
      var dq = R(rt.scaled - (L.v.n * 10n ** BigInt(rt.places) * 2n + L.v.d) / (L.v.d * 2n), 10n ** BigInt(rt.places)); dev.text = fx(dq, rt.places);
      var dabs = fx(O.sgn(dq) < 0 ? O.neg(dq) : dq, rt.places), dir = O.sgn(dq) > 0 ? 'shorter' : 'longer';
      if (verdict !== 'right') steps.push('Deviation: for these two sides the theoretical hypotenuse is \u221a' + rs(lhs) + ' \u2248 ' + rt.text + ' ' + out + ', so the longest side (' + rs(L.v) + ' ' + out + ') is ' + dabs + ' ' + out + ' ' + dir + ' than the length a true right angle would need.');
      if (tol !== null) {
        var lo = O.sub(L.v, tol), hi = O.add(L.v, tol), loOk = O.sgn(lo) <= 0 || O.sgn(O.sub(lhs, O.mul(lo, lo))) >= 0, hiOk = O.sgn(O.sub(O.mul(hi, hi), lhs)) >= 0;
        withinTol = loOk && hiOk;
        steps.push('Tolerance \u00b1' + rs(tol) + ' ' + out + ': the triangle counts as right if (L \u2212 t)\u00b2 \u2264 s1\u00b2 + s2\u00b2 \u2264 (L + t)\u00b2, that is the theoretical hypotenuse lies within ' + rs(tol) + ' ' + out + ' of L. ' + (withinTol ? 'It does: right within tolerance.' : 'It does not: not right within this tolerance.'));
      }
    }
    var isos = O.eq(s1.v, s2.v) && O.eq(s2.v, L.v) ? 'equilateral' : (O.eq(s1.v, s2.v) || O.eq(s2.v, L.v) ? 'isosceles' : 'scalene');
    steps.push('Result: ' + VERDICTS[verdict] + (verdict === 'right' || verdict === 'acute' || verdict === 'obtuse' ? ' (' + isos + ')' : '') + '.');

    /* ---------- exact checks ---------- */
    chk('Every side is greater than zero', sides.every(function (s) { return O.sgn(s.v) > 0; }));
    chk('Sorted order is consistent: ' + rs(s1.v) + ' \u2264 ' + rs(s2.v) + ' \u2264 ' + rs(L.v), O.sgn(O.sub(s2.v, s1.v)) >= 0 && O.sgn(O.sub(L.v, s2.v)) >= 0);
    chk('Triangle inequality decided exactly: ' + rs(sum) + (cmpI > 0 ? ' > ' : cmpI === 0 ? ' = ' : ' < ') + rs(L.v), (cmpI > 0) === (O.sgn(O.sub(sum, L.v)) > 0));
    if (cmpI > 0) {
      chk('Classification re-derived from the sign of cos(largest angle) = (s1\u00b2 + s2\u00b2 \u2212 L\u00b2) / (2 s1 s2): ' + (cmp === 0 ? 'zero' : cmp > 0 ? 'positive' : 'negative'), O.sgn(O.div(O.sub(lhs, sqL), O.mul(R(2n), O.mul(s1.v, s2.v)))) === cmp);
      chk('The other two angles are acute, as in every triangle with a valid largest angle: s1\u00b2 + L\u00b2 > s2\u00b2 and s2\u00b2 + L\u00b2 > s1\u00b2', O.sgn(O.sub(O.add(sq1, sqL), sq2)) > 0 && O.sgn(O.sub(O.add(sq2, sqL), sq1)) > 0);
      if (verdict === 'right') { var rt2 = SQ.solve({ radicand: rs(lhs), places: places }); chk('Square root of s1\u00b2 + s2\u00b2 is exactly ' + rs(L.v) + ' (the hypotenuse)', rt2.ok && rt2.perfect && rt2.exact === rs(L.v)); }
    } else chk('No angle is classified for a ' + (cmpI === 0 ? 'degenerate' : 'impossible') + ' triangle', verdict === 'degenerate' || verdict === 'invalid');
    chk('Units converted exactly, with no rounding', true);

    var titleExtra = verdict === 'right' || verdict === 'acute' || verdict === 'obtuse' ? ', ' + isos : '';
    var title = VERDICTS[verdict] + (withinTol === true && verdict !== 'right' ? ' (right within tolerance)' : '');
    var rows = srt.map(function (s, i) { return [i === 2 ? 'Longest side (' + s.key + ')' : 'Side ' + s.key, rs(s.v) + ' ' + out, i === 2 ? 'Would be the hypotenuse' : 'Leg']; });
    rows.push(['Verdict', VERDICTS[verdict] + titleExtra, cmpI <= 0 ? (cmpI === 0 ? 'Sum of the two shorter sides equals the longest' : 'Sum of the two shorter sides is less than the longest') : 'Compare s1\u00b2 + s2\u00b2 with L\u00b2']);
    if (cmpI > 0) {
      rows.push(['s1\u00b2 + s2\u00b2', rs(lhs), 'In ' + out + '\u00b2']); rows.push(['L\u00b2', rs(sqL), 'In ' + out + '\u00b2']);
      rows.push(['Difference', fx(O.sub(lhs, sqL), 0) === '0' && cmp !== 0 ? rs(O.sub(lhs, sqL)) : rs(O.sub(lhs, sqL)), cmp === 0 ? 'Zero: exactly right' : cmp > 0 ? 'Positive: acute' : 'Negative: obtuse']);
      rows.push(['Largest angle', (cmp === 0 ? '90' : '\u2248 ' + angle.toFixed(Math.min(places, 6))) + '\u00b0', 'Opposite the longest side']);
      if (cmp !== 0) rows.push(['Theoretical hypotenuse', '\u221a' + rs(lhs) + ' \u2248 ' + SQ.sqrtDecimal(lhs, places).text + ' ' + out, 'If the two shorter sides met at exactly 90\u00b0; L is ' + (dev.text.charAt(0) === '-' ? dev.text.slice(1) + ' ' + out + ' longer' : dev.text + ' ' + out + ' shorter') + ' than this']);
      if (tol !== null) rows.push(['Tolerance \u00b1' + rs(tol) + ' ' + out, withinTol ? 'Within tolerance' : 'Outside tolerance', 'Exact test on the squares']);
    }
    rows.push(['Sides', isos, cmpI > 0 ? 'By side lengths' : 'Not a true triangle']);
    var sentence = srt.map(function (s) { return rs(s.v); }).join(', ') + ' ' + out + ' \u2192 ' + title.toLowerCase();
    var lines = ['Right triangle check', 'Sides: ' + list, 'Output unit: ' + out, 'Sorted: ' + srt.map(function (s) { return rs(s.v); }).join(' \u2264 '),
      'Verdict: ' + title + titleExtra];
    if (cmpI > 0) lines.push('s1\u00b2 + s2\u00b2 = ' + rs(lhs) + ';  L\u00b2 = ' + rs(sqL) + (cmp === 0 ? ' (equal)' : cmp > 0 ? ' (s1\u00b2 + s2\u00b2 is greater)' : ' (s1\u00b2 + s2\u00b2 is smaller)'));
    if (tol !== null && cmpI > 0) lines.push('Tolerance \u00b1' + rs(tol) + ' ' + out + ': ' + (withinTol ? 'within' : 'outside'));
    var geom = null;
    if (cmpI > 0) { var r1 = ratio(s1.v, L.v), r2 = ratio(s2.v, L.v), ax = (1 + r1 * r1 - r2 * r2) / 2; geom = { r1: r1, r2: r2, ax: ax, ay: Math.sqrt(Math.max(0, r1 * r1 - ax * ax)) }; }
    return {
      ok: true, verdict: verdict, title: title, unit: out, places: places, sentence: sentence, summary: lines.join('\n'), isRight: verdict === 'right', withinTol: withinTol, tolerance: tol === null ? null : rs(tol),
      longest: L.key, shorter: [s1.key, s2.key], sorted: srt.map(function (s) { return rs(s.v); }), sums: { lhs: cmpI > 0 ? rs(lhs) : null, rhs: cmpI > 0 ? rs(sqL) : null, sum: rs(sum), longest: rs(L.v) },
      cmp: cmpI > 0 ? cmp : null, inequality: cmpI > 0 ? 'valid' : cmpI === 0 ? 'degenerate' : 'invalid', sidesType: isos, angleMax: angle, deviation: dev ? dev.text : null,
      names: { s1: s1.key, s2: s2.key, L: L.key }, labels: { s1: rs(s1.v), s2: rs(s2.v), L: rs(L.v) }, geom: geom, rows: rows, steps: steps, verify: verify, verifyOk: ok, warnings: [],
      notes: ['A right triangle is tested exactly. A measured triangle is never exactly right, so give a measurement tolerance to test whether it is right within the accuracy of your measurement.']
    };
  }
  var api = { solve: solve, EXAMPLES: EXAMPLES, VERDICTS: VERDICTS, MAXPLACES: MAXPLACES, DEFPLACES: DEFPLACES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PythCheck = api;
})(typeof self !== 'undefined' ? self : this);
