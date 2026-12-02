/* Tests for tools/gst_engine.js calcSplit (GST Calculator, Mode 03, CGST/SGST/UTGST/IGST) against tests/gst_split_vectors.json (independent: gen_gst_split_vectors.py),
   the product-note checks, agreement with Modes 01 and 02, and refusals. Run: node tests/gst_split_test.js */
const E = require('../tools/gst_engine.js'), V = require('./gst_split_vectors.json');
let n = 0, fail = 0; const eq = (a, b, m) => { n++; if (String(a) !== String(b)) { fail++; if (fail < 15) console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
const S = (a, r, kind, supply) => E.calcSplit({ amount: String(a), rate: String(r), kind, supply });
const h = (x, name) => (x.heads.find((y) => y.name === name) || {}).amount;
// product note: CGST 900, SGST 900, IGST 1,800 on 10,000 at 18%
eq(h(S(10000, 18, 'add', 'intra'), 'CGST'), '900.00', 'CGST 900'); eq(h(S(10000, 18, 'add', 'intra'), 'SGST'), '900.00', 'SGST 900'); eq(h(S(10000, 18, 'add', 'inter'), 'IGST'), '1,800.00', 'IGST 1,800');
eq(h(S(10000, 18, 'add', 'ut'), 'UTGST'), '900.00', 'UTGST 900'); eq(S(10000, 18, 'add', 'intra').heads.map((x) => x.rate).join('|'), '9|9', 'half rate 9'); eq(S(10000, 0.25, 'add', 'intra').heads[0].rate, '0.125', 'half of 0.25 is 0.125'); eq(S(10000, 18, 'add', 'inter').heads[0].rate, '18', 'IGST at full rate');
eq(S(11800, 18, 'incl', 'intra').taxable, '10,000.00', 'remove GST then split'); eq(h(S(11800, 18, 'incl', 'intra'), 'CGST'), '900.00', 'CGST from inclusive');
V.forEach(([a, r, kind, supply, tax, g, heads]) => { const x = S(a, r, kind, supply), t = a + '@' + r + ' ' + kind + ' ' + supply; eq(x.ok, true, 'accepted ' + t); if (!x.ok) return;
  eq(x.paise.taxable, tax, 'taxable ' + t); eq(x.paise.gst, g, 'total gst ' + t); eq(x.heads.map((y) => y.paise).join('|'), heads.join('|'), 'heads ' + t);
  eq(x.heads.reduce((s, y) => s + BigInt(y.paise), 0n), BigInt(g), 'heads add to GST ' + t); eq(x.heads.length, supply === 'inter' ? 1 : 2, 'head count ' + t);
  eq(x.heads[0].name, supply === 'inter' ? 'IGST' : 'CGST', 'first head ' + t); if (supply !== 'inter') eq(x.heads[1].name, supply === 'ut' ? 'UTGST' : 'SGST', 'second head ' + t);
  const base = E.calc({ kind: kind === 'incl' ? 'incl' : 'excl', amount: a, rate: r }); eq(x.gst, base.gst, 'agrees with mode 01/02 GST ' + t); eq(x.total, base.total, 'agrees with mode 01/02 total ' + t); });
// odd paisa: the state or UT head carries it
const o = S('0.01', '50', 'add', 'intra'); eq(o.paise.gst, 1, 'one paisa of GST'); eq(o.heads.map((y) => y.amount).join('|'), '0.00|0.01', 'odd paisa to SGST'); eq(o.odd, true, 'odd flagged'); eq(S(10000, 18, 'add', 'intra').odd, false, 'even not flagged');
eq(/\u20B90\.01/.test(o.steps.join(' ')) && /extra paisa/.test(o.steps.join(' ')), true, 'odd paisa explained in working');
['-5', 'abc', '1.234'].forEach((a) => eq(S(a, 18, 'add', 'intra').ok, false, 'refuse amount ' + a)); eq(S(100, 101, 'add', 'inter').ok, false, 'refuse rate'); eq(S('', 18, 'add', 'intra').empty, true, 'empty'); eq(S(100, '', 'incl', 'ut').empty, true, 'empty rate');
const w = S('2499.50', 18, 'add', 'intra'); eq(/undefined|NaN|\[object/.test(JSON.stringify(w)), false, 'no placeholder text'); eq(w.sentence, '\u20B92,499.50 plus 18% GST, within a state: CGST \u20B9224.95 + SGST \u20B9224.96 = GST \u20B9449.91, total \u20B92,949.41', 'sentence');
console.log(fail ? fail + ' FAILED of ' + n : 'GST Mode 03 engine: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
