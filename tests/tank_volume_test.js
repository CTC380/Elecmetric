// node tests/tank_volume_test.js
const G = require('../tools/tank_volume_engine.js'); const PI = Math.PI; let p = 0, f = 0;
const eq = (n, g, w, t) => { t = t || 1e-9; Math.abs(g - w) <= t * Math.max(1, Math.abs(w)) ? p++ : (f++, console.log('FAIL', n, g, w)); };
const C = (id, d, v, mode, u) => G.compute(id, d, u || 'm', { mode: mode || 'level', value: v });
// brief formulas / hand values
eq('vcyl full', C('vcyl', { D: 2, H: 5 }, 5).volume, PI * 5); eq('vcyl partial', C('vcyl', { D: 2, H: 5 }, 2).volume, PI * 2); eq('rect', C('rect', { L: 4, W: 3, H: 2 }, 1).volume, 12);
eq('hcyl R=1 L=5 h=0.5', C('hcyl', { D: 2, L: 5 }, 0.5).volume, 5 * (Math.acos(0.5) - 0.5 * Math.sqrt(0.75)), 1e-12); eq('hcyl half', C('hcyl', { D: 2, L: 5 }, 1).percent, 50, 1e-12);
eq('hcyl NOT linear (25% depth)', C('hcyl', { D: 2, L: 5 }, 0.5).percent, 100 * (Math.acos(0.5) - 0.5 * Math.sqrt(0.75)) / PI, 1e-12); if (Math.abs(C('hcyl', { D: 2, L: 5 }, 0.5).percent - 25) < 1) { f++; console.log('FAIL linear'); } else p++;
eq('sphere half', C('sphere', { D: 4 }, 2).percent, 50, 1e-12); eq('sphere cap', C('sphere', { D: 4 }, 1).volume, PI * 1 * (6 - 1) / 3);
eq('cone at Hk', C('conebot', { D: 2, Hc: 3, Hk: 1.5 }, 1.5).volume, PI * 1.5 / 3); eq('cone full', C('conebot', { D: 2, Hc: 3, Hk: 1.5 }, 4.5).capacity, PI * 3 + PI * 1.5 / 3);
eq('hemi total', C('hemiH', { D: 2, L: 4 }, 2).capacity, PI * 4 + 4 / 3 * PI); eq('capsuleV total', C('capsuleV', { D: 2, Lc: 3 }, 5).capacity, PI * 3 + 4 / 3 * PI); eq('2:1 total', C('ell21', { D: 2, L: 4 }, 2).capacity, PI * 4 + PI * 8 / 12, 1e-12);
eq('ell cross-section = circle when A=B', C('ellH', { A: 2, B: 2, L: 5 }, 0.7).volume, C('hcyl', { D: 2, L: 5 }, 0.7).volume); eq('ell total', C('ellH', { A: 4, B: 2, L: 5 }, 2).capacity, PI * 2 * 1 * 5);
eq('capsule bottom = hemisphere cap', C('capsuleV', { D: 2, Lc: 3 }, 0.4).volume, PI * 0.16 * (3 - 0.4) / 3); eq('capsule symmetric', C('capsuleV', { D: 2, Lc: 3 }, 1.7).volume + C('capsuleV', { D: 2, Lc: 3 }, 3.3).volume, C('capsuleV', { D: 2, Lc: 3 }, 5).capacity, 1e-12);
// independent numeric integration (Simpson) of slice areas; tolerance 1e-5 because sqrt chord has an endpoint singularity at y=0
const simp = (g, a, b, N = 4000) => { let s = g(a) + g(b); for (let i = 1; i < N; i++) s += g(a + i * (b - a) / N) * (i % 2 ? 4 : 2); return s * (b - a) / N / 3; };
const chord = (R, y) => 2 * Math.sqrt(Math.max(0, R * R - (y - R) * (y - R)));
eq('int hcyl', 5 * simp(y => chord(1, y), 0, 0.6), C('hcyl', { D: 2, L: 5 }, 0.6).volume, 1e-5);
eq('int hemiH heads', 5 * simp(y => chord(1, y), 0, 0.9) + simp(y => PI * (2 * y - y * y), 0, 0.9), C('hemiH', { D: 2, L: 5 }, 0.9).volume, 1e-5);
eq('int 2:1 heads (slice pi*s^2/2)', 5 * simp(y => chord(1, y), 0, 1.3) + simp(y => PI * (2 * y - y * y) / 2, 0, 1.3), C('ell21', { D: 2, L: 5 }, 1.3).volume, 1e-5);
eq('int ellH', 5 * simp(y => 2 * chord(1, y) , 0, 1.2) , C('ellH', { A: 4, B: 2, L: 5 }, 1.2).volume, 1e-5);
eq('int cone bottom', simp(y => PI * (y / 1.5) ** 2, 0, 1.2), C('conebot', { D: 2, Hc: 3, Hk: 1.5 }, 1.2).volume, 1e-9);
// round trip volume -> level -> volume, monotonic, percent complements
G.TANKS.forEach(t => { const d = {}; t.d.forEach((q, i) => d[q[0]] = [2.2, 3.1, 1.7][i]); const T = C(t.id, d, 0, 'level'); if (!T.ok) { f++; console.log('FAIL build', t.id, T.error); return; }
  let last = -1, mono = true; for (let i = 0; i <= 40; i++) { const r = C(t.id, d, T.height * i / 40); if (r.volume < last - 1e-15) mono = false; last = r.volume; } mono ? p++ : (f++, console.log('FAIL mono', t.id));
  [3, 17.5, 50, 83.3, 99.9].forEach(pc => { const r = C(t.id, d, pc, 'percent'), b = C(t.id, d, r.level, 'level'); eq(t.id + ' roundtrip ' + pc, b.percent, pc, 1e-9); eq(t.id + ' ull+vol', r.volume + r.ullage, r.capacity, 1e-12); });
  const lv = C(t.id, d, 2000, 'volume'); if (lv.ok) { eq(t.id + ' L->level->L', C(t.id, d, lv.level, 'level').volume * 1000, 2000, 1e-9); }
  const dc = G.dip(t.id, d, 'm', 10); eq(t.id + ' dip first 0', dc.rows[0].m3, 0); eq(t.id + ' dip last full', dc.rows[10].m3, T.capacity, 1e-12); eq(t.id + ' dip L', dc.rows[10].L, T.capacity * 1000, 1e-12); });
// units & conversions
eq('1 m3 = 1000 L', C('rect', { L: 1, W: 1, H: 1 }, 1).volConv.L, 1000); eq('kL', C('rect', { L: 1, W: 1, H: 1 }, 1).volConv.kL, 1); eq('mm tank to L', C('vcyl', { D: 1000, H: 1000 }, 1000, 'level', 'mm').capConv.L, 785.3981634, 1e-9);
eq('US gal', C('rect', { L: 1, W: 1, H: 1 }, 1).volConv['US gal'], 264.172052358, 1e-9); eq('Imp gal', C('rect', { L: 1, W: 1, H: 1 }, 1).volConv['Imp gal'], 219.969248299, 1e-9);
eq('volume mode gal', G.compute('rect', { L: 1, W: 1, H: 1 }, 'm', { mode: 'volume', value: 264.172052358, volUnit: 'US gal' }).level, 1, 1e-9); eq('ft level out', C('vcyl', { D: 1, H: 2 }, 1, 'level', 'ft').level, 1);
// validation
[['vcyl', { D: 2, H: 5 }, 6, 'level'], ['vcyl', { D: 2, H: 5 }, -1, 'level'], ['vcyl', { D: 0, H: 5 }, 1, 'level'], ['vcyl', { D: 2, H: 5 }, 1e9, 'volume'], ['vcyl', { D: 2, H: 5 }, 101, 'percent'], ['vcyl', { D: 2, H: 5 }, NaN, 'level'], ['nope', {}, 1, 'level']].forEach(([i, d, v, m]) => C(i, d, v, m).ok ? (f++, console.log('FAIL should reject', i, v, m)) : p++);
console.log(f ? 'FAILED ' + f : 'ALL ' + p + ' CHECKS PASSED'); process.exit(f ? 1 : 0);
