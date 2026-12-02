/* Tests for the 2D geometry engine (tools/area_engine.js) against tests/area_vectors.json (independent: pure-Python formulas), the CEO note's test table, validation rules,
   squared unit conversion, exact forms, and the built Area Calculator page. */
const E = require('../tools/area_engine.js'), V = require('./area_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const near = (a, b, m, tol) => { n++; const t = tol || 1e-11; if (!(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)))) bad(m + ': ' + a + ' vs ' + b); };

for (const c of V.cases) {
  const r = E.solve(c.shape, c.vals, { unit: c.unit, angle: c.angle, units: c.units || {} }), m = c.shape + ' ' + JSON.stringify(c.vals) + ' ' + c.unit + (c.note ? ' (' + c.note + ')' : '');
  if (!r.ok) { bad(m + ' failed: ' + r.error); continue; }
  near(r.areaM2, c.area, 'area ' + m);
  if (c.perim === null) ok(r.perimM === null, 'no perimeter ' + m); else near(r.perimM, c.perim, 'perimeter ' + m);
}
/* the CEO note's table (area in m2) */
const T = [['square', { a: 5 }, 25], ['rectangle', { l: 8, w: 5 }, 40], ['triangle', { b: 10, h: 6 }, 30], ['heron', { a: 13, b: 14, c: 15 }, 84], ['equilateral', { a: 4 }, 4 * Math.sqrt(3)], ['circle', { r: 7 }, 49 * Math.PI],
  ['semicircle', { r: 4 }, 8 * Math.PI], ['sector', { r: 6, t: 60 }, 6 * Math.PI], ['ellipse', { a: 5, b: 3 }, 15 * Math.PI], ['annulus', { R: 5, r: 3 }, 16 * Math.PI], ['parallelogram', { b: 10, h: 6 }, 60],
  ['trapezoid', { a: 8, b: 12, h: 5 }, 50], ['rhombus', { d1: 10, d2: 8 }, 40], ['polygon', { n: 6, s: 2 }, 6 * Math.sqrt(3)]];
T.forEach(([id, v, a]) => near(E.solve(id, v, {}).areaM2, a, 'CEO table ' + id));
/* the L-shaped example is Mode 04; here only its arithmetic via two rectangles */
near(E.solve('rectangle', { l: 10, w: 8 }, {}).areaM2 - E.solve('rectangle', { l: 4, w: 3 }, {}).areaM2, 68, 'L-shape by subtraction');
/* squared conversion factors */
near(E.convertArea(1, 'ft2'), V.conversions.m2_to_ft2, '1 m2 in ft2'); near(E.convertArea(1, 'ft2'), 10.7639104167, '1 m2 = 10.7639 ft2', 1e-9); near(E.convertArea(1, 'yd2'), V.conversions.m2_to_yd2, '1 m2 in yd2');
near(E.convertArea(4046.8564224, 'acre'), 1, 'acre'); near(E.convertArea(10000, 'ha'), 1, 'hectare'); near(E.convertArea(1, 'cm2'), 10000, '1 m2 = 10,000 cm2'); near(E.convertArea(1, 'mm2'), 1e6, '1 m2 = 1,000,000 mm2');
near(E.convertArea(1e6, 'km2'), 1, 'km2'); near(43560 * 0.3048 * 0.3048, 4046.8564224, 'acre = 43,560 ft2', 1e-9);
near(E.solve('rectangle', { l: 1, w: 1 }, { unit: 'm' }).areaM2 / E.AREA_UNITS.ft2.m2, 10.7639104167, 'rectangle 1 m x 1 m in ft2', 1e-9);
/* validation */
const err = (id, v, o, re, m) => { const r = E.solve(id, v, o || {}); ok(!r.ok && re.test(r.error), m + ' -> ' + (r.error || 'accepted')); };
err('rectangle', { l: 0, w: 1 }, {}, /greater than zero/, 'zero'); err('rectangle', { l: -2, w: 1 }, {}, /greater than zero/, 'negative'); err('rectangle', { l: '', w: 1 }, {}, /Enter Length/, 'blank');
err('rectangle', { l: 'abc', w: 1 }, {}, /not a number/, 'text'); err('rectangle', { l: '1/0', w: 1 }, {}, /not a number/, 'divide by zero'); err('rectangle', { l: 1e16, w: 1 }, {}, /too large/, 'huge');
err('heron', { a: 1, b: 2, c: 3 }, {}, /cannot form a triangle/, 'degenerate triangle'); err('heron', { a: 1, b: 2, c: 10 }, {}, /cannot form a triangle/, 'impossible triangle');
err('sas', { a: 3, b: 4, C: 180 }, {}, /less than 180/, 'SAS 180 degrees'); err('sas', { a: 3, b: 4, C: 4 }, { angle: 'rad' }, /less than/, 'SAS 4 rad'); err('sector', { r: 2, t: 361 }, {}, /at most 360/, 'sector over 360'); err('segment', { r: 2, t: 360 }, {}, /less than 360/, 'segment 360');
err('annulus', { R: 3, r: 3 }, {}, /greater than the inner/, 'annulus equal radii'); err('annulus', { R: 2, r: 3 }, {}, /greater than the inner/, 'annulus reversed');
err('polygon', { n: 2, s: 1 }, {}, /whole number from 3/, 'polygon 2 sides'); err('polygon', { n: 5.5, s: 1 }, {}, /whole number from 3/, 'polygon 5.5 sides'); err('polygon', { n: 1001, s: 1 }, {}, /whole number from 3/, 'polygon 1001 sides');
err('parallelogram', { b: 10, h: 6, s: 5 }, {}, /shorter than the perpendicular height/, 'slanted side shorter than height'); err('trapezoid', { a: 8, b: 12, h: 5, c: 5 }, {}, /both legs/, 'one leg only');
err('trapezoid', { a: 8, b: 4, h: 3, c: 5, d: 5 }, {}, /do not fit/, 'legs that do not fit'); err('kite', { d1: 6, d2: 10, a: 5, b: 5 }, {}, /do not fit/, 'kite sides that do not fit'); err('kite', { d1: 6, d2: 10, a: 2, b: 5 }, {}, /longer than half/, 'kite side too short');
err('nonsense', {}, {}, /Unknown shape/, 'unknown shape');
/* parsing */
eq(E.parseNumber('3/4'), 0.75, 'fraction'); eq(E.parseNumber('1 1/2'), 1.5, 'mixed number'); eq(E.parseNumber(' 2.5 '), 2.5, 'spaces'); eq(E.parseNumber('1,234.5'), 1234.5, 'thousands comma'); eq(E.parseNumber('.5'), 0.5, 'leading dot'); eq(E.parseNumber('1e3'), 1000, 'exponent');
ok(isNaN(E.parseNumber('')) && isNaN(E.parseNumber('x')) && isNaN(E.parseNumber('1/0')) && isNaN(E.parseNumber('1 1/0')), 'bad numbers');
/* exact forms */
const X = (id, v, o) => E.solve(id, v, o || {}).exact;
eq(X('circle', { r: 7 }), '49π m²', 'exact circle'); eq(X('equilateral', { a: 4 }), '4√3 m²', 'exact equilateral'); eq(X('polygon', { n: 6, s: 2 }), '6√3 m²', 'exact hexagon'); eq(X('semicircle', { r: 4 }), '8π m²', 'exact semicircle');
eq(X('sector', { r: 6, t: 60 }), '6π m²', 'exact sector'); eq(X('annulus', { R: 5, r: 3 }), '16π m²', 'exact annulus'); eq(X('ellipse', { a: 5, b: 3 }), '15π m²', 'exact ellipse'); eq(X('heron', { a: 13, b: 14, c: 15 }), '84 m²', 'exact Heron 13-14-15');
eq(X('heron', { a: 3, b: 4, c: 6 }), '0.25√455 m²', 'exact Heron 3-4-6 as radical'); eq(X('circle', { r: 1 }), 'π m²', 'coefficient 1');
eq(X('circle', { r: 2 }, { units: { r: 'ft' }, unit: 'ft' }), '4π ft²', 'exact keeps the entered unit'); eq(E.solve('rectangle', { l: 12, w: 3 }, { units: { l: 'ft' } }).exact, null, 'no exact form for mixed units');
eq(E.solve('circle', { r: 7 }, {}).perimExact, '14π m', 'exact circumference'); ok(E.solve('ellipse', { a: 5, b: 3 }, {}).approx === true, 'ellipse perimeter flagged approximate');
const rd = E.radical(72); eq(rd.k + ',' + rd.m, '6,2', 'radical 72'); eq(E.radical(84 * 84 * 16).k + ',' + E.radical(84 * 84 * 16).m, '336,1', 'radical perfect square');
/* numerical stability and size */
near(E.solve('heron', { a: 1e6, b: 1e6, c: 1 }, {}).areaM2, 0.25 * Math.sqrt((2e6 + 1) * 2e6 * 0 + (2e6 + 1) * (2e6 - 1)), 'thin triangle accurate', 1e-9);
ok(E.solve('rectangle', { l: 1e14, w: 1e14 }, {}).ok, 'very large rectangle');
/* formatting never rounds a nonzero value to zero */
ok(E.fmt(0.00000123, 4) !== '0.0000', 'small value kept'); eq(E.fmt(40, 4), '40.0000', 'fmt 4'); eq(E.fmt(1234.5, 2), '1,234.50', 'fmt grouping'); eq(E.fmt(1 / 3, 'auto'), '0.3333333333', 'fmt auto');
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'area-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  if (/id="a-find"/.test(html)) {
    ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description length'); eq((html.match(/<h1>/g) || []).length, 1, 'one h1');
    ['a-find', 'a-lib', 'a-fields', 'a-svg', 'a-out', 'a-work', 'a-msg', 'a-master', 'a-aunit', 'a-dec', 'a-copy', 'a-csv', 'a-save', 'a-hist', 'a-reset'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
    ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the static text'); ok(/aria-current="page">Mode 01 · Universal Shape Area/.test(html) && /Mode 02 · Perimeter &amp; Boundary<\/a>/.test(html) && /Mode 03 · Polygon &amp; Irregular Area<\/a>/.test(html) && /Mode 04 · Composite Area<\/a>/.test(html) && /Mode 05 · Land Area &amp; Plot<\/a>/.test(html) && /Mode 06 · Area Unit Converter<\/a>/.test(html) && /Mode 07 · Surface Coverage &amp; Material<\/a>/.test(html) && /Mode 08 · Engineering Area<\/a>/.test(html) && /Mode 08 · Engineering Area<\/a>/.test(html), 'mode strip');
    eq((txt.match(/<h3>/g) || []).length, 10, 'ten FAQ questions'); ok(/<section id="rules">/.test(html) && /<section id="examples">/.test(html) && /<section id="faq">/.test(html) && /<section id="related">/.test(html), 'sections');
    ok(/root\.AREA/.test(html) && !/<script[^>]+src="[^"]*area/.test(html), 'engine inlined'); ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org|www\.googletagmanager|www\.google-analytics)/.test((() => { try { return require('./approved_remote.js'); } catch (e) { return { stripApproved: (t) => t.replace(/https:\/\/(analytics\.google\.com|region1\.google-analytics\.com)/g, '') }; } })().stripApproved(txt)), 'no outside hosts');
    ['4√3 m²', '49π m²', '84 m²', '6√3 m²', '10.7639 ft²'].forEach((t) => ok(txt.indexOf(t) >= 0, 'worked example shows ' + t));
    ok(/\.sf\{/.test(html) && /\.st\{/.test(html), 'diagram styles');
  }
}
console.log('area engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
