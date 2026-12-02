// node tests/volume_converter_test.js
const G = require('../tools/volume_converter_engine.js'); let p = 0, f = 0;
const eq = (n, g, w, t) => { t = t || 1e-12; Math.abs(g - w) <= t * Math.max(Math.abs(w), 1e-300) ? p++ : (f++, console.log('FAIL', n, g, w)); };
const C = G.convert, ok = (n, c) => c ? p++ : (f++, console.log('FAIL', n)); const bad = (n, r) => r.ok ? (f++, console.log('FAIL should reject', n)) : p++;
// CEO brief equivalence table (brief gives rounded values for yd3 and US fl oz)
eq('1 m3 = 1000 L', C(1, 'm3', 'L'), 1000); eq('1 dm3 = 1 L', C(1, 'dm3', 'L'), 1); eq('1 cm3 = 1 mL', C(1, 'cm3', 'mL'), 1); eq('1 mm3 = 0.001 mL', C(1, 'mm3', 'mL'), 0.001);
eq('1 US gal = 3.785411784 L', C(1, 'usgal', 'L'), 3.785411784); eq('1 Imp gal = 4.54609 L', C(1, 'impgal', 'L'), 4.54609); eq('1 ft3 = 28.316846592 L', C(1, 'ft3', 'L'), 28.316846592); eq('1 in3 = 0.016387064 L', C(1, 'in3', 'L'), 0.016387064);
eq('1 yd3 = 764.554858 L (rounded in brief)', C(1, 'yd3', 'L'), 764.554858, 1e-9); eq('1 yd3 exact', C(1, 'yd3', 'L'), 764.554857984); eq('1 US fl oz = 29.5735296 mL (rounded in brief)', C(1, 'usfloz', 'mL'), 29.5735296, 1e-8); eq('US fl oz exact', C(1, 'usfloz', 'mL'), 29.5735295625);
// exact identities
eq('US gal = 231 in3', C(1, 'usgal', 'in3'), 231); eq('128 US fl oz = 1 US gal', C(128, 'usfloz', 'usgal'), 1); eq('Imp gal = 160 Imp fl oz', C(1, 'impgal', 'impfloz'), 160); eq('1 ft3 = 1728 in3', C(1, 'ft3', 'in3'), 1728); eq('1 yd3 = 27 ft3', C(1, 'yd3', 'ft3'), 27);
eq('m3 -> cm3', C(1, 'm3', 'cm3'), 1e6); eq('m3 -> mm3', C(1, 'm3', 'mm3'), 1e9); eq('km3 -> m3', C(1, 'km3', 'm3'), 1e9); eq('kL = m3', C(1, 'kL', 'm3'), 1); eq('uL = mm3', C(1, 'uL', 'mm3'), 1); eq('bbl = 42 US gal', C(1, 'bbl', 'usgal'), 42); eq('bbl in L', C(1, 'bbl', 'L'), 158.987294928);
eq('acre-ft in ft3', C(1, 'acft', 'ft3'), 43560); eq('acre-ft ~ 325,851 US gal', C(1, 'acft', 'usgal'), 325851.4, 1e-6); eq('US qt/pt/cup', C(1, 'usqt', 'uscup') + C(1, 'uspt', 'uscup'), 4 + 2); eq('tbsp', C(2, 'ustbsp', 'usfloz'), 1); eq('tsp', C(3, 'ustsp', 'ustbsp'), 1); eq('Imp pt', C(8, 'imppt', 'impgal'), 1); eq('Imp qt', C(4, 'impqt', 'impgal'), 1);
// US and Imperial gallons stay distinct
eq('Imp/US ratio', C(1, 'impgal', 'usgal'), 4.54609 / 3.785411784); ok('not equal', Math.abs(C(1, 'impgal', 'usgal') - 1) > 0.19); ok('Imp fl oz differs from US fl oz', Math.abs(C(1, 'impfloz', 'usfloz') - 1) > 0.03);
ok('distinct ids', new Set(G.UNITS.map(u => u.id)).size === G.UNITS.length); ok('one US and one Imp gallon only', G.UNITS.filter(u => /gal/.test(u.sym)).length === 2); ok('US labels say US', G.UNITS.filter(u => u.group === 'us').every(u => /US/.test(u.sym))); ok('Imp labels say Imp', G.UNITS.filter(u => u.group === 'imp').every(u => /Imp/.test(u.sym)));
// every pair: round trip, transitivity, identity, positivity
const ids = G.UNITS.map(u => u.id); let n = 0;
ids.forEach(a => { eq(a + ' identity', C(7.25, a, a), 7.25); ids.forEach(b => { const x = C(3.3, a, b); ok(a + b + ' positive', x > 0 && isFinite(x)); eq(a + '->' + b + ' round trip', C(x, b, a), 3.3, 1e-12); eq(a + b + ' reciprocal', C(1, a, b) * C(1, b, a), 1, 1e-12); n++; }); });
['m3', 'usgal', 'impgal', 'ft3'].forEach(a => ['L', 'yd3', 'usfloz'].forEach(b => ['mm3', 'bbl', 'impqt'].forEach(c => eq('transitive ' + a + b + c, C(C(5, a, b), b, c), C(5, a, c), 1e-12))));
eq('linear', C(6, 'impgal', 'L'), 6 * C(1, 'impgal', 'L'), 1e-14); eq('zero', C(0, 'L', 'usgal'), 0); eq('huge km3', C(5, 'km3', 'mm3'), 5e18, 1e-12);
// convertAll
const all = G.convertAll(2, 'm3'); ok('convertAll ok', all.ok && all.rows.length === ids.length); eq('all L', all.rows.find(r => r.id === 'L').value, 2000); eq('all si', all.si, 2); const sub = G.convertAll(1, 'usgal', ['L', 'impgal']); eq('subset', sub.rows[1].value, C(1, 'usgal', 'impgal')); ok('subset size', sub.rows.length === 2);
bad('negative', G.convertAll(-1, 'L')); bad('NaN', G.convertAll(NaN, 'L')); bad('Infinity', G.convertAll(Infinity, 'L')); bad('unknown unit', G.convertAll(1, 'zz')); ok('unknown convert NaN', isNaN(C(1, 'zz', 'L'))); ok('string not number', G.check('3') !== '');
// parse
eq('parse plain', G.parse('3.5'), 3.5); eq('parse commas', G.parse('1,234.5'), 1234.5); eq('parse sci', G.parse('1e-3'), 0.001); eq('parse E', G.parse('2.5E3'), 2500); eq('parse .5', G.parse('.5'), 0.5); eq('parse 5.', G.parse('5.'), 5); eq('parse fraction', G.parse('1/2'), 0.5); eq('parse mixed', G.parse('1 1/2'), 1.5); eq('parse spaces', G.parse('  3  '), 3); eq('parse 3/4', G.parse('3/4'), 0.75);
['', 'abc', '1..2', '1/0', '1 1/0', 'Infinity', '1e999', '--1', '1e', '1,,2x', null, undefined].forEach(s => ok('parse rejects ' + s, isNaN(G.parse(s)))); eq('parse number passthrough', G.parse(4), 4);
// format
ok('fmt auto', G.format(1234.56789, { digits: 6 }) === '1,234.57'); ok('fmt sig', G.format(0.000123456, { digits: 3 }) === '0.000123'); ok('fmt big -> sci', /e\+12$/.test(G.format(5e12, { digits: 4 }))); ok('fmt tiny -> sci', /e-7$/.test(G.format(5e-7, { digits: 4 }))); ok('fmt sci mode', G.format(1234.5, { mode: 'sci', digits: 4 }) === '1.235e+3');
ok('fmt fixed', G.format(3.14159, { mode: 'fixed', digits: 2 }) === '3.14'); ok('fmt fixed trims', G.format(2, { mode: 'fixed', digits: 4 }) === '2'); ok('fmt zero', G.format(0) === '0'); ok('fmt NaN', G.format(NaN) === '—'); ok('fmt 8 sig default', G.format(1 / 3) === '0.33333333');
console.log(f ? 'FAILED ' + f : 'ALL ' + p + ' CHECKS PASSED (' + n + ' unit pairs)'); process.exit(f ? 1 : 0);
