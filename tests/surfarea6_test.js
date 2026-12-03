/* Tests for Surface Area Calculator Mode 06 (Surface Coating & Material Calculator): independent vectors (gen_surfarea6_vectors.py), the worked example of the Surface Area CEO decision
   (100 m2, 2 coats, 10 m2/L = 20 L), the order of efficiency and wastage, rounding up to whole containers and rolls, and the built page. */
const C = require('../tools/surfarea6_engine.js'), S = require('../tools/surfarea_engine.js'), V = require('./surfarea6_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const near = (a, b, tol, m) => { n++; const d = Math.abs(a - b) / Math.max(Math.abs(b), 1e-300); if (!(d <= tol)) bad(m + ': got ' + a + ', expected ' + b + ' (relative ' + d.toExponential(2) + ')'); };
const A100 = [{ type: 'area', areaUnit: 'm2', values: { a: '100' } }];
for (const c of V.cases) {
  const r = C.compute(c.cfg), tag = c.cfg.app + ' ' + JSON.stringify(c.cfg.p) + ' ' + c.cfg.lines.map((l) => l.type).join('+');
  if (!r.ok) { bad('refused ' + tag + ' -> ' + r.error); continue; }
  near(r.gross, Number(c.gross), 1e-11, 'gross area ' + tag); if (c.expect.area !== undefined) near(r.area, Number(c.expect.area), 1e-11, 'net area ' + tag);
  const map = { theoretical: 'theoretical', afterEfficiency: 'afterEfficiency', quantity: 'quantity', covBase: 'covBase', areaNeeded: 'areaNeeded', pieceArea: 'pieceArea' };
  Object.keys(c.expect).forEach((k) => { if (k === 'area') return; if (k === 'packs' || k === 'pieces') ok(r[k] === Number(c.expect[k]), k + ' whole count ' + tag + ': ' + r[k] + ' vs ' + c.expect[k]); else if (k === 'cost') near(r.cost, Number(c.expect.cost), 1e-11, 'cost ' + tag); else near(r[map[k] || k], Number(c.expect[k]), 1e-11, k + ' ' + tag); });
}
for (const c of V.invalid) { const r = C.compute(c); ok(r.ok === false && /\w{6}/.test(r.error || ''), 'invalid accepted: ' + JSON.stringify(c).slice(0, 140)); }
/* the spec's worked example */
let r = C.compute({ app: 'paint', lines: A100, p: { coats: '2', cov: '10', covUnit: 'm2/L' } }); near(r.quantity, 20, 1e-14, 'CEO example: 100 x 2 / 10 = 20 litres'); ok(r.qtyUnit === 'L', 'in litres'); ok(r.theoretical === r.quantity && r.afterEfficiency === r.quantity, 'defaults add no efficiency or wastage');
/* order of the factors: divide by efficiency, then add wastage */
r = C.compute({ app: 'paint', lines: A100, p: { coats: '2', cov: '10', covUnit: 'm2/L', eff: '80', waste: '10' } }); near(r.afterEfficiency, 25, 1e-14, '20 / 0.8'); near(r.quantity, 27.5, 1e-14, 'then x 1.1'); near(r.theoretical, 20, 1e-14, 'theoretical');
/* whole containers and rolls */
ok(C.compute({ app: 'paint', lines: A100, p: { coats: '1', cov: '10', pack: '10' } }).packs === 1, 'exactly one container'); ok(C.compute({ app: 'paint', lines: A100, p: { coats: '1', cov: '10', pack: '9.9' } }).packs === 2, 'a hair over rounds up'); ok(C.compute({ app: 'paint', lines: A100, p: { coats: '3', cov: '10', pack: '10' } }).packs === 3, 'three');
ok(C.compute({ app: 'insulation', lines: [{ type: 'area', areaUnit: 'm2', values: { a: '20' } }], p: { pieceW: '1', pieceL: '10', pieceUnit: 'm' } }).pieces === 2, 'exact two rolls'); ok(C.compute({ app: 'insulation', lines: [{ type: 'area', areaUnit: 'm2', values: { a: '20.01' } }], p: { pieceW: '1', pieceL: '10', pieceUnit: 'm' } }).pieces === 3, 'a little over: three');
/* units */
near(C.compute({ app: 'paint', lines: A100, p: { coats: '1', cov: '10', covUnit: 'm2/L', qtyUnit: 'gal' } }).quantity, 10 / 3.785411784, 1e-14, 'litres to US gallons'); near(C.compute({ app: 'paint', lines: A100, p: { coats: '1', cov: '400', covUnit: 'ft2/gal' } }).quantity, 100 / (400 * 0.3048 * 0.3048) * 3.785411784 / 3.785411784, 1e-13, 'ft2 per gallon');
near(C.compute({ app: 'paint', lines: [{ type: 'area', areaUnit: 'ft2', values: { a: '1076.391041671' } }], p: { coats: '1', cov: '10' } }).quantity, 10, 1e-9, 'ft2 area input'); near(C.compute({ app: 'powder', lines: A100, p: { coats: '1', cov: '10', covUnit: 'm2/lb' } }).quantity, 10, 1e-14, 'powder in pounds per m2/lb');
/* film method: theoretical coverage = 10 VS / DFT */
near(C.compute({ app: 'paint', lines: A100, p: { method: 'film', vs: '60', dft: '100' } }).covBase, 6, 1e-14, '60% solids at 100 microns = 6 m2/L'); near(C.compute({ app: 'powder', lines: A100, p: { method: 'film', dft: '80', density: '1.5' } }).covBase, 1000 / 120, 1e-14, 'powder 80 um at 1.5 g/cm3');
near(C.compute({ app: 'powder', lines: [{ type: 'area', areaUnit: 'm2', values: { a: '100' } }], p: { method: 'film', dft: '80', density: '1.5' } }).quantity, 12, 1e-13, '100 m2 x 80 um x 1.5 = 12 kg');
/* deductions, quantities of items, line types */
near(C.compute({ app: 'paint', lines: A100, deduct: { value: '30', unit: 'm2' }, p: { coats: '1', cov: '10' } }).quantity, 7, 1e-14, 'area not treated is taken off'); near(C.compute({ app: 'paint', lines: [{ type: 'panel', unit: 'm', values: { l: '2', w: '3' }, opt: '2', qty: '4' }], p: { coats: '1', cov: '1' } }).area, 48, 1e-13, 'panel, two sides, four of them');
near(S.compute('cylinder', { r: 3, h: 10 }, { unit: 'cm', outUnit: 'm2' }).total, C.lineArea({ type: 'cyl', unit: 'cm', values: { r: '3', h: '10' }, opt: 'curved2' }, 1, []).area, 1e-14, 'cylinder with both ends agrees with Mode 01'); near(C.lineArea({ type: 'box', unit: 'cm', values: { l: '4', w: '3', h: '5' }, opt: 'all' }, 1, []).area, 94e-4, 1e-13, 'box, all faces');
near(C.lineArea({ type: 'box', unit: 'cm', values: { l: '4', w: '3', h: '5' }, opt: 'nobottom' }, 1, []).area, 82e-4, 1e-13, 'box without the bottom'); near(C.lineArea({ type: 'hemi', unit: 'cm', values: { r: '5' }, opt: 'curved' }, 1, []).area, 50 * Math.PI * 1e-4, 1e-13, 'hemisphere curved');
ok(C.APPS.length === 8 && C.LINES.length === 7, 'eight applications and seven line types');
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'surface-coating-material-calculator', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['cc-apps', 'cc-lines', 'cc-params', 'cc-out', 'cc-err', 'cc-dec', 'cc-steps', 'cc-deduct', 'cc-note2'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 06 · Coating &amp; Material/.test(html) && /href="\.\.\/composite-solid-surface-area\/">Mode 05/.test(html), 'mode strip');
  ok(require('./approved_remote.js').stripChrome(html).indexOf('localStorage') < 0 && require('./approved_remote.js').stripChrome(html).indexOf('sessionStorage') < 0, 'nothing stored'); ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq'); ok(/20 litres/.test(txt) && /27\.5/.test(txt), 'worked example on the page');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('surface area Mode 06: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
