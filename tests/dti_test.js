/* Debt-to-Income Calculator, Mode 01 (Universal DTI): engine tests.
   Covers every case in the CEO note's "Independent calculation test cases" table that the engine itself decides, plus rounding and exactness.
   Run: node tests/dti_test.js */
'use strict';
var E = require('../tools/dti_engine.js'), pass = 0, fail = 0;
function t(name, ok, extra) { if (ok) pass++; else { fail++; console.log('FAIL: ' + name + (extra ? ' -> ' + extra : '')); } }
function inc(id, amount, o) { o = o || {}; return { id: id, label: id, amount: amount, freq: o.freq || 'monthly', basis: o.basis || 'gross', kind: o.kind || 'recurring', include: o.include !== false }; }
function debt(id, amount, group, o) { o = o || {}; return { id: id, label: id, group: group || 'other', amount: amount, freq: o.freq || 'monthly', include: o.include !== false }; }
function run(incomes, debts, extra) { var i = Object.assign({ incomes: incomes, debts: debts, irregular: 'include', bench: 'none' }, extra || {}); return { i: i, r: E.compute(i) }; }
function pct(r) { return E.fmtPct(r.backH); }

// 1. Calculator.net example: income 1,000, debts 480 -> 48 %
var a = run([inc('salary', '1000')], [debt('car', '480')]);
t('1000 / 480 = 48 %', a.r.ok && pct(a.r) === '48.00', pct(a.r));
// 2. INR: 1,00,000 income, 25,000 debts -> 25 %
a = run([inc('salary', '1,00,000')], [debt('car', '25,000')]);
t('1,00,000 / 25,000 = 25 %', pct(a.r) === '25.00');
// 3. Housing 25,000 + other 15,000, income 1 lakh -> back 40 %, front 25 %
a = run([inc('salary', '100000')], [debt('mortgage', '25000', 'housing'), debt('ccard', '15000')]);
t('back-end 40 %', pct(a.r) === '40.00'); t('front-end 25 %', E.fmtPct(a.r.frontH) === '25.00');
// 4. No qualifying debts -> 0 %
a = run([inc('salary', '50000')], []);
t('no debts = 0 %', pct(a.r) === '0.00' && a.r.warnings.some(function (w) { return /0 %/.test(w); }));
// 5. Zero gross income -> cannot calculate, no division error
a = run([inc('salary', '0')], [debt('car', '1000')]);
t('zero income cannot calculate', a.r.ok && !!a.r.cannot && a.r.backH === undefined);
a = run([], []); t('nothing entered cannot calculate', a.r.ok && !!a.r.cannot);
// 6. Weekly income: 1,000 a week -> 52,000 a year, monthly 4,333.33 (kept exact internally)
a = run([inc('salary', '1000', { freq: 'weekly' })], [debt('car', '1000')]);
t('weekly annual exact', a.r.incAnnualC === 5200000n, String(a.r.incAnnualC));
t('weekly monthly 4,333.33', a.r.incMonthC === 433333n, String(a.r.incMonthC));
t('weekly DTI 23.08 %', pct(a.r) === '23.08', pct(a.r));
// biweekly, twice monthly, quarterly, half-yearly
a = run([inc('salary', '1000', { freq: 'biweekly' })], []); t('biweekly annual 26,000', a.r.incAnnualC === 2600000n);
a = run([inc('salary', '1000', { freq: 'semimonthly' })], []); t('twice monthly = 2,000 / month', a.r.incMonthC === 200000n);
a = run([inc('salary', '3000', { freq: 'quarterly' })], []); t('quarterly 3,000 = 1,000 / month', a.r.incMonthC === 100000n);
a = run([inc('salary', '6000', { freq: 'halfyearly' })], []); t('half-yearly 6,000 = 1,000 / month', a.r.incMonthC === 100000n);
// 7. Annual liabilities
a = run([inc('salary', '5000')], [debt('ptax', '12000', 'housing', { freq: 'annual' })]);
t('annual 12,000 = 1,000 / month', a.r.debtMonthC === 100000n && a.r.houseMonthC === 100000n);
t('annual liability DTI 20 %', pct(a.r) === '20.00');
// 8. Net income differs from gross: kept out of the gross ratio, with a warning
a = run([inc('salary', '4000'), inc('pension', '2000', { basis: 'net' })], [debt('car', '1000')]);
t('after-tax row excluded', a.r.incU === 400000n * 12n && a.r.netU > 0n);
t('after-tax warning', a.r.warnings.some(function (w) { return /after-tax/.test(w); }));
a = run([inc('pension', '2000', { basis: 'net' })], [debt('car', '1000')]);
t('only after-tax income cannot calculate', !!a.r.cannot);
// 9. Credit card: the payment, not the balance, is the obligation (engine only ever sees the payment)
a = run([inc('salary', '10000')], [debt('ccard', '300')]);
t('card payment only', pct(a.r) === '3.00');
// 10. Duplicate obligation warning
a = run([inc('salary', '10000')], [debt('rent', '1000', 'housing'), debt('mortgage', '2000', 'housing')]);
t('rent + mortgage double-count warning', a.r.warnings.some(function (w) { return /twice/.test(w); }));
a = run([inc('salary', '10000')], [debt('rent', '1000', 'housing'), debt('mortgage', '2000', 'housing', { include: false })]);
t('unchecking removes the warning', !a.r.warnings.some(function (w) { return /twice/.test(w); }));
// 11. Negative income / negative debt -> validation errors
a = run([inc('salary', '-5000')], []); t('negative income is an error', !a.r.ok && /negative/.test(a.r.errors[0].msg));
a = run([inc('salary', '5000')], [debt('car', '-1')]); t('negative debt is an error', !a.r.ok && a.r.errors[0].id === 'car');
a = run([inc('salary', 'abc')], []); t('text is an error', !a.r.ok);
a = run([inc('salary', '10.123')], []); t('three decimals is an error', !a.r.ok);
// 12. Irregular income excluded
a = run([inc('salary', '8000'), inc('capgains', '24000', { freq: 'annual', kind: 'irregular' })], [debt('car', '1000')]);
t('irregular included: 10,000 income', a.r.incMonthC === 1000000n, String(a.r.incMonthC));
t('ratio without irregular shown (12.50 %)', E.fmtPct(a.r.backNoIrrH) === '12.50', E.fmtPct(a.r.backNoIrrH));
a = run([inc('salary', '8000'), inc('capgains', '24000', { freq: 'annual', kind: 'irregular' })], [debt('car', '1000')], { irregular: 'exclude' });
t('irregular excluded: 8,000 income, 12.50 %', a.r.incMonthC === 800000n && pct(a.r) === '12.50');
// 13. CEO interface example: 1,10,000 income; housing 25,000; car 8,000; personal 5,000; card 2,000
a = run([inc('salary', '1,10,000')], [debt('mortgage', '25,000', 'housing'), debt('car', '8,000'), debt('personal', '5,000'), debt('ccard', '2,000')]);
t('example back-end 36.36 %', pct(a.r) === '36.36'); t('example front-end 22.73 %', E.fmtPct(a.r.frontH) === '22.73');
t('example obligations 40,000', a.r.debtMonthC === 4000000n);
// 14. Unchecked row is listed but not counted; "all listed" ratio shown
a = run([inc('salary', '10000')], [debt('car', '1000'), debt('personal', '1000', 'other', { include: false })]);
t('unchecked not counted', pct(a.r) === '10.00' && E.fmtPct(a.r.allH) === '20.00');
// 15. Benchmarks: exact comparison at the boundary
a = run([inc('salary', '10000')], [debt('car', '3600')], { bench: 'conv' });
t('exactly 36 % is within', a.r.cmpBack.within && a.r.cmpBack.headroomMonthC === 0n);
a = run([inc('salary', '10000')], [debt('car', '3600.01')], { bench: 'conv' });
t('36.0001 % is above', !a.r.cmpBack.within && a.r.cmpBack.headroomMonthC === -1n, String(a.r.cmpBack.headroomMonthC));
a = run([inc('salary', '100000')], [debt('car', '25000')], { bench: 'fha' });
t('FHA headroom 18,000 / month', a.r.cmpBack.within && a.r.cmpBack.headroomMonthC === 1800000n);
t('FHA headroom annual 216,000', a.r.cmpBack.headroomAnnualC === 21600000n);
a = run([inc('salary', '100000')], [debt('car', '25000')], { bench: 'custom', benchBack: '30', benchFront: '' });
t('custom back limit 30 %: headroom 5,000', a.r.cmpBack.headroomMonthC === 500000n && a.r.cmpFront === null);
a = run([inc('salary', '100000')], [debt('car', '25000')], { bench: 'custom', benchBack: '130' });
t('custom limit above 100 is an error', !a.r.ok && a.r.errors[0].id === 'benchBack');
// 16. Rounding is half up on the exact fraction (1/3 -> 33.33, 2/3 -> 66.67, 1/8 = 12.5 -> exact)
a = run([inc('salary', '3')], [debt('car', '1')]); t('1/3 = 33.33', pct(a.r) === '33.33');
a = run([inc('salary', '3')], [debt('car', '2')]); t('2/3 = 66.67', pct(a.r) === '66.67');
a = run([inc('salary', '0.01')], [debt('car', '0.01')]); t('1 cent / 1 cent = 100 %', pct(a.r) === '100.00');
// 17. Over 100 %
a = run([inc('salary', '1000')], [debt('car', '2500')]); t('250 % with a warning', pct(a.r) === '250.00' && a.r.warnings.some(function (w) { return /above 100/.test(w); }));
// 18. On-page checks all pass on a mixed case
a = run([inc('salary', '1,23,456.78', { freq: 'biweekly' }), inc('rental', '9,999', { freq: 'quarterly' })], [debt('mortgage', '45,678.90', 'housing'), debt('ptax', '18,000', 'housing', { freq: 'annual' }), debt('car', '8,123.45', 'other', { freq: 'weekly' })]);
t('verify list passes', E.verify(a.i, a.r).every(function (c) { return c.ok; }), JSON.stringify(E.verify(a.i, a.r).filter(function (c) { return !c.ok; })));
// 19. Big values stay exact
a = run([inc('salary', '99,999,999,999.99')], [debt('car', '33,333,333,333.33')]); t('large amounts exact', pct(a.r) === '33.33');
a = run([inc('salary', '100,000,000,000.01')], []); t('above the limit is an error', !a.r.ok);

// 20. Mode 02 composition: which part of the obligations is housing
a = run([inc('salary', '100000')], [debt('mortgage', '25000', 'housing'), debt('car', '15000')]);
t('housing 62.50 % of obligations -> housing', a.r.driver === 'housing' && E.fmtPct(a.r.houseShareH) === '62.50' && E.fmtPct(a.r.otherShareH) === '37.50');
a = run([inc('salary', '100000')], [debt('mortgage', '20000', 'housing'), debt('car', '30000')]);
t('housing 40 % exactly -> other', a.r.driver === 'other');
a = run([inc('salary', '100000')], [debt('mortgage', '30000', 'housing'), debt('car', '20000')]);
t('housing 60 % exactly -> housing', a.r.driver === 'housing');
a = run([inc('salary', '100000')], [debt('mortgage', '25000', 'housing'), debt('car', '25000')]);
t('50 / 50 -> balanced', a.r.driver === 'balanced');
a = run([inc('salary', '100000')], []); t('no debts -> no driver', a.r.driver === null && a.r.houseShareH === null);
a = run([inc('salary', '100000')], [debt('car', '10000')]); t('no housing -> other, front-end 0', a.r.driver === 'other' && E.fmtPct(a.r.frontH) === '0.00');
// front-end + other-debt ratio = back-end (exact in u)
a = run([inc('salary', '1,10,000')], [debt('mortgage', '25,000', 'housing'), debt('car', '8,000'), debt('personal', '5,000'), debt('ccard', '2,000')]);
t('front + other = back (22.73 + 13.64 = 36.36 within 0.01)', Math.abs(Number(a.r.frontH + a.r.otherH - a.r.backH)) <= 1);

console.log((fail ? 'FAILED ' : 'OK ') + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
