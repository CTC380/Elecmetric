/* Tests for tools/pytri_engine.js (Right Triangle & Engineering Geometry Calculator, Mode 03, Right Triangle Analysis) against tests/pytri_vectors.json
   (independent: gen_pytri_vectors.py, exact Q(sqrt m) arithmetic with Fractions, sympy factorint, mpmath at 220 digits for decimals and angles). */
const T = require('../tools/pytri_engine.js'), V = require('./pytri_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.verify, r.title, r.sides, r.angles, r.warnings, r.notes]));
V.solve.forEach((c, i) => {
  const r = T.solve(c.in), tag = '[#' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  const map = { a: r.sides.a, b: r.sides.b, c: r.sides.c, area: r.area, perimeter: r.perimeter, semi: r.semiperimeter, altitude: r.altitude, segP: r.segments.next_to_B, segQ: r.segments.next_to_A, inradius: r.inradius, circumradius: r.circumradius };
  Object.keys(c.out).forEach((k) => { eq(map[k].exact, c.out[k][0], 'exact ' + k + ' ' + tag); eq(map[k].decimal, c.out[k][1], 'decimal ' + k + ' ' + tag); });
  ['A', 'B'].forEach((k) => { const e = c.ang[k], g = r.angles[k]; eq(g.exact, e.exact, 'angle ' + k + ' exact flag ' + tag); eq(g.deg, e.deg, 'angle ' + k + ' degrees ' + tag); eq(g.rad, e.rad, 'angle ' + k + ' radians ' + tag); eq(g.dms, e.dms, 'angle ' + k + ' dms ' + tag); });
  eq(r.angles.C.deg, '90', 'right angle'); eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.length >= 8 && r.verify.every((x) => x[1] === true), true, 'every check passed ' + tag);
  eq(Array.isArray(r.steps) && r.steps.length >= 8 && r.steps.every((s) => typeof s === 'string' && s.length > 6), true, 'working ' + tag); eq(clean(r), true, 'no undefined or NaN text ' + tag);
  eq(r.geom.a > 0 || r.geom.a === 0, true, 'diagram a'); eq(Math.abs(r.geom.a * r.geom.a + r.geom.b * r.geom.b - 1) < 1e-9, true, 'diagram is a right triangle ' + tag);
  eq(r.given.join(''), c.given.join(''), 'given sides ' + tag);
});
V.fixed.forEach(([inp, ka, va, kb, vb]) => { const r = T.solve(inp); eq(r.ok, true, 'accepted ' + JSON.stringify(inp)); eq(r.angles[ka].deg, va, 'CEO angle A ' + JSON.stringify(inp)); eq(r.angles[kb].deg, vb, 'CEO angle B ' + JSON.stringify(inp)); });
// formulas of the CEO note, 3-4-5
const t = T.solve({ a: '3', b: '4' });
eq(t.area.exact, '6', 'area ab/2'); eq(t.perimeter.exact, '12', 'perimeter'); eq(t.altitude.exact, '12/5', 'altitude ab/c'); eq(t.inradius.exact, '1', 'inradius (a+b-c)/2'); eq(t.circumradius.exact, '5/2', 'circumradius c/2');
eq(t.angles.A.dms, '36\u00b0 52\u2032 11.6315\u2033', 'degrees minutes seconds'); eq(t.angles.A.rad, '0.6435', 'radians');
eq(T.solve({ a: '3', b: '4', places: '30' }).angles.A.deg, '36.869897645844021296855612559093', 'thirty places of angle A');
eq(T.solve({ a: '1', b: '1' }).angles.A.rad, '\u03c0/4 \u2248 0.7854', 'exact pi/4'); eq(T.solve({ a: '1', c: '2' }).angles.B.deg, '60', '30-60-90');
eq(T.solve({ a: '3', b: '400', ub: 'cm' }).sides.c.exact, '5', 'mixed units'); eq(T.solve({ a: '12', b: '5' }).sides.c.exact, '13', '5-12-13');
// the exact irrational forms
const q = T.solve({ a: '1', b: '1' }); eq(q.perimeter.exact, '2 + \u221a2', 'perimeter 2 + sqrt2'); eq(q.inradius.exact, '1 \u2212 \u221a2/2', 'inradius'); eq(q.radicand, '2', 'radicand');
// not-right and mis-ordered sides get a pointer, not a number
const nr = T.solve({ a: '3', b: '4', c: '6' }); eq(nr.ok === false && nr.notRight === true && /Mode 02/.test(nr.error), true, 'obtuse sides refused with a pointer');
const mo = T.solve({ a: '3', b: '5', c: '4' }); eq(mo.ok === false && mo.field === 'b' && /hypotenuse/.test(mo.error), true, 'longest side must be c');
V.bad.forEach((i) => { const r = T.solve(i); eq(r.ok, false, 'must refuse ' + JSON.stringify(i)); eq(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, true, 'message ' + JSON.stringify(i)); });
V.empty.forEach((i) => { const r = T.solve(i); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 10, true, 'blank or single side gives a hint ' + JSON.stringify(i)); });
eq(T.EXAMPLES.every((e) => { const r = T.solve(e); return r.ok && r.verifyOk; }), true, 'every quick example solves and verifies');
console.log('pytri_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
