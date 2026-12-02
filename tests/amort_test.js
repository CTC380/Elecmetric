/* Tests for tools/amort_engine.js (Loan Amortization Calculator, Mode 01) against tests/amort_vectors.json (independent: gen_amort_vectors.py, Python Decimal at 60 digits)
   and the fixed cases from the CEO assessment (the Calculator.net example: 200,000 at 6 % for 15 years). Run: node tests/amort_test.js */
const A = require('../tools/amort_engine.js'), V = require('./amort_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const money = (c) => A.plain(BigInt(c)).replace(/,/g, '');
const call = (v) => A.solve({ amount: v.amount, rate: v.rate, years: v.years, months: v.months, start: v.start, monthlyExtra: v.mx, yearlyExtra: v.yx, yearlyMonth: v.ym, lumps: v.lumps.map((l) => ({ n: l[0], amount: l[1] })), balanceAt: '1' });
for (const v of V.solve) {
  const tag = '[' + [v.amount, v.rate + '%', v.years + 'y' + v.months + 'm', v.start, v.mx, v.yx, JSON.stringify(v.lumps)].join(' ') + ']', r = call(v);
  if (!r.ok) { bad(tag + ' rejected: ' + r.error); continue; }
  eq(money(r.emi), v.res.emi, 'instalment ' + tag); eq(money(r.totalInterest), v.res.interest, 'total interest ' + tag); eq(r.actual, v.res.instalments, 'instalments ' + tag);
  eq(Number(money(r.extraTotal)), Number(v.res.extra), 'extra principal ' + tag); eq(r.payoffDate, v.res.last, 'payoff date ' + tag); eq(money(r.finalInstalment), v.res.lastpay, 'final instalment ' + tag);
  for (const k of Object.keys(v.bal)) eq(money(r.rows[+k - 1].close), v.bal[k], 'balance after payment ' + k + ' ' + tag);
  eq(r.remaining, 0, 'ends at zero ' + tag); eq(r.verifyOk, true, 'checks ' + tag); eq(r.verify.every((x) => x[1] === true), true, 'every check passed ' + tag);
  eq(r.rows.every((x, i) => x.open - 0 === (i ? r.rows[i - 1].close : r.principal)), true, 'each opening balance is the previous close ' + tag);
  eq(r.rows.reduce((s, x) => s + x.principal + x.extra, 0), r.principal, 'principal parts sum to the loan ' + tag);
  eq(r.annual.reduce((s, a) => s + a.interest, 0), r.totalInterest, 'annual interest sums to total ' + tag); eq(r.annual.reduce((s, a) => s + a.principal + a.extra, 0), r.principal, 'annual principal sums to loan ' + tag);
  eq(r.rows.every((x) => x.extra >= 0 && x.close >= 0 && x.interest >= 0), true, 'no negative amounts ' + tag);
  eq(r.hasExtras ? r.monthsSaved >= 0 && r.interestSaved >= 0 : r.monthsSaved === 0 && r.interestSaved === 0, true, 'savings only with extras ' + tag);
  eq(r.totalPaid, r.principal + r.totalInterest, 'total paid ' + tag);
  eq(!/undefined|NaN|\[object|null/.test(JSON.stringify([r.steps, r.summary, r.sentence, r.verify, r.notes, r.warnings])), true, 'no undefined or NaN text ' + tag);
  eq(Array.isArray(r.steps) && r.steps.length >= 5 && r.steps.every((s) => typeof s === 'string' && s.length > 20), true, 'working ' + tag);
}
// CEO note benchmark: 200,000 at 6 % for 15 years, first month
{ const r = A.solve({ amount: '200,000', rate: '6', years: '15', months: '0', start: '2027-01-01' });
  eq(money(r.emi), '1687.71', 'benchmark instalment'); eq(money(r.rows[0].interest), '1000.00', 'benchmark first interest'); eq(money(r.rows[0].principal), '687.71', 'benchmark first principal'); eq(money(r.rows[0].close), '199312.29', 'benchmark first balance');
  eq(money(r.rows[1].interest), '996.56', 'benchmark second interest'); eq(money(r.rows[1].principal), '691.15', 'benchmark second principal'); eq(money(r.rows[1].close), '198621.14', 'benchmark second balance (the note shows 198,621.13: it uses the unrounded instalment)');
  eq(r.firstDate, '1 Feb 2027', 'first payment one month after the start'); eq(r.scheduledEnd, '1 Jan 2042', 'scheduled end'); }
// zero interest, one-month loan, payment number beyond the end
{ const r = A.solve({ amount: '1200', rate: '0', years: '1', months: '0', start: '2027-01-31' }); eq(money(r.emi), '100.00', 'zero interest instalment'); eq(r.totalInterest, 0, 'zero interest total'); eq(r.rows[0].date, '28 Feb 2027', 'month-end clipping'); eq(r.rows[1].date, '31 Mar 2027', 'anchor day returns after a short month'); eq(r.rows[2].date, '30 Apr 2027', 'clipped again in a 30-day month');
  const s = A.solve({ amount: '1200', rate: '0', years: '1', months: '0', start: '2027-01-31', balanceAt: '99' }); eq(s.sel.balance, 0, 'balance after the loan ends'); eq(s.sel.beyond, true, 'beyond flag'); }
V.bad.forEach((v) => { const r = A.solve(v); eq(r.ok, false, 'must refuse ' + JSON.stringify(v)); eq(typeof r.error === 'string' && r.error.length > 5, true, 'message ' + JSON.stringify(v)); });
V.empty.forEach((v) => { const r = A.solve(v); eq(r.ok === false && r.empty === true && typeof r.hint === 'string', true, 'blank flagged with a hint ' + JSON.stringify(v)); });
// warnings for an extra payment that is never used
{ const r = A.solve({ amount: '100000', rate: '9', years: '5', months: '0', start: '2027-01-01', lumps: [{ n: '70', amount: '50000' }, { n: '30', amount: '99999999' }, { n: '40', amount: '1000' }] }); eq(r.ok && r.warnings.length === 2 && r.actual === 30, true, 'two warnings for unused one-time payments, and a payoff capped at the balance'); }
console.log(fail ? fail + ' FAILED of ' + n : 'amort_test: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
