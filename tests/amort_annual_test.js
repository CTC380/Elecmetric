/* Tests for annualBy / toAnnualCsv in tools/amort_engine.js (Loan Amortization Calculator, Mode 03) and for the built page calculators/annual-amortization-schedule/index.html.
   Totals are compared with tests/amort_vectors.json (independent: gen_amort_vectors.py, Python Decimal). Run: node tests/amort_annual_test.js */
const fs = require('fs'), path = require('path'), A = require('../tools/amort_engine.js'), V = require('./amort_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const call = (v) => A.solve({ amount: v.amount, rate: v.rate, years: v.years, months: v.months, start: v.start, monthlyExtra: v.mx, yearlyExtra: v.yx, yearlyMonth: v.ym, lumps: v.lumps.map((l) => ({ n: l[0], amount: l[1] })), balanceAt: '1' });
const cents = (s) => BigInt(s.replace('.', ''));
for (const v of V.solve) {
  const tag = '[' + [v.amount, v.rate + '%', v.years + 'y' + v.months + 'm', v.start, v.mx, v.yx, JSON.stringify(v.lumps)].join(' ') + ']', r = call(v); if (!r.ok) { bad(tag + ' rejected'); continue; }
  const rows = r.rows, loanAmt = BigInt(Math.round(Number(v.amount.replace(/,/g, '')) * 100));
  for (const b of ['loan', 'cal', 'fy']) {
    const g = A.annualBy(rows, b), t = tag + ' ' + b; let mths = 0, pri = 0n, ext = 0n, int = 0n, paid = 0n;
    g.forEach((a, i) => { mths += a.months; pri += BigInt(a.principal); ext += BigInt(a.extra); int += BigInt(a.interest); paid += BigInt(a.paid);
      eq(a.open, i ? g[i - 1].close : r.principal, 'opening = previous closing ' + t + ' ' + i); eq(a.open - a.principal - a.extra, a.close, 'open - principal - extra = close ' + t + ' ' + i);
      eq(a.last - a.first + 1, a.months, 'payment numbers contiguous ' + t + ' ' + i); eq(a.first, i ? g[i - 1].last + 1 : 1, 'periods follow each other ' + t + ' ' + i); eq(a.months >= 1 && a.months <= 12, true, 'at most 12 payments in a period ' + t + ' ' + i);
      eq(a.reduced, a.principal + a.extra, 'reduced ' + t); eq(a.paid, a.regular + a.extra, 'paid ' + t); });
    eq(mths, rows.length, 'all payments counted once ' + t); eq(int, cents(v.res.interest), 'annual interest = independent total interest ' + t); eq(pri + ext, loanAmt, 'annual principal + extra = loan ' + t);
    eq(ext, BigInt(Math.round(Number(v.res.extra) * 100)), 'annual extra = independent extra ' + t); eq(paid, loanAmt + int, 'annual paid = loan + interest ' + t);
    eq(g[g.length - 1].close, 0, 'ends at zero ' + t); eq(g[g.length - 1].cumInterest, r.totalInterest, 'last cumulative interest ' + t); eq(g[g.length - 1].cumPrincipal, r.principal, 'last cumulative principal ' + t);
    const lines = A.toAnnualCsv(g, true).split('\r\n'); eq(lines.length, g.length + 3, 'csv lines ' + t); eq(lines[1].split(',').length, 12, 'csv columns ' + t);
    let ci = 0n; lines.slice(1, -2).forEach((l) => { ci += cents(l.split(',')[7]); }); eq(ci, int, 'csv interest column adds up ' + t); eq(cents(lines[lines.length - 2].split(',')[7]), int, 'csv totals interest ' + t);
  }
  eq(A.annualBy(rows, 'loan').length, Math.ceil(rows.length / 12), 'loan years = ceil(payments / 12) ' + tag);
  const loan = A.annualBy(rows, 'loan'); loan.forEach((a, i) => { if (i < loan.length - 1) eq(a.months, 12, 'full loan years hold 12 payments ' + tag); });
  const ann = A.annualBy(rows, 'loan'), eng = r.annual; eq(ann.length, eng.length, 'matches the engine annual() length ' + tag); ann.forEach((a, i) => { eq(a.interest, eng[i].interest, 'matches annual() interest ' + tag); eq(a.close, eng[i].close, 'matches annual() close ' + tag); });
}
// calendar and financial-year boundaries
{ const r = A.solve({ amount: '1000000', rate: '9', years: '5', months: '0', start: '2027-01-15' }), rows = r.rows;
  const fy = A.annualBy(rows, 'fy'), cal = A.annualBy(rows, 'cal');
  eq(rows[0].date, '15 Feb 2027', 'first payment'); eq(fy[0].label, 'FY 2026–27', 'first financial year'); eq(fy[0].months, 2, 'Feb and Mar 2027 fall in FY 2026–27'); eq(fy[1].label, 'FY 2027–28', 'second financial year'); eq(fy[1].months, 12, 'a full financial year');
  eq(cal[0].label, '2027', 'first calendar year'); eq(cal[0].months, 11, 'Feb to Dec 2027'); eq(cal[1].months, 12, 'full calendar year'); eq(rows.filter((x) => x.m === 4 && x.y === 2027).length, 1, 'April 2027 is in FY 2027–28');
  const aprFirst = A.annualBy(A.solve({ amount: '1000000', rate: '9', years: '2', months: '0', start: '2027-03-01' }).rows, 'fy'); eq(aprFirst[0].label, 'FY 2027–28', 'a loan whose first payment is 1 April starts a financial year'); eq(aprFirst[0].months, 12, 'and fills it'); eq(aprFirst.length, 2, 'two financial years'); }
// century-style label and one-payment loan
{ const r = A.solve({ amount: '5000', rate: '12', years: '0', months: '1', start: '2099-06-10' }); const g = A.annualBy(r.rows, 'fy'); eq(g.length, 1, 'one-payment loan'); eq(g[0].label, 'FY 2099–00', 'financial-year label wraps the century'); eq(g[0].close, 0, 'one-payment loan closes at zero'); eq(A.annualBy([], 'loan').length, 0, 'no rows, no periods'); }
// built page
const html = fs.readFileSync(path.join(__dirname, '../calculators/annual-amortization-schedule/index.html'), 'utf8'), text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
eq(/<title>[^<]{20,80}<\/title>/.test(html), true, 'title'); eq((html.match(/<h1[ >]/g) || []).length, 1, 'one h1'); eq(/undefined|NaN|\[object/.test(text), false, 'no undefined or NaN text on the page');
eq(/aria-current="page"[^>]*>Mode 03/.test(html), true, 'Mode 03 marked current'); eq(/href="\.\.\/monthly-amortization-schedule\/"/.test(html), true, 'link to Mode 02'); eq(/class="chip soon"/.test(html), false, 'later modes are plain text, not links');
const ids = html.match(/ id="[^"]+"/g) || []; eq(ids.length, new Set(ids).size, 'ids are unique'); eq(/\$11,769\.24/.test(text) && /\$191,516\.72/.test(text), true, 'benchmark year 1 interest and closing balance on the page (the CEO note shows 11,769.23 and 191,516.67 from an unrounded instalment)');
const desc = /name="description" content="([^"]*)"/.exec(html); eq(desc && desc[1].length <= 160, true, 'description fits a search result');
console.log(fail ? fail + ' FAILED of ' + n : 'amort_annual_test: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
