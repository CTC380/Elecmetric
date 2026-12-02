/* Tests for tools/pyeng_engine.js (Right Triangle & Engineering Geometry Calculator, Mode 08, Engineering Applications) against tests/pyeng_vectors.json (independent: gen_pyeng_vectors.py:
   displacement, frame squareness with two diagonals, clearance fit test, bracket mapping) and, for the applications that wrap earlier modes, against those modes directly. */
const E = require('../tools/pyeng_engine.js'), V = require('./pyeng_vectors.json'), PD = require('../tools/pydiag_engine.js'), PSP = require('../tools/pyspace_engine.js'), PQ = require('../tools/pysquare_engine.js'), PT = require('../tools/pytri_engine.js');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.rows, r.sentence, r.summary, r.verify, r.title, r.warnings, r.notes, r.limitation]));
const common = (r, tag, minSteps) => { eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.length >= 3 && r.verify.every((x) => x[1] === true), true, 'every check passed ' + tag); eq(Array.isArray(r.steps) && r.steps.length >= minSteps && r.steps.every((s) => typeof s === 'string' && s.length > 6), true, 'working ' + tag); eq(clean(r), true, 'no undefined or NaN text ' + tag); eq(/not necessarily the installed cable length/.test(r.limitation), true, 'engineering limitation present ' + tag); eq(Array.isArray(r.rows) && r.rows.length >= 3, true, 'rows ' + tag); };
const num = (a, b, m) => { eq(a.exact, b.exact, m + ' exact'); eq(a.decimal, b.decimal, m + ' decimal'); eq(!!a.decimalExact, !!b.decimalExact, m + ' exactness flag'); };
const tiny = (a, b, m) => { if (/[1-9]/.test(b.decimal) || b.exact === '0') num(a, b, m); else { eq(a.exact, b.exact, m + ' exact'); eq(/[1-9]/.test(a.decimal), true, m + ' tiny value not shown as zero'); } };
V.disp.forEach((c, i) => {
  const r = E.solve(c.in), tag = '[displacement #' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  const x = c.out, d = r.data; tiny(d.D, x.D, 'D ' + tag); tiny(d.horizontal, x.horizontal, 'horizontal ' + tag); eq(d.route, x.route, 'route along the axes ' + tag); tiny(d.ratio, x.ratio, 'route ratio ' + tag);
  eq(d.elevation.exact, x.elevation.exact, 'elevation exact flag ' + tag); eq(d.elevation.deg, x.elevation.deg, 'elevation degrees ' + tag); eq(d.elevation.rad, x.elevation.rad, 'elevation radians ' + tag); eq(d.elevation.dms, x.elevation.dms, 'elevation dms ' + tag);
  eq(d.dx + ',' + d.dy + ',' + d.dz, x.dx + ',' + x.dy + ',' + x.dz, 'differences ' + tag); eq(JSON.stringify(d.squares), JSON.stringify(x.squares), 'squares ' + tag); common(r, tag, 5);
  eq(Math.abs(r.geom.L ** 2 + r.geom.W ** 2 + r.geom.H ** 2 - 1) < 1e-9, true, 'direction cosines of the sketch ' + tag);
});
V.cab.forEach((c, i) => {
  const r = E.solve(c.in), tag = '[cabinet #' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  tiny(r.data.required, c.required, 'required diagonal ' + tag); eq(r.verdict, c.verdict, 'overall verdict ' + tag); eq(r.data.difference, c.difference, 'difference of the diagonals ' + tag);
  eq(r.data.diagonals.map((d) => d.verdict).join(','), c.each.join(','), 'each diagonal verdict ' + tag); eq(r.data.diagonals.map((d) => d.within).join(','), c.within.join(','), 'each tolerance test ' + tag); common(r, tag, 2);
});
V.room.forEach((c, i) => {
  const r = E.solve(c.in), tag = '[room #' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  const d = r.data.dims.D; eq(d.exact, c.D.exact, 'space diagonal exact ' + tag); if (/[1-9]/.test(c.D.decimal)) eq(d.decimal, c.D.decimal, 'space diagonal decimal ' + tag);
  if (c.fits === null) { eq(r.data.fit, null, 'no item ' + tag); return; }
  eq(r.data.fit.fits, c.fits, 'fit decision ' + tag); eq(r.verdict, c.fits ? 'fits' : 'nofit', 'verdict ' + tag); eq(r.data.fit.need, c.need, 'length needed ' + tag); num(r.data.fit.margin, c.margin, 'margin ' + tag); common(r, tag, 5);
});
V.brk.forEach((c, i) => {
  const r = E.solve(c.in), tag = '[bracket #' + i + ' ' + JSON.stringify(c.in) + ']';
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); return; }
  const s = r.data.sides; tiny(s.b, c.sides.A, 'horizontal projection ' + tag); tiny(s.a, c.sides.B, 'vertical height ' + tag); tiny(s.c, c.sides.C, 'brace length ' + tag);
  eq(r.data.angles.A.exact, c.angleHorizontal.exact, 'angle exact flag ' + tag); eq(r.data.angles.A.deg, c.angleHorizontal.deg, 'brace angle with the horizontal ' + tag); common(r, tag, 6);
});
/* wrappers of earlier modes: the application must report exactly what the mode reports */
[['600', '800'], ['3', '4'], ['1', '1'], ['2.5', '18']].forEach(([w, h]) => {
  const e = E.solve({ app: 'panel', W: w, H: h }), d = PD.solve({ L: w, W: h }); eq(e.ok, true, 'panel ' + w + ' x ' + h + ' accepted'); if (!e.ok) return; eq(e.data.diagonal.exact, d.dims.D.exact, 'panel diagonal agrees with Mode 04 ' + w + 'x' + h); eq(e.data.angles.betweenAcute.deg, d.angles.betweenAcute.deg, 'panel diagonal angle agrees with Mode 04'); common(e, '[panel ' + w + 'x' + h + ']', 5);
});
[['3', '4', '5.02', '0.05'], ['3', '4', '5', ''], ['3', '4', '5.08', '0.05'], ['3', '4', '4.95', ''], ['1.2', '0.9', '1.502', '0.002']].forEach(([a, b, m, t]) => {
  const e = E.solve({ app: 'panel', W: a, H: b, M: m, T: t }), q = PQ.solve({ A: a, B: b, M: m, T: t }); eq(e.verdict, q.verdict, 'panel verdict agrees with Mode 06 ' + [a, b, m, t]); eq(e.data.measured.theta.deg, q.measured.theta.deg, 'panel corner angle agrees with Mode 06');
  const f = E.solve({ app: 'foundation', A: a, B: b, M: m, T: t }); eq(f.verdict, q.verdict, 'foundation verdict agrees with Mode 06 ' + [a, b, m, t]); eq(f.data.measured.chordB, q.measured.chordB, 'foundation sideways error agrees with Mode 06'); common(f, '[foundation ' + [a, b, m, t] + ']', 4);
});
[['2.4', '1.6', '2.2'], ['3', '4', '12'], ['1', '1', '1']].forEach(([l, w, h]) => { const e = E.solve({ app: 'transformer', L: l, W: w, H: h }), p = PSP.solve({ L: l, W: w, H: h }); eq(e.data.dims.D.exact, p.dims.D.exact, 'transformer diagonal agrees with Mode 05 ' + [l, w, h]); eq(e.data.angles.faceLW.deg, p.angles.faceLW.deg, 'transformer angle agrees with Mode 05'); common(e, '[transformer ' + [l, w, h] + ']', 6); });
/* the examples of the CEO application table */
eq(E.solve({ app: 'tray', X: '12', Y: '5' }).data.D.exact, '13', 'tray 12 and 5 give 13'); eq(E.solve({ app: 'bracket', A: '300', B: '400', uA: 'mm', uB: 'mm', uout: 'mm' }).data.sides.c.exact, '500', 'bracket brace 500'); eq(E.solve({ app: 'bracket', A: '300', C: '500', uA: 'mm', uC: 'mm', uout: 'mm' }).data.sides.a.exact, '400', 'bracket height 400');
eq(E.solve({ app: 'cabinet', A: '1200', B: '900', M1: '1500', M2: '1500' }).verdict, 'exact', 'a perfect frame'); eq(E.solve({ app: 'routing', x1: '0', y1: '0', z1: '0', x2: '3', y2: '4', z2: '12' }).data.D.exact, '13', 'routing 3, 4, 12 gives 13');
eq(E.solve({ app: 'room', L: '6', W: '4', H: '3', X: '7.5', K: '0.1' }).verdict, 'fits', 'a 7.5 m item with 0.1 m clearance fits a 6 x 4 x 3 room'); eq(E.solve({ app: 'room', L: '6', W: '4', H: '3', X: '8' }).verdict, 'nofit', 'an 8 m item does not');
eq(E.solve({ app: 'room', L: '3', W: '4', H: '12', X: '13' }).verdict, 'fits', 'an item exactly as long as the diagonal fits (inclusive)'); eq(E.solve({ app: 'room', L: '3', W: '4', H: '12', X: '13', K: '0.001' }).verdict, 'nofit', 'but not with any clearance');
eq(E.solve({ app: 'foundation', A: '3', B: '4' }).data.required.exact, '5', 'foundation with only its two sides gives the required diagonal');
// refusals and hints
[{ app: 'panel', W: '-3', H: '4' }, { app: 'panel', W: '3', H: '4', M: '9' }, { app: 'cabinet', A: '3', B: '4', M1: '9' }, { app: 'cabinet', A: '3', B: '4', M1: '5', T: '-1' }, { app: 'tray', X: '0', Y: '4' }, { app: 'tray', X: '3', Y: '-4' }, { app: 'tray', X: '3', Y: '4', Z: 'x' }, { app: 'routing', x1: '1', y1: '1', x2: '1', y2: '1' }, { app: 'routing', x1: 'a', y1: '1', x2: '2', y2: '3' },
 { app: 'bracket', A: '5', C: '4' }, { app: 'bracket', A: '3', B: '4', C: '6' }, { app: 'bracket', A: '0', B: '4' }, { app: 'room', L: '0', W: '4', H: '3' }, { app: 'room', L: '6', W: '4', H: '3', X: '-1' }, { app: 'room', L: '6', W: '4', H: '3', X: '5', K: '-1' }, { app: 'foundation', A: '3', B: '4', M: '7' }, { app: 'transformer', L: '1', W: '2', H: 'x' },
 { app: 'nothing' }, { app: 'panel', W: '3', H: '4', places: '51' }, { app: 'panel', W: '3', H: '4', uout: 'furlong' }].forEach((i) => { const r = E.solve(i); eq(r.ok, false, 'must refuse ' + JSON.stringify(i)); eq(typeof r.error === 'string' && r.error.length > 10 && r.empty !== true, true, 'message ' + JSON.stringify(i)); });
[{ app: 'panel' }, { app: 'panel', W: '3' }, { app: 'cabinet', A: '3' }, { app: 'transformer', L: '1', W: '2' }, { app: 'tray', X: '3' }, { app: 'routing', x1: '1' }, { app: 'bracket', A: '3' }, { app: 'room', L: '3', W: '4' }, { app: 'foundation', A: '3' }, { app: 'bracket' }].forEach((i) => { const r = E.solve(i); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 10, true, 'blank or partial gives a hint ' + JSON.stringify(i)); });
eq(E.EXAMPLES.every((e) => { const r = E.solve(e); return r.ok && r.verifyOk; }), true, 'every quick example solves and verifies'); eq(E.ORDER.length, 8, 'eight applications'); eq(E.ORDER.every((k) => E.APPS[k] && E.EXAMPLES.some((e) => e.app === k)), true, 'every application has an example');
console.log('pyeng_test: ' + n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
