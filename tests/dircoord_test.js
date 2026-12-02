/* Tests for tools/dircoord_engine.js (Distance Platform, Mode 05, Midpoint, Direction & Coordinate Analysis) against tests/dircoord_vectors.json
   (independent: gen_dircoord_vectors.py, fractions, sympy.factorint, decimal at 220 digits, math.atan2) and the fixed formulas in the Distance Calculator CEO decision note. */
const D = require('../tools/dircoord_engine.js'), V = require('./dircoord_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, tol, m) => { n++; if (!(Math.abs(a - b) <= tol)) bad(m + ': got ' + a + ', expected ' + b); };
const C = (task, dim, a, b, k) => D.calc({ task: task, dim: dim, a: a, b: b, precision: k });
const radText = (a, b, q) => { if (a === '0') return '0'; if (b === '1') return q === '1' ? a : a + '/' + q; const core = (a === '1' ? '' : a) + '\u221a' + b; return q === '1' ? core : '(' + core + ')/' + q; };
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.notes, r.warnings, r.summary, r.verify.map((v) => v[0])]).replace(/Slope = undefined|Direction angle = undefined|Unit vector = undefined|Slope: undefined|slope is undefined|direction, slope and line are undefined/g, ''));
const ang = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
for (const c of V.cases) {
  const t = '[' + c.task + ' ' + c.dim + 'D ' + c.a.join(',') + ' | ' + c.b.join(',') + ' k=' + c.k + ']', r = C(c.task, c.dim, c.a, c.b, c.k);
  if (!r.ok) { bad(t + ' rejected: ' + r.error); continue; }
  eq(r.raw.p1.join(), c.raw.p1.join(), 'point 1 ' + t); eq(r.raw.p2.join(), c.raw.p2.join(), 'point 2 ' + t); eq(r.raw.mid.join(), c.raw.mid.join(), 'midpoint ' + t); eq(r.raw.diff.join(), c.raw.diff.join(), 'differences ' + t); eq(r.raw.q, c.raw.q, 'd\u00b2 ' + t);
  eq(r.raw.toMid.join(), c.raw.toMid.join(), 'squared distance from each endpoint to the midpoint ' + t);
  eq(r.dist.rad.a + ',' + r.dist.rad.b + ',' + r.dist.rad.q, c.rad.join(), 'radical ' + t); eq(r.half.rad.a + ',' + r.half.rad.b + ',' + r.half.rad.q, c.half.join(), 'half-distance radical ' + t);
  eq(r.dist.dec, c.dec, 'distance decimal ' + t); eq(r.half.dec, c.halfdec, 'half-distance decimal ' + t); eq(r.dist.exact.replace(/\u2212/g, '-'), radText(...c.rad), 'radical text ' + t);
  eq(r.verifyOk, true, 'checks ' + t); eq(clean(r), true, 'no undefined or NaN text ' + t); eq(r.steps.length >= 5, true, 'working ' + t);
  if (c.task === 'missing') eq(r.missing.join(), c.raw.p2.map((x) => r.p2[c.raw.p2.indexOf(x)]).join(), 'missing endpoint text matches point 2 ' + t);
  if (c.dim === 2) { eq(r.slope === null ? null : r.slope.exact, c.slope, 'slope ' + t); eq(r.unit === null, c.same, 'unit vector ' + t); }
  if (c.same) { eq(r.same, true, 'same flag ' + t); eq(r.unit, null, 'no unit vector ' + t); eq(r.dir, null, 'no direction'); continue; }
  eq(r.unit.map((u) => u.dec).join(), c.unitdec.join(), 'unit vector decimals ' + t); eq(r.eq.bisectorInt.join(), c.bisector.join(), 'perpendicular bisector coefficients ' + t);
  if (c.dim === 2) { near(r.dir.deg, c.ang, 1e-9, 'direction angle ' + t); eq(r.eq.generalInt.join(), c.general.join(), 'general-form line ' + t); eq(r.dir.deg >= 0 && r.dir.deg < 360 && r.dir.bearing >= 0 && r.dir.bearing < 360 && r.dir.reverse >= 0 && r.dir.reverse < 360, true, 'angle ranges ' + t); near(ang(r.dir.reverse, r.dir.deg + 180), 0, 1e-9, 'reverse direction ' + t); }
  else { near(r.ang3.elev, c.elev, 1e-9, 'elevation ' + t); r.ang3.axes.forEach((a, i) => near(a.deg, c.axes[i], 1e-9, 'axis angle ' + i + ' ' + t)); if (c.plan !== undefined) near(r.ang3.plan.deg, c.plan, 1e-9, 'plan direction ' + t); else eq(r.ang3.plan, null, 'no plan direction on a vertical line ' + t); }
}
for (const [a, b, dim, task, f] of V.err) { const r = C(task, dim, a, b, 4); const t = '[' + task + ' ' + a + '|' + b + ']'; eq(r.ok, false, 'must refuse ' + t); eq(r.field, f, 'field index ' + t); eq(typeof r.error === 'string' && r.error.length > 8, true, 'message ' + t); eq(r.empty === undefined, true, 'not an empty hint ' + t); }
eq(C('analyze', 2, ['', ''], ['', ''], 4).empty, true, 'blank is an empty hint'); eq(C('missing', 3, ['', '', ''], ['', '', ''], 4).empty, true, 'blank missing-endpoint form');
for (const k of V.bad_prec) eq(C('analyze', 2, ['0', '0'], ['3', '4'], k).ok, false, 'bad precision ' + k);
/* the CEO note, by exact text */
let r = C('analyze', 2, ['1', '5'], ['3', '2'], 4); eq(r.mid.join(), '2,3.5', 'midpoint (2, 3.5)'); eq(r.slope.text, '-1.5', 'slope'); eq(r.dir.degText, '303.6901', 'direction'); eq(r.diff.join(), '2,-3', 'differences'); eq(r.dist.exact, '\u221a13', 'distance'); eq(r.half.exact, '(\u221a13)/2', 'half distance');
eq(r.unit.map((u) => u.exact).join(' ; '), '(2\u221a13)/13 ; \u2212(3\u221a13)/13', 'exact unit vector'); eq(r.eq.slopeIntercept, 'y = \u22121.5x + 6.5', 'slope-intercept'); eq(r.eq.general, '3x + 2y \u2212 13 = 0', 'general form'); eq(r.eq.pointSlope, 'y \u2212 5 = \u22121.5(x \u2212 1)', 'point-slope'); eq(r.eq.bisector, '4x \u2212 6y + 13 = 0', 'perpendicular bisector'); eq(r.eq.domain, '1 \u2264 x \u2264 3', 'segment domain'); eq(r.eq.parametric.join(' ; '), 'x = 1 + 2t ; y = 5 \u2212 3t', 'parametric'); eq(r.toMid[0].dec, r.toMid[1].dec, 'equal distances to the midpoint');
r = C('analyze', 3, ['1', '3', '7'], ['2', '4', '8'], 5); eq(r.mid.join(), '1.5,3.5,7.5', '3D midpoint'); eq(r.unit.map((u) => u.exact).join(), '(\u221a3)/3,(\u221a3)/3,(\u221a3)/3', '3D unit vector'); eq(r.dist.dec, '1.73205', '\u221a3'); eq(r.eq.symmetric.join(' = '), 'x \u2212 1 = y \u2212 3 = z \u2212 7', 'symmetric form'); eq(r.eq.bisector, '2x + 2y + 2z \u2212 25 = 0', 'bisector plane');
r = C('missing', 2, ['4', '6'], ['2', '3'], 4); eq(r.missing.join(), '6,9', 'Q = 2M \u2212 P in 2D'); eq(r.verifyOk, true, 'missing endpoint verified'); eq(r.steps[0].indexOf('x of Q = 2 \u00d7 x of M \u2212 x of P') === 0, true, 'working shows the formula');
r = C('missing', 3, ['2', '3', '4'], ['1', '1', '1'], 4); eq(r.missing.join(), '3,5,7', 'Q = 2M \u2212 P in 3D'); eq(r.mid.join(), '2,3,4', 'the midpoint is the entered midpoint');
r = C('missing', 2, ['1/2', '1/3'], ['0', '0'], 4); eq(r.missing.join(), '1,2/3', 'fractions in the missing endpoint');
r = C('analyze', 2, ['3', '1'], ['3', '9'], 4); eq(r.slope, null, 'vertical slope undefined'); eq(r.eq.slopeIntercept, 'x = 3', 'vertical line'); eq(r.eq.domain, '1 \u2264 y \u2264 9', 'vertical domain'); eq(r.eq.bisector, 'y \u2212 5 = 0', 'bisector of a vertical segment is horizontal');
r = C('analyze', 2, ['1', '4'], ['7', '4'], 4); eq(r.slope.text, '0', 'horizontal slope'); eq(r.eq.slopeIntercept, 'y = 4', 'horizontal line'); eq(r.dir.deg, 0, 'direction 0\u00b0'); eq(r.eq.bisector, 'x \u2212 4 = 0', 'bisector of a horizontal segment is vertical');
r = C('analyze', 2, ['2', '2'], ['2', '2'], 4); eq(r.same, true, 'identical'); eq(r.slope, null, 'no slope'); eq(r.verifyOk, true, 'identical verified'); eq(r.eq.slopeIntercept, undefined, 'no line');
r = C('analyze', 3, ['1', '1', '1'], ['1', '1', '5'], 4); eq(r.unit.map((u) => u.dec).join(), '0,0,1', 'vertical unit vector'); eq(r.ang3.elev, 90, 'elevation 90\u00b0'); eq(r.ang3.plan, null, 'no plan direction'); eq(r.eq.symmetric.join(' ; '), 'x = 1 ; y = 1 ; (z \u2212 1) / 4', 'symmetric form with constant coordinates');
/* properties: swapping endpoints, translation, scaling, and the unified workflow (missing endpoint then analyze gives the same midpoint) */
let seed = 3; const rnd = (m) => { seed = (seed * 48271) % 2147483647; return seed % m; };
for (let i = 0; i < 300; i++) {
  const dim = 2 + (i % 2), a = Array.from({ length: dim }, () => String(rnd(401) - 200)), b = Array.from({ length: dim }, () => String(rnd(401) - 200)), base = C('analyze', dim, a, b, 6), sw = C('analyze', dim, b, a, 6), ms = C('missing', dim, base.mid.map(String), a, 6);
  eq(sw.raw.mid.join(), base.raw.mid.join(), 'midpoint is symmetric'); eq(sw.raw.q, base.raw.q, 'distance is symmetric'); eq(ms.raw.p2.join(), base.raw.p2.join(), 'Q = 2M \u2212 P recovers the other endpoint'); eq(ms.verifyOk && base.verifyOk && sw.verifyOk, true, 'checks hold');
  if (!base.same && dim === 2) near(ang(base.dir.deg, sw.dir.deg + 180), 0, 1e-9, 'swapping the endpoints reverses the direction');
}
console.log(fail ? fail + ' FAILED of ' + n : 'dircoord: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
