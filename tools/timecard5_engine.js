/* Elecmetric Time Card Calculator, engine for Mode 05 (Salary & Pay Calculator). Builds on timecard_engine.js (TC). No DOM.
   An ESTIMATE from user-entered hours, rate and multipliers. It is not payroll and it does not calculate tax: any deduction is an amount or a percentage that the user types.
   Money is exact (BigInt). Each pay part is worked out from exact minutes and rounded once to 0.01, half up. */
(function (root) {
  'use strict';
  var TC = root.TC || (typeof require === 'function' ? require('./timecard_engine.js') : null);
  /* pay periods and how many such periods make a 52-week year: the stated assumption behind the weekly, monthly and annual equivalents */
  var PERIODS = { weekly: { label: 'Weekly', perYear: 52 }, biweekly: { label: 'Biweekly (every 2 weeks)', perYear: 26 }, semimonthly: { label: 'Semi-monthly (twice a month)', perYear: 24 }, monthly: { label: 'Monthly', perYear: 12 } };
  var MAXADJ = 5;
  function rdiv(a, b) { return (a * 2n + b) / (b * 2n); } /* a/b rounded half up, a >= 0, b > 0 */
  function frac(text, maxFrac) { return TC.parseDec(text, maxFrac); }

  /* inp: { rate, reg, ot, dt (hours as text: 8, 7.5, 7:30), mult, dtMult, period, days (optional whole number of days worked), adj: [{ label, kind: 'ded'|'add', how: 'amt'|'pct', value }] } */
  function computePay(inp) {
    var errs = [], warns = [], mins = {}, i;
    var rate = String(inp.rate || '').trim() === '' ? null : frac(inp.rate, 4);
    if (String(inp.rate || '').trim() === '') errs.push('Enter the hourly rate.'); else if (!rate) errs.push('Hourly rate. Enter a plain number such as 500 or 18.75.');
    [['reg', 'Regular hours'], ['ot', 'Overtime hours'], ['dt', 'Double-time hours']].forEach(function (x) {
      var r = TC.parseHoursToMin(inp[x[0]]); if (r.ok === false) { errs.push(x[1] + '. ' + r.error); mins[x[0]] = 0; } else mins[x[0]] = r.empty ? 0 : r.min;
    });
    var m1 = frac(String(inp.mult === undefined || String(inp.mult).trim() === '' ? '1.5' : inp.mult), 4), m2 = frac(String(inp.dtMult === undefined || String(inp.dtMult).trim() === '' ? '2' : inp.dtMult), 4);
    if (!m1 || m1.n < m1.d) { errs.push('Overtime multiplier. Enter a number of 1 or more, such as 1.5.'); m1 = null; }
    else if (!m2 || m2.n * m1.d < m1.n * m2.d) { errs.push('Double-time multiplier. Enter a number that is at least the overtime multiplier, such as 2.'); m2 = null; }
    var per = PERIODS[inp.period]; if (!per) errs.push('Choose the pay period.');
    var days = null; if (String(inp.days || '').trim() !== '') { if (!/^\d{1,3}$/.test(String(inp.days).trim()) || +String(inp.days).trim() < 1) errs.push('Days worked. Enter a whole number of days, such as 5.'); else days = +String(inp.days).trim(); }
    var adj = [];
    (inp.adj || []).forEach(function (a, k) {
      if (String(a.value || '').trim() === '') return;
      var v = frac(a.value, 4), nm = 'Row ' + (k + 1) + ' (' + (String(a.label || '').trim() || (a.kind === 'add' ? 'Addition' : 'Deduction')) + '). ';
      if (!v) { errs.push(nm + 'Enter a plain number.'); return; }
      if (a.how === 'amt' && v.d > 100n) { errs.push(nm + 'An amount has at most 2 decimal places.'); return; }
      if (a.how === 'pct' && v.n > 100n * v.d) { errs.push(nm + 'A percentage must be 100 or less.'); return; }
      adj.push({ label: String(a.label || '').trim() || (a.kind === 'add' ? 'Addition' : 'Deduction'), kind: a.kind === 'add' ? 'add' : 'ded', how: a.how === 'pct' ? 'pct' : 'amt', v: v, value: String(a.value).trim() });
    });
    if (errs.length) return { errors: errs, warnings: warns };
    var reg = TC.payCents(mins.reg, rate, null), ot = TC.payCents(mins.ot, rate, m1), dt = TC.payCents(mins.dt, rate, m2), G = reg + ot + dt;
    var annual = G * BigInt(per.perYear), eq = { weekly: rdiv(annual, 52n), monthly: rdiv(annual, 12n), annual: annual, daily: days ? rdiv(G, BigInt(days)) : null };
    var ded = 0n, add = 0n;
    adj.forEach(function (a) { a.cents = a.how === 'amt' ? a.v.n * 100n / a.v.d : rdiv(G * a.v.n, 100n * a.v.d); if (a.kind === 'ded') ded += a.cents; else add += a.cents; });
    var net = G - ded + add, total = mins.reg + mins.ot + mins.dt;
    if (ded > G) warns.push('The deductions are more than the gross pay.');
    if (G === 0n) warns.push('The gross pay is zero. Enter some hours.');
    return { errors: [], warnings: warns, mins: mins, totalMin: total, regCents: reg, otCents: ot, dtCents: dt, grossCents: G, equivalents: eq, perYear: per.perYear, adj: adj, dedCents: ded, addCents: add, netCents: net, avgPerHourCents: total > 0 ? rdiv(G * 60n, BigInt(total)) : null };
  }

  /* Hourly rate from a salary: amount per year, month or week, hours per week, weeks per year (52 unless changed). Exact, shown to 4 decimals. */
  function deriveRate(inp) {
    var a = frac(inp.amount, 4), h = frac(inp.hpw, 4), w = frac(String(inp.wpy === undefined || String(inp.wpy).trim() === '' ? '52' : inp.wpy), 4), errs = [];
    if (!a || a.n === 0n) errs.push('Salary. Enter a plain number greater than 0.');
    if (!h || h.n === 0n || h.n > 168n * h.d) errs.push('Hours per week. Enter a number from 0.0001 to 168.');
    if (!w || w.n === 0n || w.n > 53n * w.d) errs.push('Weeks per year. Enter a number up to 53, such as 52.');
    if (['year', 'month', 'week'].indexOf(inp.per) < 0) errs.push('Choose whether the salary is per year, month or week.');
    if (errs.length) return { ok: false, errors: errs };
    var num, den;
    if (inp.per === 'week') { num = a.n * h.d; den = a.d * h.n; }
    else { num = a.n * h.d * w.d * (inp.per === 'month' ? 12n : 1n); den = a.d * h.n * w.n; }
    var r4 = rdiv(num * 10000n, den), ip = (r4 / 10000n).toString(), fp = (r4 % 10000n).toString(); while (fp.length < 4) fp = '0' + fp;
    fp = fp.replace(/0+$/, ''); while (fp.length < 2) fp += '0';
    return { ok: true, errors: [], r4: r4, text: ip + '.' + fp };
  }
  root.TC5 = { PERIODS: PERIODS, MAXADJ: MAXADJ, computePay: computePay, deriveRate: deriveRate };
  if (typeof module === 'object' && module.exports) module.exports = root.TC5;
})(typeof self !== 'undefined' ? self : this);
