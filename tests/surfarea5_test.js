/* Tests for Surface Area Calculator Mode 05 (Composite Solid Surface Calculator): independent vectors (gen_surfarea5_vectors.py: Pappus on the composite outline, explicit face lists
   for blocks), the rule that joined faces are removed, the wireframe proportions, and the built page. */
const C = require('../tools/surfarea5_engine.js'), S = require('../tools/surfarea_engine.js'), V = require('./surfarea5_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const near = (a, b, tol, m) => { n++; const d = Math.abs(a - b) / Math.max(Math.abs(b), 1e-300); if (!(d <= tol)) bad(m + ': got ' + a + ', expected ' + b + ' (relative ' + d.toExponential(2) + ')'); };
const PI = Math.PI, st = (secs, o) => C.stack(secs.map((s) => ({ type: s[0], dims: s[1] })), Object.assign({ unit: 'cm' }, o || {}));
for (const c of V.stacks) {
  const r = C.stack(c.sections, { unit: c.unit, outUnit: c.outUnit, exclude: c.exclude }), tag = JSON.stringify(c.sections.map((s) => s.type)) + ' ' + c.unit + ' ' + c.outUnit + ' excl ' + c.exclude;
  if (!r.ok) { bad('refused ' + tag + ' -> ' + r.error); continue; }
  const ids = r.surfaces.map((x) => x.id).sort(), want = Object.keys(c.expect.faces).sort(); ok(JSON.stringify(ids) === JSON.stringify(want), 'same list of exposed faces ' + ids + ' vs ' + want + ' ' + tag);
  r.surfaces.forEach((x) => { if (c.expect.faces[x.id] !== undefined) near(x.area, Number(c.expect.faces[x.id]), 1e-11, 'face ' + x.id + ' ' + tag); });
  near(r.values.total, Number(c.expect.total), 1e-11, 'total ' + tag); near(r.values.naive, Number(c.expect.naive), 1e-11, 'naive sum ' + tag); near(r.values.shared, Number(c.expect.shared), 1e-11, 'shared faces ' + tag);
  near(r.values.naive - r.values.shared, r.values.allFaces, 1e-11, 'naive - shared = every exposed face ' + tag);
  near(r.components.reduce((a, q) => a + q.exposed, 0), r.values.allFaces, 1e-12, 'components add up ' + tag);
}
for (const c of V.blocks) {
  const r = (c.kind === 'boss' ? C.boss : C.cutout)(c.values, Object.assign({ unit: c.unit, outUnit: c.outUnit, exclude: c.exclude }, c.opts)), tag = c.kind + ' ' + JSON.stringify(c.values) + ' ' + JSON.stringify(c.opts) + ' excl ' + c.exclude;
  if (!r.ok) { bad('refused ' + tag + ' -> ' + r.error); continue; }
  const ids = r.surfaces.map((x) => x.id).sort(), want = Object.keys(c.expect.faces).sort(); ok(JSON.stringify(ids) === JSON.stringify(want), 'same faces ' + ids + ' vs ' + want + ' ' + tag);
  r.surfaces.forEach((x) => { if (c.expect.faces[x.id] !== undefined) near(x.area, Number(c.expect.faces[x.id]), 1e-11, 'face ' + x.id + ' ' + tag); });
  near(r.values.total, Number(c.expect.total), 1e-11, 'total ' + tag); near(r.values.naive, Number(c.expect.naive), 1e-11, 'naive ' + tag); near(r.values.shared, Number(c.expect.shared), 1e-11, 'shared ' + tag);
}
for (const c of V.invalid) {
  const r = c.kind === 'stack' ? C.stack(c.sections, { unit: 'cm' }) : (c.kind === 'boss' ? C.boss : C.cutout)(c.values, Object.assign({ unit: 'cm' }, c.opts));
  ok(r.ok === false && /\w{6}/.test(r.error || ''), 'invalid accepted: ' + JSON.stringify(c).slice(0, 120));
}
/* the critical rule: joined solids do not add */
for (const [name, secs] of C.PRESETS.map((p) => [p[0], p[2]])) { const r = st(secs); ok(r.ok, name); ok(r.values.total < r.values.naive, 'composite < sum of separate solids: ' + name); near(r.values.total, r.values.naive - r.values.shared, 1e-12, 'total = naive - shared faces: ' + name); }
/* named cases */
near(st([['dome-down', { R1: '3' }], ['cyl', { R1: '3', H: '10' }], ['dome-up', { R1: '3' }]]).values.total, 4 * PI * 9 + 2 * PI * 3 * 10, 1e-13, 'capsule = 4 pi r2 + 2 pi r h'); near(S.compute('capsule', { r: 3, h: 10 }, { unit: 'cm' }).total, st(C.PRESETS[1][2].map((s) => s)).values.total, 1e-12, 'matches Mode 01 capsule');
near(st([['cyl', { R1: '3', H: '10' }], ['dome-up', { R1: '3' }]]).values.total, PI * 9 + 2 * PI * 3 * 10 + 2 * PI * 9, 1e-13, 'cylinder with a hemispherical end');
near(st([['cyl', { R1: '3', H: '8' }], ['cone-up', { R1: '3', H: '4' }]]).values.total, PI * 9 + 2 * PI * 3 * 8 + PI * 3 * 5, 1e-13, 'cone on a cylinder of the same radius'); near(st([['cyl', { R1: '3', H: '8' }], ['cone-up', { R1: '2', H: '4' }]]).values.total, PI * 9 + 2 * PI * 3 * 8 + PI * (9 - 4) + PI * 2 * Math.sqrt(20), 1e-13, 'narrower cone: the step ring stays');
near(st([['cyl', { R1: '3', H: '4' }], ['cyl', { R1: '3', H: '6' }]]).values.total, st([['cyl', { R1: '3', H: '10' }]]).values.total, 1e-13, 'two cylinders of one radius are one cylinder'); near(st([['cyl', { R1: '3', H: '4' }], ['frustum', { R1: '3', R2: '2', H: '3' }]]).values.shared, 2 * PI * 9, 1e-13, 'joint removes the disc from both');
near(st([['cone-down', { R1: '3', H: '3' }], ['cyl', { R1: '3', H: '8' }]], { exclude: ['T'] }).values.total, PI * 3 * Math.sqrt(18) + 2 * PI * 3 * 8, 1e-13, 'open tank with a conical bottom: no lid');
ok(JSON.stringify(st([['cyl', { R1: '3', H: '4' }], ['cyl', { R1: '3', H: '6' }]]).surfaces.map((x) => x.id)) === '["B","L1","L2","T"]', 'no step ring when radii are equal');
near(C.boss({ l: 10, w: 8, h: 5, r: 2, hc: 3 }, { unit: 'cm' }).values.total, 2 * (80 + 50 + 40) + 2 * PI * 2 * 3, 1e-13, 'block with a boss = block + boss side'); near(C.boss({ l: 10, w: 8, h: 5, r: 2, hc: 3, n: 3 }, { unit: 'cm' }).values.total, 340 + 3 * 2 * PI * 2 * 3, 1e-13, 'three bosses');
near(C.cutout({ l: 10, w: 8, h: 5, d: 2 }, { unit: 'cm' }).values.total, 340 - 2 * PI + 2 * PI * 5, 1e-13, 'through hole'); near(C.cutout({ l: 10, w: 8, h: 5, a: 2, b: 3, dp: 2 }, { unit: 'cm', shape: 'rect', depthMode: 'blind' }).values.total, 340 + 10 * 2, 1e-13, 'blind rectangular pocket adds perimeter x depth');
near(C.cutout({ l: 10, w: 8, h: 5, d: 2, dp: 1 }, { unit: 'cm', depthMode: 'blind' }).values.total, 340 + 2 * PI * 1, 1e-13, 'blind round hole adds pi d x depth');
/* units */
near(C.stack([{ type: 'cyl', dims: { R1: '1', H: '2' } }], { unit: 'm', outUnit: 'ft2' }).values.total, (2 * PI * 2 + 2 * PI) / (0.3048 * 0.3048), 1e-12, 'm to ft2');
/* wireframes */
{ const r = st([['dome-down', { R1: '3' }], ['cyl', { R1: '3', H: '10' }], ['dome-up', { R1: '3' }]]), m = C.mesh(r); near(m.size[1], 16, 1e-12, 'capsule stack height'); near(m.size[0], 6, 1e-12, 'capsule stack width'); ok(m.v.every((p) => p.every(isFinite)) && m.e.every((e) => e[0] >= 0 && e[1] < m.v.length), 'stack mesh valid');
  const r2 = st([['cyl', { R1: '3', H: '4' }], ['cyl', { R1: '2', H: '6' }]]), m2 = C.mesh(r2); near(m2.size[1], 10, 1e-12, 'stepped height'); near(m2.size[0], 6, 1e-12, 'stepped width');
  const b = C.boss({ l: 10, w: 8, h: 5, r: 2, hc: 3 }, { unit: 'cm' }), mb = C.mesh(b); near(mb.size[1], 8, 1e-12, 'block + boss height'); near(mb.size[0], 10, 1e-12, 'block length'); const c = C.cutout({ l: 10, w: 8, h: 5, d: 2 }, { unit: 'cm' }), mc = C.mesh(c); near(mc.size[1], 5, 1e-12, 'block with a hole: height'); ok(mc.e.length > 12, 'hole edges drawn'); }
ok(C.PRESETS.length === 6 && C.MAXSEC === 8, 'presets');
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'composite-solid-surface-area', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const d = /name="description" content="([^"]*)"/.exec(html); ok(d && d[1].length >= 50 && d[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['cs-modes', 'cs-stack', 'cs-surfaces', 'cs-out', 'cs-err', 'cs-outunit', 'cs-dec', 'cs-unit', 'cs-steps', 'cs-viz', 'cs-comp', 'cs-preset', 'cs-block'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 05 · Composite Solids/.test(html) && /href="\.\.\/hollow-object-surface-area\/">Mode 04/.test(html), 'mode strip');
  ok(require('./approved_remote.js').stripChrome(html).indexOf('localStorage') < 0 && require('./approved_remote.js').stripChrome(html).indexOf('sessionStorage') < 0, 'nothing stored'); ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq'); ok(/301\.5929/.test(txt) && /273\.3186/.test(txt) && /226\.1947/.test(txt), 'worked example figures on the page');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('surface area Mode 05: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
