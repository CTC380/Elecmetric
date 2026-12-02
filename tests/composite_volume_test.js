// node tests/composite_volume_test.js
const G = require('../tools/composite_volume_engine.js'); const PI = Math.PI; let p = 0, f = 0;
const eq = (n, g, w, t) => { t = t || 1e-9; Math.abs(g - w) <= t * Math.max(Math.abs(w), 1e-12) ? p++ : (f++, console.log('FAIL', n, g, w)); };
const V = (parts, u) => G.compute(parts, u || 'm'); const bad = (n, r) => r.ok ? (f++, console.log('FAIL should reject', n)) : p++;
const cyl = (D, h, z0, op) => ({ type: 'cyl', op: op || 'add', D, h, z0 }), cub = (w, d, h, z0, op) => ({ type: 'cub', op: op || 'add', w, d, h, z0 });
// the six brief examples against closed forms (default presets, mm)
const pre = {}; G.PRESETS.forEach(x => pre[x.id] = G.compute(x.parts, x.unit)); const mm3 = x => x * 1e-9;
eq('capsule', pre.capsule.total, mm3(PI * 50 * 50 * 300 + 4 / 3 * PI * 50 ** 3), 1e-12); eq('prism+pyramid', pre.prismpyr.total, mm3(200 * 150 * 100 + 200 * 150 * 60 / 3), 1e-12);
eq('cyl+cone', pre.cylcone.total, mm3(PI * 2500 * 200 + PI * 2500 * 80 / 3), 1e-12); eq('tank cone bottom', pre.tank.total, mm3(PI * 500 ** 2 * 1000 + PI * 500 ** 2 * 400 / 3), 1e-12);
eq('capped cylinder', pre.capped.total, mm3(PI * 2500 * 300 - PI * 1600 * 280), 1e-12); eq('stepped', pre.steps.total, mm3(300 * 200 * 100 + 200 * 150 * 100 + 100 * 100 * 100), 1e-12);
G.PRESETS.forEach(x => { if (pre[x.id].warnings.length) { f++; console.log('FAIL preset warns', x.id, pre[x.id].warnings); } else p++; eq(x.id + ' contributions sum', pre[x.id].rows.reduce((s, r) => s + r.effect, 0), pre[x.id].total, 1e-12); });
// double-counting prevention
const one = V([cyl(2, 3, 0)]), two = V([cyl(2, 3, 0), cyl(2, 3, 0)]); eq('identical cylinders union', two.total, one.total, 1e-12); eq('overlap reported', two.overlap, one.total, 1e-12); if (two.warnings.length) p++; else (f++, console.log('FAIL no overlap warning'));
eq('cyl + sphere on top face = cyl + hemisphere', V([cyl(2, 3, 0), { type: 'sphere', op: 'add', D: 2, z0: 2 }]).total, PI * 3 + 2 / 3 * PI, 1e-12);
eq('partial overlap cylinders (z)', V([cyl(2, 3, 0), cyl(2, 3, 1)]).total, PI * 4, 1e-12); eq('smaller cyl inside larger', V([cyl(4, 3, 0), cyl(2, 1, 1)]).total, PI * 4 * 3, 1e-12);
eq('disjoint cylinders add', V([cyl(2, 1, 0), cyl(2, 1, 5)]).total, 2 * PI, 1e-12);
// cone crossing a cylinder: kink at the radius crossing, compared with brute-force Simpson of pi*max(r)^2
(() => { const cone = { type: 'cone', op: 'add', D: 4, h: 4, z0: 0 }, c = cyl(2, 4, 0), N = 400000; let s = 0; for (let i = 0; i < N; i++) { const z = (i + 0.5) * 4 / N, rc = 2 - 0.5 * z, r = Math.max(rc, 1); s += PI * r * r * 4 / N; } eq('cone x cylinder union (brute force)', V([cone, c]).total, s, 1e-8); })();
// subtraction
eq('tube', V([cyl(4, 5, 0), cyl(2, 5, 0, 'sub')]).total, PI * 5 * 3, 1e-12); eq('shell', V([{ type: 'sphere', op: 'add', D: 4, z0: 0 }, { type: 'sphere', op: 'sub', D: 2, z0: 1 }]).total, 4 / 3 * PI * 7, 1e-12);
const over = V([cyl(2, 1, 0), cyl(4, 1, 0, 'sub')]); eq('cut bigger than solid', over.total, 0, 1e-9); const out = V([cyl(2, 1, 0), cyl(1, 1, 5, 'sub')]); eq('cut outside ignored', out.total, PI, 1e-12); eq('ignored volume', out.ignoredCut, PI / 4, 1e-12); if (out.warnings.length) p++; else (f++, console.log('FAIL no ignored warning'));
eq('two overlapping cuts counted once', V([cyl(4, 2, 0), cyl(2, 2, 0, 'sub'), cyl(2, 2, 0, 'sub')]).total, PI * 2 * 3, 1e-12);
eq('cone cavity in cylinder', V([cyl(4, 3, 0), { type: 'cone', op: 'sub', D: 2, h: 3, z0: 0 }]).total, PI * 12 - PI * 3 / 3, 1e-12);
// rectangular family: cross shapes, holes
eq('cross union', V([cub(4, 1, 2, 0), cub(1, 4, 2, 0)]).total, 14, 1e-12); eq('square hole', V([cub(4, 4, 1, 0), cub(2, 2, 1, 0, 'sub')]).total, 12, 1e-12);
eq('cross cut', V([cub(6, 6, 1, 0), cub(6, 2, 1, 0, 'sub'), cub(2, 6, 1, 0, 'sub')]).total, 16, 1e-12); eq('three staircase rect union', V([cub(2, 6, 1, 0), cub(4, 4, 1, 0), cub(6, 2, 1, 0)]).total, 24, 1e-12); eq('pyramid on block', V([cub(2, 2, 1, 0), { type: 'pyr', op: 'add', w: 2, d: 2, h: 3, z0: 1 }]).total, 4 + 4, 1e-12); eq('rect frustum', V([{ type: 'rfr', op: 'add', w: 4, d: 2, w2: 2, d2: 1, h: 3, z0: 0 }]).total, 3 / 3 * (8 + 2 + Math.sqrt(16)), 1e-12);
eq('pyramid cavity', V([cub(4, 4, 3, 0), { type: 'pyr', op: 'sub', w: 2, d: 2, h: 3, z0: 0 }]).total, 48 - 4, 1e-12);
// standalone formulas (engine integrates; compare to closed forms), flips
const st = (part) => V([part]).total; eq('cyl', st(cyl(2, 3, 0)), PI * 3, 1e-12); eq('cone', st({ type: 'cone', op: 'add', D: 2, h: 3, z0: 0 }), PI, 1e-12); eq('cone flipped same V', st({ type: 'cone', op: 'add', D: 2, h: 3, z0: 0, flip: true }), PI, 1e-12);
eq('frustum', st({ type: 'frustum', op: 'add', D: 6, d: 2, h: 4, z0: 0 }), PI * 4 / 3 * (9 + 3 + 1), 1e-12); eq('frustum flipped', st({ type: 'frustum', op: 'add', D: 6, d: 2, h: 4, z0: 0, flip: true }), PI * 4 / 3 * 13, 1e-12);
eq('sphere', st({ type: 'sphere', op: 'add', D: 2, z0: 0 }), 4 / 3 * PI, 1e-12); eq('hemi', st({ type: 'hemi', op: 'add', D: 2, z0: 0 }), 2 / 3 * PI, 1e-12); eq('hemi flipped', st({ type: 'hemi', op: 'add', D: 2, z0: 0, flip: true }), 2 / 3 * PI, 1e-12);
// invariants: order independence of adds, scaling, units, z shift
const A = [cyl(2, 3, 0), { type: 'sphere', op: 'add', D: 3, z0: 1 }, { type: 'cone', op: 'add', D: 4, h: 2, z0: 2 }]; const t0 = V(A).total; [[2, 1, 0], [1, 0, 2], [2, 0, 1]].forEach(o => eq('order ' + o, V(o.map(i => A[i])).total, t0, 1e-12));
eq('z shift', V(A.map(x => Object.assign({}, x, { z0: x.z0 + 7.5 }))).total, t0, 1e-12); const k = A.map(x => { const y = Object.assign({}, x); ['D', 'h', 'z0'].forEach(a => { if (typeof y[a] === 'number') y[a] *= 4; }); return y; }); eq('scale k^3', V(k).total / t0, 64, 1e-11);
eq('mm vs m', V([cyl(2000, 3000, 0)], 'mm').total, PI * 3, 1e-12); eq('litres', V([cub(1, 1, 1, 0)]).conv.L, 1000, 1e-12); eq('ft3', V([cub(1, 1, 1, 0)], 'ft').conv['ft³'], 1, 1e-12); eq('US gal', V([cub(1, 1, 1, 0)]).conv['US gal'], 264.172052358, 1e-9);
// validation
bad('empty', V([])); bad('only sub', V([cyl(1, 1, 0, 'sub')])); bad('mixed families', V([cyl(2, 1, 0), cub(1, 1, 1, 0)])); bad('zero dim', V([cyl(0, 1, 0)])); bad('neg dim', V([cyl(2, -1, 0)])); bad('NaN z', V([cyl(2, 1, NaN)])); bad('unknown type', V([{ type: 'zzz', op: 'add', z0: 0 }])); bad('bad op', V([{ type: 'cyl', op: 'xx', D: 1, h: 1, z0: 0 }])); bad('unit', G.compute([cyl(1, 1, 0)], 'km')); bad('13 parts', V(Array.from({ length: 13 }, () => cyl(1, 1, 0))));
console.log(f ? 'FAILED ' + f : 'ALL ' + p + ' CHECKS PASSED'); process.exit(f ? 1 : 0);
