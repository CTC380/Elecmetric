// Run: node tests/test-right-triangle-engine.js
'use strict';
const path = require('path');
const E = require(path.join(__dirname, '..', 'calculators', 'right-triangle-calculator', 'right-triangle-engine.js'));
let pass = 0, fail = 0;
function ok(c, m) { if (c) pass++; else { fail++; console.log('FAIL: ' + m); } }
function near(x, y, t, m) { ok(Math.abs(x - y) <= (t || 1e-9) * Math.max(1, Math.abs(y)), m + ' (got ' + x + ', want ' + y + ')'); }
function throws(fn, m) { try { fn(); fail++; console.log('FAIL (no error): ' + m); } catch (e) { if (e.userMessage) pass++; else { fail++; console.log('FAIL (wrong error): ' + m + ' ' + e); } } }

// 1. CEO note independent test cases
let r = E.solve({ a: 3, b: 4 }).values;
near(r.c, 5, 1e-12, '3-4 c'); near(r.alpha, 36.8699, 1e-6, 'alpha'); near(r.beta, 53.1301, 1e-6, 'beta');
near(r.A, 6, 1e-12, 'area'); near(r.P, 12, 1e-12, 'perimeter'); near(r.h, 2.4, 1e-12, 'altitude');
near(r.r, 1, 1e-12, 'inradius'); near(r.R, 2.5, 1e-12, 'circumradius'); near(r.s, 6, 1e-12, 'semiperimeter');
near(E.solve({ a: 5, b: 12 }).values.c, 13, 1e-12, '5-12-13');
near(E.solve({ a: 8, b: 15 }).values.c, 17, 1e-12, '8-15-17');
near(E.solve({ c: 13, a: 5 }).values.b, 12, 1e-12, 'c=13 a=5');
// 45-45-90
r = E.solve({ a: 1, alpha: 45 }).values; near(r.b, 1, 1e-12, '45 equal legs'); near(r.c, Math.SQRT2, 1e-12, '45 hyp');
// 30-60-90 : 1 : sqrt3 : 2
r = E.solve({ a: 1, alpha: 30 }).values; near(r.b, Math.sqrt(3), 1e-12, '30-60-90 b'); near(r.c, 2, 1e-12, '30-60-90 c');

// 2. round trip: every supported pair from random triangles
const keys = ['a', 'b', 'c', 'alpha', 'beta', 'h', 'A', 'P'];
let seed = 12345; const rnd = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
let pairsTested = {};
for (let n = 0; n < 400; n++) {
  const a = 0.1 + rnd() * 50, b = 0.1 + rnd() * 50;
  const t = E.fromLegs(a, b);
  for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
    const k1 = keys[i], k2 = keys[j];
    if ((k1 === 'alpha' || k1 === 'beta') && (k2 === 'alpha' || k2 === 'beta')) continue;
    const inp = {}; inp[k1] = t[k1]; inp[k2] = t[k2];
    let res;
    try { res = E.solve(inp); } catch (e) { fail++; console.log('FAIL solve ' + k1 + '+' + k2 + ' a=' + a + ' b=' + b + ': ' + e.message); continue; }
    pairsTested[k1 + '+' + k2] = 1;
    const v = res.values;
    const sameLabel = Math.abs(v.a - t.a) < 1e-6 * t.c && Math.abs(v.b - t.b) < 1e-6 * t.c;
    const mirror = Math.abs(v.a - t.b) < 1e-6 * t.c && Math.abs(v.b - t.a) < 1e-6 * t.c;
    // the two inputs must be reproduced exactly (up to labelling for ambiguous pairs)
    ok(sameLabel || (res.notes.length && mirror), 'round trip ' + k1 + '+' + k2 + ' a=' + a.toFixed(3) + ' b=' + b.toFixed(3));
    ok(res.checks.every(c => c.pass), 'verification checks ' + k1 + '+' + k2);
  }
}
ok(Object.keys(pairsTested).length === 27, 'all 27 pairs covered, got ' + Object.keys(pairsTested).length);

// 3. rejections
throws(() => E.solve({ alpha: 30, beta: 60 }), 'two angles not enough');
throws(() => E.solve({ a: 3 }), 'one value');
throws(() => E.solve({ a: 3, b: 4, c: 5 }), 'three values');
throws(() => E.solve({ a: 5, c: 3 }), 'leg longer than hyp');
throws(() => E.solve({ a: 3, c: 3 }), 'leg equals hyp');
throws(() => E.solve({ a: -1, b: 2 }), 'negative');
throws(() => E.solve({ a: 0, b: 2 }), 'zero');
throws(() => E.solve({ a: 3, alpha: 90 }), 'alpha 90');
throws(() => E.solve({ a: 3, alpha: 0 }), 'alpha 0');
throws(() => E.solve({ c: 10, A: 30 }), 'area > c^2/4');
throws(() => E.solve({ c: 10, h: 6 }), 'h > c/2');
throws(() => E.solve({ a: 3, h: 3 }), 'h = a');
throws(() => E.solve({ c: 10, P: 30 }), 'P too big');
throws(() => E.solve({ c: 10, P: 15 }), 'P <= 2c');
throws(() => E.solve({ a: NaN, b: 2 }), 'NaN');

// 4. ambiguity flagged, a <= b
r = E.solve({ c: 5, A: 6 }); ok(r.notes.length === 1, 'ambiguity note'); near(r.values.a, 3, 1e-9, 'c+A a'); near(r.values.b, 4, 1e-9, 'c+A b');
r = E.solve({ c: 10, A: 25 }); near(r.values.a, r.values.b, 1e-6, 'A=c^2/4 isosceles');

// 5. angle parsing
near(E.parseAngle('pi/3', 'deg'), 60, 1e-12, 'pi/3'); near(E.parseAngle('\u03C0/4', 'rad'), 45, 1e-12, 'unicode pi/4');
near(E.parseAngle('2pi/3', 'deg'), 120, 1e-12, '2pi/3'); near(E.parseAngle('1.0471975512', 'rad'), 60, 1e-8, 'rad number');
near(E.parseAngle('30\u00B0', 'rad'), 30, 1e-12, 'degree sign forces deg'); near(E.parseAngle('45', 'deg'), 45, 0, 'deg');
near(E.parseAngle('(pi+pi/2)/3', 'rad'), 90, 1e-12, 'brackets');
ok(isNaN(E.parseAngle('abc', 'deg')), 'junk angle'); ok(isNaN(E.parseAngle('3+', 'deg')), 'dangling op'); ok(isNaN(E.parseAngle('alert(1)', 'deg')), 'no code execution');
near(E.parseNumber('1/4'), 0.25, 1e-12, 'fraction number'); ok(isNaN(E.parseNumber('')), 'empty');

// 6. extreme proportions stay finite
r = E.solve({ a: 1e-6, b: 1e6 }).values; ok(isFinite(r.alpha) && r.alpha > 0 && r.beta < 90, 'extreme ratio');
near(r.alpha + r.beta, 90, 1e-12, 'extreme angles add to 90');


// 7. Mode 02 geometry breakdown
{
  const v = E.solve({ a: 3, b: 4 }).values, g = E.geometry(v), by = {}; g.forEach(x => by[x.key] = x);
  near(by.A.value, 6, 1e-12, 'geo A'); near(by.P.value, 12, 1e-12, 'geo P'); near(by.s.value, 6, 1e-12, 'geo s');
  near(by.h.value, 2.4, 1e-12, 'geo h'); near(by.r.value, 1, 1e-12, 'geo r'); near(by.R.value, 2.5, 1e-12, 'geo R');
  ok(by.A.kind === 'area' && g.length === 6, 'geo kinds');
  ok(E.geometryChecks(v).every(c => c.pass), 'geo checks 3-4-5');
  for (let i = 0; i < 200; i++) { const t = E.fromLegs(0.1 + rnd() * 90, 0.1 + rnd() * 90); ok(E.geometryChecks(t).every(c => c.pass), 'geo checks random'); }
  near(E.convertLength(1, 'm', 'cm'), 100, 1e-12, 'm->cm'); near(E.convertLength(12, 'in', 'ft'), 1, 1e-12, 'in->ft');
  near(E.convertLength(5, '', 'm'), 5, 0, 'no unit no change'); near(E.convertLength(1, 'km', 'mm'), 1e6, 1e-9, 'km->mm');
}

// 8. Mode 03 trigonometry
{
  let q = E.trig(30); near(q.sin, 0.5, 1e-12, 'sin30'); near(q.cos, Math.sqrt(3) / 2, 1e-12, 'cos30'); near(q.tan, 1 / Math.sqrt(3), 1e-12, 'tan30');
  near(q.csc, 2, 1e-12, 'csc30'); ok(q.quadrant === 'Quadrant I' && q.reference === 30, 'Q1');
  q = E.trig(45); near(q.sin, q.cos, 1e-12, 'sin45=cos45'); near(q.tan, 1, 1e-12, 'tan45');
  q = E.trig(90); ok(q.tan === null && q.sec === null, 'tan90 undefined'); ok(q.cos === 0 && q.sin === 1, 'cos90 exactly 0'); ok(q.cot === 0, 'cot90 0');
  q = E.trig(180); ok(q.sin === 0 && q.cos === -1 && q.cot === null && q.csc === null, '180');
  q = E.trig(150); ok(q.quadrant === 'Quadrant II' && Math.abs(q.reference - 30) < 1e-12, 'Q2'); near(q.sin, 0.5, 1e-12, 'sin150');
  q = E.trig(210); ok(q.quadrant === 'Quadrant III' && Math.abs(q.reference - 30) < 1e-12, 'Q3'); ok(q.sin < 0 && q.cos < 0 && q.tan > 0, 'Q3 signs');
  q = E.trig(-30); ok(q.quadrant === 'Quadrant IV' && Math.abs(q.normalised - 330) < 1e-12, 'negative angle'); near(q.sin, -0.5, 1e-12, 'sin-30');
  q = E.trig(720); ok(q.normalised === 0, '720 wraps');
  // identities on random angles
  for (let i = 0; i < 300; i++) { const d = rnd() * 1440 - 720, t = E.trig(d); near(t.sin * t.sin + t.cos * t.cos, 1, 1e-12, 'sin2+cos2'); }
  // inverse
  let i1 = E.inverse('sin', 0.5); near(i1.principal, 30, 1e-12, 'asin .5'); ok(i1.solutions.length === 2 && Math.abs(i1.solutions[0] - 30) < 1e-9 && Math.abs(i1.solutions[1] - 150) < 1e-9, 'sin sols');
  i1 = E.inverse('cos', 0.5); near(i1.principal, 60, 1e-12, 'acos .5'); ok(Math.abs(i1.solutions[1] - 300) < 1e-9, 'cos sols');
  i1 = E.inverse('tan', 1); near(i1.principal, 45, 1e-12, 'atan 1'); ok(Math.abs(i1.solutions[1] - 225) < 1e-9, 'tan sols');
  i1 = E.inverse('tan', -1); near(i1.principal, -45, 1e-12, 'atan -1'); ok(i1.acute === null && Math.abs(i1.solutions[0] - 135) < 1e-9, 'tan -1 sols');
  i1 = E.inverse('sin', 1); ok(i1.solutions.length === 1 && i1.principal === 90, 'asin 1 single'); i1 = E.inverse('cos', -1); ok(i1.solutions.length === 1 && i1.principal === 180, 'acos -1');
  i1 = E.inverse('cos', 0); near(i1.principal, 90, 1e-12, 'acos 0');
  throws(() => E.inverse('sin', 1.5), 'asin domain'); throws(() => E.inverse('cos', -2), 'acos domain'); throws(() => E.inverse('sin', NaN), 'inverse NaN');
  for (let i = 0; i < 300; i++) { const v = rnd() * 2 - 1; const r1 = E.inverse('sin', v); r1.solutions.forEach(s => near(Math.sin(s * Math.PI / 180), v, 1e-9, 'sin round trip')); const r2 = E.inverse('cos', v); r2.solutions.forEach(s => near(Math.cos(s * Math.PI / 180), v, 1e-9, 'cos round trip')); const r3 = E.inverse('tan', v * 20); r3.solutions.forEach(s => near(Math.tan(s * Math.PI / 180), v * 20, 1e-7, 'tan round trip')); }
  // DMS
  let d = E.toDMS(36.8699, 2); ok(d.d === 36 && d.m === 52 && Math.abs(d.s - 11.64) < 1e-9, 'toDMS 36.8699: ' + d.text);
  d = E.toDMS(30, 2); ok(d.d === 30 && d.m === 0 && d.s === 0, 'toDMS 30');
  d = E.toDMS(29.99999999, 2); ok(d.d === 30 && d.m === 0 && d.s === 0, 'toDMS carry seconds to degrees: ' + d.text);
  d = E.toDMS(10.5, 0); ok(d.d === 10 && d.m === 30 && d.s === 0, 'toDMS 10.5');
  d = E.toDMS(-12.5083333, 1); ok(d.neg && d.d === 12 && d.m === 30 && Math.abs(d.s - 30) < 0.11, 'toDMS negative');
  for (let i = 0; i < 300; i++) { const x = rnd() * 360 - 180, dd = E.toDMS(x, 3); const back = (dd.neg ? -1 : 1) * (dd.d + dd.m / 60 + dd.s / 3600); near(back, x, 1e-6, 'DMS round trip'); ok(dd.m < 60 && dd.s < 60, 'DMS ranges'); }
  near(E.parseDMS('36\u00B0 52\u2032 11.64\u2033'), 36.8699, 1e-6, 'parse symbols'); near(E.parseDMS('36 52 11.64'), 36.8699, 1e-6, 'parse spaces');
  near(E.parseDMS('36:52:11.64'), 36.8699, 1e-6, 'parse colons'); near(E.parseDMS('36d52m11.64s'), 36.8699, 1e-6, 'parse letters');
  near(E.parseDMS('-12 30 0'), -12.5, 1e-12, 'parse negative'); near(E.parseDMS('45.5'), 45.5, 1e-12, 'parse decimal'); near(E.parseDMS('45\u00B0'), 45, 0, 'parse degree sign');
  near(E.parseDMS('30 30'), 30.5, 1e-12, 'parse deg min');
  ['36 60 0', '36 52 60', '1 2 3 4', 'abc', '', '36.5 30 0', '5-3', '36 52.5 10'].forEach(b => ok(isNaN(E.parseDMS(b)), 'reject DMS "' + b + '"'));
  // sides
  let sd = E.anglesFromSides({ a: 3, b: 4 }); near(sd.alpha, 36.8699, 1e-6, 'sides alpha'); near(sd.ratios[0].value, 0.6, 1e-12, 'sin alpha 3/5'); near(sd.ratios[2].value, 0.75, 1e-12, 'tan alpha');
  throws(() => E.anglesFromSides({ a: 5, c: 3 }), 'sides invalid');
}

// 9. Mode 04 special triangles
{
  const S3 = Math.sqrt(3);
  let q = E.special30(1, 'short'); near(q.a, 1, 1e-12, '30 short'); near(q.b, S3, 1e-12, '30 long'); near(q.c, 2, 1e-12, '30 hyp');
  near(q.alpha, 30, 1e-12, '30 alpha'); near(q.beta, 60, 1e-12, '30 beta');
  q = E.special30(10, 'hyp'); near(q.a, 5, 1e-12, 'hyp10 short'); near(q.b, 5 * S3, 1e-12, 'hyp10 long');
  q = E.special30(S3, 'long'); near(q.a, 1, 1e-12, 'long sqrt3 -> short 1'); near(q.c, 2, 1e-12, 'long -> hyp 2');
  q = E.special45(1, 'leg'); near(q.c, Math.SQRT2, 1e-12, '45 hyp'); near(q.alpha, 45, 1e-12, '45 angle'); near(q.a, q.b, 0, '45 equal legs');
  q = E.special45(10, 'hyp'); near(q.a, 10 / Math.SQRT2, 1e-12, '45 from hyp'); near(q.A, 25, 1e-12, '45 area hyp10 = 25');
  q = E.triple345(1, 'a'); near(q.b, 4 / 3, 1e-12, '345 from a'); near(q.c, 5 / 3, 1e-12, '345 c');
  q = E.triple345(10, 'c'); near(q.a, 6, 1e-12, '345 c=10 a'); near(q.b, 8, 1e-12, '345 c=10 b'); ok(q.whole, '6-8-10 whole');
  q = E.triple345(7, 'b'); ok(!q.whole, '7 on b not whole');
  for (let i = 0; i < 200; i++) { const v = 0.1 + rnd() * 100;
    ['short', 'long', 'hyp'].forEach(w => { const r = E.special30(v, w); near(r.b / r.a, S3, 1e-12, '30 ratio'); near(r.c / r.a, 2, 1e-12, '30 ratio c'); near(r.alpha, 30, 1e-9, '30 angle'); });
    ['leg', 'hyp'].forEach(w => { const r = E.special45(v, w); near(r.c / r.a, Math.SQRT2, 1e-12, '45 ratio'); }); }
  throws(() => E.special30(0, 'short'), 'special zero'); throws(() => E.special30(-1, 'hyp'), 'special negative'); throws(() => E.special45(NaN, 'leg'), 'special NaN'); throws(() => E.special30(1, 'x'), 'bad which');
  // squareness
  let s = E.squareness(3, 4, 5); near(s.angle, 90, 1e-9, 'square 90'); near(s.offset, 0, 1e-9, 'no offset'); near(s.diagonalDifference, 0, 1e-12, 'diag ok');
  s = E.squareness(3, 4, 5.05, 0.01); ok(s.angle > 90 && s.errorDeg > 0 && s.offset < 0, 'long diagonal means obtuse: ' + s.angle); ok(s.withinTolerance === false, 'out of tolerance');
  s = E.squareness(3000, 4000, 5000.5, 5); ok(Math.abs(s.offset) < 5 === s.withinTolerance, 'tol logic'); ok(Math.abs(s.errorDeg) < 0.02 && Math.abs(s.errorDeg) > 0.01, 'small error deg');
  s = E.squareness(3, 4, 4.95); ok(s.angle < 90 && s.offset > 0, 'short diagonal means acute');
  // exact: offset reproduces for a known skew angle
  { const th = 91 * Math.PI / 180, a = 3, b = 4, d = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(th)); const r2 = E.squareness(a, b, d); near(r2.angle, 91, 1e-9, 'recovers 91 degrees'); near(r2.offset, b * Math.cos(th), 1e-9, 'offset formula'); }
  throws(() => E.squareness(3, 4, 8), 'impossible triangle'); throws(() => E.squareness(3, 4, 0.5), 'too short'); throws(() => E.squareness(0, 4, 5), 'zero leg'); throws(() => E.squareness(3, 4, 5, -1), 'negative tol');
}

// 10. Mode 05 altitudes and radii
{
  const v = E.solve({ a: 3, b: 4 }).values, g = E.radii(v);
  near(g.h, 2.4, 1e-12, 'alt hyp'); near(g.onA, 4, 0, 'alt onto a is b'); near(g.onB, 3, 0, 'alt onto b is a');
  near(g.p, 1.8, 1e-12, 'segment p'); near(g.q, 3.2, 1e-12, 'segment q'); near(g.r, 1, 1e-12, 'r'); near(g.R, 2.5, 1e-12, 'R');
  near(g.rCirc, 2 * Math.PI, 1e-12, 'incircle circ'); near(g.RCirc, 5 * Math.PI, 1e-12, 'circumcircle circ'); near(g.rArea, Math.PI, 1e-12, 'incircle area');
  near(g.tanA, 3, 1e-12, 'tangent A'); near(g.tanB, 2, 1e-12, 'tangent B'); near(g.tanC, 1, 1e-12, 'tangent C');
  near(g.OI * g.OI, 6.25 - 5, 1e-12, 'OI^2 = R^2-2Rr'); near(g.ratio, 2.5, 1e-12, 'R/r');
  ok(E.radiiChecks(v).every(c => c.pass), 'radii checks 3-4-5');
  const iso = E.radii(E.fromLegs(1, 1)); near(iso.ratio, 1 + Math.SQRT2, 1e-12, 'R/r min at 45-45-90');
  for (let i = 0; i < 300; i++) { const t = E.fromLegs(0.1 + rnd() * 80, 0.1 + rnd() * 80); ok(E.radiiChecks(t).every(c => c.pass), 'radii checks random'); ok(E.radii(t).ratio >= 1 + Math.SQRT2 - 1e-9, 'ratio bound'); }
  // solveWithRadii round trips
  const rk = ['a', 'b', 'c', 'alpha', 'beta', 'A', 'P'];
  let pairs = {};
  for (let n = 0; n < 200; n++) {
    const t = E.fromLegs(0.2 + rnd() * 40, 0.2 + rnd() * 40);
    const cases = [];
    rk.forEach(k => cases.push(['r', k]));
    ['a', 'b', 'alpha', 'beta', 'h', 'A', 'P'].forEach(k => cases.push(['R', k]));
    cases.push(['r', 'R']);
    cases.forEach(cs => {
      const inp = {}; inp[cs[0]] = t[cs[0]]; inp[cs[1]] = t[cs[1]];
      let res; try { res = E.solveWithRadii(inp); } catch (e) { fail++; console.log('FAIL radii solve ' + cs.join('+') + ': ' + e.message); return; }
      pairs[cs.join('+')] = 1;
      const w = res.values, same = Math.abs(w.a - t.a) < 1e-6 * t.c && Math.abs(w.b - t.b) < 1e-6 * t.c, mir = Math.abs(w.a - t.b) < 1e-6 * t.c && Math.abs(w.b - t.a) < 1e-6 * t.c;
      ok(same || (res.notes.length && mir), 'radii round trip ' + cs.join('+'));
      ok(res.checks.every(c => c.pass), 'radii verify ' + cs.join('+'));
    });
  }
  ok(Object.keys(pairs).length === 15, 'all 15 radius pairs, got ' + Object.keys(pairs).length);
  throws(() => E.solveWithRadii({ R: 5, c: 10 }), 'R with c'); throws(() => E.solveWithRadii({ r: 1, h: 2 }), 'r with h');
  throws(() => E.solveWithRadii({ r: 1, R: 2 }), 'R too small vs r'); throws(() => E.solveWithRadii({ r: 3, a: 5 }), 'leg <= 2r');
  throws(() => E.solveWithRadii({ r: 5, c: 10 }), 'r too big for c'); throws(() => E.solveWithRadii({ r: 1 }), 'one value'); throws(() => E.solveWithRadii({ r: 1, R: 3, a: 4 }), 'three values');
  throws(() => E.solveWithRadii({ r: -1, a: 4 }), 'negative r'); throws(() => E.solveWithRadii({ R: 0, a: 4 }), 'zero R');
  near(E.solveWithRadii({ a: 3, b: 4 }).values.c, 5, 1e-12, 'falls back to solve');
  near(E.solveWithRadii({ r: 1, R: 2.5 }).values.a, 3, 1e-9, 'r=1 R=2.5 -> 3-4-5');
}

// 11. Mode 06 Pythagorean triples
{
  // brute force reference
  function brute(maxC) { const o = []; for (let c = 1; c <= maxC; c++) for (let a = 1; a < c; a++) { const b2 = c * c - a * a, b = Math.round(Math.sqrt(b2)); if (b * b === b2 && a < b) o.push([a, b, c]); } return o; }
  const ref = brute(300), got = E.listByHypotenuse(300);
  ok(got.length === ref.length, 'triple count c<=300: ' + got.length + ' vs ' + ref.length);
  const key = t => t.a + ',' + t.b + ',' + t.c;
  const refSet = new Set(ref.map(r => r.join(','))); ok(got.every(t => refSet.has(key(t))) && new Set(got.map(key)).size === got.length, 'same triples, no duplicates');
  ok(E.listByHypotenuse(100).length === 52, 'known: 52 triples with c <= 100');
  ok(E.listByHypotenuse(100, { primitiveOnly: true }).length === 16, 'known: 16 primitive triples with c <= 100');
  ok(E.listByHypotenuse(1000, { primitiveOnly: true }).length === 158, 'known: 158 primitive with c <= 1000, got ' + E.listByHypotenuse(1000, { primitiveOnly: true }).length);
  ok(E.listByHypotenuse(300).every(t => t.a * t.a + t.b * t.b === t.c * t.c && t.a < t.b), 'all valid and ordered');
  ok(E.listByHypotenuse(300).every(t => t.primitive === (E.gcd(E.gcd(t.a, t.b), t.c) === 1)), 'primitive flag correct');
  let rng = E.listByHypotenuse(100, { minC: 50 }); ok(rng.every(t => t.c >= 50 && t.c <= 100) && rng.length === 52 - E.listByHypotenuse(49).length, 'min c filter');
  ok(E.listByHypotenuse(4).length === 0 && E.listByHypotenuse(5).length === 1, 'tiny ranges');
  { const l = E.listByHypotenuse(500); for (let i = 1; i < l.length; i++) ok(l[i - 1].c < l[i].c || (l[i - 1].c === l[i].c && l[i - 1].a <= l[i].a), 'sorted'); }
  throws(() => E.listByHypotenuse(0), 'max 0'); throws(() => E.listByHypotenuse(10, { minC: 20 }), 'min > max'); throws(() => E.listByHypotenuse(12.5), 'non integer'); throws(() => E.listByHypotenuse(1e7), 'too large');
  // euclid
  let e = E.fromEuclid(2, 1); ok(e.a === 3 && e.b === 4 && e.c === 5 && e.primitive, 'euclid 2,1'); e = E.fromEuclid(3, 2, 2); ok(e.a === 10 && e.b === 24 && e.c === 26 && !e.primitive, 'euclid 3,2,k2');
  e = E.fromEuclid(4, 2); ok(e.a === 12 && e.b === 16 && e.c === 20 && !e.primitive && !e.generatesPrimitiveBase, 'euclid 4,2 (not coprime)');
  e = E.fromEuclid(5, 2); ok(e.a === 21 && e.b === 20 === false || (e.a === 20 && e.b === 21 && e.c === 29 && e.primitive), 'euclid 5,2');
  e = E.fromEuclid(3, 1); ok(e.a === 6 && e.b === 8 && e.c === 10 && !e.primitive, 'euclid 3,1 both odd');
  throws(() => E.fromEuclid(2, 2), 'm=n'); throws(() => E.fromEuclid(1, 2), 'm<n'); throws(() => E.fromEuclid(3, 0), 'n=0'); throws(() => E.fromEuclid(3.5, 1), 'non-int m'); throws(() => E.fromEuclid(3, 2, 0), 'k=0');
  // check
  let c = E.checkTriple(5, 3, 4); ok(c.pythagorean && c.primitive && c.k === 1 && c.m === 2 && c.n === 1 && c.euclidOk, 'check 3-4-5 any order');
  c = E.checkTriple(30, 40, 50); ok(c.pythagorean && !c.primitive && c.k === 10 && c.base.join() === '3,4,5', 'check 30-40-50');
  c = E.checkTriple(7, 24, 25); ok(c.primitive && c.m === 4 && c.n === 3, 'check 7-24-25');
  c = E.checkTriple(3, 4, 6); ok(!c.pythagorean, 'not a triple'); c = E.checkTriple(1, 1, Math.SQRT2); ok(c.pythagorean && !c.integers, 'real-number right triangle is not an integer triple');
  c = E.checkTriple(2, 3, 4); ok(!c.hypotenuseIsInteger, '2,3 not integer hyp'); throws(() => E.checkTriple(0, 4, 5), 'zero side');
  for (const t of E.listByHypotenuse(2000)) { const r = E.checkTriple(t.c, t.a, t.b); if (!(r.pythagorean && r.euclidOk && r.k === t.k)) { fail++; console.log('FAIL check/decompose', t); break; } else pass++; }
  // findBySide vs brute force
  for (let n = 1; n <= 150; n++) {
    // Linear-time independent reference (the old brute(2n^2) scan was O(n^5) overall and took minutes on CI).
    // Leg n: n^2 = (c-b)(c+b) = d*e with d < e, same parity, so c = (d+e)/2 and b = (e-d)/2.
    // Hypotenuse n: try every shorter leg a and test whether n^2 - a^2 is a perfect square.
    const expect = new Set();
    for (let d = 1; d * d < n * n; d++) {
      if ((n * n) % d) continue;
      const e = (n * n) / d; if ((d + e) % 2) continue;
      const c = (d + e) / 2, b = (e - d) / 2, lo = Math.min(n, b), hi = Math.max(n, b);
      expect.add('leg:' + lo + ',' + hi + ',' + c);
    }
    for (let a = 1; a < n; a++) { const b2 = n * n - a * a, b = Math.round(Math.sqrt(b2)); if (b * b === b2 && a < b) expect.add('hypotenuse:' + a + ',' + b + ',' + n); }
    const res = E.findBySide(n), have = new Set(res.map(t => t.role + ':' + t.a + ',' + t.b + ',' + t.c));
    ok(res.length === have.size, 'no duplicates for ' + n);
    ok(res.length === expect.size && [...expect].every(k => have.has(k)), 'findBySide ' + n + ': ' + res.length + ' vs ' + expect.size);
  }
  ok(E.findBySide(1).length === 0 && E.findBySide(2).length === 0, 'no triples for 1 and 2');
  ok(E.findBySide(3).length === 1 && E.findBySide(5).filter(t => t.role === 'hypotenuse').length === 1, 'sides 3 and 5');
  ok(E.findBySide(65).filter(t => t.role === 'hypotenuse').length === 4, '65 is the hypotenuse of 4 triples');
  ok(E.findBySide(1e6).every(t => BigInt(t.a) ** 2n + BigInt(t.b) ** 2n === BigInt(t.c) ** 2n), 'large side all valid (BigInt check)');
  ok(E.findBySide(999983).length >= 1, 'large prime side');
  throws(() => E.findBySide(0), 'side 0'); throws(() => E.findBySide(2.5), 'side non-int'); throws(() => E.findBySide(1e7), 'side too large');
}

// 12. Mode 07 engineering applications
{
  // slope solver: roof 6-in-12 pitch with a 4 m run
  let r = E.slopeSolve({ run: 4, pitch12: 6 }); near(r.values.rise, 2, 1e-12, 'pitch 6:12 rise'); near(r.values.slopePct, 50, 1e-12, 'pitch 6:12 = 50%'); near(r.values.angle, 26.565051177, 1e-8, '6:12 angle'); near(r.values.length, Math.hypot(4, 2), 1e-12, 'rafter');
  r = E.slopeSolve({ rise: 1, run: 12 }); near(r.values.ratio, 12, 1e-12, '1:12 ratio'); near(r.values.slopePct, 100 / 12, 1e-9, '1:12 percent'); near(r.values.angle, 4.763641691, 1e-8, '1:12 angle');
  r = E.slopeSolve({ run: 3, ratio: 12 }); near(r.values.rise, 0.25, 1e-12, 'ratio rise');
  r = E.slopeSolve({ length: 10, angle: 30 }); near(r.values.rise, 5, 1e-12, 'angle+length rise'); near(r.values.run, 10 * Math.cos(Math.PI / 6), 1e-12, 'angle+length run');
  r = E.slopeSolve({ rise: 0.9, slopePct: 8.3333333333 }); near(r.values.run, 10.8, 1e-6, 'rise + slope%');
  r = E.slopeSolve({ rise: 2, length: 5 }); near(r.values.run, Math.sqrt(21), 1e-12, 'rise + length');
  throws(() => E.slopeSolve({ angle: 30, slopePct: 50 }), 'two angle-like'); throws(() => E.slopeSolve({ rise: 1 }), 'one value'); throws(() => E.slopeSolve({ rise: 1, run: 2, length: 3 }), 'three'); throws(() => E.slopeSolve({ rise: 5, length: 3 }), 'rise > length'); throws(() => E.slopeSolve({ run: 1, angle: 90 }), 'angle 90'); throws(() => E.slopeSolve({ rise: -1, run: 2 }), 'negative');
  for (let i = 0; i < 300; i++) { const rise = 0.1 + rnd() * 20, run = 0.1 + rnd() * 20, tt = E.fromLegs(rise, run);
    [['slopePct', tt.a / tt.b * 100], ['ratio', tt.b / tt.a], ['pitch12', 12 * tt.a / tt.b], ['angle', tt.alpha]].forEach(([k, val]) => { const q = { run: run }; q[k] = val; near(E.slopeSolve(q).values.rise, rise, 1e-9, 'slope round trip ' + k); }); }
  // ladder: 3 m ladder reaching 2.8 m (CEO note example)
  let l = E.ladder({ L: 3, H: 2.8 }); near(l.ladder.D, Math.sqrt(9 - 7.84), 1e-12, 'ladder base distance'); near(l.ladder.theta, Math.asin(2.8 / 3) / (Math.PI / 180), 1e-9, 'ladder angle'); ok(l.ladder.status === 'shallow' && Math.abs(l.ladder.theta - 69.0) < 0.1, '2.8 of 3 is a shallow 69 degrees');
  l = E.ladder({ L: 4, theta: 75.5225 }); near(l.ladder.D, 1, 1e-4, 'ideal ladder base'); ok(l.ladder.status === 'near', 'near ideal'); near(l.ladder.recommendedAngle, 75.522487, 1e-6, 'recommended angle');
  l = E.ladder({ L: 5, D: 3 }); ok(l.ladder.status === 'shallow' && Math.abs(l.ladder.theta - 53.1301) < 1e-3, 'shallow ladder'); near(l.ladder.baseDeviation, 3 - 1.25, 1e-12, 'base deviation');
  l = E.ladder({ L: 4, D: 0.5 }); ok(l.ladder.status === 'steep', 'steep ladder when foot too close'); l = E.ladder({ H: 4, D: 1 }); near(l.ladder.L, Math.sqrt(17), 1e-12, 'ladder from H, D'); throws(() => E.ladder({ L: 3, H: 4 }), 'reach above length'); throws(() => E.ladder({ L: 3 }), 'ladder one value'); throws(() => E.ladder({ L: 3, H: 2, D: 1 }), 'ladder 3 values');
  // box
  let b = E.boxDiagonal(0.8, 2.0, 0.6); near(b.widthHeight, Math.hypot(0.8, 2), 1e-12, 'face diag'); near(b.space, Math.sqrt(0.64 + 4 + 0.36), 1e-12, 'space diag'); near(b.volume, 0.96, 1e-12, 'volume'); throws(() => E.boxDiagonal(0, 1, 1), 'box zero');
  let dc = E.diagonalCheck(600, 800, 1002, 3); near(dc.expected, 1000, 1e-12, 'enclosure expected'); ok(dc.within && dc.difference === 2, 'within tol'); ok(E.diagonalCheck(600, 800, 1005, 3).within === false, 'out of tol'); throws(() => E.diagonalCheck(600, 800, 0), 'diag zero');
  // foundation: build exact parallelogram from a known skew angle
  for (let i = 0; i < 200; i++) { const L = 1 + rnd() * 20, W = 1 + rnd() * 20, th = (80 + rnd() * 20) * Math.PI / 180;
    const d1 = Math.sqrt(L * L + W * W - 2 * L * W * Math.cos(th)), d2 = Math.sqrt(L * L + W * W + 2 * L * W * Math.cos(th));
    const f = E.foundationCheck(L, W, d1, d2); near(f.angle, th * 180 / Math.PI, 1e-7, 'foundation angle recovered'); ok(Math.abs(f.closureRelative) < 1e-9, 'closure zero for true parallelogram'); }
  let fc = E.foundationCheck(6, 8, 10, 10, 0.005); near(fc.angle, 90, 1e-9, 'true rectangle'); ok(fc.within && fc.diagonalMismatch === 0, 'rect within'); 
  fc = E.foundationCheck(6, 8, 10.02, 9.98, 0.01); ok(fc.within === false && Math.abs(fc.angleError) > 0, 'skewed out of tol'); 
  fc = E.foundationCheck(6, 8, 10, 10.3); ok(Math.abs(fc.closureRelative) > 0.001, 'closure flags inconsistent sides'); throws(() => E.foundationCheck(1, 1, 5, 0.1), 'impossible shape'); throws(() => E.foundationCheck(6, 8, 10, 10, -1), 'neg tol');
  // cable
  let cb = E.cableDisplacement(6, 8, 0); near(cb.straight, 10, 1e-12, 'cable straight 6-8'); near(cb.routed, 14, 1e-12, 'cable routed'); near(cb.extraFromRouting, 4, 1e-12, 'routing extra'); near(cb.planningLength, 14, 1e-12, 'no allowance');
  cb = E.cableDisplacement(10, 5, 2, { slackPct: 10, endAllowance: 1.5, ends: 2 }); near(cb.straight, Math.sqrt(129), 1e-12, '3D straight'); near(cb.routed, 17, 1e-12, '3D routed'); near(cb.planningLength, 17 * 1.1 + 3, 1e-12, 'with allowances'); near(cb.slackAdded, 1.7, 1e-12, 'slack'); near(cb.endAdded, 3, 1e-12, 'end allowance');
  near(E.cableDisplacement(-3, 4, 0).straight, 5, 1e-12, 'sign ignored'); throws(() => E.cableDisplacement(0, 0, 0), 'cable zero'); throws(() => E.cableDisplacement(1, 1, 0, { slackPct: -5 }), 'neg slack'); throws(() => E.cableDisplacement(NaN, 1, 0), 'cable NaN');
}

// 13. Mode 08 diagram layout and dragging
{
  const deg = r => r * 180 / Math.PI;
  const ang = (P, Q, R) => { const u = [Q.x - P.x, Q.y - P.y], v = [R.x - P.x, R.y - P.y]; return deg(Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v)))); };
  for (let i = 0; i < 500; i++) {
    const t = E.fromLegs(0.001 + rnd() * 100, 0.001 + rnd() * 100), W = 300 + rnd() * 500, H = 200 + rnd() * 400, circ = rnd() < 0.5;
    const L = E.diagramLayout(t, { width: W, height: H, pad: 30, circle: circ });
    near(ang(L.C, L.A, L.B), 90, 1e-9, 'screen right angle');
    near(ang(L.A, L.C, L.B), t.alpha, 1e-7, 'screen alpha'); near(ang(L.B, L.C, L.A), t.beta, 1e-7, 'screen beta');
    near(Math.hypot(L.A.x - L.B.x, L.A.y - L.B.y) / L.scale, t.c, 1e-9, 'screen hypotenuse proportional');
    near(Math.hypot(L.C.x - L.A.x, L.C.y - L.A.y) / L.scale, t.b, 1e-9, 'screen leg b'); near(Math.hypot(L.C.x - L.B.x, L.C.y - L.B.y) / L.scale, t.a, 1e-9, 'screen leg a');
    ok(L.A.x <= W - 29.999 && L.B.y >= 29.999 && L.C.y <= H - 29.999 && L.C.x >= 29.999, 'triangle inside canvas');
    // altitude meets the hypotenuse at 90 degrees
    near(ang(L.F, L.C, L.A), 90, 1e-6, 'altitude meets hypotenuse at 90 (towards A)');
    near(Math.hypot(L.C.x - L.F.x, L.C.y - L.F.y) / L.scale, t.h, 1e-8, 'altitude length');
    near(L.inradius / L.scale, t.r, 1e-9, 'inradius px'); near(L.circumradius / L.scale, t.c / 2, 1e-9, 'circumradius px');
    near(Math.hypot(L.circumcenter.x - (L.A.x + L.B.x) / 2, L.circumcenter.y - (L.A.y + L.B.y) / 2), 0, 1e-6, 'circumcentre is hypotenuse midpoint');
    // incircle touches both legs: distance from incentre to each leg line equals r
    near(L.C.y - L.incenter.y, L.inradius, 1e-6, 'incentre height = r'); near(L.incenter.x - L.C.x, L.inradius, 1e-6, 'incentre offset = r');
    // frozen scale keeps the same pixel scale for new legs
    const t2 = E.fromLegs(t.a * 0.5, t.b * 0.7), L2 = E.diagramLayout(t2, { width: W, height: H, pad: 30, scale: L.scale, ox: L.ox, oy: L.oy });
    near(L2.scale, L.scale, 0, 'frozen scale'); near(L2.C.x, L.C.x, 0, 'frozen origin x'); near(ang(L2.C, L2.A, L2.B), 90, 1e-9, 'frozen right angle');
    const wd = E.layoutToWorld(L, L.A.x, L.A.y); near(wd.x, t.b, 1e-9, 'screen to world x'); near(wd.y, 0, 1e-9, 'screen to world y');
  }
  // dragging
  const st = { a: 3, b: 4, maxA: 10, maxB: 12, min: 0.01, step: 0 };
  let d = E.dragLeg('A', { x: 6.5, y: 3 }, st); near(d.b, 6.5, 0, 'drag A sets b'); near(d.a, 3, 0, 'drag A keeps a');
  d = E.dragLeg('B', { x: 1, y: 7.25 }, st); near(d.a, 7.25, 0, 'drag B sets a'); near(d.b, 4, 0, 'drag B keeps b');
  d = E.dragLeg('A', { x: 99, y: 0 }, st); near(d.b, 12, 0, 'clamped high'); d = E.dragLeg('A', { x: -5, y: 0 }, st); near(d.b, 0.01, 0, 'clamped low');
  d = E.dragLeg('M', { x: 4, y: 3 }, st); near(d.a / d.b, 0.75, 1e-12, 'scale keeps shape'); near(d.b, 8, 1e-12, 'scaled x2 (pointer at 2 x midpoint... (4,3) is 2x(2,1.5))');
  d = E.dragLeg('M', { x: 400, y: 300 }, st); ok(d.a <= 10 + 1e-12 && d.b <= 12 + 1e-12 && Math.abs(d.a / d.b - 0.75) < 1e-12, 'scale clamped keeps shape');
  d = E.dragLeg('M', { x: 0, y: 0 }, st); ok(d.a > 0 && d.b > 0 && Math.abs(d.a / d.b - 0.75) < 1e-12, 'scale floor keeps shape');
  d = E.dragLeg('A', { x: 6.37, y: 0 }, { a: 3, b: 4, maxA: 10, maxB: 12, step: 0.5 }); near(d.b, 6.5, 1e-12, 'snap 0.5');
  d = E.dragLeg('A', { x: 0.1, y: 0 }, { a: 3, b: 4, maxA: 10, maxB: 12, step: 0.5 }); near(d.b, 0.5, 1e-12, 'snap never below one step');
  d = E.dragLeg('M', { x: 4.1, y: 3.1 }, { a: 3, b: 4, maxA: 20, maxB: 20, step: 1 }); near(Math.hypot(d.a, d.b), Math.round(Math.hypot(d.a, d.b)), 1e-9, 'M snaps hypotenuse to step');
  throws(() => E.dragLeg('Z', { x: 1, y: 1 }, st), 'unknown handle');
  // any drag result is still an exact right triangle
  for (let i = 0; i < 300; i++) { const h = ['A', 'B', 'M'][i % 3], r = E.dragLeg(h, { x: rnd() * 20 - 2, y: rnd() * 20 - 2 }, { a: 1 + rnd() * 8, b: 1 + rnd() * 8, maxA: 15, maxB: 15, min: 0.01, step: i % 2 ? 0.25 : 0 }); const tt = E.fromLegs(r.a, r.b); ok(E.verify(tt).every(c => c.pass) && r.a > 0 && r.b > 0, 'drag result valid'); }
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
