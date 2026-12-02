'use strict';
const assert = require('assert');
const R = require('../rent-engine.js');
let n = 0;
const t = (name, fn) => { fn(); n++; console.log('ok', n, name); };
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= (e || 0.01), a + ' vs ' + b);

const base = { period: 'monthly', takeHome: 80000, additional: 10000, additionalPct: 100, coApplicant: 20000,
  emiCar: 8000, insurance: 12000, insuranceFreq: 'annual', food: 10000, transport: 4000, utilities: 3000, family: 5000, healthcare: 2000,
  savings: 15000, emergency: 3000, otherCommit: 2000, maintenance: 2000, parking: 1000, utilitiesIncluded: true, method: 'cashflow' };

t('cash-flow: B = I-D-E-S-O and Rmax = B-H', () => {
  const r = R.compute(base);
  assert.deepStrictEqual(r.errors, []);
  near(r.income.total, 110000); near(r.commitments, 9000); near(r.essentials, 24000); near(r.savings, 18000);
  near(r.housingBudget, 57000); near(r.otherHousing, 3000); near(r.maxRent, 54000); near(r.housingTotal, 57000);
  near(r.rentRatio, 54000 / 110000 * 100, 0.001); near(r.leftover, 0); assert.strictEqual(r.status, 'ok');
});
t('annual and quarterly amounts convert to monthly equivalents', () => {
  near(R.monthlyEq(12000, 'annual'), 1000); near(R.monthlyEq(3000, 'quarterly'), 1000); near(R.monthlyEq(6000, 'halfyearly'), 1000); near(R.monthlyEq(500, 'monthly'), 500);
  const r = R.compute(Object.assign({}, base, { school: 30000, schoolFreq: 'quarterly' }));
  near(r.schoolMonthly, 10000); near(r.commitments, 19000);
});
t('annual income period divides income fields by 12 only', () => {
  const r = R.compute(Object.assign({}, base, { period: 'annual', takeHome: 960000, additional: 120000, coApplicant: 240000 }));
  near(r.income.total, 110000); near(r.commitments, 9000);
});
t('negative cash flow is shown as a shortfall, not clipped to zero', () => {
  const r = R.compute(Object.assign({}, base, { takeHome: 20000, additional: 0, coApplicant: 0 }));
  assert.ok(r.maxRent < 0); assert.strictEqual(r.status, 'shortfall'); assert.strictEqual(r.rent, 0);
  near(r.housingBudget, 20000 - 9000 - 24000 - 18000 - 2000); near(r.shortfallBeforeHousing, 33000);
  assert.ok(r.warnings.some(w => /exceed your income/.test(w.msg)));
  assert.strictEqual(r.rentRatio, null);
});
t('percentage method uses the entered share, applied to base rent or total housing', () => {
  let r = R.compute(Object.assign({}, base, { method: 'percent', pct: 30, applyTo: 'rent' }));
  near(r.maxRent, 33000); near(r.housingTotal, 36000); near(r.leftover, 57000 - 36000);
  r = R.compute(Object.assign({}, base, { method: 'percent', pct: 30, applyTo: 'total' }));
  near(r.maxRent, 30000); near(r.housingTotal, 33000);
});
t('percentage method flags a limit that cash flow cannot support', () => {
  const r = R.compute(Object.assign({}, base, { method: 'percent', pct: 80, applyTo: 'rent' }));
  assert.ok(r.leftover < 0); assert.ok(r.warnings.some(w => /short by/.test(w.msg)));
});
t('custom budget', () => {
  let r = R.compute(Object.assign({}, base, { method: 'custom', customBudget: 25000, applyTo: 'total' }));
  near(r.maxRent, 22000); near(r.housingTotal, 25000);
  r = R.compute(Object.assign({}, base, { method: 'custom', customBudget: 2000, applyTo: 'total' }));
  near(r.maxRent, -1000); assert.strictEqual(r.status, 'shortfall'); assert.strictEqual(r.rent, 0); near(r.shortfall, 1000);
});
t('utilities are not counted twice', () => {
  const a = R.compute(Object.assign({}, base, { extraUtilities: 2500, utilitiesIncluded: true }));
  const b = R.compute(Object.assign({}, base, { extraUtilities: 2500, utilitiesIncluded: false }));
  near(a.otherHousing, 3000); near(b.otherHousing, 5500); near(a.maxRent - b.maxRent, 2500);
});
t('additional income can be counted at a reduced share', () => {
  const r = R.compute(Object.assign({}, base, { additionalPct: 50 }));
  near(r.income.additional, 5000); near(r.income.total, 105000);
});
t('validation: zero income, negatives, bad percentages', () => {
  assert.ok(R.compute({ takeHome: 0 }).errors.length);
  assert.ok(R.compute(Object.assign({}, base, { food: -1 })).errors.some(e => /negative/.test(e)));
  assert.ok(R.compute(Object.assign({}, base, { method: 'percent', pct: 0 })).errors.length);
  assert.ok(R.compute(Object.assign({}, base, { method: 'percent', pct: 120 })).errors.length);
  assert.ok(R.compute(Object.assign({}, base, { method: 'custom', customBudget: '' })).errors.length);
  assert.ok(R.compute(Object.assign({}, base, { additionalPct: 150 })).errors.length);
});
t('take-home above gross gives a warning, not an error', () => {
  const r = R.compute(Object.assign({}, base, { gross: 50000 }));
  assert.deepStrictEqual(r.errors, []); assert.ok(r.warnings.some(w => /higher than gross/.test(w.msg)));
});
t('allocation adds up to total income', () => {
  for (const o of [base, Object.assign({}, base, { method: 'percent', pct: 35, applyTo: 'rent' }), Object.assign({}, base, { method: 'custom', customBudget: 90000, applyTo: 'rent' })]) {
    const r = R.compute(o); const sum = r.allocation.reduce((a, x) => a + x.amount, 0);
    near(sum, r.income.total, 0.05);
  }
});
t('ladder rows are descriptive and use the same income and other housing costs', () => {
  const rows = R.ladder(base); assert.strictEqual(rows.length, 6);
  near(rows[3].rent, 33000); near(rows[3].housing, 36000); near(rows[3].left, 57000 - 36000);
});
t('ratios against gross income when gross is given', () => {
  const r = R.compute(Object.assign({}, base, { gross: 130000 }));
  near(r.rentRatioGross, 54000 / 130000 * 100, 0.001);
});

const c0 = { period: 'monthly', takeHome: 70000, otherIncome: 10000, rent: 20000, maintenance: 2000, utilities: 2500, internet: 1000, parking: 1500, emis: 8000, essentials: 25000, savings: 10000, days: 30, useEmis: true, useEssentials: true, useSavings: true };
t('check: totals, shares and per-day money', () => {
  const r = R.check(c0); assert.deepStrictEqual(r.errors, []);
  near(r.income, 80000); near(r.extra, 7000); near(r.total, 27000); near(r.extraShareOfRent, 35);
  near(r.rentShare, 25, 0.001); near(r.housingShare, 33.75, 0.001);
  near(r.selected, 43000); near(r.remainingTotal, 10000); near(r.remainingBase, 17000); near(r.perDayTotal, 10000 / 30);
});
t('check: cash-flow ceiling and headroom use the same selections', () => {
  const r = R.check(c0); near(r.maxRent, 80000 - 43000 - 7000); near(r.headroom, 30000 - 20000);
});
t('check: switching a commitment off removes it from remaining income and warns', () => {
  const r = R.check(Object.assign({}, c0, { useSavings: false })); near(r.selected, 33000); near(r.remainingTotal, 20000);
  assert.ok(r.warnings.some(w => /switched them off/.test(w.msg)));
});
t('check: negative remaining income is reported, not clipped', () => {
  const r = R.check(Object.assign({}, c0, { rent: 60000 })); assert.ok(r.remainingTotal < 0); assert.ok(r.perDayTotal < 0);
  assert.ok(r.warnings.some(w => /exceed income/.test(w.msg))); assert.ok(r.headroom < 0);
});
t('check: annual income and validation', () => {
  near(R.check(Object.assign({}, c0, { period: 'annual', takeHome: 840000, otherIncome: 120000 })).income, 80000);
  assert.ok(R.check(Object.assign({}, c0, { takeHome: 0, otherIncome: 0 })).errors.length);
  assert.ok(R.check(Object.assign({}, c0, { rent: 0 })).errors.length);
  assert.ok(R.check(Object.assign({}, c0, { days: 0 })).errors.length);
  assert.ok(R.check(Object.assign({}, c0, { parking: -5 })).errors.some(e => /negative/.test(e)));
});

const ex = { leaseMonths: 11, amounts: { rent: 20000, maintenance: 2000, electricity: 1500, water: 500, gas: 800, internet: 1000, parking: 1500, insurance: 3600, housekeeping: 2000, other: 0 },
  freq: { insurance: 'annual' } };
t('expenses: monthly equivalents and totals', () => {
  const r = R.expenses(ex); assert.deepStrictEqual(r.errors, []);
  near(r.items.find(x => x.key === 'insurance').monthly, 300); near(r.monthlyTotal, 29600); near(r.annualTotal, 355200);
  near(r.annualRent, 240000); near(r.leaseTotal, 29600 * 11); near(r.leaseRent, 220000); near(r.dailyAvg, 355200 / 365);
  near(r.extra, 9600); near(r.extraShareOfRent, 48); near(r.utilities, 3800);
});
t('expenses: quarterly and half-yearly conversion, shares add to 100', () => {
  const r = R.expenses(Object.assign({}, ex, { freq: { maintenance: 'quarterly', parking: 'halfyearly' } }));
  near(r.items.find(x => x.key === 'maintenance').monthly, 666.67); near(r.items.find(x => x.key === 'parking').monthly, 250);
  near(r.items.reduce((a, x) => a + x.share, 0), 100, 0.001);
});
t('expenses: income share and validation', () => {
  near(R.expenses(Object.assign({}, ex, { income: 100000 })).incomeShare, 29.6, 0.001);
  near(R.expenses(Object.assign({}, ex, { income: 1200000, period: 'annual' })).incomeShare, 29.6, 0.001);
  assert.strictEqual(R.expenses(ex).incomeShare, null);
  assert.ok(R.expenses(Object.assign({}, ex, { amounts: { rent: 0 } })).errors.length);
  assert.ok(R.expenses(Object.assign({}, ex, { leaseMonths: 0 })).errors.length);
  assert.ok(R.expenses(Object.assign({}, ex, { amounts: Object.assign({}, ex.amounts, { gas: -1 }) })).errors.some(e => /negative/.test(e)));
});

const mv = { rent: 20000, monthlyCharges: 3500, leaseMonths: 11, deposit: { mode: 'months', value: 2 }, advance: { mode: 'months', value: 1 }, brokerage: { mode: 'months', value: 1 },
  agreement: 1500, application: 0, moving: 6000, furniture: 10000, utilityDeposit: 2000, other: 0, utilityRefundable: true, deductionPct: 0 };
t('moveIn: cash, refundable, non-refundable and prepaid are separated', () => {
  const r = R.moveIn(mv); assert.deepStrictEqual(r.errors, []);
  near(r.cashAtMoveIn, 99500); near(r.refundable, 42000); near(r.nonRefundable, 37500); near(r.prepaid, 20000);
  near(r.cashAtMoveIn, r.refundable + r.nonRefundable + r.prepaid); near(r.monthsOfRent, 4.975);
});
t('moveIn: first month, lease cash and net cost (advance rent not double counted)', () => {
  const r = R.moveIn(mv); near(r.firstMonth, 23500); near(r.leaseCash, 338000); near(r.netCost, 296000);
});
t('moveIn: amount, months and percent-of-annual-rent modes', () => {
  const r = R.moveIn(Object.assign({}, mv, { deposit: { mode: 'amount', value: 50000 }, brokerage: { mode: 'pct', value: 5 }, advance: { mode: 'amount', value: 0 } }));
  near(r.lines[0].amount, 50000); near(r.lines.find(l => l.key === 'brokerage').amount, 12000); near(r.prepaid, 0);
});
t('moveIn: non-refundable utility deposit, deposit deduction', () => {
  let r = R.moveIn(Object.assign({}, mv, { utilityRefundable: false })); near(r.refundable, 40000); near(r.nonRefundable, 39500);
  r = R.moveIn(Object.assign({}, mv, { deductionPct: 10 })); near(r.deduction, 4000); near(r.returned, 38000); near(r.netCost, 296000 + 4000);
});
t('moveIn: validation and advance warning', () => {
  assert.ok(R.moveIn(Object.assign({}, mv, { rent: 0 })).errors.length);
  assert.ok(R.moveIn(Object.assign({}, mv, { leaseMonths: 0 })).errors.length);
  assert.ok(R.moveIn(Object.assign({}, mv, { deductionPct: 120 })).errors.length);
  assert.ok(R.moveIn(Object.assign({}, mv, { moving: -1 })).errors.some(e => /negative/.test(e)));
  assert.ok(R.moveIn(Object.assign({}, mv, { advance: { mode: 'months', value: 20 } })).warnings.length);
});

const es = { rent: 20000, type: 'compound', value: 5, freq: 12, first: 12, leaseMonths: 60, roundTo: 0 };
t('escalate: compound R0(1+g)^t with annual steps', () => {
  const r = R.escalate(es); assert.deepStrictEqual(r.errors, []);
  assert.deepStrictEqual(r.years.map(y => y.startRent), [20000, 21000, 22050, 23152.5, 24310.13]);
  near(r.finalRent, 24310.13); near(r.totalPaid, 12 * (20000 + 21000 + 22050 + 23152.5 + 24310.13)); near(r.extraPaid, r.totalPaid - 1200000);
  assert.strictEqual(r.increases, 4); near(r.totalEscalationPct, 21.55065, 0.001); near(r.years[4].cumulative, r.totalPaid);
});
t('escalate: simple and fixed arrangements', () => {
  const a = R.escalate(Object.assign({}, es, { type: 'simple' })), b = R.escalate(Object.assign({}, es, { type: 'fixed', value: 1000 }));
  assert.deepStrictEqual(a.years.map(y => y.startRent), [20000, 21000, 22000, 23000, 24000]); near(a.totalPaid, 1320000); near(b.totalPaid, 1320000);
});
t('escalate: six-monthly increases and first increase timing', () => {
  const r = R.escalate({ rent: 20000, type: 'compound', value: 5, freq: 6, first: 6, leaseMonths: 18 });
  near(r.totalPaid, 6 * (20000 + 21000 + 22050)); assert.strictEqual(r.increases, 2); assert.strictEqual(r.steps[1].fromMonth, 7);
  const q = R.escalate({ rent: 20000, type: 'compound', value: 5, freq: 12, first: 12, leaseMonths: 13 }); assert.strictEqual(q.steps[1].fromMonth, 13);
  const w = R.escalate({ rent: 20000, type: 'compound', value: 5, freq: 12, first: 3, leaseMonths: 16 }); assert.deepStrictEqual(w.steps.map(s => s.fromMonth), [1, 4, 16]);
});
t('escalate: blank first increase uses the frequency, partial last year, dates', () => {
  const r = R.escalate({ rent: 10000, type: 'fixed', value: 500, freq: 12, first: '', leaseMonths: 30, start: new Date(2026, 11, 1) });
  assert.strictEqual(r.years.length, 3); assert.strictEqual(r.years[2].months, 6); near(r.years[2].paid, 6 * 11000);
  assert.strictEqual(r.steps[1].date.getFullYear(), 2027); assert.strictEqual(r.steps[1].date.getMonth(), 11);
});
t('escalate: rounding to a step, no-escalation warning, validation', () => {
  const r = R.escalate(Object.assign({}, es, { roundTo: 100 })); assert.deepStrictEqual(r.years.map(y => y.startRent), [20000, 21000, 22100, 23200, 24300]);
  const n = R.escalate(Object.assign({}, es, { leaseMonths: 12 })); assert.strictEqual(n.increases, 0); assert.ok(n.warnings.length); near(n.totalPaid, 240000);
  assert.ok(R.escalate(Object.assign({}, es, { rent: 0 })).errors.length); assert.ok(R.escalate(Object.assign({}, es, { freq: 0 })).errors.length);
  assert.ok(R.escalate(Object.assign({}, es, { value: -1 })).errors.length); assert.ok(R.escalate(Object.assign({}, es, { value: 150 })).errors.length);
  near(R.escalate(Object.assign({}, es, { value: 0 })).totalPaid, 1200000);
});

const P3 = (o) => [0, 1, 2].map(i => Object.assign({ name: 'ABC'[i] }, o ? o[i] : {}));
const sp = { rent: 30000, utilities: 3000, internet: 1000, maintenance: 2000, other: 0, parking: 0, bedrooms: 3, method: 'equal', step: 0.01, parkingTo: 'all', people: P3() };
t('split: equal split of rent and shared costs', () => {
  const r = R.split(sp); assert.deepStrictEqual(r.errors, []);
  r.rows.forEach(x => { near(x.rent, 10000); near(x.shared, 2000); near(x.total, 12000); }); near(r.groupTotal, 36000); near(r.perBedroom, 10000); near(r.sharesSum, 100, 0.001);
});
t('split: allocate reconciles rounding exactly (largest remainder)', () => {
  assert.deepStrictEqual(R.allocate(10000, [1, 1, 1], 0.01), [3333.34, 3333.33, 3333.33]);
  assert.deepStrictEqual(R.allocate(10000, [1, 1, 1], 10), [3340, 3330, 3330]);
  const a = R.allocate(12345.67, [37, 33, 30], 0.01); near(a.reduce((x, y) => x + y, 0), 12345.67, 0.0001);
  const r = R.split(Object.assign({}, sp, { rent: 10000, utilities: 0, internet: 0, maintenance: 0 })); near(r.rows.reduce((x, y) => x + y.total, 0), 10000, 0.0001);
});
t('split: custom percentages, shared costs equal or same as rent', () => {
  const pp = P3([{ pct: 40 }, { pct: 35 }, { pct: 25 }]);
  let r = R.split(Object.assign({}, sp, { method: 'percent', people: pp, sharedBasis: 'rent' }));
  assert.deepStrictEqual(r.rows.map(x => x.rent), [12000, 10500, 7500]); assert.deepStrictEqual(r.rows.map(x => x.shared), [2400, 2100, 1500]); assert.deepStrictEqual(r.rows.map(x => x.total), [14400, 12600, 9000]);
  r = R.split(Object.assign({}, sp, { method: 'percent', people: pp, sharedBasis: 'equal' })); assert.deepStrictEqual(r.rows.map(x => x.shared), [2000, 2000, 2000]);
});
t('split: percentages must add up to 100', () => {
  const r = R.split(Object.assign({}, sp, { method: 'percent', people: P3([{ pct: 40 }, { pct: 35 }, { pct: 20 }]) }));
  assert.ok(r.errors.some(e => /add up to 95%/.test(e)));
  assert.deepStrictEqual(R.split(Object.assign({}, sp, { method: 'percent', people: P3([{ pct: 33.33 }, { pct: 33.33 }, { pct: 33.34 }]) })).errors, []);
});
t('split: bedroom-based by room size and features', () => {
  const base = Object.assign({}, sp, { rent: 37000, method: 'room', roomBasis: 'features', bathPct: 10, balconyPct: 5 });
  let r = R.split(Object.assign({}, base, { people: P3([{ size: 150 }, { size: 120 }, { size: 100 }]) })); assert.deepStrictEqual(r.rows.map(x => x.rent), [15000, 12000, 10000]);
  r = R.split(Object.assign({}, base, { people: P3([{ size: 150, bath: true }, { size: 120 }, { size: 100, balcony: true }]) }));
  near(r.rows[0].rent, 37000 * 165 / (165 + 120 + 105), 0.011); near(r.rows.reduce((a, x) => a + x.rent, 0), 37000, 0.0001);
  assert.ok(R.split(Object.assign({}, base, { people: P3([{ size: 150 }, { size: 0 }, { size: 100 }]) })).errors.length);
});
t('split: agreed room values, scaled with a warning when they differ from the rent', () => {
  const base = Object.assign({}, sp, { rent: 37000, method: 'room', roomBasis: 'agreed' });
  let r = R.split(Object.assign({}, base, { people: P3([{ agreed: 16000 }, { agreed: 12000 }, { agreed: 9000 }]) })); assert.deepStrictEqual(r.rows.map(x => x.rent), [16000, 12000, 9000]); assert.strictEqual(r.warnings.length, 0);
  r = R.split(Object.assign({}, base, { rent: 40000, people: P3([{ agreed: 16000 }, { agreed: 12000 }, { agreed: 9000 }]) })); assert.ok(r.warnings.some(w => /scaled/.test(w.msg))); near(r.rows.reduce((a, x) => a + x.rent, 0), 40000, 0.0001);
});
t('split: parking charged to one person; rounding step difference is reported', () => {
  let r = R.split(Object.assign({}, sp, { parking: 1500, parkingTo: 1 })); assert.deepStrictEqual(r.rows.map(x => x.parking), [0, 1500, 0]); near(r.groupTotal, 37500);
  r = R.split(Object.assign({}, sp, { parking: 1500, parkingTo: 'all' })); r.rows.forEach(x => near(x.parking, 500));
  r = R.split(Object.assign({}, sp, { rent: 10005, utilities: 0, internet: 0, maintenance: 0, step: 10 })); near(r.groupTotal, 10010); near(r.roundingDiff, -5); assert.ok(r.warnings.length);
});
t('split: validation', () => {
  assert.ok(R.split(Object.assign({}, sp, { rent: 0 })).errors.length); assert.ok(R.split(Object.assign({}, sp, { people: [{ name: 'A' }] })).errors.length);
  assert.ok(R.split(Object.assign({}, sp, { utilities: -1 })).errors.some(e => /negative/.test(e))); assert.ok(R.split(Object.assign({}, sp, { parkingTo: 5 })).errors.length);
});

const rvb = { price: 5000000, downPct: 20, loanRate: 8.5, tenure: 20, closingPct: 7, maintPct: 1, propTax: 0, costGrowth: 5, appreciation: 5, sellPct: 2, rent: 20000, rentGrowth: 5, depositMonths: 3, invest: 8, horizon: 10 };
t('rent vs buy: EMI and upfront cash', () => {
  const r = R.rentVsBuy(rvb); assert.deepStrictEqual(r.errors, []);
  near(r.loan, 4000000); near(r.emi, 34712.93); near(r.cashUpfront, 1350000); near(r.deposit, 60000); near(r.ownerMonthly, 4166.67);
  near(R.emi(1200000, 0, 10), 10000); near(r.grossYield, 4.8, 0.001);
});
t('rent vs buy: matches an independent month-by-month simulation (4 cases)', () => {
  const v = (o, b, rn) => { const r = R.rentVsBuy(Object.assign({}, rvb, o)); assert.deepStrictEqual(r.errors, []); near(r.buyerNet, b, 0.05); near(r.renterNet, rn, 0.05); return r; };
  v({}, 5181830.76, 5619420.75);
  v({ price: 8000000, downPct: 30, loanRate: 9, tenure: 25, closingPct: 6, maintPct: 0.8, propTax: 12000, costGrowth: 4, appreciation: 3, sellPct: 1.5, rent: 30000, rentGrowth: 6, depositMonths: 6, invest: 7, horizon: 15 }, 8823348.76, 11547675.44);
  v({ price: 3000000, downPct: 50, loanRate: 0, tenure: 10, closingPct: 5, maintPct: 0.5, costGrowth: 3, appreciation: 8, sellPct: 2, rent: 25000, rentGrowth: 4, depositMonths: 2, invest: 5, horizon: 5 }, 4461897.24, 2092050.5);
  const c4 = v({ price: 6000000, downPct: 100, loanRate: 8, tenure: 20, closingPct: 7, maintPct: 1, appreciation: 6, rent: 30000, depositMonths: 0, invest: 9, horizon: 12 }, 19767459.65, 18057307.9);
  near(c4.emi, 0); assert.strictEqual(c4.loan, 0);
});
t('rent vs buy: loan repaid before the end of the period', () => {
  const r = R.rentVsBuy(Object.assign({}, rvb, { price: 4000000, downPct: 25, loanRate: 9, tenure: 10, closingPct: 6, maintPct: 1, propTax: 5000, appreciation: 4, rent: 18000, depositMonths: 2, horizon: 15 }));
  near(r.loanBalance, 0); assert.ok(r.years.length === 15); near(r.years[14].loanBalance, 0); near(r.years[9].loanBalance, 0, 0.5);
});
t('rent vs buy: break-even appreciation makes both paths end level; verdict and crossing month', () => {
  const r = R.rentVsBuy(rvb); assert.strictEqual(r.better, 'rent'); assert.strictEqual(r.breakEvenMonth, null); assert.ok(r.breakEvenAppreciation > 5);
  const lvl = R.rentVsBuy(Object.assign({}, rvb, { appreciation: r.breakEvenAppreciation })); near(lvl.difference, 0, 1);
  const hi = R.rentVsBuy(Object.assign({}, rvb, { appreciation: 12 })); assert.strictEqual(hi.better, 'buy'); assert.ok(hi.breakEvenMonth > 0 && hi.breakEvenMonth <= 120);
});
t('rent vs buy: year table is consistent', () => {
  const r = R.rentVsBuy(rvb); assert.strictEqual(r.years.length, 10);
  near(r.years[0].rent, 20000); near(r.years[1].rent, 21000); near(r.years[9].rentPaid, r.rentPaid); near(r.years[9].buyerNet, r.buyerNet);
  near(r.saleProceeds, r.saleValue * 0.98, 0.02); assert.ok(r.years[0].loanBalance < 4000000);
});
t('rent vs buy: warnings and validation', () => {
  assert.ok(R.rentVsBuy(Object.assign({}, rvb, { price: 0 })).errors.length); assert.ok(R.rentVsBuy(Object.assign({}, rvb, { rent: 0 })).errors.length);
  assert.ok(R.rentVsBuy(Object.assign({}, rvb, { downPct: 120 })).errors.length); assert.ok(R.rentVsBuy(Object.assign({}, rvb, { horizon: 0 })).errors.length);
  assert.ok(R.rentVsBuy(Object.assign({}, rvb, { tenure: 41 })).errors.length); assert.ok(R.rentVsBuy(Object.assign({}, rvb, { maintPct: -1 })).errors.some(e => /negative/.test(e)));
  assert.deepStrictEqual(R.rentVsBuy(Object.assign({}, rvb, { appreciation: -3 })).errors, []);
  assert.ok(R.rentVsBuy(rvb).warnings.some(w => /not fully repaid/.test(w.msg)));
  assert.ok(R.rentVsBuy(Object.assign({}, rvb, { depositMonths: 100 })).warnings.some(w => /deposit/.test(w.msg)));
});

t('rent-to-income: ratios against take-home and gross, nothing labelled', () => {
  const r = R.rentToIncome({ rent: 20000, otherHousing: 5000, debts: 10000, takeHome: 80000, otherIncome: 10000, gross: 110000, target: 25 });
  assert.deepStrictEqual(r.errors, []);
  near(r.takeHome, 90000); near(r.rentToTakeHome, 20000 / 90000 * 100, 0.001); near(r.rentToGross, 20000 / 110000 * 100, 0.001);
  near(r.housingToTakeHome, 25000 / 90000 * 100, 0.001); near(r.obligationRatio, 35000 / 90000 * 100, 0.001); near(r.remainingAfterHousing, 55000);
  near(r.maxRentAtTarget, 22500); near(r.gapToTarget, -2500); near(r.incomeNeededAtTarget, 80000);
  assert.ok(!('verdict' in r) && !('affordable' in r));
});
t('rent-to-income: income needed for the rent at chosen shares; annual income; gross only', () => {
  const r = R.rentToIncome({ rent: 30000, takeHome: 960000, period: 'annual', target: 30 });
  near(r.takeHome, 80000); near(r.annualIncomeTake, 960000); near(r.rentToGross === null ? 0 : 0, 0);
  const n = r.need.filter(x => x.pct === 25)[0]; near(n.income, 120000); near(r.need.filter(x => x.pct === 40)[0].income, 75000);
  const g = R.rentToIncome({ rent: 15000, gross: 60000 }); assert.deepStrictEqual(g.errors, []); assert.strictEqual(g.rentToTakeHome, null); near(g.rentToGross, 25); assert.strictEqual(g.incomeBase, 'gross'); near(g.maxRentAtTarget, 18000);
});
t('rent-to-income: validation and warnings', () => {
  assert.ok(R.rentToIncome({ rent: 0, takeHome: 1000 }).errors.length); assert.ok(R.rentToIncome({ rent: 1000 }).errors.length);
  assert.ok(R.rentToIncome({ rent: 1000, takeHome: 5000, target: 0 }).errors.length); assert.ok(R.rentToIncome({ rent: 1000, takeHome: 5000, target: 101 }).errors.length);
  assert.ok(R.rentToIncome({ rent: 1000, takeHome: -5 }).errors.some(e => /negative/.test(e)));
  assert.ok(R.rentToIncome({ rent: 1000, takeHome: 9000, gross: 8000 }).warnings.length);
  assert.ok(R.rentToIncome({ rent: 1000, takeHome: 5000 }).target === 30);
});
console.log('\nAll ' + n + ' tests passed');
