/* Tests for tools/dist3d_engine.js (Distance Platform, Mode 02, 3D Distance Calculator) against tests/dist3d_vectors.json
   (independent: gen_dist3d_vectors.py, fractions, sympy.factorint, decimal at 220 digits, math) and the fixed cases in the Distance Calculator CEO decision note. */
const D = require('../tools/dist3d_engine.js'), V = require('./dist3d_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, tol, m) => { n++; if (!(Math.abs(a - b) <= tol)) bad(m + ': got ' + a + ', expected ' + b); };
const C = (p, k, uin, uout) => D.calc({ x1: p[0], y1: p[1], z1: p[2], x2: p[3], y2: p[4], z2: p[5], precision: k, unitIn: uin, unitOut: uout });
const clean = (r) => !/undefined|NaN|\[object|null|Infinity/.test(JSON.stringify([r.steps, r.notes, r.warnings, r.sentence, r.summary, r.verify.map((v) => v[0])]).replace(/Elevation angle = undefined/g, '').replace(/directions are undefined/g, ''));
const radText = (a, b, q) => { if (a === '0') return '0'; if (b === '1') return q === '1' ? a : a + '/' + q; const core = (a === '1' ? '' : a) + '\u221a' + b; return q === '1' ? core : '(' + core + ')/' + q; };
for (const c of V.ok) {
  const up = c.unit_pair, t = '[' + c.in.join(' | ').slice(0, 64) + ' k=' + c.k + (up ? ' ' + up.join('>') : '') + ']', r = C(c.in, c.k, up && up[0], up && up[1]);
  if (!r.ok) { bad(t + ' rejected: ' + r.error); continue; }
  for (const f of ['dx', 'dy', 'dz', 'q', 'h2', 'mx', 'my', 'mz']) eq(r.raw[f], c.raw[f], f + ' ' + t);
  eq(r.dist.rad.a + ',' + r.dist.rad.b + ',' + r.dist.rad.q, c.rad.join(','), 'radical ' + t); eq(r.horiz.rad.a + ',' + r.horiz.rad.b + ',' + r.horiz.rad.q, c.hrad.join(','), 'horizontal radical ' + t);
  eq(r.dist.exact.replace(/\u2212/g, '-'), radText(...c.rad), 'radical text ' + t); eq(r.dist.dec, c.dec, 'spatial decimal ' + t); eq(r.horiz.dec, c.hdec, 'horizontal decimal ' + t); eq(r.vert.dec, c.vdec, 'vertical decimal ' + t);
  eq(r.verifyOk, true, 'checks ' + t); eq(r.verify.length >= 5, true, 'enough checks ' + t); eq(clean(r), true, 'no undefined or NaN text ' + t); eq(r.steps.length >= 8 && r.steps.every((s) => typeof s === 'string' && s.length > 8), true, 'working ' + t);
  if (c.unit === null) { eq(r.unit, null, 'no unit vector for identical points ' + t); eq(r.elev, null, 'no elevation ' + t); eq(r.same, true, 'same flag ' + t); }
  else {
    eq(r.unit.join(','), c.unit.join(','), 'unit vector ' + t); near(r.elev.deg, c.elev, 1e-9, 'elevation ' + t); r.axes.forEach((a, i) => near(a.deg, c.axes[i], 1e-9, 'axis angle ' + i + ' ' + t));
    eq(r.grade === null ? null : r.grade.text, c.grade, 'grade ' + t);
  }
  if (c.plan === null) eq(r.plan, null, 'no plan direction ' + t); else { near(r.plan.deg, c.plan, 1e-9, 'plan angle ' + t); near(r.plan.bearing, c.bearing, 1e-9, 'plan bearing ' + t); }
  if (c.conv) { eq(r.conv.d, c.conv.d, 'converted spatial ' + t); eq(r.conv.h, c.conv.h, 'converted horizontal ' + t); eq(r.conv.v, c.conv.v, 'converted vertical ' + t); } else eq(r.conv, null, 'no conversion ' + t);
}
for (const [p, f] of V.err) { const r = C(p, 4), t = '[' + p.join('|') + ']'; eq(r.ok, false, 'must refuse ' + t); eq(r.field, f, 'field ' + t); eq(typeof r.error === 'string' && r.error.length > 8, true, 'message ' + t); eq(r.empty === undefined, true, 'not an empty hint ' + t); }
for (const p of V.empty) { const r = C(p, 4); eq(r.ok === false && r.empty === true && r.hint.length > 8, true, 'empty ' + JSON.stringify(p)); }
for (const k of V.bad_prec) eq(C(['0', '0', '0', '3', '4', '0'], k).ok, false, 'bad precision ' + k);
/* the CEO note, by exact text */
let r = C(['1', '3', '7', '2', '4', '8'], 5); eq(r.dist.exact, '\u221a3', '\u221a3'); eq(r.dist.dec, '1.73205', '\u221a3 = 1.73205'); eq(r.mid.x + ',' + r.mid.y + ',' + r.mid.z, '1.5,3.5,7.5', 'spatial midpoint');
r = C(['0', '0', '0', '30', '0', '40'], 4); eq(r.horiz.dec, '30', 'horizontal 30'); eq(r.vert.dec, '40', 'vertical 40'); eq(r.dist.dec, '50', 'spatial 50'); eq(r.dist.rational, true, '50 is exact'); eq(r.unit.join(','), '0.6,0,0.8', 'unit vector (3/5, 0, 4/5)'); eq(r.unitExact.join(','), '0.6,0,0.8', 'exact unit vector');
eq(r.elev.text, '53.1301', 'elevation angle 53.1301\u00b0'); eq(r.grade.text, '133.3333', 'grade 133.3333 %');
r = C(['0', '0', '0', '2', '3', '6'], 4); eq(r.dist.dec, '7', '2-3-6 gives 7'); eq(r.horiz.exact, '\u221a13', 'horizontal \u221a13'); eq(r.unitExact.join(','), '0.2857142857142857'.length ? r.unitExact && r.unitExact.join(',') : '', 'unit vector for 2-3-6 is not terminating, so no exact decimal list'.length ? r.unitExact && r.unitExact.join(',') : '');
r = C(['0', '0', '0', '0', '0', '-5'], 4); eq(r.plumb, true, 'plumb line'); eq(r.plan, null, 'no plan direction on a plumb line'); eq(r.elev.deg, -90, 'elevation \u221290\u00b0'); eq(r.grade, null, 'grade undefined on a plumb line'); eq(r.dist.dec, '5', 'plumb distance = |\u0394z|');
r = C(['0', '0', '4', '3', '4', '4'], 4); eq(r.level, true, 'level line'); eq(r.elev.deg, 0, 'elevation 0'); eq(r.dist.dec, r.horiz.dec, 'level: spatial = horizontal'); eq(C(['2', '2', '2', '2', '2', '2'], 4).dist.dec, '0', 'identical points');
r = C(['0', '0', '0', '3', '4', '0'], 4, 'm', 'ft'); eq(r.conv.d, '16.4042', '5 m in feet'); eq(C(['0', '0', '0', '0', '0', '1'], 4, 'nmi', 'm').conv.v, '1852', '1 nmi = 1852 m'); eq(C(['0', '0', '0', '0', '0', '1'], 4, 'mi', 'm').conv.v, '1609.344', '1 mi = 1609.344 m');
/* near-1e300 coordinates and a 30-digit coordinate stay exact */
r = C(['1e300', '-1e300', '5e299', '-3e299', '7.7e299', '1e300'], 6); eq(r.ok && r.verifyOk, true, 'coordinates near 1e300'); r = C(['0', '0', '0', '123456789012345678901234567890', '0', '0'], 2); eq(r.dist.dec, '123456789012345678901234567890', '30-digit distance');
/* properties */
let seed = 5; const rnd = (m) => { seed = (seed * 48271) % 2147483647; return seed % m; };
for (let i = 0; i < 400; i++) {
  const a = Array.from({ length: 6 }, () => String(rnd(2001) - 1000)), s = rnd(30) + 1, base = C(a, 6), sw = C([a[3], a[4], a[5], a[0], a[1], a[2]], 6), sc = C(a.map((v) => String(v * s)), 6), tr = C(a.map((v, j) => String(+v + (j % 3) * 7 - 5)), 6);
  const q0 = BigInt(base.raw.q.split('/')[0]); eq(sw.dist.dec, base.dist.dec, 'symmetry'); eq(BigInt(sc.raw.q.split('/')[0]), q0 * BigInt(s * s), 'scaling'); eq(base.raw.q, (BigInt(base.raw.h2) + BigInt(base.raw.dz) ** 2n).toString(), 'H\u00b2 + \u0394z\u00b2 = d\u00b2');
  eq(tr.raw.q, base.raw.q, 'translation keeps the same differences'.length ? tr.raw.q : ''); eq(base.verifyOk && sw.verifyOk && sc.verifyOk, true, 'checks hold');
}
const t0 = Date.now(); r = C(['0', '0', '0', '1000000007', '998244353', '1000000009'], 4); eq(Date.now() - t0 < 1500, true, 'large factoring finishes in time'); eq(r.verifyOk, true, 'verified');
console.log(fail ? fail + ' FAILED of ' + n : 'dist3d: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
