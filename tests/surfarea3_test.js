/* Tests for Surface Area Calculator Mode 03 (Open & Closed Container Surface Calculator): independent vectors (gen_surfarea3_vectors.py), the formulas in the
   Surface Area CEO decision's section 6, laws that must hold for every container and the built page. */
const C = require('../tools/surfarea3_engine.js'), S = require('../tools/surfarea_engine.js'), V = require('./surfarea3_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const near = (a, b, tol, m) => { n++; const d = Math.abs(a - b) / Math.max(Math.abs(b), 1e-300); if (!(d <= tol)) bad(m + ': got ' + a + ', expected ' + b + ' (relative ' + d.toExponential(2) + ')'); };
const PI = Math.PI, run = (id, v, o) => C.compute(id, v, Object.assign({ unit: 'cm' }, o || {}));
for (const c of V.cases) {
  const r = C.compute(c.container, c.values, Object.assign({ unit: c.unit, units: c.units, outUnit: c.outUnit, faces: c.faces }, c.opts)), tag = c.container + ' ' + JSON.stringify(c.values) + ' ' + JSON.stringify(c.faces) + ' ' + JSON.stringify(c.opts);
  if (!r.ok) { bad('refused ' + tag + ' -> ' + r.error); continue; }
  Object.keys(c.expect).forEach((k) => { ok(r.values[k] !== undefined, 'missing ' + k + ' ' + tag); if (r.values[k] !== undefined) near(r.values[k], Number(c.expect[k]), 1e-11, k + ' ' + tag); });
  if (c.expect.rim === undefined) ok(r.values.rim === undefined && r.values.boundary === undefined, 'no rim for a thin wall ' + tag);
}
for (const c of V.invalid) { const r = C.compute(c.container, c.values, Object.assign({ unit: 'cm' }, c.opts)); ok(r.ok === false && /\w{6}/.test(r.error || ''), 'invalid accepted: ' + c.container + ' ' + JSON.stringify(c.values) + JSON.stringify(c.opts)); }
/* section 6 */
const allCyl = { e1: true, e2: true, shell: true }, r = 3, h = 10;
near(run('cylinder', { r, h }, { faces: allCyl }).values.outside, 2 * PI * r * h + 2 * PI * r * r, 1e-13, 'closed cylinder'); near(run('cylinder', { r, h }, { faces: { e1: true, e2: false, shell: true } }).values.outside, 2 * PI * r * h + PI * r * r, 1e-13, 'open-top cylinder');
near(run('cylinder', { r, h }, { faces: { e1: false, e2: false, shell: true } }).values.outside, 2 * PI * r * h, 1e-13, 'open cylinder');
near(run('rectangular', { l: 4, w: 3, h: 5 }, { faces: { bottom: true, top: true, front: true, back: true, left: true, right: true } }).values.outside, 2 * (12 + 20 + 15), 1e-13, 'closed tank'); near(run('rectangular', { l: 4, w: 3, h: 5 }, { faces: { bottom: true, top: false, front: true, back: true, left: true, right: true } }).values.outside, 12 + 40 + 30, 1e-13, 'open-top tank');
/* the four quantities are different once there is a wall */
let t = run('cylinder', { r: 3, h: 10 }, { t: '0.5', dimsAre: 'inside', faces: { e1: true, e2: false, shell: true } });
ok(t.values.outside > t.values.inside && t.values.boundary > t.values.outside + t.values.inside && t.values.rim > 0, 'outside > inside, with a rim'); near(t.values.boundary, t.values.outside + t.values.inside + t.values.rim, 1e-13, 'boundary = outside + inside + rim');
near(t.values.rim, PI * (3.5 * 3.5 - 9), 1e-13, 'rim of an open cylinder'); near(t.values.inside, PI * 9 + 2 * PI * 3 * 10, 1e-13, 'inside of the open-top tank');
let u = run('cylinder', { r: 3.5, h: 10.5 }, { t: '0.5', dimsAre: 'outside', faces: { e1: true, e2: false, shell: true } }); near(u.values.inside, t.values.inside, 1e-12, 'the same tank given by outside dimensions'); near(u.values.outside, t.values.outside, 1e-12, 'and its outside');
near(run('cylinder', { r: 3, h: 10 }, { t: '0' }).values.outside, run('cylinder', { r: 3, h: 10 }, { t: '0' }).values.inside, 1e-15, 'thin wall: inside = outside');
/* fill level laws */
for (const id of ['cylinder', 'rectangular', 'cone', 'frustum', 'hemisphere']) {
  const v = { cylinder: { r: 3, h: 10 }, rectangular: { l: 4, w: 3, h: 5 }, cone: { r: 3, h: 4 }, frustum: { R: 6, r: 3, h: 4 }, hemisphere: { r: 5 } }[id], allF = {}; C.faces(id).forEach((f) => { allF[f[0]] = true; });
  const full = run(id, v, { faces: allF, fill: '100' }); near(full.values.wetted, full.values.inside, 1e-13, 'full tank is fully wetted ' + id);
  let prev = -1; for (const p of [0, 10, 30, 60, 99, 100]) { const w = run(id, v, { faces: allF, fill: String(p) }).values.wetted; ok(w >= prev - 1e-12, 'wetted area never falls as the level rises ' + id + ' ' + p); prev = w; }
  ok(run(id, v, { faces: allF, fill: '50' }).values.wetted < full.values.inside, 'half full is less than full ' + id);
}
near(run('cylinder', { r: 3, h: 10 }, { orient: 'horizontal', faces: allCyl, fill: '50' }).values.wetted, run('cylinder', { r: 3, h: 10 }, { orient: 'horizontal', faces: allCyl, fill: '100' }).values.inside / 2, 1e-12, 'lying cylinder half full wets half');
near(run('cylinder', { r: 3, h: 10 }, { orient: 'horizontal', faces: allCyl, fill: '0' }).values.wetted, 0, 1e-12, 'lying cylinder empty wets nothing');
near(run('cone', { r: 3, h: 4 }, { fill: '50', faces: { shell: true, top: false } }).values.wetted, PI * 3 * 5 / 4, 1e-13, 'half-depth cone wets a quarter of its wall');
near(run('hemisphere', { r: 5 }, { fill: '50', faces: { shell: true, top: false } }).values.wetted, 2 * PI * 5 * 2.5, 1e-13, 'a bowl half deep: 2 pi r d');
near(run('cylinder', { r: 3, h: 10 }, { waste: '10', faces: allCyl }).values.sheet, run('cylinder', { r: 3, h: 10 }, { faces: allCyl }).values.outside * 1.1, 1e-13, 'allowance');
/* defaults and units */
ok(Object.values(run('cylinder', { r: 3, h: 10 }).on).filter(Boolean).length === 2, 'default cylinder is open-top'); ok(C.presets('cylinder', 'horizontal')[0][0] === 'closed', 'a lying cylinder starts closed');
for (const id of Object.keys(C.BY)) { C.presets(id).forEach((p) => { const f = C.faces(id).map((x) => x[0]); ok(f.every((k) => p[2][k] !== undefined) && Object.values(p[2]).some(Boolean), 'preset covers every face and keeps one ' + id + ' ' + p[0]); }); }
near(C.compute('rectangular', { l: 1, w: 100, h: 2 }, { units: { l: 'm', w: 'cm', h: 'in' }, outUnit: 'ft2', faces: { bottom: true, top: false, front: true, back: true, left: true, right: true } }).values.outside, (1 * 1 + 2 * 1 * 0.0508 + 2 * 1 * 0.0508) / (0.3048 * 0.3048), 1e-12, 'mixed units to ft2');
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'open-closed-container-surface-area', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['oc-shapes', 'oc-fields', 'oc-opts', 'oc-faces', 'oc-out', 'oc-err', 'oc-outunit', 'oc-dec', 'oc-allunit', 'oc-steps', 'oc-says', 'oc-title', 'oc-t', 'oc-fill', 'oc-waste', 'oc-preset'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 03 · Open &amp; Closed Containers/.test(html) && /href="\.\.\/surface-area-calculator\/">Mode 01/.test(html) && /href="\.\.\/total-lateral-curved-surface-area\/">Mode 02/.test(html), 'mode strip');
  ok(require('./approved_remote.js').stripChrome(html).indexOf('localStorage') < 0 && require('./approved_remote.js').stripChrome(html).indexOf('sessionStorage') < 0, 'nothing stored'); ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq');
  ok(/216\.7699/.test(txt) && /245\.0442/.test(txt) && /188\.4956/.test(txt), 'worked example figures on the page');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('surface area Mode 03: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
