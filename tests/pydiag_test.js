/* Tests for tools/pydiag_engine.js (Right Triangle & Engineering Geometry Calculator, Mode 04, 2D Diagonal Calculator) against tests/pydiag_vectors.json
   (independent: gen_pydiag_vectors.py, exact Q(sqrt m) arithmetic with Fractions, sympy factorint, mpmath at 220 digits). */
const D = require('../tools/pydiag_engine.js'), V = require('./pydiag_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.verify, r.title, r.dims, r.angles, r.otherUnits, r.warnings, r.notes]));
V.solve.forEach((c, i) => {
  const r = D.solve(c.in), tag = '[#' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  ['L', 'W', 'D'].forEach((k) => { eq(r.dims[k].exact, c.dims[k][0], 'exact ' + k + ' ' + tag); eq(r.dims[k].decimal, c.dims[k][1], 'decimal ' + k + ' ' + tag); });
  eq(r.area.exact, c.props.area[0], 'area exact ' + tag); eq(r.area.decimal, c.props.area[1], 'area decimal ' + tag);
  eq(r.perimeter.exact, c.props.perimeter[0], 'perimeter exact ' + tag); eq(r.perimeter.decimal, c.props.perimeter[1], 'perimeter decimal ' + tag);
  eq(r.circumradius.exact, c.props.circ[0], 'D/2 exact ' + tag); eq(r.circumradius.decimal, c.props.circ[1], 'D/2 decimal ' + tag);
  [['withLength', 'withLength'], ['withWidth', 'withWidth'], ['betweenAcute', 'acute'], ['betweenObtuse', 'obtuse']].forEach(([k, e]) => { const g = r.angles[k], x = c.ang[e]; eq(g.exact, x.exact, e + ' exact flag ' + tag); eq(g.deg, x.deg, e + ' degrees ' + tag); eq(g.rad, x.rad, e + ' radians ' + tag); eq(g.dms, x.dms, e + ' dms ' + tag); });
  eq(r.found, c.found, 'found side ' + tag);
  eq(r.otherUnits.map((o) => o.unit).join(','), 'mm,cm,m,in,ft', 'other units ' + tag);
  r.otherUnits.forEach((o) => {
    eq(o.exact, c.others[o.unit][0], 'diagonal in ' + o.unit + ' exact ' + tag); const want = c.others[o.unit][1];
    if (!/[1-9]/.test(want)) { /* a value that rounds to zero at the chosen places is shown with more digits, never as 0 */ const got = Number(o.decimal.replace('\u2212', '-')), truth = c.others[o.unit][2]; eq(/[1-9]/.test(o.decimal) && Math.abs(got - truth) <= 1e-8 * truth, true, 'tiny diagonal in ' + o.unit + ' ' + tag + ' got ' + o.decimal); }
    else eq(o.decimal, want, 'diagonal in ' + o.unit + ' decimal ' + tag);
  });
  eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.length >= 6 && r.verify.every((x) => x[1] === true), true, 'every check passed ' + tag);
  eq(Array.isArray(r.steps) && r.steps.length >= 8 && r.steps.every((s) => typeof s === 'string' && s.length > 6), true, 'working ' + tag); eq(clean(r), true, 'no undefined or NaN text ' + tag);
  eq(Math.abs(r.geom.L * r.geom.L + r.geom.W * r.geom.W - 1) < 1e-9, true, 'diagram is a right triangle half ' + tag);
});
V.fixed.forEach(([i, k, d]) => { const r = D.solve(i); eq(r.ok, true, 'accepted ' + JSON.stringify(i)); if (r.ok) eq(r.dims[k].exact, d, 'CEO case ' + JSON.stringify(i)); });
// both diagonals cross at 90 for a square, 60 and 120 for D = 2W, and the two angles always add to 180
const sq = D.solve({ L: '1', W: '1' }); eq(sq.angles.betweenAcute.deg + '/' + sq.angles.betweenObtuse.deg, '90/90', 'square diagonals cross at 90');
const w2 = D.solve({ W: '1', D: '2' }); eq(w2.angles.betweenAcute.deg + '/' + w2.angles.betweenObtuse.deg, '60/120', '60 and 120'); eq(w2.dims.L.exact, '\u221a3', 'missing length sqrt3');
eq(D.solve({ L: '800', W: '600', uL: 'mm', uW: 'mm', uout: 'mm' }).angles.betweenAcute.dms, '73\u00b0 44\u2032 23.2631\u2033', 'dms');
const bi = D.solve({ L: '5', D: '4' }); eq(bi.ok === false && bi.impossible === true && /diagonal D must be longer/.test(bi.error), true, 'impossible rectangle refused with a clear message');
const same = D.solve({ W: '4', D: '4' }); eq(same.ok === false && same.impossible === true, true, 'side equal to the diagonal refused');
eq(D.solve({ L: '3', W: '4', D: '5' }).tooMany, true, 'three values refused');
V.bad.forEach((i) => { const r = D.solve(i); eq(r.ok, false, 'must refuse ' + JSON.stringify(i)); eq(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, true, 'message ' + JSON.stringify(i)); eq(/hypotenuse|Side a|Side b|Side c|triangle|leg /.test(r.error), false, 'no triangle wording in a rectangle message ' + JSON.stringify(i)); });
V.empty.forEach((i) => { const r = D.solve(i); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 10, true, 'blank or single value gives a hint ' + JSON.stringify(i)); });
eq(D.EXAMPLES.every((e) => { const r = D.solve(e); return r.ok && r.verifyOk; }), true, 'every quick example solves and verifies');
console.log('pydiag_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
