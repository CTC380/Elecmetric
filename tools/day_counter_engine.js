/* Elecmetric Day Counter Engine (Day Counter & Business Calendar, shared by all Day Counter modes: Mode 01 dayCount, Mode 02 addDays, Mode 03 monthlyBreakdown, Mode 04 holiday calendar, Mode 05 weekdayAnalysis, Mode 06 durationBreakdown).
   Built on the shared Date Engine (tools/date_engine.js, ElecDate): date-only whole day numbers, no Date objects,
   no timestamps, no time zones, so daylight saving cannot move a result by a day.
   Counting policy (CEO Day Counter decision):
     exclusive (default) = start date counted, end date NOT counted   -> window start .. end-1, days = end - start
     inclusive           = start date and end date both counted       -> window start .. end,   days = end - start + 1
   A holiday is deducted only once, only when unique, and only when it falls on a working day. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./date_engine.js'));
  else root.ElecDayCounter = factory(root.ElecDate);
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  var PRESETS = {
    'sat-sun': { label: 'Monday to Friday working week (Saturday + Sunday weekend)', weekend: [0, 6] },
    'fri-sat': { label: 'Sunday to Thursday working week (Friday + Saturday weekend)', weekend: [5, 6] },
    'sat': { label: 'Sunday to Friday working week (Saturday only weekend)', weekend: [6] },
    'sun': { label: 'Monday to Saturday working week (Sunday only weekend)', weekend: [0] }
  };
  function isInt(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
  function cleanWeekend(w) { return (w || [0, 6]).filter(function (x, i, a) { return isInt(x) && x >= 0 && x <= 6 && a.indexOf(x) === i; }); }
  /* unique holiday day numbers, keeping the first name given; also reports how many repeats were ignored */
  function uniqueHolidays(list) {
    var seen = {}, out = [], dup = 0;
    (list || []).forEach(function (h) {
      var d = typeof h === 'number' ? h : h && h.days, nm = typeof h === 'number' ? '' : (h && h.name) || '';
      if (!isInt(d)) return;
      if (seen[d]) { dup++; return; }
      seen[d] = 1; out.push({ days: d, name: nm });
    });
    return { list: out, duplicates: dup };
  }
  function windowStats(lo, hi, inclusive, weekend, hols) {
    var days = inclusive ? hi - lo + 1 : hi - lo, wa = lo, wb = inclusive ? hi : hi - 1;
    var wc = D.countWeekdays(wa, wb), i, we = 0;
    for (i = 0; i < weekend.length; i++) we += wc[weekend[i]];
    var inWin = [], onWork = 0;
    hols.forEach(function (h) {
      if (h.days >= wa && h.days <= wb) {
        var onWe = weekend.indexOf(D.weekday(h.days)) >= 0;
        inWin.push({ days: h.days, name: h.name, weekend: onWe });
        if (!onWe) onWork++;
      }
    });
    var ymd = D.ymdBetween(lo, inclusive ? hi + 1 : hi);
    return {
      inclusive: inclusive, days: days, windowStart: wa, windowEnd: wb, windowDays: Math.max(0, wb - wa + 1),
      weekendDays: we, weekdays: days - we, byWeekday: wc,
      holidaysInPeriod: inWin.length, holidaysOnWorkdays: onWork, holidaysOnWeekend: inWin.length - onWork, holidayList: inWin,
      business: days - we - onWork, weeks: Math.floor(days / 7), weekRest: days % 7, ymd: ymd
    };
  }
  /* opts: { start:{y,m,d}, end:{y,m,d}, weekend:[0..6], holidays:[day number | {days,name}] } */
  function dayCount(opts) {
    var e1 = D.validate(opts.start.y, opts.start.m, opts.start.d); if (e1) return { ok: false, error: 'Start date: ' + e1 };
    var e2 = D.validate(opts.end.y, opts.end.m, opts.end.d); if (e2) return { ok: false, error: 'End date: ' + e2 };
    var weekend = cleanWeekend(opts.weekend);
    if (weekend.length >= 7) return { ok: false, error: 'At least one day of the week must be a working day.' };
    var s = D.toDays(opts.start.y, opts.start.m, opts.start.d), e = D.toDays(opts.end.y, opts.end.m, opts.end.d);
    var reversed = e < s, lo = reversed ? e : s, hi = reversed ? s : e, uh = uniqueHolidays(opts.holidays);
    return {
      ok: true, reversed: reversed, lo: lo, hi: hi, loDate: D.fromDays(lo), hiDate: D.fromDays(hi),
      startWeekday: D.weekday(s), endWeekday: D.weekday(e), loWeekday: D.weekday(lo), hiWeekday: D.weekday(hi),
      weekend: weekend, holidaysUnique: uh.list.length, holidaysDuplicates: uh.duplicates,
      exclusive: windowStats(lo, hi, false, weekend, uh.list), inclusive: windowStats(lo, hi, true, weekend, uh.list),
      leapDaysInSpan: leapDays(lo, hi)
    };
  }

  /* Mode 02: add or subtract whole days from a date, as calendar days or business days.
     opts: { start:{y,m,d}, n:whole number >= 0, sign:+1|-1, mode:'cal'|'work', weekend:[0..6], holidays:[day number | {days,name}] }
     Business days: the start date is day zero; each following (or preceding) date that is neither a weekend day nor a listed holiday counts as one. */
  function addDays(opts) {
    var e1 = D.validate(opts.start.y, opts.start.m, opts.start.d); if (e1) return { ok: false, error: 'Start date: ' + e1 };
    var n = opts.n == null || opts.n === '' ? 0 : opts.n;
    if (!isInt(n)) return { ok: false, error: 'Enter the number of days as a whole number.' };
    if (n < 0) return { ok: false, error: 'Enter the number of days as 0 or more. Use Subtract to go backwards.' };
    if (n > 100000) return { ok: false, error: 'Enter 100,000 days or fewer.' };
    var weekend = cleanWeekend(opts.weekend);
    if (weekend.length >= 7) return { ok: false, error: 'At least one day of the week must be a working day.' };
    var sign = opts.sign < 0 ? -1 : 1, work = opts.mode === 'work', s = D.toDays(opts.start.y, opts.start.m, opts.start.d);
    var uh = uniqueHolidays(opts.holidays), hset = {}, i;
    uh.list.forEach(function (h) { hset[h.days] = h.name; });
    var minD = D.toDays(D.MIN_Y, 1, 1), maxD = D.toDays(D.MAX_Y, 12, 31), r = s;
    if (!work) r = s + sign * n;
    else { var left = n; while (left > 0) { r += sign; if (r < minD || r > maxD) break; if (weekend.indexOf(D.weekday(r)) < 0 && !hset.hasOwnProperty(r)) left--; } }
    if (r < minD || r > maxD) return { ok: false, error: 'The result falls outside the supported range (year ' + D.MIN_Y + ' to ' + D.MAX_Y + ').' };
    var lo = Math.min(s, r), hi = Math.max(s, r), a = sign > 0 ? s + 1 : r, b = sign > 0 ? r : s - 1; /* dates passed over, the start date itself excluded */
    var wc = D.countWeekdays(a, b), we = 0, hw = 0, hwe = 0, hl = [];
    for (i = 0; i < weekend.length; i++) we += wc[weekend[i]];
    uh.list.forEach(function (h) { if (h.days >= a && h.days <= b) { var onWe = weekend.indexOf(D.weekday(h.days)) >= 0; hl.push({ days: h.days, name: h.name, weekend: onWe }); if (onWe) hwe++; else hw++; } });
    hl.sort(function (x, y) { return x.days - y.days; });
    var c = D.fromDays(r);
    return { ok: true, sign: sign, mode: work ? 'work' : 'cal', n: n, start: s, result: r, date: c, startDate: D.fromDays(s), weekday: D.weekday(r), startWeekday: D.weekday(s),
      dayOfYear: D.dayOfYear(r), iso: D.isoWeek(r), leap: D.isLeap(c.y), traversed: hi - lo, windowStart: a, windowEnd: b,
      weekendSkipped: we, holidaysSkipped: hw, holidaysOnWeekend: hwe, holidayList: hl, holidaysUnique: uh.list.length, holidaysDuplicates: uh.duplicates,
      workingDaysPassed: (b >= a ? b - a + 1 : 0) - we - hw, weekend: weekend };
  }

  /* Mode 03: month-by-month business-day breakdown of a period (same counting window as dayCount).
     opts: { start, end, inclusive:bool, weekend:[0..6], holidays:[...] }  -> rows { y, m, days, weekendDays, holidaysOnWorkdays, business } plus totals. */
  function monthlyBreakdown(opts) {
    var e1 = D.validate(opts.start.y, opts.start.m, opts.start.d); if (e1) return { ok: false, error: 'Start date: ' + e1 };
    var e2 = D.validate(opts.end.y, opts.end.m, opts.end.d); if (e2) return { ok: false, error: 'End date: ' + e2 };
    var weekend = cleanWeekend(opts.weekend);
    if (weekend.length >= 7) return { ok: false, error: 'At least one day of the week must be a working day.' };
    var s = D.toDays(opts.start.y, opts.start.m, opts.start.d), e = D.toDays(opts.end.y, opts.end.m, opts.end.d);
    var lo = Math.min(s, e), hi = Math.max(s, e), inc = !!opts.inclusive, wa = lo, wb = inc ? hi : hi - 1, uh = uniqueHolidays(opts.holidays);
    var rows = [], tot = { days: 0, weekendDays: 0, holidaysOnWorkdays: 0, business: 0 };
    if (wb >= wa) {
      var c = D.fromDays(wa), y = c.y, m = c.m;
      while (true) {
        var ms = D.toDays(y, m, 1), me = D.toDays(y, m, D.dim(y, m));
        if (ms > wb) break;
        var a = Math.max(wa, ms), b = Math.min(wb, me), wc = D.countWeekdays(a, b), we = 0, i, hw = 0;
        for (i = 0; i < weekend.length; i++) we += wc[weekend[i]];
        uh.list.forEach(function (h) { if (h.days >= a && h.days <= b && weekend.indexOf(D.weekday(h.days)) < 0) hw++; });
        var days = b - a + 1;
        rows.push({ y: y, m: m, days: days, weekendDays: we, holidaysOnWorkdays: hw, business: days - we - hw, partial: a !== ms || b !== me });
        tot.days += days; tot.weekendDays += we; tot.holidaysOnWorkdays += hw; tot.business += days - we - hw;
        m++; if (m > 12) { m = 1; y++; }
      }
    }
    return { ok: true, rows: rows, totals: tot, weekend: weekend };
  }

  /* Mode 04: holiday calendar management.
     Entry: { y, m, d, name, type, calendar, recurring, fromYear, toYear, source, description }
     One-time entries use y-m-d. Recurring entries repeat every year on m/d within fromYear..toYear (blank = no limit); a recurring 29 February occurs only in leap years. */
  var HTYPES = { public: 'Public holiday', company: 'Company holiday', optional: 'Optional holiday', observed: 'Observed holiday', closure: 'One-time closure' };
  var HCALS = { central: 'Central Government', state: 'State or regional', company: 'Company', custom: 'Custom' };
  function yearOrNull(v) { if (v == null || v === '') return null; var n = typeof v === 'number' ? v : (/^\d{1,4}$/.test(String(v).trim()) ? +String(v).trim() : NaN); return isInt(n) && n >= D.MIN_Y && n <= D.MAX_Y ? n : NaN; }
  function normalizeEntry(o) {
    var name = String(o.name == null ? '' : o.name).replace(/\s+/g, ' ').trim();
    if (!name) return { ok: false, error: 'Enter a holiday name.' };
    if (name.length > 120) return { ok: false, error: 'The holiday name is limited to 120 characters.' };
    var type = o.type || 'public', cal = o.calendar || 'custom';
    if (!HTYPES.hasOwnProperty(type)) return { ok: false, error: 'Choose a holiday type.' };
    if (!HCALS.hasOwnProperty(cal)) return { ok: false, error: 'Choose a calendar.' };
    var rec = !!o.recurring;
    if (rec && type === 'closure') return { ok: false, error: 'A one-time closure cannot repeat every year.' };
    var e = rec ? D.validate(2000, o.m, o.d) : D.validate(o.y, o.m, o.d);
    if (e) return { ok: false, error: e };
    var fy = yearOrNull(o.fromYear), ty = yearOrNull(o.toYear);
    if (fy !== fy || ty !== ty) return { ok: false, error: 'Effective years must be whole years between ' + D.MIN_Y + ' and ' + D.MAX_Y + '.' };
    if (!rec && (fy !== null || ty !== null)) { fy = null; ty = null; }
    if (fy !== null && ty !== null && fy > ty) return { ok: false, error: 'The effective “from” year cannot be after the “to” year.' };
    return { ok: true, entry: { y: rec ? (o.y || 0) : o.y, m: o.m, d: o.d, name: name, type: type, calendar: cal, recurring: rec, fromYear: fy, toYear: ty,
      source: String(o.source || '').replace(/\s+/g, ' ').trim().slice(0, 300), description: String(o.description || '').replace(/\s+/g, ' ').trim().slice(0, 300) } };
  }
  /* The entries that fall in one calendar year, sorted by date. counts = whether the entry is deducted from working days. */
  function expandForYear(entries, year, includeOptional) {
    var out = [];
    (entries || []).forEach(function (en) {
      var m = en.m, d = en.d, hit = false;
      if (en.recurring) { hit = (en.fromYear == null || year >= en.fromYear) && (en.toYear == null || year <= en.toYear) && !D.validate(year, m, d); }
      else hit = en.y === year;
      if (hit) out.push({ days: D.toDays(year, m, d), name: en.name, type: en.type, calendar: en.calendar, recurring: en.recurring, source: en.source, description: en.description, counts: en.type !== 'optional' || !!includeOptional });
    });
    out.sort(function (a, b) { return a.days - b.days || (a.name < b.name ? -1 : 1); });
    return out;
  }
  /* Day numbers (with names) for every year from y1 to y2, ready to pass as holidays to dayCount / addDays / monthlyBreakdown. */
  function holidayDays(entries, y1, y2, includeOptional) {
    var out = [], y;
    for (y = y1; y <= y2; y++) expandForYear(entries, y, includeOptional).forEach(function (h) { if (h.counts) out.push({ days: h.days, name: h.name }); });
    return out;
  }
  function csvRows(text) {
    var rows = [], row = [], f = '', q = false, i, c, t = String(text || '').replace(/^\uFEFF/, '');
    for (i = 0; i < t.length; i++) {
      c = t[i];
      if (q) { if (c === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"' && f === '') q = true;
      else if (c === ',') { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && t[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (x) { return String(x).trim() !== ''; }); });
  }
  function csvCell(v) { v = String(v == null ? '' : v); return /[",\r\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  var COLS = ['date', 'name', 'type', 'recurring', 'calendar', 'source', 'description', 'from_year', 'to_year'];
  function pickType(t) { t = String(t || '').toLowerCase().trim(); if (!t) return 'public'; if (/^restricted|^optional/.test(t)) return 'optional'; if (/^observed/.test(t)) return 'observed'; if (/closure/.test(t)) return 'closure'; if (/^company|^organi[sz]ation/.test(t)) return 'company'; if (/^public|^gazetted|^national|^closed/.test(t)) return 'public'; return null; }
  function pickCal(t) { t = String(t || '').toLowerCase().trim(); if (!t) return 'custom'; if (/^central|^govt|^government/.test(t)) return 'central'; if (/^state|^region/.test(t)) return 'state'; if (/^company|^organi[sz]ation/.test(t)) return 'company'; if (/^custom|^user/.test(t)) return 'custom'; return null; }
  function pickBool(t) { t = String(t || '').toLowerCase().trim(); return /^(yes|y|true|1|every year|annual|annually|recurring)$/.test(t); }
  /* CSV text -> entries. Columns: date, name, type, recurring, calendar, source, description, from_year, to_year (header row optional; only date and name are required). */
  function parseCsv(text, fmt) {
    var rows = csvRows(text), entries = [], errors = [], idx = {}, start = 0, i;
    if (rows.length && /date/i.test(rows[0][0]) && rows[0].some(function (x) { return /^name$/i.test(String(x).trim()); })) { rows[0].forEach(function (h, k) { idx[String(h).trim().toLowerCase().replace(/[\s-]+/g, '_')] = k; }); start = 1; }
    else COLS.forEach(function (c, k) { idx[c] = k; });
    function g(r, c) { return idx.hasOwnProperty(c) && idx[c] < r.length ? String(r[idx[c]]).trim() : ''; }
    for (i = start; i < rows.length; i++) {
      var r = rows[i], ln = i + 1;
      if (/^\s*#/.test(r[0])) continue;
      var dt = D.parseDate(g(r, 'date'), fmt);
      if (!dt.ok || String(dt.rest || '').trim()) { errors.push('Line ' + ln + ': ' + (dt.ok ? 'Remove the extra text after the date.' : dt.error)); continue; }
      var ty = pickType(g(r, 'type')); if (!ty) { errors.push('Line ' + ln + ': unknown type “' + g(r, 'type') + '”. Use public, company, optional, observed or closure.'); continue; }
      var ca = pickCal(g(r, 'calendar')); if (!ca) { errors.push('Line ' + ln + ': unknown calendar “' + g(r, 'calendar') + '”. Use central, state, company or custom.'); continue; }
      var n = normalizeEntry({ y: dt.y, m: dt.m, d: dt.d, name: g(r, 'name'), type: ty, calendar: ca, recurring: pickBool(g(r, 'recurring')), fromYear: g(r, 'from_year'), toYear: g(r, 'to_year'), source: g(r, 'source'), description: g(r, 'description') });
      if (!n.ok) { errors.push('Line ' + ln + ': ' + n.error); continue; }
      entries.push(n.entry);
    }
    return { entries: entries, errors: errors };
  }
  function toCsv(entries, fmt) {
    var lines = [COLS.join(',')];
    (entries || []).forEach(function (e) {
      var y = e.recurring && !e.y ? 2000 : e.y;
      lines.push([D.format({ y: y, m: e.m, d: e.d }, fmt), e.name, e.type, e.recurring ? 'yes' : 'no', e.calendar, e.source, e.description, e.fromYear == null ? '' : e.fromYear, e.toYear == null ? '' : e.toYear].map(csvCell).join(','));
    });
    return lines.join('\r\n') + '\r\n';
  }
  /* Plain "date name" lines for the holiday boxes of Modes 01 to 03. */
  function toLines(items, fmt) { return items.map(function (h) { var c = D.fromDays(h.days); return D.format(c, fmt) + (h.name ? ' ' + h.name : ''); }).join('\n'); }

  /* Mode 05: weekday and weekend analysis of a period (same counting windows as dayCount).
     opts: { start, end, weekend:[0..6] }. For each window (exclusive and inclusive) it returns the count of every weekday
     (index 0 = Sunday), the weekend and working-weekday totals, full weeks, remaining days and which weekdays the remaining days are. */
  function windowDayInfo(c) {
    var days = D.toDays(c.y, c.m, c.d), iso = D.isoWeek(days), leap = D.isLeap(c.y), doy = D.dayOfYear(days);
    return { date: c, days: days, weekday: D.weekday(days), dayOfYear: doy, yearDays: leap ? 366 : 365, daysLeft: (leap ? 366 : 365) - doy, iso: iso, leap: leap };
  }
  function analyseWindow(lo, hi, inclusive, weekend) {
    var n = inclusive ? hi - lo + 1 : hi - lo, wa = lo, wb = inclusive ? hi : hi - 1, counts = [0, 0, 0, 0, 0, 0, 0], i;
    if (wb >= wa) counts = D.countWeekdays(wa, wb).slice();
    var we = 0; for (i = 0; i < weekend.length; i++) we += counts[weekend[i]];
    var weeks = Math.floor(n / 7), rem = n % 7, extra = [];
    for (i = 0; i < rem; i++) extra.push((D.weekday(lo) + i) % 7);
    return { inclusive: inclusive, days: n, counts: counts, weekendDays: we, weekdays: n - we, weeks: weeks, remainder: rem, extraWeekdays: extra,
      first: n > 0 ? D.weekday(wa) : null, last: n > 0 ? D.weekday(wb) : null, firstDays: n > 0 ? wa : null, lastDays: n > 0 ? wb : null };
  }
  function weekdayAnalysis(opts) {
    var e1 = D.validate(opts.start.y, opts.start.m, opts.start.d); if (e1) return { ok: false, error: 'Start date: ' + e1 };
    var e2 = D.validate(opts.end.y, opts.end.m, opts.end.d); if (e2) return { ok: false, error: 'End date: ' + e2 };
    var weekend = cleanWeekend(opts.weekend);
    if (weekend.length >= 7) return { ok: false, error: 'At least one day of the week must be a working day.' };
    var s = D.toDays(opts.start.y, opts.start.m, opts.start.d), e = D.toDays(opts.end.y, opts.end.m, opts.end.d), lo = Math.min(s, e), hi = Math.max(s, e);
    return { ok: true, reversed: e < s, lo: lo, hi: hi, weekend: weekend, startInfo: windowDayInfo(opts.start), endInfo: windowDayInfo(opts.end),
      exclusive: analyseWindow(lo, hi, false, weekend), inclusive: analyseWindow(lo, hi, true, weekend) };
  }

  /* Mode 06: calendar duration breakdown.
     Calendar years, months and days follow the same documented convention as the Date Calculator: whole months are counted forward from the earlier date,
     keeping its day of the month (or the last day of the month when that day does not exist), then the days left over are added. No month is taken as 30 days
     and no year as 365 days. Approximate figures use the mean Gregorian month (365.2425 / 12 days) and year (365.2425 days) and are labelled approximate.
     Hours, minutes and seconds assume whole 24-hour days: dates carry no clock time, so daylight-saving changes are not applied. */
  var MEAN_YEAR = 365.2425, MEAN_MONTH = 365.2425 / 12;
  function durationWindow(lo, hi, inclusive) {
    var days = inclusive ? hi - lo + 1 : hi - lo, endExclusive = inclusive ? hi + 1 : hi, a = D.fromDays(lo);
    var ymd = D.ymdBetween(lo, endExclusive), yearsAnchor = D.addMonthsDays(lo, ymd.y * 12), monthsAnchor = D.addMonthsDays(lo, ymd.totalMonths);
    return {
      inclusive: inclusive, days: days, weeks: days / 7, fullWeeks: Math.floor(days / 7), weekRest: days % 7, ymd: ymd,
      totalMonths: ymd.totalMonths, monthRestDays: endExclusive - monthsAnchor,
      yearsAnchor: yearsAnchor, monthsAnchor: monthsAnchor, endExclusive: endExclusive,
      yearsClamped: D.fromDays(yearsAnchor).d !== a.d && ymd.y > 0, monthsClamped: D.fromDays(monthsAnchor).d !== a.d && ymd.totalMonths > 0,
      approxMonths: days / MEAN_MONTH, approxYears: days / MEAN_YEAR, hours: days * 24, minutes: days * 1440, seconds: days * 86400
    };
  }
  function durationBreakdown(opts) {
    var e1 = D.validate(opts.start.y, opts.start.m, opts.start.d); if (e1) return { ok: false, error: 'Start date: ' + e1 };
    var e2 = D.validate(opts.end.y, opts.end.m, opts.end.d); if (e2) return { ok: false, error: 'End date: ' + e2 };
    var s = D.toDays(opts.start.y, opts.start.m, opts.start.d), e = D.toDays(opts.end.y, opts.end.m, opts.end.d), lo = Math.min(s, e), hi = Math.max(s, e);
    return { ok: true, reversed: e < s, lo: lo, hi: hi, loDate: D.fromDays(lo), hiDate: D.fromDays(hi), exclusive: durationWindow(lo, hi, false), inclusive: durationWindow(lo, hi, true) };
  }
  function leapDays(lo, hi) {
    var a = D.fromDays(lo).y, b = D.fromDays(hi).y, n = 0, y;
    for (y = a; y <= b; y++) if (D.isLeap(y)) { var f = D.toDays(y, 2, 29); if (f >= lo && f <= hi) n++; }
    return n;
  }
  return { PRESETS: PRESETS, dayCount: dayCount, addDays: addDays, monthlyBreakdown: monthlyBreakdown, weekdayAnalysis: weekdayAnalysis, durationBreakdown: durationBreakdown, MEAN_YEAR: MEAN_YEAR, MEAN_MONTH: MEAN_MONTH, HTYPES: HTYPES, HCALS: HCALS, normalizeEntry: normalizeEntry, expandForYear: expandForYear, holidayDays: holidayDays, parseCsv: parseCsv, toCsv: toCsv, toLines: toLines, uniqueHolidays: uniqueHolidays, cleanWeekend: cleanWeekend, windowStats: windowStats };
});
