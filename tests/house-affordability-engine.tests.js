const E = require('./house-affordability-engine.js');
let pass = 0, fail = 0;
function t(name, cond, extra) { if (cond) pass++; else { fail++; console.log('FAIL', name, extra === undefined ? '' : extra); } }
const near = (a, b, tol) => Math.abs(a - b) <= (tol === undefined ? 1 : tol);
const base = { employment: 'salaried', incomeBasis: 'takehome', incomePeriod: 'month', income: '150000', coIncome: '', addIncome: '', addCounted: '100',
  car: '', personal: '', education: '', card: '', otherLoan: '', fixedCommit: '', expenses: '',
  dpMode: 'amount', dp: '1500000', rate: '8.5', years: '20', ltv: '100', pmi: '',
  tax: '', taxUnit: 'year', ins: '', insUnit: 'year', mnt: '', mntUnit: 'month', upPct: '', upFix: '',
  method: 'ratio', front: '', back: '50', count: 'emi', budget: '' };
const mk = o => Object.assign({}, base, o);

// 1 closed form: no extras, no LTV bind. H = 0.5*150000 = 75000. P = A + H/a
let r = E.calculate(mk({}));
const a = E.factor(8.5, 20);
t('ok', r.ok, r.errors);
t('closed form price', near(r.price, 1500000 + 75000 / a, 2), [r.price, 1500000 + 75000 / a]);
t('emi equals H', near(r.emi, 75000, 0.01), r.emi);
t('loan+dp=price', near(r.loan + r.dp, r.price, 1e-6));
t('within limit flag', r.check.withinLimit && r.check.ltvOk);

// 2 zero interest
r = E.calculate(mk({ rate: '0' }));
t('zero interest', near(r.price, 1500000 + 75000 * 240, 2), r.price);
t('zero interest total interest 0', near(r.totalInterest, 0, 1e-3), r.totalInterest);

// 3 high income vs low income
const hi = E.calculate(mk({ income: '300000' })), lo = E.calculate(mk({ income: '60000' }));
const bs = E.calculate(mk({})); t('high income > base > low', hi.price > bs.price && bs.price > lo.price);

// 4 existing EMI exceeds limit
r = E.calculate(mk({ car: '80000' }));
t('EMI beyond limit -> none', r.ok && r.none && r.price === undefined && r.reasonKind === 'debt', r);
r = E.calculate(mk({ car: '75000' }));
t('EMI equal to limit -> none', r.none === true);

// 5 interest rate up -> price down; tenure up -> EMI limit same, price up
const r9 = E.calculate(mk({ rate: '9.5' })), r8 = E.calculate(mk({ rate: '8.5' }));
t('higher rate lower price', r9.price < r8.price);
const t30 = E.calculate(mk({ years: '30' }));
t('longer tenure higher price', t30.price > r8.price && t30.totalInterest > r8.totalInterest);

// 6 zero down payment with LTV 100 and LTV 90
r = E.calculate(mk({ dp: '0' }));
t('zero dp ltv100', near(r.price, 75000 / a, 2) && near(r.ltv, 100, 1e-6), [r.price, r.ltv]);
r = E.calculate(mk({ dp: '0', ltv: '90' }));
t('zero dp ltv90 -> 0 price', r.ok && r.price === 0 && r.binding.indexOf('ltv') >= 0, [r.price, r.binding]);

// 7 LTV cap binds: DP 1.5M, ltv 90 => P <= 15M
r = E.calculate(mk({ ltv: '90', income: '1000000' }));
t('ltv cap price', near(r.price, 15000000, 2) && r.binding.indexOf('ltv') >= 0, [r.price, r.binding]);
t('ltv value', r.ltv <= 90 + 1e-6);

// 8 100% down percent mode: no loan, unbounded
r = E.calculate(mk({ dpMode: 'percent', dp: '100' }));
t('100 pct dp no loan', r.ok && r.loan === 0 && r.emi === 0 && r.unbounded === true, [r.loan, r.unbounded]);
// 100% down + property tax % bounds price
r = E.calculate(mk({ dpMode: 'percent', dp: '100', tax: '1', taxUnit: 'pctyear', count: 'all' }));
t('100 pct dp bounded by pct tax', !r.unbounded && near(r.price, 75000 * 12 * 100 / 1, 5), r.price);

// 9 percent mode closed form: P*(1-d)*a + P*(t/1200) = H
r = E.calculate(mk({ dpMode: 'percent', dp: '20', tax: '1', taxUnit: 'pctyear', ins: '24000', insUnit: 'year', mnt: '3000', mntUnit: 'month', count: 'all', ltv: '90' }));
const H = 75000, d = 0.2, tPct = 1 / 1200, fixed = 2000 + 3000;
const Pexp = (H - fixed) / ((1 - d) * a + tPct);
t('percent closed form with extras', near(r.price, Pexp, 2), [r.price, Pexp]);
t('housing within H', r.housing <= H + 1e-6, r.housing);
t('dp pct 20', near(r.dpPct, 20, 1e-6));

// 10 higher maintenance reduces price
const m0 = E.calculate(mk({ count: 'all' })), m1 = E.calculate(mk({ count: 'all', mnt: '10000', mntUnit: 'month' }));
t('maintenance reduces price', m1.price < m0.price);
// maintenance not counted when EMI-only
const m2 = E.calculate(mk({ count: 'emi', mnt: '10000', mntUnit: 'month' }));
t('emi-only ignores maintenance in limit', near(m2.price, m0.price, 2) && m2.housing > m2.emi);

// 11 no property tax -> zero tax
t('no tax zero', m0.tax === 0 && m0.ins === 0);

// 12 fixed budget respected
r = E.calculate(mk({ method: 'budget', budget: '50000', count: 'all', ins: '12000', mnt: '5000', mntUnit: 'month' }));
t('budget cap respected', r.ok && r.housing <= 50000 + 1e-6 && r.housing > 49000, r.housing);
t('budget emi < budget', r.emi < 50000);

// 13 front-end binding (conventional 28/36)
r = E.calculate(mk({ income: '10000', dp: '20000', front: '28', back: '36', count: 'all', car: '500', ltv: '97' }));
t('front end binds', near(r.limit, 2800, 1e-6) && r.housing <= 2800 + 1e-6, [r.limit, r.housing]);
r = E.calculate(mk({ income: '10000', dp: '20000', front: '28', back: '36', count: 'all', car: '1500' }));
t('back end binds', near(r.limit, 2100, 1e-6), r.limit);

// 14 co-applicant and additional income, annual
r = E.calculate(mk({ income: '1200000', incomePeriod: 'annual', coIncome: '600000', addIncome: '240000', addCounted: '50' }));
t('income combine', near(r.income.total, 100000 + 50000 + 10000, 1e-6), r.income.total);

// 15 validation
t('negative income', !E.calculate(mk({ income: '-5' })).ok);
t('zero income', !E.calculate(mk({ income: '0' })).ok);
t('missing income', !E.calculate(mk({ income: '' })).ok);
t('missing rate', !E.calculate(mk({ rate: '' })).ok);
t('bad tenure', !E.calculate(mk({ years: '0' })).ok && !E.calculate(mk({ years: '41' })).ok);
t('negative dp', !E.calculate(mk({ dp: '-1' })).ok);
t('missing back', !E.calculate(mk({ back: '' })).ok);
t('missing budget', !E.calculate(mk({ method: 'budget', budget: '' })).ok);
t('comma input', E.calculate(mk({ income: '1,50,000', dp: '15,00,000' })).ok);

// 16 total cash mode: cash covers dp + upfront. C=2,000,000, upfront 7% => DP = C - 0.07 P
r = E.calculate(mk({ dpMode: 'totalcash', dp: '2000000', upPct: '7', ltv: '100' }));
t('total cash covers all', near(r.cashRequired, 2000000, 2) || r.cashRequired <= 2000000 + 2, r.cashRequired);
t('total cash price identity', near(r.dp, 2000000 - 0.07 * r.price, 3), [r.dp, 2000000 - 0.07 * r.price]);
// cash limit binds when income huge
r = E.calculate(mk({ dpMode: 'totalcash', dp: '2000000', upPct: '7', ltv: '100', income: '5000000' }));
t('cash binding', r.binding.indexOf('cash') >= 0 || r.binding.indexOf('ltv') >= 0, r.binding);

// 17 PMI applies below 20% down
r = E.calculate(mk({ dpMode: 'percent', dp: '10', pmi: '1', count: 'all', ltv: '95' }));
t('pmi on', r.pmi > 0);
r = E.calculate(mk({ dpMode: 'percent', dp: '25', pmi: '1', count: 'all', ltv: '95' }));
t('pmi off', r.pmi === 0);

// 18 fixed costs exceed limit
r = E.calculate(mk({ mnt: '80000', mntUnit: 'month', count: 'all' }));
t('fixed costs exceed', r.ok && r.none && r.reasonKind === 'costs', r.reasonKind);

// 19 percent dp below LTV minimum warns & adjusts
r = E.calculate(mk({ dpMode: 'percent', dp: '5', ltv: '90' }));
t('dp pct adjusted', near(r.dpPct, 10, 1e-6) && r.warnings.length > 0);

// 20 monotonic in rate across grid + invariant across random inputs
let ok = true, bad = null;
for (let i = 0; i < 400; i++) {
  const o = mk({ income: String(20000 + Math.floor(Math.random() * 400000)), dp: String(Math.floor(Math.random() * 5e6)),
    rate: String((Math.random() * 14).toFixed(2)), years: String(5 + Math.floor(Math.random() * 30)),
    ltv: String(60 + Math.floor(Math.random() * 41)), car: String(Math.floor(Math.random() * 15000)),
    tax: String((Math.random() * 1.5).toFixed(2)), taxUnit: 'pctyear', ins: String(Math.floor(Math.random() * 40000)),
    mnt: String(Math.floor(Math.random() * 8000)), mntUnit: 'month', count: Math.random() < .5 ? 'all' : 'emi',
    pmi: Math.random() < .3 ? '0.5' : '', method: Math.random() < .3 ? 'budget' : 'ratio', budget: String(20000 + Math.floor(Math.random() * 100000)),
    dpMode: ['amount', 'percent', 'totalcash'][Math.floor(Math.random() * 3)], upPct: String((Math.random() * 8).toFixed(1)) });
  if (o.dpMode === 'percent') o.dp = String(Math.floor(Math.random() * 60));
  const q = E.calculate(o);
  if (!q.ok) { ok = false; bad = q.errors; break; }
  if (q.none || q.unbounded) continue;
  if (!(q.check.withinLimit && q.check.ltvOk)) { ok = false; bad = ['limit', o, q.counted, q.limit]; break; }
  // one more unit of price must break a constraint (maximality), except when floor
  const e2 = E.evalAt(q.price + 1000, q.model);
  const stillOk = e2.counted <= q.limit + 1e-7 && e2.L <= q.ltvCap / 100 * (q.price + 1000) + 1e-6 && (q.model.dpMode !== 'totalcash' || e2.dpRaw >= -1e-6);
  if (stillOk) { ok = false; bad = ['not maximal', o, q.price]; break; }
}
t('random invariants', ok, bad);

// budget mode without income
r = E.calculate(mk({ method: 'budget', income: '', budget: '50000', count: 'all', ins: '12000', mnt: '5000', mntUnit: 'month' }));
t('budget no income ok', r.ok && r.housing <= 50000 + 1e-6 && r.housing > 49000 && r.warnings.length === 0, r.errors || r.warnings);
t('budget separate costs', E.calculate(mk({ method: 'budget', income: '', budget: '50000', count: 'emi', mnt: '5000', mntUnit: 'month' })).emi > 49000);
t('ratio still needs income', !E.calculate(mk({ income: '' })).ok);
// ---- Mode 04 purchase cost
const pcBase = { priceMode: 'enter', price: '8000000', dpMode: 'percent', dp: '20', rate: '8.5', years: '20', ltv: '90', cash: '', emiCap: '', lines: [] };
const L = (key, value, unit, financed) => ({ key, label: key, value: String(value), unit, financed: !!financed });
let q = E.purchaseCost(Object.assign({}, pcBase, { lines: [L('stamp', 5, 'pctprice'), L('reg', 1, 'pctprice'), L('legal', 25000, 'fixed'), L('proc', 0.5, 'pctloan', true), L('int', 500000, 'fixed')] }));
t('pc ok', q.ok, q.errors);
t('pc dp', near(q.dp, 1600000, 1e-6));
t('pc financed proc 0.5% of base loan', near(q.financed, 0.005 * 6400000, 1e-6), q.financed);
t('pc loan = base+financed', near(q.loan, 6400000 + 32000, 1e-6));
t('pc cash = dp + non financed', near(q.cashRequired, 1600000 + 400000 + 80000 + 25000 + 500000, 1e-6), q.cashRequired);
t('pc total costs', near(q.totalCosts, 400000 + 80000 + 25000 + 32000 + 500000, 1e-6));
t('pc commitment', near(q.commitment, 8000000 + q.totalCosts, 1e-6));
t('pc emi', near(q.emi, q.loan * E.factor(8.5, 20), 1e-6));
t('pc identity', q.check.consistent);
// find mode closed form: cash C, dp 20%, stamp 5% => P = C/0.25
q = E.purchaseCost(Object.assign({}, pcBase, { priceMode: 'find', price: '', cash: '2000000', lines: [L('stamp', 5, 'pctprice')] }));
t('pc find closed form', near(q.price, 8000000, 2) && q.cashRequired <= 2000000 + 1e-6, [q.price, q.cashRequired]);
t('pc find binding cash', q.binding.indexOf('cash') >= 0, q.binding);
// with a fixed cost F: P = (C-F)/(d+u)
q = E.purchaseCost(Object.assign({}, pcBase, { priceMode: 'find', price: '', cash: '2000000', lines: [L('stamp', 5, 'pctprice'), L('legal', 100000, 'fixed')] }));
t('pc find with fixed', near(q.price, (2000000 - 100000) / 0.25, 2), q.price);
// financed pct-of-price cost does not use cash
q = E.purchaseCost(Object.assign({}, pcBase, { priceMode: 'find', price: '', cash: '2000000', lines: [L('stamp', 5, 'pctprice', true)] }));
t('pc financed stamp raises price', near(q.price, 10000000, 2), q.price);
// emi cap binds
q = E.purchaseCost(Object.assign({}, pcBase, { priceMode: 'find', price: '', cash: '90000000', emiCap: '50000' }));
t('pc emi cap binds', q.binding.indexOf('emi') >= 0 && q.emi <= 50000 + 1e-6, [q.binding, q.emi]);
// cash below fixed costs -> none
q = E.purchaseCost(Object.assign({}, pcBase, { priceMode: 'find', price: '', cash: '10000', lines: [L('legal', 50000, 'fixed')] }));
t('pc none', q.ok && q.none === true);
// validation
t('pc missing price', !E.purchaseCost(Object.assign({}, pcBase, { price: '' })).ok);
t('pc negative cost', !E.purchaseCost(Object.assign({}, pcBase, { lines: [L('x', -1, 'fixed')] })).ok);
t('pc find needs cash', !E.purchaseCost(Object.assign({}, pcBase, { priceMode: 'find', cash: '' })).ok);
t('pc 100 pct dp', E.purchaseCost(Object.assign({}, pcBase, { dp: '100', ltv: '100' })).loan === 0);
// shortfall
q = E.purchaseCost(Object.assign({}, pcBase, { cash: '1000000', lines: [L('stamp', 5, 'pctprice')] }));
t('pc shortfall', near(q.cashGap, 1000000 - 2000000, 1e-6) && q.warnings.length > 0);
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
