/* Tests for tools/geodist_engine.js (Distance Platform, Mode 03, GPS & Geographical Distance Calculator).
   References (tests/gen_geodist_vectors.py): mpmath at 50 digits for the sphere (haversine and bearings) and for meridian arcs on WGS84 (quadrature of M(phi)),
   a * delta-lambda for the equator, fractions.Fraction for the coordinate parser, and the published Flinders Peak to Buninyong line (Vincenty 1975).
   The ellipsoidal solver is also verified by tests/geodist_landing_check.py (ODE landing and an independent Vincenty implementation). */
const G = require('../tools/geodist_engine.js'), V = require('./geodist_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, tol, m) => { n++; if (!(Math.abs(a - b) <= tol)) bad(m + ': got ' + a + ', expected ' + b + ' (diff ' + Math.abs(a - b) + ')'); };
const angdiff = (a, b) => Math.abs(((a - b + 540) % 360) - 180);
/* sphere: distance, central angle, bearings */
for (const c of V.sph) {
  const r = G.sphere(...c.p, c.R), t = '[' + c.p.join(', ') + ' R=' + c.R + ']';
  near(r.d, c.d, 1e-9 * Math.max(1, c.d) + 1e-6, 'sphere distance ' + t); near(r.c, c.c, 1e-12 * Math.max(1, c.c) + 1e-13, 'central angle ' + t); near(r.cVector, c.c, 1e-12 * Math.max(1, c.c) + 1e-13, 'vector central angle ' + t);
  if (c.init === null) { eq(r.init, null, 'no bearing for identical points ' + t); }
  else if (c.c > 1e-6 && Math.abs(c.c - Math.PI) > 1e-6 && Math.abs(c.p[0]) < 89.999 && Math.abs(c.p[2]) < 89.999) { near(angdiff(r.init, c.init), 0, 1e-7, 'initial bearing ' + t); near(angdiff(r.fin, c.fin), 0, 1e-7, 'final bearing ' + t); }
}
/* meridian and equator closed forms on WGS84 */
for (const c of V.mer) { const r = G.inverse(...c.p); near(r.s12, c.s, 1e-6, 'meridian arc [' + c.p.join(', ') + ']'); }
for (const c of V.eq) { const r = G.inverse(...c.p); near(r.s12, c.s, 1e-7, 'equatorial arc [' + c.p.join(', ') + ']'); eq(r.azi1 === 90 || r.azi1 === 270, true, 'equatorial azimuth ' + c.p.join(',')); }
/* published line: Flinders Peak to Buninyong */
{ const r = G.inverse(-(37 + 57 / 60 + 3.72030 / 3600), 144 + 25 / 60 + 29.52440 / 3600, -(37 + 39 / 60 + 10.15610 / 3600), 143 + 55 / 60 + 35.38390 / 3600);
  near(r.s12, 54972.271, 1e-3, 'Flinders Peak to Buninyong distance'); near(r.azi1, 306 + 52 / 60 + 5.37 / 3600, 1e-5, 'Flinders Peak forward azimuth'); near(r.azi2, 127 + 10 / 60 + 25.07 / 3600 + 180, 1e-5, 'arrival azimuth (reverse azimuth + 180)'); }
near(G.inverse(0, 0, 90, 0).s12, 10001965.7293, 1e-4, 'equator to pole'); near(G.inverse(-90, 0, 90, 0).s12, 20003931.4586, 1e-3, 'pole to pole'); near(G.inverse(0, 0, 0, 180).s12, 20003931.4586, 1e-3, 'antipodal on the equator goes over the pole');
/* parser */
for (const c of V.parse) {
  const r = G.parseAngle(c.t, c.k, 'Field'), t = JSON.stringify(c.t) + ' as ' + c.k;
  if (c.t.trim() === '') { eq(r.empty, true, 'blank is flagged empty ' + t); continue; }
  if (c.err) { eq(r.err !== undefined, true, 'must refuse ' + t); eq(typeof r.err === 'string' && r.err.length > 8, true, 'message ' + t); } else { eq(r.err, undefined, 'must accept ' + t + ' (' + r.err + ')'); near(r.deg, c.deg, 1e-12, 'value ' + t); }
}
eq(G.parseAngle('40.7128', 'lat', 'x').fmt, 'dd', 'format dd'); eq(G.parseAngle('40 42.767', 'lat', 'x').fmt, 'ddm', 'format ddm'); eq(G.parseAngle('40 42 46 N', 'lat', 'x').fmt, 'dms', 'format dms'); eq(Object.is(G.parseAngle('-0', 'lat', 'x').deg, 0), true, 'minus zero is 0');
/* API behaviour */
const C = (a, b, c, d, o) => G.calc(Object.assign({ lat1: a, lon1: b, lat2: c, lon2: d }, o || {}));
let r = C('28.6139', '77.2090', '19.0760', '72.8777');
eq(r.ok && r.verifyOk, true, 'Delhi to Mumbai verified'); near(r.ellipsoid.d.km, 1144.5264, 5e-4, 'Delhi to Mumbai ellipsoid km'); near(r.sphere.d.km, 1148.0965, 5e-4, 'Delhi to Mumbai sphere km');
near(r.ellipsoid.d.mi, r.ellipsoid.m / 1609.344, 1e-9, 'miles'); near(r.ellipsoid.d.nmi, r.ellipsoid.m / 1852, 1e-9, 'nautical miles'); eq(r.model, 'ellipsoid', 'default model is the ellipsoid'); eq(r.unit, 'km', 'default unit');
near(r.primary.value, r.ellipsoid.d.km, 1e-12, 'primary value'); eq(r.verify.length >= 6, true, 'enough checks'); eq(/undefined|NaN|null|Infinity/.test(JSON.stringify([r.steps, r.notes, r.warnings, r.sentence, r.summary])), false, 'no undefined or NaN text');
eq(r.notes.some((x) => /driving/.test(x)), true, 'states that this is not driving distance');
r = C('28.6139 N', '77.2090 E', '19°04′33.6″ N', '72°52′39.7″ E', { model: 'sphere', unit: 'mi' }); eq(r.ok, true, 'DMS accepted'); eq(r.model, 'sphere', 'sphere model'); near(r.primary.value, r.sphere.d.mi, 1e-12, 'primary follows the model and unit'); eq(r.p2.fmtLat, 'dms', 'format reported');
r = C('40.6413', '-73.7781', '51.4700', '-0.4543'); eq(r.verifyOk, true, 'New York to London verified'); eq(r.ellipsoid.d.km > 5500 && r.ellipsoid.d.km < 5600, true, 'transatlantic distance plausible'); eq(angdiff(r.ellipsoid.azi1, 51.38) < 0.01, true, 'initial bearing northeast');
r = C('-17.7134', '178.0650', '-13.7590', '-172.1046'); eq(r.crossesAM, true, 'antimeridian crossing flagged'); near(r.dLon, 9.8304, 1e-4, 'longitude difference taken the short way'); eq(r.notes.some((x) => /antimeridian/.test(x)), true, 'antimeridian note'); eq(r.verifyOk, true, 'antimeridian verified');
r = C('10', '20', '10', '20'); eq(r.same, true, 'identical places'); eq(r.ellipsoid.m, 0, 'zero distance'); eq(r.ellipsoid.azi1, null, 'no bearing'); eq(r.verifyOk, true, 'identical verified');
r = C('0', '0', '0.5', '179.5'); eq(r.antipodal, true, 'antipodal warning'); eq(r.warnings.length, 1, 'one warning'); eq(r.verifyOk, true, 'near antipodal verified');
r = C('90', '0', '-90', '0'); eq(r.verifyOk, true, 'pole to pole verified'); eq(r.notes.some((x) => /pole/.test(x)), true, 'pole note');
r = C('51.5', '-0.12', '51.5', '-0.12', { places: 5 }); eq(r.places, 5, 'places');
r = C('0', '0', '3', '4', { radius: 'equatorial' }); near(r.radiusM, 6378137, 0, 'equatorial radius'); r = C('0', '0', '3', '4', { radius: 'custom', customRadiusKm: '3389.5' }); near(r.radiusM, 3389500, 1e-6, 'custom radius (Mars)');
eq(C('0', '0', '3', '4', { radius: 'custom', customRadiusKm: '' }).ok, false, 'blank custom radius refused'); eq(C('0', '0', '3', '4', { radius: 'custom', customRadiusKm: '5' }).ok, false, 'tiny custom radius refused');
eq(C('0', '0', '3', '4', { places: 9 }).ok, false, 'places above 8 refused'); eq(C('0', '0', '3', '4', { unit: 'parsec' }).ok, false, 'unknown unit refused'); eq(C('0', '0', '3', '4', { model: 'flat' }).ok, false, 'unknown model refused');
for (const [args, f] of [[['a', '0', '3', '4'], 0], [['0', '', '3', '4'], 1], [['0', '0', '91', '4'], 2], [['0', '0', '3', '181'], 3], [['0', '0', '3', '4 N'], 3], [['0 E', '0', '3', '4'], 0]]) { const e = C(...args); eq(e.ok, false, 'must refuse ' + args.join('|')); eq(e.field, f, 'field index ' + args.join('|')); eq(e.empty === undefined, true, 'not an empty hint'); }
eq(C('', '', '', '').empty, true, 'all blank is an empty hint');
/* properties */
let seed = 9; const rnd = (m) => { seed = (seed * 48271) % 2147483647; return seed % m; }, u = (m) => rnd(1e6) / 1e6 * m;
for (let i = 0; i < 300; i++) {
  const la1 = u(178) - 89, lo1 = u(358) - 179, la2 = u(178) - 89, lo2 = u(358) - 179, f = G.inverse(la1, lo1, la2, lo2), b = G.inverse(la2, lo2, la1, lo1), t = '[' + [la1, lo1, la2, lo2].map((x) => x.toFixed(4)).join(', ') + ']';
  near(f.s12, b.s12, 1e-6, 'symmetry ' + t); near(angdiff(f.azi1, b.azi2 + 180), 0, 1e-8, 'reverse azimuth ' + t); near(angdiff(f.azi2, b.azi1 + 180), 0, 1e-8, 'reverse arrival azimuth ' + t);
  near(G.inverse(-la1, lo1, -la2, lo2).s12, f.s12, 1e-6, 'north-south mirror ' + t); near(G.inverse(la1, -lo1, la2, -lo2).s12, f.s12, 1e-6, 'east-west mirror ' + t); near(G.inverse(la1, lo1 + 37, la2, lo2 + 37).s12, f.s12, 1e-6, 'longitude shift ' + t);
  const sp = G.sphere(la1, lo1, la2, lo2, 6371008.8).d; eq(Math.abs(f.s12 - sp) <= 0.007 * sp + 1e-6, true, 'ellipsoid within 0.7 % of sphere ' + t); eq(f.residual < 1e-12, true, 'residual ' + t);
  const m = G.inverse(la1, lo1, (la1 + la2) / 2, G.wrap180(lo1 + G.wrap180(lo2 - lo1) / 2)), m2 = G.inverse(la2, lo2, (la1 + la2) / 2, G.wrap180(lo1 + G.wrap180(lo2 - lo1) / 2)); eq(m.s12 + m2.s12 >= f.s12 - 1e-6, true, 'triangle inequality ' + t);
}
for (let i = 0; i < 100; i++) { const la = u(160) - 80, lo = u(340) - 170, d = G.inverse(la, lo, la + 1e-6, lo), s = Math.abs(G.inverse(la, lo, la + 1e-6, lo).s12); near(s, 0.11 * (1 + 0 * i), 0.012, 'a microdegree of latitude is about 0.11 m'); }
const t0 = Date.now(); for (let i = 0; i < 300; i++) G.inverse(-80 + i * 0.5, i, 70 - i * 0.3, 90 - i); eq(Date.now() - t0 < 4000, true, '300 geodesics in under 4 seconds');
console.log(fail ? fail + ' FAILED of ' + n : 'geodist: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
