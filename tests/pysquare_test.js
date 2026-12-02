/* Tests for tools/pysquare_engine.js (Right Triangle & Engineering Geometry Calculator, Mode 06, 3-4-5 Right-Angle Verification) against tests/pysquare_vectors.json
   (independent: gen_pysquare_vectors.py, Fractions with exact unit factors, sympy factorint, mpmath at 220 digits, the decimal module for the tolerance test). */
const P = require('../tools/pysquare_engine.js'), V = require('./pysquare_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.verify, r.title, r.required, r.ratio || {}, r.measured || {}, r.otherUnits, r.warnings, r.notes]));
V.solve.forEach((c, i) => {
  const r = P.solve(c.in), tag = '[#' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  eq(r.required.exact, c.required[0], 'required diagonal exact ' + tag); eq(r.required.decimal, c.required[1], 'required diagonal decimal ' + tag);
  if (c.ratio === null) eq(r.ratio, null, 'no whole-number ratio ' + tag); else { eq(r.ratio.text, c.ratio.text, 'ratio ' + tag); eq(r.ratio.scale, c.ratio.scale, 'ratio scale ' + tag); eq(r.ratio.check, true, 'ratio satisfies the theorem ' + tag); }
  eq(r.otherUnits.map((o) => o.unit).join(','), 'mm,cm,m,in,ft', 'other units ' + tag);
  r.otherUnits.forEach((o) => { eq(o.exact, c.others[o.unit][0], 'required diagonal in ' + o.unit + ' exact ' + tag); const want = c.others[o.unit][1]; if (/[1-9]/.test(want)) eq(o.decimal, want, 'required diagonal in ' + o.unit + ' decimal ' + tag); else eq(/[1-9]/.test(o.decimal), true, 'tiny diagonal not shown as zero ' + tag); });
  eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.length >= 3 && r.verify.every((x) => x[1] === true), true, 'every check passed ' + tag);
  eq(Array.isArray(r.steps) && r.steps.length >= 4 && r.steps.every((s) => typeof s === 'string' && s.length > 6), true, 'working ' + tag); eq(clean(r), true, 'no undefined or NaN text ' + tag);
  const m = c.measured;
  if (!m) { eq(r.measured, null, 'no measurement ' + tag); eq(r.verdict, 'none', 'verdict none ' + tag); return; }
  eq(r.measured.deviation.exact, m.deviation[0], 'deviation exact ' + tag); eq(r.measured.deviation.decimal, m.deviation[1], 'deviation decimal ' + tag); eq(r.measured.deviationPercent, m.pct, 'deviation percent ' + tag);
  eq(r.measured.cosTheta, m.cos, 'cos theta ' + tag); eq(r.measured.theta.exact, m.theta.exact, 'theta exact flag ' + tag); eq(r.measured.theta.deg, m.theta.deg, 'theta degrees ' + tag); eq(r.measured.theta.dms, m.theta.dms, 'theta dms ' + tag); eq(r.measured.theta.rad, m.theta.rad, 'theta radians ' + tag);
  eq(r.measured.delta.deg, m.delta.deg, 'angle error degrees ' + tag); eq(r.measured.delta.dms, m.delta.dms, 'angle error dms ' + tag);
  eq(r.measured.chordA, m.chordA, 'sideways error at A ' + tag); eq(r.measured.chordB, m.chordB, 'sideways error at B ' + tag);
  eq(r.verdict, m.verdict, 'verdict ' + tag); eq(r.withinTol, m.within, 'tolerance test ' + tag);
  eq(r.verify.length >= (c.ratio ? 7 : 6), true, 'measurement checks present ' + tag);
});
V.fixed.forEach(([i, d, ratio]) => { const r = P.solve(i); eq(r.ok, true, 'accepted ' + JSON.stringify(i)); if (r.ok) { eq(r.required.exact, d, 'CEO required diagonal ' + JSON.stringify(i)); eq(r.ratio.text, ratio, 'CEO ratio ' + JSON.stringify(i)); } });
eq(P.PRESETS.every((p) => { const r = P.solve({ A: p[1], B: p[2] }); return r.ok && r.verifyOk && r.ratio.check; }), true, 'every preset ratio is a valid right-angle layout');
// the CEO example, tolerance behaviour and verdicts
const sq = P.solve({ A: '3', B: '4', M: '5' }); eq(sq.verdict, 'exact', 'exactly square'); eq(sq.measured.theta.deg, '90', 'right angle'); eq(sq.title, 'Exactly square', 'headline');
eq(P.solve({ A: '3', B: '4', M: '5.02', T: '0.05' }).verdict, 'within', '5.02 within 0.05'); eq(P.solve({ A: '3', B: '4', M: '5.08', T: '0.05' }).verdict, 'long', '5.08 outside 0.05, obtuse');
eq(P.solve({ A: '3', B: '4', M: '4.95', T: '0.01' }).verdict, 'short', '4.95 outside 0.01, acute'); eq(P.solve({ A: '3', B: '4', M: '4.95' }).verdict, 'inexact', 'no tolerance: not exactly square');
eq(P.solve({ A: '3', B: '4', M: '5.05', T: '0.05' }).withinTol, true, 'tolerance boundary inclusive'); eq(P.solve({ A: '3', B: '4', M: '5.0500001', T: '0.05' }).withinTol, false, 'just past the boundary');
eq(P.solve({ A: '3', B: '400', uB: 'cm', M: '500', uM: 'cm' }).verdict, 'exact', 'mixed units: 3 m, 400 cm, 500 cm is square');
eq(P.solve({ A: '4800', B: '3600', M: '6004', T: '5', uA: 'mm', uB: 'mm', uM: 'mm', uT: 'mm', uout: 'mm' }).verdict, 'within', 'foundation 6004 mm within 5 mm');
const ir = P.solve({ A: '1', B: '1' }); eq(ir.required.exact, '\u221a2', 'unit square diagonal'); eq(ir.ratio, null, 'irrational diagonal has no ratio');
V.bad.forEach((i) => { const r = P.solve(i); eq(r.ok, false, 'must refuse ' + JSON.stringify(i)); eq(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, true, 'message ' + JSON.stringify(i)); });
['M'].forEach(() => [{ A: '3', B: '4', M: '7' }, { A: '3', B: '4', M: '1' }].forEach((i) => { const r = P.solve(i); eq(r.impossible, true, 'impossible measured diagonal flagged ' + JSON.stringify(i)); eq(r.field, 'M', 'field M'); }));
V.empty.forEach((i) => { const r = P.solve(i); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 10, true, 'blank or one side gives a hint ' + JSON.stringify(i)); });
eq(P.EXAMPLES.every((e) => { const r = P.solve(e); return r.ok && r.verifyOk; }), true, 'every quick example solves and verifies');
console.log('pysquare_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
