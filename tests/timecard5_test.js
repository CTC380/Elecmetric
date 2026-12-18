/* Tests for the Time Card Calculator, Mode 05 (Salary & Pay): independent vectors (gen_timecard5_vectors.py: Fractions and decimal half-up), the spec example, equivalents, adjustments,
   salary to hourly rate, validation, and the built page. */
const TC = require('../tools/timecard_engine.js'), T5 = require('../tools/timecard5_engine.js'), V = require('./timecard5_vectors.json'), fs = require('fs'), path = require('path');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ': got ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b));
const P = (o) => T5.computePay(Object.assign({ rate: '500', reg: '40', ot: '4', dt: '', mult: '1.5', dtMult: '2', period: 'weekly', days: '', adj: [] }, o));
const m = (c) => TC.fmtMoney(c, '\u20b9', true);
/* the spec example: 500, 40 h, 4 h, 1.5 -> 20,000 + 3,000 = 23,000 */
{ const r = P({ days: '5' }); ok(r.errors.length === 0 && r.regCents === 2000000n && r.otCents === 300000n && r.dtCents === 0n && r.grossCents === 2300000n, 'spec example'); ok(m(r.grossCents) === '\u20b923,000.00' && m(r.regCents) === '\u20b920,000.00' && m(r.otCents) === '\u20b93,000.00', 'spec example formatted');
  eq([m(r.equivalents.daily), m(r.equivalents.weekly), m(r.equivalents.monthly), m(r.equivalents.annual)], ['\u20b94,600.00', '\u20b923,000.00', '\u20b999,666.67', '\u20b911,96,000.00'], 'equivalents of a weekly 23,000'); ok(r.totalMin === 2640 && m(r.avgPerHourCents) === '\u20b9522.73', 'average per hour 23,000 / 44 = 522.73'); ok(r.netCents === r.grossCents, 'no deductions, net = gross'); }
/* the formula P = Hr x R + Ho x R x M, with double-time */
{ const r = P({ reg: '40', ot: '4', dt: '2', rate: '500', mult: '1.5', dtMult: '2' }); ok(r.dtCents === 200000n && r.grossCents === 2500000n, 'double-time 2 h x 500 x 2 = 2,000, gross 25,000'); }
ok(P({ reg: '', ot: '', dt: '' }).warnings.length === 1 && P({ reg: '', ot: '', dt: '' }).grossCents === 0n && P({ reg: '', ot: '', dt: '' }).avgPerHourCents === null, 'no hours: zero gross, a note, no average');
/* pay periods and equivalents */
{ const g = (period) => P({ period }).equivalents; eq([m(g('weekly').monthly), m(g('biweekly').weekly), m(g('biweekly').annual), m(g('semimonthly').annual), m(g('semimonthly').monthly), m(g('monthly').weekly), m(g('monthly').annual)], ['\u20b999,666.67', '\u20b911,500.00', '\u20b95,98,000.00', '\u20b95,52,000.00', '\u20b946,000.00', '\u20b95,307.69', '\u20b92,76,000.00'], 'equivalents for each pay period'); }
ok(P({ days: '' }).equivalents.daily === null && P({ days: '1' }).equivalents.daily === 2300000n && P({ days: '3' }).equivalents.daily === 766667n, 'daily average is optional and rounded half up');
/* deductions and additions */
{ const r = P({ adj: [{ label: 'Advance', kind: 'ded', how: 'amt', value: '1000' }, { label: 'Fund', kind: 'ded', how: 'pct', value: '5' }, { label: 'Bonus', kind: 'add', how: 'amt', value: '500.50' }, { label: '', kind: 'ded', how: 'pct', value: '' }] });
  eq(r.adj.map((a) => [a.label, a.kind, String(a.cents)]), [['Advance', 'ded', '100000'], ['Fund', 'ded', '115000'], ['Bonus', 'add', '50050']], 'adjustments; a blank row is skipped'); ok(r.dedCents === 215000n && r.addCents === 50050n && r.netCents === 2300000n - 215000n + 50050n, 'net = gross - deductions + additions'); }
ok(P({ adj: [{ kind: 'ded', how: 'pct', value: '100' }] }).netCents === 0n && P({ adj: [{ kind: 'ded', how: 'pct', value: '100' }] }).warnings.length === 0, '100% deduction leaves 0');
ok(P({ adj: [{ kind: 'ded', how: 'amt', value: '30000' }] }).netCents === -700000n && P({ adj: [{ kind: 'ded', how: 'amt', value: '30000' }] }).warnings.length === 1, 'deductions above gross warn and the net goes negative');
ok(P({ adj: [{ kind: 'ded', how: 'pct', value: '12.5' }] }).adj[0].cents === 287500n && P({ adj: [{ kind: 'ded', how: 'pct', value: '0.0001' }] }).adj[0].cents === 2n, '12.5% of 23,000.00 is 2,875.00; 0.0001% is 0.023, rounded to 0.02');
/* validation */
const E = (o) => P(o).errors;
ok(E({ rate: '' }).length === 1 && /Enter the hourly rate/.test(E({ rate: '' })[0]) && E({ rate: 'x' }).length === 1 && E({ rate: '-5' }).length === 1 && E({ rate: '1.23456' }).length === 1, 'rate: blank, text, negative, too many decimals');
ok(E({ reg: 'x' }).length === 1 && E({ ot: '8:75' }).length === 1 && E({ dt: '1234' }).length === 1, 'hours reported by name');
ok(E({ mult: '0.9' }).length === 1 && E({ mult: '2', dtMult: '1.5' }).length === 1 && E({ mult: 'x' }).length === 1 && E({ period: 'daily' }).length === 1, 'multipliers and period');
ok(E({ days: '0' }).length === 1 && E({ days: 'x' }).length === 1 && E({ days: '1000' }).length === 1, 'days worked');
ok(E({ adj: [{ kind: 'ded', how: 'pct', value: '101' }] }).length === 1 && E({ adj: [{ kind: 'ded', how: 'amt', value: '10.123' }] }).length === 1 && E({ adj: [{ kind: 'ded', how: 'amt', value: 'abc' }] }).length === 1, 'adjustment values');
ok(E({ rate: '', reg: 'x', mult: '0.5' }).length === 3, 'every problem is listed, none hidden');
ok(P({ rate: 'x' }).grossCents === undefined, 'no numbers are shown while there is an error');
/* salary to hourly rate */
{ const d = (o) => T5.deriveRate(Object.assign({ amount: '1200000', per: 'year', hpw: '40', wpy: '52' }, o)); ok(d().ok && d().text === '576.9231', '1,200,000 a year, 40 h, 52 weeks'); ok(d({ per: 'month', amount: '100000' }).text === '576.9231', 'a month of 100,000 is the same'); ok(d({ per: 'week', amount: '20000' }).text === '500.00', '20,000 a week at 40 h is 500.00');
  ok(d({ wpy: '' }).text === '576.9231' && d({ wpy: '50' }).text === '600.00' && d({ amount: '0' }).ok === false && d({ hpw: '0' }).ok === false && d({ hpw: '169' }).ok === false && d({ wpy: '54' }).ok === false && d({ per: 'day' }).ok === false && d({ amount: 'x' }).ok === false, 'salary validation and the default 52 weeks'); eq(d({ amount: '', hpw: '', per: 'x' }).errors.length, 3, 'each salary problem listed'); }
/* random cases against the independent oracle */
for (const [i, c] of V.cases.entries()) {
  const r = T5.computePay({ rate: c.rate, reg: c.reg, ot: c.ot, dt: c.dt, mult: c.mult, dtMult: c.dtMult, period: c.period, days: c.days, adj: c.adj }), e = c.expect;
  if (r.errors.length) { bad('case ' + i + ' errors ' + JSON.stringify(r.errors) + ' ' + JSON.stringify(c)); continue; }
  ok(Number(r.regCents) === e.reg && Number(r.otCents) === e.ot && Number(r.dtCents) === e.dt && Number(r.grossCents) === e.gross, 'case ' + i + ' pay parts: ' + [r.regCents, r.otCents, r.dtCents, r.grossCents] + ' vs ' + [e.reg, e.ot, e.dt, e.gross] + ' ' + JSON.stringify(c));
  ok(Number(r.equivalents.weekly) === e.eq.weekly && Number(r.equivalents.monthly) === e.eq.monthly && Number(r.equivalents.annual) === e.eq.annual && (e.eq.daily === null ? r.equivalents.daily === null : Number(r.equivalents.daily) === e.eq.daily), 'case ' + i + ' equivalents');
  eq(r.adj.map((a) => Number(a.cents)), e.adj, 'case ' + i + ' adjustments'); ok(Number(r.dedCents) === e.ded && Number(r.addCents) === e.add && Number(r.netCents) === e.net, 'case ' + i + ' net');
  ok(r.totalMin === e.totalMin && (e.avg === null ? r.avgPerHourCents === null : Number(r.avgPerHourCents) === e.avg), 'case ' + i + ' hours and average');
}
for (const [i, d] of V.derive.entries()) { const r = T5.deriveRate({ amount: d.amount, per: d.per, hpw: d.hpw, wpy: d.wpy }); ok(r.ok && r.text === d.text && Number(r.r4) === d.r4, 'salary case ' + i + ': ' + JSON.stringify(d) + ' got ' + r.text); }
/* the built page */
const hp = path.join(__dirname, '..', 'calculators', 'pay-calculator-by-hours', 'index.html');
if (fs.existsSync(hp)) {
  const html = fs.readFileSync(hp, 'utf8'), txt = html.replace(/<script[\s\S]*?<\/script>/g, '');
  ok(/<title>[^<]{20,70}<\/title>/.test(html), 'title length'); const dsc = /name="description" content="([^"]*)"/.exec(html); ok(dsc && dsc[1].length >= 50 && dsc[1].length <= 175, 'description length'); ok((html.match(/<h1>/g) || []).length === 1, 'one h1');
  ['tc-period', 'tc-start', 'tc-rate', 'tc-cur', 'tc-reg', 'tc-ot', 'tc-dt', 'tc-mult', 'tc-dtmult', 'tc-daysw', 'tc-adj', 'tc-sal-amt', 'tc-sal-per', 'tc-sal-hpw', 'tc-sal-wpy', 'tc-sal-out', 'tc-msg', 'tc-out', 'tc-parts', 'tc-equiv', 'tc-adjout', 'tc-steps', 'tc-note2'].forEach((id) => ok(html.indexOf('id="' + id + '"') >= 0, 'element ' + id));
  ok(!/NaN|\[object|undefined/.test(txt), 'no undefined or NaN in the text'); ok(/aria-current="page">Mode 05 · Salary &amp; Pay/.test(html) && /href="\.\.\/overtime-calculator\/">Mode 04/.test(html), 'mode strip');
  ok(html.replace(/<script data-em>[\s\S]*?<\/script>/g, '').indexOf('localStorage') < 0 && html.replace(/<script data-em>[\s\S]*?<\/script>/g, '').indexOf('sessionStorage') < 0, 'nothing stored'); ok(/id="related"/.test(html) && /id="faq"/.test(html), 'related and faq'); ok(/23,000\.00/.test(txt) && /99,666\.67/.test(txt), 'spec example and monthly estimate on the page');
  ok(/not a payroll or tax calculator/i.test(txt), 'says it is not payroll or tax');
  ok(!/https?:\/\/(?!elecmetric\.com|www\.w3\.org|schema\.org)/.test(require('./approved_remote.js').stripApproved(txt).replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')), 'no outside hosts');
}
console.log('time card Mode 05: ' + n + ' checks'); if (fail) { console.log(fail + ' FAILED'); process.exit(1); }
