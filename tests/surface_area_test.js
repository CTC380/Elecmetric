// node tests/surface_area_test.js
const G = require('../tools/surface_area_engine.js'); const PI = Math.PI; let p = 0, f = 0;
const eq = (n, g, w, t) => { t = t || 1e-9; Math.abs(g - w) <= t * Math.max(1, Math.abs(w)) ? p++ : (f++, console.log('FAIL', n, g, w)); };
const S = (id, d, u, o) => G.compute(id, d, u || 'm', o || u || 'm');
eq('cube', S('cube', { a: 2 }).total, 24); eq('cuboid', S('cuboid', { l: 4, w: 3, h: 2 }).total, 52); eq('sphere', S('sphere', { r: 3 }).total, 36 * PI);
eq('hemi', S('hemisphere', { r: 3 }).total, 27 * PI); eq('cyl brief', S('cylinder', { r: 3, h: 10 }, 'cm').total, 245.0442269800, 1e-10); eq('cyl curved', S('cylinder', { r: 3, h: 10 }).lateral, 60 * PI);
eq('cone', S('cone', { r: 3, h: 4 }).total, 24 * PI); eq('sqpyr', S('sqpyramid', { a: 4, h: 6 }).total, 16 + 2 * 4 * Math.sqrt(40)); eq('torus', S('torus', { R: 3, r: 1 }).total, 12 * PI * PI);
eq('tetra', S('tetra', { a: 2 }).total, 4 * Math.sqrt(3)); eq('octa', S('octa', { a: 1 }).total, 2 * Math.sqrt(3)); eq('ellipsoid exact when a=b=c', S('ellipsoid', { a: 2, b: 2, c: 2 }).total, 16 * PI);
eq('tube', S('tube', { D: 100, d: 80, L: 1000 }, 'mm').total, PI * 180 * 1000 + 2 * PI * (10000 - 6400) / 4, 1e-12);
eq('frustum', S('frustum', { R: 3, r: 1, h: 4 }).total, PI * 4 * Math.hypot(2, 4) + 10 * PI); eq('cap=sphere', S('cap', { R: 2, h: 4 }).total, 16 * PI); eq('triprism 3-4-5', S('triprism', { a: 3, b: 4, c: 5, L: 10 }).total, 132);
eq('capsule', S('capsule', { r: 1, h: 3 }).total, 10 * PI);
// units: squared factor, never linear
eq('100cm cube in m2', G.compute('cube', { a: 100 }, 'cm', 'm').total, 6); eq('1 ft cube in in2', G.compute('cube', { a: 1 }, 'ft', 'in').total, 864); eq('m2->cm2 table', S('cube', { a: 1 }).conv['cm²'], 60000); eq('ft2', S('cube', { a: 1 }, 'ft').conv['ft²'], 6, 1e-12);
// breakdown sums and scaling; independent numeric check of lateral cone area by integration
G.SHAPES.forEach(s => { const d = {}; s.d.forEach(q => d[q[0]] = 1); if (s.id === 'torus') d.R = 2; if (s.id === 'tube') d.D = 2; if (s.id === 'cap') d.R = 2; if (s.id === 'triprism') { d.a = 3; d.b = 4; d.c = 5; }
  const k = {}; Object.keys(d).forEach(x => k[x] = d[x] * 7); const a = S(s.id, d), b = S(s.id, k); eq(s.id + ' sum faces', a.faces.reduce((t, q) => t + q.total, 0), a.total, 1e-12); eq(s.id + ' side+end', a.lateral + a.ends, a.total, 1e-12); eq(s.id + ' scale k2', b.total / a.total, 49, 1e-10); });
const simp = (g, a, b, N = 4000) => { let s = g(a) + g(b); for (let i = 1; i < N; i++) s += g(a + i * (b - a) / N) * (i % 2 ? 4 : 2); return s * (b - a) / N / 3; };
eq('int cone lateral', simp(x => 2 * PI * (3 * x / 4) * Math.hypot(1, 3 / 4), 0, 4), S('cone', { r: 3, h: 4 }).lateral, 1e-9);
eq('int sphere (revolve)', simp(x => 2 * PI * Math.sqrt(9 - x * x) * (3 / Math.sqrt(9 - x * x)), -3 + 1e-9, 3 - 1e-9, 4000), 36 * PI, 1e-6);
eq('int cap curved', simp(x => 2 * PI * 3, 0, 1), S('cap', { R: 3, h: 1 }).lateral);
[['tube', { D: 2, d: 3, L: 1 }], ['cube', { a: 0 }], ['cube', { a: -2 }], ['cube', { a: NaN }], ['cap', { R: 1, h: 3 }], ['torus', { R: 1, r: 2 }], ['triprism', { a: 1, b: 2, c: 5, L: 1 }]].forEach(([i, d]) => S(i, d).ok ? (f++, console.log('FAIL should reject', i)) : p++);
console.log(f ? 'FAILED ' + f : 'ALL ' + p + ' CHECKS PASSED'); process.exit(f ? 1 : 0);
