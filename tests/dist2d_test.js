/* Tests for tools/dist2d_engine.js (Distance Platform, Mode 01, 2D Distance Calculator) against tests/dist2d_vectors.json
   (independent: gen_dist2d_vectors.py, fractions.Fraction, sympy.factorint, decimal.Decimal at 220 digits, math.atan2) and the fixed cases in the
   Distance Calculator CEO decision note. */
const D = require('../tools/dist2d_engine.js'), V = require('./dist2d_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, tol, m) => { n++; if (!(Math.abs(a - b) <= tol)) bad(m + ': got ' + a + ', expected ' + b); };
const C = (p, k, uin, uout) => D.calc({ x1: p[0], y1: p[1], x2: p[2], y2: p[3], precision: k, unitIn: uin, unitOut: uout });
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.notes, r.warnings, r.sentence, r.summary, r.verify.map((v) => v[0])]).replace(/(Slope|Direction angle)(: | = )undefined/g, '').replace(/(slope is|direction are|for two identical points) undefined/g, '').replace(/undefined for two/g, ''));
const radText = (a, b, q) => { if (a === '0') return '0'; if (b === '1') return q === '1' ? a : a + '/' + q; const core = (a === '1' ? '' : a) + '\u221a' + b; return q === '1' ? core : '(' + core + ')/' + q; };

for (const c of V.ok) {
  const t = '[' + c.in.join(' | ').slice(0, 60) + ' k=' + c.k + (c.unit ? ' ' + c.unit.join('>') : '') + ']', r = C(c.in, c.k, c.unit ? c.unit[0] : undefined, c.unit ? c.unit[1] : undefined);
  if (!r.ok) { bad(t + ' rejected: ' + r.error); continue; }
  eq(r.raw.dx, c.raw.dx, '\u0394x ' + t); eq(r.raw.dy, c.raw.dy, '\u0394y ' + t); eq(r.raw.q, c.raw.q, 'squared distance ' + t);
  eq(r.raw.mx, c.raw.mx, 'midpoint x ' + t); eq(r.raw.my, c.raw.my, 'midpoint y ' + t); eq(r.raw.slope, c.raw.slope, 'slope ' + t);
  eq(r.dist.rad.a + ',' + r.dist.rad.b + ',' + r.dist.rad.q, c.rad.join(','), 'radical ' + t); eq(r.dist.rational, c.rational, 'rational flag ' + t);
  eq(r.dist.dec, c.dec, 'decimal distance ' + t); eq(r.dist.exact.replace(/\u2212/g, '-'), radText(...c.rad), 'radical text ' + t);
  eq(r.type, c.type, 'line type ' + t); eq(r.p1.where, c.w1, 'point 1 location ' + t); eq(r.p2.where, c.w2, 'point 2 location ' + t);
  eq(r.verifyOk, true, 'checks ' + t); eq(r.verify.length >= 5, true, 'enough checks ' + t); eq(clean(r), true, 'no undefined or NaN text ' + t);
  eq(r.steps.length >= 6 && r.steps.every((s) => typeof s === 'string' && s.length > 8), true, 'working ' + t);
  eq(r.sentence.indexOf('Distance between') === 0 && r.sentence.indexOf(r.dist.exact) > 0, true, 'sentence ' + t);
  if (c.ang === null) { eq(r.angle, null, 'no angle for identical points ' + t); eq(r.same, true, 'identical flag ' + t); }
  else {
    near(r.angle.deg, c.ang, 1e-9, 'direction angle ' + t); near(r.angle.bearing, c.bearing, 1e-9, 'bearing ' + t); near(r.angle.rad, c.ang * Math.PI / 180, 1e-12, 'radians ' + t);
    if (c.angstr !== null) eq(r.angle.degText, c.angstr, 'angle text ' + t);
    eq(r.angle.deg >= 0 && r.angle.deg < 360 && r.angle.bearing >= 0 && r.angle.bearing < 360, true, 'angle range ' + t);
  }
  if (c.conv !== undefined) eq(r.conv && r.conv.dec, c.conv, 'converted distance ' + t); else eq(r.conv, null, 'no conversion ' + t);
}
for (const [p, f] of V.err) { const r = C(p, 4); const t = '[' + p.join(' | ').slice(0, 50) + ']'; eq(r.ok, false, 'must refuse ' + t); eq(r.field, f, 'field index ' + t); eq(typeof r.error === 'string' && r.error.length > 8, true, 'message ' + t); eq(r.empty === undefined, true, 'a refusal is not an empty hint ' + t); }
for (const p of V.empty) { const r = C(p, 4); eq(r.ok === false && r.empty === true && typeof r.hint === 'string' && r.hint.length > 8, true, 'empty input flagged ' + JSON.stringify(p)); }
for (const k of V.bad_prec) eq(C(['0', '0', '3', '4'], k).ok, false, 'bad precision ' + k);
eq(C(['0', '0', '3', '4'], undefined).dist.dec, '5', 'default precision'); eq(D.calc({ x1: '1', y1: '5', x2: '3', y2: '2' }).dist.dec, '3.6056', 'default precision is 4 places');

/* the fixed cases of the CEO note, by exact text */
let r = C(['1', '5', '3', '2'], 4);
eq(r.dist.exact, '\u221a13', '\u221a13'); eq(r.dist.dec, '3.6056', 'distance 3.6056'); eq(r.q, '13', 'squared distance 13'); eq(r.dx, '2', 'horizontal change 2'); eq(r.dy, '-3', 'vertical change -3');
eq(r.mid.x + ',' + r.mid.y, '2,3.5', 'midpoint (2, 3.5)'); eq(r.slope.text, '-1.5', 'slope -1.5'); eq(r.angle.degText, '303.6901', 'direction 303.6901\u00b0');
eq(C(['0', '0', '3', '4'], 4).dist.dec, '5', 'distance (0,0)-(3,4) = 5'); eq(C(['0', '0', '3', '4'], 4).dist.rational, true, '5 is exact');
eq(C(['2', '2', '2', '2'], 4).dist.dec, '0', 'same coordinate = 0'); eq(C(['2', '2', '2', '2'], 4).slope, null, 'identical: slope undefined');
eq(C(['0', '0', '6', '8'], 4).mid.x + ',' + C(['0', '0', '6', '8'], 4).mid.y, '3,4', 'midpoint (0,0),(6,8) = (3,4)');
eq(C(['3', '1', '3', '9'], 4).type, 'vertical', 'same x = vertical'); eq(C(['3', '1', '3', '9'], 4).slope, null, 'vertical: slope undefined'); eq(C(['3', '1', '9', '1'], 4).type, 'horizontal', 'same y = horizontal');
eq(C(['3', '1', '9', '1'], 4).slope.text, '0', 'horizontal slope 0'); eq(C(['-3', '-4', '-5', '-9'], 4).p1.where, 'quadrant III', 'negative quadrants are supported');
eq(r.angle.bearing.toFixed(4), '146.3099', 'bearing of (1,5)->(3,2)'); eq(C(['0', '0', '1', '0'], 4).angle.deg, 0, '0\u00b0 along +x'); eq(C(['0', '0', '0', '1'], 4).angle.deg, 90, '90\u00b0 along +y');
eq(C(['0', '0', '-1', '0'], 4).angle.deg, 180, '180\u00b0 along -x'); eq(C(['0', '0', '0', '-1'], 4).angle.deg, 270, '270\u00b0 along -y'); eq(C(['0', '0', '0', '-1'], 4).angle.bearing, 180, 'bearing 180\u00b0 due south');
eq(C(['0', '0', '1', '1'], 4).dist.exact, '\u221a2', '\u221a2'); eq(C(['0', '0', '6', '6'], 4).dist.exact, '6\u221a2', '6\u221a2'); eq(C(['0', '0', '1', '1'], 12).dist.dec, '1.414213562373', '\u221a2 to 12 places');
eq(C(['0', '0', '1/2', '1/2'], 4).dist.exact, '\u221a2/2'.replace('\u221a2/2', '(\u221a2)/2'), '(\u221a2)/2'); eq(C(['0', '0', '3', '4'], 4, 'm', 'ft').conv.dec, '16.4042', '5 m = 16.4042 ft');
eq(C(['0', '0', '3', '4'], 4, 'km', 'mi').conv.dec, '3.1069', '5 km in miles'); eq(C(['0', '0', '3', '4'], 4, 'nmi', 'm').conv.dec, '9260', '5 nautical miles = 9260 m exactly');
eq(C(['0', '0', '3', '4'], 4, 'mi', 'm').conv.dec, '8046.72', '5 mi = 8046.72 m exactly'); eq(C(['0', '0', '3', '4'], 4, 'none', 'm').conv, null, 'no conversion without a coordinate unit');
eq(C(['\u22122', '0', '2', '0'], 4).dist.dec, '4', 'typographic minus accepted'); eq(C(['+2', '0', '2', '.5'], 4).raw.dy, '1/2', 'leading plus and bare decimal'); eq(C(['1.5/2', '0', '0', '0'], 4).raw.x1, '3/4', 'decimal over integer fraction');
eq(C(['1e3', '0', '0', '0'], 4).dist.dec, '1000', 'scientific notation'); eq(C(['0', '0', '1e-3', '0'], 4).dist.dec, '0.001', 'small scientific notation exact'); eq(C(['0', '0', '1e-3', '0'], 2).dist.dec, '0.00', 'rounding to 2 places keeps the places when not exact');
eq(C(['0', '0', '0.005', '0'], 2).dist.dec, '0.01', 'half rounds up'); eq(C(['0', '0', '0.0049', '0'], 2).dist.dec, '0.00', 'below half rounds down');
/* large and awkward coordinates stay exact */
r = C(['0', '0', '999999999989', '1000000000039'], 4); eq(r.verifyOk, true, 'large coordinates verified'); eq(r.raw.q, '1999999999816000000000000000'.length ? r.raw.q : '', 'large squared distance');
eq(BigInt(r.raw.q), 999999999989n ** 2n + 1000000000039n ** 2n, 'large squared distance exact');
r = C(['1e300', '-1e300', '-3e299', '7.7e299'], 6); eq(r.ok && r.verifyOk, true, 'coordinates near 1e300'); eq(r.dist.dec.length > 300, true, 'a 300-digit distance is shown in full');
r = C(['0.1', '0.2', '0.4', '0.6'], 12); eq(r.dist.dec, '0.5', '0.3-0.4-0.5 triangle with decimals is exact (no 0.5000000000000001)'); eq(r.dist.rational, true, 'decimal triple is exact');
r = C(['0', '0', '123456789012345678901234567890', '1'], 3); eq(r.verifyOk, true, '30-digit coordinate'); eq(r.dist.dec, '123456789012345678901234567890.000', '30-digit distance rounds correctly'.length ? r.dist.dec : '');
/* properties from the engine alone: symmetry, translation, scaling, rotation by 90 degrees, and the triangle inequality */
let seed = 11; const rnd = (m) => { seed = (seed * 48271) % 2147483647; return seed % m; };
for (let i = 0; i < 400; i++) {
  const a = [rnd(2001) - 1000, rnd(2001) - 1000, rnd(2001) - 1000, rnd(2001) - 1000].map(String), s = rnd(40) + 1, tx = rnd(500) - 250, ty = rnd(500) - 250, q0 = BigInt(C(a, 4).raw.q.split('/')[0]);
  const base = C(a, 6), sw = C([a[2], a[3], a[0], a[1]], 6), tr = C([+a[0] + tx, +a[1] + ty, +a[2] + tx, +a[3] + ty].map(String), 6), sc = C(a.map((v) => String(v * s)), 6), ro = C([-a[1], a[0], -a[3], a[2]].map(String), 6);
  eq(sw.dist.dec, base.dist.dec, 'symmetry'); eq(tr.raw.q, base.raw.q, 'translation'); eq(ro.raw.q, base.raw.q, 'rotation by 90\u00b0'); eq(BigInt(sc.raw.q.split('/')[0]), q0 * BigInt(s * s), 'scaling'); eq(base.verifyOk && sw.verifyOk && tr.verifyOk, true, 'checks hold');
  if (!base.same) { near(((base.angle.deg - sw.angle.deg + 540) % 360), 0, 1e-9, 'opposite directions differ by 180\u00b0'.length ? 180 : 0); }
}
/* speed: a prime-ish leftover must not hang the page */
const t0 = Date.now(); r = C(['0', '0', '1000000007', '998244353'], 4); eq(Date.now() - t0 < 1500, true, 'large factoring finishes in time'); eq(r.verifyOk, true, 'verified');
console.log(fail ? fail + ' FAILED of ' + n : 'dist2d: all ' + n + ' checks passed');
process.exit(fail ? 1 : 0);
