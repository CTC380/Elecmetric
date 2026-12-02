/* Tests for compare() in tools/amort_engine.js (Loan Amortization Calculator, Mode 05) against tests/amort_scen_vectors.json (independent: gen_amort_scen_vectors.py, Python Decimal),
   plus cross-checks with solve(), input validation, and the built page. Run: node tests/amort_scen_test.js */
const fs = require('fs'), path = require('path'), A = require('../tools/amort_engine.js'), V = require('./amort_scen_vectors.json');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 25) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + a + ', expected ' + b); };
const c2 = (x) => (x / 100).toFixed(2), same = (a, b, m) => eq(Number(a), Number(b), m), cents = (s) => Math.round(Number(s) * 100);
for (const v of V.scen) {
  const tag = '[' + v.amount + ' ' + v.start + ' bk' + v.bk + ' base' + v.base + ' x' + v.scen.length + ']';
  const o = A.compare({ amount: v.amount, start: v.start, balanceAt: String(v.bk), baseline: String(v.base), scenarios: v.scen.map((z) => ({ rate: z.inp.rate, years: String(z.inp.years), months: String(z.inp.months), monthlyExtra: String(z.inp.mx), yearlyExtra: String(z.inp.yx), lumpYear: z.inp.ly ? String(z.inp.ly) : '', lumpAmount: z.inp.ly ? String(z.inp.la) : '' })) });
  if (!o.ok) { bad(tag + ' rejected: ' + o.error); continue; }
  eq(o.verifyOk, true, 'self-checks agree ' + tag + ' ' + JSON.stringify(o.verify.filter((x) => !x[1])));
  v.scen.forEach((e, i) => { const g = o.scenarios[i], t = tag + ' scenario ' + g.name;
    same(c2(g.emi), e.emi, 'instalment ' + t); eq(g.actual, e.n, 'number of payments ' + t); same(c2(g.totalInterest), e.interest, 'total interest ' + t); same(c2(g.totalPaid), e.total, 'total repayment ' + t); same(c2(g.extraTotal), e.extra, 'extra principal ' + t);
    eq(g.payoffDate, e.payoff, 'payoff date ' + t); same(c2(g.balance), e.bal, 'balance after payment ' + v.bk + ' ' + t); eq(g.interestVsBase, cents(v.scen[v.base].interest) - cents(e.interest), 'interest savings vs baseline ' + t); eq(g.monthsVsBase, e.vsMonths, 'payments saved vs baseline ' + t);
    eq(o.series[i].balance.length, o.years + 1, 'balance series length ' + t); e.balYear.forEach((b, k) => same(c2(o.series[i].balance[k + 1]), b, 'year-end balance ' + (k + 1) + ' ' + t)); e.intYear.forEach((b, k) => same(c2(o.series[i].interest[k]), b, 'interest in year ' + (k + 1) + ' ' + t));
    for (let k = e.balYear.length; k < o.years; k++) eq(o.series[i].balance[k + 1], 0, 'zero balance after the loan ends ' + t); });
  eq(JSON.stringify(o.best.interest), JSON.stringify(v.best.interest), 'lowest interest ' + tag); eq(JSON.stringify(o.best.duration), JSON.stringify(v.best.duration), 'shortest duration ' + tag); eq(JSON.stringify(o.best.instalment), JSON.stringify(v.best.instalment), 'lowest instalment ' + tag);
  // each scenario equals Mode 01 solve() on the same inputs
  v.scen.forEach((e, i) => { const z = e.inp, s = A.solve({ amount: v.amount, rate: z.rate, years: String(z.years), months: String(z.months), start: v.start, monthlyExtra: String(z.mx), yearlyExtra: String(z.yx), yearlyMonth: '', lumps: z.ly ? [{ n: String((z.ly - 1) * 12 + 1), amount: String(z.la) }] : [], balanceAt: String(v.bk) }); const g = o.scenarios[i];
    eq(s.totalInterest, g.totalInterest, 'equals solve() interest ' + tag + i); eq(s.actual, g.actual, 'equals solve() payments ' + tag + i); eq(s.emi, g.emi, 'equals solve() instalment ' + tag + i); });
}
// validation
{ const sc = [{ rate: '8.5', years: '20', months: '0' }, { rate: '8.5', years: '15', months: '0', monthlyExtra: '1000' }], t = (x, y) => A.compare(Object.assign({ amount: '1000000', start: '2027-01-01', scenarios: sc }, x), y);
  eq(t({}).ok, true, 'valid'); eq(t({ scenarios: [sc[0]] }).ok, false, 'one scenario is not a comparison'); eq(t({ scenarios: [sc[0], sc[0], sc[0], sc[0], sc[0], sc[0], sc[0]] }).ok, false, 'more than six scenarios'); eq(t({ scenarios: [sc[0], sc[0], sc[0], sc[0], sc[0], sc[0]] }).ok, true, 'six scenarios');
  const e1 = t({ scenarios: [sc[0], { rate: 'x', years: '5', months: '0' }] }); eq(e1.ok === false && e1.scenario === 1 && /^Scenario B:/.test(e1.error), true, 'a bad rate names the scenario'); const e2 = t({ amount: '' }); eq(!e2.ok && e2.scenario === undefined && !/^Scenario/.test(e2.error), true, 'a loan-amount error is not blamed on a scenario');
  eq(t({ balanceAt: '9999' }).balance, true, 'a bad balance payment number is flagged as such'); eq(t({ scenarios: [sc[0], { rate: '8', years: '10', months: '0', lumpYear: '0', lumpAmount: '5' }] }).scenario, 1, 'one-time payment year 0 is refused');
  eq(t({ scenarios: [sc[0], { rate: '8', years: '10', months: '0', lumpYear: '2', lumpAmount: '' }] }).ok, false, 'a one-time payment needs an amount'); eq(t({ baseline: '1' }).baselineName, 'B', 'baseline B'); eq(t({ baseline: '9' }).baselineName, 'A', 'an out-of-range baseline falls back to A');
  const b = t({ baseline: '1' }); eq(b.scenarios[1].interestVsBase, 0, 'the baseline saves nothing against itself'); eq(b.scenarios[0].interestVsBase < 0, true, 'a scenario costing more than the baseline shows a negative saving');
  const same2 = A.compare({ amount: '1000000', start: '2027-01-01', scenarios: [sc[0], sc[0]] }); eq(JSON.stringify(same2.best.interest), '[0,1]', 'identical scenarios tie for best'); }
// built page
const pf = path.join(__dirname, '../calculators/loan-scenario-comparison/index.html');
if (fs.existsSync(pf)) {
  const html = fs.readFileSync(pf, 'utf8'), text = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
  eq(/<title>[^<]{20,80}<\/title>/.test(html), true, 'title'); eq((html.match(/<h1[ >]/g) || []).length, 1, 'one h1'); eq(/undefined|NaN|\[object/.test(text), false, 'no undefined or NaN text on the page');
  eq(/aria-current="page"[^>]*>Mode 05/.test(html), true, 'Mode 05 marked current'); eq(/class="chip soon"/.test(html), false, 'Mode 06 is plain text, not a link'); const ids = html.match(/ id="[^"]+"/g) || []; eq(ids.length, new Set(ids).size, 'ids are unique');
  const desc = /name="description" content="([^"]*)"/.exec(html); eq(desc && desc[1].length <= 160, true, 'description fits a search result');
}
console.log(fail ? fail + ' FAILED of ' + n : 'amort_scen_test: all ' + n + ' checks passed'); process.exit(fail ? 1 : 0);
