// node tests/volume_geometry_test.js  - reference values from the CEO brief + independent numeric integration
const G = require('../tools/volume_geometry_engine.js'); const PI = Math.PI;
let pass = 0, fail = 0;
function eq(name, got, want, tol) { tol = tol || 1e-9; const ok = Math.abs(got - want) <= tol * Math.max(1, Math.abs(want)); ok ? pass++ : (fail++, console.log('FAIL', name, got, want)); }
function V(id, d, u) { return G.compute(id, d, u || 'm', u || 'm'); }
// brief reference table
eq('cube', V('cube', { a: 2 }).V, 8); eq('cuboid', V('cuboid', { l: 4, w: 3, h: 2 }).V, 24);
eq('sphere', V('sphere', { r: 3 }).V, 36 * PI); eq('hemisphere', V('hemisphere', { r: 3 }).V, 18 * PI);
eq('cyl', V('cylinder', { r: 3, h: 10 }).V, 90 * PI); eq('cyl S', V('cylinder', { r: 3, h: 10 }).S, 78 * PI);
eq('cone', V('cone', { r: 3, h: 4 }).V, 12 * PI); eq('cone S', V('cone', { r: 3, h: 4 }).S, 24 * PI);
eq('sqpyr', V('sqpyramid', { a: 4, h: 6 }).V, 32); eq('frustum', V('frustum', { R: 3, r: 1, h: 4 }).V, 52 * PI / 3);
eq('cap', V('cap', { R: 3, h: 1 }).V, 8 * PI / 3); eq('ellipsoid', V('ellipsoid', { a: 1, b: 2, c: 3 }).V, 8 * PI);
eq('tube ft3', V('tube', { D: 3, d: 2.5, L: 10 }, 'ft').V, 21.598449493, 1e-9);
eq('torus', V('torus', { R: 3, r: 1 }).V, 6 * PI * PI); eq('tetra', V('tetra', { a: 2 }).V, 8 / (6 * Math.SQRT2));
eq('octa', V('octa', { a: 2 }).V, Math.SQRT2 / 3 * 8);
// pipe example from brief (mm -> litres)
const p = V('tube', { D: 100, d: 80, L: 1000 }, 'mm'); eq('pipe wall L', p.capacity.L, 2.827433388, 1e-8);
eq('pipe bore L', p.extra[0][1] * 1e-6, 5.026548246, 1e-8); eq('pipe envelope L', p.extra[1][1] * 1e-6, 7.853981634, 1e-8);
// unit conversions: cubic factors, never linear
eq('1 m3 = 1000 L', V('cube', { a: 1 }).capacity.L, 1000); eq('1 cm3 = 1 mL', V('cube', { a: 1 }, 'cm').capacity.mL, 1);
eq('cm3 -> m3 in output', G.compute('cube', { a: 100 }, 'cm', 'm').V, 1); eq('area cm2->m2', G.compute('cube', { a: 100 }, 'cm', 'm').S, 6);
eq('1 US gal', 1 / G.CAP['US gal'] * 0.003785411784, 1); eq('US vs Imp differ', V('cube', { a: 1 }).capacity['US gal'] / V('cube', { a: 1 }).capacity['Imp gal'], 4.54609 / 3.785411784);
eq('ft3', V('cube', { a: 1 }, 'ft').capacity['ft³'], 1); eq('in3 in L', V('cube', { a: 1 }, 'in').capacity.L, 0.016387064);
// scaling invariance: V ~ k^3, S ~ k^2 for every shape with unit dims
G.SHAPES.forEach(s => { const d = {}; s.d.forEach(q => d[q[0]] = 1); if (s.id === 'torus') d.R = 2; if (s.id === 'tube') d.D = 2; if (s.id === 'cap') d.R = 2; if (s.id === 'tripyramid' || s.id === 'triprism') { d.a = 3; d.b = 4; d.c = 5; }
  const d2 = {}; Object.keys(d).forEach(k => d2[k] = d[k] * 3); if (s.id === 'genpyramid' || s.id === 'genprism') { d2.B = d.B * 9; if (d2.P) d2.P = d.P * 3; }
  const a = V(s.id, d), b = V(s.id, d2); if (!a.ok || !b.ok) { fail++; console.log('FAIL compute', s.id, a.error, b.error); return; }
  eq(s.id + ' V scale', b.V / a.V, 27, 1e-9); if (a.hasSA) eq(s.id + ' S scale', b.S / a.S, 9, 1e-9); });
// independent numeric integration of cross-section areas (Simpson) for round / tapered solids
function simpson(f, a, b, N) { N = N || 2000; let s = f(a) + f(b); for (let i = 1; i < N; i++) s += f(a + i * (b - a) / N) * (i % 2 ? 4 : 2); return s * (b - a) / N / 3; }
eq('int cone', simpson(x => PI * (3 * x / 4) ** 2, 0, 4), V('cone', { r: 3, h: 4 }).V, 1e-9);
eq('int frustum', simpson(x => PI * (3 - 2 * x / 4) ** 2, 0, 4), V('frustum', { R: 3, r: 1, h: 4 }).V, 1e-9);
eq('int cap', simpson(x => PI * (2 * 3 * x - x * x), 0, 1), V('cap', { R: 3, h: 1 }).V, 1e-9);
eq('int ellipsoid', simpson(x => PI * 2 * 3 * (1 - x * x), -1, 1), V('ellipsoid', { a: 1, b: 2, c: 3 }).V, 1e-9);
eq('int sqfrustum', simpson(x => (4 - 2 * x / 5) ** 2, 0, 5), V('sqfrustum', { A: 4, b: 2, h: 5 }).V, 1e-9);
// surface-area identities
eq('cap h=2R is sphere V', V('cap', { R: 2, h: 4 }).V, V('sphere', { r: 2 }).V); eq('cap h=2R is sphere S', V('cap', { R: 2, h: 4 }).S, V('sphere', { r: 2 }).S);
eq('cap h=R is hemisphere', V('cap', { R: 2, h: 2 }).S, V('hemisphere', { r: 2 }).S);
eq('frustum R=r is cylinder', V('frustum', { R: 2, r: 2, h: 5 }).S, V('cylinder', { r: 2, h: 5 }).S);
eq('ellipsoid a=b=c exact', V('ellipsoid', { a: 2, b: 2, c: 2 }).S, 16 * PI); eq('capsule h tiny ~ sphere', V('capsule', { r: 2, h: 1e-9 }).S, 16 * PI, 1e-6);
eq('torus S', V('torus', { R: 3, r: 1 }).S, 12 * PI * PI); eq('tetra S', V('tetra', { a: 2 }).S, 4 * Math.sqrt(3)); eq('octa S', V('octa', { a: 1 }).S, 2 * Math.sqrt(3));
eq('triprism 3-4-5 L=10', V('triprism', { a: 3, b: 4, c: 5, L: 10 }).V, 60); eq('triprism S', V('triprism', { a: 3, b: 4, c: 5, L: 10 }).S, 12 + 120);
eq('sqfrustum A=b is prism', V('sqfrustum', { A: 3, b: 3, h: 4 }).V, 36); eq('genprism', V('genprism', { B: 6, P: 10, h: 2 }).S, 12 + 20);
eq('genpyramid mm2', G.compute('genpyramid', { B: 600, h: 10 }, 'mm', 'mm').V, 2000);
eq('exact pi text', parseFloat(V('sphere', { r: 3 }).exactV), 36);
// validation
[['tube', { D: 2, d: 3, L: 1 }], ['tube', { D: 2, d: 2, L: 1 }], ['cube', { a: 0 }], ['cube', { a: -1 }], ['cube', { a: NaN }], ['cube', {}], ['cap', { R: 1, h: 3 }], ['torus', { R: 1, r: 2 }], ['triprism', { a: 1, b: 2, c: 5, L: 1 }]]
  .forEach(([id, d], i) => { const r = V(id, d); r.ok ? (fail++, console.log('FAIL should reject', id, d)) : pass++; });
console.log(fail ? 'FAILED ' + fail + ' / ' + (pass + fail) : 'ALL ' + pass + ' CHECKS PASSED'); process.exit(fail ? 1 : 0);
