/* Elecmetric Time Card Calculator, engine for Mode 02 (Biweekly & Custom Period Timesheet).
   Builds on tools/timecard_engine.js (TC) and tools/date_engine.js (ElecDate). No DOM.
   A pay period and a workweek are different things: weekly overtime is always worked out inside each WORKWEEK
   (the 7 days that start on the chosen weekday), even when the pay period is 14 days, a month or a custom range. */
(function (root) {
  'use strict';
  var TC = root.TC || (typeof require === 'function' ? require('./timecard_engine.js') : null);
  var DT = root.ElecDate || (typeof require === 'function' ? require('./date_engine.js') : null);
  var MAXDAYS = 62;
  function wd(d) { return (((d + 4) % 7) + 7) % 7; } /* 0 = Sunday; 1970-01-01 (day 0) was a Thursday */
  var TYPES = { daily: 'Daily (1 day)', weekly: 'Weekly (7 days)', biweekly: 'Biweekly (14 days)', semimonthly: 'Semi-monthly (to the 15th or month end)', monthly: 'Monthly (calendar month)', custom: 'Custom dates' };

  /* The date range for a period type. start/end are day numbers (days since 1970-01-01). */
  function periodRange(type, start, end) {
    if (typeof start !== 'number' || !isFinite(start)) return { ok: false, error: 'Choose the first date of the period.' };
    var c = DT.fromDays(start), n, s = start;
    if (type === 'daily') n = 1; else if (type === 'weekly') n = 7; else if (type === 'biweekly') n = 14;
    else if (type === 'semimonthly') n = (c.d <= 15 ? DT.toDays(c.y, c.m, 15) : DT.toDays(c.y, c.m, DT.dim(c.y, c.m))) - start + 1;
    else if (type === 'monthly') { s = DT.toDays(c.y, c.m, 1); n = DT.dim(c.y, c.m); }
    else if (type === 'custom') {
      if (typeof end !== 'number' || !isFinite(end)) return { ok: false, error: 'Choose the last date of the period.' };
      n = end - start + 1; if (n < 1) return { ok: false, error: 'The last date is before the first date.' };
      if (n > MAXDAYS) return { ok: false, error: 'A period can be up to ' + MAXDAYS + ' days. Yours is ' + n + ' days; split it into two periods.' };
    } else return { ok: false, error: 'Unknown period type.' };
    return { ok: true, start: s, n: n, end: s + n - 1 };
  }

  /* Splits n consecutive days starting at `start` into workweeks that begin on weekday `wkStart` (0 = Sunday ... 6 = Saturday). */
  function workweeks(start, n, wkStart) {
    var g = [], i;
    for (i = 0; i < n; i++) { if (i === 0 || wd(start + i) === wkStart) g.push({ from: i, count: 0 }); g[g.length - 1].count++; }
    g.forEach(function (w) { w.partial = w.count < 7; w.startsMid = w.from === 0 && wd(start) !== wkStart; });
    return g;
  }

  /* inp: { start, days: [{shifts, brk} x n], wkStart, breaksPaid, roundStep, roundMode, method, daily, weekly, mult, rate } */
  function computePeriod(inp) {
    var n = inp.days.length, groups = workweeks(inp.start, n, inp.wkStart || 0), all = [], T = { elapsed: 0, brkDeducted: 0, brkPaid: 0, net: 0, reg: 0, ot: 0, counted: 0, errorDays: 0, incompleteDays: 0 }, errs = [], k;
    groups.forEach(function (g, gi) {
      var r = TC.computeWeek({ days: inp.days.slice(g.from, g.from + g.count), breaksPaid: inp.breaksPaid, roundStep: inp.roundStep, roundMode: inp.roundMode, method: inp.method, daily: inp.daily, weekly: inp.weekly, rate: '' });
      if (gi === 0) errs = r.errors.slice();
      g.days = r.days; g.totals = r.totals;
      for (k in T) if (T.hasOwnProperty(k)) T[k] += r.totals[k];
      r.days.forEach(function (d, di) { d.dayNum = inp.start + g.from + di; all.push(d); });
    });
    var pay = null;
    if (String(inp.rate || '').trim() !== '') {
      var rate = TC.parseDec(inp.rate, 4), mult;
      if (!rate) errs.push('Hourly rate. Enter a plain number such as 500 or 18.75.');
      else {
        mult = TC.parseDec(inp.mult === undefined || String(inp.mult).trim() === '' ? '1.5' : inp.mult, 4);
        if (!mult || mult.n < mult.d) errs.push('Overtime multiplier. Enter a number of 1 or more, such as 1.5.');
        else {
          var rc = TC.payCents(T.reg, rate, null), oc = TC.payCents(T.ot, rate, mult);
          pay = { regCents: rc, otCents: oc, totalCents: rc + oc, perWeek: groups.map(function (g) { var a = TC.payCents(g.totals.reg, rate, null), b = TC.payCents(g.totals.ot, rate, mult); return { regCents: a, otCents: b, totalCents: a + b }; }) };
        }
      }
    }
    return { groups: groups, days: all, totals: T, errors: errs, pay: pay };
  }
  /* Repeats the first 7 days onto every later day (day i copies day i - 7, in order). Returns a new list. */
  function repeatPattern(days) { var out = days.map(function (d) { return d; }), i; for (i = 7; i < out.length; i++) out[i] = out[i - 7]; return out; }

  root.TC2 = { MAXDAYS: MAXDAYS, TYPES: TYPES, weekday: wd, periodRange: periodRange, workweeks: workweeks, computePeriod: computePeriod, repeatPattern: repeatPattern };
  if (typeof module === 'object' && module.exports) module.exports = root.TC2;
})(typeof self !== 'undefined' ? self : this);
