/* Extended tests for circle-engine.js (Modes 02-08) against tests/vectors.json (independent: gen-vectors.py, mpmath at 40 digits;
   the segment area reference is a numerical integral of the circle) plus structural checks of the seven pages. Run: node tests/extended-test.js */
const fs = require('fs'), path = require('path');
const C = require('./circle-engine.js'), V = require('./vectors.json');
let n = 0, fails = 0; const shown = {};
const bad = (g, m) => { fails++; shown[g] = (shown[g] || 0) + 1; if (shown[g] <= (+process.env.SHOW || 6)) console.log('FAIL [' + g + '] ' + m); };
const near = (g, a, b, tol, m) => { n++; const sc = Math.max(Math.abs(b), 1e-300); if (!(Math.abs(a - b) <= tol * sc + 1e-300)) bad(g, m + ': got ' + a + ', expected ' + b); };
const nearAbs = (g, a, b, tol, m) => { n++; if (!(Math.abs(a - b) <= tol)) bad(g, m + ': got ' + a + ', expected ' + b); };
const ok = (g, c, m) => { n++; if (!c) bad(g, m); };
const TOL = 1e-9;

for (const v of V.arc) for (const [k, [x, y]] of Object.entries(v.in)) {
  const t = 'arc ' + k + ' r=' + v.r + ' ' + v.deg + 'deg', r = C.arcSector(k, x, y, 'deg');
  if (r.error) { bad('arc', t + ' rejected: ' + r.error); continue; }
  near('arc', r.r, v.r, TOL, 'radius ' + t); near('arc', r.deg, v.deg, TOL, 'angle ' + t); near('arc', r.L, v.L, TOL, 'arc length ' + t);
  near('arc', r.A, v.A, TOL, 'sector area ' + t); near('arc', r.chord, v.chord, 1e-8, 'chord ' + t); near('arc', r.P, v.P, TOL, 'perimeter ' + t);
}
for (const v of V.seg) for (const [k, [x, y]] of Object.entries(v.in)) {
  const t = 'seg ' + k + ' r=' + v.r + ' ' + v.deg + 'deg', r = C.segment(k, x, y, 'deg', 'minor');
  if (r.error) { bad('seg', t + ' rejected: ' + r.error); continue; }
  const tol = (k === 'c_h' || k === 'r_h' || k === 'h_t') ? 1e-6 : 1e-8;   /* sagitta inputs lose digits through acos(1 - h/r) for thin segments */
  near('seg', r.r, v.r, tol, 'radius ' + t); near('seg', r.deg, v.deg, k === 'r_h' || k === 'c_h' || k === 'h_t' ? 1e-5 : 1e-8, 'angle ' + t);
  near('seg', r.A, v.A, tol * 10, 'segment area ' + t); near('seg', r.L, v.L, tol, 'arc length ' + t);
}
for (const v of V.ann) for (const [k, [x, y]] of Object.entries(v.in)) {
  const t = 'ann ' + k + ' R=' + v.R + ' r=' + v.r, r = C.annulus(k, x, y, 'r');
  if (r.error) { bad('ann', t + ' rejected: ' + r.error); continue; }
  const tol = (k === 'R_A' || k === 'r_A' || k === 'w_A') && v.r / v.R > 0.99 ? 1e-6 : 1e-9;
  near('ann', r.R, v.R, tol, 'outer radius ' + t); near('ann', r.r, v.r, tol * 100, 'inner radius ' + t); near('ann', r.A, v.A, tol, 'area ' + t);
  near('ann', r.Co, v.Co, tol, 'outer circumference ' + t); near('ann', r.Ci, v.Ci, tol * 100, 'inner circumference ' + t);
}
for (const v of V.tan) {
  const t = 'tan d=' + v.d + ' r=' + v.r, r = C.tangentSecant(v.cx, v.cy, v.r, v.px, v.py, 0);
  if (r.error) { bad('tan', t + ' rejected: ' + r.error); continue; }
  near('tan', r.t, v.t, 1e-8, 'tangent length ' + t); near('tan', r.betweenTangents, v.between, 1e-8, 'angle between tangents ' + t);
  for (const T of r.T) {
    nearAbs('tan', Math.hypot(T[0] - v.cx, T[1] - v.cy), v.r, 1e-9 * Math.max(1, v.r, v.d), 'contact point on the circle ' + t);
    nearAbs('tan', (T[0] - v.px) * (T[0] - v.cx) + (T[1] - v.py) * (T[1] - v.cy), 0, 1e-8 * v.d * v.d, 'tangent perpendicular to radius ' + t);
  }
}
for (const v of V.bolt) {
  const t = 'bolt n=' + v.n + ' pcd=' + v.pcd + ' a0=' + v.a0 + ' ' + v.dir, r = C.boltCircle({ known: 'pcd', size: v.pcd, n: v.n, a0: v.a0, cx: v.cx, cy: v.cy, dir: v.dir });
  if (r.error) { bad('bolt', t + ' rejected: ' + r.error); continue; }
  ok('bolt', r.holes.length === v.n, 'hole count ' + t);
  r.holes.forEach((h, i) => { const e = 1e-9 * Math.max(1, v.pcd); nearAbs('bolt', h.x, v.holes[i][0], e, 'x of hole ' + (i + 1) + ' ' + t); nearAbs('bolt', h.y, v.holes[i][1], e, 'y of hole ' + (i + 1) + ' ' + t); });
  near('bolt', r.s, v.spacing, 1e-9, 'adjacent spacing ' + t); near('bolt', r.pitch, v.pitch, 1e-12, 'angular pitch ' + t);
  const back = C.boltCircle({ known: 's', size: v.spacing, n: v.n, a0: v.a0, cx: v.cx, cy: v.cy, dir: v.dir });
  if (!back.error) near('bolt', back.pcd, v.pcd, 1e-8, 'PCD recovered from spacing ' + t);
}
/* validation */
const err = (g, r, m) => ok(g, r && typeof r.error === 'string' && r.error.length > 8, m + ' -> ' + JSON.stringify(r).slice(0, 80));
for (const bv of [0, -1, NaN, Infinity, undefined]) { err('val', C.arcSector('r_t', bv, 60, 'deg'), 'arc radius ' + bv); err('val', C.segment('r_t', 5, bv, 'deg'), 'segment angle ' + bv); err('val', C.annulus('R_r', bv, 3, 'r'), 'annulus R ' + bv); err('val', C.tangentSecant(0, 0, bv, 5, 5, 0), 'tangent r ' + bv); }
err('val', C.arcSector('r_t', 5, 361, 'deg'), 'angle above 360'); err('val', C.segment('r_c', 5, 11, 'deg', 'minor'), 'chord longer than diameter'); err('val', C.annulus('R_r', 3, 5, 'r'), 'inner larger than outer'); err('val', C.annulus('R_r', 5, 5, 'r'), 'inner equals outer');
err('val', C.annulus('R_w', 5, 5, 'r'), 'ring width equal to radius'); err('val', C.annulus('R_A', 5, 100, 'r'), 'ring area above the full circle'); err('val', C.boltCircle({ known: 'pcd', size: 100, n: 1, a0: 0, cx: 0, cy: 0, dir: 'ccw' }), 'one hole');
err('val', C.boltCircle({ known: 'pcd', size: 100, n: 4.5, a0: 0, cx: 0, cy: 0, dir: 'ccw' }), 'fractional hole count'); err('val', C.boltCircle({ known: 'pcd', size: 100, n: 1001, a0: 0, cx: 0, cy: 0, dir: 'ccw' }), '1001 holes');
err('val', C.coordinateGeometry.fromCR(0, 0, 0), 'circle radius 0'); err('val', C.coordinateGeometry.through3([0, 0], [1, 1], [2, 2]), 'collinear points'); err('val', C.coordinateGeometry.tanFrom(0, 0, 5, 1, 1), 'point inside for tangents');
ok('val', C.tangentSecant(0, 0, 5, 3, 0, 0).pos === 'inside' && !C.tangentSecant(0, 0, 5, 3, 0, 0).T, 'point inside the circle gives no tangent points'); ok('val', C.tangentSecant(0, 0, 5, 5, 0, 0).pos === 'on', 'point on the circle');
/* Mode 08: every application against independent formulas, rows matched by their label */
for (const c of V.eng) {
  const v = {}; for (const [k, x] of Object.entries(c.v)) if (x !== null) v[k] = x;
  const t = 'eng ' + c.app + ' f=' + v.f + ' rho=' + v.rho + ' ' + JSON.stringify(c.v).slice(0, 90), r = C.engineering(c.app, v);
  if (r.error) { bad('eng', t + ' rejected: ' + r.error); continue; }
  const got = {}; r.rows.forEach((x) => { got[x.l] = x.v; });
  for (const [label, exp] of Object.entries(c.rows)) {
    if (!(label in got)) { bad('eng', t + ' missing row "' + label + '"'); n++; continue; }
    const thin = c.app === 'curved' && (c.v.a < 0.01 || c.v.a > 359 || (c.v.h && c.v.h < 0.01));
    const tol = c.app === 'gasket' && c.v.Di / c.v.Do > 0.99 ? 1e-9 : c.app === 'pipe' && (label === 'Wall thickness' || label === 'Metal (wall) area' || label === 'Wall material volume' || label === 'Mass') && c.v.Di / c.v.Do > 0.9 ? 1e-9 : thin ? 1e-7 : 1e-11;
    const nearZero = Math.abs(exp) < 1e-9 * Math.max(1, ...Object.values(c.rows).map(Math.abs));
    if (nearZero) nearAbs('eng', got[label], exp, 1e-9 * Math.max(1, ...Object.values(c.rows).map(Math.abs)), '"' + label + '" ' + t); else near('eng', got[label], exp, tol, '"' + label + '" ' + t);
  }
  for (const w of c.warn) ok('eng', r.warn.some((x) => x.indexOf(w) === 0), 'warning "' + w + '" ' + t);
  if (!c.warn.length && c.app === 'pipe') ok('eng', r.warn.length === 0, 'no length warning when a length is given ' + t);
}
/* Mode 08 warnings and errors */
{ const w = (a, v, s) => { const r = C.engineering(a, Object.assign({ f: 0.001 }, v)); return r.warn && r.warn.some((x) => x.indexOf(s) >= 0); };
  ok('eng', w('mount', { OD: 100, PCD: 100, hd: 9, n: 6 }, 'off the plate'), 'PCD equal to outer diameter warns'); ok('eng', w('mount', { OD: 100, PCD: 95, hd: 9, n: 6 }, 'break through the plate edge'), 'holes through the edge warn');
  ok('eng', w('mount', { OD: 200, PCD: 100, hd: 60, n: 6 }, 'overlap'), 'overlapping holes warn'); ok('eng', w('mount', { OD: 200, PCD: 100, hd: 30, n: 6, bore: 90 }, 'centre bore'), 'holes into the bore warn');
  ok('eng', w('curved', { sub: 'ra', r: 50, a: 270 }, 'above 180'), 'angle above 180 warns'); ok('eng', w('cable', { sub: 'solid', d: 2 }, 'Real conductors'), 'solid cable note');
  ok('eng', w('cable', { sub: 'strand', n: 7, ds: 1 }, 'metal in the strands'), 'stranded cable note');
  for (const [a, v] of [['plate', { d: 0 }], ['plate', { d: 10, t: -1 }], ['gasket', { Do: 50, Di: 60 }], ['pipe', { Do: 60, Di: 60 }], ['pipe', { Do: 60, Di: 50, L: 0 }], ['cable', { sub: 'strand', n: 2.5, ds: 1 }], ['cable', { sub: 'strand', n: 0, ds: 1 }], ['cable', { sub: 'area', A: -1 }],
    ['cyl', { d: 10, L: 0 }], ['encl', { d: 0, L: 5 }], ['curved', { sub: 'ra', r: 5, a: 361 }], ['curved', { sub: 'ch', c: 0, h: 5 }], ['mount', { OD: 100, PCD: 60, hd: 9, n: 1 }], ['mount', { OD: 100, PCD: 60, hd: 9, n: 1001 }], ['mount', { OD: 100, PCD: 60, hd: 9, n: 6, bore: 120 }], ['mount', { OD: 100, PCD: 60, hd: 9, n: 6, bore: -5 }]])
    err('val', C.engineering(a, Object.assign({ f: 1 }, v)), 'engineering ' + a + ' ' + JSON.stringify(v)); }
/* the exact semicircle and full-circle boundaries */
{ const s = C.arcSector('r_t', 5, 180, 'deg'); ok('edge', s.semi === true, '180 degrees is a semicircle'); near('edge', s.A, 25 * Math.PI / 2, 1e-12, 'semicircle area');
  const f = C.arcSector('r_t', 5, 360, 'deg'); ok('edge', !f.error, '360 degrees accepted'); near('edge', f.A, 25 * Math.PI, 1e-12, 'full circle area'); nearAbs('edge', f.chord, 0, 1e-12, 'full circle chord'); }
/* pages */
const dir = path.join(__dirname, '..', '..', 'calculators'), slugs = ['arc-length-sector-calculator', 'chord-circular-segment-calculator', 'annulus-calculator', 'tangent-secant-calculator', 'circle-equation-calculator', 'pcd-bolt-circle-calculator', 'engineering-circular-geometry-calculator'];
const norm = (s) => s.replace(/\s+/g, ''), lib = norm(fs.readFileSync(path.join(__dirname, 'circle-engine.js'), 'utf8'));
for (const s of slugs) {
  const f = path.join(dir, s, 'index.html'); ok('page', fs.existsSync(f), s + ' exists'); if (!fs.existsSync(f)) continue;
  const h = fs.readFileSync(f, 'utf8'), m = /ENGINE-START[^\n]*\n([\s\S]*?)\n[^\n]*ENGINE-END/.exec(h);
  ok('page', !!m, s + ' engine markers'); if (m) { const b = norm(m[1]); let miss = 0; for (let i = 0; i + 120 <= b.length; i += 120) if (lib.indexOf(b.slice(i, i + 120)) < 0) miss++; ok('page', miss === 0 && b.length > 200, s + ' embedded engine matches circle-engine.js (' + miss + ' differing blocks)'); }
  ok('page', /<title>[^<]{10,}<\/title>/.test(h) && /<h1[ >]/.test(h) && /name="description"/.test(h), s + " title, h1, description");
  for (const o of slugs.concat(['circle-calculator'])) ok('page', h.indexOf('href="../' + o + '/"') > 0, s + ' links to ' + o);
  ok('page', !/<script[^>]+src="(?!https:\/\/www\.googletagmanager)/.test(h.replace(/<script[^>]+id=/g, '')), s + ' no external scripts except the tag loader');
  ok('page', !/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org|www\.googletagmanager|www\.google-analytics|analytics\.google|region1\.google-analytics)/.test(h.replace(/https:\/\/(analytics\.google\.com|region1\.google-analytics\.com)/g, '')), s + ' no outside hosts');
}
console.log(fails ? fails + ' FAILED of ' + n : 'extended-test: all ' + n + ' checks passed'); process.exit(fails ? 1 : 0);
