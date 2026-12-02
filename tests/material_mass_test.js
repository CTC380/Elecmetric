// node tests/material_mass_test.js
const G = require('../tools/material_mass_engine.js'); let p = 0, f = 0;
const eq = (n, g, w, t) => { t = t || 1e-9; Math.abs(g - w) <= t * Math.max(Math.abs(w), 1e-12) ? p++ : (f++, console.log('FAIL', n, g, w)); };
const bad = (n, r) => r.ok ? (f++, console.log('FAIL should reject', n)) : p++;
const S = (mode, a) => G.solve(mode, a);
// CEO brief example: copper 0.002 m3 -> 17.92 kg
const c = S('mass', { volume: 0.002, volUnit: 'm³', density: 8960, denUnit: 'kg/m³' }); eq('copper 17.92 kg', c.mass, 17.92, 1e-12); eq('copper lb', c.massConv.lb, 17.92 / 0.45359237, 1e-12); eq('copper g', c.massConv.g, 17920, 1e-12);
const cu = G.material('copper'); eq('db copper', cu.rho, 8960); eq('db steel', G.material('steel').rho, 7850); eq('db aluminium', G.material('aluminium').rho, 2700); eq('db concrete', G.material('concrete').rho, 2400); eq('db water', G.material('water').rho, 1000);
// all three directions are consistent (round trip)
const m1 = S('mass', { volume: 3.7, volUnit: 'L', density: 7.85, denUnit: 'g/cm³' }); eq('steel 3.7 L = 29.045 kg', m1.mass, 29.045, 1e-12);
const d1 = S('density', { mass: m1.mass, massUnit: 'kg', volume: 3.7, volUnit: 'L' }); eq('density back', d1.density, 7850, 1e-12); const v1 = S('volume', { mass: m1.mass, massUnit: 'kg', density: 7850, denUnit: 'kg/m³' }); eq('volume back', v1.volume, 0.0037, 1e-12);
// water identities
eq('1 L water = 1 kg', S('mass', { volume: 1, volUnit: 'L', density: 1000, denUnit: 'kg/m³' }).mass, 1, 1e-12); eq('1 mL water = 1 g', S('mass', { volume: 1, volUnit: 'mL', density: 1, denUnit: 'g/mL' }).massConv.g, 1, 1e-12);
eq('US gal water in lb', S('mass', { volume: 1, volUnit: 'US gal', density: 1000, denUnit: 'kg/m³' }).massConv.lb, 3.785411784 / 0.45359237, 1e-12); eq('US gal water ~8.3454 lb', S('mass', { volume: 1, volUnit: 'US gal', density: 1000, denUnit: 'kg/m³' }).massConv.lb, 8.3454, 1e-4);
eq('Imp gal water ~10.0224 lb', S('mass', { volume: 1, volUnit: 'Imp gal', density: 1000, denUnit: 'kg/m³' }).massConv.lb, 10.0224, 1e-4); eq('water lb/ft3 ~62.428', S('density', { mass: 1, massUnit: 'kg', volume: 1, volUnit: 'L' }).denConv['lb/ft³'], 62.42796, 1e-6);
// density unit identities
eq('1 g/cm3', S('mass', { volume: 1, volUnit: 'm³', density: 1, denUnit: 'g/cm³' }).mass, 1000, 1e-12); eq('kg/L = g/mL', S('mass', { volume: 1, volUnit: 'm³', density: 2, denUnit: 'kg/L' }).mass, S('mass', { volume: 1, volUnit: 'm³', density: 2, denUnit: 'g/mL' }).mass, 1e-12); eq('t/m3', S('mass', { volume: 2, volUnit: 'm³', density: 2.4, denUnit: 't/m³' }).mass, 4800, 1e-12);
eq('lb/ft3 -> kg/m3 (16.0185)', S('mass', { volume: 1, volUnit: 'm³', density: 1, denUnit: 'lb/ft³' }).mass, 16.01846337396014, 1e-12); eq('lb/in3 steel ~0.2836', S('density', { mass: 7850, massUnit: 'kg', volume: 1, volUnit: 'm³' }).denConv['lb/in³'], 0.28359, 1e-4);
// unit invariance: same physical input in different units gives the same SI result
eq('unit invariance', S('mass', { volume: 2e6, volUnit: 'cm³', density: 8.96, denUnit: 'g/cm³' }).mass, S('mass', { volume: 2, volUnit: 'm³', density: 8960, denUnit: 'kg/m³' }).mass, 1e-12); eq('mm3', S('mass', { volume: 2e9, volUnit: 'mm³', density: 1000, denUnit: 'kg/m³' }).mass, 2000, 1e-12);
eq('mass units: t', S('volume', { mass: 7.85, massUnit: 'tonne (t)', density: 7850, denUnit: 'kg/m³' }).volume, 1, 1e-12); eq('mass units: short ton', S('density', { mass: 1, massUnit: 'short ton (US)', volume: 1, volUnit: 'm³' }).density, 907.18474, 1e-12); eq('long ton', S('density', { mass: 1, massUnit: 'long ton (UK)', volume: 1, volUnit: 'm³' }).density, 1016.0469088, 1e-12); eq('oz', S('density', { mass: 16, massUnit: 'oz', volume: 1, volUnit: 'm³' }).density, 0.45359237, 1e-12);
// scaling and floating
eq('mass linear in V', S('mass', { volume: 6, volUnit: 'L', density: 2700, denUnit: 'kg/m³' }).mass / S('mass', { volume: 2, volUnit: 'L', density: 2700, denUnit: 'kg/m³' }).mass, 3, 1e-12); eq('ice sg', S('density', { mass: 917, massUnit: 'kg', volume: 1, volUnit: 'm³' }).specificGravity, 0.917, 1e-12);
if (/less dense/.test(S('density', { mass: 917, massUnit: 'kg', volume: 1, volUnit: 'm³' }).waterNote) && /denser than water/.test(S('density', { mass: 7850, massUnit: 'kg', volume: 1, volUnit: 'm³' }).waterNote)) p++; else (f++, console.log('FAIL water note'));
// database integrity
const ids = G.MATERIALS.map(x => x.id); eq('unique ids', new Set(ids).size, ids.length); G.MATERIALS.forEach(x => { if (!(x.rho > 0) || !x.name || !x.cat) { f++; console.log('FAIL material', x.id); } else p++; });
// quantity report
const R = G.report([{ name: 'Plate', density: 7850, volume: 2, volUnit: 'L', qty: 3 }, { name: 'Bar', density: 2700, volume: 500, volUnit: 'cm³', qty: 4 }], 10);
eq('report line1', R.rows[0].mass, 7850 * 0.006, 1e-12); eq('report line2', R.rows[1].mass, 2700 * 0.002, 1e-12); eq('report total', R.totalMass, 47.1 + 5.4, 1e-12); eq('report with allowance', R.orderMass, (47.1 + 5.4) * 1.1, 1e-12); eq('report vol', R.totalVolume, 0.008, 1e-12); eq('order tonnes', R.massConv['tonne (t)'], (47.1 + 5.4) * 1.1 / 1000, 1e-12);
eq('report sums rows', R.rows.reduce((s, r) => s + r.mass, 0), R.totalMass, 1e-12); eq('no allowance', G.report([{ density: 1000, volume: 1, volUnit: 'L' }]).orderMass, 1, 1e-12);
// validation
bad('zero V', S('mass', { volume: 0, volUnit: 'L', density: 1000, denUnit: 'kg/m³' })); bad('neg rho', S('mass', { volume: 1, volUnit: 'L', density: -1, denUnit: 'kg/m³' })); bad('NaN', S('density', { mass: NaN, massUnit: 'kg', volume: 1, volUnit: 'L' })); bad('div by zero V', S('density', { mass: 1, massUnit: 'kg', volume: 0, volUnit: 'L' })); bad('zero rho', S('volume', { mass: 1, massUnit: 'kg', density: 0, denUnit: 'kg/m³' }));
bad('bad unit', S('mass', { volume: 1, volUnit: 'bucket', density: 1, denUnit: 'kg/m³' })); bad('bad mode', S('xx', {})); bad('empty report', G.report([])); bad('frac qty', G.report([{ density: 1, volume: 1, volUnit: 'L', qty: 1.5 }])); bad('allowance', G.report([{ density: 1, volume: 1, volUnit: 'L' }], 120)); bad('line bad', G.report([{ density: 1, volume: -1, volUnit: 'L' }]));
console.log(f ? 'FAILED ' + f : 'ALL ' + p + ' CHECKS PASSED'); process.exit(f ? 1 : 0);
