/* Tests for tools/pyspace_engine.js (Right Triangle & Engineering Geometry Calculator, Mode 05, 3D Space Diagonal Calculator) against tests/pyspace_vectors.json
   (independent: gen_pyspace_vectors.py, exact Q(sqrt m) arithmetic with Fractions, sympy factorint, mpmath at 220 digits). */
const P = require('../tools/pyspace_engine.js'), V = require('./pyspace_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.verify, r.title, r.dims, r.faceDiagonals, r.angles, r.otherUnits, r.warnings, r.notes]));
/* a decimal that rounds to zero at the chosen places is shown with more digits, never as 0; it must equal the true value */
function dec(got, want, truth, m) { if (/[1-9]/.test(want) || !(truth > 0)) eq(got, want, m); else { const g = Number(String(got).replace('\u2212', '-')); eq(/[1-9]/.test(got) && Math.abs(g - truth) <= 1e-8 * truth, true, 'tiny value ' + m + ' got ' + got); } }
V.solve.forEach((c, i) => {
  const r = P.solve(c.in), tag = '[#' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  ['L', 'W', 'H', 'D'].forEach((k) => { eq(r.dims[k].exact, c.dims[k][0], 'exact ' + k + ' ' + tag); dec(r.dims[k].decimal, c.dims[k][1], c.dims[k][2], 'decimal ' + k + ' ' + tag); });
  ['LW', 'LH', 'WH'].forEach((k) => { eq(r.faceDiagonals[k].exact, c.faces[k][0], 'face diagonal ' + k + ' exact ' + tag); dec(r.faceDiagonals[k].decimal, c.faces[k][1], c.faces[k][2], 'face diagonal ' + k + ' decimal ' + tag); });
  [['volume', r.volume], ['surface', r.surface], ['sphere', r.sphereRadius]].forEach(([k, g]) => { eq(g.exact, c.props[k][0], k + ' exact ' + tag); eq(g.decimal, c.props[k][1], k + ' decimal ' + tag); });
  [['edgeL', r.angles.edgeL, c.edge.L], ['edgeW', r.angles.edgeW, c.edge.W], ['edgeH', r.angles.edgeH, c.edge.H], ['faceLW', r.angles.faceLW, c.face.H], ['faceLH', r.angles.faceLH, c.face.W], ['faceWH', r.angles.faceWH, c.face.L]].forEach(([k, g, x]) => {
    eq(g.exact, x.exact, k + ' exact flag ' + tag); eq(g.deg, x.deg, k + ' degrees ' + tag); eq(g.rad, x.rad, k + ' radians ' + tag); eq(g.dms, x.dms, k + ' dms ' + tag); });
  eq(r.found, c.found, 'found ' + tag); eq(r.given.slice().sort().join(''), c.given.slice().sort().join(''), 'given values ' + tag);
  eq(r.otherUnits.map((o) => o.unit).join(','), 'mm,cm,m,in,ft', 'other units ' + tag);
  r.otherUnits.forEach((o) => { eq(o.exact, c.others[o.unit][0], 'diagonal in ' + o.unit + ' exact ' + tag); dec(o.decimal, c.others[o.unit][1], c.others[o.unit][2], 'diagonal in ' + o.unit + ' decimal ' + tag); });
  eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.length >= 7 && r.verify.every((x) => x[1] === true), true, 'every check passed ' + tag);
  eq(Array.isArray(r.steps) && r.steps.length >= 9 && r.steps.every((s) => typeof s === 'string' && s.length > 6), true, 'working ' + tag); eq(clean(r), true, 'no undefined or NaN text ' + tag);
  eq(Math.abs(r.geom.L ** 2 + r.geom.W ** 2 + r.geom.H ** 2 - 1) < 1e-9, true, 'direction cosines of the diagram add to 1 ' + tag);
});
V.fixed.forEach(([i, k, d]) => { const r = P.solve(i); eq(r.ok, true, 'accepted ' + JSON.stringify(i)); if (r.ok) eq(r.dims[k].exact, d, 'CEO case ' + JSON.stringify(i)); });
// 3D distance between opposite corners, cube and special angles
const cube = P.solve({ L: '1', W: '1', H: '1' }); eq(cube.dims.D.exact, '\u221a3', 'cube diagonal'); eq(cube.angles.edgeL.deg, '54.7356', 'cube diagonal with an edge'); eq(cube.angles.faceLW.deg, '35.2644', 'cube diagonal with a face');
const sp = P.solve({ L: '1', W: '1', D: '2' }); eq(sp.dims.H.exact, '\u221a2', 'missing height sqrt2'); eq(sp.angles.edgeH.deg + '/' + sp.angles.edgeL.deg, '45/60', 'exact 45 and 60'); eq(sp.angles.faceLW.deg, '45', 'exact face angle'); eq(sp.angles.edgeH.rad, '\u03c0/4 \u2248 0.7854', 'exact pi/4');
eq(P.solve({ L: '3', W: '4', H: '12' }).dims.D.exact, '13', '3-4-12-13'); eq(P.solve({ L: '3', W: '400', H: '1200', uW: 'cm', uH: 'cm' }).dims.D.exact, '13', 'mixed units');
eq(P.solve({ L: '1', W: '2', H: '2' }).volume.exact, '4', 'volume'); eq(P.solve({ L: '1', W: '2', H: '2' }).surface.exact, '16', 'surface area 2(LW+LH+WH)');
const imp = P.solve({ L: '2', W: '3', D: '3' }); eq(imp.ok === false && imp.impossible === true && /longer than the face diagonal/.test(imp.error), true, 'impossible box refused with a clear message');
const eqf = P.solve({ L: '2', H: '2', D: '2' }); eq(eqf.ok === false && eqf.impossible === true, true, 'D not longer than the face diagonal refused');
eq(P.solve({ L: '3', W: '4', H: '12', D: '13' }).tooMany, true, 'four values refused');
V.bad.forEach((i) => { const r = P.solve(i); eq(r.ok, false, 'must refuse ' + JSON.stringify(i)); eq(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, true, 'message ' + JSON.stringify(i)); });
V.empty.forEach((i) => { const r = P.solve(i); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 10, true, 'blank or partial gives a hint ' + JSON.stringify(i)); });
eq(P.EXAMPLES.every((e) => { const r = P.solve(e); return r.ok && r.verifyOk; }), true, 'every quick example solves and verifies');
console.log('pyspace_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
