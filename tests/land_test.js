/* Tests for the land engine (tools/land_engine.js): plot areas, regional unit definitions (none treated as universal), exclusions, custom units, validation, and the built page. */
const L = require('../tools/land_engine.js'), A = require('../tools/area_engine.js'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); }, eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': ' + a + ' vs ' + b); };
const near = (a, b, m, t) => { n++; if (!(Math.abs(a - b) <= (t || 1e-10) * Math.max(1e-300, Math.abs(b)))) bad(m + ': ' + a + ' vs ' + b); };
const FT = 0.09290304, P = (t, v, u) => L.plot(t, v, { unit: u || 'm' });
/* plots */
let r = P('rectangle', { l: 60, w: 40 }, 'ft'); near(r.areaM2, 2400 * FT, 'rectangle 60x40 ft in m2'); near(r.areaM2 / FT, 2400, 'rectangle in ft2'); near(r.areaM2 / 0.83612736, 2400 / 9, 'gaj = ft2 / 9'); near(r.perimM, 200 * 0.3048, 'rectangle perimeter');
r = P('square', { a: 50 }, 'ft'); near(r.areaM2 / FT, 2500, 'square'); near(r.perimM / 0.3048, 200, 'square perimeter');
r = P('triangle', { a: 60, b: 80, c: 100 }, 'ft'); near(r.areaM2 / FT, 2400, 'right triangle 60-80-100'); near(r.perimM / 0.3048, 240, 'triangle perimeter');
r = P('trapezoid', { a: 90, b: 60, h: 20, c: 25, d: 25 }, 'ft'); near(r.areaM2 / FT, 1500, 'trapezoid area'); near(r.perimM / 0.3048, 200, 'trapezoid perimeter'); r = P('trapezoid', { a: 90, b: 60, h: 20 }, 'ft'); near(r.areaM2 / FT, 1500, 'trapezoid area without legs'); ok(r.perimM === null && /slanting/.test(r.perimNote), 'no perimeter without the slanting sides');
r = P('quad', { ab: 30, bc: 40, cd: 50, da: 40, ac: 50 }, 'm'); near(r.areaM2, 600 + Math.sqrt(70 * 20 * 30 * 20), 'irregular four-sided plot'); near(r.perimM, 160, 'quad perimeter'); eq(r.points.length, 4, 'quad has 4 corners');
const sq = P('quad', { ab: 10, bc: 10, cd: 10, da: 10, ac: Math.SQRT2 * 10 }, 'm'); near(sq.areaM2, 100, 'a square built from four sides and a diagonal', 1e-9);
/* the quad geometry reproduces its area when its corners are fed to the polygon engine (independent check) */
const POLY = require('../tools/polygon_engine.js'); const qa = POLY.analyse(P('quad', { ab: 30, bc: 40, cd: 50, da: 40, ac: 50 }, 'm').points, 'm'); near(qa.areaM2, 600 + Math.sqrt(70 * 20 * 30 * 20), 'quad corners give the same area by the shoelace formula', 1e-9);
r = P('coords', { text: '0,0\n60,0\n60,40\n0,40' }, 'ft'); near(r.areaM2 / FT, 2400, 'coordinate plot'); near(r.perimM / 0.3048, 200, 'coordinate perimeter');
r = P('coords', { text: '0,0\n10,0\n9,8\n2,6' }, 'm'); near(r.areaM2, 59, 'coordinate irregular plot');
near(P('rectangle', { l: 12, w: 3 }, 'ft').areaM2, 36 * FT, 'feet are squared'); near(L.plot('rectangle', { l: 12, w: 3 }, { unit: 'm', units: { l: 'ft' } }).areaM2, 12 * 0.3048 * 3, 'mixed units');
/* standard and regional unit definitions */
const acre = 4046.8564224, cv = (m2, sel) => { const o = {}; L.convertAll(m2, sel).forEach((x) => { o[x.id] = x.value; }); return o; };
const c = cv(acre, { std: ['m2', 'ft2', 'yd2', 'acre', 'ha'], regional: ['guntha', 'cent', 'decimal', 'ground', 'kanal', 'marla', 'bigha-pucca', 'biswa-pucca', 'bigha-wb', 'katha-wb', 'bigha-assam', 'katha-assam'] });
near(c.ft2, 43560, '1 acre = 43,560 ft2', 1e-12); near(c.yd2, 4840, '1 acre = 4,840 yd2 (gaj)', 1e-12); near(c.ha, 0.40468564224, '1 acre in hectares', 1e-12); near(c.guntha, 40, '1 acre = 40 guntha', 1e-12); near(c.cent, 100, '1 acre = 100 cent', 1e-12); near(c.kanal, 8, '1 acre = 8 kanal', 1e-12); near(c.decimal, 100, '1 acre = 100 decimal', 1e-12);
near(c.marla, 160, '1 acre = 160 marla (20 per kanal)', 1e-12); near(c.ground, 43560 / 2400, '1 acre in ground'); near(c['bigha-pucca'], 1.6, '1 acre = 1.6 pucca bigha'); near(c['biswa-pucca'], 32, '1 acre = 32 pucca biswa'); near(c['bigha-wb'], 43560 / 14400, 'bigha WB'); near(c['katha-wb'], 60.5, 'katha WB'); near(c['bigha-assam'], 43560 / 14400, 'bigha Assam'); near(c['katha-assam'], 15.125, 'katha Assam');
near(L.unitToM2({ kind: 'regional', id: 'guntha' }), 1089 * FT, 'guntha in m2'); near(L.unitToM2({ kind: 'regional', id: 'cent' }), 435.6 * FT, 'cent in m2'); near(L.unitToM2({ kind: 'std', id: 'ft2' }), FT, 'ft2 in m2'); near(L.unitToM2({ kind: 'std', id: 'yd2' }), 0.83612736, 'gaj in m2', 1e-12); near(L.unitToM2({ kind: 'std', id: 'are' }), 100, 'are');
near(L.unitToM2({ kind: 'custom', custom: { value: '20000', per: 'ft2' } }), 20000 * FT, 'custom unit in ft2'); near(L.unitToM2({ kind: 'custom', custom: { value: '2500', per: 'm2' } }), 2500, 'custom unit in m2'); near(L.unitToM2({ kind: 'custom', custom: { value: '3025', per: 'yd2' } }), 3025 * 0.83612736, 'custom unit in yd2', 1e-12);
ok(L.unitToM2({ kind: 'custom', custom: { value: '0', per: 'ft2' } }) === null && L.unitToM2({ kind: 'custom', custom: { value: 'x' } }) === null && L.unitToM2({ kind: 'regional', id: 'nope' }) === null, 'invalid units rejected');
const cu = L.convertAll(2400 * FT, { std: ['ft2'], custom: { name: 'local bigha', value: '20000', per: 'ft2' } }); near(cu[1].value, 0.12, 'custom unit result'); eq(cu[1].name, 'local bigha', 'custom unit name'); ok(/20000 ft²/.test(cu[1].def), 'custom definition stated');
/* regional table integrity: every unit states its region and definition; ids unique; nothing is stated as universal */
const ids = L.REGIONAL.map((u) => u.id); eq(new Set(ids).size, ids.length, 'unit ids unique'); L.REGIONAL.forEach((u) => ok(u.ft2 > 0 && u.region && u.def && u.name, 'complete definition ' + u.id));
L.REGIONAL.filter((u) => /bigha/.test(u.id)).forEach((u) => ok(/\(/.test(u.name) && !/universal/i.test(u.def), 'bigha is always qualified by place: ' + u.id)); eq(L.REGIONAL.filter((u) => u.id === 'bigha').length, 0, 'no unqualified bigha');
L.PRESETS.forEach((p) => p.units.forEach((id) => ok(ids.indexOf(id) >= 0, 'preset ' + p.id + ' uses a defined unit ' + id)));
ok(L.convertAll(acre, { regional: ['guntha'] }).every((x) => x.kind !== 'regional' || (x.def && x.region)), 'regional results carry their definition and region');
/* net area */
const base = P('rectangle', { l: 60, w: 40 }, 'ft'); let nr = L.net(base, [{ op: 'sub', kind: 'rect', l: 60, w: 5, unit: 'ft' }, { op: 'sub', kind: 'circle', r: 4, unit: 'ft' }, { op: 'sub', kind: 'direct', value: 2, unitSpec: { kind: 'regional', id: 'cent' } }], { unit: 'ft' });
near(nr.netM2 / FT, 2400 - 300 - Math.PI * 16 - 871.2, 'net after exclusions'); eq(nr.rows.length, 3, 'three rows'); ok(nr.warnings.length === 1, 'positions-not-checked warning');
nr = L.net(base, [{ op: 'add', kind: 'tri', b: 20, h: 10, unit: 'ft' }], { unit: 'ft' }); near(nr.netM2 / FT, 2500, 'addition'); nr = L.net(base, [{ op: 'sub', kind: 'direct', value: 2, unitSpec: { kind: 'std', id: 'yd2' } }], { unit: 'ft' }); near(nr.netM2 / FT, 2400 - 18, 'direct gaj exclusion');
nr = L.net(base, [], { unit: 'ft' }); near(nr.netM2, base.areaM2, 'no rows'); eq(nr.warnings.length, 0, 'no rows, no warning');
const nerr = (rows, re, m) => { const x = L.net(base, rows, { unit: 'ft' }); ok(!x.ok && re.test(x.error), m + ' -> ' + (x.error || 'accepted')); };
nerr([{ op: 'sub', kind: 'direct', value: 3000, unitSpec: { kind: 'std', id: 'ft2' } }], /nothing is left/, 'exclusions exceed the plot'); nerr([{ op: 'sub', kind: 'rect', l: 0, w: 5, unit: 'ft', name: 'Road' }], /Road: length must be greater than zero/, 'zero length is named'); nerr([{ op: 'sub', kind: 'circle', r: 'x', unit: 'ft' }], /not a number/, 'text radius');
nerr([{ op: 'sub', kind: 'direct', value: 5, unitSpec: { kind: 'custom', custom: { value: '' } } }], /unit is not valid/, 'custom unit without a value'); nerr([{ op: 'sub', kind: 'blob' }], /unknown kind/, 'unknown kind');
/* validation */
const er = (t, v, re, m, u) => { const x = P(t, v, u); ok(!x.ok && re.test(x.error), m + ' -> ' + (x.error || 'accepted')); };
er('rectangle', { l: 0, w: 1 }, /greater than zero/, 'zero'); er('rectangle', { l: -4, w: 1 }, /greater than zero/, 'negative'); er('rectangle', { l: '', w: 1 }, /Enter Length/, 'blank'); er('rectangle', { l: 'abc', w: 1 }, /not a number/, 'text'); er('rectangle', { l: 1e16, w: 1 }, /too large/, 'huge');
er('triangle', { a: 1, b: 2, c: 3 }, /cannot form a triangle/, 'degenerate triangle'); er('quad', { ab: 1, bc: 1, cd: 5, da: 5, ac: 10 }, /Triangle ABC/, 'triangle ABC impossible'); er('quad', { ab: 5, bc: 5, cd: 1, da: 1, ac: 6 }, /Triangle ACD/, 'triangle ACD impossible'); er('quad', { ab: 5, bc: 5, cd: 5, da: 5 }, /Enter Diagonal AC/, 'missing diagonal');
er('trapezoid', { a: 90, b: 60, h: 20, c: 25 }, /both slanting/, 'one slanting side'); er('trapezoid', { a: 90, b: 60, h: 20, c: 30, d: 30 }, /do not fit/, 'slanting sides that do not fit'); er('trapezoid', { a: 90, b: 60, h: 20, c: 10, d: 10 }, /shorter than the perpendicular/, 'slanting side shorter than the distance');
er('coords', { text: '0,0\n4,4\n4,0\n0,4' }, /crosses itself/, 'crossing boundary'); er('coords', { text: '0,0\n1,1' }, /at least 3/, 'two corners'); er('coords', { text: '' }, /at least 3/, 'empty coordinates'); er('nope', {}, /Unknown plot type/, 'unknown plot'); er('rectangle', { l: 1, w: 1 }, /Unknown length unit/, 'bad unit', 'zz');
/* the page script falls back to square feet if the headline unit is no longer valid */
const lc = fs.readFileSync(path.join(__dirname, '..', 'tools', 'land_client.js'), 'utf8'); ok(/if \(!E\.unitToM2\(\{ kind: pr\[0\], id: pr\[1\] \}\)\) pr = \['std', 'ft2'\]/.test(lc), 'headline unit falls back safely');
/* page */
const hp = path.join(__dirname, '..', 'calculators', 'land-area-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description'); eq((txt.match(/<h1>/g) || []).length, 1, 'one h1');
  ['l-type', 'l-fields', 'l-text', 'l-master', 'l-dec', 'l-primary', 'l-cname', 'l-cval', 'l-cper', 'l-rows', 'l-addrow', 'l-std', 'l-reg', 'l-presets', 'l-svg', 'l-out', 'l-work', 'l-msg', 'l-copy', 'l-csv', 'l-report'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN'); eq((txt.match(/<h3>/g) || []).length, 10, 'ten FAQ questions'); ok(/aria-current="page" href="\.\.\/land-area-calculator\/">Mode 05 · Land Area &amp; Plot/.test(html) && /Mode 06 · Area Unit Converter<\/a>/.test(html) && /Mode 07 · Surface Coverage &amp; Material<\/a>/.test(html) && /Mode 08 · Engineering Area<\/a>/.test(html), 'mode strip');
  ['area-calculator', 'perimeter-calculator', 'polygon-area-calculator', 'composite-area-calculator'].forEach((m) => ok(fs.readFileSync(path.join(__dirname, '..', 'calculators', m, 'index.html'), 'utf8').indexOf('href="../land-area-calculator/">Mode 05') >= 0, m + ' links Mode 05'));
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org|www\.googletagmanager|www\.google-analytics)/.test((() => { try { return require('./approved_remote.js'); } catch (e) { return { stripApproved: (t) => t.replace(/https:\/\/(analytics\.google\.com|region1\.google-analytics\.com)/g, '') }; } })().stripApproved(txt)), 'no outside hosts');
  L.REGIONAL.forEach((u) => ok(txt.indexOf(u.def.replace(/&/g, '&amp;')) >= 0 || txt.indexOf(u.def) >= 0, 'page lists the definition of ' + u.id)); ok(txt.indexOf('2,400.0000 ft²') >= 0 && txt.indexOf('266.6667 gaj') >= 0, 'worked examples'); ok(/not a legal survey|not a legal survey/i.test(html) && /local land records|revenue record/i.test(txt), 'disclaimers present');
}
console.log('land engine and page: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
