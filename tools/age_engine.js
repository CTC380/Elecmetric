/* Elecmetric Age Engine (Age Calculator, Modes 01 to 06: Exact Age, Age on Any Date, Next Birthday, Age Difference, Age Eligibility, Bulk Age).
   Date-only arithmetic: every date is a whole day number (days since 1970-01-01, proleptic Gregorian).
   No Date objects in the calculation, no timestamps, no time zones, so daylight saving can never move a result by a day.
   Supported range: 0001-01-01 to 9999-12-31.
   Shares its day-number arithmetic and month convention with the Elecmetric Date Engine (calculators/date-calculator).

   Conventions (published on the page):
   - Age in years = completed birthdays. A person is N years old from the day of their Nth birthday.
   - Months and days are counted forward from the LAST BIRTHDAY, keeping its day of the month, or the last day of a shorter month.
   - A 29 February birthday falls on 28 February or on 1 March in a common year: the person chooses ('feb28' or 'mar1'). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ElecAge = factory();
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
  /* Add n calendar months to a day number from THAT date: keep the day of month, otherwise the last day of the target month. */
  function addMonthsDays(days, n) {
    var c = fromDays(days), t = c.y * 12 + (c.m - 1) + n, ny = Math.floor(t / 12), nm = t - ny * 12 + 1;
    return toDays(ny, nm, Math.min(c.d, dim(ny, nm)));
  }
  function normPolicy(p) { return p === 'mar1' ? 'mar1' : 'feb28'; }
  /* The birthday of a person born on dob (day number) in calendar year y, as a day number. */
  function birthdayInYear(dob, y, policy) {
    var c = fromDays(dob);
    if (c.m === 2 && c.d === 29 && !isLeap(y)) return normPolicy(policy) === 'mar1' ? toDays(y, 3, 1) : toDays(y, 2, 28);
    return toDays(y, c.m, c.d);
  }

  /* opts: { dob:{y,m,d}, asOf:{y,m,d}, feb29:'feb28'|'mar1' } */
  function age(opts) {
    var e1 = validate(opts.dob.y, opts.dob.m, opts.dob.d); if (e1) return { ok: false, error: 'Date of birth: ' + e1 };
    var e2 = validate(opts.asOf.y, opts.asOf.m, opts.asOf.d); if (e2) return { ok: false, error: 'Age as of: ' + e2 };
    var policy = normPolicy(opts.feb29);
    var dob = toDays(opts.dob.y, opts.dob.m, opts.dob.d), asOf = toDays(opts.asOf.y, opts.asOf.m, opts.asOf.d);
    if (asOf < dob) return { ok: false, future: true, error: 'The date of birth is after the “age as of” date, so there is no age to calculate yet. Choose a reference date on or after the date of birth.' };
    var dc = fromDays(dob), ac = fromDays(asOf), leapDob = dc.m === 2 && dc.d === 29;

    /* completed birthdays */
    var years = ac.y - dc.y - (birthdayInYear(dob, ac.y, policy) > asOf ? 1 : 0);
    var last = years === 0 ? dob : birthdayInYear(dob, dc.y + years, policy);          /* the last birthday (the date of birth itself before the first birthday) */
    var after = birthdayInYear(dob, dc.y + years + 1, policy);                         /* the birthday that follows it */
    /* whole months since the last birthday: at most 11, counted from the last birthday and keeping its day of month */
    var months = 0;
    while (months < 11 && addMonthsDays(last, months + 1) <= asOf) months++;
    var anchor = addMonthsDays(last, months), rest = asOf - anchor;

    /* next birthday: the first birthday on or after the reference date, always after the year of birth */
    var ny = Math.max(dc.y + 1, ac.y), nb = birthdayInYear(dob, ny, policy);
    if (nb < asOf) { ny++; nb = birthdayInYear(dob, ny, policy); }
    var totalDays = asOf - dob, totalMonths = years * 12 + months;

    var checks = [], i;
    /* route 1: put the pieces back together from the last birthday */
    checks.push(['The last birthday + ' + months + ' calendar month(s) + ' + rest + ' day(s) lands exactly on the reference date', addMonthsDays(last, months) + rest === asOf]);
    /* route 2: count completed birthdays one by one, without the year-difference formula */
    var count = 0; for (i = dc.y + 1; i <= ac.y; i++) if (birthdayInYear(dob, i, policy) <= asOf) count++;
    checks.push(['Counting the birthdays on or before the reference date one by one gives ' + count + ' (years = ' + years + ')', count === years]);
    /* route 3: the reference date is before the next birthday, and on or after the last one */
    checks.push(['The reference date is on or after the last birthday and before the birthday that follows it', last <= asOf && asOf < after]);
    /* route 4: the platform UTC date library, used only as a cross-check of the total day count */
    if (typeof Date !== 'undefined') {
      var u = function (c) { var dt = new Date(0); dt.setUTCFullYear(c.y, c.m - 1, c.d); dt.setUTCHours(0, 0, 0, 0); return Math.round(dt.getTime() / 86400000); };
      checks.push(['The total of ' + totalDays + ' day(s) equals the difference found with the browser’s UTC date library', u(ac) - u(dc) === totalDays]);
    }
    checks.push(['Years, months and days are in range (months 0 to 11, days 0 or more)', years >= 0 && months >= 0 && months <= 11 && rest >= 0]);

    return {
      ok: true, policy: policy, leapDob: leapDob, dob: dob, asOf: asOf, dobDate: dc, asOfDate: ac,
      years: years, months: months, days: rest, totalMonths: totalMonths, totalDays: totalDays,
      weeks: Math.floor(totalDays / 7), weekRest: totalDays % 7,
      nominalHours: totalDays * 24, nominalMinutes: totalDays * 1440, nominalSeconds: totalDays * 86400,
      birthWeekday: weekday(dob), asOfWeekday: weekday(asOf),
      lastBirthday: last, lastBirthdayDate: fromDays(last), anchor: anchor, anchorDate: fromDays(anchor), afterBirthday: after,
      birthdayToday: years > 0 && last === asOf,
      nextBirthday: nb, nextBirthdayDate: fromDays(nb), nextBirthdayWeekday: weekday(nb), daysToNext: nb - asOf, turning: ny - dc.y,
      feb29Shifted: leapDob && !isLeap(ac.y),
      checks: checks, checksOk: checks.every(function (c) { return c[1]; })
    };
  }

  /* ---- text parsing: formats 'dmy', 'mdy', 'ymd'. A 4-digit first number is always read as year-month-day (ISO). ---- */
  var RX = /^\s*(\d{1,4})\s*[\/\-.]\s*(\d{1,4})\s*[\/\-.]\s*(\d{1,4})(?!\d)\s*(.*)$/;
  function pad(n, w) { var s = String(n); while (s.length < w) s = '0' + s; return s; }
  function example(fmt) { return fmt === 'mdy' ? '06/15/2000' : fmt === 'ymd' ? '2000-06-15' : '15/06/2000'; }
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
  function format(c, fmt) {
    return fmt === 'mdy' ? pad(c.m, 2) + '/' + pad(c.d, 2) + '/' + pad(c.y, 4) : fmt === 'ymd' ? pad(c.y, 4) + '-' + pad(c.m, 2) + '-' + pad(c.d, 2) : pad(c.d, 2) + '/' + pad(c.m, 2) + '/' + pad(c.y, 4);
  }
  function longDate(c) { var z = toDays(c.y, c.m, c.d); return WN[weekday(z)] + ', ' + c.d + ' ' + MN[c.m - 1] + ' ' + c.y; }

  /* ---- Mode 02: age on several reference dates, and the date a given age is reached ---- */
  /* One reference date per line: a date, then an optional label (separated by a comma, semicolon, tab or space). Blank lines and lines starting with # are skipped. */
  function parseDateList(text, fmt) {
    var out = [], errors = [], lines = String(text || '').split(/\r?\n/), i;
    for (i = 0; i < lines.length; i++) {
      var ln = lines[i];
      if (!ln.trim() || /^\s*#/.test(ln) || (i === 0 && /^\s*date\b/i.test(ln))) continue;
      var r = parseDate(ln, fmt);
      if (!r.ok) { errors.push('Line ' + (i + 1) + ': ' + r.error); continue; }
      out.push({ y: r.y, m: r.m, d: r.d, days: r.days, label: String(r.rest || '').replace(/^[\s,;:\-\t]+/, '').trim() });
    }
    return { dates: out, errors: errors };
  }
  /* Age of one person on each of several reference dates (same rules as age()). refs: [{y,m,d,label}] */
  function ageOnDates(dob, refs, policy) {
    return refs.map(function (r) { return { ref: r, label: r.label || '', result: age({ dob: dob, asOf: r, feb29: policy }) }; });
  }
  /* The date on which a person born on dob completes n years (n = 0 is the date of birth). null when the year would pass 9999. */
  function reachDate(dob, n, policy) {
    if (!isInt(n) || n < 0) return null;
    var c = fromDays(toDays(dob.y, dob.m, dob.d)), y = c.y + n;
    if (y > MAX_Y) return null;
    return n === 0 ? toDays(dob.y, dob.m, dob.d) : birthdayInYear(toDays(dob.y, dob.m, dob.d), y, policy);
  }

  /* ---- Mode 03: next birthdays, countdown, life-day milestones ---- */
  /* The next `count` birthdays on or after asOf (day numbers), always after the year of birth; stops at year 9999. */
  function nextBirthdays(dob, asOf, count, policy) {
    var out = [], dc = fromDays(dob), y = Math.max(dc.y + 1, fromDays(asOf).y), b;
    while (out.length < count && y <= MAX_Y) {
      b = birthdayInYear(dob, y, policy);
      if (b >= asOf) out.push({ day: b, date: fromDays(b), weekday: weekday(b), turning: y - dc.y, away: b - asOf });
      y++;
    }
    return out;
  }
  /* Calendar countdown from one day to a later day: whole months (counted from `from`, month-end clamped), then days. */
  function countdown(from, to) {
    var months = 0, total = to - from;
    if (total < 0) return null;
    while (addMonthsDays(from, months + 1) <= to) months++;
    return { total: total, months: months, days: to - addMonthsDays(from, months), weeks: Math.floor(total / 7), weekRest: total % 7 };
  }
  /* The date on which the person has lived n days (day 0 is the date of birth). */
  function lifeDay(dob, n) { return dob + n; }

  /* ---- Mode 04: age difference between two people ----
     The exact gap is the age of the OLDER person on the YOUNGER person's date of birth (completed years, whole months, days).
     opts: { a:{y,m,d}, b:{y,m,d}, asOf:{y,m,d} (optional), feb29:'feb28'|'mar1' } */
  function ageDifference(opts) {
    var e1 = validate(opts.a.y, opts.a.m, opts.a.d); if (e1) return { ok: false, error: 'Person A date of birth: ' + e1 };
    var e2 = validate(opts.b.y, opts.b.m, opts.b.d); if (e2) return { ok: false, error: 'Person B date of birth: ' + e2 };
    var policy = normPolicy(opts.feb29), da = toDays(opts.a.y, opts.a.m, opts.a.d), db = toDays(opts.b.y, opts.b.m, opts.b.d);
    var same = da === db, older = same ? 'same' : (da < db ? 'a' : 'b');
    var od = da < db ? opts.a : opts.b, yd = da < db ? opts.b : opts.a;
    var gap = age({ dob: od, asOf: yd, feb29: policy });
    var res = { ok: true, policy: policy, same: same, older: older, daysA: da, daysB: db, gap: gap, gapDays: Math.abs(db - da),
      gapWeeks: Math.floor(Math.abs(db - da) / 7), gapWeekRest: Math.abs(db - da) % 7, ageA: null, ageB: null, asOf: null, yearsApart: null, reachDay: null, reachAge: null };
    var checks = [];
    checks.push(['The exact gap + the older person’s date of birth lands on the younger person’s date of birth (' + gap.years + ' y ' + gap.months + ' m ' + gap.days + ' d)', gap.ok && gap.checksOk]);
    checks.push(['The gap of ' + res.gapDays + ' day(s) equals the difference between the two day numbers', gap.totalDays === res.gapDays]);
    if (opts.asOf) {
      var ee = validate(opts.asOf.y, opts.asOf.m, opts.asOf.d); if (ee) return { ok: false, error: 'Age as of: ' + ee };
      var z = toDays(opts.asOf.y, opts.asOf.m, opts.asOf.d); res.asOf = z; res.asOfDate = fromDays(z);
      res.ageA = z < da ? { ok: false, notBorn: true } : age({ dob: opts.a, asOf: opts.asOf, feb29: policy });
      res.ageB = z < db ? { ok: false, notBorn: true } : age({ dob: opts.b, asOf: opts.asOf, feb29: policy });
      if (res.ageA.ok && res.ageB.ok) {
        res.yearsApart = Math.abs(res.ageA.years - res.ageB.years);
        checks.push(['Both ages on the reference date are consistent with the gap: the older person’s age is never below the younger person’s', (older === 'b' ? res.ageB.totalDays >= res.ageA.totalDays : res.ageA.totalDays >= res.ageB.totalDays)]);
        checks.push(['Total days lived differ by exactly the gap of ' + res.gapDays + ' day(s)', Math.abs(res.ageA.totalDays - res.ageB.totalDays) === res.gapDays]);
        if (!same) { var olderAge = older === 'a' ? res.ageA.years : res.ageB.years; res.reachAge = olderAge; res.reachDay = reachDate(yd, olderAge, policy); }
      }
    }
    res.checks = checks; res.checksOk = checks.every(function (c) { return c[1]; });
    return res;
  }

  /* ---- Mode 05: age eligibility on a cut-off date, for limits the user enters (no exam presets) ----
     Eligible when  min <= completed years on the cut-off date < U,  where
       U = max + relax        for rule 'under' (the person must NOT have completed max + relax years), or
       U = max + relax + 1    for rule 'upto'  (the person may be up to max + relax years old, any months and days).
     o: { dob:{y,m,d}, cutoff:{y,m,d}, min:int|null, max:int|null, rule:'under'|'upto', relax:int, feb29 } */
  function yearsOn(dobDays, cutDays, policy) {            /* completed years on cutDays of someone born on dobDays; -1 if not yet born */
    if (cutDays < dobDays) return -1;
    var d = fromDays(dobDays), c = fromDays(cutDays);
    return c.y - d.y - (birthdayInYear(dobDays, c.y, policy) > cutDays ? 1 : 0);
  }
  function okInt(v, lo, hi) { return typeof v === 'number' && isInt(v) && v >= lo && v <= hi; }
  function limitU(max, rule, relax) { return max === null ? null : max + relax + (rule === 'upto' ? 1 : 0); }
  function eligibleYears(yrs, min, U) { return yrs >= 0 && (min === null || yrs >= min) && (U === null || yrs < U); }
  function eligibility(o) {
    var e1 = validate(o.dob.y, o.dob.m, o.dob.d); if (e1) return { ok: false, error: 'Date of birth: ' + e1 };
    var e2 = validate(o.cutoff.y, o.cutoff.m, o.cutoff.d); if (e2) return { ok: false, error: 'Cut-off date: ' + e2 };
    var min = o.min === undefined ? null : o.min, max = o.max === undefined ? null : o.max, relax = o.relax || 0, rule = o.rule === 'upto' ? 'upto' : 'under', policy = normPolicy(o.feb29);
    if (min !== null && !okInt(min, 0, 150)) return { ok: false, error: 'Minimum age must be a whole number from 0 to 150.' };
    if (max !== null && !okInt(max, 0, 150)) return { ok: false, error: 'Maximum age must be a whole number from 0 to 150.' };
    if (!okInt(relax, 0, 50)) return { ok: false, error: 'Relaxation must be a whole number of years from 0 to 50.' };
    if (min === null && max === null) return { ok: false, error: 'Enter a minimum age, a maximum age, or both.' };
    var dob = toDays(o.dob.y, o.dob.m, o.dob.d), cut = toDays(o.cutoff.y, o.cutoff.m, o.cutoff.d), U = limitU(max, rule, relax);
    var a = age({ dob: o.dob, asOf: o.cutoff, feb29: policy }), yrs = yearsOn(dob, cut, policy);
    var minOk = yrs >= 0 && (min === null || yrs >= min), maxOk = yrs >= 0 && (U === null || yrs < U);
    var res = { ok: true, policy: policy, rule: rule, relax: relax, min: min, max: max, U: U, dob: dob, cut: cut, notBorn: yrs < 0, age: a.ok ? a : null, years: yrs,
      minOk: minOk, maxOk: maxOk, eligible: minOk && maxOk, reason: yrs < 0 ? 'notBorn' : (!minOk ? 'tooYoung' : (!maxOk ? 'overAge' : 'eligible')) };
    /* the dates this person is eligible for: from the date the minimum age is reached to the day before the limit is reached */
    res.firstEligibleCutoff = min === null ? dob : (reachDate(o.dob, min, policy));
    var over = U === null ? null : reachDate(o.dob, U, policy);
    res.overAgeFrom = over; res.lastEligibleCutoff = over === null ? null : over - 1;
    res.windowEmpty = res.lastEligibleCutoff !== null && res.firstEligibleCutoff !== null && res.lastEligibleCutoff < res.firstEligibleCutoff;
    /* the dates of birth that are eligible on this cut-off: found by search, because age falls as the date of birth moves later */
    var lo = toDays(MIN_Y, 1, 1), hi = cut, from, to, i, a2, b2, mid;
    if (U === null) from = lo; else { a2 = lo; b2 = hi + 1; while (a2 < b2) { mid = Math.floor((a2 + b2) / 2); if (yearsOn(mid, cut, policy) < U) b2 = mid; else a2 = mid + 1; } from = a2; }
    if (min === null || min === 0) to = hi; else { a2 = lo - 1; b2 = hi; while (a2 < b2) { mid = Math.floor((a2 + b2 + 1) / 2); if (mid >= lo && yearsOn(mid, cut, policy) >= min) a2 = mid; else b2 = mid - 1; } to = a2 >= lo ? a2 : null; }
    res.dobFrom = from; res.dobTo = to; res.openFrom = U === null; res.rangeEmpty = to === null || from > to || from > hi;
    if (res.rangeEmpty) { res.dobFrom = null; res.dobTo = null; }
    if (relax > 0 && max !== null) {   /* the same range without the relaxation, for comparison */
      var U0 = limitU(max, rule, 0), a3 = lo, b3 = hi + 1; while (a3 < b3) { mid = Math.floor((a3 + b3) / 2); if (yearsOn(mid, cut, policy) < U0) b3 = mid; else a3 = mid + 1; }
      res.baseDobFrom = a3 > hi || (res.dobTo !== null && a3 > res.dobTo) ? null : a3;
    }
    /* the other maximum-age wording, so the person can see whether it matters */
    if (max !== null) { var U2 = limitU(max, rule === 'upto' ? 'under' : 'upto', relax); res.otherRuleEligible = eligibleYears(yrs, min, U2); res.otherRule = rule === 'upto' ? 'under' : 'upto'; }
    var checks = [];
    checks.push(['The age on the cut-off date (' + (yrs < 0 ? 'not yet born' : yrs + ' completed year(s)') + ') matches the exact-age engine', yrs < 0 ? !a.ok : a.years === yrs]);
    var viaDates = yrs >= 0 && res.firstEligibleCutoff <= cut && (res.overAgeFrom === null || cut < res.overAgeFrom);
    checks.push(['The verdict agrees with the dates the person reaches the minimum age and the limit (' + (viaDates ? 'inside' : 'outside') + ' the eligible window)', yrs < 0 || viaDates === res.eligible]);
    if (!res.rangeEmpty) {
      checks.push(['A date of birth on the first allowed day is eligible, and the day before it is not (when there is an earliest limit)', eligibleYears(yearsOn(res.dobFrom, cut, policy), min, U) && (U === null || !eligibleYears(yearsOn(res.dobFrom - 1, cut, policy), min, U))]);
      checks.push(['A date of birth on the last allowed day is eligible, and the day after it is not', eligibleYears(yearsOn(res.dobTo, cut, policy), min, U) && !eligibleYears(yearsOn(res.dobTo + 1, cut, policy), min, U)]);
      checks.push(['This person’s verdict matches whether the date of birth lies inside the allowed range', (dob >= res.dobFrom && dob <= res.dobTo) === res.eligible]);
    } else checks.push(['No date of birth satisfies these limits, so this person is not eligible', !res.eligible]);
    res.checks = checks; res.checksOk = checks.every(function (c) { return c[1]; });
    return res;
  }

  /* ---- Mode 06: bulk age from pasted rows or a CSV file ---- */
  var MAX_ROWS = 20000;
  function stripBom(t) { return String(t == null ? '' : t).replace(/^\uFEFF/, ''); }
  /* Delimiter: the one of , tab ; | that occurs most in the first non-empty line, outside quotes. */
  function detectDelim(text) {
    var cands = [',', '\t', ';', '|'], counts = [0, 0, 0, 0], inq = false, i, c, k, seen = false;
    for (i = 0; i < text.length; i++) {
      c = text.charAt(i);
      if (c === '"') inq = !inq;
      else if (!inq && (c === '\n' || c === '\r')) { if (seen) break; }
      else if (!inq) { if (!/\s/.test(c) || c === '\t') seen = true; k = cands.indexOf(c); if (k >= 0) counts[k]++; }
    }
    var best = 0; for (i = 1; i < 4; i++) if (counts[i] > counts[best]) best = i;
    return counts[best] === 0 ? ',' : cands[best];
  }
  /* RFC 4180-style splitting: quoted fields, doubled quotes, line breaks inside quotes, CRLF or LF. */
  function splitCsv(text, delim) {
    var rows = [], row = [], f = '', inq = false, i = 0, c;
    while (i < text.length) {
      c = text.charAt(i);
      if (inq) { if (c === '"') { if (text.charAt(i + 1) === '"') { f += '"'; i += 2; continue; } inq = false; i++; continue; } f += c; i++; continue; }
      if (c === '"' && f === '') { inq = true; i++; continue; }
      if (c === delim) { row.push(f); f = ''; i++; continue; }
      if (c === '\r' || c === '\n') { if (c === '\r' && text.charAt(i + 1) === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; i++; continue; }
      f += c; i++;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows;
  }
  function dateish(s, fmt) { var p = parseDate(s, fmt); return p.ok && !String(p.rest || '').trim(); }
  /* Finds the columns and the rows. With a header row the columns are found by their names; without one:
     1 column = date of birth; 2 columns = name, date of birth (or date of birth then age-as-on date, or date of birth then name, when the first is a date); 3 or more = name, date of birth, age-as-on date. */
  function parseBulk(text, fmt) {
    var t = stripBom(text), errors = [], grid = splitCsv(t, detectDelim(t)).filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
    if (!grid.length) return { rows: [], errors: ['No rows found. Paste one person per line, or choose a CSV file.'], header: false, cols: { name: -1, dob: -1, asof: -1 } };
    var first = grid[0], header = !first.some(function (c) { return dateish(c, fmt); }) && first.some(function (c) { return /[a-z]/i.test(c); });
    var n = 0, i, j; grid.forEach(function (r) { if (r.length > n) n = r.length; });
    var cols = { name: -1, dob: -1, asof: -1 }, data = header ? grid.slice(1) : grid;
    if (header) {
      first.forEach(function (h, k) { var x = String(h).trim(); if (cols.dob < 0 && /birth|\bdob\b|d\.o\.b|\bborn\b/i.test(x)) cols.dob = k; else if (cols.asof < 0 && /as\s*(of|on)|\basof\b|reference|cut[\s-]?off|age\s*on/i.test(x)) cols.asof = k; });
      if (cols.dob < 0) {  /* the column whose values look most like dates */
        var best = -1, bestN = 0; for (j = 0; j < n; j++) { if (j === cols.asof) continue; var cnt = 0; for (i = 0; i < Math.min(data.length, 20); i++) if (dateish(data[i][j] || '', fmt)) cnt++; if (cnt > bestN) { bestN = cnt; best = j; } }
        cols.dob = best;
      }
      first.forEach(function (h, k) { if (cols.name < 0 && k !== cols.dob && k !== cols.asof && /name|\bid\b|ref|roll|emp|code|no\.?$|sl/i.test(String(h))) cols.name = k; });
      if (cols.name < 0) for (j = 0; j < n; j++) if (j !== cols.dob && j !== cols.asof) { cols.name = j; break; }
      if (cols.dob < 0) return { rows: [], errors: ['Could not find the date of birth column. Name it “Date of birth” or “DOB”, or give each row a valid date.'], header: true, cols: cols };
    } else if (n === 1) cols.dob = 0;
    else if (n === 2) { if (dateish(first[0] || '', fmt)) { cols.dob = 0; if (dateish(first[1] || '', fmt)) cols.asof = 1; else cols.name = 1; } else { cols.name = 0; cols.dob = 1; } }
    else { cols.name = 0; cols.dob = 1; cols.asof = 2; }
    var rows = [];
    if (data.length > MAX_ROWS) { errors.push('Only the first ' + MAX_ROWS + ' rows are used; this input has ' + data.length + '.'); data = data.slice(0, MAX_ROWS); }
    data.forEach(function (r, k) {
      var g = function (c) { return c >= 0 && r[c] !== undefined ? String(r[c]).trim() : ''; };
      rows.push({ row: k + 1, name: g(cols.name), dobText: g(cols.dob), asofText: g(cols.asof) });
    });
    return { rows: rows, errors: errors, header: header, cols: cols };
  }
  function pad2(n) { return n < 10 ? '0' + n : String(n); }
  function isoDate(c) { return pad(c.y, 4) + '-' + pad2(c.m) + '-' + pad2(c.d); }
  /* opts: { fmt, asOf:{y,m,d}|null (used when a row has no age-as-on date), feb29, elig:null|{min,max,rule,relax} } */
  function bulkAge(rows, opts) {
    var policy = normPolicy(opts.feb29), out = [], sum = { total: rows.length, ok: 0, errors: 0, eligible: 0, ineligible: 0 };
    rows.forEach(function (r) {
      var o = { row: r.row, name: r.name, ok: false, error: '' }, dob = parseDate(r.dobText, opts.fmt), as;
      if (!dob.ok || String(dob.rest || '').trim()) o.error = 'Date of birth: ' + (dob.ok ? 'remove the extra text after the date.' : (r.dobText === '' ? 'missing.' : dob.error));
      else {
        if (r.asofText !== '') { as = parseDate(r.asofText, opts.fmt); if (!as.ok || String(as.rest || '').trim()) o.error = 'Age as on: ' + (as.ok ? 'remove the extra text after the date.' : as.error); }
        else if (opts.asOf) as = opts.asOf; else o.error = 'Age as on: no date given.';
      }
      if (!o.error) {
        var a = age({ dob: dob, asOf: as, feb29: policy });
        if (!a.ok) o.error = a.future ? 'Date of birth is after the age-as-on date.' : a.error;
        else {
          o.ok = true; o.dob = isoDate(dob); o.asOf = isoDate(as); o.years = a.years; o.months = a.months; o.days = a.days; o.totalMonths = a.totalMonths; o.totalDays = a.totalDays;
          o.nextBirthday = isoDate(a.nextBirthdayDate); o.daysToNext = a.daysToNext; o.turning = a.turning; o.checksOk = a.checksOk;
          if (opts.elig) { var e = eligibility({ dob: dob, cutoff: as, min: opts.elig.min, max: opts.elig.max, rule: opts.elig.rule, relax: opts.elig.relax, feb29: policy });
            if (e.ok) { o.eligible = e.eligible; o.reason = e.reason; if (e.eligible) sum.eligible++; else sum.ineligible++; } else { o.eligible = null; o.reason = e.error; } }
        }
      }
      if (o.ok) sum.ok++; else sum.errors++;
      out.push(o);
    });
    return { rows: out, summary: sum };
  }
  /* A CSV cell. Text that a spreadsheet could run as a formula (starts with = + - @ tab or CR) gets a leading apostrophe. */
  function csvCell(v) {
    if (v === null || v === undefined) return '';
    var s = String(v);
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n;]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  var REASON = { eligible: 'Eligible', tooYoung: 'Too young', overAge: 'Over the age limit', notBorn: 'Not born on the cut-off date' };
  function toCsv(result, withElig) {
    var head = ['Row', 'Name', 'Date of birth', 'Age as on', 'Years', 'Months', 'Days', 'Total months', 'Total days', 'Next birthday', 'Days to next birthday', 'Turning'];
    if (withElig) head.push('Eligible', 'Eligibility result'); head.push('Note');
    var lines = [head.map(csvCell).join(',')];
    result.rows.forEach(function (r) {
      var c = [r.row, r.name, r.dob, r.asOf, r.years, r.months, r.days, r.totalMonths, r.totalDays, r.nextBirthday, r.daysToNext, r.turning];
      if (withElig) c.push(r.ok ? (r.eligible === null ? '' : (r.eligible ? 'Yes' : 'No')) : '', r.ok ? (REASON[r.reason] || r.reason || '') : '');
      c.push(r.ok ? '' : r.error);
      lines.push(c.map(csvCell).join(','));
    });
    return lines.join('\r\n') + '\r\n';
  }

  /* ---- Excel export (Mode 06): a minimal .xlsx written in the browser, no library, no upload ----
     A .xlsx is a zip of XML parts. The parts are stored (not compressed), each with its CRC-32. Text is written as inline strings,
     so a name such as =SUM(A1) stays text and can never run as a formula. Dates before 1 March 1900 are written as ISO text because
     Excel has no date serial for them. */
  var CRC_T = null;
  function crc32(b) {
    if (!CRC_T) { CRC_T = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1); CRC_T[n] = c >>> 0; } }
    var crc = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) crc = CRC_T[(crc ^ b[i]) & 255] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }
  function utf8(s) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s);
    var e = unescape(encodeURIComponent(s)), a = new Uint8Array(e.length), i; for (i = 0; i < e.length; i++) a[i] = e.charCodeAt(i); return a;
  }
  /* files: [{ name, text }] -> Uint8Array of a zip with stored entries */
  function zipStore(files) {
    var parts = [], central = [], offset = 0, total = 0, i;
    files.forEach(function (f) {
      var nm = utf8(f.name), data = utf8(f.text), crc = crc32(data), lh = new Uint8Array(30 + nm.length), dv = new DataView(lh.buffer);
      dv.setUint32(0, 0x04034b50, true); dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true); dv.setUint16(8, 0, true); dv.setUint16(10, 0, true); dv.setUint16(12, 33, true);
      dv.setUint32(14, crc, true); dv.setUint32(18, data.length, true); dv.setUint32(22, data.length, true); dv.setUint16(26, nm.length, true); dv.setUint16(28, 0, true); lh.set(nm, 30);
      var ch = new Uint8Array(46 + nm.length), cv = new DataView(ch.buffer);
      cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true); cv.setUint16(8, 0x0800, true); cv.setUint16(10, 0, true); cv.setUint16(12, 0, true); cv.setUint16(14, 33, true);
      cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true); cv.setUint16(28, nm.length, true); cv.setUint32(42, offset, true); ch.set(nm, 46);
      parts.push(lh, data); central.push(ch); offset += lh.length + data.length;
    });
    var csize = 0; central.forEach(function (c) { csize += c.length; });
    var end = new Uint8Array(22), ev = new DataView(end.buffer);
    ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true); ev.setUint32(12, csize, true); ev.setUint32(16, offset, true);
    parts = parts.concat(central, [end]); parts.forEach(function (p) { total += p.length; });
    var out = new Uint8Array(total), pos = 0; for (i = 0; i < parts.length; i++) { out.set(parts[i], pos); pos += parts[i].length; }
    return out;
  }
  function xmlEsc(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function colName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function xCell(ref, v, style) {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'number') return '<c r="' + ref + '"' + (style ? ' s="' + style + '"' : '') + '><v>' + v + '</v></c>';
    return '<c r="' + ref + '" t="inlineStr"' + (style ? ' s="' + style + '"' : '') + '><is><t xml:space="preserve">' + xmlEsc(v) + '</t></is></c>';
  }
  function xDate(ref, iso) {   /* a real Excel date when possible, otherwise the ISO text */
    if (!iso) return '';
    var p = String(iso).split('-'), z = toDays(+p[0], +p[1], +p[2]) + 25569;
    return z >= 61 ? '<c r="' + ref + '" s="2"><v>' + z + '</v></c>' : xCell(ref, iso);
  }
  var XNS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  var XHEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  /* result: bulkAge() result; withElig: include the eligibility columns; opts: { policy: 'feb28'|'mar1' } -> Uint8Array (.xlsx) */
  function toXlsx(result, withElig, opts) {
    opts = opts || {};
    var head = ['Row', 'Name', 'Date of birth', 'Age as on', 'Years', 'Months', 'Days', 'Total months', 'Total days', 'Next birthday', 'Days to next birthday', 'Turning'];
    if (withElig) head.push('Eligible', 'Eligibility result'); head.push('Note');
    var last = colName(head.length - 1), rowsXml = '<row r="1">' + head.map(function (h, i) { return xCell(colName(i) + '1', h, 1); }).join('') + '</row>';
    result.rows.forEach(function (r, k) {
      var n = k + 2, c = [], i = 0, put = function (x) { c.push(x); i++; }, ref = function () { return colName(i) + n; };
      put(xCell(ref(), r.row)); put(xCell(ref(), r.name)); put(xDate(ref(), r.ok ? r.dob : '')); put(xDate(ref(), r.ok ? r.asOf : ''));
      put(xCell(ref(), r.ok ? r.years : null)); put(xCell(ref(), r.ok ? r.months : null)); put(xCell(ref(), r.ok ? r.days : null));
      put(xCell(ref(), r.ok ? r.totalMonths : null)); put(xCell(ref(), r.ok ? r.totalDays : null)); put(xDate(ref(), r.ok ? r.nextBirthday : ''));
      put(xCell(ref(), r.ok ? r.daysToNext : null)); put(xCell(ref(), r.ok ? r.turning : null));
      if (withElig) { put(xCell(ref(), r.ok ? (r.eligible === null ? '' : (r.eligible ? 'Yes' : 'No')) : '')); put(xCell(ref(), r.ok ? (REASON[r.reason] || r.reason || '') : '')); }
      put(xCell(ref(), r.ok ? '' : r.error));
      rowsXml += '<row r="' + n + '">' + c.join('') + '</row>';
    });
    var widths = [6, 26, 14, 14, 7, 8, 7, 13, 11, 14, 20, 9]; if (withElig) widths.push(10, 28); widths.push(48);
    var cols = '<cols>' + widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + w + '" customWidth="1"/>'; }).join('') + '</cols>';
    var lastRow = result.rows.length + 1;
    var sheet1 = XHEAD + '<worksheet xmlns="' + XNS + '"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>'
      + cols + '<sheetData>' + rowsXml + '</sheetData><autoFilter ref="A1:' + last + lastRow + '"/></worksheet>';
    var notes = ['Elecmetric Age & Date of Birth Calculator: bulk results',
      'Age in years is the number of completed birthdays. Months and days are counted from the last birthday, keeping its day of the month, or the last day of a shorter month (28 February to 31 March is 1 month and 3 days).',
      '29 February births: in a common year the birthday is counted on ' + (opts.policy === 'mar1' ? '1 March' : '28 February') + '. In a leap year it is 29 February.',
      'Dates are whole calendar dates: no time of day and no time zone, so daylight saving cannot change a result.',
      'Total days is the number of calendar days from the date of birth to the age-as-on date.',
      withElig ? 'The eligibility columns apply only the limits that were entered. Check the official notice or notification before relying on a result.' : 'No eligibility check was applied to this file.',
      'This file was made in your browser. The dates of birth and names were not uploaded.'];
    var sheet2 = XHEAD + '<worksheet xmlns="' + XNS + '"><cols><col min="1" max="1" width="120" customWidth="1"/></cols><sheetData>'
      + notes.map(function (t, i) { return '<row r="' + (i + 1) + '">' + xCell('A' + (i + 1), t, i === 0 ? 1 : 0) + '</row>'; }).join('') + '</sheetData></worksheet>';
    var styles = XHEAD + '<styleSheet xmlns="' + XNS + '"><numFmts count="1"><numFmt numFmtId="164" formatCode="yyyy\\-mm\\-dd"/></numFmts>'
      + '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>'
      + '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>'
      + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
      + '<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs>'
      + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    var workbook = XHEAD + '<workbook xmlns="' + XNS + '" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Ages" sheetId="1" r:id="rId1"/><sheet name="Notes" sheetId="2" r:id="rId2"/></sheets>'
      + '<definedNames><definedName name="_xlnm._FilterDatabase" localSheetId="0" hidden="1">Ages!$A$1:$' + last + '$' + lastRow + '</definedName></definedNames></workbook>';
    var RT = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
    var wbRels = XHEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + RT + '/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="' + RT + '/worksheet" Target="worksheets/sheet2.xml"/><Relationship Id="rId3" Type="' + RT + '/styles" Target="styles.xml"/></Relationships>';
    var rels = XHEAD + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="' + RT + '/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    var CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
    var types = XHEAD + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/xl/workbook.xml" ContentType="' + CT + 'sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="' + CT + 'worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="' + CT + 'worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="' + CT + 'styles+xml"/></Types>';
    return zipStore([{ name: '[Content_Types].xml', text: types }, { name: '_rels/.rels', text: rels }, { name: 'xl/workbook.xml', text: workbook }, { name: 'xl/_rels/workbook.xml.rels', text: wbRels },
      { name: 'xl/styles.xml', text: styles }, { name: 'xl/worksheets/sheet1.xml', text: sheet1 }, { name: 'xl/worksheets/sheet2.xml', text: sheet2 }]);
  }

  return { MAX_ROWS: MAX_ROWS, splitCsv: splitCsv, detectDelim: detectDelim, parseBulk: parseBulk, bulkAge: bulkAge, toCsv: toCsv, csvCell: csvCell, toXlsx: toXlsx, crc32: crc32, eligibility: eligibility, yearsOn: yearsOn, ageDifference: ageDifference, nextBirthdays: nextBirthdays, countdown: countdown, lifeDay: lifeDay, parseDateList: parseDateList, ageOnDates: ageOnDates, reachDate: reachDate, MIN_Y: MIN_Y, MAX_Y: MAX_Y, MN: MN, WN: WN, isLeap: isLeap, dim: dim, validate: validate, toDays: toDays, fromDays: fromDays, weekday: weekday,
    addMonthsDays: addMonthsDays, birthdayInYear: birthdayInYear, age: age, parseDate: parseDate, format: format, longDate: longDate, example: example };
});
