// node tests/engineering_volume_test.js
const G = require('../tools/engineering_volume_engine.js'); const PI = Math.PI; let p = 0, f = 0;
const eq = (n, g, w, t) => { t = t || 1e-9; Math.abs(g - w) <= t * Math.max(Math.abs(w), 1e-12) ? p++ : (f++, console.log('FAIL', n, g, w)); };
const ok = (n, c) => c ? p++ : (f++, console.log('FAIL', n)); const bad = (n, r) => r.ok ? (f++, console.log('FAIL should reject', n)) : p++;
const C = (id, over, unit, allow) => G.compute(id, Object.assign(G.defaults(id), over || {}), unit || 'm', allow); const o0 = r => r.outs[0];
// every template computes with its defaults and has a consistent result
G.TEMPLATES.forEach(t => { const r = C(t.id); ok(t.id + ' defaults ok ' + (r.error || ''), r.ok); if (r.ok) { r.outs.forEach(o => { ok(t.id + ' positive', o.net > 0 && isFinite(o.net)); if (o.kind === 'qty') ok(t.id + ' gross>=net', o.gross >= o.net - 1e-15); }); } });
// footing and pier
eq('footing net', o0(C('footing')).net, 3 * 2 * 1.5 * 0.5); eq('footing + 5% wastage', o0(C('footing')).gross, 4.5 * 1.05); eq('footing no allowance', o0(C('footing', {}, 'm', { w: 0 })).gross, 4.5); eq('footing additive 5+3+2', o0(C('footing', {}, 'm', { w: 5, v: 3, t: 2 })).gross, 4.5 * 1.10);
eq('pier', o0(C('pier')).net, 4 * PI * 0.36 / 4 * 3);
// excavation pit: vertical, and sloped sides vs independent integral  integral0^D (l+2sz)(w+2sz) dz = lwD + s(l+w)D^2 + 4/3 s^2 D^3
eq('pit vertical', o0(C('pit', { c: 0, s: 0 })).net, 24); const l = 4 + 2 * 0.5, w = 3 + 2 * 0.5, D = 2, s = 0.5; eq('pit slope vs integral', o0(C('pit')).net, l * w * D + s * (l + w) * D * D + 4 / 3 * s * s * D ** 3, 1e-12);
eq('pit working space', o0(C('pit', { s: 0 })).net, 5 * 4 * 2); const sw = o0(C('pit', {}, 'm', { swell: 25, v: 10 })); eq('pit over-break', sw.gross, sw.net * 1.10); eq('pit swell', sw.loose, sw.gross * 1.25);
// trench
const tr = C('trench', { Lt: 100, b: 0.6, d: 1, s: 0.5, bed: 0.1, od: 0.2, nd: 2 }); eq('trench excavation', o0(tr).net, 110); eq('trench bedding', tr.extras[1].value, 6); eq('trench duct displacement', tr.extras[2].value, 2 * PI * 0.01 * 100, 1e-12); eq('trench backfill', tr.extras[3].value, 110 - 6 - 2 * PI * 0.01 * 100, 1e-12);
// chamber
const ch = C('chamber', { l: 2, w: 1.5, h: 1.2, t: 0.1, tb: 0.15, tl: 0 }); eq('chamber internal', o0(ch).net, 1.8 * 1.3 * 1.05); eq('chamber material', ch.outs[1].net, 3.6 - 1.8 * 1.3 * 1.05, 1e-12); eq('chamber I+M = outer', ch.outs[0].net + ch.outs[1].net, 3.6, 1e-12);
eq('chamber lid', o0(C('chamber', { tl: 0.1 })).net, 1.8 * 1.3 * 0.95); eq('chamber capacity tolerance range', o0(C('chamber', {}, 'm', { t: 4 })).max, 1.8 * 1.3 * 1.05 * 1.04); eq('chamber tolerance range min', o0(C('chamber', {}, 'm', { t: 4 })).min, 1.8 * 1.3 * 1.05 * 0.96); eq('chamber wastage on material only', C('chamber', {}, 'm', { w: 10 }).outs[1].gross, C('chamber').outs[1].net * 1.1, 1e-12);
// duct bank
const db = C('ductbank', { nx: 2, ny: 2, od: 0.11, id: 0.1, sp: 0.05, cv: 0.075, Lb: 10 }); const W = 0.22 + 0.05 + 0.15; eq('ductbank width', db.extras[0].value, W); eq('ductbank concrete', o0(db).net, W * W * 10 - 4 * PI * 0.055 ** 2 * 10, 1e-12); eq('ductbank bore', db.outs[1].net, 4 * PI * 0.05 ** 2 * 10, 1e-12); ok('ductbank concrete positive per metre', db.extras[4].value > 0);
// storage
eq('silo', o0(C('storage')).net, PI * 1 * 3 * 0.9, 1e-12); eq('rect bin', o0(C('storage', { shape: 'Rectangular bin', fill: 100 })).net, 2 * 1.5 * 3); eq('horizontal', o0(C('storage', { shape: 'Horizontal cylindrical tank', fill: 100 })).net, PI * 3); eq('mass', C('storage', { rho: 800, fill: 100 }).extras[1].value, PI * 3 * 800, 1e-12);
// potting
const pt = C('potting', { shape: 'Rectangular', a: 0.3, b: 0.2, H: 0.25, hf: 0.2, comp: 4, rho: 1.2, pa: 100, pb: 50 }); eq('potting resin', o0(pt).net, 0.012 - 0.004, 1e-12); eq('potting mass net', o0(pt).massNet, 0.008 * 1200, 1e-12); eq('potting mass gross', o0(pt).massGross, 0.008 * 1.05 * 1200, 1e-12); eq('potting mix A', pt.mix.a, 2 / 3, 1e-12); ok('potting single part no mix', C('potting').mix === null);
eq('potting cylinder', o0(C('potting', { shape: 'Cylindrical', a: 0.3, comp: 1 })).net, PI * 0.0225 * 0.2 - 0.001, 1e-12);
// conduit
const cd = C('conduit', { Lc: 50, id: 0.1, n: 3, co: 0.03, nc: 3 }); eq('conduit capacity', o0(cd).net, 3 * PI * 0.0025 * 50, 1e-12); eq('conduit fill %', cd.extras[1].value, 27, 1e-12);
// metal pipe
const mp = C('metalpipe', { D: 0.1, t: 0.005, Lp: 6, n: 10, mat: 'Steel' }); const one = PI * 6 * (0.01 - 0.09 ** 2) / 4; eq('pipe volume', o0(mp).net, one * 10, 1e-12); eq('pipe mass', o0(mp).massNet, one * 10 * 7850, 1e-12); eq('pipe bore', mp.outs[1].net, PI * 0.09 ** 2 / 4 * 6 * 10, 1e-12); eq('pipe wall+bore = envelope', mp.outs[0].net + mp.outs[1].net, PI * 0.01 / 4 * 60, 1e-12); eq('custom density', o0(C('metalpipe', { mat: 'Custom density', rho: 5000 })).massNet / o0(C('metalpipe', { mat: 'Custom density', rho: 5000 })).net, 5000, 1e-12);
// packaging
const pk = C('package', { l: 0.3, w: 0.2, h: 0.1, pad: 0.02, wall: 0.003, n: 100 }); eq('package outer', pk.extras[0].value, 0.346 * 0.246 * 0.146, 1e-12); eq('package total', o0(pk).net, 100 * 0.346 * 0.246 * 0.146, 1e-12); eq('package efficiency', pk.extras[3].value, 0.006 / (0.34 * 0.24 * 0.14) * 100, 1e-12);
// units and scaling
eq('mm = m (footing)', o0(C('footing', { l: 2000, w: 1500, d: 500 }, 'mm')).net, 4.5); eq('ft', o0(C('footing', { l: 10, w: 10, d: 1, n: 1 }, 'ft')).net, 100 * 0.3048 ** 3, 1e-12); eq('litres', o0(C('footing', { l: 1, w: 1, d: 1, n: 1 })).conv.L, 1050); eq('yd3', o0(C('footing', { l: 3, w: 3, d: 3, n: 1 }, 'ft', { w: 0 })).conv['yd³'], 1, 1e-12);
const c1 = C('chamber'), c2 = C('chamber', { l: 4, w: 3, h: 2.4, t: 0.2, tb: 0.3 }); eq('chamber k^3', c2.outs[0].net / c1.outs[0].net, 8, 1e-12);
// validation
bad('zero length', C('footing', { l: 0 })); bad('negative', C('footing', { d: -1 })); bad('NaN', C('footing', { w: NaN })); bad('n=0', C('footing', { n: 0 })); bad('n fractional', C('footing', { n: 1.5 })); bad('bad allowance', C('footing', {}, 'm', { w: 150 })); bad('negative allowance', C('footing', {}, 'm', { v: -1 })); bad('unknown template', G.compute('zz', {}, 'm')); bad('unknown unit', C('footing', {}, 'km'));
bad('chamber walls too thick', C('chamber', { t: 0.8 })); bad('chamber lid+base too thick', C('chamber', { tb: 0.6, tl: 0.6 })); bad('trench duct too wide', C('trench', { od: 0.5, nd: 2 })); bad('trench too shallow', C('trench', { d: 0.15, bed: 0.1, od: 0.11 })); bad('potting fill > H', C('potting', { hf: 0.3 })); bad('potting component too big', C('potting', { comp: 20 })); bad('potting density', C('potting', { rho: 0 }));
bad('ductbank id >= od', C('ductbank', { id: 0.12 })); bad('conduit cables do not fit', C('conduit', { co: 0.08, nc: 3 })); bad('pipe wall too thick', C('metalpipe', { t: 0.06 })); bad('custom density 0', C('metalpipe', { mat: 'Custom density', rho: 0 })); bad('bad select', C('storage', { shape: 'Cube' })); bad('fill > 100', C('storage', { fill: 120 })); bad('rect bin no width', C('storage', { shape: 'Rectangular bin', b: 0 }));
console.log(f ? 'FAILED ' + f : 'ALL ' + p + ' CHECKS PASSED'); process.exit(f ? 1 : 0);
