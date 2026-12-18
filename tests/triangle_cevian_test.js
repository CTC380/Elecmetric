/* Tests for solveCevians, cevians and euler in tools/triangle_engine.js (Triangle Calculator, Mode 04 Heights, Medians & Angle Bisectors).
   1. Three-point input against tests/cevian_vectors.json (independent: gen_cevian_vectors.py finds feet by projection and ray intersection, centres by 2x2 solves, 50 digits).
   2. Geometric identities checked in the test itself on every case of tests/triangle_vectors.json (any-three-values input, the engine frame): the foot lies on its side,
      the altitude is perpendicular, the median foot is the midpoint, the bisector halves the angle and splits the side in the ratio of the adjacent sides,
      G divides each median 2:1, O is equidistant from the vertices, I is equidistant from the sides, H lies on all three altitudes, G O H are collinear with GH = 2 GO.
   3. Fixed cases from the decision note, validation, and the built page calculators/heights-medians-bisectors-calculator/index.html. */
const T = require('../tools/triangle_engine.js'), V = require('./cevian_vectors.json'), W = require('./triangle_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, m, rel, abs) => { n++; rel = rel || 5e-9; if (!(Math.abs(a - b) <= rel * Math.abs(b) + (abs || 0) + 1e-300)) bad(m + ': got ' + a + ', expected ' + b); };
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), dot = (u, v) => u[0] * v[0] + u[1] * v[1], sub = (p, q) => [p[0] - q[0], p[1] - q[1]], cr = (u, v) => u[0] * v[1] - u[1] * v[0];
// ---- 1. coordinates against the independent vectors ----
const OPP = { A: ['B', 'C'], B: ['A', 'C'], C: ['A', 'B'] };
V.rows.forEach((e, ix) => {
  const P = e.pts, tag = '[#' + ix + ' ' + JSON.stringify(P) + ']', r = T.solveCevians({ kind: 'coords', x1: P[0][0], y1: P[0][1], x2: P[1][0], y2: P[1][1], x3: P[2][0], y3: P[2][1] });
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  const t = r.triangles[0], c = t.cev, size = Math.max(t.tri.a, t.tri.b, t.tri.c), tol = 5e-9;
  const pt = (g, x, m) => { near(g[0], x[0], m + ' x ' + tag, 1e-300, tol * size); near(g[1], x[1], m + ' y ' + tag, 1e-300, tol * size); };
  ['A', 'B', 'C'].forEach((k) => {
    near(c.alt[k].len, e.alt[k].len, 'altitude ' + k + ' ' + tag); pt(c.alt[k].foot, e.alt[k].foot, 'altitude foot ' + k); eq(c.alt[k].inside, e.alt[k].inside, 'inside flag ' + k + ' ' + tag);
    near(c.alt[k].from[OPP[k][0]], e.alt[k].frm[0], 'altitude split a ' + k + ' ' + tag, 1e-300, tol * size); near(c.alt[k].from[OPP[k][1]], e.alt[k].frm[1], 'altitude split b ' + k + ' ' + tag, 1e-300, tol * size);
    near(c.med[k].len, e.med[k].len, 'median ' + k + ' ' + tag); pt(c.med[k].foot, e.med[k].foot, 'median foot ' + k);
    near(c.bis[k].len, e.bis[k].len, 'bisector ' + k + ' ' + tag); pt(c.bis[k].foot, e.bis[k].foot, 'bisector foot ' + k);
    near(c.bis[k].from[OPP[k][0]], e.bis[k].frm[0], 'bisector split a ' + k + ' ' + tag, 1e-300, tol * size); near(c.bis[k].from[OPP[k][1]], e.bis[k].frm[1], 'bisector split b ' + k + ' ' + tag, 1e-300, tol * size);
  });
  pt(t.tri.centroid, e.G, 'centroid'); pt(t.tri.incenter, e.I, 'incenter'); pt(t.tri.circumcenter, e.O, 'circumcenter'); pt(t.tri.orthocenter, e.H, 'orthocenter'); pt(t.tri.ninePoint, e.N, 'nine-point centre');
  near(t.euler.dGO, e.dGO, 'GO ' + tag, 1e-300, tol * size); near(t.euler.dGH, e.dGH, 'GH ' + tag, 1e-300, tol * size); near(t.euler.dOH, e.dOH, 'OH ' + tag, 1e-300, tol * size);
  near(t.euler.dOHformula, e.dOH, 'OH by 9R^2 - (a^2+b^2+c^2) ' + tag, 1e-6, tol * size);
  pt(t.tri.pts.A, P[0], 'frame keeps vertex A'); pt(t.tri.pts.C, P[2], 'frame keeps vertex C');
});
// ---- 2. identities on the engine frame for every any-three-values case ----
const NUM = (k) => k;
W.solve.forEach((row, ix) => {
  const r = T.solveCevians(Object.assign({ kind: 'any', angleUnit: row.unit }, row.inp)); if (!r.ok) { bad('any #' + ix + ' rejected ' + r.error); return; }
  r.triangles.forEach((t0) => {
    const t = t0.tri, c = t0.cev, P = t.pts, V3 = { A: P.A, B: P.B, C: P.C }, size = Math.max(t.a, t.b, t.c), tag = '[any #' + ix + ' ' + row.cfg + ']', ab = 1e-8 * size;
    const sd = { A: t.a, B: t.b, C: t.c }, ang = { A: t.A, B: t.B, C: t.C };
    ['A', 'B', 'C'].forEach((k) => {
      const [n0, n1] = OPP[k], p = V3[n0], q = V3[n1], v = V3[k], side = sub(q, p);
      const f = c.alt[k].foot; near(cr(side, sub(f, p)) / sd[k], 0, 'altitude foot on its side ' + k + ' ' + tag, 1e-300, ab); near(dot(sub(v, f), side) / sd[k], 0, 'altitude perpendicular ' + k + ' ' + tag, 1e-300, ab); near(dist(v, f), c.alt[k].len, 'altitude length ' + k + ' ' + tag, 5e-9);
      near(c.alt[k].from[n0] + c.alt[k].from[n1], sd[k], 'altitude splits add to the side ' + k + ' ' + tag, 1e-9);
      const m = c.med[k].foot; near(m[0], (p[0] + q[0]) / 2, 'median foot x ' + k + ' ' + tag, 1e-300, ab); near(m[1], (p[1] + q[1]) / 2, 'median foot y ' + k + ' ' + tag, 1e-300, ab); near(dist(v, m), c.med[k].len, 'median length ' + k + ' ' + tag, 5e-9);
      const d = c.bis[k].foot; near(cr(side, sub(d, p)) / sd[k], 0, 'bisector foot on its side ' + k + ' ' + tag, 1e-300, ab); near(dist(v, d), c.bis[k].len, 'bisector length ' + k + ' ' + tag, 5e-9);
      const a1 = Math.atan2(Math.abs(cr(sub(p, v), sub(d, v))), dot(sub(p, v), sub(d, v))), a2 = Math.atan2(Math.abs(cr(sub(d, v), sub(q, v))), dot(sub(d, v), sub(q, v)));
      near(a1, a2, 'bisector halves the angle ' + k + ' ' + tag, 1e-8, 1e-12); near(a1 + a2, ang[k], 'bisector halves sum to the angle ' + k + ' ' + tag, 1e-8, 1e-12);
      near(dist(p, d) / dist(d, q), sd[n1] / sd[n0], 'angle bisector theorem ' + k + ' ' + tag, 1e-8);
      near(dist(v, t.centroid), 2 / 3 * c.med[k].len, 'G is 2/3 along median ' + k + ' ' + tag, 1e-8);
      near(dist(t.circumcenter, v), t.R, 'O equidistant ' + k + ' ' + tag, 1e-8);
      near(cr(sub(t.orthocenter, v), sub(f, v)) / (dist(v, f) || 1), 0, 'H on altitude ' + k + ' ' + tag, 1e-300, 1e-7 * size);
      near(Math.abs(cr(side, sub(t.incenter, p))) / sd[k], t.r, 'I is r from side ' + k + ' ' + tag, 1e-8);
    });
    const e = t0.euler; if (!e.coincide) { near(cr(sub(t.orthocenter, t.circumcenter), sub(t.centroid, t.circumcenter)) / (e.dOH * e.dGO || 1), 0, 'Euler line collinear ' + tag, 1e-300, 1e-7); near(e.dGH, 2 * e.dGO, 'GH = 2 GO ' + tag, 1e-7); }
  });
});
// ---- 3. fixed cases ----
let r = T.solveCevians({ kind: 'any', a: 3, b: 4, c: 5 }), x = r.triangles[0];
near(x.cev.alt.C.len, 2.4, 'hc 12/5'); near(x.cev.alt.A.len, 4, 'ha = b'); near(x.cev.alt.B.len, 3, 'hb = a'); near(x.cev.med.C.len, 2.5, 'median to the hypotenuse'); near(x.cev.med.A.len, Math.sqrt(2 * 16 + 2 * 25 - 9) / 2, 'median a'); near(x.cev.bis.C.len, 12 * Math.SQRT2 / 7, 'bisector of the right angle 12 sqrt2 / 7');
eq(x.euler.orthoWhere, 'at the right-angle vertex', 'orthocentre at the right angle'); eq(x.euler.circumWhere, 'at the midpoint of the hypotenuse', 'circumcentre at the hypotenuse midpoint'); eq(x.cev.alt.A.atVertex, 'C', 'altitude from A lands on vertex C'); eq(x.cev.alt.B.atVertex, 'C', 'altitude from B lands on vertex C');
near(x.cev.alt.C.from.A, 3.2, 'hypotenuse segment next to A is b^2/c', 1e-12); near(x.cev.alt.C.from.B, 1.8, 'hypotenuse segment next to B is a^2/c', 1e-12);
r = T.solveCevians({ kind: 'any', a: 5, b: 5, c: 5 }); x = r.triangles[0]; eq(x.euler.coincide, true, 'equilateral centres coincide'); near(x.cev.alt.A.len, 5 * Math.sqrt(3) / 2, 'equilateral height'); near(x.cev.alt.A.len, x.cev.med.A.len, 'height = median'); near(x.cev.med.A.len, x.cev.bis.A.len, 'median = bisector'); near(x.tri.R, 2 * x.tri.r, 'R = 2r for the equilateral triangle');
r = T.solveCevians({ kind: 'any', a: 10, b: 12, A: 30, angleUnit: 'deg' }); eq(r.triangles.length, 2, 'SSA gives two triangles'); ok(r.triangles.every((t) => t.cev && t.euler), 'each has cevians');
r = T.solveCevians({ kind: 'any', a: 2, b: 3, c: 4 }); x = r.triangles[0]; eq(x.euler.orthoWhere, 'outside the triangle (obtuse)', 'obtuse orthocentre outside'); ok(x.cev.alt.B.beyond !== null || x.cev.alt.A.beyond !== null || x.cev.alt.C.beyond !== null, 'an obtuse triangle has a foot beyond a vertex'); eq(x.cev.alt.C.inside, true, 'altitude from the obtuse vertex stays inside');
r = T.solveCevians({ kind: 'any', a: 4, b: 5, c: 6 }); x = r.triangles[0]; eq(x.euler.orthoWhere, 'inside the triangle (acute)', 'acute orthocentre inside'); ok(['A', 'B', 'C'].every((k) => x.cev.alt[k].inside), 'acute: every foot inside');
// ---- validation ----
const refuse = (o, re, m) => { const q = T.solveCevians(o); eq(q.ok, false, 'refused: ' + m); ok(re.test(q.error || ''), 'message for ' + m + ': ' + q.error); };
refuse({ kind: 'any', a: 1, b: 2, c: 3 }, /Not a triangle|Degenerate/, '1 2 3'); refuse({ kind: 'any', a: 3, b: 4 }, /three known values/, 'two values'); refuse({ kind: 'any', A: 60, B: 60, C: 60 }, /Three angles fix the shape/, 'three angles');
refuse({ kind: 'coords', x1: 0, y1: 0, x2: 1, y2: 1, x3: 2, y3: 2 }, /straight line/, 'collinear'); refuse({ kind: 'coords', x1: 0, y1: 0, x2: 0, y2: 0, x3: 2, y3: 5 }, /same/, 'duplicate'); refuse({ kind: 'coords', x1: 0, y1: 0, x2: 1, y2: 0 }, /all six/, 'missing'); refuse({ kind: 'coords', x1: 0, y1: 0, x2: 1, y2: 0, x3: 'q', y3: 1 }, /finite/, 'bad');
// the built page
const page = path.join(__dirname, '..', 'calculators', 'heights-medians-bisectors-calculator', 'index.html');
if (fs.existsSync(page)) { const h = fs.readFileSync(page, 'utf8');
  ok(/<h1>Heights, Medians &amp; Angle Bisectors Calculator<\/h1>/.test(h) && (h.match(/<h1/g) || []).length === 1, 'one h1'); ok(/Content-Security-Policy/.test(h), 'CSP kept');
  ok(h.indexOf(fs.readFileSync(path.join(__dirname, '..', 'tools', 'triangle_engine.js'), 'utf8').slice(0, 200)) > 0, 'engine inlined unchanged');
  ok(!/https?:\/\/(?!www\.googletagmanager|www\.google-analytics|www\.w3\.org|region1|analytics\.google|translate\.google\.com|translate\.googleapis\.com|translate-pa\.googleapis\.com|www\.gstatic\.com)/.test(h.replace(/<a [^>]*href="https?:[^"]*"/g, '')), 'no remote resources'); }
console.log((fail ? 'FAILED ' + fail + ' of ' : 'ok: ') + n + ' cevian checks'); process.exit(fail ? 1 : 0);
