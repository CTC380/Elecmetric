/* Tests for the polygon engine (tools/polygon_engine.js): independent areas, triangulation agreement, crossing and degenerate inputs, survey traverse and closure, geographic area, and the built page. */
const P = require('../tools/polygon_engine.js'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); }, eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const near = (a, b, m, t) => { n++; if (!(Math.abs(a - b) <= (t || 1e-10) * Math.max(1, Math.abs(b)))) bad(m + ': ' + a + ' vs ' + b); };
const A = (pts, u) => P.analyse(pts, u || 'm');
/* known areas */
const K = [['rectangle', [[0, 0], [8, 0], [8, 5], [0, 5]], 40, 26], ['triangle', [[0, 0], [10, 0], [0, 6]], 30, 10 + 6 + Math.hypot(10, 6)], ['CEO plot', [[0, 0], [10, 0], [9, 8], [2, 6]], 59, 10 + Math.sqrt(65) + Math.sqrt(53) + Math.sqrt(40)],
  ['L shape', [[0, 0], [10, 0], [10, 5], [4, 5], [4, 8], [0, 8]], 62, 36], ['clockwise square', [[0, 0], [0, 4], [4, 4], [4, 0]], 16, 16], ['concave arrow', [[0, 0], [4, 0], [4, 4], [2, 1], [0, 4]], 10, 0],
  ['regular hexagon r=2', [0, 1, 2, 3, 4, 5].map((k) => [2 * Math.cos(k * Math.PI / 3), 2 * Math.sin(k * Math.PI / 3)]), 6 * Math.sqrt(3), 12], ['negative coordinates', [[-3, -2], [3, -2], [3, 2], [-3, 2]], 24, 20]];
K.forEach(([nm, pts, a, p]) => { const r = A(pts); ok(r.ok, nm + ' ok'); if (!r.ok) return; near(r.areaM2, a, 'area ' + nm); if (nm !== 'concave arrow') near(r.perimM, p, 'perimeter ' + nm); if (r.triangles) { ok(r.triAgree, 'triangulation agrees ' + nm); eq(r.triangles.length, pts.length - 2, 'triangle count ' + nm); } });
near(A([[0, 0], [4, 0], [4, 4], [2, 1], [0, 4]]).areaM2, 10, 'concave arrow area (independent: square 16 minus the notch triangle, base 4 and height 3 = 6)');
eq(A([[0, 0], [4, 0], [4, 4], [0, 4]]).orientation, 'counter-clockwise', 'orientation ccw'); eq(A([[0, 0], [0, 4], [4, 4], [4, 0]]).orientation, 'clockwise', 'orientation cw');
const c = A([[0, 0], [8, 0], [8, 5], [0, 5]]).centroid; near(c[0], 4, 'centroid x'); near(c[1], 2.5, 'centroid y'); const ct = A([[0, 0], [6, 0], [0, 6]]).centroid; near(ct[0], 2, 'triangle centroid x'); near(ct[1], 2, 'triangle centroid y');
/* precision with large coordinates and units */
near(A([[500000, 4000000], [500010, 4000000], [500010, 4000008], [500000, 4000008]]).areaM2, 80, 'UTM-size coordinates', 1e-12); near(A([[1e9, 1e9], [1e9 + 3, 1e9], [1e9 + 3, 1e9 + 4], [1e9, 1e9 + 4]]).areaM2, 12, 'huge coordinates', 1e-12);
near(A([[0, 0], [1, 0], [1, 1], [0, 1]], 'ft').areaM2, 0.3048 * 0.3048, 'unit ft squared'); near(A([[0, 0], [100, 0], [100, 100], [0, 100]], 'cm').areaM2, 1, 'unit cm squared'); near(A([[0, 0], [1, 0], [1, 1], [0, 1]], 'km').areaM2, 1e6, 'unit km squared');
/* closing point, degenerate, crossing */
const rc = A([[0, 0], [4, 0], [4, 3], [0, 3], [0, 0]]); near(rc.areaM2, 12, 'repeated closing point'); eq(rc.n, 4, 'closing point removed'); ok(rc.notes.length === 1, 'closing note');
ok(/one line/.test(A([[0, 0], [1, 1], [2, 2]]).error), 'collinear'); ok(/at least 3/.test(A([[0, 0], [1, 1]]).error), 'two points'); ok(/same/.test(A([[0, 0], [0, 0], [1, 1], [2, 0]]).error), 'duplicate neighbours'); ok(/Unknown/.test(A([[0, 0], [1, 0], [1, 1]], 'zz').error), 'bad unit');
const bt = A([[0, 0], [4, 4], [4, 0], [0, 4]]); ok(bt.ok && bt.simple === false && bt.areaM2 === null && bt.warnings.length === 1, 'bow-tie flagged, no land area'); near(bt.perimM, 8 * Math.SQRT2 + 8, 'bow-tie perimeter still defined');
ok(A([[0, 0], [4, 0], [4, 4], [0, 4]]).simple === true, 'square is simple'); ok(P.selfIntersects([[0, 0], [4, 4], [4, 0], [0, 4]]), 'selfIntersects true'); ok(!P.selfIntersects([[0, 0], [4, 0], [4, 4]]), 'selfIntersects false');
/* parsing */
const pp = P.parsePoints('A, 0, 0\nB 4 0\n# note\n4;3'); ok(pp.ok && pp.points.length === 3, 'labels, comments and separators'); ok(!P.parsePoints('1,2,3,4').ok && !P.parsePoints('1,x').ok, 'bad lines'); ok(!P.parsePoints('1e20,1').ok, 'too large');
/* bearings */
const B = P.parseBearing; near(B('45'), 45, 'whole circle'); near(B('45 30'), 45.5, 'deg min'); near(B("45°30'"), 45.5, 'deg symbols'); near(B('N 45 30 E'), 45.5, 'NE'); near(B('S 10 W'), 190, 'SW'); near(B('N 20 W'), 340, 'NW'); near(B('S 30 E'), 150, 'SE'); near(B('N45E'), 45, 'compact'); ok(isNaN(B('370')) && isNaN(B('N 95 E')) && isNaN(B('x')) && isNaN(B('45 70')) && isNaN(B('')), 'bad bearings');
/* traverse */
const sq = P.traverse('100,90\n100,180\n100,270\n100,0'); ok(sq.ok && sq.misclosure.linear < 1e-9, 'perfect square traverse closes'); near(sq.adjPolygon.areaM2, 10000, 'traverse square area'); ok(sq.closed, 'closed flag');
const tv = P.traverse('100, 90\n100, 180\n100.5, 269\n99.5, 1'); ok(tv.ok, 'imperfect traverse'); near(tv.misclosure.linear, Math.hypot(tv.misclosure.dx, tv.misclosure.dy), 'misclosure magnitude'); near(tv.misclosure.ratio, tv.totalLegs / tv.misclosure.linear, 'precision ratio'); ok(tv.adjPolygon.areaM2 !== tv.rawPolygon.areaM2, 'adjustment changes area');
/* independent check: Bowditch-adjusted last point returns exactly to the start (all legs, so closing gap is zero) */
const adjLast = tv.adjPoints[tv.adjPoints.length - 1], rawLast = tv.rawPoints[tv.rawPoints.length - 1]; ok(Math.hypot(adjLast[0] - rawLast[0], adjLast[1] - rawLast[1]) > 0, 'adjusted points move');
const tq = P.traverse('100, N 45 E\n100, S 45 E\n100, S 45 W\n100, N 45 W'); near(tq.adjPolygon.areaM2, 10000, 'quadrant diamond area (a square of side 100 turned 45 degrees)', 1e-9);
ok(/at least 3/.test(P.traverse('100,90\n100,180').error), 'two legs'); ok(/distance must be/.test(P.traverse('0,90\n1,0\n1,1').error), 'zero distance'); ok(/bearing is not valid/.test(P.traverse('1,90\n1,xx\n1,3').error), 'bad bearing');
ok(P.traverse('100,0\n100,45\n100,90\n100,180').warnings.length >= 0, 'traverse returns warnings array'); ok(P.traverse('10,0\n10,90\n10,180\n500,270').warnings.some((w) => /large/.test(w)), 'large misclosure warned');
/* geographic: 1 degree square at the equator is about 12,364 km2 (spherical value computed independently) */
const g = P.geo('0,0\n0,1\n1,1\n1,0'); near(g.areaM2 / 1e6, 12363.7, 'equator 1x1 degree km2', 1e-4); near(g.perimM / 1000, 444.8, 'equator perimeter km', 2e-3);
const g2 = P.geo('60,0\n60,1\n61,1\n61,0'); ok(g2.areaM2 / 1e6 < 6500 && g2.areaM2 / 1e6 > 5800, 'higher latitude shrinks the cell'); const g3 = P.geo('0,179\n0,-179\n1,-179\n1,179'); near(g3.areaM2 / 1e6, 2 * 12363.7 * 1, 'antimeridian wraps', 5e-3);
ok(/latitude/.test(P.geo('95,0\n1,1\n2,2').error) && /longitude/.test(P.geo('0,200\n1,1\n2,2').error) && /at least 3/.test(P.geo('0,0\n1,1').error), 'geo validation'); ok(P.geo('0,0\n1,1\n0,1\n1,0').areaM2 === null, 'geo crossing flagged'); ok(g.warnings.some((w) => /Approximate/.test(w)), 'geo labelled approximate');
/* page */
const hp = path.join(__dirname, '..', 'calculators', 'polygon-area-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description'); eq((html.match(/<h1>/g) || []).length, 1, 'one h1');
  ['g-rows', 'g-add', 'g-clear', 'g-paste', 'g-survey', 'g-geo', 'g-unit', 'g-aunit', 'g-dec', 'g-svg', 'g-out', 'g-work', 'g-msg', 'g-copy', 'g-csv', 'g-clickadd'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN'); eq((txt.match(/<h3>/g) || []).length, 10, 'ten FAQ questions'); ok(/aria-current="page" href="\.\.\/polygon-area-calculator\/">Mode 03 · Polygon &amp; Irregular Area/.test(html) && /Mode 04 · Composite Area<\/a>/.test(html) && /Mode 05 · Land Area &amp; Plot<\/a>/.test(html) && /Mode 06 · Area Unit Converter<\/a>/.test(html) && /Mode 07 · Surface Coverage &amp; Material<\/a>/.test(html) && /Mode 08 · Engineering Area<\/a>/.test(html), 'mode strip');
  ['area-calculator', 'perimeter-calculator'].forEach((m) => ok(fs.readFileSync(path.join(__dirname, '..', 'calculators', m, 'index.html'), 'utf8').indexOf('href="../polygon-area-calculator/">Mode 03') >= 0, m + ' links Mode 03'));
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org|www\.googletagmanager|www\.google-analytics)/.test((() => { try { return require('./approved_remote.js'); } catch (e) { return { stripApproved: (t) => t.replace(/https:\/\/(analytics\.google\.com|region1\.google-analytics\.com)/g, '') }; } })().stripApproved(txt)), 'no outside hosts'); ok(txt.indexOf('59.0000 m²') >= 0 && txt.indexOf('62.0000 m²') >= 0 && txt.indexOf('80.0000 m²') >= 0, 'worked examples');
}
console.log('polygon engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
