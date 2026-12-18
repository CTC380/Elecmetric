/* Elecmetric Date Engine (Date Calculator: Modes 01 to 07).
   Date-only arithmetic: every date is a whole day number (days since 1970-01-01, proleptic Gregorian).
   No Date objects, no timestamps, no time zones, so daylight saving can never move a result by a day.
   Supported range: 0001-01-01 to 9999-12-31. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ElecDate = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MIN_Y = 1, MAX_Y = 9999;
  var ML = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  var MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function dim(y, m) { return m === 2 && isLeap(y) ? 29 : ML[m - 1]; }
  function isInt(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
  function validate(y, m, d) {
    if (!isInt(y) || !isInt(m) || !isInt(d)) return 'Enter the year, month and day as whole numbers.';
    if (y < MIN_Y || y > MAX_Y) return 'The year must be between ' + MIN_Y + ' and ' + MAX_Y + '.';
    if (m < 1 || m > 12) return 'The month must be between 1 and 12.';
    if (d < 1) return 'The day must be 1 or more.';
    if (d > dim(y, m)) return d + ' ' + MN[m - 1] + ' ' + y + ' does not exist: ' + MN[m - 1] + ' ' + y + ' has ' + dim(y, m) + ' days.';
    return null;
  }
  /* Howard Hinnant's days_from_civil / civil_from_days: exact integer arithmetic. */
  function toDays(y, m, d) {
    y -= m <= 2 ? 1 : 0;
    var era = Math.floor(y / 400), yoe = y - era * 400;
    var doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    var doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  }
  function fromDays(z) {
    z += 719468;
    var era = Math.floor(z / 146097), doe = z - era * 146097;
    var yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    var y = yoe + era * 400, doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    var mp = Math.floor((5 * doy + 2) / 153), d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp < 10 ? mp + 3 : mp - 9;
    return { y: y + (m <= 2 ? 1 : 0), m: m, d: d };
  }
  function weekday(days) { return (((days + 4) % 7) + 7) % 7; } /* 0 = Sunday ... 6 = Saturday; 1970-01-01 was a Thursday */
  function dayOfYear(days) { var c = fromDays(days); return days - toDays(c.y, 1, 1) + 1; }
  /* Calendar-month arithmetic from the ORIGINAL date: keep the day of month, otherwise the last day of the target month. */
  function addMonthsDays(days, n) {
    var c = fromDays(days), t = c.y * 12 + (c.m - 1) + n, ny = Math.floor(t / 12), nm = t - ny * 12 + 1;
    return toDays(ny, nm, Math.min(c.d, dim(ny, nm)));
  }
  /* Whole years, whole months and remaining days from lo to hi (lo <= hi), anchored on lo. */
  function ymdBetween(lo, hi) {
    var a = fromDays(lo), b = fromDays(hi), months = (b.y - a.y) * 12 + (b.m - a.m);
    if (addMonthsDays(lo, months) > hi) months--;
    var rest = hi - addMonthsDays(lo, months);
    return { y: Math.floor(months / 12), m: months % 12, d: rest, totalMonths: months };
  }
  function countWeekdays(a, b) { /* occurrences of each weekday (index 0 = Sunday) in the days a..b inclusive */
    var c = [0, 0, 0, 0, 0, 0, 0], n = b - a + 1;
    if (n <= 0) return c;
    var full = Math.floor(n / 7), rem = n % 7, i;
    for (i = 0; i < 7; i++) c[i] = full;
    for (i = 0; i < rem; i++) c[weekday(a + i)]++;
    return c;
  }
  function addDaysDate(days, n) { return fromDays(days + n); }

  /* opts: { start:{y,m,d}, end:{y,m,d}, inclusive:bool, weekend:[0..6], holidays:[day numbers] } */
  function difference(opts) {
    var e1 = validate(opts.start.y, opts.start.m, opts.start.d); if (e1) return { ok: false, error: 'Start date: ' + e1 };
    var e2 = validate(opts.end.y, opts.end.m, opts.end.d); if (e2) return { ok: false, error: 'End date: ' + e2 };
    var weekend = (opts.weekend || [0, 6]).filter(function (w, i, a) { return isInt(w) && w >= 0 && w <= 6 && a.indexOf(w) === i; });
    if (weekend.length === 7) return { ok: false, error: 'At least one day of the week must be a working day.' };
    var s = toDays(opts.start.y, opts.start.m, opts.start.d), e = toDays(opts.end.y, opts.end.m, opts.end.d);
    var reversed = e < s, lo = reversed ? e : s, hi = reversed ? s : e, inclusive = !!opts.inclusive;
    var elapsed = hi - lo, incl = elapsed + 1, N = inclusive ? incl : elapsed;
    var wa = inclusive ? lo : lo + 1, wb = hi; /* counting window: elapsed = after the start through the end; inclusive = start through end */
    var wc = countWeekdays(wa, wb), weekendDays = 0, i;
    for (i = 0; i < weekend.length; i++) weekendDays += wc[weekend[i]];
    var seen = {}, hol = [], onWork = 0;
    (opts.holidays || []).forEach(function (h) { if (isInt(h) && !seen[h]) { seen[h] = 1; if (h >= wa && h <= wb) { var onWe = weekend.indexOf(weekday(h)) >= 0; hol.push({ days: h, weekend: onWe }); if (!onWe) onWork++; } } });
    var ymd = ymdBetween(lo, inclusive ? hi + 1 : hi);
    var checks = [], nativeDiff = null;
    /* independent route 1: re-add the whole months, then the days, and land on the end of the counted period */
    var endPeriod = inclusive ? hi + 1 : hi;
    checks.push(['Adding ' + ymd.totalMonths + ' calendar month(s) and ' + ymd.d + ' day(s) to the earlier date lands exactly on the end of the counted period', addMonthsDays(lo, ymd.totalMonths) + ymd.d === endPeriod]);
    /* independent route 2: the platform date library (UTC, so no daylight saving), used only as a cross-check */
    if (typeof Date !== 'undefined') {
      var u = function (z) { var c = fromDays(z), dt = new Date(0); dt.setUTCFullYear(c.y, c.m - 1, c.d); dt.setUTCHours(0, 0, 0, 0); return Math.round(dt.getTime() / 86400000); };
      nativeDiff = u(hi) - u(lo);
      checks.push(['The elapsed day count equals the difference found with the browser’s UTC date library', nativeDiff === elapsed]);
    }
    var business = N - weekendDays - onWork, wn = Math.max(0, wb - wa + 1);
    checks.push(['Per-weekday counts add up to the ' + wn + ' day(s) in the counting window', wc.reduce(function (p, q) { return p + q; }, 0) === wn]);
    checks.push(['Business days (' + business + ') = weekdays (' + (N - weekendDays) + ') − holidays on working days (' + onWork + ')', business === (N - weekendDays) - onWork && business >= 0]);
    checks.push(['Weeks × 7 + remaining days = the days counted (' + N + ')', Math.floor(N / 7) * 7 + (N % 7) === N]);
    return {
      ok: true, reversed: reversed, inclusive: inclusive, lo: lo, hi: hi, loDate: fromDays(lo), hiDate: fromDays(hi),
      elapsed: elapsed, inclusiveDays: incl, days: N, ymd: ymd, totalMonths: ymd.totalMonths,
      weeks: Math.floor(N / 7), weekRest: N % 7, weeksDecimal: N / 7, weekdays: N - weekendDays, weekendDays: weekendDays,
      holidaysInPeriod: hol.length, holidaysOnWorkdays: onWork, holidaysOnWeekend: hol.length - onWork, holidayList: hol,
      business: business, byWeekday: wc, weekend: weekend, windowStart: wa, windowEnd: wb, windowDays: Math.max(0, wb - wa + 1),
      lastYearLeap: isLeap(fromDays(hi).y), leapDaysInSpan: leapDaysBetween(lo, hi), checks: checks,
      checksOk: checks.every(function (c) { return c[1]; })
    };
  }


  /* ---- Mode 03: business-day arithmetic ----
     A working day is a date that is neither on a weekend day nor in the holiday list. Counting always begins the day AFTER the start date. */
  function cleanWeekend(w) { return (w || [0, 6]).filter(function (x, i, a) { return isInt(x) && x >= 0 && x <= 6 && a.indexOf(x) === i; }); }
  function holSet(list) { var o = {}; (list || []).forEach(function (h) { if (isInt(h)) o[h] = 1; }); return o; }
  function isWorking(z, weekend, hs) { return weekend.indexOf(weekday(z)) < 0 && !hs[z]; }
  /* working days in a..b inclusive, by arithmetic (per-weekday counts) */
  function workingIn(a, b, weekend, hs) {
    if (b < a) return 0;
    var wc = countWeekdays(a, b), we = 0, i, h, hw = 0;
    for (i = 0; i < weekend.length; i++) we += wc[weekend[i]];
    for (h in hs) { h = +h; if (h >= a && h <= b && weekend.indexOf(weekday(h)) < 0) hw++; }
    return (b - a + 1) - we - hw;
  }
  /* the same count, one day at a time (independent route used as a check) */
  function workingLoop(a, b, weekend, hs) { var n = 0, z; for (z = a; z <= b; z++) if (isWorking(z, weekend, hs)) n++; return n; }
  /* opts: { date:{y,m,d}, count:whole number 0..100000, sign:+1|-1, weekend:[..], holidays:[day numbers] } */
  function addBusiness(opts) {
    var e = validate(opts.date.y, opts.date.m, opts.date.d); if (e) return { ok: false, error: 'Start date: ' + e };
    var n = opts.count == null || opts.count === '' ? 0 : opts.count;
    if (!isInt(n)) return { ok: false, error: 'Enter the number of business days as a whole number.' };
    if (n < 0) return { ok: false, error: 'Enter the number of business days as 0 or more. Use Subtract to go backwards.' };
    if (n > 100000) return { ok: false, error: 'Enter the number of business days as 100,000 or less.' };
    var weekend = cleanWeekend(opts.weekend);
    if (weekend.length >= 7) return { ok: false, error: 'At least one day of the week must be a working day.' };
    var sign = opts.sign < 0 ? -1 : 1, hs = holSet(opts.holidays), s = toDays(opts.date.y, opts.date.m, opts.date.d);
    var minZ = toDays(MIN_Y, 1, 1), maxZ = toDays(MAX_Y, 12, 31), z = s, got = 0, wkSkipped = 0, holSkipped = [], startWorking = isWorking(s, weekend, hs);
    while (got < n) {
      z += sign;
      if (z < minZ || z > maxZ) return { ok: false, error: 'The result falls outside the supported range (year ' + MIN_Y + ' to ' + MAX_Y + ').' };
      if (weekend.indexOf(weekday(z)) >= 0) { wkSkipped++; if (hs[z]) holSkipped.push({ days: z, weekend: true }); }
      else if (hs[z]) holSkipped.push({ days: z, weekend: false });
      else got++;
    }
    var lo = Math.min(s, z), hi = Math.max(s, z);
    var wLo = sign > 0 ? s + 1 : z, wHi = sign > 0 ? z : s - 1; /* the days passed over, the start day itself not counted */
    var span = z - s, checks = [];
    if (n === 0) checks.push(['A zero count returns the original date', z === s]);
    else {
      checks.push(['The result is a working day (not a weekend day, not a listed holiday)', isWorking(z, weekend, hs)]);
      checks.push(['Counting the working days passed over by arithmetic gives ' + n, workingIn(wLo, wHi, weekend, hs) === n]);
      checks.push(['Counting them one day at a time also gives ' + n, workingLoop(wLo, wHi, weekend, hs) === n]);
      var prev = z - sign; /* one working day fewer must stop short of the result */
      checks.push(['One step before the result there are ' + (n - 1) + ' working day(s), so the result is the ' + n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th') + ' working day',
        (sign > 0 ? workingIn(s + 1, prev, weekend, hs) : workingIn(prev, s - 1, weekend, hs)) === n - 1]);
    }
    var cal = Math.abs(span), wdPassed = cal - (n ? 0 : 0);
    var weekendPassed = 0, wc = (wHi >= wLo) ? countWeekdays(wLo, wHi) : [0, 0, 0, 0, 0, 0, 0], i;
    for (i = 0; i < weekend.length; i++) weekendPassed += wc[weekend[i]];
    var holWork = holSkipped.filter(function (x) { return !x.weekend; }).length;
    checks.push(['Calendar days travelled (' + cal + ') = working days (' + n + ') + weekend days (' + weekendPassed + ') + holidays on working days (' + holWork + ')', cal === n + weekendPassed + holWork]);
    return { ok: true, sign: sign, count: n, start: s, result: z, date: fromDays(z), weekday: weekday(z), dayOfYear: dayOfYear(z), iso: isoWeek(z),
      calendarDays: cal, weekendDays: weekendPassed, holidaysSkipped: holSkipped, holidaysOnWorkdays: holWork, weekend: weekend, startWorking: startWorking,
      windowStart: wLo, windowEnd: wHi, checks: checks, checksOk: checks.every(function (c) { return c[1]; }) };
  }


  /* ---- Mode 04: countdown ----
     ref and target are {y,m,d}. status: 'future' (target after ref), 'today' (same date) or 'past' (target before ref: past due).
     Working days: from the day after the earlier date through the later date, minus weekend days and listed holidays (the same rule as Mode 03). */
  function countdown(opts) {
    var r = difference({ start: opts.ref, end: opts.target, weekend: opts.weekend, holidays: opts.holidays });
    if (!r.ok) return r;
    var a = toDays(opts.ref.y, opts.ref.m, opts.ref.d), b = toDays(opts.target.y, opts.target.m, opts.target.d);
    var checks = r.checks.slice();
    checks.push(['Days remaining equal the difference of the two day numbers (' + Math.abs(b - a) + ')', r.days === Math.abs(b - a)]);
    checks.push(['Weeks and days (' + r.weeks + ' w + ' + r.weekRest + ' d) add back to ' + r.days + ' days', r.weeks * 7 + r.weekRest === r.days]);
    return { ok: true, status: b > a ? 'future' : b < a ? 'past' : 'today', days: r.days, weeks: r.weeks, weekRest: r.weekRest, ymd: r.ymd, totalMonths: r.totalMonths,
      business: r.business, weekendDays: r.weekendDays, holidaysOnWorkdays: r.holidaysOnWorkdays, holidayList: r.holidayList, weekend: r.weekend,
      refDays: a, targetDays: b, targetWeekday: weekday(b), checks: checks, checksOk: checks.every(function (c) { return c[1]; }) };
  }


  /* ---- Mode 05: holiday calendars ----
     Presets are transcribed from the Annexure-I tables of the DoPT Office Memoranda (gazetted holidays, administrative offices of the Central Government at
     Delhi / New Delhi). Each row is [ISO date, name, weekday as printed in the O.M.]; tests/date_holiday_test.js checks every printed weekday against the date. */
  var PRESETS = {
    'in-central-2027': { label: 'India · Central Government offices, Delhi / New Delhi · 2027 gazetted holidays', year: 2027, kind: 'government',
      jurisdiction: 'India · administrative offices of the Central Government at Delhi / New Delhi',
      source: 'DoPT Office Memorandum F.No. 12/2/2023-JCA dated 16 July 2026, Annexure-I (17 gazetted holidays)',
      note: 'Id-ul-Fitr, Id-ul-Zuha, Muharram and Milad-un-Nabi depend on moon sighting and can be changed by notification. Restricted holidays are not included. Offices outside Delhi follow their state coordination committee, so use your own list there.',
      items: [['2027-01-26', 'Republic Day', 'Tuesday'], ['2027-03-10', 'Id-ul-Fitr', 'Wednesday'], ['2027-03-23', 'Holi', 'Tuesday'], ['2027-03-26', 'Good Friday', 'Friday'],
        ['2027-04-15', 'Ram Navami', 'Thursday'], ['2027-04-19', 'Mahavir Jayanti', 'Monday'], ['2027-05-17', 'Id-ul-Zuha (Bakrid)', 'Monday'], ['2027-05-20', 'Budha Purnima', 'Thursday'],
        ['2027-06-16', 'Muharram', 'Wednesday'], ['2027-08-15', 'Independence Day', 'Sunday'], ['2027-08-15', 'Milad-un-Nabi or Id-e-Milad (Prophet Mohammad\u2019s Birthday)', 'Sunday'],
        ['2027-08-25', 'Janmashtami (Vaishnav)', 'Wednesday'], ['2027-10-02', 'Mahatma Gandhi\u2019s Birthday', 'Saturday'], ['2027-10-09', 'Dussehra (Vijaya Dashmi)', 'Saturday'],
        ['2027-10-29', 'Diwali (Deepavali)', 'Friday'], ['2027-11-14', 'Guru Nanak\u2019s Birthday', 'Sunday'], ['2027-12-25', 'Christmas Day', 'Saturday']] },
    'in-central-2026': { label: 'India · Central Government offices, Delhi / New Delhi · 2026 gazetted holidays', year: 2026, kind: 'government',
      jurisdiction: 'India · administrative offices of the Central Government at Delhi / New Delhi',
      source: 'DoPT Office Memorandum F.No. 12/2/2023-JCA dated 3 July 2025, Annexure-I (17 gazetted holidays), as amended by DoPT O.M. F.No. 12/3/2023-JCA dated 22 May 2026 (Id-ul-Zuha moved from 27 May to 28 May 2026)',
      note: 'Id-ul-Fitr, Id-ul-Zuha, Muharram and Milad-un-Nabi depend on moon sighting and can be changed by notification. Restricted holidays are not included. A separate DoPT order declared 14 April 2026 (Dr B.R. Ambedkar\u2019s birthday) a holiday; it is not in this list, so add it yourself if it applies to you.',
      items: [['2026-01-26', 'Republic Day', 'Monday'], ['2026-03-04', 'Holi', 'Wednesday'], ['2026-03-21', 'Id-ul-Fitr', 'Saturday'], ['2026-03-26', 'Ram Navami', 'Thursday'],
        ['2026-03-31', 'Mahavir Jayanti', 'Tuesday'], ['2026-04-03', 'Good Friday', 'Friday'], ['2026-05-01', 'Budha Purnima', 'Friday'], ['2026-05-28', 'Id-ul-Zuha (Bakrid)', 'Thursday'],
        ['2026-06-26', 'Muharram', 'Friday'], ['2026-08-15', 'Independence Day', 'Saturday'], ['2026-08-26', 'Milad-un-Nabi or Id-e-Milad (Prophet Mohammad\u2019s Birthday)', 'Wednesday'],
        ['2026-09-04', 'Janmashtami (Vaishnav)', 'Friday'], ['2026-10-02', 'Mahatma Gandhi\u2019s Birthday', 'Friday'], ['2026-10-20', 'Dussehra', 'Tuesday'], ['2026-11-08', 'Diwali (Deepavali)', 'Sunday'],
        ['2026-11-24', 'Guru Nanak\u2019s Birthday', 'Tuesday'], ['2026-12-25', 'Christmas Day', 'Friday']] }
  };
  /* Central Government offices OUTSIDE Delhi / New Delhi: the 14 compulsory holidays of para 2 of the same O.M. (same dates as Annexure-I). The state's Welfare Coordination Committee then chooses 3 more
     from 12 optional occasions (para 3.1); those 3 differ by state, so they are NOT included. Add them as custom holidays once your state's list is notified. */
  (function () {
    var comp = /^(Republic Day|Independence Day|Mahatma Gandhi|Budha Purnima|Christmas Day|Dussehra|Diwali|Good Friday|Guru Nanak|Id-ul-Fitr|Id-ul-Zuha|Mahavir Jayanti|Muharram|Milad-un-Nabi)/;
    ['2026', '2027'].forEach(function (y) {
      var b = PRESETS['in-central-' + y];
      PRESETS['in-central-outside-' + y] = { label: 'India · Central Government offices outside Delhi · ' + y + ' compulsory holidays (14)', year: b.year, kind: 'government',
        jurisdiction: 'India · administrative offices of the Central Government outside Delhi / New Delhi',
        source: b.source.replace(/Annexure-I \(17 gazetted holidays\)/, 'para 2 (14 compulsory holidays, dates as in Annexure-I)'),
        note: 'Only the 14 compulsory holidays. Your state\u2019s Central Government Employees Welfare Coordination Committee adds 3 more, chosen from 12 optional occasions, so add those yourself once notified. Id-ul-Fitr, Id-ul-Zuha, Muharram and Milad-un-Nabi follow your state government\u2019s decision on moon sighting, and Diwali may be observed on Naraka Chaturdasi in some states. No substitute holiday is given when one falls on a weekly off.',
        items: b.items.filter(function (it) { return comp.test(it[1]); }) };
    });
  })();

  /* The three Indian national holidays fall on fixed dates every year, so this preset can be generated for any year. */
  function nationalIndia(year) {
    return { label: 'India · three national holidays (fixed dates) · ' + year, year: year, kind: 'government', jurisdiction: 'India · national holidays',
      source: 'Fixed dates named as the three national holidays in the annual DoPT Office Memoranda on Central Government holidays',
      note: 'Republic Day (26 January), Independence Day (15 August) and Mahatma Gandhi\u2019s Birthday (2 October) only. Festival holidays change every year and are not included.',
      items: [[pad(year, 4) + '-01-26', 'Republic Day'], [pad(year, 4) + '-08-15', 'Independence Day'], [pad(year, 4) + '-10-02', 'Mahatma Gandhi\u2019s Birthday']] };
  }
  /* Working-day summary of one calendar year: per month and in total. weekend: day numbers (Sunday = 0). holidays: list of day numbers. */
  function yearSummary(year, weekend, holidays) {
    var we = cleanWeekend(weekend), hs = holSet(holidays), months = [], m, tot = { days: 0, weekend: 0, holidays: 0, holidaysOnWeekend: 0, working: 0 };
    for (m = 1; m <= 12; m++) {
      var a = toDays(year, m, 1), b = toDays(year, m, dim(year, m)), wc = countWeekdays(a, b), w = 0, i, z, hw = 0, hwe = 0;
      for (i = 0; i < we.length; i++) w += wc[we[i]];
      for (z = a; z <= b; z++) if (hs[z]) { if (we.indexOf(weekday(z)) >= 0) hwe++; else hw++; }
      var row = { month: m, days: b - a + 1, weekend: w, holidays: hw, holidaysOnWeekend: hwe, working: (b - a + 1) - w - hw };
      months.push(row); tot.days += row.days; tot.weekend += w; tot.holidays += hw; tot.holidaysOnWeekend += hwe; tot.working += row.working;
    }
    return { months: months, total: tot, weekend: we };
  }
  function holidaysToCsv(items) {
    return 'date,name,included\r\n' + items.map(function (x) { return x.d + ',' + String(x.n || '').replace(/[\r\n]+/g, ' ') + ',' + (x.on === false ? 'no' : 'yes'); }).join('\r\n') + '\r\n';
  }


  /* ---- Mode 06: week numbers and date information ----
     ISO 8601: weeks start on Monday, week 1 is the week that contains 4 January (equivalently, the first Thursday of the year). */
  function isoWeeksInYear(y) { var j = weekday(toDays(y, 1, 1)); return (j === 4 || (j === 3 && isLeap(y))) ? 53 : 52; }
  /* day number of the Monday that starts ISO week w of ISO week-year y */
  function isoWeekStart(y, w) { var j4 = toDays(y, 1, 4), back = (weekday(j4) + 6) % 7; return j4 - back + (w - 1) * 7; }
  /* US-style numbering used by many calendars: weeks start on Sunday and week 1 is the week that contains 1 January */
  function usWeek(z) { var d = fromDays(z), j1 = toDays(d.y, 1, 1); return Math.floor((z - j1 + weekday(j1)) / 7) + 1; }
  function dateInfo(date, weekendList) {
    var e = validate(date.y, date.m, date.d); if (e) return { ok: false, error: e };
    var z = toDays(date.y, date.m, date.d), wd = weekday(z), iso = isoWeek(z), we = cleanWeekend(weekendList), leap = isLeap(date.y), n = leap ? 366 : 365, doy = dayOfYear(z);
    var ws = z - ((wd + 6) % 7), q = Math.floor((date.m - 1) / 3) + 1, wiy = isoWeeksInYear(iso.year), checks = [];
    checks.push(['The ISO week starts on a Monday: ' + WN[weekday(ws)], weekday(ws) === 1]);
    checks.push(['The date lies inside its week, day ' + (z - ws + 1) + ' of 7', z >= ws && z < ws + 7]);
    checks.push(['Counting whole weeks from week 1 (the week holding 4 January ' + iso.year + ') reaches the same Monday', isoWeekStart(iso.year, iso.week) === ws]);
    checks.push(['The ISO week-year has ' + wiy + ' weeks, so week ' + iso.week + ' is valid', iso.week >= 1 && iso.week <= wiy]);
    var sum = 0, mm; for (mm = 1; mm < date.m; mm++) sum += dim(date.y, mm);
    checks.push(['Day of year by adding month lengths: ' + sum + ' + ' + date.d + ' = ' + (sum + date.d), sum + date.d === doy]);
    var us = usWeek(z);
    return { ok: true, days: z, weekday: wd, dayOfYear: doy, daysInYear: n, daysLeft: n - doy, iso: iso, isoWeeksInYear: wiy, weekStart: ws, weekEnd: ws + 6, month: date.m, quarter: q, leap: leap,
      isWeekend: we.indexOf(wd) >= 0, weekend: we, isoWeekDate: pad(iso.year, 4) + '-W' + pad(iso.week, 2) + '-' + (((wd + 6) % 7) + 1), usWeek: us,
      yearDiffers: iso.year !== date.y, checks: checks, checksOk: checks.every(function (c) { return c[1]; }) };
  }
  /* the seven days of ISO week w of week-year y */
  function weekDates(y, w) {
    if (!isInt(y) || y < MIN_Y || y > MAX_Y) return { ok: false, error: 'Enter the year as a whole number from ' + MIN_Y + ' to ' + MAX_Y + '.' };
    var wiy = isoWeeksInYear(y); if (!isInt(w) || w < 1) return { ok: false, error: 'Enter the week number as a whole number from 1 to ' + wiy + '.' };
    if (w > wiy) return { ok: false, error: 'ISO week-year ' + y + ' has only ' + wiy + ' weeks.' };
    var s = isoWeekStart(y, w), minZ = toDays(MIN_Y, 1, 1), maxZ = toDays(MAX_Y, 12, 31);
    if (s < minZ || s + 6 > maxZ) return { ok: false, error: 'That week reaches outside the supported dates (year ' + MIN_Y + ' to ' + MAX_Y + ').' };
    var back = isoWeek(s), checks = [['The first day is a Monday: ' + WN[weekday(s)], weekday(s) === 1], ['Looking up the first day again gives week ' + w + ' of ' + y, back.week === w && back.year === y],
      ['Looking up the last day again gives week ' + w + ' of ' + y, isoWeek(s + 6).week === w && isoWeek(s + 6).year === y]];
    return { ok: true, year: y, week: w, weeksInYear: wiy, start: s, end: s + 6, checks: checks, checksOk: checks.every(function (c) { return c[1]; }) };
  }

  /* ISO 8601 week: weeks start on Monday, week 1 holds the year's first Thursday. Returns { week, year } (the ISO week-year can differ from the calendar year). */
  function isoWeek(days) {
    var wd = weekday(days) || 7, th = days + (4 - wd), y = fromDays(th).y;
    return { week: Math.floor((th - toDays(y, 1, 1)) / 7) + 1, year: y };
  }
  /* Add or subtract a period. p = { years, months, weeks, days } (whole numbers, 0 or more), sign = +1 or -1.
     Years and months are applied together as calendar months from the ORIGINAL date (day of month kept, otherwise the last valid day),
     then weeks and days as calendar days. A zero period returns the original date. */
  function addPeriod(date, p, sign) {
    var e = validate(date.y, date.m, date.d); if (e) return { ok: false, error: 'Start date: ' + e };
    var k = ['years', 'months', 'weeks', 'days'], i, v = {};
    for (i = 0; i < 4; i++) {
      var x = p[k[i]] == null || p[k[i]] === '' ? 0 : p[k[i]];
      if (!isInt(x)) return { ok: false, error: 'Enter ' + k[i] + ' as a whole number.' };
      if (x < 0) return { ok: false, error: 'Enter ' + k[i] + ' as 0 or more. Use Subtract to go backwards.' };
      if (x > 100000) return { ok: false, error: 'Enter ' + k[i] + ' as 100,000 or less.' };
      v[k[i]] = x;
    }
    sign = sign < 0 ? -1 : 1;
    var s = toDays(date.y, date.m, date.d), tm = v.years * 12 + v.months, td = v.weeks * 7 + v.days;
    var months = sign * tm, afterM = addMonthsDaysRaw(date, months);
    if (afterM === null) return { ok: false, error: 'The result falls outside the supported range (year ' + MIN_Y + ' to ' + MAX_Y + ').' };
    var r = afterM + sign * td, c = fromDays(r);
    if (c.y < MIN_Y || c.y > MAX_Y) return { ok: false, error: 'The result falls outside the supported range (year ' + MIN_Y + ' to ' + MAX_Y + ').' };
    var mc = fromDays(afterM), clamped = mc.d !== date.d;
    return { ok: true, sign: sign, start: s, afterMonths: afterM, afterMonthsDate: mc, clamped: clamped, totalMonths: tm, totalDays: td,
      result: r, date: c, weekday: weekday(r), dayOfYear: dayOfYear(r), iso: isoWeek(r), span: r - s, leap: isLeap(c.y), period: v };
  }
  function addMonthsDaysRaw(date, n) { /* like addMonthsDays but null when the year leaves 1..9999 */
    var t = date.y * 12 + (date.m - 1) + n, ny = Math.floor(t / 12), nm = t - ny * 12 + 1;
    if (ny < MIN_Y || ny > MAX_Y) return null;
    return toDays(ny, nm, Math.min(date.d, dim(ny, nm)));
  }
  function leapDaysBetween(lo, hi) { /* number of 29 February dates in lo..hi inclusive */
    var a = fromDays(lo).y, b = fromDays(hi).y, n = 0, y;
    for (y = a; y <= b; y++) if (isLeap(y)) { var f = toDays(y, 2, 29); if (f >= lo && f <= hi) n++; }
    return n;
  }

  /* ---- text parsing: formats 'dmy', 'mdy', 'ymd'. A 4-digit first number is always read as year-month-day (ISO). ---- */
  var RX = /^\s*(\d{1,4})\s*[\/\-.]\s*(\d{1,4})\s*[\/\-.]\s*(\d{1,4})(?!\d)\s*(.*)$/;
  function parseDate(text, fmt) {
    var m = RX.exec(String(text == null ? '' : text));
    if (!m) return { ok: false, error: 'Enter a date such as ' + example(fmt) + '.' };
    var a = m[1], b = m[2], c = m[3], y, mo, d, f = fmt;
    if (a.length === 4) f = 'ymd';
    if (f === 'ymd') { if (a.length !== 4) return { ok: false, error: 'Write the year with 4 digits first, for example ' + example('ymd') + '.' }; y = +a; mo = +b; d = +c; }
    else { if (c.length !== 4) return { ok: false, error: 'Write the year with 4 digits, for example ' + example(f) + '.' }; y = +c; if (f === 'dmy') { d = +a; mo = +b; } else { mo = +a; d = +b; } }
    var err = validate(y, mo, d);
    if (err) return { ok: false, error: err };
    return { ok: true, y: y, m: mo, d: d, days: toDays(y, mo, d), rest: m[4] };
  }
  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }
  function example(fmt) { return fmt === 'mdy' ? '08/14/2026' : fmt === 'ymd' ? '2026-08-14' : '14/08/2026'; }
  function format(c, fmt) {
    return fmt === 'mdy' ? pad(c.m, 2) + '/' + pad(c.d, 2) + '/' + pad(c.y, 4) : fmt === 'ymd' ? pad(c.y, 4) + '-' + pad(c.m, 2) + '-' + pad(c.d, 2) : pad(c.d, 2) + '/' + pad(c.m, 2) + '/' + pad(c.y, 4);
  }
  function longDate(c) { var z = toDays(c.y, c.m, c.d); return WN[weekday(z)] + ', ' + c.d + ' ' + MN[c.m - 1] + ' ' + c.y; }
  /* One holiday per line: a date, then an optional name (separated by a comma, semicolon, tab or space). Blank lines and lines starting with # are skipped. */
  function parseHolidays(text, fmt) {
    var out = [], errors = [], lines = String(text || '').split(/\r?\n/), i;
    for (i = 0; i < lines.length; i++) {
      var ln = lines[i];
      if (!ln.trim() || /^\s*#/.test(ln) || (i === 0 && /^\s*date\b/i.test(ln))) continue;
      var r = parseDate(ln, fmt);
      if (!r.ok) { errors.push('Line ' + (i + 1) + ': ' + r.error); continue; }
      out.push({ days: r.days, name: String(r.rest || '').replace(/^[\s,;:\-\t]+/, '').trim(), y: r.y, m: r.m, d: r.d });
    }
    return { holidays: out, errors: errors };
  }

  /* ---- Mode 07: bulk calculations (one row per line) ----
     bulkDifference(text, {fmt, inclusive, weekend, holidays}) : each line "start, end [, label]"
     bulkAdd(text, {fmt, weekend, holidays, defaultUnit})      : each line "date, amount [, unit [, label]]"; amount may be signed; unit = days, weeks, months, years or business days.
     Cells are separated by a comma, semicolon or tab. Blank lines and lines starting with # are skipped; a first line with letters and no digits is read as a header. */
  var BULK_MAX = 5000;
  function bulkRows(text) {
    var out = [], lines = String(text == null ? '' : text).split(/\r?\n/), i, first = true;
    for (i = 0; i < lines.length; i++) {
      var l = lines[i]; if (!l.trim() || /^\s*#/.test(l)) continue;
      var cells = l.split(/\t|;|,/).map(function (s) { return s.trim(); });
      if (first) { first = false; if (/[A-Za-z]/.test(cells[0]) && !/\d/.test(cells[0])) continue; }
      out.push({ line: i + 1, cells: cells });
    }
    return out;
  }
  function bulkDate(cell, fmt, what) {
    if (cell == null || cell === '') return { ok: false, error: what + ' is missing.' };
    var p = parseDate(cell, fmt);
    if (!p.ok) return { ok: false, error: what + ': ' + p.error };
    if (String(p.rest || '').trim() !== '') return { ok: false, error: what + ': remove the extra text after the date.' };
    return p;
  }
  function bulkDifference(text, o) {
    o = o || {}; var fmt = o.fmt || 'dmy', rows = bulkRows(text), out = [], i;
    if (rows.length > BULK_MAX) return { ok: false, error: 'At most ' + BULK_MAX + ' rows at a time (found ' + rows.length + ').' };
    for (i = 0; i < rows.length; i++) {
      var r = rows[i], a = bulkDate(r.cells[0], fmt, 'Start date'), b = a.ok ? bulkDate(r.cells[1], fmt, 'End date') : null, row = { line: r.line, label: r.cells.slice(2).join(' ').trim() };
      if (!a.ok) { row.ok = false; row.error = a.error; out.push(row); continue; }
      if (!b.ok) { row.ok = false; row.error = b.error; out.push(row); continue; }
      var d = difference({ start: a, end: b, inclusive: !!o.inclusive, weekend: o.weekend, holidays: o.holidays });
      if (!d.ok) { row.ok = false; row.error = d.error; out.push(row); continue; }
      row.ok = true; row.start = { y: a.y, m: a.m, d: a.d }; row.end = { y: b.y, m: b.m, d: b.d }; row.reversed = d.reversed; row.elapsed = d.elapsed; row.inclusiveDays = d.inclusiveDays; row.days = d.days;
      row.ymd = d.ymd; row.weeks = d.weeks; row.weekRest = d.weekRest; row.weekdays = d.weekdays; row.weekendDays = d.weekendDays; row.business = d.business; row.holidays = d.holidaysOnWorkdays; row.checksOk = d.checksOk;
      out.push(row);
    }
    return { ok: true, rows: out, good: out.filter(function (x) { return x.ok; }).length, bad: out.filter(function (x) { return !x.ok; }).length };
  }
  var UNITS = { day: 'days', days: 'days', d: 'days', week: 'weeks', weeks: 'weeks', w: 'weeks', month: 'months', months: 'months', year: 'years', years: 'years', y: 'years', yr: 'years', yrs: 'years',
    bd: 'bdays', bdays: 'bdays', 'business day': 'bdays', 'business days': 'bdays', 'working day': 'bdays', 'working days': 'bdays', workday: 'bdays', workdays: 'bdays' };
  function bulkAdd(text, o) {
    o = o || {}; var fmt = o.fmt || 'dmy', rows = bulkRows(text), out = [], i, defUnit = UNITS[String(o.defaultUnit || 'days').toLowerCase()] || 'days';
    if (rows.length > BULK_MAX) return { ok: false, error: 'At most ' + BULK_MAX + ' rows at a time (found ' + rows.length + ').' };
    for (i = 0; i < rows.length; i++) {
      var r = rows[i], row = { line: r.line, label: r.cells.slice(3).join(' ').trim() }, a = bulkDate(r.cells[0], fmt, 'Date');
      if (!a.ok) { row.ok = false; row.error = a.error; out.push(row); continue; }
      var amt = r.cells[1] == null ? '' : r.cells[1].replace(/^\+/, '');
      if (!/^-?\d+$/.test(amt)) { row.ok = false; row.error = 'Amount: enter a whole number such as 30 or -15.'; out.push(row); continue; }
      var uc = (r.cells[2] || '').toLowerCase().replace(/\s+/g, ' '), unit = uc === '' ? defUnit : UNITS[uc];
      if (!unit) { row.ok = false; row.error = 'Unit: use days, weeks, months, years or business days.'; out.push(row); continue; }
      var n = +amt, sign = n < 0 ? -1 : 1, k = Math.abs(n), res;
      if (unit === 'bdays') res = addBusiness({ date: a, count: k, sign: sign, weekend: o.weekend, holidays: o.holidays });
      else { var p = {}; p[unit] = k; res = addPeriod(a, p, sign); }
      if (!res.ok) { row.ok = false; row.error = res.error; out.push(row); continue; }
      row.ok = true; row.start = { y: a.y, m: a.m, d: a.d }; row.startWeekday = weekday(toDays(a.y, a.m, a.d)); row.amount = n; row.unit = unit; row.result = res.date; row.weekday = res.weekday; row.dayOfYear = res.dayOfYear; row.iso = res.iso;
      row.clamped = !!res.clamped; out.push(row);
    }
    return { ok: true, rows: out, good: out.filter(function (x) { return x.ok; }).length, bad: out.filter(function (x) { return !x.ok; }).length };
  }
  function csvCell(v) { var s = String(v == null ? '' : v); return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function iso8(c) { return pad(c.y, 4) + '-' + pad(c.m, 2) + '-' + pad(c.d, 2); }
  /* CSV with unambiguous ISO dates whatever format was typed */
  function bulkToCsv(kind, res) {
    var head, lines;
    if (kind === 'diff') {
      head = 'line,start,end,label,elapsed_days,days_counted,years,months,days,weeks,remaining_days,weekdays,weekend_days,business_days,holidays_on_working_days,note';
      lines = res.rows.map(function (r) { return r.ok ? [r.line, iso8(r.start), iso8(r.end), r.label, r.elapsed, r.days, r.ymd.y, r.ymd.m, r.ymd.d, r.weeks, r.weekRest, r.weekdays, r.weekendDays, r.business, r.holidays, r.reversed ? 'end date is before the start date' : ''] : [r.line, '', '', r.label, '', '', '', '', '', '', '', '', '', '', '', r.error]; });
    } else {
      head = 'line,start,amount,unit,label,result_date,weekday,day_of_year,iso_week,iso_week_year,note';
      lines = res.rows.map(function (r) { return r.ok ? [r.line, iso8(r.start), r.amount, r.unit === 'bdays' ? 'business days' : r.unit, r.label, iso8(r.result), WN[r.weekday], r.dayOfYear, r.iso.week, r.iso.year, r.clamped ? 'month-end: last valid day used' : ''] : [r.line, '', '', '', r.label, '', '', '', '', '', r.error]; });
    }
    return head + '\r\n' + lines.map(function (c) { return c.map(csvCell).join(','); }).join('\r\n') + (lines.length ? '\r\n' : '');
  }
  return { bulkDifference: bulkDifference, bulkAdd: bulkAdd, bulkToCsv: bulkToCsv, BULK_MAX: BULK_MAX, MIN_Y: MIN_Y, MAX_Y: MAX_Y, MN: MN, WN: WN, isLeap: isLeap, dim: dim, validate: validate, toDays: toDays, fromDays: fromDays,
    weekday: weekday, dayOfYear: dayOfYear, addMonthsDays: addMonthsDays, ymdBetween: ymdBetween, countWeekdays: countWeekdays,
    difference: difference, addBusiness: addBusiness, countdown: countdown, PRESETS: PRESETS, nationalIndia: nationalIndia, yearSummary: yearSummary, holidaysToCsv: holidaysToCsv, dateInfo: dateInfo, weekDates: weekDates, isoWeeksInYear: isoWeeksInYear, isoWeekStart: isoWeekStart, usWeek: usWeek, workingIn: workingIn, workingLoop: workingLoop, isWorking: isWorking, holSet: holSet, cleanWeekend: cleanWeekend, isoWeek: isoWeek, addPeriod: addPeriod, parseDate: parseDate, parseHolidays: parseHolidays, format: format, longDate: longDate, example: example, addDaysDate: addDaysDate };
});
