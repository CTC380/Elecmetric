/* Personal Debt Burden & Disposable Income, Mode 04: engine tests. Run: node tests/personal_test.js */
'use strict';
var E = require('../tools/dti_engine.js'), pass = 0, fail = 0;
function t(n, ok, x) { if (ok) pass++; else { fail++; console.log('FAIL: ' + n + (x ? ' -> ' + x : '')); } }
function r(id, amount, o) { o = o || {}; return { id: id, label: id, amount: amount, freq: o.freq || 'monthly', include: o.include !== false }; }
function run(inc, debt, exp, sav, gross) { var i = { incomes: inc, debts: debt, expenses: exp || [], savings: sav || [], gross: gross || null }; return { i: i, r: E.computePersonal(i) }; }
function pc(h) { return E.fmtPct(h); }
var a = run([r('salary', '90,000'), r('partner', '30,000')], [r('mortgage', '25,000'), r('car', '8,000'), r('cc', '2,000')],
  [r('food', '15,000'), r('util', '4,000'), r('transport', '5,000'), r('health', '3,000'), r('school', '6,000'), r('insur', '4,000'), r('comm', '1,500'), r('oess', '3,000')], [r('sav', '15,000')], r('gross', '1,50,000'));
t('net income 1,20,000', a.r.netMonthC === 12000000n);
t('debt 35,000 = 29.17 % of take-home', a.r.debtMonthC === 3500000n && pc(a.r.debtH) === '29.17', pc(a.r.debtH));
t('expenses 41,500', a.r.expMonthC === 4150000n);
t('disposable 43,500', a.r.dispMonthC === 4350000n); t('left after savings 28,500', a.r.remMonthC === 2850000n && a.r.status === 'surplus');
t('annual disposable 5,22,000', a.r.dispAnnualC === 52200000n);
t('shares: expenses 34.58, savings 12.50, left 23.75', pc(a.r.expH) === '34.58' && pc(a.r.savH) === '12.50' && pc(a.r.remH) === '23.75', pc(a.r.expH) + ' ' + pc(a.r.savH) + ' ' + pc(a.r.remH));
t('lender-style DTI on gross 23.33 %', pc(a.r.lenderH) === '23.33', pc(a.r.lenderH));
t('verify list passes', E.verifyPersonal(a.i, a.r).every(function (c) { return c.ok; }), JSON.stringify(E.verifyPersonal(a.i, a.r)));
t('no warnings in the family case', a.r.warnings.length === 0, a.r.warnings.join('|'));
// rent is a living expense and counts in the lender-style ratio
a = run([r('salary', '60,000')], [r('personal', '8,000'), r('cc', '4,000')], [r('rent', '18,000'), r('food', '14,000'), r('util', '3,500'), r('transport', '5,000'), r('health', '2,500'), r('comm', '1,500')], [r('sav', '5,000')], r('gross', '75,000'));
t('tight: disposable 3,500', a.r.dispMonthC === 350000n);
t('tight: savings gap 1,500', a.r.status === 'savingsGap' && a.r.gapC === 150000n && a.r.remMonthC === -150000n);
t('lender ratio includes rent: (12,000 + 18,000) / 75,000 = 40 %', pc(a.r.lenderH) === '40.00', pc(a.r.lenderH));
t('negative remaining share shown signed', pc(a.r.remH) === '-2.50', pc(a.r.remH));
// shortfall
a = run([r('salary', '45,000')], [r('personal', '15,000')], [r('food', '20,000'), r('util', '5,000'), r('transport', '10,000')], []);
t('shortfall 5,000', a.r.status === 'shortfall' && a.r.shortfallC === 500000n && a.r.dispMonthC === -500000n);
t('debt share 33.33 %', pc(a.r.debtH) === '33.33');
// no expenses warning
a = run([r('salary', '50,000')], [r('car', '10,000')], []);
t('no expenses warning', a.r.warnings.some(function (w) { return /No essential living expenses/.test(w); }) && a.r.dispMonthC === 4000000n);
// double count
a = run([r('salary', '1,00,000')], [r('mortgage', '30,000')], [r('rent', '20,000'), r('food', '10,000')]);
t('rent + mortgage warning', a.r.warnings.some(function (w) { return /Rent and a mortgage/.test(w); }));
a = run([r('salary', '1,00,000')], [r('mortgage', '30,000')], [r('rent', '20,000', { include: false }), r('food', '10,000')]);
t('unchecking rent clears it', !a.r.warnings.some(function (w) { return /Rent and a mortgage/.test(w); }));
// frequencies
a = run([r('salary', '1,200', { freq: 'weekly' })], [r('car', '400', { freq: 'biweekly' })], [r('insur', '12,000', { freq: 'annual' })], [r('sav', '300', { freq: 'quarterly' })]);
t('weekly 1,200 -> 5,200 a month', a.r.netMonthC === 520000n);
t('biweekly 400 -> 866.67, annual 12,000 -> 1,000, quarterly 300 -> 100', a.r.debtMonthC === 86667n && a.r.expMonthC === 100000n && a.r.savMonthC === 10000n, [a.r.debtMonthC, a.r.expMonthC, a.r.savMonthC].join());
t('disposable annual exact', a.r.dispAnnualC === (520000n * 12n - 400n * 100n * 26n - 12000n * 100n), String(a.r.dispAnnualC));
t('verify passes with mixed frequencies', E.verifyPersonal(a.i, a.r).every(function (c) { return c.ok; }));
// invalid and edge input
a = run([r('salary', '0')], [r('car', '1000')]); t('zero income cannot calculate', !!a.r.cannot && a.r.debtH === undefined);
a = run([r('salary', '-1')], []); t('negative income error', !a.r.ok && a.r.errors[0].id === 'salary');
a = run([r('salary', '1000')], [], [r('food', 'x')]); t('bad expense error', !a.r.ok && a.r.errors[0].id === 'food');
a = run([r('salary', '1000')], [], [], [r('sav', '-5')]); t('negative savings error', !a.r.ok);
a = run([r('salary', '1000')], [], [], [], r('gross', '-9')); t('negative gross error', !a.r.ok);
a = run([r('salary', '1000')], [r('car', '100')], [], [], r('gross', '900')); t('gross below net warns', a.r.warnings.some(function (w) { return /lower than the take-home/.test(w); }));
a = run([r('salary', '1000')], [r('car', '100')], [], [], r('gross', '')); t('blank gross: no lender ratio', a.r.lenderH === undefined);
a = run([r('salary', '1000')], []); t('no debt: 0.00 %', pc(a.r.debtH) === '0.00' && a.r.warnings.some(function (w) { return /No debt payments/.test(w); }));
a = run([r('salary', '3')], [r('car', '1')]); t('1/3 rounds to 33.33', pc(a.r.debtH) === '33.33');
a = run([r('salary', '1000')], [r('car', '600')], [r('food', '500')]); t('spending above income is a shortfall of 100', a.r.status === 'shortfall' && a.r.shortfallC === 10000n);
a = run([r('salary', '1000')], [r('car', '500')], [r('food', '500')]); t('exactly zero disposable is a surplus (not shortfall)', a.r.status === 'surplus' && a.r.dispMonthC === 0n);
a = run([r('salary', '99,999,999,999.99')], [r('car', '33,333,333,333.33')]); t('large amounts exact', pc(a.r.debtH) === '33.33');
console.log((fail ? 'FAILED ' : 'OK ') + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
