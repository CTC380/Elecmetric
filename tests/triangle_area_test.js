/* Tests for solveArea, areaUnits and lenUnits in tools/triangle_engine.js (Triangle Calculator, Mode 03 Triangle Area & Perimeter) against tests/triangle_area_vectors.json
   (independent: gen_triangle_area_vectors.py uses 50-digit Heron, cross products, sine formulas and the exact unit definitions), the CEO decision note, validation,
   exact radical results and the built page calculators/triangle-area-perimeter-calculator/index.html. */
const T = require('../tools/triangle_engine.js'), V = require('./triangle_area_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, m, rel) => { n++; rel = rel || 5e-9; if (!(Math.abs(a - b) <= rel * Math.abs(b) + 1e-300)) bad(m + ': got ' + a + ', expected ' + b); };
V.rows.forEach((e, ix) => {
  const tag = '[' + e.method + ' #' + ix + ' ' + JSON.stringify(e.inp) + ' ' + e.unit + ' ' + e.len + ']';
  const r = T.solveArea(Object.assign({ method: e.method, angleUnit: e.unit }, e.inp));
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  near(r.area, e.area, 'area ' + tag);
  if (e.perimeter == null) { eq(r.perimeter, null, 'no perimeter ' + tag); } else { near(r.perimeter, e.perimeter, 'perimeter ' + tag); near(r.semi, e.semi, 'semiperimeter ' + tag); }
  if (e.ha != null) { near(r.tri.ha, e.ha, 'ha ' + tag); near(r.tri.hb, e.hb, 'hb ' + tag); near(r.tri.hc, e.hc, 'hc ' + tag); }
  const au = T.areaUnits(r.area, e.len); Object.keys(e.areaU).forEach((k) => { const g = au.filter((x) => x[0] === k)[0]; ok(!!g, 'unit ' + k + ' exists'); if (g) near(g[1], e.areaU[k], 'area in ' + k + ' ' + tag); });
  if (e.lenU) { const lu = T.lenUnits(r.perimeter, e.len); Object.keys(e.lenU).forEach((k) => { const g = lu.filter((x) => x[0] === k)[0]; ok(!!g, 'unit ' + k); if (g) near(g[1], e.lenU[k], 'perimeter in ' + k + ' ' + tag); }); }
  if (r.check.length) { const vals = r.check.map((c) => c[1]), mid = vals[0]; ok(vals.every((v) => Math.abs(v - mid) <= 1e-6 * mid), 'the area routes agree ' + tag + ' ' + vals.join(',')); }
});
const S = (o) => T.solveArea(o);
// ---- the CEO note ----
let r = S({ method: 'bh', b: 6, h: 4 }); eq(r.area, 12, 'half base height'); eq(r.exact.area, '12', 'exact 12'); ok(/perimeter needs/.test(r.notes[0]), 'perimeter note');
r = S({ method: 'bh', b: 5, h: 3 }); eq(r.exact.area, '15/2', 'exact 15/2');
r = S({ method: 'sss', a: 3, b: 4, c: 5 }); near(r.area, 6, '3-4-5 area'); eq(r.perimeter, 12, 'perimeter 12'); eq(r.semi, 6, 'semiperimeter 6'); eq(r.exact.area, '6', 'exact 6');
r = S({ method: 'sss', a: 5, b: 6, c: 7 }); near(r.area, 14.696938456699069, 'Heron 5-6-7'); eq(r.exact.area, '6\u221a6', 'exact 6 sqrt 6'); eq(r.semi, 9, 'semi 9');
r = S({ method: 'sss', a: 7, b: 8, c: 9 }); eq(r.exact.area, '12\u221a5', 'exact 12 sqrt 5');
r = S({ method: 'sas', a: 7, b: 9, C: 60, angleUnit: 'deg' }); near(r.area, 63 * Math.sqrt(3) / 4, 'SAS 7 9 60'); eq(r.exact.area, '(63\u221a3)/4', 'exact 63 sqrt 3 / 4'); near(r.perimeter, 16 + Math.sqrt(67), 'SAS perimeter');
r = S({ method: 'sas', a: 3, b: 4, C: 90, angleUnit: 'deg' }); eq(r.exact.area, '6', 'SAS 90 exact 6'); r = S({ method: 'sas', a: 2, b: 2, C: 45, angleUnit: 'deg' }); eq(r.exact.area, '\u221a2', 'SAS 45 exact sqrt 2'); r = S({ method: 'sas', a: 10, b: 10, C: 150, angleUnit: 'deg' }); eq(r.exact.area, '25', 'SAS 150 exact 25'); eq(S({ method: 'sas', a: 7, b: 9, C: 61, angleUnit: 'deg' }).exact.area, null, 'no exact for 61 deg');
r = S({ method: 'sas', a: 7, b: 9, C: Math.PI / 3, angleUnit: 'rad' }); near(r.area, 63 * Math.sqrt(3) / 4, 'SAS in radians'); eq(r.exact.area, '(63\u221a3)/4', 'exact in radians');
r = S({ method: 'angles', A: 50, B: 60, side: 'c', value: 10, angleUnit: 'deg' }); eq(r.kind, 'ASA', 'ASA'); r = S({ method: 'angles', A: 50, B: 60, side: 'a', value: 10, angleUnit: 'deg' }); eq(r.kind, 'AAS', 'AAS'); near(r.area, 100 * Math.sin(60 * T.DEG) * Math.sin(70 * T.DEG) / (2 * Math.sin(50 * T.DEG)), 'AAS area a^2 sinB sinC / 2 sinA');
r = S({ method: 'coords', x1: 0, y1: 0, x2: 4, y2: 0, x3: 0, y3: 3 }); near(r.area, 6, 'coordinates 3-4-5'); eq(r.exact.area, '6', 'exact shoelace 6'); near(r.perimeter, 12, 'coordinate perimeter'); eq(r.ccw, true, 'counter-clockwise');
r = S({ method: 'coords', x1: 0, y1: 0, x2: 0, y2: 3, x3: 4, y3: 0 }); eq(r.ccw, false, 'clockwise'); near(r.area, 6, 'clockwise area is positive');
r = S({ method: 'coords', x1: 0.5, y1: 0.25, x2: 3.5, y2: 1.25, x3: 1.5, y3: 4.75 }); ok(r.exact.area && /^\d+(\/\d+)?$/.test(r.exact.area), 'exact rational from decimals: ' + r.exact.area); near(eval(r.exact.area.replace('/', '/')), r.area, 'exact equals decimal', 1e-12);
r = S({ method: 'coords', x1: 1e6, y1: 1e6, x2: 1e6 + 3, y2: 1e6, x3: 1e6, y3: 1e6 + 4 }); near(r.area, 6, 'large offset keeps the area', 1e-9);
r = S({ method: 'eq', s: 10 }); near(r.area, 25 * Math.sqrt(3), 'equilateral'); eq(r.exact.area, '25\u221a3', 'exact 25 sqrt 3'); eq(r.perimeter, 30, 'perimeter 30'); eq(T.exactEqHeight(10), '5\u221a3', 'exact equilateral height');
// ---- units ----
let u = T.areaUnits(1, 'm'); const g = (k) => u.filter((x) => x[0] === k)[0][1]; near(g('cm\u00b2'), 1e4, '1 m2 in cm2'); near(g('ft\u00b2'), 10.763910416709722, '1 m2 in ft2'); near(g('hectare'), 1e-4, '1 m2 in hectares'); near(g('acre'), 1 / 4046.8564224, '1 m2 in acres');
u = T.areaUnits(1, 'ft'); near(g('in\u00b2'), 144, '1 ft2 in in2'); near(g('yd\u00b2'), 1 / 9, '1 ft2 in yd2'); u = T.areaUnits(1, 'km'); near(g('hectare'), 100, '1 km2 = 100 hectares'); near(g('acre'), 247.10538146716535, '1 km2 in acres');
let l = T.lenUnits(1, 'ft'); const gl = (k) => l.filter((x) => x[0] === k)[0][1]; near(gl('in'), 12, '1 ft in inches'); near(gl('cm'), 30.48, '1 ft in cm'); near(gl('yd'), 1 / 3, '1 ft in yards'); l = T.lenUnits(1, 'yd'); near(gl('ft'), 3, '1 yd in feet'); near(gl('m'), 0.9144, '1 yd in m');
// ---- validation ----
const refuse = (o, re, m) => { const x = S(o); eq(x.ok, false, 'refused: ' + m); ok(re.test(x.error || ''), 'message for ' + m + ': ' + x.error); };
refuse({ method: 'bh', b: -1, h: 4 }, /greater than zero/, 'negative base'); refuse({ method: 'bh', b: 5, h: 0 }, /greater than zero/, 'zero height'); refuse({ method: 'bh', b: 5 }, /required/, 'missing height'); refuse({ method: 'bh', b: 1e61, h: 1 }, /supported range/, 'huge base');
refuse({ method: 'sss', a: 1, b: 2, c: 3 }, /Not a triangle|Degenerate/, '1 2 3'); refuse({ method: 'sss', a: 1, b: 2 }, /required/, 'missing side'); refuse({ method: 'sas', a: 3, b: 4, C: 180, angleUnit: 'deg' }, /less than 180/, 'angle 180'); refuse({ method: 'sas', a: 3, b: 4, C: 0, angleUnit: 'deg' }, /greater than zero/, 'angle 0'); refuse({ method: 'sas', a: 3, b: 4 }, /Angle C is required/, 'missing angle');
refuse({ method: 'angles', A: 100, B: 80, side: 'c', value: 5, angleUnit: 'deg' }, /less than 180/, 'angles total 180'); refuse({ method: 'angles', A: 40, B: 50, value: 5, angleUnit: 'deg' }, /Say which side/, 'no side chosen'); refuse({ method: 'angles', A: 40, side: 'a', value: 5, angleUnit: 'deg' }, /Both angles/, 'one angle');
refuse({ method: 'coords', x1: 0, y1: 0, x2: 1, y2: 1, x3: 2, y3: 2 }, /straight line/, 'collinear'); refuse({ method: 'coords', x1: 1, y1: 1, x2: 1, y2: 1, x3: 2, y3: 5 }, /same/, 'duplicate point'); refuse({ method: 'coords', x1: 0, y1: 0, x2: 1, y2: 0 }, /all six/, 'missing coordinate'); refuse({ method: 'coords', x1: 0, y1: 0, x2: 1, y2: 0, x3: 'x', y3: 1 }, /finite/, 'bad coordinate');
refuse({ method: 'eq', s: 0 }, /greater than zero/, 'zero side'); refuse({ method: 'zzz' }, /Unknown method/, 'unknown method');
// extreme shapes
r = S({ method: 'sss', a: 1, b: 1, c: 1e-8 }); near(r.area, 0.5e-8 * Math.sqrt(1 - 0.25e-16), 'needle area', 1e-12); r = S({ method: 'sss', a: 1e55, b: 1e55, c: 1e55 }); ok(isFinite(r.area) && r.area > 0, 'huge equilateral area finite');
r = S({ method: 'coords', x1: 0, y1: 0, x2: 1e-6, y2: 0, x3: 0, y3: 1e-6 }); near(r.area, 5e-13, 'tiny triangle from points', 1e-9);
const page = path.join(__dirname, '..', 'calculators', 'triangle-area-perimeter-calculator', 'index.html');
if (fs.existsSync(page)) { const h = fs.readFileSync(page, 'utf8');
  ok(/<h1>Triangle Area &amp; Perimeter Calculator<\/h1>|<h1>Triangle Area and Perimeter Calculator<\/h1>/.test(h) && (h.match(/<h1/g) || []).length === 1, 'one h1'); ok(/Content-Security-Policy/.test(h), 'CSP kept');
  ok(h.indexOf(fs.readFileSync(path.join(__dirname, '..', 'tools', 'triangle_engine.js'), 'utf8').slice(0, 200)) > 0, 'engine inlined unchanged');
  ok(!/https?:\/\/(?!www\.googletagmanager|www\.google-analytics|www\.w3\.org|region1|analytics\.google|translate\.google\.com|translate\.googleapis\.com|translate-pa\.googleapis\.com|www\.gstatic\.com)/.test(h.replace(/<a [^>]*href="https?:[^"]*"/g, '')), 'no remote resources'); }
console.log((fail ? 'FAILED ' + fail + ' of ' : 'ok: ') + n + ' triangle-area checks'); process.exit(fail ? 1 : 0);
