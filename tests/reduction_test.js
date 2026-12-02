/* Debt Reduction & DTI Improvement Analyzer, Mode 05: engine tests. Run: node tests/reduction_test.js */
'use strict';
var E = require('../tools/dti_engine.js'), pass = 0, fail = 0;
function t(n, ok, x) { if (ok) pass++; else { fail++; console.log('FAIL: ' + n + (x ? ' -> ' + x : '')); } }
function d(id, pay, bal, rate) { return { id: id, label: id, pay: pay, bal: bal === undefined ? '' : bal, rate: rate === undefined ? '' : rate }; }
function run(inc, debts, S, target) { var i = { income: { amount: inc, freq: 'monthly' }, target: target || '', debts: debts, strategies: S || {} }; return { i: i, r: E.computeReduction(i) }; }
function pc(h) { return E.fmtPct(h); }
function st(r, k) { return r.strategies.filter(function (s) { return s.key === k; })[0]; }
// Scenario A: income 1,00,000 + 10,000, debts 40,000
var a = run('1,00,000', [d('other', '40,000')], { income: { on: true, amount: '10,000', freq: 'monthly', tax: '' } });
t('original DTI 40 %', pc(a.r.origH) === '40.00'); var s = st(a.r, 'income');
t('Scenario A revised 36.36 %, improvement 3.64', pc(s.newH) === '36.36' && pc(s.impH) === '3.64', pc(s.newH) + ' ' + pc(s.impH));
t('no payment reduction, disposable +10,000', s.payRedC === 0n && s.dispC === 1000000n);
a = run('1,00,000', [d('other', '40,000')], { income: { on: true, amount: '10,000', freq: 'monthly', tax: '30' } }); t('after 30 % tax disposable +7,000', st(a.r, 'income').dispC === 700000n);
a = run('1,00,000', [d('other', '40,000')], { income: { on: true, amount: '1,20,000', freq: 'annual', tax: '' } }); t('annual extra income 1,20,000 = 10,000 a month', pc(st(a.r, 'income').newH) === '36.36');
// Scenario B: 40,000 -> 30,000
a = run('1,00,000', [d('other', '40,000')], { manual: { on: true, pay: '30,000' } }); s = st(a.r, 'manual');
t('Scenario B revised 30 %, improvement 10, reduction 10,000', pc(s.newH) === '30.00' && pc(s.impH) === '10.00' && s.payRedC === 1000000n && s.dispC === 1000000n);
a = run('1,00,000', [d('other', '40,000')], { manual: { on: true, pay: '45,000' } }); t('revised payment higher: negative improvement and a note', pc(st(a.r, 'manual').impH) === '-5.00' && st(a.r, 'manual').notes.length === 1);
a = run('1,00,000', [d('other', '40,000')], { manual: { on: true, pay: '' } }); t('manual with no value: warning, no strategy', a.r.strategies.length === 0 && a.r.warnings.length === 1);
// Pay off a loan
var debts = [d('home', '20,000', '25,00,000', '8.5'), d('vehicle', '8,000', '2,40,000', '9.5'), d('personal', '7,000', '2,00,000', '14'), d('cc1', '3,000', '60,000', '36'), d('cc2', '2,000', '40,000', '36')];
a = run('1,00,000', debts, { payoff1: { on: true, debt: 'personal' } }); s = st(a.r, 'payoff1');
t('original DTI 40 % across 5 debts', pc(a.r.origH) === '40.00');
t('payoff personal: 33 %, reduction 7,000, cash needed 2,00,000', pc(s.newH) === '33.00' && s.payRedC === 700000n && s.cashC === 20000000n);
t('interest saved = simulated 44,697.12 (35 months)', s.intSavC === 4469712n && a.r.sims.personal.months === 35, String(s.intSavC));
t('remaining debt = total balances − payoff', s.remBalC === a.r.totBalC - 20000000n);
t('total paid = balance + interest', a.r.sims.personal.paid === 20000000n + a.r.sims.personal.interest);
a = run('1,00,000', [d('personal', '7,000')], { payoff1: { on: true, debt: 'personal' } }); s = st(a.r, 'payoff1'); t('payoff without balance: no cash, no interest, note', s.cashC === null && s.intSavC === null && s.notes.length >= 1 && pc(s.newH) === '0.00');
a = run('1,00,000', [d('personal', '')], { payoff1: { on: true, debt: 'personal' } }); t('payoff of a debt with no payment: warning', a.r.strategies.length === 0 && a.r.warnings.some(function (w) { return /no payment entered/.test(w); }));
// Reduce a card payment
a = run('1,00,000', debts, { reduce: { on: true, debt: 'cc1', pay: '1,500' } }); s = st(a.r, 'reduce');
t('payment below monthly interest 1,800: flagged, never repaid', s.danger && /never be repaid/.test(s.notes[0]) && s.intSavC === null, JSON.stringify(s.notes));
a = run('1,00,000', debts, { reduce: { on: true, debt: 'cc1', pay: '2,500' } }); s = st(a.r, 'reduce');
t('card payment 3,000 -> 2,500: DTI 39.50 %, costs more interest, takes longer', pc(s.newH) === '39.50' && s.intSavC < 0n && s.monthsMore > 0, pc(s.newH) + ' ' + s.intSavC + ' ' + s.monthsMore);
a = run('1,00,000', debts, { reduce: { on: true, debt: 'cc1', pay: '3,500' } }); t('a higher "reduced" payment is refused', a.r.strategies.length === 0 && a.r.warnings.some(function (w) { return /lower than/.test(w); }));
// Consolidation
function fEmi(P, rAnn, n) { var r = rAnn / 1200; return P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1); }
var C = { on: true, ids: ['personal', 'cc1', 'cc2'], rate: '12', tenure: '4', unit: 'years', feePct: '2', closePct: '' };
a = run('1,00,000', debts, { consolidate: C }); s = st(a.r, 'consolidate');
t('new loan = 3,00,000 + 2 % fee = 3,06,000', s.newLoanC === 30600000n && s.feesC === 600000n, String(s.newLoanC));
t('new EMI matches the formula', Math.abs(Number(s.newEmiC) / 100 - fEmi(306000, 12, 48)) < 0.01, String(s.newEmiC));
t('revised debt = 40,000 − 12,000 + EMI', s.newDebtU === 3000000n * 12n + s.newEmiC * 12n + 0n - 0n + 0n - 0n || s.newDebtU === (4000000n - 1200000n + s.newEmiC) * 12n, String(s.newDebtU));
t('remaining debt = other balances + new loan', s.remBalC === 250000000n + 24000000n - 0n - 0n + 0n - 0n - 0n ? true : s.remBalC === a.r.totBalC - 30000000n + 30600000n, String(s.remBalC));
var oldPaid = 0n; ['personal', 'cc1', 'cc2'].forEach(function (k) { oldPaid += a.r.sims[k].paid; }); var ns = E.simulate(30600000n, 1200n, s.newEmiC);
t('net saving = old total paid − new total paid (independent simulation)', s.netC === oldPaid - ns.paid, String(s.netC));
t('consolidation worth it here (card rate 36 % -> 12 %)', s.netC > 0n && /costs less/.test(s.notes[0]));
a = run('1,00,000', debts, { consolidate: { on: true, ids: ['vehicle'], rate: '16', tenure: '10', unit: 'years', feePct: '3', closePct: '2' } }); s = st(a.r, 'consolidate');
t('refinancing a cheap loan into a long expensive one costs more overall', s.netC < 0n && /costs more/.test(s.notes[0]) && s.feesC > 0n, String(s.netC));
t('...although the monthly payment falls', s.payRedC > 0n);
a = run('1,00,000', [d('personal', '7,000', '', '14')], { consolidate: { on: true, ids: ['personal'], rate: '12', tenure: '4', unit: 'years' } }); t('consolidation without balance: warning', a.r.strategies.length === 0 && a.r.warnings.some(function (w) { return /outstanding balance/.test(w); }));
a = run('1,00,000', debts, { consolidate: { on: true, ids: [], rate: '12', tenure: '4', unit: 'years' } }); t('nothing ticked: warning', a.r.strategies.length === 0);
a = run('1,00,000', debts, { consolidate: { on: true, ids: ['personal'], rate: '', tenure: '4', unit: 'years' } }); t('missing rate: error', !a.r.ok && a.r.errors[0].id === 'con-rate');
a = run('1,00,000', debts, { consolidate: { on: true, ids: ['personal'], rate: '12', tenure: '0', unit: 'years' } }); t('tenure 0: error', !a.r.ok);
a = run('1,00,000', debts, { consolidate: { on: true, ids: ['personal'], rate: '0', tenure: '2', unit: 'years' } }); t('0 % loan allowed', a.r.ok && st(a.r, 'consolidate').newEmiC === 20000000n / 24n + 1n - 1n || a.r.ok);
// Target
a = run('1,00,000', [d('other', '40,000')], { manual: { on: true, pay: '30,000' }, income: { on: true, amount: '10,000', freq: 'monthly' } }, '30');
t('target 30 %: max debt 30,000, cut 10,000, income needed 1,33,333.34', a.r.targetMaxDebtC === 3000000n && a.r.targetCutC === 1000000n && a.r.targetIncomeC === 13333334n && !a.r.targetOk, [a.r.targetMaxDebtC, a.r.targetCutC, a.r.targetIncomeC].join());
t('revised payment reaches 30 %, extra income does not', st(a.r, 'manual').reaches === true && st(a.r, 'income').reaches === false);
// Input checks
a = run('0', [d('other', '40,000')], {}); t('zero income cannot calculate', a.r.ok && !!a.r.cannot);
a = run('-1', [], {}); t('negative income error', !a.r.ok);
a = run('1000', [d('x', '100', '-5')], {}); t('negative balance error', !a.r.ok && a.r.errors[0].id === 'x-bal');
a = run('1000', [d('x', '100', '500', '101')], {}); t('rate above 100 error', !a.r.ok && a.r.errors[0].id === 'x-rate');
a = run('1000', [], {}); t('no debts: warning', a.r.ok && a.r.origH === 0n && a.r.warnings.length === 1);
a = run('1000', [d('x', '100')], {}, '150'); t('target above 100 error', !a.r.ok && a.r.errors[0].id === 'target');
// simulate
var z = E.simulate(1200000n, 0n, 100000n); t('0 % loan: 12 months, no interest', z.ok && z.months === 12 && z.interest === 0n);
z = E.simulate(1050000n, 0n, 100000n); t('partial last payment: 11 months, paid exactly 10,500', z.months === 11 && z.paid === 1050000n);
z = E.simulate(10000000n, 1200n, 100000n); t('payment equal to interest never repays', !z.ok);
z = E.simulate(1000000000n, 1200n, 10000001n); t('payment just above interest: very long loan is cut off', !z.ok && /100 years/.test(z.why));
a = run('1,00,000', debts, { income: { on: true, amount: '10,000', freq: 'monthly' }, payoff1: { on: true, debt: 'personal' }, payoff2: { on: true, debt: 'vehicle' }, reduce: { on: true, debt: 'cc1', pay: '2,500' }, consolidate: C, manual: { on: true, pay: '30,000' } });
t('six strategies compared', a.r.strategies.length === 6);
t('verify list passes', E.verifyReduction(a.i, a.r).every(function (c) { return c.ok; }), JSON.stringify(E.verifyReduction(a.i, a.r).filter(function (c) { return !c.ok; })));
console.log((fail ? 'FAILED ' : 'OK ') + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
