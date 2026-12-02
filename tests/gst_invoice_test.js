/* Tests for tools/gst_engine.js calcInvoice (GST Calculator, Mode 05, Multi-item invoice) against tests/gst_invoice_vectors.json (independent: gen_gst_invoice_vectors.py),
   consistency with Modes 01 and 02 for single lines, invariants, and refusals. Run: node tests/gst_invoice_test.js */
const E = require('../tools/gst_engine.js'), V = require('./gst_invoice_vectors.json');
let n = 0, fail = 0; const eq = (a, b, m) => { n++; if (String(a) !== String(b)) { fail++; if (fail < 15) console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
const I = (lines, o) => E.calcInvoice(Object.assign({ lines, mode: 'excl', supply: 'intra', roundOff: false }, o || {}));
V.forEach((c, i) => { const x = E.calcInvoice(c.in), t = '#' + i + ' ' + c.in.mode + ' ' + c.in.supply; eq(x.ok, true, 'accepted ' + t); if (!x.ok) { console.log(x.error); return; }
  c.lines.forEach((e, j) => { const l = x.lines[j]; eq([l.paise.gross, l.paise.discount, l.paise.taxable, l.paise.gst, l.paise.total].join('|'), e.join('|'), 'line ' + j + ' ' + t); });
  eq(x.groups.length, c.groups.length, 'group count ' + t); c.groups.forEach(([k, tx, g, hv], j) => { const G = x.groups[j]; eq(G.paise.taxable + '|' + G.paise.gst + '|' + G.heads.map((h) => h.paise).join(','), tx + '|' + g + '|' + hv.join(','), 'group ' + j + ' ' + t); });
  eq(x.heads.map((h) => h.paise).join(','), c.heads.join(','), 'head totals ' + t); eq([x.paise.gross, x.paise.discount, x.paise.taxable, x.paise.gst, x.paise.total, x.paise.roundOff, x.paise.payable].join('|'), c.tot.join('|'), 'totals ' + t);
  eq(BigInt(x.paise.taxable) + BigInt(x.paise.gst), BigInt(x.paise.total), 'taxable + GST = total ' + t); eq(x.heads.reduce((s, h) => s + BigInt(h.paise), 0n), BigInt(x.paise.gst), 'heads add to GST ' + t);
  eq(BigInt(x.paise.total) + BigInt(x.paise.roundOff), BigInt(x.paise.payable), 'payable = total + round-off ' + t); if (c.in.roundOff) eq(BigInt(x.paise.payable) % 100n, 0n, 'whole rupees ' + t); });
// single line agrees with Mode 01, Mode 02 and Mode 03 engines (different code routes)
[['10000', '18'], ['2499.50', '18'], ['1234.57', '5'], ['0.01', '50']].forEach(([a, r]) => { const x = I([{ qty: '1', price: a, rate: r }]), m1 = E.calcAdd({ amount: a, rate: r }), sp = E.calcSplit({ amount: a, rate: r, kind: 'add', supply: 'intra' });
  eq(x.totals.total, m1.total, 'excl single line total ' + a + '@' + r); eq(x.totals.gst, m1.gst, 'excl single line GST ' + a + '@' + r); eq(x.heads.map((h) => h.amount).join('|'), sp.heads.map((h) => h.amount).join('|'), 'heads agree with Mode 03 ' + a + '@' + r);
  const y = I([{ qty: '1', price: a, rate: r }], { mode: 'incl' }), m2 = E.calcInc({ amount: a, rate: r }); eq(y.totals.taxable, m2.taxable, 'incl single line taxable ' + a + '@' + r); eq(y.totals.gst, m2.gst, 'incl single line GST ' + a + '@' + r); });
eq(I([{ qty: '10', price: '450', rate: '18' }]).totals.total, '5,310.00', 'doc style: 10 x 450 at 18%'); eq(I([{ qty: '1', price: '10000', rate: '18' }], { supply: 'inter' }).heads[0].amount, '1,800.00', 'IGST');
// empty rows ignored; mixed rates grouped; row numbers in messages follow the page
const m = I([{ qty: '', price: '' }, { qty: '2', price: '100', rate: '5' }, { qty: '1', price: '100', rate: '18' }, { qty: '3', price: '100', rate: '5' }]); eq(m.lines.length, 3, 'blank row ignored'); eq(m.lines[0].n, 2, 'row number kept'); eq(m.groups.map((g) => g.rate + ':' + g.lines).join(','), '5:2,18:1', 'grouped by rate, ascending');
// refusals
const bad = [[{ qty: '0', price: '5', rate: '5' }], [{ qty: '1', price: '5' }], [{ qty: '1', price: '', rate: '5' }], [{ qty: '', price: '5', rate: '5' }], [{ qty: '1', price: '5', rate: '101' }], [{ qty: '1', price: '5', rate: '5', hsn: '123' }], [{ qty: '1', price: '5', rate: '5', hsn: 'ab12' }],
  [{ qty: '1', price: '5', rate: '5', disc: '101', discType: 'pct' }], [{ qty: '1', price: '5', rate: '5', disc: '6', discType: 'amt' }], [{ qty: '1.2345', price: '5', rate: '5' }], [{ qty: '1', price: '5.12345', rate: '5' }], [{ qty: '1', price: '-5', rate: '5' }], [{ qty: '99999999999', price: '9999999999999', rate: '5' }]];
bad.forEach((l, i) => eq(I(l).ok, false, 'refuse case ' + i)); eq(I([{ qty: '', price: '' }]).empty, true, 'all blank is empty'); eq(I([]).empty, true, 'no lines is empty'); eq(I(Array(51).fill({ qty: '1', price: '1', rate: '5' })).ok, false, 'more than 50 lines refused');
eq(/Line 3 /.test(I([{ qty: '1', price: '1', rate: '5' }, { qty: '1', price: '1', rate: '5' }, { qty: '0', price: '1', rate: '5' }]).error), true, 'message names the line');
const w = E.calcInvoice(V[0].in); eq(/undefined|NaN|\[object/.test(JSON.stringify(w)), false, 'no placeholder text'); eq(w.steps.length >= 4, true, 'working present');
console.log(fail ? fail + ' FAILED of ' + n : 'GST Mode 05 engine: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
