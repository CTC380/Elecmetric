/* Elecmetric Time Card Calculator, engine for Mode 03 (Break & Shift Calculator). Builds on tools/timecard_engine.js (TC). No DOM.
   H_net = H_elapsed - B_unpaid. Every break has a type; the type decides whether it is deducted. Paid breaks are never deducted.
   All breaks happen inside the time on the clock, so all breaks together cannot be longer than it. */
(function (root) {
  'use strict';
  var TC = root.TC || (typeof require === 'function' ? require('./timecard_engine.js') : null);
  var TYPES = { ul: { label: 'Unpaid lunch', paid: false }, pl: { label: 'Paid lunch', paid: true }, ur: { label: 'Unpaid rest break', paid: false }, pr: { label: 'Paid rest break', paid: true }, cu: { label: 'Custom break', paid: null } };
  var ORDER = ['ul', 'pl', 'ur', 'pr', 'cu'];

  /* day: { shifts: [{in, out} ...any number], breaks: [{ type: 'ul'|'pl'|'ur'|'pr'|'cu', min: 'text', label: 'text (custom)', paid: bool (custom) } ...] } */
  function computeDay3(day, o) {
    var r = TC.computeDay({ shifts: day.shifts || [], brk: '' }, o || {}), i, errs = [], bl = [], unpaid = 0, paid = 0;
    (day.breaks || []).forEach(function (b, i) {
      var bk = TC.parseBreak(b.min), t = TYPES[b.type], isPaid, label;
      if (bk.ok === false) { errs.push('Break ' + (i + 1) + '. ' + bk.error); return; }
      if (bk.min === 0) return;
      if (!t) { errs.push('Break ' + (i + 1) + '. Choose a break type.'); return; }
      isPaid = t.paid === null ? !!b.paid : t.paid; label = t.paid === null ? (String(b.label || '').trim() || 'Custom break') : t.label;
      bl.push({ type: b.type, label: label, min: bk.min, paid: isPaid }); if (isPaid) paid += bk.min; else unpaid += bk.min;
    });
    r.breaks = bl; r.brkPaid = 0; r.brkDeducted = 0; r.brk = 0;
    if (errs.length) { r.errors = r.errors.concat(errs); r.status = 'error'; r.elapsed = 0; r.net = 0; return r; }
    if (r.status === 'ok' || r.status === 'partial') {
      if (paid + unpaid > r.elapsed) { r.errors.push('The breaks add up to ' + TC.fmtHM(paid + unpaid) + ', more than the time on the clock (' + TC.fmtHM(r.elapsed) + ').'); r.status = 'error'; r.elapsed = 0; r.net = 0; return r; }
      r.brkPaid = paid; r.brkDeducted = unpaid; r.brk = paid + unpaid; r.net = r.elapsed - unpaid;
    } else if (bl.length && r.status !== 'error') r.warnings.push('Breaks were entered but there is no complete shift on this day, so they are ignored.');
    return r;
  }

  /* inp: { days: [{shifts, breaks} x n], roundStep, roundMode, method, daily, weekly, mult, rate } */
  function computeWeek3(inp) {
    var o = { roundStep: inp.roundStep || 0, roundMode: inp.roundMode || 'nearest' }, days = inp.days.map(function (d) { return computeDay3(d, o); }), errs = [], method = inp.method || 'none';
    var dm = TC.parseHoursToMin(inp.daily), wm = TC.parseHoursToMin(inp.weekly), dT = dm.ok && !dm.empty ? dm.min : null, wT = wm.ok && !wm.empty ? wm.min : null;
    if (dm.ok === false) errs.push('Daily overtime threshold. ' + dm.error); if (wm.ok === false) errs.push('Weekly overtime threshold. ' + wm.error);
    if (method === 'daily' && dT === null && dm.ok) errs.push('Enter the daily overtime threshold, or choose "No overtime".');
    if (method === 'weekly' && wT === null && wm.ok) errs.push('Enter the weekly overtime threshold, or choose "No overtime".');
    if (method === 'combined' && dT === null && wT === null && dm.ok && wm.ok) errs.push('Enter a daily threshold, a weekly threshold or both for the combined rule.');
    var nets = days.map(function (d) { return d.net; }), alloc = errs.length ? TC.allocate(nets, 'none', null, null) : TC.allocate(nets, method, dT, wT);
    var T = { elapsed: 0, brkDeducted: 0, brkPaid: 0, net: 0, reg: 0, ot: 0, counted: 0, errorDays: 0, incompleteDays: 0 }, byType = {}, order = [], i;
    ORDER.slice(0, 4).forEach(function (k) { byType[k] = { key: k, label: TYPES[k].label, paid: TYPES[k].paid, min: 0 }; order.push(k); });
    for (i = 0; i < days.length; i++) {
      var d = days[i]; d.reg = alloc[i].reg; d.ot = alloc[i].ot;
      if (d.status === 'ok' || d.status === 'partial') {
        T.elapsed += d.elapsed; T.brkDeducted += d.brkDeducted; T.brkPaid += d.brkPaid; T.net += d.net; T.reg += d.reg; T.ot += d.ot; T.counted++;
        d.breaks.forEach(function (b) { var k = b.type === 'cu' ? 'cu:' + b.label.toLowerCase() + ':' + (b.paid ? 'p' : 'u') : b.type; if (!byType[k]) { byType[k] = { key: k, label: b.label, paid: b.paid, min: 0 }; order.push(k); } byType[k].min += b.min; });
      }
      if (d.status === 'error') T.errorDays++; if (d.status === 'incomplete' || d.status === 'partial') T.incompleteDays++;
    }
    var pay = null;
    if (String(inp.rate || '').trim() !== '') {
      var rate = TC.parseDec(inp.rate, 4), mult;
      if (!rate) errs.push('Hourly rate. Enter a plain number such as 500 or 18.75.');
      else { mult = TC.parseDec(inp.mult === undefined || String(inp.mult).trim() === '' ? '1.5' : inp.mult, 4);
        if (!mult || mult.n < mult.d) errs.push('Overtime multiplier. Enter a number of 1 or more, such as 1.5.');
        else { var rc = TC.payCents(T.reg, rate, null), oc = TC.payCents(T.ot, rate, mult); pay = { regCents: rc, otCents: oc, totalCents: rc + oc }; } }
    }
    return { days: days, totals: T, errors: errs, pay: pay, byType: order.map(function (k) { return byType[k]; }) };
  }
  root.TC3 = { TYPES: TYPES, ORDER: ORDER, computeDay3: computeDay3, computeWeek3: computeWeek3 };
  if (typeof module === 'object' && module.exports) module.exports = root.TC3;
})(typeof self !== 'undefined' ? self : this);
