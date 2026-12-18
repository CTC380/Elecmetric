/* Elecmetric Time Card Calculator, engine for Mode 06 (Timesheet Report & Export): the whole timesheet in one model.
   Clock times, itemised breaks (Mode 03: TC3), workweeks inside a pay period (Mode 02: TC2), overtime and double-time (Mode 04: TC4) and pay (TC.payCents).
   Nothing new is calculated here that the other modes do not already do; this file only puts the parts together so one report can be printed and exported.
   An estimate from user-entered times and rules. Not payroll. No tax. */
(function (root) {
  'use strict';
  var TC = root.TC || (typeof require === 'function' ? require('./timecard_engine.js') : null);
  var T2 = root.TC2 || (typeof require === 'function' ? require('./timecard2_engine.js') : null);
  var T3 = root.TC3 || (typeof require === 'function' ? require('./timecard3_engine.js') : null);
  var T4 = root.TC4 || (typeof require === 'function' ? require('./timecard4_engine.js') : null);

  /* inp: { start (day number), days: [{ shifts: [{in,out}], breaks: [{type,min,label,paid}] } x n], wkStart, roundStep, roundMode,
            method: 'none'|'daily'|'weekly'|'combined', dailyOT, dailyDT, weeklyOT, weeklyDT (hours as text), mult, dtMult, rate (optional) } */
  function computeTimesheet(inp) {
    var o = { roundStep: inp.roundStep || 0, roundMode: inp.roundMode || 'nearest' }, n = inp.days.length, days = inp.days.map(function (d) { return T3.computeDay3(d, o); });
    var st = T4.parseSettings(inp), errs = st.errs.slice(), groups = T2.workweeks(inp.start, n, inp.wkStart || 0), k;
    var T = { elapsed: 0, brkDeducted: 0, brkPaid: 0, net: 0, reg: 0, ot: 0, dt: 0, dailyOT: 0, dailyDT: 0, weeklyOT: 0, weeklyDT: 0, counted: 0, errorDays: 0, incompleteDays: 0 };
    var byType = {}, order = [];
    T3.ORDER.slice(0, 4).forEach(function (id) { byType[id] = { key: id, label: T3.TYPES[id].label, paid: T3.TYPES[id].paid, min: 0 }; order.push(id); });
    groups.forEach(function (g, gi) {
      var mins = [], i, d, a;
      for (i = 0; i < g.count; i++) { d = days[g.from + i]; mins.push(d.status === 'ok' || d.status === 'partial' ? d.net : 0); }
      a = T4.allocateWeek(mins, st.cfg); g.days = []; g.totals = { elapsed: 0, brkDeducted: 0, brkPaid: 0, net: 0, reg: 0, ot: 0, dt: 0, dailyOT: 0, dailyDT: 0, weeklyOT: 0, weeklyDT: 0 };
      for (i = 0; i < g.count; i++) {
        d = days[g.from + i]; d.dayNum = inp.start + g.from + i; d.week = gi; d.reg = a[i].reg; d.ot = a[i].ot; d.dt = a[i].dt; d.dailyOT = a[i].dailyOT; d.dailyDT = a[i].dailyDT; d.weeklyOT = a[i].weeklyOT; d.weeklyDT = a[i].weeklyDT; g.days.push(d);
        if (d.status === 'ok' || d.status === 'partial') {
          ['elapsed', 'brkDeducted', 'brkPaid', 'net', 'reg', 'ot', 'dt', 'dailyOT', 'dailyDT', 'weeklyOT', 'weeklyDT'].forEach(function (f) { g.totals[f] += d[f]; T[f] += d[f]; }); T.counted++;
          d.breaks.forEach(function (b) { var key = b.type === 'cu' ? 'cu:' + b.label.toLowerCase() + ':' + (b.paid ? 'p' : 'u') : b.type; if (!byType[key]) { byType[key] = { key: key, label: b.label, paid: b.paid, min: 0 }; order.push(key); } byType[key].min += b.min; });
        }
        if (d.status === 'error') T.errorDays++; if (d.status === 'incomplete' || d.status === 'partial') T.incompleteDays++;
      }
    });
    var pay = null;
    if (String(inp.rate || '').trim() !== '') {
      var rate = TC.parseDec(inp.rate, 4);
      if (!rate) errs.push('Hourly rate. Enter a plain number such as 500 or 18.75.');
      else {
        var m1 = TC.parseDec(inp.mult === undefined || String(inp.mult).trim() === '' ? '1.5' : inp.mult, 4), m2 = TC.parseDec(inp.dtMult === undefined || String(inp.dtMult).trim() === '' ? '2' : inp.dtMult, 4);
        if (!m1 || m1.n < m1.d) errs.push('Overtime multiplier. Enter a number of 1 or more, such as 1.5.');
        else if (!m2 || m2.n * m1.d < m1.n * m2.d) errs.push('Double-time multiplier. Enter a number that is at least the overtime multiplier, such as 2.');
        else {
          var f = function (t) { var a = TC.payCents(t.reg, rate, null), b = TC.payCents(t.ot, rate, m1), c = TC.payCents(t.dt, rate, m2); return { regCents: a, otCents: b, dtCents: c, totalCents: a + b + c }; };
          pay = f(T); pay.perWeek = groups.map(function (g) { return f(g.totals); });
        }
      }
    }
    return { days: days, groups: groups, totals: T, errors: errs, pay: pay, method: st.method, th: st.th, byType: order.map(function (key) { return byType[key]; }) };
  }
  root.TC6 = { computeTimesheet: computeTimesheet };
  if (typeof module === 'object' && module.exports) module.exports = root.TC6;
})(typeof self !== 'undefined' ? self : this);
