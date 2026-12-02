/* Tests for tools/gst_engine.js (GST Calculator, Mode 01) against tests/gst_vectors.json (independent: gen_gst_vectors.py, Python Fraction),
   the nine checks from the product note, rounding, input forms and refusals. Run: node tests/gst_test.js */
const E = require('../tools/gst_engine.js'), V = require('./gst_vectors.json');
let n = 0, fail = 0; const eq = (a, b, m) => { n++; if (String(a) !== String(b)) { fail++; if (fail < 15) console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
[['10000', '5', '10,500.00'], ['10000', '18', '11,800.00'], ['10000', '40', '14,000.00'], ['10000', '3', '10,300.00'], ['10000', '0.25', '10,025.00']].forEach(([a, r, t]) => eq(E.calcAdd({ amount: a, rate: r }).total, t, 'note ' + a + '@' + r));
eq(E.calcAdd({ amount: '10000', rate: '18' }).gst, '1,800.00', 'GST on 10,000 at 18%');
V.forEach(([a, r, gp, tp, ex]) => { const x = E.calcAdd({ amount: a, rate: r }); eq(x.ok, true, 'accepted ' + a + '@' + r); if (!x.ok) return; eq(x.paise.gst, gp, 'gst paise ' + a + '@' + r); eq(x.paise.total, tp, 'total paise ' + a + '@' + r); eq(x.exact, ex, 'exactness ' + a + '@' + r); });
eq(E.calcAdd({ amount: '0.01', rate: '50' }).gst, '0.01', 'half rounds up'); eq(E.calcAdd({ amount: '0.01', rate: '49' }).gst, '0.00', 'below half rounds down');
eq(E.calcAdd({ amount: '1234567.89', rate: '18' }).total, '14,56,790.11', 'lakh grouping'); eq(E.calcAdd({ amount: '\u20B9 1,00,000', rate: '18' }).total, '1,18,000.00', 'rupee sign and commas');
eq(E.calcAdd({ amount: '.5', rate: '0' }).total, '0.50', 'leading point'); eq(E.calcAdd({ amount: '100', rate: '0' }).gst, '0.00', 'nil rate'); eq(E.calcAdd({ amount: '0', rate: '18' }).total, '0.00', 'zero amount');
['-5', 'abc', '1.234', '12345678901234', '1e5', '5.5.5'].forEach((a) => eq(E.calcAdd({ amount: a, rate: '5' }).ok, false, 'refuse amount ' + a));
['-1', '100.01', 'x', '5.12345'].forEach((r) => eq(E.calcAdd({ amount: '100', rate: r }).ok, false, 'refuse rate ' + r));
eq(E.calcAdd({ amount: '', rate: '5' }).empty, true, 'empty amount'); eq(E.calcAdd({ amount: '5', rate: '' }).empty, true, 'empty rate');
const w = E.calcAdd({ amount: '2499.50', rate: '18' }); eq(w.steps.length, 4, 'four working lines'); eq(/undefined|NaN|\[object/.test(JSON.stringify(w)), false, 'no placeholder text'); eq(w.gst, '449.91', 'gst'); eq(w.total, '2,949.41', 'total');
console.log(fail ? fail + ' FAILED of ' + n : 'GST Mode 01 engine: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
