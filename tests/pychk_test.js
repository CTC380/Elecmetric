/* Tests for tools/pychk_engine.js (Right Triangle & Engineering Geometry Calculator, Mode 02, Right Triangle Checker) against tests/pychk_vectors.json
   (independent: gen_pychk_vectors.py, Fractions with exact unit factors, decimal and mpmath for the tolerance test) and the fixed cases of the CEO decision note. */
const C = require('../tools/pychk_engine.js'), V = require('./pychk_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.verify, r.title, r.warnings, r.notes]));
V.solve.forEach((c, i) => {
  const r = C.solve(c.in), tag = '[#' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(r.verdict, c.verdict, 'verdict ' + tag); eq(r.inequality, c.inequality, 'triangle inequality ' + tag); eq(r.sidesType, c.sidesType, 'side type ' + tag);
  eq(r.sorted.join(' '), c.sorted.join(' '), 'sorted sides ' + tag); eq(r.sums.lhs, c.lhs, 's1^2 + s2^2 ' + tag); eq(r.sums.rhs, c.rhs, 'L^2 ' + tag);
  eq(r.isRight, c.verdict === 'right', 'isRight ' + tag);
  if (c.angle === null) eq(r.angleMax, null, 'no angle ' + tag); else eq(Math.abs(r.angleMax - c.angle) < 1e-6, true, 'largest angle ' + tag + ' ' + r.angleMax + ' vs ' + c.angle);
  eq(r.withinTol, c.within, 'tolerance test ' + tag);
  eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.length >= 4 && r.verify.every((x) => x[1] === true), true, 'every check passed ' + tag);
  eq(Array.isArray(r.steps) && r.steps.length >= 5 && r.steps.every((s) => typeof s === 'string' && s.length > 6), true, 'working ' + tag); eq(clean(r), true, 'no undefined or NaN text ' + tag);
  eq(['a', 'b', 'c'].includes(r.longest), true, 'longest side named ' + tag);
  eq((r.geom === null) === (c.inequality !== 'valid'), true, 'diagram only for a valid triangle ' + tag);
  if (r.geom) { eq(Math.abs(Math.hypot(r.geom.ax, r.geom.ay) - r.geom.r1) < 1e-9 && Math.abs(Math.hypot(1 - r.geom.ax, r.geom.ay) - r.geom.r2) < 1e-9, true, 'diagram has the right side lengths ' + tag); }
});
V.fixed.forEach(([i, v]) => eq(C.solve(i).verdict, v, 'CEO case ' + JSON.stringify(i)));
eq(C.solve({ a: '17', b: '8', c: '15' }).longest, 'a', 'longest side found in any position');
eq(C.solve({ a: '3', b: '4', c: '5.02', tol: '0.05' }).withinTol, true, 'measured 3-4-5.02 is right within 0.05');
eq(C.solve({ a: '3', b: '4', c: '5.02', tol: '0.01' }).withinTol, false, 'but not within 0.01');
eq(C.solve({ a: '3', b: '4', c: '5.05', tol: '0.05' }).withinTol, true, 'tolerance boundary is inclusive and exact');
eq(C.solve({ a: '3', b: '4', c: '5.0500001', tol: '0.05' }).withinTol, false, 'just past the boundary is outside');
eq(C.solve({ a: '3', b: '4', c: '5', tol: '0' }).withinTol, true, 'zero tolerance on an exact triangle');
eq(C.solve({ a: '3', b: '4', c: '5' }).title, 'Right triangle', 'headline');
V.bad.forEach((i) => { const r = C.solve(i); eq(r.ok, false, 'must refuse ' + JSON.stringify(i)); eq(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, true, 'message ' + JSON.stringify(i)); });
V.empty.forEach((i) => { const r = C.solve(i); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 10, true, 'blank or partial gives a hint ' + JSON.stringify(i)); });
eq(C.EXAMPLES.every((e) => { const r = C.solve(e); return r.ok && r.verifyOk; }), true, 'every quick example solves and verifies');
console.log('pychk_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
