'use strict';
/* Tests for slope-geometry-engine.js, Mode 05 (midpoint, distance and intercepts).
   Run: node tests/midpoint_distance_test.js   (Node 18+, no dependencies) */
const fs = require('fs'), path = require('path');
const E = require(path.join(__dirname, 'slope-geometry-engine.js'));
let pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('FAIL: ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function near(a, b, rel, msg) { ok(Math.abs(a - b) <= Math.abs(b) * rel + 1e-13, msg + ' (got ' + a + ', want ' + b + ')'); }
const md = (o) => E.midpointDistance(o), rs = (r) => r.n.toString() + '/' + r.d.toString(), P = (x1, y1, x2, y2, extra) => Object.assign({ x1: String(x1), y1: String(y1), x2: String(x2), y2: String(y2) }, extra || {});

/* 1. the decision document's example */
(function () {
  const r = md(P(3, 4, 6, 8));
  eq(r.fmt.mid, '(4.5, 6)', 'midpoint (4.5, 6)'); eq(r.fmt.dist, '5', 'distance 5'); eq(r.fmt.yint, '0', 'y-intercept 0'); eq(r.fmt.xint, '0', 'x-intercept 0');
  eq(r.fmt.dist2, '25', 'squared distance'); eq(r.fmt.half, '2.5', 'half the distance'); eq(r.fmt.bis.standard, '6x + 8y = 75', 'perpendicular bisector'); eq(r.fmt.bis.eq, 'y = \u22120.75x + 9.375', 'bisector equation'); eq(r.fmt.eq, 'y = (4/3)x', 'line equation');
  eq(r.segX, 'no', 'the line crosses the x-axis outside the segment'); eq(r.segY, 'no', 'and the y-axis');
})();

/* 2. special cases */
(function () {
  let r = md(P(2, 1, 2, 9)); eq(r.vertical, true, 'vertical'); eq(r.fmt.xint, '2', 'vertical x-intercept'); eq(r.fmt.yint, 'None', 'vertical has no y-intercept'); eq(r.fmt.bis.eq, 'y = 5', 'bisector of a vertical segment is horizontal'); eq(r.fmt.slope, 'Undefined', 'undefined slope'); eq(r.segY, 'none', 'segment never meets the y-axis');
  r = md(P(-2, 5, 7, 5)); eq(r.horizontal, true, 'horizontal'); eq(r.fmt.xint, 'None', 'horizontal has no x-intercept'); eq(r.fmt.yint, '5', 'horizontal y-intercept'); eq(r.fmt.bis.eq, 'x = 2.5', 'bisector of a horizontal segment is vertical'); eq(r.segY, 'yes', 'segment crosses the y-axis'); eq(r.segX, 'none', 'never meets the x-axis');
  r = md(P(1, 0, 4, 0)); ok(/x-axis/.test(r.fmt.xint), 'segment on the x-axis'); eq(r.segX, 'along', 'lies along the x-axis'); r = md(P(0, 1, 0, 4)); ok(/y-axis/.test(r.fmt.yint), 'segment on the y-axis'); eq(r.segY, 'along', 'lies along the y-axis');
  r = md(P(1, 1, 1, 1)); eq(r.identical, true, 'identical points'); eq(r.fmt.mid, '(1, 1)', 'midpoint is the point'); eq(r.fmt.dist, '0', 'distance 0'); eq(r.fmt.xint, 'No unique line', 'no unique line'); ok(r.line === null && r.fmt.bis === null, 'no line or bisector');
  r = md(P(-3, -2, 4, 5)); eq(r.fmt.distExact, '7\u221a2', 'exact radical'); eq(r.fmt.dist, '9.8995', 'decimal'); eq(r.fmt.xint, '-1', 'negative x-intercept'); eq(r.segX, 'yes', 'segment crosses the x-axis'); eq(r.segY, 'yes', 'segment crosses the y-axis'); eq(r.fmt.bis.eq, 'y = \u2212x + 2', 'bisector y = -x + 2');
  r = md(P(0, 0, 4, 2)); eq(r.fmt.xint, '0', 'through the origin: x'); eq(r.fmt.yint, '0', 'through the origin: y'); eq(r.segX, 'yes', 'segment touches the axis at its end'); eq(r.segY, 'yes', 'end touches y-axis');
  r = md(P(0, 0, '2/3', '1/3')); eq(r.fmt.mid, '(1/3, 1/6)', 'fraction midpoint'); eq(r.fmt.midDec, '(0.3333, 0.1667)', 'decimal midpoint'); r = md(P('0.1', '0.2', '0.3', '0.6')); eq(r.fmt.mid, '(0.2, 0.4)', 'no binary rounding');
  r = md(P(0, 0, 3, 4, { unit: 'm' })); eq(r.fmt.dist, '5 m', 'unit on distance'); eq(r.fmt.dist2, '25 m\u00b2', 'squared unit'); eq(r.fmt.mid, '(1.5, 2)', 'coordinates carry no unit');
})();

/* 3. other endpoint from a midpoint */
(function () {
  let r = md({ mode: 'endpoint', x1: '1', y1: '2', mx: '4', my: '6' }); eq(rs(r.B.x), '7/1', 'other endpoint x'); eq(rs(r.B.y), '10/1', 'other endpoint y'); eq(r.fmt.dist, '10', 'distance'); eq(r.fmt.mid, '(4, 6)', 'midpoint round trip');
  r = md({ mode: 'endpoint', x1: '-3', y1: '0.5', mx: '2', my: '1/4' }); eq(rs(r.B.x), '7/1', 'negative and fraction x'); eq(rs(r.B.y), '0/1', 'fraction y'); r = md({ mode: 'endpoint', x1: '5', y1: '5', mx: '5', my: '5' }); eq(r.identical, true, 'midpoint equal to the endpoint gives identical points');
})();

/* 4. dividing the segment in a ratio */
(function () {
  let r = md(P(3, 4, 6, 8, { ra: '1', rb: '3' })); eq(r.fmt.division, '(3.75, 5)', '1:3 point'); eq(r.fmt.divisionFrac, '1/4', 'a quarter of the way');
  r = md(P(3, 4, 6, 8, { ra: '1', rb: '1' })); eq(r.fmt.division, r.fmt.mid, '1:1 is the midpoint'); r = md(P(3, 4, 6, 8, { ra: '0', rb: '5' })); eq(r.fmt.division, '(3, 4)', '0:n is A'); r = md(P(3, 4, 6, 8, { ra: '5', rb: '0' })); eq(r.fmt.division, '(6, 8)', 'n:0 is B');
  r = md(P(0, 0, 9, 3, { ra: '2', rb: '1' })); eq(r.fmt.division, '(6, 2)', '2:1'); r = md(P(0, 0, 9, 3, { ra: '1.5', rb: '1.5' })); eq(r.fmt.division, '(4.5, 1.5)', 'decimal ratio');
  ok(!md(P(1, 1, 2, 2, { ra: '-1', rb: '2' })).ok, 'negative ratio part rejected'); ok(!md(P(1, 1, 2, 2, { ra: '0', rb: '0' })).ok, '0:0 rejected'); ok(!md(P(1, 1, 2, 2, { ra: '1', rb: '' })).ok, 'half a ratio rejected'); ok(md(P(1, 1, 2, 2, { ra: '', rb: '' })).ok && !md(P(1, 1, 2, 2)).division, 'blank ratio is ignored');
})();

/* 5. validation */
(function () {
  ['a', '', '1,5', '1/0'].forEach((x) => { const r = md(P(x, 1, 2, 2)); ok(!r.ok && r.errors[0].field === 'x1', 'rejects x1 = "' + x + '"'); });
  ok(!md({ mode: 'endpoint', x1: '1', y1: '1', mx: '', my: '2' }).ok, 'missing midpoint'); eq(md({ x1: '1', y1: '2', x2: '3', y2: '4', mode: 'bogus' }).mode, 'points', 'unknown mode falls back'); ok(!md({}).ok, 'empty input');
})();

/* 6. properties */
(function () {
  let seed = 9; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, ri = (n) => Math.round((rnd() - 0.5) * 2 * n);
  for (let i = 0; i < 300; i++) {
    const a = [ri(30), ri(30), ri(30), ri(30)], r = md(P(...a)), s = md(P(a[2], a[3], a[0], a[1]));
    eq(rs(r.M.x), rs(s.M.x), 'swapping A and B keeps the midpoint'); eq(rs(r.M.y), rs(s.M.y), 'and the midpoint y'); near(r.distNum, s.distNum, 1e-13, 'and the distance');
    /* the midpoint is equidistant from both ends and the distances add up */
    const da = Math.hypot(E.ratToNumber(E.rSub(r.M.x, r.A.x)), E.ratToNumber(E.rSub(r.M.y, r.A.y))), db = Math.hypot(E.ratToNumber(E.rSub(r.M.x, r.B.x)), E.ratToNumber(E.rSub(r.M.y, r.B.y)));
    near(da, db, 1e-13, 'midpoint is equidistant'); near(da + db, r.distNum, 1e-13, 'two halves make the distance');
    if (!r.identical) {
      /* endpoint mode recovers B */
      const e = md({ mode: 'endpoint', x1: String(a[0]), y1: String(a[1]), mx: E.fracText(r.M.x), my: E.fracText(r.M.y) }); eq(rs(e.B.x), rs(r.B.x), 'endpoint recovers B.x'); eq(rs(e.B.y), rs(r.B.y), 'endpoint recovers B.y');
      /* the bisector passes through M and is perpendicular to AB, and is equidistant from A and B */
      const BL = r.bisector.std, lhs = E.rAdd(E.rMul(E.R(BL.A), r.M.x), E.rMul(E.R(BL.B), r.M.y)); eq(rs(lhs), rs(E.R(BL.C)), 'bisector passes through M');
      const dot = E.rAdd(E.rMul(E.R(BL.B), r.dx), E.rMul(E.rNeg(E.R(BL.A)), r.dy)); eq(rs(dot), '0/1', 'bisector direction is perpendicular to AB');
      /* the intercepts are on the line */
      if (r.line.xint.kind === 'value' && !r.vertical) { const xi = r.line.xint.value; eq(rs(E.rAdd(E.rMul(r.m, xi), r.line.b)), '0/1', 'x-intercept satisfies the line'); }
    }
  }
})();

/* 7. independent reference vectors */
(function () {
  const file = path.join(__dirname, 'midpoint_vectors.json');
  if (!fs.existsSync(file)) { console.log('vectors file not found, skipped'); return; }
  const data = JSON.parse(fs.readFileSync(file, 'utf8')); let n = 0;
  data.cases.forEach((c, i) => {
    const r = md(c.in), o = c.out, id = 'case ' + i + ' ' + JSON.stringify(c.in); ok(r.ok, id + ' ok'); if (!r.ok) return; n++;
    eq(rs(r.M.x) + ',' + rs(r.M.y), o.mid.join(','), id + ' midpoint'); eq(rs(E.R(r.D2.n, r.D2.d)), o.d2, id + ' squared distance'); near(r.distNum, Number(o.dist), 1e-12, id + ' distance'); eq(rs(r.B.x) + ',' + rs(r.B.y), c.B.join(','), id + ' second point');
    if (o.status === 'identical') { eq(r.identical, true, id + ' identical'); return; }
    eq(r.line.xint.kind === 'value' ? rs(r.line.xint.value) : r.line.xint.kind, o.xint, id + ' x-intercept'); eq(r.line.yint.kind === 'value' ? rs(r.line.yint.value) : r.line.yint.kind, o.yint, id + ' y-intercept');
    eq(r.segX, o.segx, id + ' segment and x-axis'); eq(r.segY, o.segy, id + ' segment and y-axis'); eq(r.bisector.std.A + ',' + r.bisector.std.B + ',' + r.bisector.std.C, o.bis.join(','), id + ' bisector');
    if (o.div) eq(rs(r.division.x) + ',' + rs(r.division.y), o.div.join(','), id + ' division point');
  });
  data.bad.forEach((b, i) => ok(!md(b).ok, 'bad case ' + i + ' rejected'));
  console.log(n + ' reference cases checked');
})();

console.log((fail ? 'FAILED' : 'OK') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
