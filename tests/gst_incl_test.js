/* Tests for tools/gst_engine.js calcInc (GST Calculator, Mode 02, remove GST) against tests/gst_incl_vectors.json (independent: gen_gst_incl_vectors.py),
   the product-note checks, round-trips with Mode 01 and refusals. Run: node tests/gst_incl_test.js */
const E = require('../tools/gst_engine.js'), V = require('./gst_incl_vectors.json');
let n = 0, fail = 0; const eq = (a, b, m) => { n++; if (String(a) !== String(b)) { fail++; if (fail < 15) console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
const I = (a, r) => E.calcInc({ amount: String(a), rate: String(r) });
eq(I('11800', '18').taxable, '10,000.00', 'note: 11,800 inclusive of 18% has base 10,000'); eq(I('11800', '18').gst, '1,800.00', 'GST in 11,800');
eq(I('10500', '5').taxable, '10,000.00', '10,500 at 5%'); eq(I('14000', '40').taxable, '10,000.00', '14,000 at 40%'); eq(I('10300', '3').taxable, '10,000.00', '10,300 at 3%'); eq(I('10025', '0.25').taxable, '10,000.00', '10,025 at 0.25%');
V.forEach(([a, r, tp, gp, ex]) => { const x = I(a, r); eq(x.ok, true, 'accepted ' + a + '@' + r); if (!x.ok) return; eq(x.paise.taxable, tp, 'taxable ' + a + '@' + r); eq(x.paise.gst, gp, 'gst ' + a + '@' + r); eq(x.exact, ex, 'exact ' + a + '@' + r);
  eq(BigInt(x.paise.taxable) + BigInt(x.paise.gst), BigInt(x.paise.inclusive), 'parts add to the amount ' + a + '@' + r); });
// round trip: a mode 01 total taken back through mode 02 returns the original amount whenever mode 01 was exact
['10000', '2499.50', '1', '75.25'].forEach((a) => ['5', '18', '40'].forEach((r) => { const f = E.calcAdd({ amount: a, rate: r }); if (f.exact) eq(I(f.total.replace(/,/g, ''), r).taxable.replace(/,/g, ''), E.calcAdd({ amount: a, rate: r }).taxable.replace(/,/g, ''), 'round trip ' + a + '@' + r); }));
eq(E.calc({ kind: 'incl', amount: '11800', rate: '18' }).taxable, '10,000.00', 'dispatcher incl'); eq(E.calc({ kind: 'excl', amount: '10000', rate: '18' }).total, '11,800.00', 'dispatcher excl');
['-5', 'abc', '1.234', '12345678901234'].forEach((a) => eq(I(a, '5').ok, false, 'refuse amount ' + a)); ['-1', '100.01', 'x'].forEach((r) => eq(I(100, r).ok, false, 'refuse rate ' + r));
eq(I('', '5').empty, true, 'empty amount'); eq(I('5', '').empty, true, 'empty rate'); eq(I('0', '18').taxable, '0.00', 'zero');
const w = I('2499.50', '18'); eq(w.steps.length, 5, 'five working lines'); eq(/undefined|NaN|\[object/.test(JSON.stringify(w)), false, 'no placeholder text'); eq(w.exact, false, 'inexact flagged'); eq(/^2,118\.22/.test(w.baseExact), true, 'exact base shown to six decimals');
console.log(fail ? fail + ' FAILED of ' + n : 'GST Mode 02 engine: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
