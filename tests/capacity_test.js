/* Debt Capacity & Additional Borrowing, Mode 06: engine tests. Run: node tests/capacity_test.js */
'use strict';
var E = require('../tools/dti_engine.js'), pass = 0, fail = 0;
function t(n, ok, x) { if (ok) pass++; else { fail++; console.log('FAIL: ' + n + (x ? ' -> ' + x : '')); } }
function inc(amount, o) { o = o || {}; return { id: o.id || 'salary', label: 'salary', amount: amount, freq: o.freq || 'monthly', basis: 'gross', kind: 'recurring', include: true }; }
function deb(id, amount, g, o) { o = o || {}; return { id: id, label: id, group: g || 'other', amount: amount, freq: o.freq || 'monthly', include: o.include !== false }; }
function run(incomes, debts, x) { var i = Object.assign({ incomes: incomes, debts: debts, maxBack: '36', maxFront: '', kind: 'housing', rate: '', tenure: '', unit: 'years', loan: '' }, x || {}); return { i: i, r: E.computeCapacity(i) }; }
function fLoan(e, rAnn, n) { var r = rAnn / 1200; return r === 0 ? e * n : e * (1 - Math.pow(1 + r, -n)) / r; }
var base = [deb('mortgage', '25,000', 'housing'), deb('car', '8,000')];
var a = run([inc('1,00,000')], base);
t('capacity 36,000', a.r.capacityC === 3600000n); t('obligations 33,000, headroom 3,000', a.r.debtMonthC === 3300000n && a.r.headC === 300000n && a.r.positive);
t('existing back-end 33 %', E.fmtPct(a.r.backH) === '33.00');
a = run([inc('1,00,000')], base, { rate: '9', tenure: '20' });
t('loan from 3,000 EMI at 9 % over 20 years', Math.abs(Number(a.r.loanC) / 100 - fLoan(3000, 9, 240)) < 0.02 && Math.abs(Number(a.r.loanC) / 100 - 333433) < 20, String(a.r.loanC));
t('tenure table has 6 rows, 30 years larger than 5', a.r.byTenure.length === 6 && a.r.byTenure[5].loanC > a.r.byTenure[0].loanC);
t('tenure table 20-year row equals the main estimate', a.r.byTenure[3].loanC === a.r.loanC);
t('limit table: 31/34/36/38/41, middle row is the selected limit', a.r.byLimit.length === 5 && E.fmtPct(a.r.byLimit[2].limH) === '36.00' && a.r.byLimit[0].headC < 0n || a.r.byLimit[0].loanC === 0n, JSON.stringify(a.r.byLimit.map(function (x) { return E.fmtPct(x.limH); })));
t('limit table: 31 % has no room (31,000 < 33,000)', a.r.byLimit[0].loanC === 0n && a.r.byLimit[0].headC === -200000n);
t('limit table: 41 % has room of 8,000', a.r.byLimit[4].headC === 800000n);
// front-end limit binds for a housing loan
a = run([inc('1,00,000')], base, { maxFront: '26', rate: '9', tenure: '20' });
t('front limit 26 %: housing headroom 1,000 binds', a.r.binding === 'front' && a.r.headC === 100000n && a.r.headFrontC === 100000n);
a = run([inc('1,00,000')], base, { maxFront: '26', kind: 'other', rate: '9', tenure: '20' });
t('same limit ignored for a non-housing loan: back headroom 3,000', a.r.binding === 'back' && a.r.headC === 300000n);
a = run([inc('1,00,000')], base, { maxFront: '30' }); t('front looser than back: back binds', a.r.binding === 'back' && a.r.headC === 300000n);
a = run([inc('1,00,000')], base, { maxBack: '', maxFront: '30', kind: 'housing' }); t('only a front limit: front binds, 5,000', a.r.binding === 'front' && a.r.headC === 500000n);
// negative headroom
a = run([inc('1,00,000')], base, { maxBack: '30', rate: '9', tenure: '20' });
t('limit 30 %: headroom −3,000, not positive, no loan', a.r.headC === -300000n && !a.r.positive && a.r.loanC === 0n);
t('over the limit by 3,000; income needed 1,10,000', a.r.overC === 300000n && a.r.needIncomeC === 11000000n, [a.r.overC, a.r.needIncomeC].join());
// exactly zero
a = run([inc('1,00,000')], base, { maxBack: '33' }); t('limit equal to current ratio: zero headroom, within', a.r.headC === 0n && a.r.backWithin && !a.r.positive);
// no limit entered
a = run([inc('1,00,000')], base, { maxBack: '' }); t('no limit: no capacity, ratios still shown', a.r.ok && a.r.capacityC === undefined && E.fmtPct(a.r.backH) === '33.00');
// no obligations
a = run([inc('1,00,000')], [], { rate: '9', tenure: '20' }); t('no obligations: full 36,000 headroom, no spurious warning', a.r.headC === 3600000n && !a.r.warnings.some(function (w) { return /No obligations/.test(w); }));
// considered loan
a = run([inc('1,00,000')], base, { rate: '9', tenure: '20', loan: '3,00,000' });
t('loan 3 lakh: EMI about 2,699', Math.abs(Number(a.r.cons.emiC) / 100 - 2699.18) < 0.05, String(a.r.cons.emiC));
t('back-end after about 35.70 %, within 36 %', E.fmtPct(a.r.cons.backH) === '35.70' && a.r.cons.backOk === true, E.fmtPct(a.r.cons.backH));
a = run([inc('1,00,000')], base, { rate: '9', tenure: '20', loan: '5,00,000', maxFront: '27' }); t('loan 5 lakh breaches both limits', a.r.cons.backOk === false && a.r.cons.frontOk === false, JSON.stringify([a.r.cons.backOk, a.r.cons.frontOk]));
a = run([inc('1,00,000')], base, { loan: '3,00,000' }); t('loan without rate: instruction message', /interest rate and tenure/.test(a.r.consWarn));
// frequencies, input checks
a = run([inc('12,00,000', { freq: 'annual' })], [deb('ins', '6,000', 'housing', { freq: 'quarterly' })], { maxBack: '40' }); t('annual income / quarterly obligation', a.r.incMonthC === 10000000n && a.r.headC === 4000000n - 200000n);
a = run([inc('0')], base); t('zero income cannot calculate', !!a.r.cannot);
a = run([inc('-1')], base); t('negative income error', !a.r.ok);
a = run([inc('1,00,000')], base, { maxBack: '101' }); t('limit above 100 error', !a.r.ok && a.r.errors[0].id === 'max');
a = run([inc('1,00,000')], base, { rate: '-3' }); t('negative rate error', !a.r.ok);
a = run([inc('1,00,000')], base, { tenure: '0' }); t('tenure 0 error', !a.r.ok && a.r.errors[0].id === 'tenure');
a = run([inc('1,00,000')], base, { loan: '-5' }); t('negative loan error', !a.r.ok && a.r.errors[0].id === 'loan');
a = run([inc('1,00,000')], [deb('rent', '20,000', 'housing'), deb('mortgage', '25,000', 'housing')]); t('rent + mortgage warning carried over', a.r.warnings.some(function (w) { return /twice/.test(w); }));
a = run([inc('1,00,000')], base, { rate: '0', tenure: '10' }); t('zero rate: loan = headroom × months', a.r.loanC === 300000n * 120n);
a = run([inc('1,00,000')], base, { rate: '9', tenure: '240', unit: 'months', loan: '3,00,000' }); t('months unit', Math.abs(Number(a.r.loanC) / 100 - fLoan(3000, 9, 240)) < 0.02);
a = run([inc('1,00,000')], base, { rate: '9', tenure: '20', loan: '3,00,000', maxFront: '30' }); t('verify list passes', E.verifyCapacity(a.i, a.r).every(function (c) { return c.ok; }), JSON.stringify(E.verifyCapacity(a.i, a.r)));
console.log((fail ? 'FAILED ' : 'OK ') + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
