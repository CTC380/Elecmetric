/* Elecmetric Time Card Calculator, engine for Mode 04 (Overtime Calculator). Builds on timecard_engine.js (TC) and timecard2_engine.js (TC2: periods and workweeks). No DOM.
   A configurable rule engine, not a fixed formula. Nothing here is a legal default: every threshold and multiplier is supplied by the user.

   THE ALLOCATION RULE (the explicit rule the Time Card CEO decision asks for). Every worked minute becomes exactly one of regular, overtime or double-time.
   Minutes are taken in clock order inside each workweek (the counter below restarts at the start of every workweek).
     Step 1, daily tiers (used when the method is Daily or Combined): minute number k of a day (counting from 0)
             is double-time if k >= the daily double-time threshold, else overtime if k >= the daily overtime threshold, else it goes on to step 2.
     Step 2, weekly tiers (used when the method is Weekly or Combined): only a minute that step 1 left as straight time is counted by the week's straight-time counter c.
             It is double-time if c >= the weekly double-time threshold, else overtime if c >= the weekly overtime threshold, else regular. Then c goes up by one.
   So a minute already paid at a daily premium is never counted again towards a weekly threshold, and no minute can be counted twice.
   Whatever the settings, regular + overtime + double-time = total worked. */
(function (root) {
  'use strict';
  var TC = root.TC || (typeof require === 'function' ? require('./timecard_engine.js') : null);
  var T2 = root.TC2 || (typeof require === 'function' ? require('./timecard2_engine.js') : null);
  var INF = 1e15;

  /* One day. h = minutes worked, c = straight-time minutes already counted this workweek, cfg = thresholds in minutes (null = not set) already restricted to the method. */
  function allocateDay(h, c, cfg) {
    var tO = cfg.dailyOT, tD = cfg.dailyDT, wO = cfg.weeklyOT, wD = cfg.weeklyDT;
    var dtD = tD !== null ? Math.max(0, h - tD) : 0;
    var otD = tO !== null ? Math.max(0, Math.min(h, tD !== null ? tD : INF) - tO) : 0;
    var cand = h - dtD - otD, end = c + cand;
    var dtW = wD !== null ? Math.max(0, end - Math.max(c, wD)) : 0;
    var otW = wO !== null ? Math.max(0, Math.min(end, wD !== null ? wD : INF) - Math.max(c, wO)) : 0;
    return { reg: cand - dtW - otW, ot: otD + otW, dt: dtD + dtW, dailyOT: otD, dailyDT: dtD, weeklyOT: otW, weeklyDT: dtW, c: end };
  }
  /* A list of day totals (minutes) for one workweek. */
  function allocateWeek(mins, cfg) {
    var c = 0, out = [], i, r; for (i = 0; i < mins.length; i++) { r = allocateDay(mins[i], c, cfg); c = r.c; out.push(r); } return out;
  }
  function restrict(method, t) {
    var d = method === 'daily' || method === 'combined', w = method === 'weekly' || method === 'combined';
    return { dailyOT: d ? t.dailyOT : null, dailyDT: d ? t.dailyDT : null, weeklyOT: w ? t.weeklyOT : null, weeklyDT: w ? t.weeklyDT : null };
  }

  /* Hours for one day typed as 8, 7.5 or 7:30 (blank = 0). */
  function parseDayHours(text) {
    var r = TC.parseHoursToMin(text); if (r.ok === false) return r; if (r.empty) return { ok: true, min: 0, empty: true };
    if (r.min > 1440) return { ok: false, error: 'A day has only 24 hours.' }; return { ok: true, min: r.min };
  }

  /* inp: { start (day number), hours: [text x n], wkStart, method: 'daily'|'weekly'|'combined', dailyOT, dailyDT, weeklyOT, weeklyDT (hours as text), mult, dtMult, rate } */
  /* Reads and checks the four thresholds and the method (also shared by Mode 06). method 'none' means no overtime at all. */
  function parseSettings(inp) {
    var method = inp.method || 'combined', errs = [], th = {}, names = { dailyOT: 'Regular hours per day', dailyDT: 'Daily double-time threshold', weeklyOT: 'Regular hours per week', weeklyDT: 'Weekly double-time threshold' }, k;
    ['dailyOT', 'dailyDT', 'weeklyOT', 'weeklyDT'].forEach(function (key) {
      var r = TC.parseHoursToMin(inp[key]); if (r.ok === false) { errs.push(names[key] + '. ' + r.error); th[key] = null; } else th[key] = r.empty ? null : r.min;
    });
    if (th.dailyOT !== null && th.dailyDT !== null && th.dailyDT < th.dailyOT) errs.push('The daily double-time threshold (' + TC.fmtHM(th.dailyDT) + ') cannot be lower than the daily overtime threshold (' + TC.fmtHM(th.dailyOT) + ').');
    if (th.weeklyOT !== null && th.weeklyDT !== null && th.weeklyDT < th.weeklyOT) errs.push('The weekly double-time threshold (' + TC.fmtHM(th.weeklyDT) + ') cannot be lower than the weekly overtime threshold (' + TC.fmtHM(th.weeklyOT) + ').');
    if (method === 'none') return { errs: errs, th: th, method: method, cfg: { dailyOT: null, dailyDT: null, weeklyOT: null, weeklyDT: null } };
    var anyD = th.dailyOT !== null || th.dailyDT !== null, anyW = th.weeklyOT !== null || th.weeklyDT !== null;
    if (method === 'daily' && !anyD && !errs.length) errs.push('The Daily method needs a regular hours per day (or a daily double-time threshold).');
    if (method === 'weekly' && !anyW && !errs.length) errs.push('The Weekly method needs a regular hours per week (or a weekly double-time threshold).');
    if (method === 'combined' && !anyD && !anyW && !errs.length) errs.push('Enter at least one threshold for the Combined method.');
    var cfg = errs.length ? { dailyOT: null, dailyDT: null, weeklyOT: null, weeklyDT: null } : restrict(method, th);
    return { errs: errs, th: th, method: method, cfg: cfg };
  }
  function computeOvertime(inp) {
    var n = inp.hours.length, st = parseSettings(inp), method = st.method, errs = st.errs, cfg = st.cfg;
        var groups = T2.workweeks(inp.start, n, inp.wkStart || 0), days = [], T = { total: 0, reg: 0, ot: 0, dt: 0, dailyOT: 0, dailyDT: 0, weeklyOT: 0, weeklyDT: 0, errorDays: 0 };
    groups.forEach(function (g, gi) {
      var mins = [], parsed = [], i;
      for (i = 0; i < g.count; i++) { var p = parseDayHours(inp.hours[g.from + i]); parsed.push(p); mins.push(p.ok ? p.min : 0); }
      var al = allocateWeek(mins, cfg); g.days = []; g.totals = { total: 0, reg: 0, ot: 0, dt: 0, dailyOT: 0, dailyDT: 0, weeklyOT: 0, weeklyDT: 0 };
      for (i = 0; i < g.count; i++) {
        var d = { dayNum: inp.start + g.from + i, ok: parsed[i].ok, error: parsed[i].ok ? '' : parsed[i].error, total: mins[i], reg: al[i].reg, ot: al[i].ot, dt: al[i].dt, dailyOT: al[i].dailyOT, dailyDT: al[i].dailyDT, weeklyOT: al[i].weeklyOT, weeklyDT: al[i].weeklyDT };
        g.days.push(d); days.push(d); if (!d.ok) T.errorDays++;
        ['total', 'reg', 'ot', 'dt', 'dailyOT', 'dailyDT', 'weeklyOT', 'weeklyDT'].forEach(function (f) { g.totals[f] += d[f]; T[f] += d[f]; });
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
    return { groups: groups, days: days, totals: T, errors: errs, pay: pay, cfg: cfg, method: method };
  }
  root.TC4 = { parseSettings: parseSettings, allocateDay: allocateDay, allocateWeek: allocateWeek, restrict: restrict, parseDayHours: parseDayHours, computeOvertime: computeOvertime };
  if (typeof module === 'object' && module.exports) module.exports = root.TC4;
})(typeof self !== 'undefined' ? self : this);
