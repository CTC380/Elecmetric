'use strict';
/* Tests for slope-geometry-engine.js, Mode 07 (engineering gradient).
   Run: node tests/engineering_gradient_test.js   (Node 18+, no dependencies) */
const fs = require('fs'), path = require('path');
const E = require(path.join(__dirname, 'slope-geometry-engine.js'));
let pass = 0, fail = 0;
function ok(c, msg) { if (c) pass++; else { fail++; console.log('FAIL: ' + msg); } }
function eq(a, b, msg) { ok(a === b, msg + ' (got ' + JSON.stringify(a) + ', want ' + JSON.stringify(b) + ')'); }
function near(a, b, rel, msg) { ok(Math.abs(a - b) <= Math.abs(b) * rel + 1e-12, msg + ' (got ' + a + ', want ' + b + ')'); }
const eg = (o) => E.engineeringGradient(o), rs = (r) => r.n.toString() + '/' + r.d.toString(), N = E.ratToNumber;
const tile = (r, k) => (r.tiles.find((t) => t.k === k) || {}).v;

/* 1. the decision document's road example: 100 m to 105 m over 100 m */
(function () {
  const r = eg({ app: 'route', e1: '100', e2: '105', d: '100', unit: 'm' });
  eq(tile(r, 'Rise (elevation change)'), '+5 m', 'rise 5 m'); eq(tile(r, 'Gradient'), '5%', 'grade 5%'); eq(tile(r, 'Angle'), '2.8624\u00b0', 'angle 2.8624'); eq(tile(r, 'Ratio'), '1 : 20', 'ratio 1:20'); eq(tile(r, 'Direction'), 'Rises', 'direction'); eq(tile(r, 'Sloping length'), '100.1249 m', 'sloping length');
  let q = eg({ app: 'route', e1: '100', e2: '95', d: '100' }); eq(tile(q, 'Gradient'), '-5%', 'falling grade is negative'); eq(tile(q, 'Direction'), 'Falls', 'falls'); eq(tile(q, 'Ratio'), '1 : 20', 'ratio unsigned');
  q = eg({ app: 'route', e1: '100', e2: '100', d: '50' }); eq(tile(q, 'Direction'), 'Level', 'level'); eq(tile(q, 'Ratio'), 'Level', 'no ratio'); eq(tile(q, 'Gradient'), '0%', 'zero grade');
  q = eg({ app: 'route', e1: '100', e2: '105', d: '100', atd: '40', ate: '102.5' }); eq(tile(q, 'Elevation at 40'), '102', 'elevation at 40'); eq(tile(q, 'Distance to reach 102.5'), '50', 'distance to 102.5');
  q = eg({ app: 'route', e1: '100', e2: '105', d: '100', atd: '150' }); ok(/extrapolated/.test(q.warnings.join(' ')), 'extrapolation warning'); q = eg({ app: 'route', e1: '100', e2: '105', d: '100', ate: '90' }); ok(/before the start/.test(q.warnings.join(' ')), 'backwards extrapolation');
  q = eg({ app: 'route', e1: '100', e2: '100', d: '50', ate: '100' }); eq(tile(q, 'Distance to reach 100'), 'Everywhere', 'level route is at that elevation everywhere'); q = eg({ app: 'route', e1: '100', e2: '100', d: '50', ate: '101' }); eq(tile(q, 'Distance to reach 101'), 'Never', 'level route never reaches it');
  q = eg({ app: 'route', e1: '0', e2: '3', d: '5', kind: 'slope' }); eq(rs(q.run), '4/1', '3-4-5 along the slope gives run 4'); eq(tile(q, 'Gradient'), '75%', 'grade from a slope distance'); eq(tile(q, 'Sloping length'), '5', 'sloping length is the given distance');
  ok(!eg({ app: 'route', e1: '0', e2: '9', d: '5', kind: 'slope' }).ok, 'slope distance shorter than the rise'); ok(!eg({ app: 'route', e1: '0', e2: '5', d: '5', kind: 'slope' }).ok, 'slope distance equal to the rise is vertical');
  ok(!eg({ app: 'route', e1: '0', e2: '5', d: '0' }).ok, 'zero horizontal distance'); ok(!eg({ app: 'route', e1: '0', e2: '5', d: '-3' }).ok, 'negative distance'); ok(!eg({ app: 'route', e1: 'a', e2: '5', d: '3' }).ok, 'bad elevation');
  q = eg({ app: 'route', e1: '100', e2: '105', d: '100', lim: '4' }); eq(tile(q, 'Against your limit'), 'Exceeds', 'exceeds the limit'); ok(/by 1 percentage point\./.test(q.limit.text), 'limit wording: ' + q.limit.text); q = eg({ app: 'route', e1: '100', e2: '105', d: '100', lim: '5' }); eq(tile(q, 'Against your limit'), 'Within', 'exactly at the limit is within');
  q = eg({ app: 'route', e1: '100', e2: '95', d: '100', lim: '5' }); eq(tile(q, 'Against your limit'), 'Within', 'a falling grade is compared by size'); ok(!eg({ app: 'route', e1: '100', e2: '105', d: '100', lim: '0' }).ok, 'limit of 0 rejected'); ok(!eg({ app: 'route', e1: '100', e2: '105', d: '100', lim: 'x' }).ok, 'bad limit rejected'); ok(!eg({ app: 'route', e1: '100', e2: '105', d: '100' }).limit, 'no limit when blank');
  ok(/does not know or approve any limit/.test(r.disclaimer), 'disclaimer present');
})();

/* 2. ramps */
(function () {
  let r = eg({ app: 'ramp', know: 'rise_run', a: '1', b: '12' }); eq(tile(r, 'Gradient'), '8.3333%', 'ramp 1:12 grade is exact, not approximate'); eq(tile(r, 'Ratio 1 : n'), '1 : 12', 'ramp ratio'); eq(tile(r, 'Ramp length'), '12.0416', 'ramp length'); eq(tile(r, 'Inclination angle'), '4.7636\u00b0', 'ramp angle');
  r = eg({ app: 'ramp', know: 'rise_grade', a: '0.75', b: '8' }); eq(tile(r, 'Horizontal run'), '9.375', 'run from rise and grade'); r = eg({ app: 'ramp', know: 'run_grade', a: '20', b: '5' }); eq(tile(r, 'Rise'), '1', 'rise from run and grade'); eq(tile(r, 'Ramp length'), '20.025', 'length');
  r = eg({ app: 'ramp', know: 'rise_len', a: '3', b: '5' }); eq(tile(r, 'Horizontal run'), '4', '3-4-5 ramp'); r = eg({ app: 'ramp', know: 'run_len', a: '4', b: '5' }); eq(tile(r, 'Rise'), '3', 'rise from run and length');
  r = eg({ app: 'ramp', know: 'len_grade', a: '10', b: '75' }); eq(tile(r, 'Horizontal run'), '8', 'length and grade 75% give run 8'); eq(tile(r, 'Rise'), '6', 'rise 6');
  r = eg({ app: 'ramp', know: 'len_angle', a: '10', b: '30' }); near(N(r.rise), 5, 1e-13, 'sin 30'); near(N(r.run), 8.660254037844386, 1e-13, 'cos 30'); ok(/\u2248/.test(tile(r, 'Gradient')), 'trig results are marked approximate');
  r = eg({ app: 'ramp', know: 'rise_angle', a: '1', b: '45' }); eq(tile(r, 'Horizontal run'), '1', '45 degrees: run equals rise'); eq(tile(r, 'Gradient'), '100%', '45 degrees = 100%');
  ok(!eg({ app: 'ramp', know: 'rise_len', a: '5', b: '3' }).ok, 'length shorter than the rise'); ok(!eg({ app: 'ramp', know: 'rise_run', a: '0', b: '3' }).ok, 'zero rise'); ok(!eg({ app: 'ramp', know: 'rise_run', a: '1', b: '-3' }).ok, 'negative run'); ok(!eg({ app: 'ramp', know: 'run_angle', a: '5', b: '90' }).ok, '90 degree ramp'); ok(!eg({ app: 'ramp', know: 'rise_grade', a: '1', b: '' }).ok, 'missing value');
  eq(eg({ app: 'ramp', know: 'bogus', a: '1', b: '12' }).draw.run, 12, 'unknown selection falls back to rise and run');
  r = eg({ app: 'ramp', know: 'rise_run', a: '1', b: '12', unit: 'm', lim: '8.33' }); eq(tile(r, 'Against your limit'), 'Exceeds', 'ramp above the limit you type'); eq(tile(r, 'Rise'), '1 m', 'unit on rise');
})();

/* 3. roof pitch */
(function () {
  let r = eg({ app: 'roof', given: 'x12', a: '6' }); eq(tile(r, 'Pitch'), '6 in 12', '6 in 12'); eq(tile(r, 'Percentage'), '50%', '50%'); eq(tile(r, 'Angle'), '26.5651\u00b0', '26.57 degrees'); eq(tile(r, 'Ratio 1 : n'), '1 : 2', '1:2'); eq(tile(r, 'Rafter length factor'), '1.118034', 'rafter factor');
  r = eg({ app: 'roof', given: 'riserun', a: '4', b: '8' }); eq(tile(r, 'Pitch'), '6 in 12', 'rise 4 over run 8'); r = eg({ app: 'roof', given: 'angle', a: '45' }); eq(tile(r, 'Pitch'), '12 in 12', '45 degrees is 12 in 12'); r = eg({ app: 'roof', given: 'grade', a: '25' }); eq(tile(r, 'Pitch'), '3 in 12', '25% is 3 in 12'); r = eg({ app: 'roof', given: 'ratio', a: '3' }); eq(tile(r, 'Pitch'), '4 in 12', '1 in 3 is 4 in 12');
  r = eg({ app: 'roof', given: 'x12', a: '6', run: '12', unit: 'ft' }); eq(tile(r, 'Rise over 12 ft run'), '6 ft', 'rise over 12 ft'); eq(tile(r, 'Rafter length'), '13.4164 ft', 'rafter'); r = eg({ app: 'roof', given: 'angle', a: '30' }); near(N(r.x12), 6.928203230275509, 1e-13, '30 degrees');
  ok(!eg({ app: 'roof', given: 'angle', a: '90' }).ok, '90 degree roof'); ok(!eg({ app: 'roof', given: 'riserun', a: '4', b: '0' }).ok, 'zero run'); ok(!eg({ app: 'roof', given: 'ratio', a: '0' }).ok, 'ratio 1:0'); ok(!eg({ app: 'roof', given: 'x12', a: '' }).ok, 'missing pitch');
})();

/* 4. drainage and trench profile */
(function () {
  let r = eg({ app: 'profile', e1: '100', gk: 'grade', g: '-0.5', step: '10', n: '5' });
  eq(r.rows.length, 6, 'six stations'); eq(rs(r.rows[5].elevation), '399/4', 'ending elevation 99.75'); eq(tile(r, 'Direction'), 'Falling', 'falling'); eq(tile(r, 'Ratio'), '1 : 200', 'ratio'); eq(tile(r, 'Total change'), '-0.25', 'total change'); eq(rs(r.rows[1].chainage), '10/1', 'chainage 10');
  r = eg({ app: 'profile', e1: '50', gk: 'ratio', g: '200', dir: 'fall', step: '20', n: '4' }); eq(tile(r, 'Gradient'), '-0.5%', '1 in 200 falling'); r = eg({ app: 'profile', e1: '50', gk: 'ratio', g: '200', dir: 'rise', step: '20', n: '4' }); eq(tile(r, 'Gradient'), '0.5%', '1 in 200 rising');
  r = eg({ app: 'profile', e1: '100', gk: 'grade', g: '-0.5', step: '10', n: '5', c0: '1000', atc: '1025', ate: '99.7' }); eq(rs(r.rows[0].chainage), '1000/1', 'starting chainage'); eq(tile(r, 'Elevation at chainage 1025'), '99.875', 'elevation at a chainage'); eq(tile(r, 'Chainage at elevation 99.7'), '1060', 'chainage at an elevation'); ok(/outside the table range/.test(r.warnings.join(' ')), 'outside the table');
  r = eg({ app: 'profile', e1: '10', gk: 'grade', g: '0', step: '5', n: '3', ate: '10' }); eq(tile(r, 'Chainage at elevation 10'), 'Everywhere', 'level profile'); eq(tile(r, 'Direction'), 'Level', 'level');
  ok(!eg({ app: 'profile', e1: '1', gk: 'grade', g: '1', step: '0', n: '3' }).ok, 'zero interval'); ok(!eg({ app: 'profile', e1: '1', gk: 'grade', g: '1', step: '1', n: '2.5' }).ok, 'fractional count'); ok(!eg({ app: 'profile', e1: '1', gk: 'grade', g: '1', step: '1', n: '501' }).ok, 'too many stations'); ok(!eg({ app: 'profile', e1: '1', gk: 'ratio', g: '0', step: '1', n: '3' }).ok, 'ratio of 0'); ok(eg({ app: 'profile', e1: '1', gk: 'grade', g: '1', step: '1', n: '500' }).ok, '500 stations accepted');
})();

/* 5. longitudinal and cross slopes */
(function () {
  let r = eg({ app: 'surface', l: '2', c: '1.5', w: '7.5', len: '100' }); eq(tile(r, 'Resultant slope'), '2.5%', '3-4-5 slopes'); eq(tile(r, 'Resultant ratio'), '1 : 40', 'ratio'); near(r.flowDeg, 216.86989764584402, 1e-12, 'flow direction'); near(r.ascDeg, 36.86989764584402, 1e-12, 'ascent direction'); eq(tile(r, 'Change across 7.5'), '0.1125', 'cross fall over the width'); eq(tile(r, 'Change along 100'), '2', 'longitudinal change');
  r = eg({ app: 'surface', l: '1', c: '1' }); eq(tile(r, 'Resultant slope'), '\u2248 1.4142%', 'irrational resultant is marked approximate'); ok(/\u221a2/.test(r.steps.join(' ')), 'exact radical given'); eq(r.resultant.exact, false, 'not exact');
  r = eg({ app: 'surface', l: '0', c: '0' }); eq(tile(r, 'Resultant slope'), '0%', 'level surface'); eq(tile(r, 'Flow direction'), 'None (level)', 'no flow direction'); r = eg({ app: 'surface', l: '3', c: '0' }); eq(tile(r, 'Resultant slope'), '3%', 'no cross slope'); near(r.flowDeg, 180, 1e-12, 'flows toward -x'); r = eg({ app: 'surface', l: '0', c: '-4' }); near(r.flowDeg, 90, 1e-12, 'falling to the left, water flows +y');
  r = eg({ app: 'surface', l: '3', c: '4', lim: '4' }); eq(tile(r, 'Against your limit'), 'Exceeds', 'resultant above the limit'); ok(!eg({ app: 'surface', l: '', c: '1' }).ok, 'missing slope');
})();

/* 6. properties */
(function () {
  let seed = 17; const rnd = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, ri = (n) => Math.round((rnd() - 0.5) * 2 * n);
  for (let i = 0; i < 200; i++) {
    const e1 = ri(300), de = ri(40), d = 1 + Math.abs(ri(200)), r = eg({ app: 'route', e1: String(e1), e2: String(e1 + de), d: String(d) });
    eq(rs(r.m), rs(E.R(BigInt(de), BigInt(d))), 'slope is rise over run'); near(Math.tan(r.gb.theta / E.DEG), N(r.m), 1e-12, 'tan(angle) = slope');
    /* a profile built from the route's grade reproduces its end elevation */
    const p = eg({ app: 'profile', e1: String(e1), gk: 'grade', g: E.fracText(r.grade), step: String(d), n: '1' }); eq(rs(p.rows[1].elevation), rs(E.R(BigInt(e1 + de))), 'profile reproduces the end elevation');
    /* the same slope given as grade, ratio or x-in-12 gives one roof */
    const a = eg({ app: 'roof', given: 'grade', a: E.fracText(r.grade) }), b = eg({ app: 'roof', given: 'x12', a: E.fracText(E.rMul(r.m, E.rInt(12))) }); eq(rs(a.m), rs(b.m), 'roof routes agree');
    /* ramp: every pair of known values gives the same triangle */
    if (de > 0) { const base = eg({ app: 'ramp', know: 'rise_run', a: String(de), b: String(d) }), L = N(base.length), vs = [eg({ app: 'ramp', know: 'rise_len', a: String(de), b: String(L) }), eg({ app: 'ramp', know: 'rise_grade', a: String(de), b: E.fracText(base.grade) }), eg({ app: 'ramp', know: 'run_grade', a: String(d), b: E.fracText(base.grade) }), eg({ app: 'ramp', know: 'len_grade', a: String(L), b: E.fracText(base.grade) }), eg({ app: 'ramp', know: 'rise_angle', a: String(de), b: String(base.gb.theta) }), eg({ app: 'ramp', know: 'len_angle', a: String(L), b: String(base.gb.theta) })];
      vs.forEach((v, k) => { ok(v.ok, 'ramp route ' + k); near(N(v.rise), de, 1e-9, 'ramp rise route ' + k); near(N(v.run), d, 1e-9, 'ramp run route ' + k); near(N(v.length), L, 1e-9, 'ramp length route ' + k); }); }
  }
})();

/* 7. independent reference vectors */
(function () {
  const file = path.join(__dirname, 'engineering_vectors.json');
  if (!fs.existsSync(file)) { console.log('vectors file not found, skipped'); return; }
  const vecs = JSON.parse(fs.readFileSync(file, 'utf8')); let n = 0;
  const num = (s) => s.indexOf('/') >= 0 ? Number(s.split('/')[0]) / Number(s.split('/')[1]) : Number(s);
  vecs.forEach((v, i) => {
    const r = eg(v.inp), o = v.out, id = 'case ' + i + ' ' + v.inp.app + ' ' + JSON.stringify(v.inp); ok(r.ok, id + ' ok' + (r.ok ? '' : ' ' + r.errors[0].message)); if (!r.ok) return; n++;
    if (v.inp.app === 'route') {
      near(N(r.m), num(o.m), v.exact ? 1e-14 : 1e-10, id + ' slope'); near(N(r.gb.c.grade ? r.grade : r.grade), num(o.grade), v.exact ? 1e-14 : 1e-10, id + ' grade'); near(r.gb.theta, Number(o.theta), v.exact ? 1e-12 : 1e-9, id + ' angle'); eq(rs(r.rise), o.rise, id + ' rise'); near(N(r.run), Number(o.run), 1e-10, id + ' run'); near(N(r.slopeLength), Number(o.len), 1e-10, id + ' sloping length');
      if (o.atd !== undefined) near(N(r.atDist.e), num(o.atd), v.exact ? 1e-13 : 1e-9, id + ' elevation at distance'); if (o.ate !== undefined) near(N(r.atElev.d), num(o.ate), v.exact ? 1e-13 : 1e-9, id + ' distance at elevation'); if (o.within !== undefined) eq(r.limit.within, o.within, id + ' within the limit');
    } else if (v.inp.app === 'ramp') {
      near(N(r.rise), Number(o.rise), 1e-10, id + ' rise'); near(N(r.run), Number(o.run), 1e-10, id + ' run'); near(N(r.length), Number(o.len), 1e-10, id + ' length'); near(N(r.m), Number(o.m), 1e-10, id + ' slope'); near(r.gb.theta, Number(o.theta), 1e-9, id + ' angle');
    } else if (v.inp.app === 'roof') {
      near(N(r.m), Number(o.m), 1e-10, id + ' slope'); near(N(r.x12), Number(o.x12), 1e-10, id + ' x in 12'); near(r.gb.theta, Number(o.theta), 1e-9, id + ' angle'); near(r.sec, Number(o.sec), 1e-10, id + ' rafter factor'); if (o.rise !== undefined) { near(N(r.riseAtRun), Number(o.rise), 1e-10, id + ' rise at run'); near(r.rafter, Number(o.rafter), 1e-10, id + ' rafter'); }
    } else if (v.inp.app === 'profile') {
      eq(rs(r.m), o.m, id + ' slope'); eq(r.rows.length, o.rows.length, id + ' rows'); r.rows.forEach((row, k) => { eq(rs(row.chainage), o.rows[k][0], id + ' chainage ' + k); eq(rs(row.elevation), o.rows[k][1], id + ' elevation ' + k); });
      if (o.atc !== undefined) eq(rs(r.atChain.e), o.atc, id + ' elevation at chainage'); if (o.ate !== undefined) eq(rs(r.atElev.c), o.ate, id + ' chainage at elevation');
    } else {
      near(N(r.resultant.exact ? r.resultant.value : r.resultant.approx), Number(o.S), 1e-12, id + ' resultant'); near(r.gb.theta, Number(o.theta), 1e-9, id + ' angle'); if (o.flow !== undefined) { near(r.flowDeg, Number(o.flow), 1e-12, id + ' flow'); near(r.ascDeg, Number(o.asc), 1e-12, id + ' ascent'); }
    }
  });
  console.log(n + ' reference cases checked');
})();

console.log((fail ? 'FAILED' : 'OK') + ': ' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
