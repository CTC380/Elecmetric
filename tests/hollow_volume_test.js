// node tests/hollow_volume_test.js
const G = require('../tools/hollow_volume_engine.js'); const PI = Math.PI; let p = 0, f = 0;
const eq = (n, g, w, t) => { t = t || 1e-9; Math.abs(g - w) <= t * Math.max(1, Math.abs(w)) ? p++ : (f++, console.log('FAIL', n, g, w)); };
const C = (id, d, u) => G.compute(id, d, u || 'm'); const bad = (n, r) => r.ok ? (f++, console.log('FAIL should reject', n)) : p++;
// CEO brief example: OD 100, ID 80, L 1000 mm
const a = C('pipe', { D: 100, W: 80, L: 1000, spec: 'id' }, 'mm');
eq('brief internal L', a.conv.internal.L, 5.0265482457, 1e-10); eq('brief material L', a.conv.material.L, 2.8274333882, 1e-10); eq('brief envelope L', a.conv.envelope.L, 7.8539816340, 1e-10);
eq('brief 4dp 5.0265', +a.conv.internal.L.toFixed(4), 5.0265); eq('brief 4dp 2.8274', +a.conv.material.L.toFixed(4), 2.8274); eq('brief 4dp 7.8540', +a.conv.envelope.L.toFixed(4), 7.854);
eq('per metre internal L/m', a.extras[0][1], PI * 6400 / 4 * 1e-6 * 1000 * 1000 / 1000 * 1, 1e-9);
// wall thickness spec equals ID spec
const b = C('pipe', { D: 100, W: 10, L: 1000, spec: 'wall' }, 'mm'); eq('wall spec = id spec', b.internal, a.internal, 1e-12); eq('wall echoed', a.wall, 10, 1e-12);
// identity internal + material = envelope, scaling k^3, for every type
const sample = { pipe: { D: 4, W: 3, L: 10, spec: 'id' }, sphere: { D: 4, W: 3, spec: 'id' }, ring: { D: 4, W: 1, L: 0.5, spec: 'id' }, rbox: { l: 4, w: 3, h: 2, t: 0.25 }, rtube: { b: 4, h: 3, t: 0.25, L: 10 }, nested: { L: 10, layers: [{ D: 2, d: 1.5 }, { D: 3, d: 2.5 }, { D: 4, d: 3.5 }] } };
G.TYPES.forEach(t => { const s = sample[t.id], r = C(t.id, s); if (t.id !== 'nested') eq(t.id + ' I+M=E', r.internal + r.material, r.envelope, 1e-12);
  const k = JSON.parse(JSON.stringify(s)); const sc = o => { ['D', 'W', 'L', 'l', 'w', 'h', 't', 'b', 'd'].forEach(x => { if (typeof o[x] === 'number' && !(x === 'W' && 0)) o[x] *= 5; }); if (o.layers) o.layers.forEach(sc); }; sc(k); eq(t.id + ' k^3', C(t.id, k).envelope / r.envelope, 125, 1e-12); eq(t.id + ' mat k^3', C(t.id, k).material / r.material, 125, 1e-12); eq(t.id + ' pct', r.matPct, r.material / r.envelope * 100, 1e-12); });
// closed forms
eq('sphere', C('sphere', { D: 4, W: 3, spec: 'id' }).material, PI * (64 - 27) / 6); eq('sphere wall spec', C('sphere', { D: 4, W: 0.5, spec: 'wall' }).internal, PI * 27 / 6);
eq('ring = pipe with L=T', C('ring', { D: 4, W: 1, L: 0.5, spec: 'id' }).material, C('pipe', { D: 4, W: 1, L: 0.5, spec: 'id' }).material); eq('annulus face area', C('ring', { D: 4, W: 1, L: 0.5, spec: 'id' }).extras[0][1], PI * 15 / 4);
eq('rbox', C('rbox', { l: 4, w: 3, h: 2, t: 0.25 }).internal, 3.5 * 2.5 * 1.5); eq('rbox wall', C('rbox', { l: 4, w: 3, h: 2, t: 0.25 }).material, 24 - 13.125); eq('rtube', C('rtube', { b: 4, h: 3, t: 0.25, L: 10 }).internal, 3.5 * 2.5 * 10);
// independent integration: spherical shell = integral of 4 pi r^2 dr
const simp = (g, a, b, N = 2000) => { let s = g(a) + g(b); for (let i = 1; i < N; i++) s += g(a + i * (b - a) / N) * (i % 2 ? 4 : 2); return s * (b - a) / N / 3; };
eq('int sphere shell', simp(r => 4 * PI * r * r, 1.5, 2), C('sphere', { D: 4, W: 3, spec: 'id' }).material, 1e-10); eq('int pipe wall', 10 * simp(r => 2 * PI * r, 1.5, 2), C('pipe', { D: 4, W: 3, L: 10, spec: 'id' }).material, 1e-10);
// nested: single tube = pipe, gaps, ordering
const n1 = C('nested', { L: 10, layers: [{ D: 4, d: 3 }] }), p1 = C('pipe', { D: 4, W: 3, L: 10, spec: 'id' }); eq('nested single = pipe M', n1.material, p1.material); eq('nested single bore', n1.internal, p1.internal);
const n3 = C('nested', sample.nested); eq('nested gaps', n3.extras[0][1], PI * 10 / 4 * ((2.5 ** 2 - 2 ** 2) + (3.5 ** 2 - 3 ** 2))); eq('nested walls sum rows', n3.rows.filter(r => /wall/.test(r.label)).reduce((s, r) => s + r.m3, 0), n3.material, 1e-12);
eq('nested bore+walls+gaps=env', n3.internal + n3.material + n3.extras[0][1], n3.envelope, 1e-12); eq('touching tubes gap 0', C('nested', { L: 1, layers: [{ D: 2, d: 1 }, { D: 3, d: 2 }] }).extras[0][1], 0, 1e-12);
// units
eq('m to L', C('pipe', { D: 2, W: 1, L: 1, spec: 'id' }).conv.internal.L, PI / 4 * 1000, 1e-12); eq('in to US gal', C('pipe', { D: 4, W: 3, L: 12, spec: 'id' }, 'in').conv.internal['US gal'], PI * 9 * 12 / 4 * 1.6387064e-5 / 0.003785411784, 1e-12); eq('cm3 = mL', C('pipe', { D: 2, W: 1, L: 1, spec: 'id' }, 'cm').conv.internal['cm³'], C('pipe', { D: 2, W: 1, L: 1, spec: 'id' }, 'cm').conv.internal.mL, 1e-12);
eq('ft3', C('rbox', { l: 1, w: 1, h: 1, t: 0.1 }, 'ft').conv.envelope['ft³'], 1, 1e-12);
// validation
bad('id>=od', C('pipe', { D: 4, W: 4, L: 1, spec: 'id' })); bad('wall too thick', C('pipe', { D: 4, W: 2, L: 1, spec: 'wall' })); bad('zero L', C('pipe', { D: 4, W: 3, L: 0, spec: 'id' })); bad('NaN', C('sphere', { D: NaN, W: 1, spec: 'id' })); bad('neg', C('rbox', { l: 4, w: 3, h: 2, t: -1 }));
bad('rbox t too big', C('rbox', { l: 4, w: 3, h: 2, t: 1 })); bad('rtube t too big', C('rtube', { b: 4, h: 3, t: 1.5, L: 1 })); bad('nested overlap', C('nested', { L: 1, layers: [{ D: 3, d: 2 }, { D: 4, d: 2.5 }] })); bad('nested empty', C('nested', { L: 1, layers: [] })); bad('nested id>=od', C('nested', { L: 1, layers: [{ D: 2, d: 2 }] })); bad('unknown', C('zzz', {})); bad('unit', G.compute('pipe', { D: 4, W: 3, L: 1, spec: 'id' }, 'km'));
console.log(f ? 'FAILED ' + f : 'ALL ' + p + ' CHECKS PASSED'); process.exit(f ? 1 : 0);
