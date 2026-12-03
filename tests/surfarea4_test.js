/* Tests for Surface Area Calculator Mode 04 (Hollow Object & Internal Surface Calculator): independent vectors (gen_surfarea4_vectors.py), the formulas of the Surface Area
   CEO decision's section 7, laws that hold for every hollow object, and the built page. */
const C = require('../tools/surfarea4_engine.js'), S = require('../tools/surfarea_engine.js'), V = require('./surfarea4_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const near = (a, b, tol, m) => { n++; const d = Math.abs(a - b) / Math.max(Math.abs(b), 1e-300); if (!(d <= tol)) bad(m + ': got ' + a + ', expected ' + b + ' (relative ' + d.toExponential(2) + ')'); };
const PI = Math.PI, run = (id, v, o) => C.compute(id, v, Object.assign({ unit: 'cm' }, o || {}));
for (const c of V.cases) {
  const r = C.compute(c.object, c.values, { unit: c.unit, units: c.units, outUnit: c.outUnit, options: c.options }), tag = c.object + ' ' + JSON.stringify(c.values) + ' ' + JSON.stringify(c.options);
  if (!r.ok) { bad('refused ' + tag + ' -> ' + r.error); continue; }
  Object.keys(c.expect).forEach((k) => { ok(r.values[k] !== undefined, 'missing ' + k + ' ' + tag); if (r.values[k] !== undefined) near(r.values[k], Number(c.expect[k]), 1e-11, k + ' ' + tag); });
  const have = Object.keys(r.values), want = Object.keys(c.expect); if (want.length > 1) ok(have.length === want.length && have.every((k) => want.indexOf(k) >= 0), 'quantities shown ' + have + ' vs ' + want + ' ' + tag);
}
for (const c of V.invalid) { const r = C.compute(c.object, c.values, { unit: 'cm', options: c.options }); ok(r.ok === false && /\w{6}/.test(r.error || ''), 'invalid accepted: ' + c.object + ' ' + JSON.stringify(c.values) + JSON.stringify(c.options)); }
/* section 7: hollow cylinder, R = 5, r = 4, L = 10 */
let p = run('pipe', { R: 5, r: 4, L: 10 }, { options: { wall: 'r' } });
near(p.values.external, 2 * PI * 5 * 10, 1e-13, 'A_o = 2 pi R L'); near(p.values.internal, 2 * PI * 4 * 10, 1e-13, 'A_i = 2 pi r L'); near(p.values.ends, 2 * PI * (25 - 16), 1e-13, 'A_e = 2 pi (R2 - r2)'); near(p.values.total, 2 * PI * 5 * 10 + 2 * PI * 4 * 10 + 2 * PI * 9, 1e-13, 'SA closed shell');
near(run('pipe', { R: 5, t: 1, L: 10 }).values.total, p.values.total, 1e-13, 'wall thickness gives the same pipe as the inner radius');
/* laws */
for (const [id, v, o] of [['pipe', { R: 6, t: 1, L: 20 }, {}], ['pipe', { R: 6, t: 1, L: 20 }, { endA: 'capped' }], ['annular', { R: 10, t: 4, T: 2, n: 4, d: 1 }, {}], ['sphere', { R: 6, t: 1 }, {}], ['sphere', { R: 6, t: 1 }, { form: 'half' }], ['concentric', { a: 3, t1: 0.3, b: 4, t2: 0.4, L: 50 }, {}], ['box', { l: 10, w: 6, h: 4, t: 0.5 }, { cfg: 'top' }]]) {
  const r = run(id, v, { options: o }); ok(r.ok, id + ' ' + r.error); if (!r.ok) continue;
  const sum = r.parts.reduce((a, q) => a + q.area, 0); near(sum, r.values.total, 1e-13, 'parts add up ' + id); near(r.rows.filter((x) => x[0] !== 'total').reduce((a, x) => a + (x[0] === 'annulus' ? 0 : x[2]), 0) + (r.values.annulus || 0), r.values.total, 1e-12, 'displayed rows add up to the total ' + id);
  ok(r.values.external > 0 && r.values.internal > 0, 'both surfaces exist ' + id); r.rows.forEach((x) => ok(x[2] > 0, 'no zero row ' + id + x[0]));
  const s2 = run(id, Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'n' ? x : x * 3])), { options: o }); near(s2.values.total, r.values.total * 9, 1e-11, 'scale law ' + id);
}
ok(run('pipe', { R: 5, t: 1, L: 10 }, { options: { endA: 'capped', endB: 'capped' } }).values.ends === undefined, 'no end-face row when both ends are capped');
near(run('sphere', { R: 5, t: 1 }, { options: { form: 'half' } }).values.total * 2 - run('sphere', { R: 5, t: 1 }).values.total, 2 * PI * 16 * 1 * 0 + 2 * PI * (25 - 16), 1e-12, 'two half shells = one shell plus two rims');
near(run('annular', { R: 10, t: 4, T: 2, n: 0 }).values.total, run('pipe', { R: 10, t: 4, L: 2 }).values.total, 1e-13, 'a ring is a short pipe');
near(run('concentric', { a: 3, t1: 0.3, b: 4, t2: 0.4, L: 50 }).values.annulus, 2 * PI * 3 * 50 + 2 * PI * 4 * 50, 1e-13, 'annulus-side surface');
near(run('box', { l: 10, w: 6, h: 4, t: 0.5 }, { options: { cfg: 'sealed' } }).values.total, 2 * (60 + 40 + 24) + 2 * (9 * 5 + 9 * 3 + 5 * 3), 1e-12, 'sealed box: outer box plus cavity');
near(run('annular', { R: 10, t: 4, T: 2, n: 4, d: 1 }).values.total, run('annular', { R: 10, t: 4, T: 2, n: 0 }).values.total + 4 * PI * 1 * 2 - 2 * 4 * PI * 0.25, 1e-12, 'holes add walls and remove face area');
ok(run('pipe', { R: 5, t: 1, L: 10 }, { options: { endA: 'bogus' } }).options.endA === 'open', 'unknown option falls back to default');
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'hollow-object-surface-area', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['ho-shapes', 'ho-fields', 'ho-opts', 'ho-out', 'ho-err', 'ho-outunit', 'ho-dec', 'ho-allunit', 'ho-steps', 'ho-parts', 'ho-title', 'ho-note', 'ho-section'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 04 · Hollow Objects &amp; Internal Surface/.test(html) && /href="\.\.\/open-closed-container-surface-area\/">Mode 03/.test(html), 'mode strip');
  ok(require('./approved_remote.js').stripChrome(html).indexOf('localStorage') < 0 && require('./approved_remote.js').stripChrome(html).indexOf('sessionStorage') < 0, 'nothing stored'); ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq'); ok(/622\.0353/.test(txt) && /56\.5487/.test(txt), 'worked example figures on the page');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('surface area Mode 04: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
