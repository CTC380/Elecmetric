/* Tests for Surface Area Calculator Mode 08 (Engineering Surface Analysis): independent vectors (gen_surfarea8_vectors.py), hand-checked engineering cases, the rule that no template
   claims to calculate heat transfer, the stated model for every template, and the built page. */
const E = require('../tools/surfarea8_engine.js'), S = require('../tools/surfarea_engine.js'), C6 = require('../tools/surfarea6_engine.js'), V = require('./surfarea8_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const near = (a, b, tol, m) => { n++; const d = Math.abs(a - b) / Math.max(Math.abs(b), 1e-300); if (!(d <= tol)) bad(m + ': got ' + a + ', expected ' + b + ' (relative ' + d.toExponential(2) + ')'); };
const PI = Math.PI, run = (id, v, o) => E.compute(id, v, Object.assign({ unit: 'cm' }, o || {}));
for (const c of V.cases) {
  const r = E.compute(c.template, c.values, { unit: c.unit, outUnit: c.outUnit, options: c.options, tUnit: c.tUnit, material: c.material, density: c.density }), tag = c.template + ' ' + JSON.stringify(c.values) + ' ' + JSON.stringify(c.options) + ' ' + (c.material || '') + ' ' + c.unit;
  if (!r.ok) { bad('refused ' + tag + ' -> ' + r.error); continue; }
  const by = {}; r.rows.forEach((x) => { by[x.key] = x.value; });
  Object.keys(c.expect).forEach((k) => { ok(by[k] !== undefined, 'missing row ' + k + ' ' + tag); if (by[k] !== undefined) near(by[k], Number(c.expect[k]), 1e-11, k + ' ' + tag); });
  const want = Object.keys(c.expect), have = Object.keys(by); ok(have.length === want.length && have.every((k) => want.indexOf(k) >= 0), 'rows shown ' + have + ' vs ' + want + ' ' + tag);
  near(r.comps.filter((x) => x.coated).reduce((a, x) => a + x.area, 0), c.template === 'cable' && by.coat !== undefined && !c.values.ti ? by.coat : r.comps.filter((x) => x.coated).reduce((a, x) => a + x.area, 0), 1e-12, 'coated components ' + tag);
}
for (const c of V.invalid) { const r = E.compute(c.template, c.values, Object.assign({ unit: 'cm' }, c.extra)); ok(r.ok === false && /\w{6}/.test(r.error || ''), 'invalid accepted: ' + c.template + ' ' + JSON.stringify(c.values) + JSON.stringify(c.extra)); }
/* hand-checked cases */
let r = run('tank', { l: 200, w: 100, h: 150, n: 0 }); near(r.coatAreaM2, (2 * 150 * 300 + 20000) / 1e4, 1e-14, 'plain tank: walls plus cover'); ok(r.comps.some((c) => /not painted/.test(c.label) && !c.coated), 'the bottom is listed as not painted');
r = run('tank', { l: 200, w: 100, h: 150, n: 10, pw: 60, ph: 120, pt: 5 }); near(r.rows.filter((x) => x.key === 'rad')[0].value, 10 * (2 * 60 * 120 + 2 * 180 * 5), 1e-14, 'ten radiator panels');
r = run('enclosure', { l: 80, w: 40, h: 180 }, { options: { mount: 'floorwall' } }); near(r.rows[0].value, 80 * 40 + 2 * 40 * 180 + 80 * 180, 1e-14, 'floor-standing against a wall: top, front, two sides');
r = run('enclosure', { l: 80, w: 40, h: 180 }, { options: { mount: 'hood' } }); near(r.rows.filter((x) => x.key === 'faces')[0].value, 80 * 40 + 2 * 80 * 180 + 2 * 40 * 180, 1e-14, 'a hood has five faces');
r = run('enclosure', { l: 100, w: 50, h: 60, t: 3 }, { options: { mount: 'free' }, material: 'steel' }); near(r.mass, 2 * (5000 + 6000 + 3000) / 1e4 * 0.003 * 7850, 1e-13, 'mass of a 3 mm steel box');
r = run('vessel', { r: 3, h: 10 }, { options: { ends: 'both', foot: 'free' } }); near(r.rows.filter((x) => x.key === 'coat')[0].value, 78 * PI, 1e-13, 'closed cylinder 78 pi, as in Mode 01'); near(S.compute('cylinder', { r: 3, h: 10 }, { unit: 'cm' }).total, r.coatArea, 1e-13, 'vessel agrees with the Mode 01 cylinder');
near(run('vessel', { r: 3, h: 10 }, { options: { ends: 'one' } }).coatArea, 69 * PI, 1e-13, 'one end closed: 69 pi'); near(run('vessel', { r: 3, h: 10 }, { options: { ends: 'none' } }).coatArea, 60 * PI, 1e-13, 'a pipe: 60 pi');
near(run('vessel', { r: 3, h: 10, ti: 1 }, { options: { ends: 'none' } }).exposed, 2 * PI * 4 * 10, 1e-13, 'insulated pipe: cladding at r + t');
r = run('cable', { ds: 2, L: 100 }, { options: { n: '7' } }); near(r.D, 6, 1e-14, '7 wires: overall diameter 3 d'); near(r.csa, 7 * PI * 1e-4, 1e-14, '7 wires of 2 cm: area in m2 (7 pi cm2)'); near(r.csaMm2, 7 * PI * 100, 1e-13, '7 wires of 2 cm: 700 pi mm2'); near(r.fill, 7 / 9, 1e-14, 'fill of a 7-wire conductor is 7/9');
near(run('cable', { ds: 1, L: 1 }, { options: { n: '19' } }).D, 5, 1e-14, '19 wires: 5 d'); near(run('cable', { ds: 1, L: 1 }, { options: { n: '37' } }).D, 7, 1e-14, '37 wires: 7 d'); near(run('cable', { ds: 1, L: 1 }, { options: { n: '1' } }).fill, 1, 1e-14, 'solid wire fills its envelope');
near(run('cable', { ds: 2, L: 100 }, { unit: 'mm', options: { n: '7' } }).csaMm2, 7 * PI, 1e-14, 'a 7 x 2 mm conductor is 7 pi mm2'); near(run('cable', { ds: 2, L: 100 }, { options: { n: '7' } }).rows.filter((x) => x.key === 'strand')[0].value, 7 * PI * 2 * 100, 1e-14, 'surface of every wire');
r = run('foundation', { l: 200, w: 100, h: 80, e: 30 }); near(r.coatAreaM2, (20000 + 600 * 50) / 1e4, 1e-14, 'foundation exposed surface'); near(run('foundation', { l: 200, w: 100, h: 80, e: 30 }, { options: { wall: 'wall' } }).coatAreaM2, (20000 + 600 * 50 - 200 * 50) / 1e4, 1e-14, 'wall side taken off');
r = run('bundle', { n: 50, do: 2.5, tw: 0.2, L: 300, Ds: 40 }); near(r.di, 2.1, 1e-14, 'tube inside diameter'); near(r.rows.filter((x) => x.key === 'outer')[0].value, 50 * PI * 2.5 * 300, 1e-14, 'tube outside area'); ok(r.rows.filter((x) => x.key === 'inner')[0].value < r.rows.filter((x) => x.key === 'outer')[0].value, 'inside area is smaller than outside area');
ok(!run('bundle', { n: 400, do: 2.5, tw: 0.2, L: 300, Ds: 40 }).ok, 'tubes that cannot fit are refused'); ok(run('bundle', { n: 100, do: 2.5, tw: 0.2, L: 300, Ds: 40 }).ok, 'a plausible bundle is accepted');
/* every template states its model, and none claims to calculate heat transfer */
for (const t of E.TEMPLATES) { ok(t.model.length >= 3 && t.model.every((x) => x.length > 30), 'model and assumptions stated: ' + t.id); ok(!/heat transfer rate|watt|\bW\b|U-value|Q =/.test(JSON.stringify(t)), 'no thermal calculation: ' + t.id); }
const sample = { tank: { l: 200, w: 100, h: 150 }, enclosure: { l: 80, w: 40, h: 180 }, vessel: { r: 50, h: 200 }, cable: { ds: 2, L: 100 }, foundation: { l: 200, w: 100, h: 80, e: 10 }, bundle: { n: 20, do: 2.5, tw: 0.2, L: 300, Ds: 30 } };
for (const t of E.TEMPLATES) { const x = run(t.id, sample[t.id]); ok(x.ok, 'sample ' + t.id + ' ' + x.error); ok(/areas only/.test(x.thermalNote) && /coefficients/.test(x.thermalNote), 'thermal caveat: ' + t.id); ok(x.coatAreaM2 > 0 && x.steps.length >= 1 && x.comps.length >= 2, 'report content: ' + t.id); }
/* coating estimate link to Mode 06: an area from here is a known area there */
{ const x = run('tank', { l: 200, w: 100, h: 150 }), q = C6.compute({ app: 'paint', lines: [{ type: 'area', areaUnit: 'm2', values: { a: x.coatAreaM2 } }], p: { coats: '2', cov: '10', covUnit: 'm2/L' } }); near(q.quantity, x.coatAreaM2 * 2 / 10, 1e-13, 'coating estimate from the tank area'); }
/* units: the same tank in metres and in centimetres */
near(run('tank', { l: 2, w: 1, h: 1.5 }, { unit: 'm', outUnit: 'm2' }).coatArea, run('tank', { l: 200, w: 100, h: 150 }, { unit: 'cm', outUnit: 'm2' }).coatArea, 1e-13, 'units');
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'engineering-surface-analysis', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['en-shapes', 'en-fields', 'en-opts', 'en-out', 'en-err', 'en-outunit', 'en-dec', 'en-unit', 'en-steps', 'en-comps', 'en-model', 'en-coat', 'en-note2', 'en-thermal'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 08 · Engineering Surface Analysis/.test(html) && /href="\.\.\/surface-area-unit-converter\/">Mode 07/.test(html), 'mode strip');
  ok(require('./approved_remote.js').stripChrome(html).indexOf('localStorage') < 0 && require('./approved_remote.js').stripChrome(html).indexOf('sessionStorage') < 0, 'nothing stored'); ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq'); ok(/heat-transfer coefficients/.test(txt) && /separate/.test(txt), 'thermal caveat on the page');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('surface area Mode 08: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
