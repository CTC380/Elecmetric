/* Tests for tools/pyth_engine.js (Right Triangle & Engineering Geometry Calculator, Mode 01, Universal Pythagorean Theorem Calculator) against tests/pyth_vectors.json
   (independent: gen_pyth_vectors.py, Fractions with exact unit factors, sympy factorint for the exact form, Python decimal and mpmath for the decimal)
   and the fixed cases of the CEO decision note for the Pythagorean Theorem Calculator. */
const P = require('../tools/pyth_engine.js'), V = require('./pyth_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.verify, r.title, r.sides, r.warnings, r.notes]));
const keys = ['a', 'b', 'c'];

V.solve.forEach((c, i) => {
  const r = P.solve(c.in), tag = '[#' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  keys.forEach((k) => {
    eq(r.sides[k].exact, c.sides[k][0], 'exact side ' + k + ' ' + tag); eq(r.sides[k].perfect, c.sides[k][1], 'perfect flag ' + k + ' ' + tag);
    const want = c.sides[k][2], tiny = !/[1-9]/.test(want) && !/^0+$/.test(c.square[k].split('/')[0]);
    if (tiny) { /* a value that rounds to zero at the chosen places is shown with more digits, never as 0; it must still equal the true value */
      const got = r.sides[k].decimal.replace('\u2212', '-'), [sn, sd] = c.square[k].split('/').map(Number), truth = Math.sqrt(sn / (sd || 1));
      eq(/[1-9]/.test(got) && Math.abs(Number(got) - truth) <= 1e-8 * truth, true, 'tiny decimal ' + k + ' ' + tag + ' got ' + got);
    } else eq(r.sides[k].decimal, want, 'decimal side ' + k + ' ' + tag);
    eq(r.sides[k].square, c.square[k], 'square of side ' + k + ' ' + tag);
  });
  eq(r.missing, c.find, 'detected missing side ' + tag); eq(r.mode, c.find === 'c' ? 'hypotenuse' : 'leg', 'mode ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.length >= 5 && r.verify.every((x) => x[1] === true), true, 'every check passed ' + tag);
  eq(Array.isArray(r.steps) && r.steps.length >= 7 && r.steps.every((s) => typeof s === 'string' && s.length > 6), true, 'working ' + tag); eq(clean(r), true, 'no undefined or NaN text ' + tag);
  eq(r.sides[r.missing].given, false, 'missing side is not marked given ' + tag);
  // exact identity a^2 + b^2 = c^2 from the squares reported (BigInt rationals, independent of the engine's own check)
  const q = (t) => { const [x, y] = t.split('/').map(BigInt); return [x, y || 1n]; }, [an, ad] = q(r.sides.a.square), [bn, bd] = q(r.sides.b.square), [cn, cd] = q(r.sides.c.square);
  eq(an * bd * cd + bn * ad * cd === cn * ad * bd, true, 'a^2 + b^2 = c^2 exactly ' + tag);
  eq(cn * ad > an * cd && cn * bd > bn * cd, true, 'hypotenuse is the longest side ' + tag);
  eq(r.geom.c, 1, 'diagram: c is the unit ' + tag); eq(r.geom.a >= 0 && r.geom.b >= 0 && r.geom.a <= 1 && r.geom.b <= 1, true, 'diagram legs are no longer than c ' + tag);
  eq(Math.abs(r.geom.a * r.geom.a + r.geom.b * r.geom.b - 1) < 1e-9, true, 'diagram is a right triangle ' + tag);
});

/* fixed cases from the CEO note */
V.fixed.forEach(([inp, find, exact]) => { const r = P.solve(inp), tag = '[' + JSON.stringify(inp) + ']'; eq(r.ok, true, 'accepted ' + tag); if (r.ok) { eq(r.missing, find, 'missing ' + tag); eq(r.value, exact, 'value ' + tag); } });
const r2 = P.solve({ a: '1', b: '1' }); eq(r2.value, '\u221a2', 'sqrt(2) exact'); eq(r2.decimal, '1.4142', 'sqrt(2) decimal at default 4 places'); eq(r2.decimalExact, false, 'sqrt(2) never presented as exact');
eq(P.solve({ a: '3', b: '4' }).title, 'Hypotenuse c = 5 m', 'headline');
eq(P.solve({ a: '3', b: '400', ub: 'cm' }).value, '5', 'mixed units 3 m and 400 cm give 5 m');
eq(P.solve({ a: '3', b: '400', ub: 'cm', uout: 'cm' }).value, '500', 'same problem in centimetres is 500 cm');
eq(P.solve({ a: '3', b: '4', ua: 'ft', ub: 'ft', uout: 'in' }).value, '60', '3 ft and 4 ft give 60 in');
eq(P.solve({ a: '300', c: '5', ua: 'cm', uc: 'm' }).value, '4', 'leg 300 cm and hypotenuse 5 m give 4 m');
eq(P.solve({ a: '3', b: '4' }).integerTriple, true, '3-4-5 is an integer triple'); eq(P.solve({ a: '1', b: '1' }).integerTriple, false, '1-1-sqrt2 is not');
// very large and very small values stay exact
eq(P.solve({ a: '3000000000000', b: '4000000000000' }).value, '5000000000000', 'large values exact');
eq(P.solve({ a: '0.000003', b: '0.000004' }).value, '1/200000', 'small values exact');
const big = P.solve({ a: '1e15', b: '1e15' }); eq(big.ok && big.value, '1000000000000000\u221a2', 'largest legs keep an exact radical');
eq(P.solve({ a: '3', b: '4', places: '0' }).decimal, '5', 'zero places on an exact result');
eq(P.solve({ a: '1', b: '1', places: '0' }).decimal, '1', 'zero places on sqrt2 rounds to 1');
eq(P.solve({ a: '1', b: '1', places: '10' }).decimal, '1.4142135624', 'ten places on sqrt2');

/* a leg is never solved unless the hypotenuse is strictly longer: no zero, no imaginary result */
[{ a: '5', c: '4' }, { a: '4', c: '4' }, { b: '9', c: '3' }, { a: '300', c: '2', ua: 'cm', uc: 'm' }].forEach((i) => { const r = P.solve(i); eq(r.ok, false, 'impossible triangle refused ' + JSON.stringify(i)); eq(r.impossible, true, 'flagged impossible'); eq(/hypotenuse/i.test(r.error) && !/imaginary|NaN/.test(r.error), true, 'explains the hypotenuse rule'); });
V.bad.forEach((i) => { const r = P.solve(i); eq(r.ok, false, 'must refuse ' + JSON.stringify(i)); eq(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, true, 'message ' + JSON.stringify(i)); });
V.empty.forEach((i) => { const r = P.solve(i); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 10, true, 'blank or single side gives a hint ' + JSON.stringify(i)); });
eq(P.solve({ a: '3', b: '4', c: '5' }).tooMany, true, 'three sides refused with a pointer to the checker');
eq(P.UNIT_ORDER.every((u) => P.UNITS[u]), true, 'unit table complete'); eq(P.EXAMPLES.every((e) => { const r = P.solve(e); return r.ok && r.verifyOk; }), true, 'every quick example solves and verifies');
console.log('pyth_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
