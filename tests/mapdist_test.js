/* Tests for tools/mapdist_engine.js (Distance Platform, Mode 04, Interactive Map Distance).
   Mercator pixels and tile indices are checked against tests/mapdist_vectors.json (mpmath, 40 digits, different expression), plus the slippy-map anchors
   z10 San Francisco 163/395 and London 511/340. Route, search, report, CSV and GeoJSON are checked against the geodesic engine and their own formats. */
const M = require('../tools/mapdist_engine.js'), G = require('../tools/geodist_engine.js'), V = require('./mapdist_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const near = (a, b, tol, m) => { n++; if (!(Math.abs(a - b) <= tol)) bad(m + ': got ' + a + ', expected ' + b); };
for (const c of V.cases.concat(V.anchors)) {
  const t = '[' + c.lat + ', ' + c.lon + ' z' + c.z + ']', p = M.project(c.lat, c.lon, c.z);
  near(p[0], c.x, 1e-6 * Math.max(1, Math.pow(2, c.z - 8)) + 1e-6, 'pixel x ' + t); near(p[1], c.y, 1e-6 * Math.max(1, Math.pow(2, c.z - 8)) + 1e-6, 'pixel y ' + t);
  const tx = c.tx2 !== undefined ? c.tx2 : c.tx, ty = c.ty2 !== undefined ? c.ty2 : c.ty;
  if (Math.abs(p[0] / 256 - Math.round(p[0] / 256)) > 1e-6 && Math.abs(p[1] / 256 - Math.round(p[1] / 256)) > 1e-6) { eq(Math.floor(p[0] / 256), tx, 'tile x ' + t); eq(Math.floor(p[1] / 256), ty, 'tile y ' + t); }
  const u = M.unproject(p[0], p[1], c.z); near(u.lat, c.lat, 1e-8, 'round trip latitude ' + t); near(G.wrap180(u.lon - c.lon), 0, 1e-8, 'round trip longitude ' + t);
}
near(M.project(90, 0, 3)[1], 0, 1e-6, 'latitude clamped at the Mercator limit'); eq(M.project(-90, 0, 3)[1] > 2047.9999, true, 'south limit');
/* view geometry */
const v = { lat: 28.6139, lon: 77.2090, z: 6, w: 800, h: 460 };
let s = M.toScreen(v.lat, v.lon, v); near(s[0], 400, 1e-9, 'centre x'); near(s[1], 230, 1e-9, 'centre y');
let f = M.fromScreen(400, 230, v); near(f.lat, v.lat, 1e-9, 'centre latitude back'); near(f.lon, v.lon, 1e-9, 'centre longitude back');
for (let i = 0; i < 200; i++) { const sx = (i * 37) % 800, sy = (i * 61) % 460, p = M.fromScreen(sx, sy, v), q = M.toScreen(p.lat, p.lon, v); near(q[0], sx, 1e-6, 'screen round trip x'); near(q[1], sy, 1e-6, 'screen round trip y'); }
const w = { lat: 0, lon: 179.5, z: 4, w: 800, h: 460 }, a = M.toScreen(0, -179.5, w); near(a[0] - 400, (M.project(0, -179.5, 4)[0] + M.worldSize(4)) - M.project(0, 179.5, 4)[0], 1e-9, 'antimeridian: the nearer copy of a longitude is drawn');
eq(M.fromScreen(10, 10, { lat: 84, lon: 0, z: 2, w: 800, h: 460 }), null, 'above the top of the world gives no position');
const cz = M.constrain({ lat: 84, lon: 200, z: 3, w: 800, h: 460 }); eq(cz.lon, -160, 'longitude wrapped'); eq(cz.lat < 84, true, 'view kept inside the world');
eq(M.minZoom(460), 1, 'min zoom for 460 px'); eq(M.minZoom(900), 2, 'min zoom for 900 px');
/* tiles */
const tl = M.tiles({ lat: 0, lon: 0, z: 1, w: 512, h: 512 }, 'https://t.example/{z}/{x}/{y}.png'); eq(tl.length, 4, 'four tiles cover a 512 px view at z1'); eq(tl.map((x) => x.key).sort().join(), '1/0/0,1/0/1,1/1/0,1/1/1', 'tile keys'); eq(tl.find((x) => x.key === '1/0/0').left, 0, 'tile left'); eq(tl[0].url.indexOf('https://t.example/1/') === 0, true, 'tile url');
const tw = M.tiles({ lat: 0, lon: 179.9, z: 2, w: 800, h: 460 }, '{z}/{x}/{y}'); eq(tw.every((x) => x.x >= 0 && x.x < 4), true, 'tile x wraps around the antimeridian'); eq(tw.every((x) => x.y >= 0 && x.y < 4), true, 'tile y stays in range');
const tv = { lat: 37.7749, lon: -122.4194, z: 10, w: 600, h: 400 }, tt = M.tiles(tv, '{z}/{x}/{y}'), sf = tt.find((x) => x.key === '10/163/395'); eq(!!sf, true, 'the San Francisco tile is in view'); const sp = M.toScreen(37.7749, -122.4194, tv); eq(sp[0] >= sf.left && sp[0] <= sf.left + 256 && sp[1] >= sf.top && sp[1] <= sf.top + 256, true, 'the point lies inside its tile on screen');
eq(M.tiles({ lat: 0, lon: 0, z: 3, w: 400, h: 400 }, '{s}').every((x) => /^[abc]$/.test(x.url)), true, 'subdomain placeholder');
/* coordinate parsing and search */
const P = (t) => M.parseCoordinates(t);
near(P('28.6139, 77.2090').lat, 28.6139, 1e-12, 'decimal pair'); near(P('28.6139,77.2090').lon, 77.2090, 1e-12, 'no space'); near(P('-33.87; 151.21').lat, -33.87, 1e-12, 'semicolon'); near(P('40.7128 -74.0060').lon, -74.006, 1e-12, 'space separated');
near(P('40°42′46″N 74°0′22″W').lat, 40 + 42 / 60 + 46 / 3600, 1e-12, 'DMS latitude'); near(P('40°42′46″N 74°0′22″W').lon, -(74 + 22 / 3600), 1e-12, 'DMS longitude'); near(P('40 42 46 N, 74 0 22 W').lon, -(74 + 22 / 3600), 1e-12, 'DMS with comma'); near(P('74 0 22 W, 40 42 46 N').lat, 40 + 42 / 60 + 46 / 3600, 1e-12, 'swapped order with letters'); near(P('N 40 42 46 W 74 0 22').lon, -(74 + 22 / 3600), 1e-12, 'prefix letters');
eq(P('Delhi'), null, 'a name is not a coordinate'); eq(P('95, 10').error !== undefined, true, 'out of range latitude gives an error'); eq(P('10, 200').error !== undefined, true, 'out of range longitude gives an error'); eq(P('1,2,3'), null, 'three numbers are not a pair'); eq(P(''), null, 'blank');
let r = M.search('delhi'); eq(r.matches[0].name, 'Delhi', 'Delhi first'); near(r.matches[0].lat, 28.61, 1e-9, 'Delhi latitude'); eq(M.search('sao paulo').matches[0].name, 'Sao Paulo', 'diacritic-free match'); eq(M.search('S\u00e3o Paulo').matches[0].name, 'Sao Paulo', 'diacritics folded'); eq(M.search('KANNUR').matches.some((x) => /Kannur/.test(x.name)), true, 'case-insensitive'); eq(M.search('tiru').matches[0].name, 'Tirupati', 'prefix match'); eq(M.search('qqqqzzzz').matches.length, 0, 'no match');
eq(M.search('28.6, 77.2').coord.lat, 28.6, 'coordinates found by search'); eq(M.search('95, 10').error !== undefined, true, 'search reports a coordinate error'); eq(M.search('india').matches.length > 3, true, 'country search finds several'); eq(M.search('heathrow').matches[0].name.indexOf('Heathrow') >= 0, true, 'airport');
const names = new Set(); for (const g of M.GAZ) { eq(g[2] >= -90 && g[2] <= 90 && g[3] >= -180 && g[3] <= 180, true, 'gazetteer range ' + g[0]); eq(names.has(g[0]), false, 'unique name ' + g[0]); names.add(g[0]); }
eq(M.GAZ.length > 150, true, 'gazetteer size');
/* route */
const A = { lat: 28.61, lon: 77.21 }, B = { lat: 19.08, lon: 72.88 }, C = { lat: 12.97, lon: 77.59 }, D = { lat: 13.08, lon: 80.27 };
r = M.route([A, B]); const k = G.inverse(A.lat, A.lon, B.lat, B.lon); near(r.total, k.s12, 1e-9, 'two-point route equals the geodesic'); near(r.legs[0].azi1, k.azi1, 1e-9, 'bearing'); eq(r.straight, null, 'no straight-line row for two points'); eq(r.ratio, null, 'no ratio');
r = M.route([A, B, C, D]); eq(r.legs.length, 3, 'three legs'); near(r.total, r.legs.reduce((s2, g) => s2 + g.m, 0), 1e-6, 'total is the sum'); near(r.legs[2].cumulative, r.total, 1e-6, 'cumulative ends at the total'); eq(r.straight.m < r.total, true, 'route is longer than the straight line'); eq(r.ratio > 1, true, 'ratio above 1');
const rs = M.route([A, B, C], { model: 'sphere', radiusM: 6378137 }); near(rs.total, G.sphere(A.lat, A.lon, B.lat, B.lon, 6378137).d + G.sphere(B.lat, B.lon, C.lat, C.lon, 6378137).d, 1e-6, 'sphere route with equatorial radius'); eq(rs.model, 'sphere', 'model');
eq(M.route([A, A]).legs[0].same, true, 'identical markers'); eq(M.route([A]).legs.length, 0, 'one marker has no legs'); near(M.route([A]).total, 0, 0, 'zero total');
const ck = M.checks(M.route([A, B, C, D]), [A, B, C, D]); eq(ck.ok, true, 'route checks pass'); eq(M.checks(M.route([A, B]), [A, B]).list.length, 4, 'two-point has the extra Mode 03 check'); eq(M.checks(M.route([A, B]), [A, B]).ok, true, 'two-point checks pass');
/* exports */
const pts = [A, B, C], rr = M.route(pts), rep = M.report(rr, pts, { unit: 'mi', places: 2 }); eq(/not a road, driving, walking or cable-route/.test(rep), true, 'report states the measurement type'); eq(/Total route length/.test(rep), true, 'report total line'); eq(rep.split('\n').filter((x) => /^Leg /.test(x)).length, 2, 'report legs'); eq(/\bmi\b/.test(rep), true, 'report unit'); eq(/undefined|NaN/.test(rep), false, 'no undefined text');
const rep2 = M.report(M.route([A, B]), [A, B]); eq(/^Distance: /m.test(rep2), true, 'two-point report says Distance'); eq(/Ellipsoid .* km; sphere/.test(rep2), true, 'two-point model comparison');
const cs = M.csv(rr, { unit: 'km' }).trim().split('\n'); eq(cs.length, 3, 'CSV rows'); eq(cs[0].split(',').length, 11, 'CSV header columns'); eq(cs[1].split(',').length, 11, 'CSV row columns'); near(Number(cs[2].split(',')[9]), rr.totalEllipsoid / 1000, 1e-5, 'CSV cumulative'); eq(cs[0].indexOf('distance_km') > 0, true, 'CSV unit in header');
const gj = JSON.parse(M.geojson(rr, pts)); eq(gj.type, 'FeatureCollection', 'GeoJSON type'); eq(gj.features[0].geometry.type, 'LineString', 'line'); eq(gj.features[0].geometry.coordinates[0][0], A.lon, 'GeoJSON is longitude first'); eq(gj.features[0].geometry.coordinates[0][1], A.lat, 'then latitude'); eq(gj.features.length, 4, 'one line and three points'); eq(gj.features[3].properties.index, 3, 'point index');
eq(M.MEASURE.indexOf('not a road') > 0, true, 'measurement label');
console.log(fail ? fail + ' FAILED of ' + n : 'mapdist: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
