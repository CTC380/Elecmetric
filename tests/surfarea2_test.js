/* Tests for Surface Area Calculator Mode 02 (Total, Lateral & Curved Surface Area): the Surface Area CEO decision's own section-5 figures, the rule that a surface a solid
   lacks is never shown, the chooser arithmetic, and the built page. The engine itself is tested by tests/surfarea_test.js. */
const S = require('../tools/surfarea_engine.js'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const ok = (c, m) => { n++; if (!c) { fail++; console.log('FAIL ' + m); } };
const near = (a, b, t, m) => ok(Math.abs(a - b) <= t * Math.max(1, Math.abs(b)), m + ': ' + a + ' vs ' + b);
const C = (id, v, o) => S.compute(id, v, Object.assign({ unit: 'cm' }, o || {}));
const PI = Math.PI;
/* section 5 formulas A to E and the cylinder example */
let r = C('cube', { a: 3 }); near(r.values.total, 54, 1e-13, 'cube TSA 6a2'); near(r.values.lateral, 36, 1e-13, 'cube LSA 4a2'); ok(r.values.curved === undefined, 'cube has no curved area');
r = C('cylinder', { r: 3, h: 10 }); near(r.values.total, 78 * PI, 1e-13, 'cylinder TSA'); near(r.values.curved, 60 * PI, 1e-13, 'cylinder CSA'); near(r.values.base, 18 * PI, 1e-13, 'two bases'); near(r.parts[1].each, 9 * PI, 1e-13, 'one base');
ok(S.fixed(r.values.total, 4) === '245.0442' && S.fixed(r.parts[0].area, 4) === '188.4956' && S.fixed(r.parts[1].each, 4) === '28.2743', 'cylinder example, four decimals');
r = C('cone', { r: 3, h: 4 }); near(r.derived[0][1], 5, 1e-14, 's = sqrt(r2 + h2)'); near(r.values.total, 24 * PI, 1e-13, 'cone TSA'); near(r.values.lateral, 15 * PI, 1e-13, 'cone LSA');
r = C('sphere', { r: 2 }); near(r.values.total, 16 * PI, 1e-13, 'sphere TSA'); ok(r.values.lateral === undefined && r.values.base === undefined, 'sphere has no lateral and no base');
r = C('hemisphere', { r: 2 }); near(r.values.curved, 8 * PI, 1e-13, 'hemisphere CSA'); near(r.values.total, 12 * PI, 1e-13, 'hemisphere TSA includes the base');
/* chooser arithmetic: any selection of the parts adds up from the parts, and the three presets add up as the definitions say */
for (const id of ['cube', 'rectangular-prism', 'cylinder', 'cone', 'conical-frustum', 'sphere', 'hemisphere', 'square-pyramid', 'regular-pyramid', 'triangular-prism', 'regular-prism', 'spherical-cap', 'capsule']) {
  const sample = { cube: { a: 4 }, 'rectangular-prism': { l: 3, w: 4, h: 5 }, cylinder: { r: 3, h: 10 }, cone: { r: 3, h: 4 }, 'conical-frustum': { R: 6, r: 3, h: 4 }, sphere: { r: 5 }, hemisphere: { r: 5 }, 'square-pyramid': { a: 4, h: 3 }, 'regular-pyramid': { n: 6, a: 4, h: 9 }, 'triangular-prism': { a: 3, b: 4, c: 5, L: 10 }, 'regular-prism': { n: 8, a: 3, h: 10 }, 'spherical-cap': { R: 5, h: 2 }, capsule: { r: 1, h: 4 } }[id];
  const x = C(id, sample), full = x.parts.reduce((a, p) => a + p.each * p.count, 0); near(full, x.total, 1e-12, 'all parts = total ' + id);
  const base = x.parts.filter((p) => p.key === 'base').reduce((a, p) => a + p.area, 0), side = x.parts.filter((p) => p.key !== 'base').reduce((a, p) => a + p.area, 0);
  near(base + side, x.total, 1e-12, 'bases + sides = total ' + id); if (x.values.lateral !== undefined) near(side, x.values.lateral, 1e-12, 'lateral preset = non-base parts ' + id); if (x.values.base !== undefined) near(base, x.values.base, 1e-12, 'bases preset ' + id);
  if (x.values.curved !== undefined) near(x.parts.filter((p) => p.key === 'curved').reduce((a, p) => a + p.area, 0), x.values.curved, 1e-12, 'curved preset ' + id);
  x.rows.forEach((row) => ok(row[2] > 0, 'no zero row ' + id + ' ' + row[0]));
}
r = C('cylinder', { r: 3, h: 10 }); near(r.parts[0].area + r.parts[1].each, 216.7699, 1e-6, 'curved + one base (open top)');
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'total-lateral-curved-surface-area', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['tl-search', 'tl-shapes', 'tl-fields', 'tl-opts', 'tl-out', 'tl-err', 'tl-outunit', 'tl-dec', 'tl-allunit', 'tl-steps', 'tl-viz', 'tl-sel', 'tl-title', 'tl-note'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 02 · Total, Lateral &amp; Curved Surface Area/.test(html) && /href="\.\.\/surface-area-calculator\/">Mode 01/.test(html), 'mode strip');
  ok(require('./approved_remote.js').stripChrome(html).indexOf('localStorage') < 0 && require('./approved_remote.js').stripChrome(html).indexOf('sessionStorage') < 0, 'nothing stored'); ok(/245\.0442/.test(txt) && /188\.4956/.test(txt) && /28\.2743/.test(txt) && /216\.7699/.test(txt), 'worked example figures on the page');
  ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq'); ok(!/ 1 of 2 .* faces/.test(txt), 'no stray text');
  const links = (txt.match(/href="\.\.\/([a-z0-9-]+)\//g) || []).map((x) => x.slice(9, -1)); links.forEach((l) => { if (l !== 'total-lateral-curved-surface-area') ok(fs.existsSync(path.join(__dirname, '..', 'calculators', l, 'index.html')), 'link target exists: ' + l); });
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('surface area Mode 02: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
