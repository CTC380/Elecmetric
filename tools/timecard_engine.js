/* Elecmetric Time Card Calculator, engine for Mode 01 (Weekly Time Card).
   One file, no dependencies, no DOM. Required by tests/timecard_test.js and inlined into the page by tools/timecard_page.js.
   Design rules (Time Card CEO decision, section 12C):
   - every duration is a whole number of MINUTES; money uses exact integer (BigInt) arithmetic;
   - the raw clock-in and clock-out are always kept; rounding is applied only when the user selects a policy, and both are returned;
   - overtime is allocated minute by minute in rule order, so the same minute can never be counted twice;
   - an incomplete or invalid day is named and left out of the totals, it is never guessed. */
(function (root) {
  'use strict';
  var DAY = 1440;
  function isInt(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }

  /* ---------- time of day ---------- */
  /* Accepted: 9, 9:30, 9.30, 0930, 930, 17:45, 9 am, 9:30pm, 9.30 PM, 12am (midnight), 12 pm (noon).
     A time with am/pm is read on the 12-hour clock, a time without it on the 24-hour clock.
     After a colon or a point the minutes need two digits, so 8.5 is refused instead of being guessed (8.5 could mean 8:50 or 8:30). */
  function parseTime(text) {
    var s = String(text == null ? '' : text).trim().toLowerCase().replace(/\u00a0/g, ' ');
    if (s === '') return { ok: true, empty: true };
    var m = /^(\d{1,2})(?:[:.](\d{1,2}))?\s*(?:([ap])\.?\s*m?\.?)?$/.exec(s), h, mi, mer;
    if (m) {
      if (m[2] !== undefined && m[2].length !== 2) return { ok: false, error: 'Write the minutes with two digits, for example 8:30 (not 8.5).' };
      h = +m[1]; mi = m[2] === undefined ? 0 : +m[2]; mer = m[3] || '';
    } else {
      m = /^(\d{3,4})\s*(?:([ap])\.?\s*m?\.?)?$/.exec(s);
      if (!m) return { ok: false, error: 'Time not understood. Use 9:00, 17:30, 9.30 or 9:00 AM.' };
      h = +m[1].slice(0, m[1].length - 2); mi = +m[1].slice(-2); mer = m[2] || '';
    }
    if (mi > 59) return { ok: false, error: 'Minutes must be 00 to 59.' };
    if (mer) {
      if (h < 1 || h > 12) return { ok: false, error: 'With AM or PM the hour must be 1 to 12.' };
      if (mer === 'a') h = h === 12 ? 0 : h; else h = h === 12 ? 12 : h + 12;
    } else if (h > 23) return { ok: false, error: 'The hour must be 0 to 23 (or add AM or PM).' };
    return { ok: true, min: h * 60 + mi };
  }
  function fmtClock(min, style) { /* min 0..1439 */
    var h = Math.floor(min / 60) % 24, m = min % 60;
    if (style === '12') return (h % 12 === 0 ? 12 : h % 12) + ':' + pad(m, 2) + ' ' + (h < 12 ? 'AM' : 'PM');
    return pad(h, 2) + ':' + pad(m, 2);
  }
  /* Round a punch (minutes since midnight) to a step. mode: nearest (half up), up, down. step 0 or 1 = no rounding. */
  function roundPunch(min, step, mode) {
    if (!step || step <= 1) return min;
    if (mode === 'up') return Math.ceil(min / step) * step;
    if (mode === 'down') return Math.floor(min / step) * step;
    return Math.floor((min + step / 2) / step) * step;
  }

  /* ---------- durations ---------- */
  function fmtHM(min) { var neg = min < 0, a = Math.abs(min); return (neg ? '-' : '') + Math.floor(a / 60) + ':' + pad(a % 60, 2); }
  /* decimal hours to 2 places, half up, exact: round(min * 100 / 60) */
  function decHours(min, places) {
    places = places === undefined ? 2 : places;
    var p = Math.pow(10, places), q = Math.floor((min * p * 2 + 60) / 120), ip = Math.floor(q / p), fp = q % p;
    return ip + (places ? '.' + pad(fp, places) : '');
  }
  /* A length of time typed as hours (decimal) or h:mm, returned in whole minutes. */
  function parseHoursToMin(text) {
    var s = String(text == null ? '' : text).trim().replace(/,/g, '');
    if (s === '') return { ok: true, empty: true };
    var m = /^(\d{1,3}):([0-5]\d)$/.exec(s);
    if (m) return { ok: true, min: +m[1] * 60 + +m[2] };
    var d = /^(\d{1,3})(?:\.(\d{1,4}))?$/.exec(s) || /^()\.(\d{1,4})$/.exec(s);
    if (!d) return { ok: false, error: 'Enter hours as a number such as 8, 7.5 or 7:30.' };
    /* whole-number arithmetic, so 0.025 h is exactly 1.5 minutes and rounds half up to 2 */
    var fl = d[2] || '', pw = Math.pow(10, fl.length), fr = fl ? +fl : 0;
    return { ok: true, min: (d[1] ? +d[1] : 0) * 60 + (fl ? Math.floor((fr * 120 + pw) / (2 * pw)) : 0) };
  }
  /* Break typed in minutes (45) or as h:mm (0:45 or 1:00). */
  function parseBreak(text) {
    var s = String(text == null ? '' : text).trim();
    if (s === '') return { ok: true, min: 0, empty: true };
    var m = /^(\d{1,2}):([0-5]\d)$/.exec(s);
    if (m) return { ok: true, min: +m[1] * 60 + +m[2] };
    if (!/^\d{1,4}$/.test(s)) return { ok: false, error: 'Enter the break in whole minutes (45) or as h:mm (0:45).' };
    return { ok: true, min: +s };
  }

  /* One shift: in and out as minutes since midnight. A clock-out earlier than the clock-in means the shift ends the next day. */
  function shiftSpan(rin, rout) {
    var d = rout - rin; if (d < 0) d += DAY;
    return { elapsed: d, nextDay: d > 0 && rin + d >= DAY };
  }

  /* ---------- one day ---------- */
  /* day: { shifts: [{ in: 'text', out: 'text' }, ...], brk: 'text' }
     o: { breaksPaid: bool, roundStep: n, roundMode: 'nearest'|'up'|'down' } */
  function cap(m) { return m.charAt(0).toUpperCase() + m.slice(1); }
  function computeDay(day, o) { var r = computeDayRaw(day, o); r.errors = r.errors.map(cap); r.warnings = r.warnings.map(cap); return r; }
  function computeDayRaw(day, o) {
    o = o || {};
    var r = { status: 'empty', shifts: [], elapsed: 0, brk: 0, brkDeducted: 0, net: 0, errors: [], warnings: [] }, i, j, sh, a, b, cnt = 0, bad = false, inc = false;
    var spans = [];
    for (i = 0; i < (day.shifts || []).length; i++) {
      sh = day.shifts[i]; a = parseTime(sh.in); b = parseTime(sh.out);
      if (a.empty && b.empty) continue;
      var n = i + 1, tag = (day.shifts.length > 1 ? 'Shift ' + n + ': ' : '');
      if (a.ok === false) { r.errors.push(tag + 'clock-in. ' + a.error); bad = true; continue; }
      if (b.ok === false) { r.errors.push(tag + 'clock-out. ' + b.error); bad = true; continue; }
      if (a.empty) { r.warnings.push(tag + 'clock-in is missing. This shift is incomplete and is not counted.'); inc = true; continue; }
      if (b.empty) { r.warnings.push(tag + 'clock-out is missing. This shift is incomplete and is not counted.'); inc = true; continue; }
      var rin = roundPunch(a.min, o.roundStep, o.roundMode), rout = roundPunch(b.min, o.roundStep, o.roundMode);
      if (rin >= DAY) rin -= DAY; if (rout >= DAY) rout -= DAY;
      var sp = shiftSpan(rin, rout), zero = a.min === b.min || sp.elapsed === 0;
      var dup = false;
      for (j = 0; j < spans.length; j++) if (spans[j].in === a.min && spans[j].out === b.min) dup = true;
      if (dup) { r.warnings.push(tag + 'the same clock-in and clock-out were entered twice. It is counted once. Delete the repeat if it was a mistake.'); continue; }
      if (zero) r.warnings.push(tag + (a.min === b.min ? 'clock-in and clock-out are the same time' : 'clock-in and clock-out round to the same time') + ', so the shift is 0:00. Change a time if a shift was worked.');
      if (sp.elapsed > 16 * 60) r.warnings.push(tag + 'a shift of ' + fmtHM(sp.elapsed) + ' is unusually long. Check AM and PM.');
      spans.push({ i: i, in: a.min, out: b.min, rin: rin, rout: rout, start: rin, end: rin + sp.elapsed, elapsed: sp.elapsed, nextDay: sp.nextDay, zero: zero });
    }
    for (i = 0; i < spans.length; i++) for (j = i + 1; j < spans.length; j++) {
      if (spans[i].elapsed > 0 && spans[j].elapsed > 0 && spans[i].start < spans[j].end && spans[j].start < spans[i].end) {
        r.errors.push('Shift ' + (spans[j].i + 1) + ' overlaps shift ' + (spans[i].i + 1) + '. A person cannot work two shifts at the same time.'); bad = true;
      }
    }
    var bk = parseBreak(day.brk);
    if (bk.ok === false) { r.errors.push('Break. ' + bk.error); bad = true; }
    cnt = spans.length;
    r.shifts = spans;
    if (cnt === 0 && !bad && !inc) { if (bk.ok && bk.min > 0) r.warnings.push('A break was entered but there is no shift on this day, so it is ignored.'); return r; }
    var el = 0; for (i = 0; i < spans.length; i++) el += spans[i].elapsed;
    r.elapsed = el; r.brk = bk.ok ? bk.min : 0;
    if (!bad && !o.breaksPaid && r.brk > el && cnt > 0) { r.errors.push('The break (' + fmtHM(r.brk) + ') is longer than the time worked (' + fmtHM(el) + ').'); bad = true; }
    if (!bad && el > DAY) r.warnings.push('More than 24 hours are recorded on one date (' + fmtHM(el) + '). Check the times.');
    if (bad) { r.status = 'error'; r.elapsed = 0; r.brk = 0; return r; }
    if (cnt === 0) { r.status = 'incomplete'; r.elapsed = 0; r.brk = 0; return r; }
    r.brkDeducted = o.breaksPaid ? 0 : r.brk;
    r.net = el - r.brkDeducted;
    r.status = inc ? 'partial' : 'ok';
    return r;
  }

  /* ---------- overtime ---------- */
  /* Allocates each day's net minutes between regular and overtime without ever counting a minute twice.
     method: 'none' | 'daily' | 'weekly' | 'combined'. dailyMin and weeklyMin are thresholds in minutes (null = not set).
     Combined: minutes beyond the daily threshold are overtime first; the weekly threshold is then tested on the remaining
     regular minutes only, so a minute that is already daily overtime cannot become weekly overtime as well. */
  function allocate(nets, method, dailyMin, weeklyMin) {
    var out = [], cumAll = 0, cumReg = 0, i, h, reg, ot, dOT, cand, wOT;
    for (i = 0; i < nets.length; i++) {
      h = nets[i]; reg = h; ot = 0;
      if (method === 'daily' && dailyMin !== null) { ot = Math.max(0, h - dailyMin); reg = h - ot; }
      else if (method === 'weekly' && weeklyMin !== null) { reg = Math.min(h, Math.max(0, weeklyMin - cumAll)); ot = h - reg; }
      else if (method === 'combined') {
        dOT = dailyMin !== null ? Math.max(0, h - dailyMin) : 0; cand = h - dOT;
        wOT = weeklyMin !== null ? Math.min(cand, Math.max(0, cumReg + cand - weeklyMin)) : 0;
        reg = cand - wOT; ot = dOT + wOT; cumReg += cand;
      }
      cumAll += h; out.push({ reg: reg, ot: ot });
    }
    return out;
  }

  /* ---------- money (exact) ---------- */
  function parseDec(text, maxFrac) { /* returns { n: BigInt, d: BigInt } or null */
    var s = String(text == null ? '' : text).trim().replace(/,/g, '');
    var m = /^(\d{1,9})(?:\.(\d{1,4}))?$/.exec(s) || /^\.(\d{1,4})$/.exec(s), ip, fp;
    if (!m) return null;
    if (s.charAt(0) === '.') { ip = '0'; fp = m[1]; } else { ip = m[1]; fp = m[2] || ''; }
    if (fp.length > (maxFrac || 4)) return null;
    var d = 1n; for (var i = 0; i < fp.length; i++) d *= 10n;
    return { n: BigInt(ip) * d + BigInt(fp || '0'), d: d };
  }
  /* minutes x rate / 60, as a whole number of hundredths (cents or paise), rounded half up */
  function payCents(min, rate, mult) {
    var num = BigInt(min) * rate.n * (mult ? mult.n : 1n) * 100n, den = 60n * rate.d * (mult ? mult.d : 1n);
    return (num * 2n + den) / (den * 2n);
  }
  function groupInt(s, indian) {
    if (s.length <= 3) return s;
    if (!indian) return s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',') + ',' + s.slice(-3);
  }
  function fmtMoney(cents, sym, indian) {
    var c = BigInt(cents), neg = c < 0n; if (neg) c = -c;
    var ip = (c / 100n).toString(), fp = (c % 100n).toString(); while (fp.length < 2) fp = '0' + fp;
    return (neg ? '-' : '') + sym + groupInt(ip, indian) + '.' + fp;
  }

  /* ---------- the whole week ---------- */
  /* inp: { days: [ {shifts, brk} x n ], breaksPaid, roundStep, roundMode, method, daily: 'text', weekly: 'text', mult: 'text', rate: 'text' } */
  function computeWeek(inp) {
    var o = { breaksPaid: !!inp.breaksPaid, roundStep: inp.roundStep || 0, roundMode: inp.roundMode || 'nearest' };
    var days = inp.days.map(function (d) { return computeDay(d, o); }), errs = [];
    var method = inp.method || 'none', dm = parseHoursToMin(inp.daily), wm = parseHoursToMin(inp.weekly), config = [];
    var dT = dm.ok && !dm.empty ? dm.min : null, wT = wm.ok && !wm.empty ? wm.min : null;
    if (dm.ok === false) errs.push('Daily overtime threshold. ' + dm.error);
    if (wm.ok === false) errs.push('Weekly overtime threshold. ' + wm.error);
    if (method === 'daily' && dT === null && dm.ok) errs.push('Enter the daily overtime threshold, or choose "No overtime".');
    if (method === 'weekly' && wT === null && wm.ok) errs.push('Enter the weekly overtime threshold, or choose "No overtime".');
    if (method === 'combined' && dT === null && wT === null && dm.ok && wm.ok) errs.push('Enter a daily threshold, a weekly threshold or both for the combined rule.');
    var alloc = errs.length ? allocate(days.map(function (d) { return d.net; }), 'none', null, null) : allocate(days.map(function (d) { return d.net; }), method, dT, wT);
    var T = { elapsed: 0, brkDeducted: 0, brkPaid: 0, net: 0, reg: 0, ot: 0, counted: 0, errorDays: 0, incompleteDays: 0 }, i;
    for (i = 0; i < days.length; i++) {
      days[i].reg = alloc[i].reg; days[i].ot = alloc[i].ot;
      if (days[i].status === 'ok' || days[i].status === 'partial') {
        T.elapsed += days[i].elapsed; T.brkDeducted += days[i].brkDeducted; if (o.breaksPaid) T.brkPaid += days[i].brk;
        T.net += days[i].net; T.reg += days[i].reg; T.ot += days[i].ot; T.counted++;
      }
      if (days[i].status === 'error') T.errorDays++;
      if (days[i].status === 'incomplete' || days[i].status === 'partial') T.incompleteDays++;
    }
    var pay = null, rate = null, mult = null;
    if (String(inp.rate || '').trim() !== '') {
      rate = parseDec(inp.rate, 4);
      if (!rate) errs.push('Hourly rate. Enter a plain number such as 500 or 18.75.');
      else {
        mult = parseDec(inp.mult === undefined || String(inp.mult).trim() === '' ? '1.5' : inp.mult, 4);
        if (!mult || mult.n < mult.d) { errs.push('Overtime multiplier. Enter a number of 1 or more, such as 1.5.'); mult = null; }
        if (mult) {
          var rc = payCents(T.reg, rate, null), oc = payCents(T.ot, rate, mult);
          pay = { regCents: rc, otCents: oc, totalCents: rc + oc };
        }
      }
    }
    return { days: days, totals: T, alloc: alloc, errors: errs, pay: pay, thresholds: { daily: dT, weekly: wT, method: method } };
  }

  root.TC = { DAY: DAY, parseTime: parseTime, fmtClock: fmtClock, roundPunch: roundPunch, fmtHM: fmtHM, decHours: decHours, parseHoursToMin: parseHoursToMin,
    parseBreak: parseBreak, shiftSpan: shiftSpan, computeDay: computeDay, allocate: allocate, parseDec: parseDec, payCents: payCents, fmtMoney: fmtMoney,
    computeWeek: computeWeek };
  if (typeof module === 'object' && module.exports) module.exports = root.TC;
})(typeof self !== 'undefined' ? self : this);
