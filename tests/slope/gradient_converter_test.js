'use strict';
/* Tests for slope-geometry-engine.js, Mode 03 (slope, angle and gradient converter).
   Run: node tests/gradient_converter_test.js   (Node 18+, no dependencies) */
const fs = require('fs'), path = require('path');
const E = require(path.join(__dirname, 'slope-geometry-engine.js'));
let pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('FAIL: ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function near(a, b, rel, msg) { ok(Math.abs(a - b) <= Math.abs(b) * rel + 1e-13, msg + ' (got ' + a + ', want ' + b + ')'); }
const cv = (o) => E.convertGradient(o), rs = (r) => r.n.toString() + '/' + r.d.toString();

/* 1. document example: rise 1, run 20 */
(function () {
  const r = cv({ from: 'riserun', a: '1', b: '20' });
  eq(r.fmt.slope, '0.05', 'slope 0.05'); eq(r.fmt.grade, '5%', 'grade 5%'); eq(r.fmt.angleDeg, '2.8624\u00b0', 'angle 2.8624'); eq(r.fmt.ratio, '1 : 20', 'ratio 1:20'); eq(r.fmt.slopeFraction, '1/20', 'exact 1/20'); eq(r.fmt.permille, '50\u2030', 'per mille');
  ok(/Uphill travelling left to right/.test(r.fmt.direction), 'uphill'); eq(r.fmt.oneIn, '1 in 20', '1 in 20');
  [['slope', '0.05'], ['grade', '5'], ['grade', '5%'], ['grade', ' 5 % '], ['ratio', '1']].forEach(([f, a]) => { const q = f === 'ratio' ? cv({ from: f, a, b: '20' }) : cv({ from: f, a }); eq(q.fmt.grade, '5%', f + ' input gives 5%'); eq(q.fmt.ratio, '1 : 20', f + ' input gives 1:20'); eq(q.fmt.angleDeg, '2.8624\u00b0', f + ' input gives the angle'); });
  const a = cv({ from: 'angle', a: '2.862405226111747' }); eq(a.fmt.grade, '\u2248 5%', 'angle input gives 5%'); eq(a.fmt.ratio, '\u2248 1 : 20', 'angle input gives 1:20');
})();

/* 2. special values */
(function () {
  let r = cv({ from: 'angle', a: '45' }); eq(r.fmt.slope, '1', '45 deg is exactly slope 1'); eq(r.approx, false, '45 deg is not approximate'); eq(r.fmt.grade, '100%', '45 deg = 100%'); eq(r.fmt.ratio, '1 : 1', '45 deg = 1:1');
  r = cv({ from: 'angle', a: '-45' }); eq(r.fmt.slope, '-1', '-45 deg'); ok(/Downhill travelling left to right/.test(r.fmt.direction), 'downhill');
  r = cv({ from: 'angle', a: '0' }); eq(r.fmt.slope, '0', '0 deg'); eq(r.fmt.ratio, 'Level', 'level has no ratio'); eq(r.type, 'zero', 'level type');
  r = cv({ from: 'angle', a: '90' }); eq(r.vertical, true, '90 deg vertical'); eq(r.fmt.slope, 'Undefined', 'undefined slope'); eq(r.fmt.grade, 'Undefined', 'undefined grade'); eq(r.fmt.ratio, '1 : 0', 'ratio 1:0'); eq(r.fmt.angleDeg, '90\u00b0', 'angle 90');
  r = cv({ from: 'angle', a: '-90' }); eq(r.vertical, true, '-90 deg vertical'); eq(r.theta, -90, 'theta -90');
  r = cv({ from: 'angle', a: '30' }); near(E.ratToNumber(r.m), 0.5773502691896257, 1e-13, 'tan 30'); near(r.secant, 1.1547005383792515, 1e-13, 'sec 30'); eq(r.fmt.sinPct, '50%', 'sin 30 = 50%');
  r = cv({ from: 'angle', a: '1.5707963267948966', angleUnit: 'rad' }); eq(r.vertical, true, 'pi/2 rad is vertical');
  r = cv({ from: 'angle', a: '100', angleUnit: 'grad' }); eq(r.vertical, true, '100 grad is vertical'); r = cv({ from: 'angle', a: '50', angleUnit: 'grad' }); eq(r.fmt.slope, '1', '50 grad = 45 deg');
  r = cv({ from: 'angle', a: '0.7853981633974483', angleUnit: 'rad' }); eq(r.fmt.slope, '1', 'pi/4 rad');
  r = cv({ from: 'riserun', a: '5', b: '0' }); eq(r.vertical, true, 'run 0 is vertical'); ok(!/NaN|Infinity/.test(JSON.stringify(r.fmt)), 'no NaN or Infinity in output');
  r = cv({ from: 'riserun', a: '-6', b: '-3' }); eq(r.fmt.slope, '2', 'negative over negative'); r = cv({ from: 'riserun', a: '6', b: '-3' }); eq(r.fmt.slope, '-2', 'sign of run counts');
  r = cv({ from: 'riserun', a: '0', b: '7' }); eq(r.type, 'zero', 'zero rise'); r = cv({ from: 'ratio', a: '2', b: '5' }); eq(r.fmt.slope, '0.4', 'ratio 2:5'); eq(r.fmt.ratio, '1 : 2.5', 'normalised to 1:n');
  r = cv({ from: 'grade', a: '250' }); eq(r.fmt.slope, '2.5', 'grade above 100%'); ok(/above 100%/.test(r.warnings.join(' ')), 'grade over 100% notice'); near(r.theta, 68.19859051364818, 1e-13, '250% angle');
  r = cv({ from: 'grade', a: '0.0001' }); ok(rs(r.m) === '1/1000000', 'tiny grade exact'); r = cv({ from: 'grade', a: '-12.5' }); eq(r.fmt.slopeFraction, '-1/8', 'fraction'); eq(r.fmt.ratio, '1 : 8', 'ratio unsigned'); eq(r.fmt.angleDeg, '-7.125\u00b0', 'negative angle');
  r = cv({ from: 'slope', a: '1e10' }); ok(/almost vertical/.test(r.warnings.join(' ')), 'near vertical'); ok(!r.vertical, 'near vertical not treated as vertical');
  r = cv({ from: 'slope', a: '1e-10' }); ok(/almost level/.test(r.warnings.join(' ')), 'near level'); ok(!r.horizontal, 'near level is not zero');
})();

/* 3. scaling, units, dp, DMS */
(function () {
  let r = cv({ from: 'grade', a: '5', scale: '100', unit: 'm' }); eq(r.fmt.scaleRise, '5 m', 'rise over 100 m'); eq(r.fmt.scaleLen, '100.1249 m', 'sloping length'); ok(/in m/.test(r.warnings.join(' ')), 'unit note');
  r = cv({ from: 'slope', a: '3/4', scale: '8' }); eq(r.fmt.scaleRise, '6', 'exact scaling'); eq(r.fmt.scaleLen, '10', '3-4-5');
  r = cv({ from: 'slope', a: '1', dp: 2 }); eq(r.fmt.angleDeg, '45\u00b0', 'dp 2'); r = cv({ from: 'slope', a: '1/3', dp: 8 }); eq(r.fmt.slope, '0.33333333', 'dp 8');
  eq(E.toDMS(2.8624052261, 2), '2\u00b0 51\u2032 44.66\u2033', 'DMS'); eq(E.toDMS(-7.125, 2), '-7\u00b0 7\u2032 30\u2033', 'negative DMS'); eq(E.toDMS(29.99999999999, 2), '30\u00b0 0\u2032 0\u2033', 'DMS carries'); eq(E.toDMS(0, 2), '0\u00b0 0\u2032 0\u2033', 'DMS zero');
  r = cv({ from: 'slope', a: '1' }); eq(r.fmt.angleGrad, '50 grad', 'gradians'); eq(r.fmt.angleRad, '0.7854 rad', 'radians');
  r = cv({ from: 'slope', a: '5', scale: '' }); ok(!r.scaled, 'no scaling when blank');
  r = cv({ from: 'slope', a: '5', scale: 'x' }); ok(!r.ok && r.errors[0].field === 'scale', 'bad scale value');
})();

/* 4. validation */
(function () {
  ['', 'abc', '1,5', '1/0'].forEach((a) => ok(!cv({ from: 'slope', a }).ok, 'rejects "' + a + '"'));
  const big = cv({ from: 'angle', a: '120' }); ok(!big.ok && /between/.test(big.errors[0].message), 'angle over 90 explained'); ok(!cv({ from: 'angle', a: '-91' }).ok, '-91 rejected'); ok(!cv({ from: 'angle', a: '1.6', angleUnit: 'rad' }).ok, '1.6 rad rejected'); ok(!cv({ from: 'angle', a: '101', angleUnit: 'grad' }).ok, '101 grad rejected');
  ok(!cv({ from: 'riserun', a: '0', b: '0' }).ok, 'rise and run both 0'); ok(!cv({ from: 'riserun', a: '1' }).ok, 'run missing'); ok(!cv({ from: 'ratio', a: '0', b: '0' }).ok, 'ratio 0:0');
  eq(cv({ from: 'bogus', a: '1' }).from, 'slope', 'unknown source falls back');
  eq(cv({ from: 'angle', a: '45\u00b0' }).fmt.slope, '1', 'degree sign accepted');
})();

/* 5. round trips: every route to the same slope gives the same representations */
(function () {
  let seed = 5; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let i = 0; i < 300; i++) {
    const n = Math.round((rnd() - 0.5) * 400) || 1, d = 1 + Math.floor(rnd() * 40), base = cv({ from: 'slope', a: n + '/' + d });
    const viaGrade = cv({ from: 'grade', a: E.fracText(base.grade) }), viaAngle = cv({ from: 'angle', a: String(base.theta) });
    eq(rs(viaGrade.m), rs(base.m), 'grade round trip is exact');
    near(E.ratToNumber(viaAngle.m), E.ratToNumber(base.m), 1e-9, 'angle round trip');
    near(E.ratToNumber(base.grade) / 100, E.ratToNumber(base.m), 1e-15, 'grade = 100 m');
    if (base.ratioN) near(E.ratToNumber(base.ratioN) * Math.abs(E.ratToNumber(base.m)), 1, 1e-14, 'n x |m| = 1');
    near(Math.tan(base.theta / E.DEG), E.ratToNumber(base.m), 1e-12, 'tan(angle) = slope');
    near(Math.abs(Math.sin(base.thetaRad)) * 100, Number(base.fmt.sinPct.replace('%', '')), 1e-3, 'sin percent');
  }
})();

/* 6. independent reference vectors */
(function () {
  const file = path.join(__dirname, 'gradient_vectors.json');
  if (!fs.existsSync(file)) { console.log('vectors file not found, skipped'); return; }
  const vecs = JSON.parse(fs.readFileSync(file, 'utf8')); let n = 0;
  const num = (s) => s.indexOf('/') >= 0 ? Number(s.split('/')[0]) / Number(s.split('/')[1]) : Number(s);
  vecs.forEach((v, i) => v.ins.forEach((inp0) => {
    const inp = Object.assign({}, inp0); delete inp.approx; const r = cv(inp), o = v.out, id = 'case ' + i + ' ' + JSON.stringify(inp0);
    ok(r.ok, id + ' ok'); if (!r.ok) return; n++;
    const tol = inp0.approx ? 1e-9 : 1e-13;
    if (!r.vertical) {
      near(E.ratToNumber(r.m), num(o.m), inp0.approx ? 1e-8 : 1e-14, id + ' slope'); near(E.ratToNumber(r.grade), num(o.grade), inp0.approx ? 1e-8 : 1e-14, id + ' grade'); near(E.ratToNumber(r.permille), num(o.permille), inp0.approx ? 1e-8 : 1e-14, id + ' per mille');
      if (o.n !== undefined) near(E.ratToNumber(r.ratioN), num(o.n), inp0.approx ? 1e-8 : 1e-14, id + ' ratio n');
      near(r.secant, Number(o.sec), tol, id + ' secant');
    }
    near(r.theta, Number(o.theta), tol, id + ' angle deg'); near(r.thetaRad, Number(o.rad), tol, id + ' angle rad');
    if (!inp0.approx) exactCheck(r, o, id);
  }));
  function exactCheck(r, o, id) { if (!r.vertical) { eq(rs(r.m), o.m, id + ' exact slope'); eq(rs(r.grade), o.grade, id + ' exact grade'); } }
  console.log(n + ' reference conversions checked');
})();

console.log((fail ? 'FAILED' : 'OK') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
