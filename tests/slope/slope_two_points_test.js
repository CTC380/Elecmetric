'use strict';
/* Tests for slope-geometry-engine.js, Mode 01 (slope between two points).
   Run: node tests/slope_two_points_test.js   (Node 18+, no dependencies) */
const fs = require('fs'), path = require('path');
const E = require(path.join(__dirname, 'slope-geometry-engine.js'));
let pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('FAIL: ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function near(a, b, rel, msg) { const t = Math.abs(b) * rel + 1e-300; ok(Math.abs(a - b) <= t, msg + ' (got ' + a + ', want ' + b + ')'); }
const calc = (x1, y1, x2, y2, o) => E.slopeBetweenPoints(Object.assign({ x1: String(x1), y1: String(y1), x2: String(x2), y2: String(y2) }, o || {}));
const rs = (r) => r.n.toString() + '/' + r.d.toString();

/* 1. the CEO decision document's test table */
(function () {
  let r = calc(3, 4, 6, 8); eq(rs(r.m), '4/3', '(3,4),(6,8) slope'); eq(r.fmt.slope, '1.3333', 'slope decimal');
  near(r.theta, 53.13010235415598, 1e-12, 'angle 53.13'); eq(r.fmt.angle, '53.1301\u00b0', 'angle text');
  eq(r.fmt.dist, '5', 'distance 5'); eq(rs(r.rise), '4/1', 'rise 4'); eq(rs(r.run), '3/1', 'run 3'); eq(r.type, 'positive', 'type');
  r = calc(0, 0, 5, 10); eq(rs(r.m), '2/1', '(0,0),(5,10) slope 2');
  r = calc(1, 5, 5, 1); eq(rs(r.m), '-1/1', '(1,5),(5,1) slope -1'); eq(r.type, 'negative', 'negative'); near(r.theta, -45, 1e-12, 'theta -45'); near(r.direction180, 135, 1e-12, '135');
  r = calc(2, 3, 8, 3); eq(r.status, 'horizontal', 'horizontal'); eq(rs(r.m), '0/1', 'slope 0'); eq(r.type, 'zero', 'zero'); eq(r.fmt.ratio, '\u2014', 'no ratio for a level line');
  r = calc(4, 1, 4, 8); eq(r.status, 'vertical', 'vertical'); eq(r.fmt.slope, 'Undefined', 'undefined'); eq(r.type, 'undefined', 'type undefined'); eq(r.theta, 90, 'vertical 90'); eq(r.fmt.dist, '7', 'vertical distance');
  r = calc(2, 3, 2, 3); eq(r.status, 'identical', 'identical'); ok(r.type === null, 'identical has no slope type'); ok(r.fmt.slope !== 'Undefined', 'identical is not reported as an undefined (vertical) slope');
  r = calc(0, 0, 20, 1); eq(r.fmt.grade, '5%', 'rise 1 run 20 = 5%'); eq(r.fmt.ratio, '1 : 20', '1:20'); near(r.theta, 2.862405226111747, 1e-12, 'angle 2.8624');
  r = calc(0, 0, 1, 1); near(r.theta, 45, 1e-13, 'slope 1 = 45 deg');
  r = calc(0, 0, 2, 1); eq(r.fmt.slope, '0.5', 'slope 0.5'); near(r.theta, 26.56505117707799, 1e-12, 'slope 0.5 angle');
  r = calc(3, 4, 6, 8); eq(r.fmt.dist, '5', 'distance (3,4),(6,8)');
  r = calc(2, 3, 8, 3); eq(r.fmt.rise, '0', 'zero rise');
  r = calc(6, 8, 3, 4); eq(rs(r.m), '4/3', 'negative run, same slope'); eq(rs(r.run), '-3/1', 'signed run'); eq(rs(r.rise), '-4/1', 'signed rise');
  r = calc(-3, -2, 5, 6); eq(rs(r.m), '1/1', 'negative coordinates'); eq(r.fmt.distExact, '8\u221a2', 'exact radical');
})();

/* 2. input forms */
(function () {
  const p = (s) => E.parseNumber(s);
  eq(rs(p('7/3').value), '7/3', 'fraction'); eq(rs(p('-7/3').value), '-7/3', 'negative fraction'); eq(rs(p('1 1/2').value), '3/2', 'mixed'); eq(rs(p('-1 1/2').value), '-3/2', 'negative mixed');
  eq(rs(p('.5').value), '1/2', '.5'); eq(rs(p('1e-3').value), '1/1000', '1e-3'); eq(rs(p('2.5e2').value), '250/1', '2.5e2'); eq(rs(p('\u22123').value), '-3/1', 'unicode minus');
  eq(rs(p('1.5/2').value), '3/4', 'decimal over integer'); eq(rs(p('+4').value), '4/1', 'plus sign');
  ['', ' ', 'abc', '1,5', '1/0', '1/2/3', '--1', '1e', '.', '1e999'].forEach((s) => ok(!p(s).ok, 'rejects "' + s + '"'));
  eq(p('1,5').error, 'comma', 'comma message'); eq(p('1/0').error, 'zero-denominator', 'zero denominator');
  const bad = calc('x', 1, 2, 3); ok(!bad.ok && bad.errors[0].field === 'x1', 'reports the bad field');
  const none = E.slopeBetweenPoints({}); ok(!none.ok && none.errors.length === 4, 'all four empty');
})();

/* 3. exactness, formatting, edge cases */
(function () {
  let r = calc('0.1', '0.2', '0.3', '0.6'); eq(rs(r.m), '2/1', '0.1/0.2 to 0.3/0.6 slope is exactly 2, no binary rounding');
  r = calc('1/3', '1/3', '2/3', '2/3'); eq(rs(r.m), '1/1', 'thirds');
  r = calc(0, 0, 3, 1); eq(r.fmt.slope, '0.3333', 'slope 1/3'); eq(r.fmt.slopeFraction, '1/3', 'exact 1/3');
  r = calc(0, 0, '1e10', 1); ok(/almost horizontal/.test(r.warnings.join(' ')), 'near-horizontal notice'); ok(rs(r.m) === '1/10000000000', 'near-horizontal is not rounded to zero'); eq(r.fmt.slope, '1e-10', 'tiny slope shown, not 0');
  r = calc(0, 0, 1, '1e10'); ok(/almost vertical/.test(r.warnings.join(' ')), 'near-vertical notice'); ok(r.status === 'line', 'near-vertical is not treated as vertical');
  r = calc(0, 0, '1e30', '1e30'); near(r.theta, 45, 1e-12, 'very large values'); eq(r.fmt.dist.length > 0, true, 'large distance formats');
  r = calc(0, 0, 3, 4, { dp: 2 }); eq(r.fmt.slope, '1.33', 'dp 2');
  r = calc(0, 0, 3, 4, { dp: 8 }); eq(r.fmt.slope, '1.33333333', 'dp 8');
  r = calc(0, 0, 3, 4, { unit: 'm' }); eq(r.fmt.dist, '5 m', 'unit label on distance'); eq(r.fmt.angle, '53.1301\u00b0', 'angle has no unit');
  r = calc(0, 0, 1, 1); eq(r.fmt.distExact, '\u221a2', 'sqrt 2'); eq(r.fmt.dist, '1.4142', 'sqrt 2 decimal');
  eq(E.fmtFixed(E.R(2n, 3n), 4), '0.6667', 'rounds half up'); eq(E.fmtFixed(E.R(-1n, 8n), 2), '-0.13', 'negative rounding away from zero');
  eq(E.fmtFixed(E.R(1n, 10n ** 12n), 4), '1e-12', 'tiny values are not hidden as 0'); eq(E.fmtFixed(E.R(0n), 4), '0', 'zero');
  eq(E.fmtFixed(E.R(10n ** 25n), 4), '1e25', 'huge values go scientific'); eq(E.decimalExact(E.R(3n, 8n)), '0.375', 'terminating'); eq(E.decimalExact(E.R(1n, 3n)), null, 'non-terminating');
  const s = E.sqrtRat(E.R(50n)); ok(!s.exact && s.radicand === 2n && rs(s.coef) === '5/1', 'sqrt 50 = 5 sqrt 2'); eq(E.sqrtText(E.sqrtRat(E.R(9n, 4n))), '1.5', 'sqrt 9/4');
})();

/* 4. properties */
(function () {
  let seed = 7; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 200; i++) {
    const v = [0, 0, 0, 0].map(() => Math.round((rnd() - 0.5) * 400) / 4);
    const a = calc(...v), b = calc(v[2], v[3], v[0], v[1]), c = calc(v[0] + 7.5, v[1] - 3, v[2] + 7.5, v[3] - 3);
    if (a.status === 'identical') continue;
    eq(a.status, b.status, 'swap keeps the type of line');
    if (a.m) { eq(rs(a.m), rs(b.m), 'swapping A and B does not change the slope'); eq(rs(a.m), rs(c.m), 'translation does not change the slope'); near(a.theta, b.theta, 1e-12, 'swap keeps the angle'); }
    near(a.distNum, b.distNum, 1e-13, 'swap keeps the distance'); near(a.distNum, c.distNum, 1e-12, 'translation keeps the distance');
    eq(rs(a.rise), rs(E.rNeg(b.rise)), 'swap negates the rise'); eq(rs(a.run), rs(E.rNeg(b.run)), 'swap negates the run');
    if (a.m && a.ratioN) { const prod = E.rMul(E.rAbs(a.m), a.ratioN); eq(rs(prod), '1/1', '|m| x n = 1'); }
  }
})();

/* 5. independent reference vectors (generated by tests/gen_slope_two_points_vectors.py) */
(function () {
  const file = path.join(__dirname, 'slope_two_points_vectors.json');
  if (!fs.existsSync(file)) { console.log('vectors file not found, skipped'); return; }
  const vecs = JSON.parse(fs.readFileSync(file, 'utf8')); let n = 0;
  vecs.forEach((v, i) => {
    const r = calc(...v.in), o = v.out, id = 'vector ' + i + ' ' + JSON.stringify(v.in);
    ok(r.ok, id + ' parses'); if (!r.ok) return; n++;
    eq(r.status, o.status, id + ' status'); eq(rs(r.rise), o.dy, id + ' rise'); eq(rs(r.run), o.dx, id + ' run');
    if (o.dist !== undefined) near(r.distNum, Number(o.dist), 1e-12, id + ' distance');
    if (o.m !== undefined) { eq(rs(r.m), o.m, id + ' slope'); eq(rs(r.grade), o.grade, id + ' grade'); }
    if (o.theta !== undefined) near(r.theta, Number(o.theta), 1e-12, id + ' angle');
    if (o.ratio !== undefined) eq(rs(r.ratioN), o.ratio, id + ' ratio');
    ok(typeof r.summary === 'string' && r.steps.length >= 2, id + ' has working');
  });
  console.log(n + ' reference vectors checked');
})();

console.log((fail ? 'FAILED' : 'OK') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
