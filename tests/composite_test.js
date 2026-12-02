/* Tests for the composite area engine (tools/composite_engine.js): closed-form areas and boundaries, overlap handling, openings, validation, quick sum, and the built page. */
const C = require('../tools/composite_engine.js'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); }, eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const near = (a, b, m, t) => { n++; if (!(Math.abs(a - b) <= (t || 1e-10) * Math.max(1, Math.abs(b)))) bad(m + ': ' + a + ' vs ' + b); };
const R = (x, y, w, h, op, name) => ({ type: 'rect', x, y, w, h, op: op || 'add', name }), Ci = (cx, cy, r, op, name) => ({ type: 'circle', cx, cy, r, op: op || 'add', name }), pi = Math.PI;
const L = (c, u) => C.layout(c, u || 'm');
function check(nm, comps, area, outer, open) {
  const r = L(comps); ok(r.ok, nm + ' ok'); if (!r.ok) { console.log(r.error); return r; }
  near(r.areaM2, area, nm + ' area'); const sum = r.comps.reduce((s, c) => s + c.contribM2, 0); near(sum, area, nm + ' contributions add up to the net area');
  if (outer !== undefined) { near(r.outerM, outer, nm + ' external boundary', 1e-9); near(r.openingsM, open || 0, nm + ' openings boundary', 1e-9); near(r.boundaryM, outer + (open || 0), nm + ' total boundary', 1e-9); near(r.loopAreaM2, area, nm + ' boundary loops reproduce the area (Green)', 1e-9); }
  return r;
}
check('L-shape', [R(0, 0, 10, 8, 'add'), R(6, 5, 4, 3, 'sub')], 68, 36, 0);
check('T-shape', [R(0, 6, 12, 3), R(4, 0, 4, 6)], 60, 42, 0);
check('slab with hole', [R(0, 0, 10, 8), R(3, 2, 2, 2, 'sub')], 76, 36, 8);
check('two holes', [R(0, 0, 10, 8), R(1, 1, 2, 2, 'sub'), R(5, 4, 3, 2, 'sub')], 80 - 4 - 6, 36, 18);
check('overlapping rooms', [R(0, 0, 6, 4), R(4, 0, 6, 4)], 40, 28, 0); const ov = L([R(0, 0, 6, 4), R(4, 0, 6, 4)]); near(ov.overlapAddM2, 8, 'overlap amount'); ok(ov.warnings.length === 1, 'overlap warning');
check('adjacent rooms share an edge', [R(0, 0, 5, 4), R(5, 0, 5, 4)], 40, 28, 0);
check('opening touching the edge', [R(0, 0, 10, 8), R(0, 0, 3, 2, 'sub')], 74, 36, 0);
check('stacked partial overlap of three', [R(0, 0, 4, 4), R(2, 2, 4, 4), R(4, 4, 4, 4)], 16 + 16 + 16 - 4 - 4, undefined);
check('triangle', [{ type: 'tri', x1: 0, y1: 0, x2: 4, y2: 0, x3: 0, y3: 3, op: 'add' }], 6, 12, 0);
check('polygon component', [{ type: 'poly', text: '0,0\n10,0\n9,8\n2,6', op: 'add' }], 59, 10 + Math.sqrt(65) + Math.sqrt(53) + Math.sqrt(40), 0);
check('triangle on a rectangle (house)', [R(0, 0, 6, 4), { type: 'tri', x1: 0, y1: 4, x2: 6, y2: 4, x3: 3, y3: 7, op: 'add' }], 24 + 9, 6 + 4 + 4 + 2 * Math.hypot(3, 3), 0);
/* each component's own area is its own, never carried over from the previous component */
const own = L([R(0, 0, 12, 3, 'add', 'bar'), R(4, 0, 4, 6, 'add', 'stem'), Ci(1, 1, 1, 'sub', 'dot'), { type: 'tri', x1: 20, y1: 0, x2: 24, y2: 0, x3: 20, y3: 3, op: 'add', name: 'tri' }, { type: 'poly', text: '30,0\n32,0\n32,2\n30,2', op: 'add', name: 'poly' }]);
eq(own.comps.map((c) => c.name + ':' + parseFloat(c.areaM2.toFixed(6))).join(' '), 'bar:36 stem:24 dot:3.141593 tri:6 poly:4', 'own areas of mixed components'); near(own.comps[1].overlapM2, 12 - 0, 'stem overlap with bar is the shared 12 m2 (4 x 3)');
ok(L([R(0, 0, 10, 8), R(6, 5, 4, 3, 'sub')]).warnings.length === 0, 'corner cut inside the outer rectangle gives no warning'); ok(L([R(0, 6, 12, 3), R(4, 0, 4, 6)]).warnings.length === 0, 'touching shapes give no overlap warning');
/* circles: closed forms, accuracy a few parts per million */
const c1 = L([Ci(0, 0, 5)]); near(c1.areaM2, 25 * pi, 'circle area', 1e-12); near(c1.outerM, 10 * pi, 'circle circumference', 5e-6); ok(c1.approx, 'circle labelled approximate');
const rg = L([Ci(0, 0, 5), Ci(0, 0, 2, 'sub')]); near(rg.areaM2, 21 * pi, 'ring area', 1e-9); near(rg.outerM, 10 * pi, 'ring outer', 5e-6); near(rg.openingsM, 4 * pi, 'ring inner', 5e-6);
const bay = L([R(0, 0, 4, 4), Ci(4, 2, 2)]); near(bay.areaM2, 16 + 2 * pi, 'room with half-round bay', 5e-6); near(bay.outerM, 12 + 2 * pi, 'bay boundary', 5e-6);
const lens = 8 * Math.acos(0.5) - Math.sqrt(12); const uc = L([Ci(0, 0, 2), Ci(2, 0, 2)]); near(uc.areaM2, 8 * pi - lens, 'union of two circles (lens formula)', 5e-6); near(uc.overlapAddM2, lens, 'lens overlap', 5e-5);
near(L([R(0, 0, 10, 8), Ci(5, 4, 1.5, 'sub')]).areaM2, 80 - 2.25 * pi, 'slab minus round hole', 1e-9);
/* order independence */
const A = [R(0, 0, 10, 8), R(3, 2, 2, 2, 'sub'), R(8, 6, 4, 4), Ci(6, 5, 1, 'sub')]; const a0 = L(A).areaM2; near(L([A[3], A[1], A[2], A[0]]).areaM2, a0, 'order does not change the net area', 1e-12);
/* pinch point: outline touches itself, so the outer edge and openings cannot be separated, but the totals still hold */
const pn = L([R(0, 0, 2, 2), R(2, 2, 2, 2)]); near(pn.areaM2, 8, 'pinch area'); near(pn.boundaryM, 16, 'pinch total boundary'); ok(pn.outerM === null, 'pinch: outer not separated');
/* openings outside or partial */
const outsd = L([R(0, 0, 4, 4), R(10, 10, 2, 2, 'sub', 'Far hole')]); near(outsd.areaM2, 16, 'outside opening removes nothing'); ok(/removes nothing/.test(outsd.warnings.join()), 'outside warning');
const part = L([R(0, 0, 4, 4), R(3, 3, 3, 3, 'sub', 'Edge hole')]); near(part.areaM2, 15, 'partial opening'); ok(/only 1\.0000/.test(part.warnings.join()), 'partial warning'); near(part.outerM, 16, 'partial opening notch boundary');
/* units */
near(L([R(0, 0, 10, 8), R(6, 5, 4, 3, 'sub')], 'ft').areaM2, 68 * 0.3048 * 0.3048, 'feet layout'); near(L([R(0, 0, 100, 100)], 'cm').areaM2, 1, 'cm layout');
/* validation */
const er = (comps, re, m, u) => { const r = L(comps, u); ok(!r.ok && re.test(r.error), m + ' -> ' + (r.error || 'accepted')); };
er([], /at least one/, 'empty'); er([R(0, 0, 4, 4, 'sub')], /something to remove from/, 'no added shape'); er([R(0, 0, 0, 4)], /greater than zero/, 'zero width'); er([R(0, 0, -1, 4)], /greater than zero/, 'negative width'); er([R('a', 0, 1, 1)], /not a number/, 'text x');
er([R(0, 0, 4, 4), R(-1, -1, 6, 6, 'sub')], /nothing is left/, 'opening removes everything'); er([Ci(0, 0, 0)], /greater than zero/, 'zero radius'); er([{ type: 'tri', x1: 0, y1: 0, x2: 1, y2: 1, x3: 2, y3: 2, op: 'add' }], /one line/, 'flat triangle');
er([{ type: 'poly', text: '0,0\n4,4\n4,0\n0,4', op: 'add' }], /crosses itself/, 'crossing polygon'); er([{ type: 'poly', text: '0,0\n1,1', op: 'add' }], /at least 3/, 'two points'); er([{ type: 'blob', op: 'add' }], /unknown shape/, 'unknown type'); er([R(0, 0, 1, 1)], /Unknown length unit/, 'bad unit', 'zz');
er(Array.from({ length: 31 }, () => R(0, 0, 1, 1)), /At most 30/, 'too many');
/* quick sum */
const q1 = C.quickSum([{ shape: 'rectangle', vals: { l: 10, w: 8 }, op: 'add' }, { shape: 'rectangle', vals: { l: 4, w: 3 }, op: 'sub' }]); near(q1.areaM2, 68, 'quick L-shape'); ok(q1.warnings.length === 1, 'quick sum states overlaps are not detected');
near(C.quickSum([{ shape: 'rectangle', vals: { l: 10, w: 8 }, op: 'add' }, { shape: 'circle', vals: { r: 1.5 }, op: 'sub' }]).areaM2, 80 - 2.25 * pi, 'quick slab minus circle');
near(C.quickSum([{ shape: 'square', vals: { a: 1 }, unit: 'ft', op: 'add' }, { shape: 'square', vals: { a: 10 }, unit: 'cm', op: 'sub' }]).areaM2, 0.3048 * 0.3048 - 0.01, 'quick mixed units');
near(C.quickSum([{ shape: 'sector', vals: { r: 6, t: 60 }, op: 'add' }, { shape: 'triangle', vals: { b: 2, h: 3 }, op: 'add' }]).areaM2, 6 * pi + 3, 'quick sector plus triangle');
ok(/nothing is left/.test(C.quickSum([{ shape: 'square', vals: { a: 2 }, op: 'add' }, { shape: 'square', vals: { a: 2 }, op: 'sub' }]).error), 'quick: removal equals addition'); ok(/something to remove|shape to add/.test(C.quickSum([{ shape: 'square', vals: { a: 2 }, op: 'sub' }]).error), 'quick: nothing added'); ok(/Component 1/.test(C.quickSum([{ shape: 'square', vals: { a: 0 }, op: 'add' }]).error), 'quick: bad dimension is named'); ok(!C.quickSum([]).ok, 'quick: empty');
/* page */
const hp = path.join(__dirname, '..', 'calculators', 'composite-area-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description'); eq((html.match(/<h1>/g) || []).length, 1, 'one h1');
  ['c-rows', 'c-qrows', 'c-add', 'c-qadd', 'c-unit', 'c-aunit', 'c-dec', 'c-svg', 'c-out', 'c-work', 'c-msg', 'c-copy', 'c-csv', 'c-reset'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN'); eq((txt.match(/<h3>/g) || []).length, 10, 'ten FAQ questions'); ok(/aria-current="page" href="\.\.\/composite-area-calculator\/">Mode 04 · Composite Area/.test(html) && /Mode 05 · Land Area &amp; Plot<\/a>/.test(html) && /Mode 06 · Area Unit Converter<\/a>/.test(html) && /Mode 07 · Surface Coverage &amp; Material<\/a>/.test(html) && /Mode 08 · Engineering Area<\/a>/.test(html), 'mode strip');
  ['area-calculator', 'perimeter-calculator', 'polygon-area-calculator'].forEach((m) => ok(fs.readFileSync(path.join(__dirname, '..', 'calculators', m, 'index.html'), 'utf8').indexOf('href="../composite-area-calculator/">Mode 04') >= 0, m + ' links Mode 04'));
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org|www\.googletagmanager|www\.google-analytics)/.test((() => { try { return require('./approved_remote.js'); } catch (e) { return { stripApproved: (t) => t.replace(/https:\/\/(analytics\.google\.com|region1\.google-analytics\.com)/g, '') }; } })().stripApproved(txt)), 'no outside hosts'); ok(txt.indexOf('68.0000 m²') >= 0 && txt.indexOf('60.0000 m²') >= 0 && txt.indexOf('40.0000 m²') >= 0, 'worked examples');
}
console.log('composite engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
