/* Tests for tools/gst_engine.js calcReverse (GST Calculator, Mode 04, Reverse GST) against tests/gst_reverse_vectors.json (independent: gen_gst_reverse_vectors.py),
   forward round trips through calcAdd (a different code route), the exact rounding range, and refusals. Run: node tests/gst_reverse_test.js */
const E = require('../tools/gst_engine.js'), V = require('./gst_reverse_vectors.json');
let n = 0, fail = 0; const eq = (a, b, m) => { n++; if (String(a) !== String(b)) { fail++; if (fail < 15) console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
const R = (given, a, b) => E.calcReverse({ given, a: String(a), b: String(b), presets: V.presets });
const ps = (p) => { let s = BigInt(p).toString(); while (s.length < 3) s = '0' + s; return s.slice(0, -2) + '.' + s.slice(-2); };
// note checks
eq(R('incl_rate', 11800, 18).taxable, '10,000.00', 'final price and rate'); eq(R('gst_rate', 1800, 18).taxable, '10,000.00', 'GST amount and rate: taxable'); eq(R('gst_rate', 1800, 18).total, '11,800.00', 'GST amount and rate: total');
eq(R('tax_gst', 10000, 1800).rate, '18', 'rate from taxable and GST'); eq(R('incl_gst', 11800, 1800).taxable, '10,000.00', 'taxable from final and GST'); eq(R('incl_gst', 11800, 1800).rate, '18', 'rate from final and GST');
eq(R('tax_incl', 10000, 11800).gst, '1,800.00', 'GST from taxable and final'); eq(R('tax_incl', 10000, 10025).rate, '0.25', 'rate 0.25'); eq(R('tax_gst', 10000, 1800).matches.join(','), '18', 'matches 18');
V.pair.forEach(([kind, a, b, T, G, F, rt, ex, matches]) => { const x = R(kind, a, b), t = kind + ' ' + a + ' ' + b; eq(x.ok, true, 'accepted ' + t); if (!x.ok) return;
  eq(x.paise.taxable, T, 'taxable ' + t); eq(x.paise.gst, G, 'gst ' + t); eq(x.paise.total, F, 'total ' + t); eq(x.rate.replace(/,/g, ''), rt, 'rate ' + t); eq(x.rateExact, ex, 'rate exactness ' + t); eq(x.matches.join('|'), matches.join('|'), 'matches ' + t);
  if (ex) { const c = E.calcAdd({ amount: ps(T), rate: rt }); if (c.ok) eq(c.paise.gst, G, 'forward check reproduces GST ' + t); } });
V.gstrate.forEach(([a, rate, T, G, F, lo, hi]) => { const x = R('gst_rate', a, rate), t = a + '@' + rate; if (BigInt(F) >= 10n ** 15n) { eq(x.ok, false, 'too large refused ' + t); return; } eq(x.ok, true, 'accepted ' + t); if (!x.ok) return;
  eq(x.paise.taxable, T, 'taxable ' + t); eq(x.paise.total, F, 'total ' + t); eq(x.paise.gst, G, 'gst ' + t);
  const lo2 = x.range ? x.range.lo.replace(/,/g, '') : null, hi2 = x.range ? x.range.hi.replace(/,/g, '') : null;
  if (hi > lo) { eq(lo2, ps(lo), 'range lo ' + t); eq(hi2, ps(hi), 'range hi ' + t); } else eq(x.range, null, 'no range ' + t);
  // property through the forward engine: both ends of the range give the GST, and one paisa outside does not
  const fw = (p) => { const c = E.calcAdd({ amount: ps(p), rate: String(rate) }); return c.ok ? c.paise.gst : 'x'; }; eq(fw(lo), G, 'forward at lo ' + t); eq(fw(hi), G, 'forward at hi ' + t); if (BigInt(lo) > 0n) eq(fw(BigInt(lo) - 1n) !== G, true, 'forward below lo differs ' + t); eq(fw(BigInt(hi) + 1n) !== G, true, 'forward above hi differs ' + t);
  eq(BigInt(T) >= BigInt(lo) && BigInt(T) <= BigInt(hi), true, 'central value inside range ' + t); });
eq(R('incl_rate', 2499.5, 18).paise.taxable, E.calcInc({ amount: '2499.50', rate: '18' }).paise.taxable, 'incl_rate matches Mode 02');
// refusals and empties
[['gst_rate', 0, 18], ['gst_rate', 100, 0], ['gst_rate', 100, 101], ['gst_rate', 'x', 18], ['tax_gst', 0, 5], ['incl_gst', 100, 100], ['incl_gst', 100, 150], ['tax_incl', 100, 50], ['tax_incl', 0, 50], ['tax_gst', -1, 5], ['tax_gst', '1.234', 5], ['bogus', 1, 1]].forEach(([g, a, b]) => eq(R(g, a, b).ok, false, 'refuse ' + g + ' ' + a + ' ' + b));
eq(R('gst_rate', '', 18).empty, true, 'empty a'); eq(R('tax_gst', 100, '').empty, true, 'empty b'); eq(R('incl_rate', 100, '').empty, true, 'empty rate');
const w = R('tax_gst', '2499.50', '449.91'); eq(/undefined|NaN|\[object/.test(JSON.stringify(w)), false, 'no placeholder text'); eq(w.steps.length >= 4, true, 'working present'); eq(w.sentence.indexOf('mean a GST rate of') > 0, true, 'sentence');
console.log(fail ? fail + ' FAILED of ' + n : 'GST Mode 04 engine: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
