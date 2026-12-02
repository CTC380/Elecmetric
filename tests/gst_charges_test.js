/* Tests for tools/gst_engine.js calcCharges (GST Calculator, Mode 06, Discount and additional charges) against tests/gst_charges_vectors.json (independent: gen_gst_charges_vectors.py),
   agreement with Modes 01, 03 and 05 where the cases coincide, invariants and refusals. Run: node tests/gst_charges_test.js */
const E = require('../tools/gst_engine.js'), V = require('./gst_charges_vectors.json');
let n = 0, fail = 0; const eq = (a, b, m) => { n++; if (String(a) !== String(b)) { fail++; if (fail < 15) console.log('FAIL ' + m + ': ' + a + ' vs ' + b); } };
const C = (o) => E.calcCharges(Object.assign({ value: '10000', rate: '18', disc: '', discType: 'pct', treat: 'before', supply: 'intra', roundOff: false, charges: [] }, o));
V.forEach((c, i) => { const x = E.calcCharges(c.in), t = '#' + i + ' ' + c.in.treat + ' ' + c.in.supply; eq(x.ok, true, 'accepted ' + t); if (!x.ok) { console.log(x.error); return; }
  eq(x.comps.length, c.comps.length, 'component count ' + t); c.comps.forEach((e, j) => { const k = x.comps[j]; eq([k.paise.amount, k.paise.taxable, k.paise.gst].join('|'), [e[0], e[1], e[2]].join('|'), 'component ' + j + ' ' + t); });
  eq(x.groups.length, c.groups.length, 'group count ' + t); c.groups.forEach(([k, tx, g, hv], j) => { const G = x.groups[j]; eq(G.paise.taxable + '|' + G.paise.gst + '|' + G.heads.map((h) => h.paise).join(','), tx + '|' + g + '|' + hv.join(','), 'group ' + j + ' ' + t); });
  eq(x.heads.map((h) => h.paise).join(','), c.heads.join(','), 'head totals ' + t); const P = x.paise; eq([P.goods, P.discount, P.taxable, P.gst, P.nonTaxable, P.invoice, P.discountAfter, P.total, P.roundOff, P.payable].join('|'), c.tot.join('|'), 'totals ' + t);
  eq(BigInt(P.taxable) + BigInt(P.gst) + BigInt(P.nonTaxable), BigInt(P.invoice), 'invoice = taxable + GST + non-taxable ' + t); eq(BigInt(P.invoice) - BigInt(P.discountAfter), BigInt(P.total), 'total = invoice - after-discount ' + t);
  eq(x.heads.reduce((s, h) => s + BigInt(h.paise), 0n), BigInt(P.gst), 'heads add to GST ' + t); eq(BigInt(P.total) + BigInt(P.roundOff), BigInt(P.payable), 'payable ' + t); });
// coincident cases agree with other modes
eq(C({}).totals.total, E.calcAdd({ amount: '10000', rate: '18' }).total, 'no discount, no charges = Mode 01'); eq(C({}).heads.map((h) => h.amount).join('|'), E.calcSplit({ amount: '10000', rate: '18', kind: 'add', supply: 'intra' }).heads.map((h) => h.amount).join('|'), 'heads = Mode 03');
eq(C({ disc: '5', discType: 'pct' }).totals.total, E.calcInvoice({ lines: [{ qty: '1', price: '10000', disc: '5', discType: 'pct', rate: '18' }], mode: 'excl', supply: 'intra' }).totals.total, 'discount agrees with Mode 05');
eq(C({ charges: [{ label: 'Freight', amount: '1500', rate: 'same' }] }).totals.total, E.calcInvoice({ lines: [{ qty: '1', price: '10000', rate: '18' }, { qty: '1', price: '1500', rate: '18' }], mode: 'excl', supply: 'intra' }).totals.total, 'same-rate charge agrees with an extra Mode 05 line');
// the two discount treatments
const b = C({ disc: '10', discType: 'pct', treat: 'before' }), a = C({ disc: '10', discType: 'pct', treat: 'after' }); eq(b.totals.taxable, '9,000.00', 'before: taxable after discount'); eq(b.totals.gst, '1,620.00', 'before: GST on discounted value'); eq(b.totals.total, '10,620.00', 'before total');
eq(a.totals.taxable, '10,000.00', 'after: GST on full value'); eq(a.totals.gst, '1,800.00', 'after: GST unchanged'); eq(a.totals.total, '10,800.00', 'after total'); eq(a.totals.discountAfter, '1,000.00', 'after: discount shown'); eq(/not deducted before GST/.test(a.steps.join(' ')), true, 'after: explained in working');
// non-taxable charge adds without GST; mixed-rate groups
const m = C({ charges: [{ label: 'Reimbursement', amount: '300', taxable: 'no' }, { label: 'Packing', amount: '500', rate: '12' }] }); eq(m.totals.nonTaxable, '300.00', 'non-taxable total'); eq(m.groups.map((g) => g.rate).join(','), '12,18', 'groups ascending by rate'); eq(m.comps[1].rate, '\u2014', 'non-taxable shows no rate');
// refusals and empties
[{ value: '-5' }, { value: 'abc' }, { value: '1.234' }, { rate: '101' }, { rate: 'x' }, { disc: '101', discType: 'pct' }, { disc: '10001', discType: 'amt' }, { disc: '-1' }, { charges: [{ label: 'F', amount: '' }] }, { charges: [{ label: 'F', amount: '0' }] }, { charges: [{ label: 'F', amount: 'x' }] }, { charges: [{ label: 'F', amount: '5', rate: '101' }] }, { charges: Array(11).fill({ label: 'F', amount: '5' }) }].forEach((o, i) => eq(C(o).ok, false, 'refuse case ' + i));
eq(C({ value: '' }).empty, true, 'empty value'); eq(C({ rate: '' }).empty, true, 'empty rate'); eq(C({ charges: [{ label: '', amount: '' }] }).ok, true, 'blank charge row ignored');
const w = E.calcCharges(V[0].in); eq(/undefined|NaN|\[object/.test(JSON.stringify(w)), false, 'no placeholder text'); eq(w.steps.length >= 3, true, 'working present');
console.log(fail ? fail + ' FAILED of ' + n : 'GST Mode 06 engine: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
