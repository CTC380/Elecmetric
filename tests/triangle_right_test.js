/* Tests for solveRight in tools/triangle_engine.js (Triangle Calculator, Mode 02 Right Triangle Calculator) against tests/right_vectors.json
   (independent: gen_right_vectors.py finds the legs by mpmath.findroot on the defining equations, 50 digits, not by the engine's closed forms),
   the fixed cases from the Triangle Calculator CEO decision note, validation, special triangles and the built page calculators/right-triangle-solver/index.html. */
const T = require('../tools/triangle_engine.js'), V = require('./right_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, m, rel) => { n++; rel = rel || 5e-9; if (!(Math.abs(a - b) <= rel * Math.abs(b) + 1e-300)) bad(m + ': got ' + a + ', expected ' + b); };
const dg = (x) => x / T.DEG;
V.rows.forEach((e, ix) => {
  const tag = '[' + e.pair + ' #' + ix + ' ' + JSON.stringify(e.inp) + ' ' + e.unit + ']';
  const r = T.solveRight(Object.assign({ angleUnit: e.unit }, e.inp));
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  const s = r.solution, x = r.extra;
  eq(r.pair, e.pair, 'pair ' + tag);
  near(s.a, e.a, 'a ' + tag); near(s.b, e.b, 'b ' + tag); near(s.c, e.c, 'c ' + tag); near(s.A, e.A, 'A ' + tag); near(s.B, e.B, 'B ' + tag);
  near(s.area, e.K, 'area ' + tag); near(s.perimeter, e.P, 'perimeter ' + tag); near(x.altitude, e.h, 'altitude to the hypotenuse ' + tag); near(s.hc, e.h, 'h_c is the same altitude ' + tag);
  near(x.segB, e.segB, 'segment next to B ' + tag); near(x.segA, e.segA, 'segment next to A ' + tag); near(s.r, e.r, 'inradius ' + tag); near(x.median, e.c / 2, 'median to the hypotenuse ' + tag); near(s.R, e.c / 2, 'circumradius c/2 ' + tag);
  ['sin', 'cos', 'tan', 'csc', 'sec', 'cot'].forEach((k, i) => { near(r.ratios.A[k], e.ratA[i], k + ' A ' + tag); near(r.ratios.B[k], e.ratB[i], k + ' B ' + tag); });
  near(s.C, Math.PI / 2, 'C is the right angle ' + tag, 1e-15); ok(s.class.right, 'classified right ' + tag);
  near(s.a * s.a + s.b * s.b, s.c * s.c, 'Pythagoras ' + tag, 1e-12);
  near(r.ratios.A.sin * r.ratios.A.sin + r.ratios.A.cos * r.ratios.A.cos, 1, 'sin^2 + cos^2 ' + tag, 1e-12);
  near(r.ratios.A.sin, r.ratios.B.cos, 'sin A = cos B ' + tag, 1e-12);
});
// ---- the CEO note ----
const S = (o) => T.solveRight(o);
let r = S({ a: 3, b: 4 }); near(r.solution.c, 5, '3-4-5 hypotenuse'); eq(r.solution.class.special, '3-4-5 right triangle', '3-4-5 special'); eq(r.triple.text, '(3, 4, 5)', 'triple'); eq(r.triple.primitive, true, 'primitive');
near(T.exactPyth('hyp', 3, 4) ? Number(T.exactPyth('hyp', 3, 4).text) : NaN, 5, 'exact c = 5');
r = S({ a: 1, A: 30 }); near(r.solution.b, Math.sqrt(3), '30-60-90: legs 1 : sqrt 3'); near(r.solution.c, 2, '30-60-90: hypotenuse 2'); eq(r.solution.class.special, '30-60-90 right triangle', '30-60-90 special');
r = S({ a: 1, b: 1 }); near(r.solution.c, Math.SQRT2, '45-45-90 hypotenuse sqrt 2'); eq(r.solution.class.special, '45-45-90 right triangle', '45-45-90 special'); eq(r.solution.class.text, 'Isosceles right', 'isosceles right');
eq(T.exactPyth('hyp', 1, 1).text, '\u221a2', 'exact sqrt 2'); eq(T.exactPyth('leg', 5, 3).text, '4', 'exact leg'); eq(T.exactPyth('hyp', 2, 2).text, '2\u221a2', 'exact 2 sqrt 2'); eq(T.exactPyth('leg', 2, 1).text, '\u221a3', 'exact sqrt 3');
r = S({ a: 6, b: 8 }); eq(r.triple.primitive, false, '6-8-10 not primitive'); eq(r.triple.factor, '2', 'factor 2'); eq(S({ a: 5, b: 12 }).triple.text, '(5, 12, 13)', '5-12-13'); eq(S({ a: 1, b: 1 }).triple, null, 'no triple for 1,1');
r = S({ a: 3, b: 4 }); near(r.ratios.A.sin, 0.6, 'sin A'); near(r.ratios.A.cos, 0.8, 'cos A'); near(r.ratios.A.tan, 0.75, 'tan A'); near(r.ratios.A.csc, 5 / 3, 'csc A'); near(r.ratios.A.sec, 1.25, 'sec A'); near(r.ratios.A.cot, 4 / 3, 'cot A');
near(r.extra.altitude, 2.4, 'altitude to hypotenuse 12/5'); near(r.extra.segB, 9 / 5, 'segment 9/5'); near(r.extra.segA, 16 / 5, 'segment 16/5'); near(r.solution.r, 1, 'inradius 1');
// ---- validation ----
const refuse = (o, re, m) => { const x = S(o); eq(x.ok, false, 'refused: ' + m); ok(re.test(x.error || ''), 'message for ' + m + ': ' + x.error); return x; };
refuse({ a: 5, c: 3 }, /must be longer/, 'leg longer than hypotenuse'); refuse({ a: 5, c: 5 }, /must be longer/, 'leg equal to hypotenuse');
refuse({ A: 30, B: 60 }, /add up to 90/, 'two angles'); eq(S({ A: 30, B: 60 }).scale, true, 'scale flag');
refuse({ a: 3 }, /two known values/, 'one value'); refuse({}, /two known values/, 'nothing'); refuse({ a: 3, b: 4, c: 5 }, /exactly two/, 'three values');
refuse({ a: -3, b: 4 }, /greater than zero/, 'negative leg'); refuse({ a: 0, b: 4 }, /greater than zero/, 'zero leg'); refuse({ c: 5, K: -1 }, /greater than zero/, 'negative area');
refuse({ a: 5, A: 90 }, /less than 90/, 'angle 90'); refuse({ a: 5, A: 120 }, /less than 90/, 'angle 120'); refuse({ a: 5, A: 0 }, /greater than zero/, 'angle 0'); refuse({ a: 5, A: -10 }, /greater than zero/, 'negative angle');
refuse({ a: 5, A: Math.PI / 2, angleUnit: 'rad' }, /less than 90/, 'pi/2 rad');
r = refuse({ c: 5, K: 7 }, /largest area/, 'area above c^2/4'); eq(r.none, true, 'none flag'); refuse({ a: 5, P: 9 }, /exceed twice the leg/, 'perimeter too small'); refuse({ c: 5, P: 9 }, /exceed twice the hypotenuse/, 'perimeter below 2c'); refuse({ c: 5, P: 13 }, /cannot exceed/, 'perimeter above c(1+sqrt2)'); refuse({ K: 20, P: 12 }, /No right triangle has area/, 'area and perimeter incompatible');
r = S({ c: 5, K: 6.25 }); ok(r.ok && r.notes.some((m) => /equal/.test(m)), 'c^2/4 area gives the isosceles triangle'); near(r.solution.a, 5 / Math.SQRT2, 'isosceles legs', 1e-7);
r = S({ a: 3, A: Math.PI / 6, angleUnit: 'rad' }); ok(r.ok, 'radians accepted'); near(r.solution.c, 6, 'a 3, A pi/6 gives c 6', 1e-12);
refuse({ a: 1e61, b: 1 }, /outside the supported range/, 'above range');
// extreme shapes
r = S({ a: 1, b: 1e-9 }); ok(r.ok, 'needle right triangle'); near(r.solution.B, 1e-9, 'tiny angle B', 1e-9); near(r.solution.A + r.solution.B, Math.PI / 2, 'acute angles total 90', 1e-14);
r = S({ a: 1e-6, b: 1e6 }); ok(r.ok && isFinite(r.solution.area), 'very different legs');
// the built page
const page = path.join(__dirname, '..', 'calculators', 'right-triangle-solver', 'index.html');
if (fs.existsSync(page)) {
  const h = fs.readFileSync(page, 'utf8');
  ok(/<h1>Right Triangle Solver<\/h1>/.test(h) && (h.match(/<h1/g) || []).length === 1, 'one h1'); ok(/Content-Security-Policy/.test(h), 'CSP kept');
  ok(h.indexOf(fs.readFileSync(path.join(__dirname, '..', 'tools', 'triangle_engine.js'), 'utf8').slice(0, 200)) > 0, 'engine inlined unchanged');
  ok(!/https?:\/\/(?!www\.googletagmanager|www\.google-analytics|www\.w3\.org|region1|analytics\.google|translate\.google\.com|translate\.googleapis\.com|translate-pa\.googleapis\.com|www\.gstatic\.com)/.test(h.replace(/<a [^>]*href="https?:[^"]*"/g, '')), 'no remote resources');
}
console.log((fail ? 'FAILED ' + fail + ' of ' : 'ok: ') + n + ' right-triangle checks'); process.exit(fail ? 1 : 0);
