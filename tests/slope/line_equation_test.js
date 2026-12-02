'use strict';
/* Tests for slope-geometry-engine.js, Mode 04 (line equation).
   Run: node tests/line_equation_test.js   (Node 18+, no dependencies) */
const fs = require('fs'), path = require('path');
const E = require(path.join(__dirname, 'slope-geometry-engine.js'));
let pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('FAIL: ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
const le = (o) => E.lineEquation(o), rs = (r) => r.n.toString() + '/' + r.d.toString();
const sstd = (r) => r.std.A.toString() + ',' + r.std.B.toString() + ',' + r.std.C.toString();

/* 1. the decision document's example: (3,4) and (6,8) */
(function () {
  const r = le({ from: 'points', x1: '3', y1: '4', x2: '6', y2: '8' });
  eq(r.forms.slopeIntercept, 'y = (4/3)x', 'slope-intercept'); eq(r.forms.pointSlope, 'y \u2212 4 = (4/3)(x \u2212 3)', 'point-slope'); eq(r.forms.standard, '4x \u2212 3y = 0', 'standard'); eq(r.forms.general, '4x \u2212 3y = 0', 'general');
  eq(r.fmt.yint, '0', 'y-intercept 0'); eq(r.fmt.xint, '0', 'x-intercept 0'); ok(r.forms.intercept === null, 'no intercept form through the origin'); ok(r.roundTrip.ok, 'round trip'); eq(r.fmt.direction, '(3, 4)', 'direction'); eq(r.fmt.normal, '(4, -3)', 'normal');
  const t = le({ from: 'text', text: 'y - 4 = 4/3 (x - 3)' }); eq(sstd(t), sstd(r), 'typed point-slope gives the same line'); eq(t.forms.slopeIntercept, r.forms.slopeIntercept, 'same slope-intercept');
  eq(sstd(le({ from: 'text', text: '4x - 3y = 0' })), sstd(r), 'typed standard form'); eq(sstd(le({ from: 'text', text: 'y = 4/3x' })), sstd(r), 'typed 4/3x means (4/3)x'); eq(sstd(le({ from: 'text', text: 'y=(4/3)x' })), sstd(r), 'typed (4/3)x');
})();

/* 2. hand-checked conversions */
(function () {
  let r = le({ from: 'slopeint', m: '2', b: '3' }); eq(r.forms.standard, '2x \u2212 y = \u22123', 'y = 2x + 3 standard'); eq(r.forms.general, '2x \u2212 y + 3 = 0', 'general form'); eq(r.forms.intercept, 'x/(\u22121.5) + y/3 = 1', 'intercept form'); eq(r.fmt.xint, '-1.5', 'x-intercept');
  r = le({ from: 'standard', A: '2', B: '3', C: '6' }); eq(r.forms.slopeIntercept, 'y = \u2212(2/3)x + 2', 'standard to slope-intercept'); eq(r.forms.intercept, 'x/3 + y/2 = 1', 'x/3 + y/2 = 1');
  r = le({ from: 'standard', A: '2', B: '0', C: '-5' }); eq(r.vertical, true, 'B = 0 is vertical'); eq(r.forms.vertical, 'x = \u22122.5', 'vertical equation'); ok(r.forms.slopeIntercept === null && r.forms.pointSlope === null, 'no slope forms'); eq(r.fmt.slope, 'Undefined', 'undefined'); eq(r.fmt.direction, '(0, 1)', 'vertical direction reduced'); eq(r.fmt.angle, '90\u00b0', 'angle 90');
  r = le({ from: 'standard', A: '0', B: '4', C: '8' }); eq(r.forms.slopeIntercept, 'y = 2', 'horizontal'); eq(r.fmt.xint, 'None', 'horizontal no x-intercept'); eq(r.fmt.direction, '(1, 0)', 'horizontal direction');
  r = le({ from: 'points', x1: '0', y1: '0', x2: '5', y2: '5' }); eq(r.forms.slopeIntercept, 'y = x', 'y = x'); eq(r.forms.standard, 'x \u2212 y = 0', 'x - y = 0');
  r = le({ from: 'points', x1: '2', y1: '1', x2: '2', y2: '9' }); eq(r.forms.vertical, 'x = 2', 'two points, vertical'); eq(r.fmt.yint, 'None', 'no y-intercept');
  r = le({ from: 'points', x1: '0', y1: '3', x2: '0', y2: '-1' }); ok(/y-axis/.test(r.fmt.yint), 'the y-axis');
  r = le({ from: 'points', x1: '1', y1: '0', x2: '4', y2: '0' }); ok(/x-axis/.test(r.fmt.xint), 'the x-axis'); eq(r.forms.slopeIntercept, 'y = 0', 'the x-axis equation');
  r = le({ from: 'standard', A: '1.5', B: '-0.5', C: '2' }); eq(r.forms.standard, '3x \u2212 y = 4', 'decimals cleared'); r = le({ from: 'standard', A: '-2', B: '-4', C: '-6' }); eq(r.forms.standard, 'x + 2y = 3', 'sign and common factor normalised');
  r = le({ from: 'slopeint', m: '1/2', b: '-3', refx: '4' }); eq(r.forms.pointSlope, 'y + 1 = 0.5(x \u2212 4)', 'reference x gives the point-slope point'); eq(r.refLabel, 'x = 4', 'reference label');
  r = le({ from: 'pointslope', x1: '3', y1: '-2', m: '5' }); eq(r.forms.pointSlope, 'y + 2 = 5(x \u2212 3)', 'point-slope keeps the given point'); eq(r.forms.slopeIntercept, 'y = 5x \u2212 17', 'expanded');
  r = le({ from: 'pointslope', x1: '3', y1: '-2', vertical: true }); eq(r.forms.vertical, 'x = 3', 'vertical from a point');
  eq(r.samples.length, 5, 'five sample points'); r = le({ from: 'slopeint', m: '2', b: '3' }); eq(rs(r.samples[2].y), '3/1', 'sample at x = 0'); eq(rs(r.samples[4].y), '7/1', 'sample at x = 2');
})();

/* 3. the equation parser */
(function () {
  const std = (t) => { const p = E.parseLinearEquation(t); return p.ok ? E.normStd(p.A, p.B, p.C).text : p.code; };
  eq(std('y = 2x + 3'), '2x \u2212 y = \u22123', 'plain'); eq(std('Y = 2X + 3'), '2x \u2212 y = \u22123', 'capitals'); eq(std('2x+3y=6'), '2x + 3y = 6', 'no spaces'); eq(std('2*x + 3*y = 6'), '2x + 3y = 6', 'explicit *'); eq(std('2\u00b7x + 3\u00d7y = 6'), '2x + 3y = 6', 'dot and cross signs');
  eq(std('x/2 + y/3 = 1'), '3x + 2y = 6', 'division by constants'); eq(std('x \u2212 y = 0'), 'x \u2212 y = 0', 'unicode minus'); eq(std('2(x - 3) = y'), '2x \u2212 y = 6', 'brackets'); eq(std('(x - 3)2 = y'), '2x \u2212 y = 6', 'number after bracket');
  eq(std('y = -x'), 'x + y = 0', 'unary minus'); eq(std('y = --x'), 'x \u2212 y = 0', 'double minus'); eq(std('0.5y = 1.5x - 2'), '3x \u2212 y = 4', 'decimals'); eq(std('3 = x'), 'x = 3', 'constant on the left'); eq(std('y = 2/3 x'), '2x \u2212 3y = 0', '2/3 x');
  eq(std('x = 4'), 'x = 4', 'vertical'); eq(std('2x = 6'), 'x = 3', 'reduced vertical'); eq(std('y = x/2 + x/2'), 'x \u2212 y = 0', 'collects terms'); eq(std('y = (1/2)(x + 4)'), 'x \u2212 2y = \u22124', 'fraction times bracket'); eq(std('[x - 1] = y'), 'x \u2212 y = 1', 'square brackets');
  eq(std('3x + 2y = 7'), '3x + 2y = 7', 'standard');
  ['x^2 + y = 1', 'x\u00b2 = y', 'x*y = 1', 'x*x = y', 'y = 1/x', '(x)(y) = 1'].forEach((t) => eq(std(t), 'nonlinear', 'nonlinear: ' + t));
  eq(std('y = 2z'), 'variables', 'other letters'); eq(std('y + 3'), 'no-equals', 'no equals sign'); eq(std('y = 1 = 2'), 'multiple-equals', 'two equals signs'); eq(std('2x + 3 = 2x + 3'), 'identity', '0 = 0'); eq(std('x + 1 = x + 2'), 'contradiction', '0 = 1'); eq(std(''), 'empty', 'empty'); eq(std('y = x/0'), 'zero-divide', 'divide by zero');
  eq(std('y = (2x'), 'syntax', 'missing bracket'); eq(std('y = 2x +'), 'syntax', 'dangling operator'); eq(std('= 5'), 'syntax', 'empty side'); eq(std('y = 1,5x'), 'syntax', 'comma'); eq(std('2 3x = y'), 'syntax', 'two numbers in a row'); eq(std('y = x)'), 'syntax', 'stray bracket');
  ok(typeof E.parseLinearEquation('y = 2x').message === 'undefined', 'ok result has no message'); ok(E.parseLinearEquation('x^2 = y').message.length > 10, 'error has a message');
})();

/* 4. validation */
(function () {
  ok(!le({ from: 'points', x1: '1', y1: '1', x2: '1', y2: '1' }).ok, 'identical points rejected'); ok(/identical/.test(le({ from: 'points', x1: '1', y1: '1', x2: '1', y2: '1' }).errors[0].message), 'identical points message');
  ok(!le({ from: 'standard', A: '0', B: '0', C: '0' }).ok, 'A = B = 0, C = 0'); ok(!le({ from: 'standard', A: '0', B: '0', C: '5' }).ok, 'A = B = 0, C = 5'); ok(!le({ from: 'slopeint', m: '', b: '1' }).ok, 'empty slope'); ok(!le({ from: 'points', x1: 'a', y1: '1', x2: '2', y2: '3' }).ok, 'bad coordinate');
  ok(!le({ from: 'text', text: 'x^2 = y' }).ok, 'nonlinear text rejected'); ok(!le({ from: 'standard', A: '1', B: '1', C: '1', refx: 'q' }).ok, 'bad reference x'); eq(le({ from: 'bogus', x1: '1', y1: '1', x2: '2', y2: '2' }).from, 'points', 'unknown source falls back');
  const bad = le({ from: 'points', x1: '1', y1: '2', x2: '3', y2: '' }); ok(!bad.ok && bad.errors[0].field === 'y2', 'reports the field');
})();

/* 5. properties: every route to one line gives the same whole-number form, and each printed form reads back to it */
(function () {
  let seed = 3; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, ri = (n) => Math.round((rnd() - 0.5) * 2 * n);
  for (let i = 0; i < 250; i++) {
    const x1 = ri(20), y1 = ri(20), dx = ri(9) || 1, dy = ri(9);
    const p = le({ from: 'points', x1: String(x1), y1: String(y1), x2: String(x1 + dx), y2: String(y1 + dy) });
    ok(p.roundTrip.ok, 'round trip ' + p.summary); p.roundTrip.rows.forEach((row) => ok(row.ok, row.name + ' reads back: ' + row.text));
    const m = dy + '/' + dx, ps = le({ from: 'pointslope', x1: String(x1), y1: String(y1), m }), si = le({ from: 'slopeint', m, b: E.fracText(p.line.b) }), st = le({ from: 'standard', A: String(p.std.A), B: String(p.std.B), C: String(p.std.C) }), tx = le({ from: 'text', text: p.forms.standard });
    [ps, si, st, tx].forEach((q) => eq(sstd(q), sstd(p), 'all routes agree'));
    const tx2 = le({ from: 'text', text: p.forms.pointSlope }); eq(sstd(tx2), sstd(p), 'point-slope text agrees');
    p.samples.forEach((s) => eq((p.std.A * s.x.n * 1n / s.x.d + p.std.B * s.y.n / s.y.d).toString() === p.std.C.toString() || E.rCmp(E.rAdd(E.rMul(E.R(p.std.A), s.x), E.rMul(E.R(p.std.B), s.y)), E.R(p.std.C)) === 0, true, 'sample point on the line'));
  }
})();

/* 6. independent reference vectors */
(function () {
  const file = path.join(__dirname, 'line_equation_vectors.json');
  if (!fs.existsSync(file)) { console.log('vectors file not found, skipped'); return; }
  const data = JSON.parse(fs.readFileSync(file, 'utf8')); let n = 0;
  data.cases.forEach((c, i) => {
    const r = le(c.in), id = 'case ' + i + ' ' + JSON.stringify(c.in); ok(r.ok, id + ' ok' + (r.ok ? '' : ' ' + r.errors[0].message)); if (!r.ok) return; n++;
    eq(sstd(r), c.out.std.join(','), id + ' standard form'); if (c.out.vertical !== undefined) eq(r.vertical, !!c.out.vertical, id + ' vertical'); ok(r.roundTrip.ok, id + ' round trip');
    if (c.out.m) eq(rs(r.m), c.out.m, id + ' slope');
  });
  data.bad.forEach((b) => { const p = E.parseLinearEquation(b[0]); if (b[1] === null) ok(p.ok, 'control "' + b[0] + '" parses'); else { ok(!p.ok, 'bad "' + b[0] + '" rejected'); eq(p.code, b[1], 'bad "' + b[0] + '" code'); } });
  console.log(n + ' reference lines checked');
})();

console.log((fail ? 'FAILED' : 'OK') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
