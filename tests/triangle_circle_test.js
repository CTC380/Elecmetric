/* Tests for solveCircles, circleData, incircleTouch and exactRadii in tools/triangle_engine.js (Triangle Calculator, Mode 05 Inradius & Circumradius).
   1. Three-point input against tests/circle_vectors.json (independent: gen_circle_vectors.py finds centres by bisector and perpendicular-bisector intersections,
      radii as distances, excentres by internal-external bisector intersections, 50 digits; it never uses A/s, abc/4A or s - a).
   2. Identities checked in the test itself on every case of tests/triangle_vectors.json (any-three-values input): r = distance from I to each side, R = distance from O to
      each vertex, Euler's theorem OI^2 = R(R - 2r), R >= 2r, r = 4R sin(A/2)sin(B/2)sin(C/2), r_a + r_b + r_c = 4R + r, 1/r = 1/r_a + 1/r_b + 1/r_c, tangent lengths add to the sides.
   3. Exact results, fixed cases from the decision note, validation, and the built page calculators/inradius-circumradius-calculator/index.html. */
const T = require('../tools/triangle_engine.js'), V = require('./circle_vectors.json'), W = require('./triangle_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, m, rel, abs) => { n++; rel = rel || 5e-9; if (!(Math.abs(a - b) <= rel * Math.abs(b) + (abs || 0) + 1e-300)) bad(m + ': got ' + a + ', expected ' + b); };
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), sub = (p, q) => [p[0] - q[0], p[1] - q[1]], cr = (u, v) => u[0] * v[1] - u[1] * v[0];
const dline = (p, a, b) => Math.abs(cr(sub(b, a), sub(p, a))) / dist(a, b);
// ---- 1. coordinates against the independent vectors ----
V.rows.forEach((e, ix) => {
  const P = e.pts, tag = '[#' + ix + ' ' + JSON.stringify(P) + ']', q = T.solveCircles({ kind: 'coords', x1: P[0][0], y1: P[0][1], x2: P[1][0], y2: P[1][1], x3: P[2][0], y3: P[2][1] });
  if (!q.ok) { bad(tag + ' rejected: ' + q.error); return; }
  const t = q.triangles[0].tri, c = q.triangles[0].circ, size = Math.max(t.a, t.b, t.c), tol = 5e-9;
  const pt = (g, x, m) => { near(g[0], x[0], m + ' x ' + tag, 1e-300, tol * size); near(g[1], x[1], m + ' y ' + tag, 1e-300, tol * size); };
  near(c.r, e.r, 'inradius ' + tag); near(c.R, e.R, 'circumradius ' + tag); pt(t.incenter, e.I, 'incenter'); pt(t.circumcenter, e.O, 'circumcenter');
  ['a', 'b', 'c'].forEach((k) => pt(c.touch[k].pt, e.touch[k], 'touch point on ' + k));
  near(c.touch.tangent.A, e.tan.A, 'tangent length from A ' + tag); near(c.touch.tangent.B, e.tan.B, 'tangent length from B ' + tag); near(c.touch.tangent.C, e.tan.C, 'tangent length from C ' + tag);
  near(c.ra, e.ra, 'exradius a ' + tag); near(c.rb, e.rb, 'exradius b ' + tag); near(c.rc, e.rc, 'exradius c ' + tag);
  pt(c.excenters.A, e.exA, 'excenter A'); pt(c.excenters.B, e.exB, 'excenter B'); pt(c.excenters.C, e.exC, 'excenter C');
  pt(c.nineC, e.N, 'nine-point centre'); near(c.nineR, e.nineR, 'nine-point radius ' + tag); near(c.dOI, e.dOI, 'OI distance ' + tag, 1e-300, tol * size); near(c.ratio, e.ratio, 'R / 2r ' + tag); near(t.area, e.area, 'area ' + tag);
  near(c.dOIformula, e.dOI, 'OI by Euler theorem sqrt(R(R-2r)) ' + tag, 1e-6, 1e-7 * size);
});
// ---- 2. identities on every any-three-values case ----
W.solve.forEach((row, ix) => {
  const q = T.solveCircles(Object.assign({ kind: 'any', angleUnit: row.unit }, row.inp)); if (!q.ok) { bad('any #' + ix + ' rejected ' + q.error); return; }
  q.triangles.forEach((x) => {
    const t = x.tri, c = x.circ, P = t.pts, tag = '[any #' + ix + ' ' + row.cfg + ']', size = Math.max(t.a, t.b, t.c);
    near(dline(t.incenter, P.B, P.C), c.r, 'I is r from a ' + tag, 1e-8); near(dline(t.incenter, P.A, P.C), c.r, 'I is r from b ' + tag, 1e-8); near(dline(t.incenter, P.A, P.B), c.r, 'I is r from c ' + tag, 1e-8);
    ['A', 'B', 'C'].forEach((k) => near(dist(t.circumcenter, P[k]), c.R, 'O is R from ' + k + ' ' + tag, 1e-8));
    near(c.dOI, c.dOIformula, 'Euler OI^2 = R(R-2r) ' + tag, 1e-5, 1e-7 * size); ok(c.R >= 2 * c.r * (1 - 1e-12), 'R >= 2r ' + tag);
    near(c.id.rByAngles, c.r, 'r = 4R sin(A/2) sin(B/2) sin(C/2) ' + tag, 1e-8); near(c.id.exSum, c.id.exSumFormula, 'r_a + r_b + r_c = 4R + r ' + tag, 1e-8); near(c.id.recip, c.id.recipFormula, '1/r_a + 1/r_b + 1/r_c = 1/r ' + tag, 1e-8);
    near(c.touch.tangent.A + c.touch.tangent.B, t.c, 's-a + s-b = c ' + tag, 1e-8); near(c.touch.tangent.B + c.touch.tangent.C, t.a, 's-b + s-c = a ' + tag, 1e-8); near(c.touch.tangent.A + c.touch.tangent.C, t.b, 's-a + s-c = b ' + tag, 1e-8);
    // each touch point is on its side and r from I (perpendicular)
    [['a', 'B', 'C'], ['b', 'A', 'C'], ['c', 'A', 'B']].forEach((z) => { const tp = c.touch[z[0]].pt; near(dist(tp, t.incenter), c.r, 'touch point is r from I on ' + z[0] + ' ' + tag, 1e-8); near(dline(tp, P[z[1]], P[z[2]]), 0, 'touch point on side ' + z[0] + ' ' + tag, 1e-300, 1e-8 * size); near(dist(P[z[1]], tp), c.touch[z[0]].from[z[1]], 'tangent length ' + z[1] + ' on ' + z[0] + ' ' + tag, 1e-7, 1e-9 * size); });
    // exradii: the excenter is r_a from all three side lines
    [['A', 'ra', P.B, P.C], ['B', 'rb', P.A, P.C], ['C', 'rc', P.A, P.B]].forEach((z) => near(dline(c.excenters[z[0]], z[2], z[3]), c[z[1]], 'excenter ' + z[0] + ' is r' + z[0].toLowerCase() + ' from its side ' + tag, 1e-7));
    near(dist(t.ninePoint, [(P.B[0] + P.C[0]) / 2, (P.B[1] + P.C[1]) / 2]), c.nineR, 'nine-point circle through the midpoint of a ' + tag, 1e-7);
    if (c.exact) { ['r', 'R', 'ra', 'rb', 'rc', 'nine'].forEach((k) => ok(typeof c.exact[k] === 'string', 'exact ' + k + ' text')); }
  });
});
// ---- 3. exact results and fixed cases ----
const num = (s) => { const m = /^\(?(\d*)(?:\u221a(\d+))?\)?(?:\/(\d+))?$/.exec(s); if (!m) return NaN; return (m[1] === '' ? 1 : +m[1]) * (m[2] ? Math.sqrt(+m[2]) : 1) / (m[3] ? +m[3] : 1); };
let x = T.exactRadii(3, 4, 5); eq(x.r, '1', 'exact r 3-4-5'); eq(x.R, '5/2', 'exact R 3-4-5'); eq(x.ra, '2', 'exact ra'); eq(x.rb, '3', 'exact rb'); eq(x.rc, '6', 'exact rc'); eq(x.nine, '5/4', 'exact nine-point radius');
x = T.exactRadii(5, 6, 7); near(num(x.r), 14.696938456699069 / 9, 'exact r 5-6-7 as a number', 1e-12); near(num(x.R), 210 / (4 * 14.696938456699069), 'exact R 5-6-7 as a number', 1e-12); eq(x.r, '(2\u221a6)/3', 'exact r 5-6-7 text'); eq(x.R, '(35\u221a6)/24', 'exact R 5-6-7 text');
x = T.exactRadii(2, 2, 2); eq(x.r, '(\u221a3)/3', 'equilateral r = s sqrt3 / 6'); eq(x.R, '(2\u221a3)/3', 'equilateral R = s sqrt3 / 3'); eq(T.exactRadii(1.234, 2, 2.5), null, 'no exact for 3 decimals'); eq(T.exactRadii(1, 2, 3), null, 'no exact for a flat triangle');
let bad2 = 0; for (let i = 0; i < 3000; i++) { const a = 1 + Math.floor(Math.random() * 60), b = 1 + Math.floor(Math.random() * 60), c = 1 + Math.floor(Math.random() * 60); if (a + b <= c || a + c <= b || b + c <= a) continue; const e = T.exactRadii(a, b, c), q = T.solveCircles({ kind: 'any', a, b, c }).triangles[0].circ; n++; if (!e || Math.abs(num(e.r) - q.r) > 1e-9 * q.r || Math.abs(num(e.R) - q.R) > 1e-9 * q.R || Math.abs(num(e.ra) - q.ra) > 1e-9 * q.ra) { bad2++; if (bad2 < 4) console.log('exact mismatch', a, b, c, e, q.r, q.R); } } if (bad2) { fail += bad2; console.log('FAIL ' + bad2 + ' exact radii mismatches'); }
let r = T.solveCircles({ kind: 'any', a: 3, b: 4, c: 5 }), c = r.triangles[0].circ; near(c.r, 1, 'r 3-4-5'); near(c.R, 2.5, 'R 3-4-5'); near(c.ratio, 1.25, 'R / 2r = 1.25'); near(c.incircleArea, Math.PI, 'incircle area'); near(c.circumArea, 6.25 * Math.PI, 'circumcircle area'); near(c.circumCirc, 5 * Math.PI, 'circumference 2 pi R'); near(c.dOI, Math.sqrt(1.25), 'OI = sqrt(5)/2');
near(c.touch.c.pt[0], 1.2, 'touch point on the hypotenuse x', 1e-12); near(c.touch.c.pt[1], 1.6, 'touch point on the hypotenuse y', 1e-12);
r = T.solveCircles({ kind: 'any', a: 7, b: 7, c: 7 }); c = r.triangles[0].circ; near(c.R, 2 * c.r, 'equilateral R = 2r', 1e-12); eq(c.eulerEq, true, 'equality case flagged'); near(c.dOI, 0, 'O = I', 1e-300, 1e-12);
r = T.solveCircles({ kind: 'any', a: 5, b: 12, c: 13 }); c = r.triangles[0].circ; near(c.R, 6.5, 'right triangle R = c/2'); near(c.r, (5 + 12 - 13) / 2, 'right triangle r = (a + b - c)/2');
r = T.solveCircles({ kind: 'any', a: 10, b: 12, A: 30, angleUnit: 'deg' }); eq(r.triangles.length, 2, 'SSA gives two triangles'); ok(r.triangles.every((t) => t.circ.r > 0 && t.circ.R > 0), 'both have radii'); near(r.triangles[0].circ.R, 10 / (2 * Math.sin(30 * T.DEG)), 'R = a / 2 sin A', 1e-12); near(r.triangles[1].circ.R, 10, 'same R for both SSA triangles', 1e-12);
// law of sines: a = 2R sin A
r = T.solveCircles({ kind: 'any', a: 7, b: 9, C: 60, angleUnit: 'deg' }); const t3 = r.triangles[0].tri; near(t3.a, 2 * t3.R * Math.sin(t3.A), 'a = 2R sin A', 1e-12);
// diagram options
const sv = T.svg(r.triangles[0].tri, { incircle: 1, circumcircle: 1, radii: 1, ninepoint: 1, excircles: 1, centres: 1, coords: 1 }); ok(!/NaN|undefined|Infinity/.test(sv), 'full svg is clean'); ok((sv.match(/<circle/g) || []).length >= 11, 'circles, touch dots and centres drawn: ' + (sv.match(/<circle/g) || []).length);
// validation
const refuse = (o, re, m) => { const z = T.solveCircles(o); eq(z.ok, false, 'refused: ' + m); ok(re.test(z.error || ''), 'message for ' + m + ': ' + z.error); };
refuse({ kind: 'any', a: 1, b: 2, c: 3 }, /Not a triangle|Degenerate/, '1 2 3'); refuse({ kind: 'any', A: 60, B: 60, C: 60 }, /Three angles fix the shape/, 'three angles'); refuse({ kind: 'any', a: 3, b: 4 }, /three known values/, 'two values');
refuse({ kind: 'coords', x1: 0, y1: 0, x2: 1, y2: 1, x3: 2, y3: 2 }, /straight line/, 'collinear'); refuse({ kind: 'coords', x1: 0, y1: 0, x2: 1, y2: 0 }, /all six/, 'missing');
r = T.solveCircles({ kind: 'any', a: 1, b: 1, c: 1e-8 }); ok(r.ok && r.triangles[0].circ.r > 0 && isFinite(r.triangles[0].circ.R), 'needle triangle'); near(r.triangles[0].circ.R, 0.5 / Math.sqrt(1 - 0.25e-16), 'needle R = a / (2 sin A) with A ~ 90 degrees', 1e-6);
const page = path.join(__dirname, '..', 'calculators', 'inradius-circumradius-calculator', 'index.html');
if (fs.existsSync(page)) { const h = fs.readFileSync(page, 'utf8');
  ok(/<h1>Inradius &amp; Circumradius Calculator<\/h1>/.test(h) && (h.match(/<h1/g) || []).length === 1, 'one h1'); ok(/Content-Security-Policy/.test(h), 'CSP kept');
  ok(h.indexOf(fs.readFileSync(path.join(__dirname, '..', 'tools', 'triangle_engine.js'), 'utf8').slice(0, 200)) > 0, 'engine inlined unchanged');
  ok(!/https?:\/\/(?!www\.googletagmanager|www\.google-analytics|www\.w3\.org|region1|analytics\.google|translate\.google\.com|translate\.googleapis\.com|translate-pa\.googleapis\.com|www\.gstatic\.com)/.test(h.replace(/<a [^>]*href="https?:[^"]*"/g, '')), 'no remote resources'); }
console.log((fail ? 'FAILED ' + fail + ' of ' : 'ok: ') + n + ' circle checks'); process.exit(fail ? 1 : 0);
