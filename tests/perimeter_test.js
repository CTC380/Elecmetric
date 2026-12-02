/* Tests for the perimeter engine (tools/perimeter_engine.js): independent closed-form values, validation, coordinates, and the built Perimeter Calculator page. */
const P = require('../tools/perimeter_engine.js'), A = require('../tools/area_engine.js'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); }, eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const near = (a, b, m, t) => { n++; if (!(Math.abs(a - b) <= (t || 1e-11) * Math.max(1, Math.abs(b)))) bad(m + ': ' + a + ' vs ' + b); };
const pi = Math.PI, rh = (a, b) => { const h = ((a - b) / (a + b)) ** 2; return pi * (a + b) * (1 + 3 * h / (10 + Math.sqrt(4 - 3 * h))); };
const V = [['square', { a: 5 }, 20], ['rectangle', { l: 8, w: 5 }, 26], ['triangle', { a: 13, b: 14, c: 15 }, 42], ['right-triangle', { a: 5, b: 12 }, 30], ['equilateral', { a: 4 }, 12], ['parallelogram', { b: 10, s: 7 }, 34],
  ['trapezoid', { a: 12, b: 6, c: 5, d: 5 }, 28], ['rhombus', { s: 5 }, 20], ['rhombus', { d1: 6, d2: 8 }, 20], ['kite', { a: 5, b: 8 }, 26], ['polygon', { n: 6, s: 2 }, 12], ['circle', { r: 7 }, 14 * pi], ['semicircle', { r: 4 }, 4 * pi + 8],
  ['quarter', { r: 4 }, 2 * pi + 8], ['sector', { r: 6, t: 60 }, 2 * pi + 12], ['segment', { r: 6, t: 180 }, 6 * pi + 12], ['segment', { r: 6, t: 90 }, 3 * pi + 12 * Math.sin(pi / 4)], ['annulus', { R: 5, r: 3 }, 16 * pi], ['ellipse', { a: 5, b: 3 }, rh(5, 3)], ['ellipse', { a: 4, b: 4 }, 8 * pi]];
V.forEach(([id, v, e]) => { const r = P.solve(id, v, {}); ok(r.ok, id + ' ok'); if (r.ok) { near(r.perimM, e, 'perimeter ' + id + JSON.stringify(v)); near(r.parts.reduce((s, p) => s + p.m, 0), e, 'parts sum to total ' + id); } });
near(P.solve('sector', { r: 6, t: pi / 3 }, { angle: 'rad' }).perimM, 2 * pi + 12, 'sector in radians');
near(P.solve('rectangle', { l: 12, w: 3 }, { units: { l: 'ft' } }).perimM, 2 * (12 * 0.3048 + 3), 'mixed units'); near(P.solve('square', { a: 100 }, { unit: 'cm' }).perimM, 4, 'cm');
eq(P.solve('circle', { r: 7 }, {}).exact, '14π m', 'exact circumference'); ok(P.solve('ellipse', { a: 5, b: 3 }, {}).approx, 'ellipse approximate');
const e0 = P.solve('ellipse', { a: 5, b: 3 }, {}).compare; ok(Math.abs(e0.ramanujan1 - e0.ramanujan2) < 1e-4, 'Ramanujan I and II agree closely');
const err = (id, v, o, re, m) => { const r = P.solve(id, v, o || {}); ok(!r.ok && re.test(r.error), m + ' -> ' + (r.error || 'accepted')); };
err('rectangle', { l: 0, w: 1 }, {}, /greater than zero/, 'zero'); err('rectangle', { l: -1, w: 1 }, {}, /greater than zero/, 'negative'); err('rectangle', { l: '', w: 1 }, {}, /Enter Length/, 'blank'); err('rectangle', { l: 'x', w: 1 }, {}, /not a number/, 'text');
err('triangle', { a: 1, b: 2, c: 3 }, {}, /cannot form a triangle/, 'degenerate'); err('trapezoid', { a: 12, b: 6, c: 2, d: 2 }, {}, /cannot close/, 'legs too short'); err('trapezoid', { a: 12, b: 6, c: 20, d: 2 }, {}, /cannot close/, 'legs differ too much');
err('rhombus', {}, {}, /side s, or both diagonals/, 'rhombus no data'); err('rhombus', { s: 5, d1: 6, d2: 7 }, {}, /do not agree/, 'rhombus inconsistent'); err('rhombus', { s: 3, d1: 8 }, {}, /shorter than twice/, 'diagonal too long');
err('polygon', { n: 2, s: 1 }, {}, /whole number from 3/, 'two sides'); err('sector', { r: 1, t: 400 }, {}, /at most 360/, 'sector angle'); err('segment', { r: 1, t: 360 }, {}, /less than 360/, 'segment angle'); err('annulus', { R: 2, r: 2 }, {}, /greater than the inner/, 'annulus'); err('nope', {}, {}, /Unknown shape/, 'unknown');
/* coordinates */
const c1 = P.solvePolygon('0,0\n10,0\n9,8\n2,6', 'm'); near(c1.perimM, 10 + Math.sqrt(65) + Math.sqrt(53) + Math.sqrt(40), 'irregular plot'); eq(c1.warnings.length, 0, 'simple plot has no warnings'); eq(c1.parts.length, 4, 'four edges');
near(P.solvePolygon('A, 0, 0\nB, 4, 0\nC, 4, 3', 'm').perimM, 12, 'labelled 3-4-5 triangle'); near(P.solvePolygon('0 0\n3 0\n3 3\n0 3\n0 0', 'm').perimM, 12, 'closing point repeated'); ok(/repeats the first/.test(P.solvePolygon('0 0\n3 0\n3 3\n0 3\n0 0', 'm').warnings[0]), 'closing note');
ok(/crosses itself/.test(P.solvePolygon('0,0\n4,4\n4,0\n0,4', 'm').warnings.join()), 'self-crossing flagged'); near(P.solvePolygon('0,0\n1000,0\n1000,1000\n0,1000', 'km').perimM, 4e6, 'km coordinates');
const ce = (t, re, m) => { const r = P.solvePolygon(t, 'm'); ok(!r.ok && re.test(r.error), m + ' -> ' + (r.error || 'accepted')); };
ce('0,0\n1,1', /at least 3/, 'two points'); ce('0,0\n1,x\n2,2', /not a number/, 'text value'); ce('0,0\n1\n2,2', /two numbers/, 'one number'); ce('0,0\n0,0\n1,1', /same/, 'duplicate point'); ce('', /at least 3/, 'empty');
const hp = path.join(__dirname, '..', 'calculators', 'perimeter-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description'); eq((html.match(/<h1>/g) || []).length, 1, 'one h1');
  ['p-shape', 'p-fields', 'p-text', 'p-cunit', 'p-master', 'p-ounit', 'p-dec', 'p-out', 'p-work', 'p-msg', 'p-copy', 'p-csv'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN'); eq((txt.match(/<h3>/g) || []).length, 10, 'ten FAQ questions'); ok(/aria-current="page">Mode 02 · Perimeter &amp; Boundary/.test(html), 'mode strip');
  ok(/href="\.\.\/area-calculator\/">Mode 01/.test(html), 'links Mode 01'); ok(/Mode 02 · Perimeter &amp; Boundary<\/a>/.test(fs.readFileSync(path.join(__dirname, '..', 'calculators', 'area-calculator', 'index.html'), 'utf8')), 'Mode 01 links Mode 02');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org|www\.googletagmanager|www\.google-analytics)/.test((() => { try { return require('./approved_remote.js'); } catch (e) { return { stripApproved: (t) => t.replace(/https:\/\/(analytics\.google\.com|region1\.google-analytics\.com)/g, '') }; } })().stripApproved(txt)), 'no outside hosts'); ok(txt.indexOf('31.6669 m') >= 0, 'irregular plot example');
}
console.log('perimeter engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
