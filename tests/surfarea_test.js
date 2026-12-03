/* Tests for SURF (Surface Area Calculator, Mode 01) against tests/surfarea_vectors.json (independent: gen_surfarea_vectors.py, mpmath), the Surface Area CEO decision's
   own test table, mathematical laws, the wireframe proportions and the built page. */
const S = require('../tools/surfarea_engine.js'), V = require('./surfarea_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const near = (a, b, tol, m) => { n++; const d = Math.abs(a - b) / Math.max(Math.abs(b), 1e-300); if (!(d <= tol)) bad(m + ': got ' + a + ', expected ' + b + ' (relative difference ' + d.toExponential(2) + ')'); };
const C = (id, v, o) => S.compute(id, v, o || { unit: 'cm' });

/* 1. independent vectors */
for (const c of V.cases) {
  const r = S.compute(c.shape, c.values, { unit: c.unit, units: c.units, outUnit: c.outUnit, options: c.options });
  const tag = c.shape + ' ' + JSON.stringify(c.values) + ' ' + JSON.stringify(c.options) + ' ' + c.outUnit;
  if (!r.ok) { bad('refused: ' + tag + ' -> ' + r.error); continue; }
  const tol = c.shape === 'ellipsoid' && c.options.method !== 'thomsen' ? 2e-9 : 1e-11;
  for (const k of Object.keys(c.expect)) { ok(r.values[k] !== undefined, 'missing ' + k + ' for ' + tag); if (r.values[k] !== undefined) near(r.values[k], Number(c.expect[k]), tol, k + ' ' + tag); }
  /* no row the vector did not ask about except the aliases of one surface */
  if (Object.keys(c.expect).length > 1) { const keys = Object.keys(r.values).filter((k) => k !== 'faces' && !(k in c.expect)); ok(keys.length === 0, 'unexpected quantity ' + keys.join() + ' for ' + tag); } /* a quantity the vector does not list would be one the solid should not show */
}
for (const c of V.invalid) { const r = S.compute(c.shape, c.values, { unit: 'cm', options: c.options }); ok(r.ok === false && typeof r.error === 'string' && r.error.length > 10, 'invalid input accepted: ' + c.shape + ' ' + JSON.stringify(c.values)); }

/* 2. the CEO decision's own table (section 13) */
const T = [['cube', { a: 4 }, 96], ['rectangular-prism', { l: 3, w: 4, h: 5 }, 94], ['sphere', { r: 5 }, 100 * Math.PI], ['cylinder', { r: 3, h: 10 }, 78 * Math.PI], ['cone', { r: 3, h: 4 }, 24 * Math.PI], ['hemisphere', { r: 5 }, 75 * Math.PI],
  ['square-pyramid', { a: 4, h: 3 }, 16 + 8 * Math.sqrt(13)], ['capsule', { r: 1, h: 4 }, 12 * Math.PI], ['spherical-cap', { R: 5, h: 2 }, 36 * Math.PI]];
T.forEach(([id, v, e]) => near(C(id, v).total, e, 1e-13, 'CEO table ' + id));
near(C('cylinder', { r: 3, h: 10 }).values.curved, 60 * Math.PI, 1e-13, 'same cylinder, curved only'); near(C('cylinder', { r: 3, h: 10 }).values.base, 18 * Math.PI, 1e-13, 'both bases of the cylinder');
near(C('cylinder', { r: 3, h: 10 }).values.total - C('cylinder', { r: 3, h: 10 }).values.base / 2, 69 * Math.PI, 1e-13, 'same cylinder, one base');
near(C('hemisphere', { r: 5 }).values.curved, 50 * Math.PI, 1e-13, 'hemisphere, curved only');
['-1', '0', 'x'].forEach((x) => ok(!C('sphere', { r: x }).ok, 'refuses radius ' + x));

/* 3. laws that hold for every solid */
const sample = {}; S.SHAPES.forEach((s) => { const d = {}; s.inputs.forEach((i, k) => { d[i.k] = i.kind === 'int' ? 5 : 3 + k * 0.7; });
  if (s.id === 'torus') Object.assign(d, { R: 4, r: 1.5 }); if (s.id === 'hollow-cylinder') Object.assign(d, { R: 5, r: 3.5, L: 12 }); if (s.id === 'triangular-pyramid') Object.assign(d, { AB: 4, AC: 5, AD: 6, BC: 5.5, BD: 6.5, CD: 7 }); if (s.id === 'triangular-prism') Object.assign(d, { a: 3, b: 4, c: 5, L: 2 }); if (s.id === 'spherical-cap') Object.assign(d, { R: 5, h: 2 }); sample[s.id] = d; });
ok(S.SHAPES.length >= 20, 'at least 20 solids (' + S.SHAPES.length + ')');
for (const s of S.SHAPES) {
  const r = C(s.id, sample[s.id]); ok(r.ok, 'sample ' + s.id + ': ' + r.error); if (!r.ok) continue;
  const sum = r.parts.reduce((a, p) => a + p.area, 0); near(sum, r.total, 1e-12, 'parts add to the total ' + s.id);
  if (r.values.lateral !== undefined && r.values.base !== undefined) near(r.values.lateral + r.values.base, r.total, 1e-12, 'lateral + base = total ' + s.id);
  if (r.values.external !== undefined) near(r.values.external + r.values.internal + r.values.ends, r.total, 1e-12, 'external + internal + ends = total ' + s.id);
  r.rows.forEach((row) => ok(row[2] > 0 && isFinite(row[2]), 'no zero or non-finite row ' + row[0] + ' ' + s.id));
  /* scale law: every length x k gives every area x k^2 */
  const d2 = {}; Object.keys(sample[s.id]).forEach((k) => { d2[k] = (s.inputs.filter((i) => i.k === k)[0] || {}).kind === 'int' ? sample[s.id][k] : sample[s.id][k] * 3; });
  const r2 = C(s.id, d2); if (r2.ok) near(r2.total, r.total * 9, 1e-11, 'scale law ' + s.id);
  /* unit law: the same solid in metres or in centimetres */
  const dm = {}, dc = {}; Object.keys(sample[s.id]).forEach((k) => { const isInt = (s.inputs.filter((i) => i.k === k)[0] || {}).kind === 'int'; dm[k] = sample[s.id][k]; dc[k] = isInt ? sample[s.id][k] : sample[s.id][k] * 100; });
  const rm = C(s.id, dm, { unit: 'm', outUnit: 'm2' }), rc = C(s.id, dc, { unit: 'cm', outUnit: 'm2' }); near(rm.total, rc.total, 1e-11, 'unit law ' + s.id);
  /* wireframe: right proportions, finite, every edge joins two vertices */
  const m = S.mesh(s.id, r); ok(m.v.length >= 4 && m.e.length >= 6 && m.v.every((p) => p.every(isFinite)) && m.e.every((e) => e[0] >= 0 && e[1] < m.v.length), 'mesh ' + s.id);
}
const bb = (id, v, o) => { const r = C(id, v, o), m = S.mesh(id, r); return m.size.map((x) => x); };
let sz = bb('rectangular-prism', { l: 3, w: 4, h: 5 }); near(sz[0], 3, 1e-12, 'cuboid mesh length'); near(sz[1], 5, 1e-12, 'cuboid mesh height'); near(sz[2], 4, 1e-12, 'cuboid mesh width');
sz = bb('cylinder', { r: 3, h: 10 }); near(sz[1], 10, 1e-12, 'cylinder mesh height'); near(sz[0], 6, 1e-12, 'cylinder mesh diameter');
sz = bb('cone', { r: 3, h: 4 }); near(sz[1], 4, 1e-12, 'cone mesh height'); sz = bb('square-pyramid', { a: 4, h: 3 }); near(sz[1], 3, 1e-12, 'pyramid mesh height'); near(sz[0], 4, 1e-12, 'pyramid mesh base');
sz = bb('capsule', { r: 1, h: 4 }); near(sz[1], 6, 1e-12, 'capsule mesh overall length'); sz = bb('torus', { R: 3, r: 1 }); near(sz[0], 8, 1e-12, 'torus mesh outer diameter'); near(sz[1], 2, 1e-12, 'torus mesh tube diameter');
sz = bb('ellipsoid', { a: 4, b: 3, c: 2 }); near(sz[0], 8, 1e-12, 'ellipsoid mesh a'); sz = bb('regular-octahedron', { a: 2 }); near(sz[0], 2 * Math.SQRT2, 1e-12, 'octahedron mesh');
{ const r = C('triangular-pyramid', { AB: 3, AC: 3, AD: 3, BC: 3, BD: 3, CD: 3 }), m = S.mesh('triangular-pyramid', r); let e = 0; m.e.forEach(([i, j]) => { const d = Math.hypot(...m.v[i].map((x, k) => x - m.v[j][k])); e = Math.max(e, Math.abs(d - 3)); }); ok(e < 1e-12, 'tetrahedron mesh keeps the six edge lengths'); }
{ const r = C('triangular-pyramid', { AB: 4, AC: 5, AD: 6, BC: 5.5, BD: 6.5, CD: 7 }), m = S.mesh('triangular-pyramid', r), want = [4, 5, 6, 5.5, 6.5, 7]; m.e.forEach(([i, j], k) => { const d = Math.hypot(...m.v[i].map((x, q) => x - m.v[j][q])); near(d, want[k], 1e-12, 'irregular tetrahedron edge ' + k); }); }

/* 4. specific behaviour */
near(C('ellipsoid', { a: 3, b: 3, c: 3 }).total, 4 * Math.PI * 9, 1e-13, 'ellipsoid with equal axes is a sphere');
{ const e = C('ellipsoid', { a: 3, b: 2, c: 1 }).compare; near(e[1][1], e[0][1], 1e-12, 'numerical integration agrees with the exact method'); ok(Math.abs(e[2][2]) < 0.0107, 'Thomsen within its stated 1.06%'); ok(C('ellipsoid', { a: 3, b: 2, c: 1 }, { unit: 'cm', options: { method: 'thomsen' } }).approximate === true, 'Thomsen flagged approximate'); }
ok(C('ellipsoid', { a: 5, b: 2, c: 1 }, { unit: 'cm', options: { method: 'bogus' } }).options.method === 'exact', 'unknown option value falls back to the default');
{ const r = C('cone', { r: 3, h: 4 }); near(r.derived[0][1], 5, 1e-14, 'cone slant height'); const t = C('cone', { r: 3, s: 5 }, { unit: 'cm', options: { hmode: 'slant' } }); near(t.total, r.total, 1e-13, 'cone by slant = cone by height'); near(t.derived[1][1], 4, 1e-13, 'cone height from slant'); }
{ const a = C('spherical-cap', { R: 5, h: 2 }), b = C('spherical-cap', { a: Math.sqrt(16), h: 2 }, { unit: 'cm', options: { capmode: 'ah' } }), c = C('spherical-cap', { a: 4, R: 5 }, { unit: 'cm', options: { capmode: 'aR' } }); near(b.total, a.total, 1e-12, 'cap from (a, h)'); near(c.total, a.total, 1e-12, 'cap from (a, R), smaller'); const d = C('spherical-cap', { a: 4, R: 5 }, { unit: 'cm', options: { capmode: 'aR', capsize: 'major' } }); near(d.derived[1][1], 8, 1e-12, 'larger cap height'); near(d.values.lateral + C('spherical-cap', { R: 5, h: 2 }).values.lateral, 4 * Math.PI * 25, 1e-12, 'two caps make a sphere'); }
near(C('rectangular-prism', { l: 2, w: 2, h: 2 }).total, C('cube', { a: 2 }).total, 1e-14, 'cuboid with equal sides is a cube');
near(C('regular-prism', { n: 4, a: 2, h: 3 }).total, C('rectangular-prism', { l: 2, w: 2, h: 3 }).total, 1e-13, 'square regular prism = cuboid'); near(C('regular-prism', { n: 6, a: 2, h: 3 }).total, C('hexagonal-prism', { a: 2, h: 3 }).total, 1e-14, 'n = 6 = hexagonal prism');
near(C('regular-pyramid', { n: 4, a: 4, h: 3 }).total, C('square-pyramid', { a: 4, h: 3 }).total, 1e-13, 'n = 4 regular pyramid = square pyramid'); near(C('regular-pyramid', { n: 3, a: 2, h: 5 }).values.base, Math.sqrt(3), 1e-13, 'equilateral base area');
near(C('conical-frustum', { R: 3, r: 3, h: 10 }).total, C('cylinder', { r: 3, h: 10 }).total, 1e-13, 'frustum with equal radii is a cylinder');
near(C('triangular-pyramid', { AB: 2, AC: 2, AD: 2, BC: 2, BD: 2, CD: 2 }).total, C('regular-tetrahedron', { a: 2 }).total, 1e-13, 'six equal edges = regular tetrahedron');
near(C('hollow-cylinder', { R: 5, r: 4, L: 10 }).total, 2 * Math.PI * 5 * 10 + 2 * Math.PI * 4 * 10 + 2 * Math.PI * 9, 1e-13, 'hollow cylinder worked case');
ok(S.compute('cube', { a: 2 }, { unit: 'cm', outUnit: 'm2' }).total === S.compute('cube', { a: 2 }, { unit: 'cm', outUnit: 'm2' }).total && Math.abs(S.compute('cube', { a: 2 }, { unit: 'cm', outUnit: 'm2' }).total - 0.0024) < 1e-17, 'output unit conversion');
near(S.compute('cube', { a: 1 }, { unit: 'm', outUnit: 'ft2' }).total, 6 * 10.7639104167, 1e-9, 'm2 to ft2'); near(S.compute('cube', { a: 1 }, { unit: 'm', outUnit: 'in2' }).total, 6 * 1550.0031, 1e-8, 'm2 to in2'); near(S.compute('cube', { a: 1 }, { unit: 'm', outUnit: 'yd2' }).total, 6 * 1.19599, 1e-5, 'm2 to yd2');
near(S.compute('cube', { a: 100 }, { unit: 'm', outUnit: 'ha' }).total, 6, 1e-14, 'hectare'); near(S.compute('cube', { a: 63.6149 }, { unit: 'm', outUnit: 'acre' }).total, 6 * 63.6149 * 63.6149 / 4046.8564224, 1e-12, 'acre');
ok(/greater than 0/.test(C('cube', { a: -1 }).error) && /number/.test(C('cube', { a: 'x' }).error) && /required/.test(C('cube', {}).error), 'error wording');
ok(/Face BCD|triangle/.test(C('triangular-pyramid', { AB: 1, AC: 1, AD: 1, BC: 1, BD: 1, CD: 5 }).error), 'impossible tetrahedron message'); ok(/solid/.test(C('triangular-pyramid', { AB: 1, AC: 1.4142135623731, AD: 1, BC: 1, BD: 1.4142135623731, CD: 1 }).error + ''), 'flat tetrahedron message');
ok(C('triangular-pyramid', { AB: 3, AC: 4, AD: 5, BC: 5, BD: 5, CD: 3 }).ok, 'a valid irregular tetrahedron is accepted');
ok(S.fixed(0.00025, 4) === '0.00025000', 'small result keeps its digits (' + S.fixed(0.00025, 4) + ')'); ok(S.fixed(245.04422698, 4) === '245.0442', 'fixed 4 places'); ok(S.fixed(1234567.891, 2) === '1,234,567.89', 'thousands separator');
ok(C('sphere', { r: 5 }).pi === 100 && C('cylinder', { r: 3, h: 10 }).pi === 78 && C('capsule', { r: 1, h: 4 }).pi === 12, 'pi coefficients'); ok(C('cone', { r: 3, h: 4 }).pi === null, 'no pi form where a root is involved');
ok(C('cylinder', { r: 3, h: 10 }, { unit: 'cm', outUnit: 'm2' }).pi === null, 'pi form only in the working unit');

/* 5. the built page */
const hp = path.join(__dirname, '..', 'calculators', 'surface-area-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['sa-search', 'sa-shapes', 'sa-fields', 'sa-opts', 'sa-out', 'sa-err', 'sa-outunit', 'sa-dec', 'sa-steps', 'sa-viz'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN'); ok(/aria-current="page">Mode 01 · Universal 3D Surface Area/.test(html) && /Mode 02 · Total, Lateral &amp; Curved Surface Area/.test(html), 'mode strip');
  ok(require('./approved_remote.js').stripChrome(html).indexOf('localStorage') < 0 && /window\.SURF|root\.SURF/.test(html), 'nothing stored, engine inlined'); ok(S.SHAPES.every((s) => txt.indexOf(s.name) >= 0), 'every solid is named on the page');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
  ok(/id="related"/.test(html), 'related section');
}
console.log('surface area engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
