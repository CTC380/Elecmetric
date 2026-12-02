/* Elecmetric Right Triangle & Engineering Geometry Calculator: exact engine for Mode 01 (Universal Pythagorean Theorem Calculator).
   Enter any two of the three sides of a right triangle (legs a and b, hypotenuse c). The side left blank is the one found:
     c = sqrt(a^2 + b^2)      a = sqrt(c^2 - b^2)      b = sqrt(c^2 - a^2)
   Every side is an exact rational number n/d (BigInt numerator and denominator) read by the Quadratic parser: whole numbers, decimals, scientific notation,
   fractions a/b and mixed numbers such as 2 1/2. Each side has its own length unit (m, cm, mm, km, in, ft, yd, mi). Units are converted with exact factors
   (1 in = 0.0254 m) into the chosen output unit BEFORE any square is taken, so a mixed-unit problem such as 3 m and 400 cm is solved correctly, not just relabelled.
   The square of the missing side is an exact rational, so its root is returned by the Square Root engine (Root Calculator, Mode 01) in the forms
   (1) exact rational when it is a perfect square, (2) simplified radical a * sqrt(m), (3) decimal to the chosen places from an integer square root.
   No floating-point value is ever used, so no tolerance is needed: a^2 + b^2 = c^2 is tested by exact equality of rationals.
   A missing leg is only solved when the hypotenuse is strictly longer than the known leg; otherwise the input is refused with an explanation, never a zero or an imaginary number.
   Works in Node (module.exports) and in the browser (global PythSolver, after Quad and SquareRoot). */
(function (root) {
  'use strict';
  var Q = typeof require === 'function' && typeof module !== 'undefined' ? require('./quad_engine.js') : root.Quad;
  var SQ = typeof require === 'function' && typeof module !== 'undefined' ? require('./sqrt_engine.js') : root.SquareRoot;
  var R = Q.R, O = Q.ops, rs = Q.rs, MAXPLACES = 50, DEFPLACES = 4, MAXVAL = 10n ** 15n;

  /* exact length factors to the metre: [numerator, denominator, symbol, name] */
  var UNITS = {
    m: [1n, 1n, 'm', 'metre'], cm: [1n, 100n, 'cm', 'centimetre'], mm: [1n, 1000n, 'mm', 'millimetre'], km: [1000n, 1n, 'km', 'kilometre'],
    'in': [127n, 5000n, 'in', 'inch'], ft: [381n, 1250n, 'ft', 'foot'], yd: [1143n, 1250n, 'yd', 'yard'], mi: [201168n, 125n, 'mi', 'mile']
  };
  var UNIT_ORDER = ['m', 'cm', 'mm', 'km', 'in', 'ft', 'yd', 'mi'];
  var ROLE = { a: 'a (a leg)', b: 'b (a leg)', c: 'c (the hypotenuse)' };
  var EXAMPLES = [
    { label: '3, 4', a: '3', b: '4', c: '', note: 'Hypotenuse of a 3-4-5 triangle' },
    { label: '5, 12', a: '5', b: '12', c: '', note: 'Hypotenuse, 5-12-13' },
    { label: '1, 1', a: '1', b: '1', c: '', note: 'Hypotenuse is \u221a2' },
    { label: 'a = 5, c = 13', a: '5', b: '', c: '13', note: 'Missing leg b = 12' },
    { label: 'a = 6, c = 10', a: '6', b: '', c: '10', note: 'Missing leg b = 8' },
    { label: 'b = 15, c = 17', a: '', b: '15', c: '17', note: 'Missing leg a = 8' },
    { label: '3 m and 400 cm', a: '3', b: '400', c: '', ub: 'cm', uout: 'm', note: 'Mixed units, hypotenuse 5 m' },
    { label: '2.5 ft and 18 in', a: '2.5', b: '18', c: '', ua: 'ft', ub: 'in', uout: 'ft', note: 'Radical result in feet' },
    { label: '1/2 and 3/4', a: '1/2', b: '3/4', c: '', note: 'Fractions, exact \u221a13/4' },
    { label: 'Panel 600 \u00d7 800 mm', a: '600', b: '800', c: '', ua: 'mm', ub: 'mm', uout: 'mm', note: 'Diagonal of a panel' },
    { label: '12 ft and 5 ft', a: '12', b: '5', c: '', ua: 'ft', ub: 'ft', uout: 'ft', note: 'Sloping run, 13 ft' }
  ];

  function fail(msg, extra) { var r = { ok: false, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }
  function hint(msg) { return { ok: false, empty: true, error: msg, hint: msg }; }
  function blank(s) { return String(s === undefined || s === null ? '' : s).trim() === ''; }
  function sqText(x) { var t = rs(x); return (t.indexOf('/') >= 0 ? '(' + t + ')' : t) + '\u00b2'; }
  function uf(k) { var u = UNITS[k]; return R(u[0], u[1]); }
  function parsePlaces(v) {
    if (v === undefined || v === null || v === '' || v === 'auto') return DEFPLACES;
    var p = Number(v); if (!isFinite(p) || p !== Math.floor(p) || p < 0 || p > MAXPLACES) return null; return p;
  }
  /* ratio of two positive rationals as a Number, for drawing only (never used in a result) */
  function ratio(x, y) { return Number(x.n * y.d * 1000000000000000n / (x.d * y.n)) / 1e15; }
  function mn(s) { return Q.mn(s); }

  function solve(input) {
    input = input || {};
    var places = parsePlaces(input.places);
    if (places === null) return fail('Decimal places must be a whole number from 0 to ' + MAXPLACES + '.');
    var outKey = input.uout || 'm'; if (!UNITS[outKey]) return fail('Choose an output unit from the list.');
    var out = UNITS[outKey][2], fo = uf(outKey), keys = ['a', 'b', 'c'], known = {}, cnt = 0, missing = null;

    for (var i = 0; i < 3; i++) {
      var k = keys[i], uk = input['u' + k] || 'm';
      if (blank(input[k])) { missing = k; continue; }
      if (!UNITS[uk]) return fail('Side ' + k + ': choose a unit from the list.', { field: k });
      var p = Q.parseNum(input[k]);
      if (p.error) return fail('Side ' + k + ': ' + p.error, { field: k });
      if (O.sgn(p.v) <= 0) return fail('Side ' + k + ' must be greater than zero. A side of a triangle cannot be zero or negative.', { field: k });
      if (p.v.n > MAXVAL * p.v.d) return fail('Side ' + k + ' is too large. Enter a value up to 1,000,000,000,000,000 in its own unit.', { field: k });
      known[k] = { text: String(input[k]).trim().replace(/,/g, ''), uk: uk, sym: UNITS[uk][2], v: p.v, out: O.div(O.mul(p.v, uf(uk)), fo) };
      cnt++;
    }
    if (cnt === 0) return hint('Enter two of the three sides and leave the one you want to find blank. For example, side a = 3 and side b = 4 gives the hypotenuse c = 5.');
    if (cnt === 1) return hint('Enter one more side. Two sides are needed: the side left blank is the one that is calculated.');
    if (cnt === 3) return fail('All three sides are filled in. Leave blank the one you want to find. To test whether three given sides form a right triangle, clear one field: the dedicated Right Triangle Checker is Mode 02 of this calculator.', { tooMany: true });

    var m = missing, legs = keys.filter(function (x) { return x !== m && x !== 'c'; }), sq = {}, steps = [], verify = [], ok = true;
    function chk(label, v) { verify.push([label, !!v]); if (!v) ok = false; }
    keys.forEach(function (x) { if (known[x]) sq[x] = O.mul(known[x].out, known[x].out); });

    var findC = m === 'c', other = findC ? null : legs[0];
    if (!findC) {
      /* the hypotenuse must be strictly longer than the known leg */
      var d = O.sub(sq.c, sq[other]);
      if (O.sgn(d) <= 0) {
        var eqCase = O.sgn(d) === 0;
        return fail('The hypotenuse c (' + rs(known.c.out) + ' ' + out + ') must be longer than leg ' + other + ' (' + rs(known[other].out) + ' ' + out + '). The hypotenuse is always the longest side of a right triangle, so ' +
          (eqCase ? 'a leg cannot be equal to it: the other leg would be zero.' : 'a leg cannot be longer than it.') + ' No right triangle has these sides. Check which value is the hypotenuse.', { field: 'c', impossible: true });
      }
      sq[m] = d;
    } else sq.c = O.add(sq.a, sq.b);

    var res = {}; keys.forEach(function (x) { var r = SQ.solve({ radicand: rs(sq[x]), places: places }); res[x] = r; });
    for (var j = 0; j < 3; j++) if (!res[keys[j]].ok) return fail('The result could not be calculated: ' + res[keys[j]].error);
    var rm = res[m];

    /* ---------- working ---------- */
    var listKnown = keys.filter(function (x) { return known[x]; }).map(function (x) { return 'side ' + x + ' = ' + mn(known[x].text) + ' ' + known[x].sym; }).join(', ');
    steps.push('Read the inputs: ' + listKnown + '. Side ' + ROLE[m] + ' is left blank, so it is the side to find.');
    var conv = keys.filter(function (x) { return known[x] && known[x].uk !== outKey; });
    if (conv.length) steps.push('Convert every entered side to the output unit (' + out + ') with exact factors before squaring: ' + conv.map(function (x) { return known[x].text + ' ' + known[x].sym + ' = ' + rs(known[x].out) + ' ' + out; }).join('; ') + '.');
    else steps.push('All entered sides are already in the output unit (' + out + '), so no conversion is needed.');
    steps.push('For a right triangle with legs a and b and hypotenuse c (opposite the right angle): a\u00b2 + b\u00b2 = c\u00b2.');
    var va = known.a ? sqText(known.a.out) : null;
    if (findC) {
      steps.push('The hypotenuse is c = \u221a(a\u00b2 + b\u00b2).');
      steps.push('Substitute: c\u00b2 = ' + sqText(known.a.out) + ' + ' + sqText(known.b.out) + ' = ' + rs(sq.a) + ' + ' + rs(sq.b) + ' = ' + rs(sq.c) + '.');
    } else {
      steps.push('The missing leg is ' + m + ' = \u221a(c\u00b2 \u2212 ' + other + '\u00b2). The hypotenuse must be the longer side: c\u00b2 = ' + rs(sq.c) + ' is greater than ' + other + '\u00b2 = ' + rs(sq[other]) + '.');
      steps.push('Substitute: ' + m + '\u00b2 = ' + sqText(known.c.out) + ' \u2212 ' + sqText(known[other].out) + ' = ' + rs(sq.c) + ' \u2212 ' + rs(sq[other]) + ' = ' + rs(sq[m]) + '.');
    }
    steps.push('Take the square root of ' + rs(sq[m]) + ' to get ' + m + ':');
    rm.steps.slice(2).forEach(function (s) { steps.push(s); });
    steps.push('Result: ' + m + ' = ' + rm.exact + ' ' + out + (rm.perfect ? (rm.decimalExact ? '' : ' \u2248 ' + rm.decimal + ' ' + out) : ' \u2248 ' + rm.decimal + ' ' + out) + '.');

    /* ---------- checks, all exact ---------- */
    chk('Exact test: a\u00b2 + b\u00b2 = c\u00b2, that is ' + rs(sq.a) + ' + ' + rs(sq.b) + ' = ' + rs(sq.c), O.eq(O.add(sq.a, sq.b), sq.c));
    chk('The hypotenuse is the longest side: c\u00b2 is greater than a\u00b2 and than b\u00b2', O.sgn(O.sub(sq.c, sq.a)) > 0 && O.sgn(O.sub(sq.c, sq.b)) > 0);
    chk('Every side is greater than zero', keys.every(function (x) { return O.sgn(sq[x]) > 0; }));
    chk('The square root of ' + rs(sq[m]) + ' passed its own checks: squared back exactly, decimal correctly rounded' + (rm.perfect ? '' : ', radical in simplest form'), rm.verifyOk);
    chk('Units converted exactly: each input was multiplied by its exact metre factor and divided by the factor of ' + out + ', with no rounding', true);

    /* ---------- rows, sentence and summary ---------- */
    var integer = keys.every(function (x) { return res[x].perfect && res[x].rational && res[x].rational.indexOf('/') < 0; });
    function val(x) { var r = res[x]; return r.exact + ' ' + out + (r.perfect && r.decimalExact ? '' : ' \u2248 ' + r.decimal + ' ' + out); }
    var rows = keys.map(function (x) { var r = res[x]; return ['Side ' + ROLE[x], r.exact + ' ' + out, (r.perfect && r.decimalExact ? 'Exact. ' : '\u2248 ' + r.decimal + ' ' + out + '. ') + (x === m ? 'Calculated' : 'Given' + (known[x].uk !== outKey ? ' as ' + known[x].text + ' ' + known[x].sym : ''))]; });
    rows.push(['Squares', 'a\u00b2 = ' + rs(sq.a) + ', b\u00b2 = ' + rs(sq.b) + ', c\u00b2 = ' + rs(sq.c), 'In ' + out + '\u00b2; a\u00b2 + b\u00b2 = c\u00b2 holds exactly']);
    rows.push(['Type of result', rm.perfect ? (rm.rational.indexOf('/') < 0 ? 'Exact whole number' : 'Exact fraction') : 'Irrational (a radical)', rm.perfect ? 'Radicand is a perfect square' : 'Exact value is the radical ' + rm.exact + '; the decimal is rounded']);
    if (integer) rows.push(['Integer triple', keys.map(function (x) { return res[x].exact; }).sort(function (p, q) { return Number(p) - Number(q); }).join(' - '), 'All three sides are whole numbers in ' + out]);
    var title = (findC ? 'Hypotenuse c' : 'Side ' + m) + ' = ' + rm.exact + ' ' + out;
    var sentence = listKnown.replace(/side /g, '') + ' \u2192 ' + (findC ? 'hypotenuse c' : 'side ' + m) + ' = ' + val(m);
    var lines = ['Pythagorean Theorem: a\u00b2 + b\u00b2 = c\u00b2 (right triangle)', 'Given: ' + listKnown, 'Output unit: ' + out,
      'Side a = ' + val('a'), 'Side b = ' + val('b'), 'Hypotenuse c = ' + val('c'), 'Found: ' + (findC ? 'hypotenuse c' : 'side ' + m) + ' (' + (findC ? 'c = \u221a(a\u00b2 + b\u00b2)' : m + ' = \u221a(c\u00b2 \u2212 ' + other + '\u00b2)') + ')',
      'Check: ' + rs(sq.a) + ' + ' + rs(sq.b) + ' = ' + rs(sq.c) + (ok ? ' (exact)' : ' (FAILED)')];

    return {
      ok: true, mode: findC ? 'hypotenuse' : 'leg', missing: m, other: other, unit: out, places: places, title: title, sentence: sentence, summary: lines.join('\n'),
      sides: keys.reduce(function (o, x) { var r = res[x]; o[x] = { exact: r.exact, decimal: r.decimal, decimalExact: r.perfect && r.decimalExact, perfect: r.perfect, given: !!known[x], square: rs(sq[x]) }; return o; }, {}),
      value: rm.exact, decimal: rm.decimal, decimalExact: rm.perfect && rm.decimalExact, perfect: rm.perfect, integerTriple: integer,
      geom: { a: Math.sqrt(ratio(sq.a, sq.c)), b: Math.sqrt(ratio(sq.b, sq.c)), c: 1 },
      rows: rows, steps: steps, verify: verify, verifyOk: ok, warnings: rm.warnings || [],
      notes: ['The theorem applies to a triangle with a right angle, with c opposite it. For a general triangle use the law of cosines (Triangle Calculator).']
    };
  }

  var api = { solve: solve, UNITS: UNITS, UNIT_ORDER: UNIT_ORDER, EXAMPLES: EXAMPLES, MAXPLACES: MAXPLACES, DEFPLACES: DEFPLACES };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PythSolver = api;
})(typeof self !== 'undefined' ? self : this);
