/* Tests for tools/triangle_engine.js (Triangle Calculator, Mode 01 Universal Triangle Solver) against tests/triangle_vectors.json
   (independent: gen_triangle_vectors.py rebuilds every triangle as coordinates in 50-digit mpmath and reads each property from them), the fixed cases in the
   Triangle Calculator CEO decision note, the validation rules, the numerical-stability cases and the built page calculators/universal-triangle-solver/index.html. */
const T = require('../tools/triangle_engine.js'), V = require('./triangle_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, m, rel) => { n++; rel = rel || 1e-9; if (!(Math.abs(a - b) <= rel * Math.abs(b) + 1e-300)) bad(m + ': got ' + a + ', expected ' + b); };
const NUM = ['a', 'b', 'c', 'A', 'B', 'C', 'area', 'ha', 'hb', 'hc', 'ma', 'mb', 'mc', 'la', 'lb', 'lc', 'r', 'R', 'ra', 'rb', 'rc', 'Nr'];
const PT = ['G', 'I', 'O', 'H', 'N'], ENG = { G: 'centroid', I: 'incenter', O: 'circumcenter', H: 'orthocenter', N: 'ninePoint' };
const dg = (x) => x / T.DEG;

// ---- 1. vectors ----
V.solve.forEach((row, ix) => {
  const tag = '[' + row.cfg + ' #' + ix + ' ' + JSON.stringify(row.inp) + ' ' + row.unit + ']';
  const r = T.solve(Object.assign({ angleUnit: row.unit }, row.inp));
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(r.kind, row.cfg, 'case detected ' + tag);
  eq(r.solutions.length, row.sols.length, 'number of solutions ' + tag);
  if (r.solutions.length !== row.sols.length) return;
  const key = (s) => s.a + s.b + s.c, mine = r.solutions.slice().sort((p, q) => key(p) - key(q)), ref = row.sols.slice().sort((p, q) => key(p) - key(q));
  mine.forEach((s, i) => {
    const e = ref[i], t2 = tag + ' solution ' + (i + 1);
    NUM.forEach((k) => {
      const exp = e[k], got = k === 'Nr' ? s.ninePointR : s[k];
      // an angle that is tiny compares on its own size; a length compares relative to itself
      near(got, exp, k + ' ' + t2, 5e-9);
    });
    PT.forEach((k) => {
      const g = s[ENG[k]], sz = Math.max(e.a, e.b, e.c);
      [0, 1].forEach((j) => { n++; if (!(Math.abs(g[j] - e[k][j]) <= 5e-9 * sz)) bad(k + '[' + j + '] ' + t2 + ': got ' + g[j] + ', expected ' + e[k][j]); });
    });
    if (Math.min(s.A, s.B, s.C) > 0.02 && Math.max(s.A, s.B, s.C) < Math.PI - 0.02) near(s.areaSAS, s.area, 'area by the second route (1/2 a b sin C) ' + t2, 1e-8);
    near(s.A + s.B + s.C, Math.PI, 'angles add to pi ' + t2, 1e-12);
    near(s.perimeter, s.a + s.b + s.c, 'perimeter ' + t2, 1e-14);
  });
});
V.none.forEach((row) => {
  const r = T.solve(Object.assign({ angleUnit: row.unit }, row.inp));
  eq(r.ok, false, 'SSA no triangle must be refused ' + JSON.stringify(row.inp)); eq(r.none, true, 'flagged as no solution ' + JSON.stringify(row.inp)); ok(/No triangle/.test(r.error), 'message ' + JSON.stringify(row.inp));
});

// ---- 2. the CEO note ----
const S = (o) => T.solve(o);
let r = S({ a: 3, b: 4, c: 5 }); eq(r.kind, 'SSS', 'SSS 3-4-5'); eq(r.solutions[0].class.angle, 'Right', '3-4-5 is right'); near(r.solutions[0].area, 6, '3-4-5 area'); eq(r.solutions[0].class.special, '3-4-5 right triangle', '3-4-5 special');
near(dg(r.solutions[0].C), 90, '3-4-5 right angle', 1e-12); near(dg(r.solutions[0].A), 36.86989764584402, '3-4-5 smaller angle');
r = S({ a: 5, b: 5, c: 5 }); [r.solutions[0].A, r.solutions[0].B, r.solutions[0].C].forEach((x, i) => near(dg(x), 60, 'equilateral angle ' + i, 1e-13)); eq(r.solutions[0].class.text, 'Equilateral acute', 'equilateral class'); eq(r.solutions[0].class.equiangular, true, 'equilateral is equiangular');
r = S({ a: 5, b: 6, c: 7 }); near(r.solutions[0].area, 14.696938456699069, 'area 5-6-7');
r = S({ a: 7, b: 9, C: 60 }); eq(r.kind, 'SAS', 'SAS 7 9 60'); near(r.solutions[0].c, Math.sqrt(67), 'c = sqrt 67'); near(r.solutions[0].c, 8.18535277187245, 'c = 8.18535');
r = S({ a: 10, b: 10, c: 10 }); eq(r.solutions[0].class.side, 'Equilateral', '10-10-10');
r = S({ c: 10, A: 50, B: 60 }); eq(r.kind, 'ASA', 'ASA'); near(dg(r.solutions[0].C), 70, 'ASA third angle', 1e-12); near(r.solutions[0].a, 10 * Math.sin(50 * T.DEG) / Math.sin(70 * T.DEG), 'ASA side a'); near(r.solutions[0].b, 10 * Math.sin(60 * T.DEG) / Math.sin(70 * T.DEG), 'ASA side b');
r = S({ a: 10, A: 50, B: 60 }); eq(r.kind, 'AAS', 'AAS'); near(dg(r.solutions[0].C), 70, 'AAS third angle', 1e-12);
r = S({ a: 1, A: 30, B: 60 }); near(r.solutions[0].b, Math.sqrt(3), '30-60-90 sides 1 : sqrt3 : 2'); near(r.solutions[0].c, 2, '30-60-90 hypotenuse'); eq(r.solutions[0].class.special, '30-60-90 right triangle', '30-60-90 special');
r = S({ c: 1, A: 45, B: 45 }); near(r.solutions[0].a, Math.SQRT1_2, '45-45-90 legs'); eq(r.solutions[0].class.special, '45-45-90 right triangle', '45-45-90 special'); eq(r.solutions[0].class.text, 'Isosceles right', 'isosceles right');
r = S({ a: 10, b: 12, A: 30 }); eq(r.kind, 'SSA', 'SSA kind'); eq(r.solutions.length, 2, 'a=10 b=12 A=30 has two triangles'); const bs = r.solutions.map((s) => dg(s.B)).sort((p, q) => p - q);
near(bs[0], 36.86989764584402, 'SSA acute B'); near(bs[1], 143.13010235415598, 'SSA obtuse B'); eq(r.notes.some((m) => /Ambiguous/.test(m)), true, 'ambiguous note'); eq(r.solutions.map((s) => s.class.angle).sort().join(), 'Obtuse,Obtuse', 'both triangles are obtuse (113.13 and 143.13 degrees)');
r = S({ a: 12, b: 10, A: 30 }); eq(r.solutions.length, 1, 'a=12 b=10 A=30 has one triangle'); r = S({ a: 5, b: 10, A: 30 }); eq(r.solutions.length, 1, 'right-angle SSA'); near(dg(r.solutions[0].B), 90, 'tangent case angle B', 1e-12); eq(r.solutions[0].class.right, true, 'tangent case is right');
r = S({ a: 4, b: 10, A: 30 }); eq(r.ok, false, 'a=4 b=10 A=30 has none'); ok(/smallest side a that works here is 5/.test(r.error), 'says the height 5');
// ---- 3. validation ----
const refuse = (o, re, m) => { const x = S(o); eq(x.ok, false, 'refused: ' + m); ok(re.test(x.error || ''), 'message for ' + m + ': ' + x.error); return x; };
refuse({ a: 1, b: 2, c: 3 }, /Not a triangle|Degenerate/, '1 2 3');
refuse({ a: 1, b: 2, c: 4 }, /Not a triangle/, '1 2 4');
refuse({ a: 1, b: 1, c: 2 }, /Not a triangle|Degenerate/, '1 1 2');
refuse({ a: 1, b: 1, c: 2 - 1e-14 }, /Degenerate|Not a triangle/, 'almost flat');
refuse({ A: 60, B: 60, C: 60 }, /Three angles fix the shape/, 'three angles'); eq(S({ A: 60, B: 60, C: 60 }).scale, true, 'scale flag');
refuse({ a: -3, b: 4, c: 5 }, /greater than zero/, 'negative side'); refuse({ a: 0, b: 4, c: 5 }, /greater than zero/, 'zero side');
refuse({ a: 5, A: 100, B: 90 }, /less than 180/, 'angle sum above 180'); refuse({ a: 5, A: 90, B: 90 }, /less than 180/, 'angle sum equal to 180');
refuse({ a: 5, A: 0, B: 40 }, /greater than zero/, 'zero angle'); refuse({ a: 5, A: -20, B: 40 }, /greater than zero/, 'negative angle'); refuse({ a: 5, A: 180, B: 20 }, /less than 180/, '180 degree angle'); refuse({ a: 5, A: 200, B: 20 }, /less than 180/, 'angle over 180');
refuse({ a: 3, b: 4 }, /three known values/, 'two values'); refuse({ a: 3, b: 4, c: 5, A: 40 }, /exactly three/, 'four values'); refuse({}, /three known values/, 'nothing');
refuse({ a: 5, A: Math.PI, B: 0.1, angleUnit: 'rad' }, /less than 180/, 'pi radians');
r = S({ a: 5, A: Math.PI / 2, B: Math.PI / 4, angleUnit: 'rad' }); eq(r.ok, true, 'radians accepted'); near(dg(r.solutions[0].A), 90, 'pi/2 rad is 90 degrees', 1e-14);
r = S({ a: 3, b: 4, C: Math.PI / 2, angleUnit: 'rad' }); near(r.solutions[0].c, 5, 'SAS in radians'); eq(r.solutions[0].class.angle, 'Right', 'right in radians');
// ---- 4. numerical stability ----
r = S({ a: 1, b: 1, c: 1e-8 }); ok(r.ok, 'needle SSS'); near(r.solutions[0].C, 1e-8, 'needle apex angle', 1e-9); near(r.solutions[0].area, 0.5e-8 * Math.sqrt(1 - 0.25e-16), 'needle area', 1e-12);
r = S({ a: 1, b: 1, C: 1e-6 }); near(r.solutions[0].c, 2 * Math.sin(0.5e-6 * T.DEG), 'tiny included angle, no cancellation', 1e-12);
r = S({ a: 1e-6, b: 1.5e-6, c: 2e-6 }); ok(r.ok && r.solutions[0].area > 0, 'very small sides'); const r2 = S({ a: 1e6, b: 1.5e6, c: 2e6 }); near(r2.solutions[0].area / r.solutions[0].area, 1e24, 'area scales with the square', 1e-9); near(r2.solutions[0].A, r.solutions[0].A, 'angles do not change with scale', 1e-12);
r = S({ a: 1e55, b: 1e55, c: 1e55 }); ok(r.ok && [r.solutions[0].area, r.solutions[0].R, r.solutions[0].la, r.solutions[0].ra].every(isFinite), 'huge sides stay finite'); near(r.solutions[0].R, 1e55 / Math.sqrt(3), 'circumradius at 1e55', 1e-12);
r = S({ a: 1e-55, b: 1e-55, c: 1e-55 }); ok(r.ok && [r.solutions[0].area, r.solutions[0].R, r.solutions[0].la].every((x) => isFinite(x) && x > 0), 'tiny sides stay positive');
refuse({ a: 1e61, b: 1e61, c: 1e61 }, /supported range/, 'above 1e60'); refuse({ a: 1e-61, b: 1e-61, c: 1e-61 }, /supported range/, 'below 1e-60');
// the engine does not repair invalid input: sin B marginally above 1 beyond tolerance is refused
r = S({ a: 5, b: 10, A: 30.000001 }); eq(r.ok, false, 'a hair below the height is refused, not clamped');
// ---- 5. parsing ----
eq(T.parseNum('12.5').v, 12.5, 'parse 12.5'); eq(T.parseNum('1e-3').v, 0.001, 'parse 1e-3'); eq(T.parseNum('').empty, true, 'blank'); ok(T.parseNum('1,5').error, 'comma refused'); ok(T.parseNum('abc').error, 'text refused'); ok(T.parseNum('--3').error, 'double sign refused');
near(T.parseNum('pi/2', true).v, Math.PI / 2, 'pi/2'); near(T.parseNum('2pi/3', true).v, 2 * Math.PI / 3, '2pi/3'); near(T.parseNum('\u03c0/4', true).v, Math.PI / 4, 'unicode pi'); ok(T.parseNum('pi/0', true).error, 'pi/0 refused'); ok(T.parseNum('pi', false).error, 'pi refused in degrees');
// ---- 6. diagram: drawn to scale ----
const sol = S({ a: 3, b: 4, c: 5 }).solutions[0], g = T.svg(sol, { unit: 'deg' });
ok(/^<svg/.test(g) && /<\/svg>$/.test(g) && !/NaN|undefined|Infinity/.test(g), 'svg is clean'); ok(/<polyline/.test(g), 'right-angle marker drawn');
const pts = /<polygon points="([^"]+)"/.exec(g)[1].split(' ').map((p) => p.split(',').map(Number)), len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
near(len(pts[1], pts[2]) / len(pts[0], pts[1]), 3 / 5, 'drawn sides keep the ratio a : c', 2e-4); near(len(pts[0], pts[2]) / len(pts[0], pts[1]), 4 / 5, 'drawn sides keep the ratio b : c', 2e-4);
const eqt = T.svg(S({ a: 5, b: 5, c: 5 }).solutions[0], {}); eq((eqt.match(/stroke-width="1.6"/g) || []).length, 3, 'equal-side ticks on an equilateral triangle');
const full = T.svg(sol, { altitudes: 1, medians: 1, bisectors: 1, centres: 1, incircle: 1, circumcircle: 1, coords: 1 }); ok(!/NaN|undefined/.test(full), 'full construction svg is clean'); ok((full.match(/<circle/g) || []).length >= 6, 'both circles and four centres drawn');
// ---- 7. properties against closed forms for the 3-4-5 ----
near(sol.r, 1, 'inradius 3-4-5'); near(sol.R, 2.5, 'circumradius 3-4-5'); near(sol.ha, 4, 'height onto 3'); near(sol.hc, 2.4, 'height onto 5'); near(sol.mc, 2.5, 'median to the hypotenuse is R'); near(sol.ma, Math.sqrt(2 * 16 + 2 * 25 - 9) / 2, 'median a');
ok(Math.hypot(sol.orthocenter[0] - sol.pts.C[0], sol.orthocenter[1] - sol.pts.C[1]) < 1e-12, 'orthocentre of a right triangle is the right-angle vertex (C here)');
// ---- 8. the built page ----
const page = path.join(__dirname, '..', 'calculators', 'universal-triangle-solver', 'index.html');
if (fs.existsSync(page)) {
  const h = fs.readFileSync(page, 'utf8');
  ok(/<h1>Universal Triangle Solver<\/h1>/.test(h), 'h1'); ok((h.match(/<h1/g) || []).length === 1, 'one h1'); ok(/Content-Security-Policy/.test(h), 'CSP kept');
  ok(h.indexOf(fs.readFileSync(path.join(__dirname, '..', 'tools', 'triangle_engine.js'), 'utf8').slice(0, 200)) > 0, 'engine inlined unchanged');
  ok(!/https?:\/\/(?!www\.googletagmanager|www\.google-analytics|www\.w3\.org|region1|analytics\.google|translate\.google\.com|translate\.googleapis\.com|translate-pa\.googleapis\.com|www\.gstatic\.com)/.test(h.replace(/<a [^>]*href="https?:[^"]*"/g, '')), 'no remote resources');
  ok(!/NaN|\bundefined\b|\[object/.test(h.replace(/<script[\s\S]*?<\/script>/g, '')), 'no stray NaN or undefined in the page text');
}
console.log((fail ? 'FAILED ' + fail + ' of ' : 'ok: ') + n + ' triangle checks');
process.exit(fail ? 1 : 0);
