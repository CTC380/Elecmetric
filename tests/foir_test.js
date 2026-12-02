/* India FOIR calculator, Mode 03: engine tests. Run: node tests/foir_test.js */
'use strict';
var E = require('../tools/dti_engine.js'), pass = 0, fail = 0;
function t(n, ok, x) { if (ok) pass++; else { fail++; console.log('FAIL: ' + n + (x ? ' -> ' + x : '')); } }
function inc(id, role, amount, o) { o = o || {}; return { id: id, label: id, role: role, amount: amount, freq: o.freq || 'monthly', pct: o.pct, include: o.include !== false }; }
function deb(id, amount, o) { o = o || {}; return { id: id, label: id, amount: amount, freq: o.freq || 'monthly', months: o.months, include: o.include !== false }; }
function run(incomes, debts, x) { var i = Object.assign({ basis: 'net', ignoreMonths: '0', limit: '', emiMode: 'known', emi: '', loan: '', rate: '', tenure: '', unit: 'years', incomes: incomes, debts: debts }, x || {}); return { i: i, r: E.computeFoir(i) }; }
function pc(h) { return E.fmtPct(h); }
var base = [inc('net', 'net', '1,00,000'), inc('gross', 'gross', '1,20,000')], dbt = [deb('home', '20,000'), deb('car', '8,000'), deb('pl', '5,000')];

var a = run(base, dbt);
t('existing FOIR 33 % on net basis', pc(a.r.existingH) === '33.00', pc(a.r.existingH));
t('alt gross basis 27.50 %', a.r.altBasis === 'gross' && pc(a.r.altH) === '27.50', pc(a.r.altH));
t('both salaries warning', a.r.warnings.some(function (w) { return /Both net and gross/.test(w); }));
a = run(base, dbt, { basis: 'gross' }); t('existing FOIR 27.50 % on gross basis', pc(a.r.existingH) === '27.50'); t('alt is net 33 %', a.r.altBasis === 'net' && pc(a.r.altH) === '33.00');
a = run(base, dbt, { emi: '10,000', limit: '50' });
t('after proposed EMI 43 %', pc(a.r.newH) === '43.00');
t('capacity 50,000', a.r.capacityC === 5000000n); t('remaining 17,000', a.r.remainingC === 1700000n);
t('after EMI within 50 %, gap 7,000', a.r.newWithin && a.r.emiGapC === 700000n);
a = run(base, dbt, { emi: '20,000', limit: '50' }); t('EMI 20,000 breaches 50 %: 53 %, over by 3 pts, short 3,000', !a.r.newWithin && pc(a.r.newH) === '53.00' && pc(a.r.newOverH) === '3.00' && a.r.emiGapC === -300000n);
a = run(base, dbt, { limit: '30' }); t('existing 33 % above 30 % limit', !a.r.existingWithin && a.r.remainingC === -300000n && a.r.remainingFloorC === 0n);
a = run(base, dbt); t('no limit: no capacity, no error', a.r.ok && a.r.limH === null && a.r.capacityC === undefined);
// recognition share, e.g. rental counted at 50 %
a = run([inc('net', 'net', '1,00,000'), inc('rent', 'other', '20,000', { pct: '50' })], [deb('home', '22,000')]);
t('rental at 50 % adds 10,000: income 1,10,000, FOIR 20 %', a.r.incMonthC === 11000000n && pc(a.r.existingH) === '20.00', pc(a.r.existingH));
a = run([inc('net', 'net', '1,00,000'), inc('rent', 'other', '20,000', { pct: '0' })], [deb('home', '20,000')]); t('0 % recognition not counted', pc(a.r.existingH) === '20.00');
a = run([inc('net', 'net', '1,00,000'), inc('rent', 'other', '20,000', { pct: '150' })], []); t('recognition above 100 is an error', !a.r.ok && a.r.errors[0].id === 'rent-pct');
// ignore loans ending soon
a = run([inc('net', 'net', '1,00,000')], [deb('car', '10,000', { months: '4' }), deb('home', '20,000', { months: '200' })], { ignoreMonths: '6' });
t('loan with 4 months left ignored under a 6-month rule', pc(a.r.existingH) === '20.00' && /ignored/.test(a.r.lines[1].why), pc(a.r.existingH));
a = run([inc('net', 'net', '1,00,000')], [deb('car', '10,000', { months: '4' }), deb('home', '20,000')], { ignoreMonths: '3' }); t('4 months left counted under a 3-month rule', pc(a.r.existingH) === '30.00');
a = run([inc('net', 'net', '1,00,000')], [deb('car', '10,000', { months: '6' })], { ignoreMonths: '6' }); t('exactly 6 months left is ignored', pc(a.r.existingH) === '0.00');
a = run([inc('net', 'net', '1,00,000')], [deb('car', '10,000', { months: '2' })], { ignoreMonths: '0' }); t('rule off: counted', pc(a.r.existingH) === '10.00');
a = run([inc('net', 'net', '1,00,000')], [deb('car', '10,000', { months: '2.5' })]); t('fractional months is an error', !a.r.ok && a.r.errors[0].id === 'car-mo');
// frequencies
a = run([inc('net', 'net', '12,00,000', { freq: 'annual' })], [deb('ins', '6,000', { freq: 'quarterly' })]); t('annual income 12,00,000 = 1,00,000 / month; quarterly 6,000 = 2,000', a.r.incMonthC === 10000000n && pc(a.r.existingH) === '2.00');
// zero income, invalid
a = run([inc('net', 'net', '0')], [deb('car', '1000')]); t('zero income cannot calculate', a.r.ok && !!a.r.cannot && a.r.existingH === undefined);
a = run([inc('gross', 'gross', '50,000')], [deb('car', '1000')]); t('gross-only income on the net basis cannot calculate', !!a.r.cannot);
a = run([inc('net', 'net', '-1')], []); t('negative income error', !a.r.ok);
a = run([inc('net', 'net', '1000')], [deb('car', '-5')]); t('negative EMI error', !a.r.ok);
a = run([inc('net', 'net', '1000')], [], { limit: '101' }); t('limit above 100 error', !a.r.ok && a.r.errors[0].id === 'limit');
a = run([inc('net', 'net', '1000')], [], { tenure: '0', rate: '9' }); t('tenure 0 error', !a.r.ok && a.r.errors[0].id === 'tenure');
a = run([inc('net', 'net', '1000')], [], { tenure: '60', rate: '9' }); t('tenure 60 years error', !a.r.ok);
a = run([inc('net', 'net', '1000')], [], { rate: 'x' }); t('bad rate error', !a.r.ok && a.r.errors[0].id === 'rate');
// loan maths vs floating point
function fEmi(P, rAnn, n) { var r = rAnn / 1200; return r === 0 ? P / n : P * r * Math.pow(1 + r, n) / (Math.pow(1 + r, n) - 1); }
function fLoan(E_, rAnn, n) { var r = rAnn / 1200; return r === 0 ? E_ * n : E_ * (1 - Math.pow(1 + r, -n)) / r; }
a = run([inc('net', 'net', '1,00,000')], [], { emiMode: 'calc', loan: '20,00,000', rate: '9', tenure: '20', unit: 'years' });
t('EMI for 20 lakh at 9 % over 20 years', Math.abs(Number(a.r.emiC) / 100 - fEmi(2000000, 9, 240)) < 0.01, String(a.r.emiC));
t('that EMI is about 17,995', Math.abs(Number(a.r.emiC) / 100 - 17995) < 1);
a = run(base, dbt, { limit: '50', rate: '9', tenure: '20', unit: 'years' });
t('eligible loan for 17,000 EMI at 9 % / 20 years', Math.abs(Number(a.r.eligC) / 100 - fLoan(17000, 9, 240)) < 0.02, String(a.r.eligC));
t('about 18,89,000', Math.abs(Number(a.r.eligC) / 100 - 1889000) < 1500);
t('verify list passes', E.verifyFoir(a.i, a.r).every(function (c) { return c.ok; }), JSON.stringify(E.verifyFoir(a.i, a.r)));
a = run(base, dbt, { limit: '50', rate: '0', tenure: '10', unit: 'years' }); t('zero rate: loan = EMI × months', a.r.eligC === 1700000n * 120n);
a = run(base, dbt, { limit: '50', rate: '9', tenure: '240', unit: 'months' }); t('months unit equals years unit', Math.abs(Number(a.r.eligC) / 100 - fLoan(17000, 9, 240)) < 0.02);
a = run(base, dbt, { limit: '30', rate: '9', tenure: '20' }); t('no capacity: eligible loan 0', a.r.eligC === 0n);
a = run(base, dbt, { limit: '50' }); t('no rate/tenure: no eligibility', a.r.eligC === undefined);
a = run(base, dbt, { limit: '50', emiMode: 'calc', loan: '10,00,000' }); t('calc mode with missing rate: note, no EMI', a.r.emiC === null && /Enter the loan amount/.test(a.r.emiNote) && a.r.newH === undefined);
a = run(base, dbt, { limit: '50', emiMode: 'calc', loan: '10,00,000', rate: '9', tenure: '15' }); t('calc mode EMI feeds FOIR after', a.r.emiC > 0n && a.r.newH > a.r.existingH && /calculated/.test(a.r.emiNote));
a = run([inc('net', 'net', '3')], [deb('x', '1')]); t('1/3 = 33.33', pc(a.r.existingH) === '33.33');
a = run([inc('net', 'net', '1000')], [deb('x', '2500')]); t('250 % with warning', pc(a.r.existingH) === '250.00' && a.r.warnings.some(function (w) { return /above 100/.test(w); }));
a = run(base, dbt, { limit: '33', emi: '1' }); t('exactly at limit is within', a.r.existingWithin && a.r.remainingC === 0n);
console.log((fail ? 'FAILED ' : 'OK ') + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
