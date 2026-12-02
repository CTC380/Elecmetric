'use strict';
/* Tests for slope-geometry-engine.js, Mode 06 (parallel and perpendicular lines).
   Run: node tests/line_relations_test.js   (Node 18+, no dependencies) */
const fs = require('fs'), path = require('path');
const E = require(path.join(__dirname, 'slope-geometry-engine.js'));
let pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('FAIL: ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function near(a, b, rel, msg) { ok(Math.abs(a - b) <= Math.abs(b) * rel + 1e-13, msg + ' (got ' + a + ', want ' + b + ')'); }
const lr = (o) => E.lineRelations(o), rs = (r) => r.n.toString() + '/' + r.d.toString(), T = (t) => ({ from: 'text', text: t });
const cmp = (a, b) => lr({ mode: 'compare', l1: T(a), l2: T(b) });
const thr = (ref, px, py, kind) => lr({ mode: 'through', ref: T(ref), px: String(px), py: String(py), kind: kind || 'both' });
const sstd = (o) => o.A.toString() + ',' + o.B.toString() + ',' + o.C.toString();

/* 1. relations */
(function () {
  eq(cmp('y = 2x + 1', '2x - y = 5').relation, 'parallel', 'equal slopes, different intercepts'); eq(cmp('y = 2x', '4x - 2y = 0').relation, 'coincident', 'same line written twice');
  eq(cmp('y = 2x', 'x + 2y = 4').relation, 'perpendicular', 'slopes 2 and -1/2'); eq(cmp('y = x + 1', 'y = -x + 5').relation, 'perpendicular', 'slopes 1 and -1'); eq(cmp('y = 3x + 1', 'y = x').relation, 'intersecting', 'neither parallel nor perpendicular');
  let r = cmp('x = 3', 'y = -2'); eq(r.relation, 'perpendicular', 'vertical meets horizontal at 90 degrees'); ok(/cannot be applied/.test(r.special), 'explains why m1m2 = -1 is not used'); eq(r.fmt.intersection, '(3, -2)', 'their intersection'); eq(r.fmt.angle, '90\u00b0', 'right angle');
  r = cmp('x = 3', 'x = 7'); eq(r.relation, 'parallel', 'two vertical lines are parallel'); ok(/Both lines are vertical/.test(r.special), 'special note'); eq(r.fmt.gap, '4', 'gap between them'); r = cmp('x = 3', 'x = 3'); eq(r.relation, 'coincident', 'the same vertical line');
  r = cmp('y = 1', 'y = 4'); eq(r.relation, 'parallel', 'two horizontal lines'); eq(r.fmt.gap, '3', 'horizontal gap'); r = cmp('y = 1', '2y = 2'); eq(r.relation, 'coincident', 'horizontal coincident');
  r = cmp('x = 3', 'y = x'); eq(r.relation, 'intersecting', 'vertical and oblique'); ok(/not perpendicular/.test(r.special), 'vertical with an oblique line is not perpendicular'); eq(r.fmt.angle, '45\u00b0', '45 degrees');
  r = cmp('y = 3x + 1', 'y = x'); eq(r.fmt.intersection, '(-0.5, -0.5)', 'intersection'); eq(r.fmt.angle, '26.5651\u00b0', 'angle between lines'); eq(r.draw.markers.length, 1, 'intersection marker');
  r = cmp('y = 2x + 1', '2x - y = 5'); eq(r.fmt.gap, '2.6833', 'distance between parallel lines'); eq(r.fmt.gapExact, '(6/5)\u221a5', 'exact distance'); eq(r.fmt.intersection, 'None', 'no intersection'); eq(r.fmt.angle, '0\u00b0', 'angle 0');
  r = cmp('y = 2x', 'y = 2x'); eq(r.fmt.intersection, 'Every point (same line)', 'coincident intersection text');
  r = lr({ mode: 'compare', l1: { from: 'points', x1: '0', y1: '0', x2: '1', y2: '1' }, l2: { from: 'slopeint', m: '-1', b: '4' } }); eq(r.relation, 'perpendicular', 'mixed input types'); eq(r.fmt.intersection, '(2, 2)', 'mixed intersection');
  r = lr({ mode: 'compare', l1: { from: 'pointslope', x1: '1', y1: '1', vertical: true }, l2: T('x = -4') }); eq(r.relation, 'parallel', 'vertical from a point'); r = lr({ mode: 'compare', l1: T('y = 0'), l2: T('x = 0') }); eq(r.fmt.intersection, '(0, 0)', 'the axes meet at the origin');
})();

/* 2. new lines through a point */
(function () {
  let r = thr('y = 2x + 1', 3, 4);
  eq(r.parallel.eq, 'y = 2x \u2212 2', 'parallel through (3,4)'); eq(r.perpendicular.eq, 'y = \u22120.5x + 5.5', 'perpendicular through (3,4)'); eq(r.parallel.std, '2x \u2212 y = 2', 'parallel standard'); eq(r.perpendicular.std, 'x + 2y = 11', 'perpendicular standard'); eq(r.fmt.dist, '1.3416', 'distance'); eq(r.fmt.distExact, '(3/5)\u221a5', 'exact distance'); eq(r.fmt.foot, '(1.8, 4.6)', 'foot of the perpendicular'); eq(r.fmt.product, '-1', 'slopes multiply to -1'); eq(r.onLine, false, 'not on the line');
  r = thr('x = 3', -1, 4); eq(r.parallel.eq, 'x = \u22121', 'parallel to a vertical line'); eq(r.perpendicular.eq, 'y = 4', 'perpendicular to a vertical line is horizontal'); eq(r.fmt.dist, '4', 'distance to a vertical line'); eq(r.fmt.foot, '(3, 4)', 'foot'); ok(/not used/.test(r.fmt.product), 'no slope product for vertical');
  r = thr('y = 2', 5, -1); eq(r.parallel.eq, 'y = \u22121', 'parallel to a horizontal line'); eq(r.perpendicular.eq, 'x = 5', 'perpendicular to a horizontal line is vertical'); eq(r.fmt.dist, '3', 'distance'); eq(r.fmt.foot, '(5, 2)', 'foot');
  r = thr('3x - 4y = 0', 4, 3); eq(r.onLine, true, 'P on the line'); eq(r.fmt.dist, '0', 'zero distance'); eq(r.parallel.std, '3x \u2212 4y = 0', 'parallel is the line itself'); eq(r.fmt.foot, '(4, 3)', 'foot is P'); eq(r.perpendicular.std, '4x + 3y = 25', 'perpendicular through P');
  r = thr('y = x', 0, 0); eq(r.fmt.dist, '0', 'origin on y = x'); eq(r.perpendicular.eq, 'y = \u2212x', 'perpendicular');
  r = thr('y = 2x + 1', 3, 4, 'parallel'); eq(r.draw.lines.length, 2, 'only the parallel line is drawn'); r = thr('y = 2x + 1', 3, 4, 'perpendicular'); eq(r.draw.lines.length, 2, 'only the perpendicular line is drawn'); r = thr('y = 2x + 1', 3, 4); eq(r.draw.lines.length, 3, 'both new lines drawn');
  r = lr({ mode: 'through', ref: { from: 'points', x1: '0', y1: '0', x2: '1', y2: '2' }, px: '1/2', py: '1' }); ok(r.ok && r.onLine, 'fractions: (1/2, 1) is on y = 2x'); r = lr({ mode: 'through', ref: { from: 'points', x1: '0', y1: '0', x2: '1', y2: '2' }, px: '0.5', py: '0.25' }); eq(r.onLine, false, 'decimals: (0.5, 0.25) is not on y = 2x');
  r = lr({ mode: 'through', ref: T('y = 2x'), px: '3', py: '4', unit: 'm' }); eq(r.fmt.dist, '0.8944 m', 'unit on distance');
})();

/* 3. validation */
(function () {
  let r = lr({ mode: 'compare', l1: T('x^2 = y'), l2: T('y = 1') }); ok(!r.ok && r.errors[0].field === 'a_text' && /^Line 1/.test(r.errors[0].message), 'error is attributed to line 1');
  r = lr({ mode: 'compare', l1: T('y = 1'), l2: T('') }); ok(!r.ok && r.errors[0].field === 'b_text', 'error is attributed to line 2'); r = lr({ mode: 'compare', l1: T(''), l2: T('') }); eq(r.errors.length, 2, 'both lines reported');
  r = lr({ mode: 'through', ref: T('y = 2x'), px: 'a', py: '1' }); ok(!r.ok && r.errors[0].field === 'px', 'bad px'); r = lr({ mode: 'through', ref: { from: 'standard', A: '0', B: '0', C: '1' }, px: '1', py: '1' }); ok(!r.ok && /^Reference line/.test(r.errors[0].message), 'degenerate reference line'); eq(lr({ ref: T('y = x'), px: '1', py: '1' }).mode, 'through', 'default mode');
  r = lr({ mode: 'through', ref: T('y = 2x'), px: '', py: '' }); eq(r.errors.length, 2, 'both coordinates reported');
})();

/* 4. properties */
(function () {
  let seed = 13; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, ri = (n) => Math.round((rnd() - 0.5) * 2 * n);
  for (let i = 0; i < 250; i++) {
    let A = ri(9), B = ri(9), C = ri(20); if (!A && !B) A = 1;
    const px = ri(15), py = ri(15), ref = { from: 'standard', A: String(A), B: String(B), C: String(C) }, r = lr({ mode: 'through', ref, px: String(px), py: String(py) });
    const sat = (o) => (o.A * BigInt(px) + o.B * BigInt(py)).toString() === o.C.toString();
    ok(sat(r.parallel), 'parallel line passes through P'); ok(sat(r.perpendicular), 'perpendicular line passes through P'); eq((r.parallel.A * r.ref.B - r.parallel.B * r.ref.A).toString(), '0', 'parallel normal is proportional');
    eq((r.perpendicular.A * r.ref.A + r.perpendicular.B * r.ref.B).toString(), '0', 'perpendicular normals have zero dot product');
    const Fx = r.foot.x, Fy = r.foot.y, on = (o) => rs(E.rAdd(E.rMul(E.R(o.A), Fx), E.rMul(E.R(o.B), Fy))) === rs(E.R(o.C));
    ok(on(r.ref), 'foot is on the reference line'); ok(on(r.perpendicular), 'foot is on the perpendicular'); near(Math.hypot(px - E.ratToNumber(Fx), py - E.ratToNumber(Fy)), r.distNum, 1e-12, 'P to the foot is the distance');
    const std2 = (o) => ({ from: 'standard', A: String(o.A), B: String(o.B), C: String(o.C) }), c1 = lr({ mode: 'compare', l1: ref, l2: std2(r.parallel) }), c2 = lr({ mode: 'compare', l1: ref, l2: std2(r.perpendicular) });
    eq(c1.relation, r.onLine ? 'coincident' : 'parallel', 'ref vs parallel'); eq(c2.relation, 'perpendicular', 'ref vs perpendicular'); if (!r.onLine) near(E.ratToNumber(c1.gap.exact ? c1.gap.value : c1.gap.approx), r.distNum, 1e-12, 'gap equals the distance to P');
    eq(rs(c2.intersection.x), rs(Fx), 'perpendicular meets the reference at the foot (x)'); eq(rs(c2.intersection.y), rs(Fy), 'and y');
    const l2 = { from: 'standard', A: String(ri(9) || 1), B: String(ri(9)), C: String(ri(20)) }, a = lr({ mode: 'compare', l1: ref, l2 }), b = lr({ mode: 'compare', l1: l2, l2: ref });
    eq(a.relation, b.relation, 'relation is symmetric'); if (a.intersection) { eq(rs(a.intersection.x), rs(b.intersection.x), 'intersection symmetric x'); near(a.angle, b.angle, 1e-12, 'angle symmetric'); }
  }
})();

/* 5. independent reference vectors */
(function () {
  const file = path.join(__dirname, 'line_relations_vectors.json');
  if (!fs.existsSync(file)) { console.log('vectors file not found, skipped'); return; }
  const vecs = JSON.parse(fs.readFileSync(file, 'utf8')); let n = 0;
  vecs.forEach((v, i) => {
    const r = lr(v.in), o = v.out, id = 'case ' + i + ' ' + v.mode; ok(r.ok, id + ' ok' + (r.ok ? '' : ' ' + JSON.stringify(v.in) + r.errors[0].message)); if (!r.ok) return; n++;
    if (v.mode === 'compare') {
      eq(r.relation, o.relation, id + ' relation ' + JSON.stringify(v.in)); eq(sstd(r.l1), o.std1.join(','), id + ' line 1 standard form'); eq(sstd(r.l2), o.std2.join(','), id + ' line 2 standard form');
      if (o.x !== undefined) { eq(rs(r.intersection.x) + ',' + rs(r.intersection.y), o.x + ',' + o.y, id + ' intersection'); near(r.angle, Number(o.angle), 1e-11, id + ' angle'); }
      if (o.gap !== undefined) near(E.ratToNumber(r.gap.exact ? r.gap.value : r.gap.approx), Number(o.gap), 1e-12, id + ' gap');
    } else {
      eq(sstd(r.ref), o.std.join(','), id + ' reference standard'); eq(sstd(r.parallel), o.par.join(','), id + ' parallel'); eq(sstd(r.perpendicular), o.perp.join(','), id + ' perpendicular'); eq(rs(r.foot.x) + ',' + rs(r.foot.y), o.foot.join(','), id + ' foot'); near(r.distNum, Number(o.dist), 1e-12, id + ' distance'); eq(r.onLine, o.onLine, id + ' on line');
    }
  });
  console.log(n + ' reference cases checked');
})();

console.log((fail ? 'FAILED' : 'OK') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
