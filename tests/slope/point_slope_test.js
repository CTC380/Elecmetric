'use strict';
/* Tests for slope-geometry-engine.js, Mode 02 (point and slope).
   Run: node tests/point_slope_test.js   (Node 18+, no dependencies) */
const fs = require('fs'), path = require('path');
const E = require(path.join(__dirname, 'slope-geometry-engine.js'));
let pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('FAIL: ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function near(a, b, rel, msg) { ok(Math.abs(a - b) <= Math.abs(b) * rel + 1e-12, msg + ' (got ' + a + ', want ' + b + ')'); }
const rs = (r) => r.n.toString() + '/' + r.d.toString();
const ps = (o) => E.pointSlope(o);
const base = (x1, y1, m, extra) => Object.assign({ x1: String(x1), y1: String(y1), m: String(m) }, extra || {});

/* 1. the decision document's example and hand-checked cases */
(function () {
  let r = ps(base(2, 3, 4));
  eq(r.fmt.eq, 'y = 4x \u2212 5', '(2,3) m=4 slope-intercept'); eq(r.fmt.pointSlope, 'y \u2212 3 = 4(x \u2212 2)', 'point-slope'); eq(r.fmt.standard, '4x \u2212 y = 5', 'standard');
  eq(r.fmt.yint, '-5', 'y-intercept'); eq(r.fmt.xint, '1.25', 'x-intercept'); eq(rs(r.line.b), '-5/1', 'b exact');
  r = ps(base(2, 3, 4, { find: 'dx', val: '3' })); eq(rs(r.points[0].x), '5/1', 'run 3 -> x'); eq(rs(r.points[0].y), '15/1', 'run 3 -> y');
  r = ps(base(2, 3, 4, { find: 'dy', val: '8' })); eq(rs(r.points[0].x), '4/1', 'rise 8 -> x'); eq(rs(r.points[0].y), '11/1', 'rise 8 -> y');
  r = ps(base(2, 3, '3/4', { find: 'dist', val: '5', dir: 'pos' })); eq(rs(r.points[0].x), '6/1', 'distance 5 on 3-4-5'); eq(rs(r.points[0].y), '6/1', 'distance 5 y');
  r = ps(base(2, 3, '3/4', { find: 'dist', val: '5' })); eq(r.points.length, 2, 'two points for a distance'); eq(rs(r.points[1].x), '-2/1', 'second point x'); eq(rs(r.points[1].y), '0/1', 'second point y');
  r = ps(base(2, 3, 4, { find: 'dist', val: '5', dir: 'pos' })); ok(r.points[0].exactForm, 'irrational distance has an exact form'); ok(/\u221a17/.test(r.points[0].xText), 'exact radical shown: ' + r.points[0].xText);
  r = ps(base(2, 3, 4, { find: 'aty', val: '0' })); eq(rs(r.points[0].x), '5/4', 'x-intercept through y=0'); eq(rs(r.points[0].y), '0/1', 'y is 0');
  r = ps(base(-1, 0, '-1/2', { find: 'atx', val: '3' })); eq(rs(r.points[0].y), '-2/1', 'negative slope y at x=3'); eq(r.fmt.eq, 'y = \u22120.5x \u2212 0.5', 'negative slope equation');
  r = ps(base('1/2', '1/3', '-2/3')); eq(r.fmt.eq, 'y = \u2212(2/3)x + 2/3', 'fraction coefficients'); eq(r.fmt.standard, '2x + 3y = 2', 'fraction standard form'); eq(r.fmt.xint, '1', 'fraction x-intercept');
  r = ps(base(0, 0, 1)); eq(r.fmt.eq, 'y = x', 'y = x'); eq(r.fmt.pointSlope, 'y = x', 'point-slope at origin'); eq(r.fmt.standard, 'x \u2212 y = 0', 'standard at origin');
  r = ps(base(0, 0, -1)); eq(r.fmt.eq, 'y = \u2212x', 'y = -x');
})();

/* 2. vertical and horizontal lines */
(function () {
  let r = ps({ x1: '4', y1: '1', vertical: true });
  eq(r.fmt.eq, 'x = 4', 'vertical equation'); eq(r.fmt.slopeIntercept, null, 'no slope-intercept form'); eq(r.fmt.pointSlope, null, 'no point-slope form'); eq(r.fmt.yint, 'None', 'no y-intercept'); eq(r.fmt.xint, '4', 'x-intercept'); eq(r.fmt.standard, 'x = 4', 'vertical standard form'); eq(r.fmt.slope, 'Undefined', 'undefined slope');
  r = ps({ x1: '0', y1: '5', vertical: true }); ok(/y-axis/.test(r.fmt.yint), 'the y-axis has every y-intercept');
  r = ps({ x1: '3', y1: '1', vertical: true, find: 'dx', val: '2' }); ok(!r.ok, 'vertical line has no run');
  r = ps({ x1: '3', y1: '1', vertical: true, find: 'dist', val: '2' }); eq(r.points.length, 2, 'vertical, two points'); eq(rs(r.points[0].y), '3/1', 'vertical up'); eq(rs(r.points[1].y), '-1/1', 'vertical down'); eq(rs(r.points[0].x), '3/1', 'x unchanged');
  r = ps({ x1: '3', y1: '1', vertical: true, find: 'atx', val: '3' }); eq(r.status, 'all', 'same x on a vertical line: every point'); r = ps({ x1: '3', y1: '1', vertical: true, find: 'atx', val: '5' }); eq(r.status, 'none', 'other x: no point');
  r = ps(base(1, 4, 0)); eq(r.fmt.eq, 'y = 4', 'horizontal'); eq(r.fmt.xint, 'None', 'no x-intercept'); eq(r.fmt.standard, 'y = 4', 'horizontal standard');
  r = ps(base(1, 0, 0)); ok(/x-axis/.test(r.fmt.xint), 'the x-axis');
  r = ps(base(1, 4, 0, { find: 'dy', val: '2' })); ok(!r.ok, 'horizontal line cannot rise'); r = ps(base(1, 4, 0, { find: 'dy', val: '0' })); ok(r.ok && r.points.length === 1, 'zero rise gives A');
  r = ps(base(1, 4, 0, { find: 'aty', val: '9' })); eq(r.status, 'none', 'no point at other y'); r = ps(base(1, 4, 0, { find: 'aty', val: '4' })); eq(r.status, 'all', 'every point at the same y');
  r = ps(base(1, 4, 0, { find: 'dist', val: '3', dir: 'both' })); eq(rs(r.points[0].x), '4/1', 'horizontal right'); eq(rs(r.points[1].x), '-2/1', 'horizontal left');
})();

/* 3. validation */
(function () {
  ok(!ps(base(2, 3, 4, { find: 'dist', val: '0' })).ok, 'zero distance rejected'); ok(!ps(base(2, 3, 4, { find: 'dist', val: '-3' })).ok, 'negative distance rejected');
  ok(!ps(base('a', 3, 4)).ok, 'bad x'); ok(!ps(base(2, 3, '')).ok, 'empty slope'); ok(ps({ x1: '1', y1: '1', vertical: true }).ok, 'vertical ignores slope field');
  ok(!ps(base(2, 3, 4, { find: 'dx', val: '' })).ok, 'missing value'); const e = ps(base(2, 3, '1/0')); ok(!e.ok && e.errors[0].field === 'm', 'zero denominator in slope');
  eq(ps(base(2, 3, 4, { find: 'bogus' })).find, 'equation', 'unknown find falls back to equation');
  eq(ps(base(2, 3, 4, { find: 'dx', val: '3', unit: 'm' })).points[0].distText, '12.3693 m', 'unit on distance');
})();

/* 4. exactness and identities */
(function () {
  let seed = 11; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 200; i++) {
    const x1 = Math.round((rnd() - 0.5) * 80), y1 = Math.round((rnd() - 0.5) * 80), mn = Math.round((rnd() - 0.5) * 20) || 1, md = 1 + Math.floor(rnd() * 8);
    const r = ps(base(x1, y1, mn + '/' + md)), m = r.m;
    /* the line passes through A and satisfies the standard form */
    const b = r.line.b, lhs = E.rAdd(E.rMul(m, E.rInt(x1)), b); eq(rs(lhs), rs(E.rInt(y1)), 'line passes through A');
    const s = r.line.std; eq((s.A * BigInt(x1) * 1n + s.B * BigInt(y1)).toString(), s.C.toString(), 'A is on the standard-form line');
    const g = (a, c) => { a = a < 0n ? -a : a; c = c < 0n ? -c : c; while (c) { [a, c] = [c, a % c]; } return a; };
    eq(g(g(s.A, s.B), s.C).toString(), '1', 'standard form is in lowest terms'); ok(s.A > 0n || (s.A === 0n && s.B > 0n), 'standard form sign convention');
    /* a point found by distance really is that far away and really on the line */
    const d = 1 + Math.floor(rnd() * 9), q = ps(base(x1, y1, mn + '/' + md, { find: 'dist', val: String(d) }));
    q.points.forEach((p) => { const dx = E.ratToNumber(p.dx), dy = E.ratToNumber(p.dy); near(Math.hypot(dx, dy), d, 1e-12, 'distance from A is d'); near(dy, E.ratToNumber(m) * dx, 1e-12, 'on the line'); });
    /* swapping the way a point is found gives the same point */
    const dxv = 1 + Math.floor(rnd() * 9), a1 = ps(base(x1, y1, mn + '/' + md, { find: 'dx', val: String(dxv) })).points[0], a2 = ps(base(x1, y1, mn + '/' + md, { find: 'dy', val: rs(a1.dy) })).points[0], a3 = ps(base(x1, y1, mn + '/' + md, { find: 'atx', val: rs(a1.x) })).points[0];
    eq(rs(a2.x), rs(a1.x), 'dy route x'); eq(rs(a3.y), rs(a1.y), 'atx route y');
  }
})();

/* 5. independent reference vectors */
(function () {
  const file = path.join(__dirname, 'point_slope_vectors.json');
  if (!fs.existsSync(file)) { console.log('vectors file not found, skipped'); return; }
  const vecs = JSON.parse(fs.readFileSync(file, 'utf8')); let n = 0;
  const num = (s) => s.indexOf('/') >= 0 ? Number(s.split('/')[0]) / Number(s.split('/')[1]) : Number(s);
  vecs.forEach((v, i) => {
    const r = ps(v.in), o = v.out, id = 'vector ' + i + ' ' + JSON.stringify(v.in);
    if (o.status === 'error') { ok(!r.ok, id + ' is rejected'); return; }
    ok(r.ok, id + ' ok'); if (!r.ok) return; n++;
    eq(r.line.std.A.toString() + ',' + r.line.std.B.toString() + ',' + r.line.std.C.toString(), o.std.join(','), id + ' standard form');
    if (o.b !== undefined) eq(rs(r.line.b), o.b, id + ' b');
    eq(r.line.xint.kind === 'value' ? rs(r.line.xint.value) : r.line.xint.kind, o.xint, id + ' x-intercept');
    eq(r.line.yint.kind === 'value' ? rs(r.line.yint.value) : r.line.yint.kind, o.yint, id + ' y-intercept');
    if (o.status !== 'ok') { eq(r.status, o.status, id + ' status'); return; }
    eq(r.points.length, o.pts.length, id + ' point count');
    o.pts.forEach((p, k) => { const q = r.points[k]; if (!q) return; near(E.ratToNumber(q.x), num(p[0]), 1e-12, id + ' point ' + k + ' x'); near(E.ratToNumber(q.y), num(p[1]), 1e-12, id + ' point ' + k + ' y'); });
  });
  console.log(n + ' reference vectors checked');
})();

console.log((fail ? 'FAILED' : 'OK') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
