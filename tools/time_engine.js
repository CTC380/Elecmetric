/* Elecmetric time engine (Mode 01 subset). Seconds are the only internal unit.
   Clock time, duration and date-time are kept separate. No eval, no Date object:
   civil-date arithmetic uses the proleptic Gregorian day-count algorithm. */
(function (root) {
  'use strict';
  var E = {};
  var DAY = 86400;
  E.MAX_YEAR = 9999;

  function isInt(x) { return typeof x === 'number' && isFinite(x) && Math.floor(x) === x; }

  E.isLeap = function (y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; };
  E.daysInMonth = function (y, m) {
    return [31, E.isLeap(y) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m - 1];
  };
  E.validDate = function (y, m, d) {
    return isInt(y) && isInt(m) && isInt(d) && y >= 1 && y <= E.MAX_YEAR && m >= 1 && m <= 12 && d >= 1 && d <= E.daysInMonth(y, m);
  };
  /* days since 1970-01-01 (Howard Hinnant's days_from_civil) */
  E.daysFromCivil = function (y, m, d) {
    y -= m <= 2 ? 1 : 0;
    var era = Math.floor(y / 400);
    var yoe = y - era * 400;
    var doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1;
    var doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe - 719468;
  };
  E.parseISODate = function (s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || '').trim());
    if (!m) return null;
    var y = +m[1], mo = +m[2], d = +m[3];
    return E.validDate(y, mo, d) ? { y: y, m: mo, d: d } : null;
  };

  /* Clock reading -> seconds after midnight. Blank minutes/seconds count as 0; blank hour is an error. */
  E.clockSeconds = function (c, format, label) {
    var errs = [];
    function num(v) {
      if (v === '' || v === null || v === undefined) return null;
      var t = String(v).trim();
      if (!/^\d+$/.test(t)) return NaN;
      return +t;
    }
    var h = num(c.h), mi = num(c.m), s = num(c.s);
    if (h === null) errs.push(label + ': enter the hour.');
    else if (isNaN(h)) errs.push(label + ': hour must be a whole number.');
    if (mi === null) mi = 0;
    if (s === null) s = 0;
    if (isNaN(mi)) errs.push(label + ': minutes must be a whole number.');
    if (isNaN(s)) errs.push(label + ': seconds must be a whole number.');
    if (errs.length) return { ok: false, errors: errs };
    if (format === '12') {
      if (h < 1 || h > 12) errs.push(label + ': hour must be 1 to 12 in 12-hour format.');
      if (c.ap !== 'AM' && c.ap !== 'PM') errs.push(label + ': choose AM or PM.');
    } else if (h < 0 || h > 23) errs.push(label + ': hour must be 0 to 23 in 24-hour format.');
    if (mi < 0 || mi > 59) errs.push(label + ': minutes must be 0 to 59.');
    if (s < 0 || s > 59) errs.push(label + ': seconds must be 0 to 59.');
    if (errs.length) return { ok: false, errors: errs };
    var h24 = h;
    if (format === '12') h24 = (h % 12) + (c.ap === 'PM' ? 12 : 0);
    return { ok: true, seconds: h24 * 3600 + mi * 60 + s, h24: h24 };
  };

  /* integer seconds -> sign, d, h, m, s (all non-negative) */
  E.breakdown = function (total) {
    var sign = total < 0 ? -1 : 1, a = Math.abs(total);
    var d = Math.floor(a / DAY); a -= d * DAY;
    var h = Math.floor(a / 3600); a -= h * 3600;
    var m = Math.floor(a / 60);
    return { sign: sign, days: d, hours: h, minutes: m, seconds: a - m * 60 };
  };

  /* exact num/den to dp decimals, half away from zero, using BigInt. Returns {text, exact}. */
  E.fixed = function (num, den, dp) {
    var n = BigInt(num), dd = BigInt(den), neg = n < 0n;
    if (neg) n = -n;
    var scale = 10n ** BigInt(dp);
    var q = (n * scale * 2n + dd) / (dd * 2n);
    var exact = (n * scale) % dd === 0n;
    var s = q.toString();
    if (dp > 0) {
      while (s.length <= dp) s = '0' + s;
      s = s.slice(0, s.length - dp) + '.' + s.slice(s.length - dp);
    }
    if (neg && /[1-9]/.test(s)) s = '-' + s;
    return { text: s, exact: exact };
  };

  /* Main entry. input: {format:'12'|'24', start:{h,m,s,ap}, end:{...}, startDate, endDate, overnight:'next-day'|'require-date', dp}
     Returns {ok, totalSeconds, parts, mode, notes[], ...} or {ok:false, errors[]} */
  E.duration = function (input) {
    var errors = [], notes = [];
    var format = input.format === '12' ? '12' : '24';
    var a = E.clockSeconds(input.start || {}, format, 'Start time');
    var b = E.clockSeconds(input.end || {}, format, 'End time');
    if (!a.ok) errors = errors.concat(a.errors);
    if (!b.ok) errors = errors.concat(b.errors);
    var sd = String(input.startDate || '').trim(), ed = String(input.endDate || '').trim();
    var dated = sd !== '' || ed !== '';
    var D1 = null, D2 = null;
    if (dated) {
      if (sd === '' || ed === '') errors.push('Enter both dates, or leave both blank for a time-only calculation.');
      else {
        D1 = E.parseISODate(sd); D2 = E.parseISODate(ed);
        if (!D1) errors.push('Start date is not a valid date (year 1 to ' + E.MAX_YEAR + ').');
        if (!D2) errors.push('End date is not a valid date (year 1 to ' + E.MAX_YEAR + ').');
      }
    }
    if (errors.length) return { ok: false, errors: errors };
    var total, mode;
    if (dated) {
      mode = 'datetime';
      var t1 = E.daysFromCivil(D1.y, D1.m, D1.d) * DAY + a.seconds;
      var t2 = E.daysFromCivil(D2.y, D2.m, D2.d) * DAY + b.seconds;
      total = t2 - t1;
      notes.push('Both timestamps are read as clock times in the same time zone, with no daylight-saving change between them. For different zones use the Time Zone mode.');
      if (total < 0) notes.push('The end is before the start, so the result is negative (signed).');
    } else {
      mode = 'time';
      total = b.seconds - a.seconds;
      if (total < 0) {
        if (input.overnight === 'require-date') {
          return { ok: false, errors: ['The end time is earlier than the start time. Enter the start and end dates, or choose "Assume the end is the next day".'] };
        }
        total += DAY;
        notes.push('The end time is earlier than the start time, so the end was taken as the next day (+24 h). Enter dates if that is not what you meant.');
      } else if (total === 0) {
        notes.push('Start and end are the same clock time, so the duration is 0. Enter dates to measure 24 h or more.');
      }
    }
    var dp = isInt(input.dp) && input.dp >= 0 && input.dp <= 10 ? input.dp : 4;
    var p = E.breakdown(total);
    var dh = E.fixed(total, 3600, dp), dm = E.fixed(total, 60, dp);
    var abs = Math.abs(total);
    return {
      ok: true, mode: mode, format: format, startSeconds: a.seconds, endSeconds: b.seconds,
      totalSeconds: total, parts: p,
      wholeHours: p.sign * Math.floor(abs / 3600),
      wholeMinutes: p.sign * Math.floor(abs / 60),
      decimalHours: dh.text, decimalHoursExact: dh.exact,
      decimalMinutes: dm.text, decimalMinutesExact: dm.exact,
      dp: dp, notes: notes
    };
  };

  E.clockText = function (secs, format) {
    var h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60), s = secs % 60;
    function z(n) { return (n < 10 ? '0' : '') + n; }
    if (format === '12') return z(h % 12 === 0 ? 12 : h % 12) + ':' + z(m) + ':' + z(s) + ' ' + (h < 12 ? 'AM' : 'PM');
    return z(h) + ':' + z(m) + ':' + z(s);
  };
  E.durationText = function (total) {
    var p = E.breakdown(total), out = [];
    if (p.days) out.push(p.days + 'd');
    if (p.days || p.hours) out.push(p.hours + 'h');
    out.push(p.minutes + 'm'); out.push(p.seconds + 's');
    return (p.sign < 0 && total !== 0 ? '-' : '') + out.join(' ');
  };

  /* ---- Mode 02: duration arithmetic (signed, never wraps at 24 h) ---- */
  E.LIMITS = { days: 999999, hours: 999999999, minutes: 59, seconds: 59, rows: 1000 };
  /* rows: [{op:'add'|'subtract', d,h,m,s}] (strings or numbers). Blank field = 0. */
  E.sumDurations = function (rows, dp) {
    var errors = [], out = [], run = 0, L = E.LIMITS;
    if (!rows || !rows.length) return { ok: false, errors: ['Add at least one duration.'] };
    if (rows.length > L.rows) return { ok: false, errors: ['Too many rows (maximum ' + L.rows + ').'] };
    function field(v, name, max, i) {
      if (v === '' || v === null || v === undefined) return 0;
      var t = String(v).trim();
      if (t === '') return 0;
      if (!/^\d+$/.test(t)) { errors.push('Row ' + (i + 1) + ': ' + name + ' must be a whole number, 0 or more.'); return 0; }
      var n = +t;
      if (n > max) { errors.push('Row ' + (i + 1) + ': ' + name + ' must be ' + (max === 59 ? '0 to 59' : 'at most ' + max) + '.'); return 0; }
      return n;
    }
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], op = r.op === 'subtract' ? 'subtract' : 'add';
      var d = field(r.d, 'days', L.days, i), h = field(r.h, 'hours', L.hours, i), m = field(r.m, 'minutes', L.minutes, i), s = field(r.s, 'seconds', L.seconds, i);
      var secs = d * DAY + h * 3600 + m * 60 + s, signed = op === 'subtract' ? -secs : secs;
      run += signed;
      out.push({ op: op, days: d, hours: h, minutes: m, seconds: s, seconds_abs: secs, signedSeconds: signed, running: run });
    }
    if (errors.length) return { ok: false, errors: errors };
    dp = isInt(dp) && dp >= 0 && dp <= 10 ? dp : 4;
    var p = E.breakdown(run), abs = Math.abs(run);
    var dh = E.fixed(run, 3600, dp), dm = E.fixed(run, 60, dp);
    return {
      ok: true, rows: out, totalSeconds: run, parts: p,
      hoursOnly: { sign: p.sign, hours: Math.floor(abs / 3600), minutes: p.minutes, seconds: p.seconds },
      wholeHours: p.sign * Math.floor(abs / 3600), wholeMinutes: p.sign * Math.floor(abs / 60),
      decimalHours: dh.text, decimalHoursExact: dh.exact, decimalMinutes: dm.text, decimalMinutesExact: dm.exact, dp: dp
    };
  };
  /* 30 hours stays 30 hours: 'H:MM:SS' with hours unbounded */
  E.hmsText = function (total) {
    var p = E.breakdown(total), a = Math.abs(total), h = Math.floor(a / 3600);
    function z(n) { return (n < 10 ? '0' : '') + n; }
    return (total < 0 ? '-' : '') + h + ':' + z(p.minutes) + ':' + z(p.seconds);
  };
  E.csvDurations = function (res) {
    var lines = ['row,operation,days,hours,minutes,seconds,signed_seconds,running_total_seconds,running_total_h_mm_ss'];
    res.rows.forEach(function (r, i) {
      lines.push([i + 1, r.op, r.days, r.hours, r.minutes, r.seconds, r.signedSeconds, r.running, E.hmsText(r.running)].join(','));
    });
    lines.push(['total', '', '', '', '', '', '', res.totalSeconds, E.hmsText(res.totalSeconds)].join(','));
    lines.push('decimal_hours,' + res.decimalHours + ',dp,' + res.dp + ',exact,' + (res.decimalHoursExact ? 'yes' : 'no(rounded)'));
    return lines.join('\r\n') + '\r\n';
  };

  /* ---- Mode 03: date & time arithmetic with IANA time zones ----
     Zone 'none' = plain clock arithmetic (no zone rules, years 1-9999).
     Any other zone is an IANA name resolved by the platform's tz database (Intl), years 1900-2200.
     Days are CALENDAR days by default (same wall-clock time next day) or exact 24-hour periods;
     hours, minutes and seconds are always elapsed time. */
  E.WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  E.MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  E.TZ_MIN_YEAR = 1900; E.TZ_MAX_YEAR = 2200;
  E.civilFromDays = function (z) {
    z += 719468;
    var era = Math.floor(z / 146097), doe = z - era * 146097;
    var yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365);
    var y = yoe + era * 400, doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100));
    var mp = Math.floor((5 * doy + 2) / 153), d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp + (mp < 10 ? 3 : -9);
    return { y: y + (m <= 2 ? 1 : 0), m: m, d: d };
  };
  E.weekday = function (days) { return ((days % 7) + 11) % 7; }; /* 1970-01-01 = Thursday(4) */
  var fmtCache = {};
  E.zoneValid = function (zone) {
    if (zone === 'none') return true;
    if (typeof Intl === 'undefined' || !Intl.DateTimeFormat) return false;
    try { new Intl.DateTimeFormat('en-US', { timeZone: zone }); return typeof zone === 'string' && zone.trim() !== ''; } catch (e) { return false; }
  };
  function fmtFor(zone) {
    if (!fmtCache[zone]) fmtCache[zone] = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    return fmtCache[zone];
  }
  /* UTC offset in seconds of a zone at instant t (epoch seconds) */
  E.offsetAt = function (zone, t) {
    if (zone === 'none') return 0;
    var parts = fmtFor(zone).formatToParts(new Date(t * 1000)), o = {};
    for (var i = 0; i < parts.length; i++) o[parts[i].type] = parts[i].value;
    var local = E.daysFromCivil(+o.year, +o.month, +o.day) * DAY + (+o.hour % 24) * 3600 + (+o.minute) * 60 + (+o.second);
    return local - t;
  };
  /* wall-clock epoch (seconds, as if UTC) -> instant. status: unique | ambiguous | gap.
     ambiguous: prefer 'earlier' (first occurrence, DST side) or 'later'. gap: moved forward by the gap ("compatible"). */
  E.resolveLocal = function (zone, localEpoch, prefer) {
    if (zone === 'none') return { t: localEpoch, status: 'unique' };
    var o1 = E.offsetAt(zone, localEpoch - DAY), o2 = E.offsetAt(zone, localEpoch + DAY), c = [];
    [o1, o2].forEach(function (o) {
      var t = localEpoch - o;
      if (E.offsetAt(zone, t) === o && c.indexOf(t) < 0) c.push(t);
    });
    c.sort(function (a, b) { return a - b; });
    if (c.length === 0) return { t: localEpoch - o1, status: 'gap', gap: o2 - o1 };
    if (c.length === 1) return { t: c[0], status: 'unique' };
    return { t: prefer === 'later' ? c[1] : c[0], status: 'ambiguous' };
  };
  E.offsetText = function (off) {
    var sg = off < 0 ? '-' : '+', a = Math.abs(off), h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60), s = a % 60;
    function z(n) { return (n < 10 ? '0' : '') + n; }
    return 'UTC' + sg + z(h) + ':' + z(m) + (s ? ':' + z(s) : '');
  };
  /* Intl gives "GMT+5:30" style names for many zones in en-US; these are the usual local abbreviations, keyed by UTC offset in seconds. */
  E.ZONE_ABBR = {
    'Asia/Kolkata': { 19800: 'IST' }, 'Asia/Dubai': { 14400: 'GST' }, 'Asia/Muscat': { 14400: 'GST' }, 'Asia/Qatar': { 10800: 'AST' }, 'Asia/Riyadh': { 10800: 'AST' },
    'Asia/Singapore': { 28800: 'SGT' }, 'Asia/Tokyo': { 32400: 'JST' }, 'Asia/Hong_Kong': { 28800: 'HKT' }, 'Asia/Shanghai': { 28800: 'CST' },
    'Asia/Karachi': { 18000: 'PKT' }, 'Asia/Dhaka': { 21600: 'BDT' }, 'Asia/Kathmandu': { 20700: 'NPT' },
    'Europe/Berlin': { 3600: 'CET', 7200: 'CEST' }, 'Europe/Paris': { 3600: 'CET', 7200: 'CEST' }, 'Europe/Moscow': { 10800: 'MSK' },
    'Africa/Cairo': { 7200: 'EET', 10800: 'EEST' }, 'Africa/Johannesburg': { 7200: 'SAST' }, 'Africa/Nairobi': { 10800: 'EAT' },
    'Australia/Sydney': { 36000: 'AEST', 39600: 'AEDT' }, 'Australia/Perth': { 28800: 'AWST' }, 'Pacific/Auckland': { 43200: 'NZST', 46800: 'NZDT' },
    'America/Sao_Paulo': { '-10800': 'BRT' }
  };
  E.zoneAbbr = function (zone, t) {
    if (zone === 'none') return '';
    try {
      var p = new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'short' }).formatToParts(new Date(t * 1000));
      for (var i = 0; i < p.length; i++) if (p[i].type === 'timeZoneName') {
        if (!/^GMT[+-]/.test(p[i].value)) return p[i].value;
        var a = E.ZONE_ABBR[zone], o = E.offsetAt(zone, t);
        return a && Object.prototype.hasOwnProperty.call(a, o) ? a[o] : '';
      }
    } catch (e) {}
    return '';
  };
  function parseDurFields(r) {
    var errors = [], L = E.LIMITS;
    function f(v, name, max) {
      if (v === '' || v === null || v === undefined || String(v).trim() === '') return 0;
      var t = String(v).trim();
      if (!/^\d+$/.test(t)) { errors.push(name + ' must be a whole number, 0 or more.'); return 0; }
      var n = +t;
      if (n > max) { errors.push(name + ' must be ' + (max === 59 ? '0 to 59' : 'at most ' + max) + '.'); return 0; }
      return n;
    }
    var d = f(r.d, 'Days', L.days), h = f(r.h, 'Hours', L.hours), m = f(r.m, 'Minutes', L.minutes), s = f(r.s, 'Seconds', L.seconds);
    return { errors: errors, d: d, h: h, m: m, s: s, sub: h * 3600 + m * 60 + s };
  }
  function localFields(zone, t) {
    var off = E.offsetAt(zone, t), le = t + off, days = Math.floor(le / DAY), sod = le - days * DAY;
    var c = E.civilFromDays(days);
    return { y: c.y, m: c.m, d: c.d, days: days, sod: sod, off: off, weekday: E.weekday(days) };
  }
  /* input: {zone, date:'yyyy-mm-dd', format, time:{h,m,s,ap}, op:'add'|'subtract', d,h,m,s, dayMode:'calendar'|'elapsed', ambiguous:'earlier'|'later'} */
  E.dateTimeShift = function (input) {
    var errors = [], notes = [], zone = input.zone || 'none', format = input.format === '12' ? '12' : '24';
    if (!E.zoneValid(zone)) errors.push('Unknown time zone "' + zone + '". Use an IANA name such as Asia/Kolkata or America/New_York.');
    var D = E.parseISODate(input.date);
    if (!D) errors.push('Enter a valid starting date.');
    var c = E.clockSeconds(input.time || {}, format, 'Starting time');
    if (!c.ok) errors = errors.concat(c.errors);
    var dur = parseDurFields(input);
    errors = errors.concat(dur.errors);
    var minY = zone === 'none' ? 1 : E.TZ_MIN_YEAR, maxY = zone === 'none' ? E.MAX_YEAR : E.TZ_MAX_YEAR;
    if (D && (D.y < minY || D.y > maxY)) errors.push('For this time-zone setting the year must be ' + minY + ' to ' + maxY + '.');
    if (errors.length) return { ok: false, errors: errors };
    var sign = input.op === 'subtract' ? -1 : 1, prefer = input.ambiguous === 'later' ? 'later' : 'earlier';
    var days0 = E.daysFromCivil(D.y, D.m, D.d), local0 = days0 * DAY + c.seconds;
    var r0 = E.resolveLocal(zone, local0, prefer);
    if (r0.status === 'gap') return { ok: false, errors: ['The starting time ' + E.clockText(c.seconds, format) + ' does not exist in ' + zone + ' on that date, because clocks move forward. Choose a time outside the skipped hour.'] };
    if (r0.status === 'ambiguous') notes.push('The starting time occurs twice in ' + zone + ' on that date (clocks go back). The ' + (prefer === 'later' ? 'second (after the change)' : 'first (before the change)') + ' occurrence was used.');
    var t0 = r0.t, t1, t2;
    if (dur.d > 0 && input.dayMode !== 'elapsed') {
      var tgt = (days0 + sign * dur.d) * DAY + c.seconds;
      var r1 = E.resolveLocal(zone, tgt, prefer);
      t1 = r1.t;
      if (r1.status === 'gap') notes.push('After adding the days, that clock time does not exist in ' + zone + ' (clocks move forward), so the result was moved forward by ' + (r1.gap / 3600) + ' h.');
      if (r1.status === 'ambiguous') notes.push('After adding the days, that clock time occurs twice in ' + zone + '. The ' + (prefer === 'later' ? 'second' : 'first') + ' occurrence was used.');
    } else if (dur.d > 0) {
      t1 = t0 + sign * dur.d * DAY;
    } else t1 = t0;
    t2 = t1 + sign * dur.sub;
    var res = localFields(zone, t2);
    if (res.y < minY || res.y > maxY) return { ok: false, errors: ['The result falls outside the supported range (years ' + minY + ' to ' + maxY + ').'] };
    var start = localFields(zone, t0);
    var dayDiff = res.days - days0;
    if (zone !== 'none' && res.off !== start.off) notes.push('The UTC offset changes from ' + E.offsetText(start.off) + ' to ' + E.offsetText(res.off) + ' (daylight-saving or zone rule change) between the start and the result.');
    if (zone !== 'none' && dur.d > 0 && input.dayMode !== 'elapsed') notes.push('Days were added as calendar days (same clock time); hours, minutes and seconds as elapsed time.');
    return {
      ok: true, zone: zone, format: format, sign: sign,
      startInstant: t0, resultInstant: t2,
      start: { y: D.y, m: D.m, d: D.d, sod: c.seconds, off: start.off, weekday: start.weekday },
      result: { y: res.y, m: res.m, d: res.d, sod: res.sod, off: res.off, weekday: res.weekday, abbr: E.zoneAbbr(zone, t2) },
      dayChange: dayDiff, offsetChange: res.off - start.off, notes: notes
    };
  };

  /* ---- Mode 04: work hours & timesheet ----
     Shifts are clock-in/clock-out on a work date (optional). out earlier than in = overnight (+24 h); out equal to in = 0.
     Breaks are unpaid and deducted. Overtime: daily threshold per work date, then weekly threshold on the hours that remain regular
     (no pyramiding). Earnings are a simple user-defined hourly-rate estimate, computed exactly with integers and rounded once to 2 dp. */
  function parseBreaks(str, label, errors) {
    var t = String(str === undefined || str === null ? '' : str).trim();
    if (t === '') return 0;
    var parts = t.split(/[+,]/), sum = 0;
    for (var i = 0; i < parts.length; i++) {
      var q = parts[i].trim();
      if (!/^\d{1,4}$/.test(q)) { errors.push(label + ': breaks must be whole minutes, such as 30 or 30+15.'); return 0; }
      var v = +q;
      if (v > 1440) { errors.push(label + ': a single break cannot be more than 1440 minutes.'); return 0; }
      sum += v;
    }
    return sum * 60;
  }
  function hoursToSeconds(v, label, errors) { /* decimal hours with up to 2 dp -> seconds, or null if blank */
    var t = String(v === undefined || v === null ? '' : v).trim();
    if (t === '') return null;
    var m = /^(\d{1,4})(?:\.(\d{1,2}))?$/.exec(t);
    if (!m) { errors.push(label + ' must be a number of hours such as 8 or 7.5.'); return null; }
    var frac = (m[2] || '').length === 1 ? m[2] + '0' : (m[2] || '00');
    return (+m[1]) * 3600 + (+frac) * 36;
  }
  function scaled(v, label, errors, intDigits, dpMax, min, max) { /* decimal string -> {n:BigInt scaled, dp} */
    var t = String(v === undefined || v === null ? '' : v).trim();
    if (t === '') return null;
    var re = new RegExp('^(\\d{1,' + intDigits + '})(?:\\.(\\d{1,' + dpMax + '}))?$'), m = re.exec(t);
    if (!m) { errors.push(label + ' must be a positive number' + (dpMax ? ' with at most ' + dpMax + ' decimals' : '') + '.'); return null; }
    var frac = (m[2] || ''); while (frac.length < dpMax) frac += '0';
    var n = BigInt(m[1] + frac), sc = 10n ** BigInt(dpMax);
    if (min !== undefined && n < BigInt(min) * sc) { errors.push(label + ' must be at least ' + min + '.'); return null; }
    if (max !== undefined && n > BigInt(max) * sc) { errors.push(label + ' must be at most ' + max + '.'); return null; }
    return { n: n, sc: sc };
  }
  function weekStartDay(days, mode) { var wd = E.weekday(days); return days - (mode === 'sunday' ? wd : (wd + 6) % 7); }
  E.workHours = function (input) {
    var errors = [], notes = [], format = input.format === '12' ? '12' : '24';
    var list = input.shifts || [];
    if (!list.length) return { ok: false, errors: ['Add at least one shift.'] };
    if (list.length > 400) return { ok: false, errors: ['Too many shifts (maximum 400).'] };
    var any = false, all = true, sh = [];
    for (var i = 0; i < list.length; i++) {
      var s = list[i], lbl = 'Shift ' + (i + 1);
      var a = E.clockSeconds(s.inT || {}, format, lbl + ' clock-in'), b = E.clockSeconds(s.outT || {}, format, lbl + ' clock-out');
      if (!a.ok) errors = errors.concat(a.errors);
      if (!b.ok) errors = errors.concat(b.errors);
      var ds = String(s.date || '').trim(), D = null;
      if (ds !== '') { any = true; D = E.parseISODate(ds); if (!D) errors.push(lbl + ': the date is not valid.'); } else all = false;
      var brk = parseBreaks(s.breaks, lbl, errors);
      if (a.ok && b.ok) {
        var diff = b.seconds - a.seconds, over = false;
        if (diff < 0) { diff += DAY; over = true; }
        if (diff === 0) notes.push(lbl + ': clock-in and clock-out are the same time, so the shift counts as 0.');
        if (brk > diff) errors.push(lbl + ': breaks (' + E.hmsText(brk) + ') are longer than the shift (' + E.hmsText(diff) + ').');
        sh.push({ index: i + 1, date: ds, D: D, inSeconds: a.seconds, outSeconds: b.seconds, overnight: over, elapsed: diff, breakSeconds: brk, net: diff - brk });
      }
    }
    if (any && !all) errors.push('Enter a date on every shift, or leave every date blank.');
    var dT = hoursToSeconds(input.dailyOT, 'Daily overtime threshold', errors), wT = hoursToSeconds(input.weeklyOT, 'Weekly overtime threshold', errors);
    if (wT !== null && !any) errors.push('Weekly overtime needs a date on every shift.');
    var rate = scaled(input.rate, 'Hourly rate', errors, 9, 4);
    var mult = scaled(input.mult === undefined || String(input.mult).trim() === '' ? '1.5' : input.mult, 'Overtime multiplier', errors, 2, 3, 1, 10);
    if (errors.length) return { ok: false, errors: errors };
    var dp = isInt(input.dp) && input.dp >= 0 && input.dp <= 8 ? input.dp : 2;
    var weekMode = input.weekStart === 'sunday' ? 'sunday' : 'monday';
    var days = [], map = {}, k;
    sh.forEach(function (x) {
      k = any ? x.date : 'shift' + x.index;
      if (!map[k]) { map[k] = { key: k, date: any ? x.date : '', D: x.D, dayNum: any ? E.daysFromCivil(x.D.y, x.D.m, x.D.d) : x.index, net: 0, shifts: 0 }; days.push(map[k]); }
      map[k].net += x.net; map[k].shifts++;
    });
    days.sort(function (p, q) { return p.dayNum - q.dayNum; });
    days.forEach(function (d) {
      d.regular = dT === null ? d.net : Math.min(d.net, dT);
      d.ot = d.net - d.regular;
    });
    var weeks = [], wm = {}, months = [], mm = {};
    if (any) {
      days.forEach(function (d) {
        var ws = weekStartDay(d.dayNum, weekMode);
        if (!wm[ws]) { var c = E.civilFromDays(ws); wm[ws] = { startNum: ws, start: c.y + '-' + (c.m < 10 ? '0' : '') + c.m + '-' + (c.d < 10 ? '0' : '') + c.d, net: 0, dailyRegular: 0, dailyOT: 0 }; weeks.push(wm[ws]); }
        wm[ws].net += d.net; wm[ws].dailyRegular += d.regular; wm[ws].dailyOT += d.ot;
        var ym = d.D.y + '-' + (d.D.m < 10 ? '0' : '') + d.D.m;
        if (!mm[ym]) { mm[ym] = { month: ym, net: 0, days: 0 }; months.push(mm[ym]); }
        mm[ym].net += d.net; mm[ym].days++;
      });
      weeks.forEach(function (w) {
        w.weeklyOT = wT === null ? 0 : Math.max(0, w.dailyRegular - wT);
        w.regular = w.dailyRegular - w.weeklyOT;
        w.ot = w.dailyOT + w.weeklyOT;
      });
    }
    var T = { elapsed: 0, breaks: 0, net: 0, regular: 0, ot: 0 };
    sh.forEach(function (x) { T.elapsed += x.elapsed; T.breaks += x.breakSeconds; T.net += x.net; });
    if (any) weeks.forEach(function (w) { T.regular += w.regular; T.ot += w.ot; });
    else days.forEach(function (d) { T.regular += d.regular; T.ot += d.ot; });
    var out = {
      ok: true, format: format, dp: dp, shifts: sh, days: days, weeks: weeks, months: months, totals: T, dated: any, notes: notes,
      decimalNet: E.fixed(T.net, 3600, dp), decimalElapsed: E.fixed(T.elapsed, 3600, dp), decimalBreaks: E.fixed(T.breaks, 3600, dp),
      decimalRegular: E.fixed(T.regular, 3600, dp), decimalOT: E.fixed(T.ot, 3600, dp), earnings: null
    };
    if (rate) {
      var M = mult.n, sc = mult.sc, R = rate.n, den = 3600n * rate.sc * sc;
      var regN = BigInt(T.regular) * R * sc, otN = BigInt(T.ot) * R * M;
      out.earnings = { regular: E.fixed(regN, den, 2).text, overtime: E.fixed(otN, den, 2).text, total: E.fixed(regN + otN, den, 2).text };
    }
    return out;
  };
  E.csvWork = function (res) {
    var L = ['date,clock_in,clock_out,overnight,elapsed_h_mm_ss,break_h_mm_ss,net_h_mm_ss,net_decimal_hours'];
    res.shifts.forEach(function (x) {
      L.push([x.date, E.clockText(x.inSeconds, '24'), E.clockText(x.outSeconds, '24'), x.overnight ? 'yes' : 'no', E.hmsText(x.elapsed), E.hmsText(x.breakSeconds), E.hmsText(x.net), E.fixed(x.net, 3600, res.dp).text].join(','));
    });
    L.push('');
    L.push('day,net_h_mm_ss,regular_h_mm_ss,daily_overtime_h_mm_ss');
    res.days.forEach(function (d) { L.push([d.date || 'shift ' + d.dayNum, E.hmsText(d.net), E.hmsText(d.regular), E.hmsText(d.ot)].join(',')); });
    if (res.dated) {
      L.push(''); L.push('week_start,net_h_mm_ss,regular_h_mm_ss,overtime_h_mm_ss');
      res.weeks.forEach(function (w) { L.push([w.start, E.hmsText(w.net), E.hmsText(w.regular), E.hmsText(w.ot)].join(',')); });
      L.push(''); L.push('month,net_h_mm_ss,days_worked');
      res.months.forEach(function (m) { L.push([m.month, E.hmsText(m.net), m.days].join(',')); });
    }
    L.push(''); L.push('total,h_mm_ss,decimal_hours');
    L.push(['elapsed', E.hmsText(res.totals.elapsed), res.decimalElapsed.text].join(','));
    L.push(['breaks', E.hmsText(res.totals.breaks), res.decimalBreaks.text].join(','));
    L.push(['net', E.hmsText(res.totals.net), res.decimalNet.text].join(','));
    L.push(['regular', E.hmsText(res.totals.regular), res.decimalRegular.text].join(','));
    L.push(['overtime', E.hmsText(res.totals.ot), res.decimalOT.text].join(','));
    if (res.earnings) { L.push('estimated_regular_pay,' + res.earnings.regular); L.push('estimated_overtime_pay,' + res.earnings.overtime); L.push('estimated_total_pay,' + res.earnings.total); }
    return L.join('\r\n') + '\r\n';
  };

  /* ---- Mode 05: decimal hours and unit conversion (exact BigInt arithmetic) ---- */
  E.UNITS = { milliseconds: 1, seconds: 1000, minutes: 60000, hours: 3600000, days: 86400000, weeks: 604800000 }; /* in milliseconds */
  E.UNIT_LABELS = { milliseconds: 'milliseconds', seconds: 'seconds', minutes: 'minutes', hours: 'hours', days: 'days', weeks: 'weeks' };
  E.trimZeros = function (t) { return t.indexOf('.') < 0 ? t : t.replace(/0+$/, '').replace(/\.$/, ''); };
  /* signed decimal string -> {ok, neg, n:BigInt (abs, scaled by 10^k), k} */
  E.parseDecimal = function (str, label, maxInt, maxDp) {
    var t = String(str === undefined || str === null ? '' : str).trim();
    if (t === '') return { ok: false, errors: [label + ': enter a number.'] };
    if (/,/.test(t)) return { ok: false, errors: [label + ': use a dot as the decimal separator and no thousands commas.'] };
    var m = /^([+-])?(\d*)(?:\.(\d*))?$/.exec(t);
    if (!m || (m[2] === '' && (m[3] === undefined || m[3] === ''))) return { ok: false, errors: [label + ': "' + t.slice(0, 30) + '" is not a valid number.'] };
    var ip = m[2] || '0', fp = m[3] || '';
    ip = ip.replace(/^0+(?=\d)/, '');
    if (ip.length > maxInt) return { ok: false, errors: [label + ': too large (at most ' + maxInt + ' digits before the decimal point).'] };
    fp = fp.replace(/0+$/, '');
    if (fp.length > maxDp) return { ok: false, errors: [label + ': at most ' + maxDp + ' digits after the decimal point.'] };
    return { ok: true, neg: m[1] === '-', n: BigInt(ip + fp), k: fp.length };
  };
  function dpOk(dp, max) { return isInt(dp) && dp >= 0 && dp <= max; }
  function dec3(num, den, dp) { var f = E.fixed(num, den, dp); return { fixed: f.text, trimmed: E.trimZeros(f.text), exact: f.exact }; }
  /* hours/minutes/seconds (+ sign) -> decimal hours, minutes, days */
  E.timeToDecimal = function (inp) {
    var errors = [], L = E.LIMITS;
    function f(v, name, max) {
      if (v === '' || v === null || v === undefined || String(v).trim() === '') return null;
      var t = String(v).trim();
      if (!/^\d+$/.test(t)) { errors.push(name + ' must be a whole number, 0 or more.'); return 0; }
      var n = +t;
      if (n > max) { errors.push(name + ' must be ' + (max === 59 ? '0 to 59' : 'at most ' + max) + '.'); return 0; }
      return n;
    }
    var h = f(inp.h, 'Hours', L.hours), m = f(inp.m, 'Minutes', 59), s = f(inp.s, 'Seconds', 59);
    if (!errors.length && h === null && m === null && s === null) errors.push('Enter hours, minutes or seconds.');
    var dp = inp.dp === undefined ? 4 : inp.dp;
    if (!dpOk(dp, 10)) errors.push('Decimal places must be 0 to 10.');
    if (errors.length) return { ok: false, errors: errors };
    h = h || 0; m = m || 0; s = s || 0;
    var secs = h * 3600 + m * 60 + s, neg = inp.sign === '-' && secs !== 0, signed = neg ? -secs : secs;
    return {
      ok: true, neg: neg, totalSeconds: signed, h: h, m: m, s: s, dp: dp,
      hours: dec3(signed, 3600, dp), minutes: dec3(signed, 60, dp), days: dec3(signed, 86400, dp), hours2: dec3(signed, 3600, 2),
      parts: { hoursPart: dec3(h, 1, 0).fixed, minutesPart: dec3(m, 60, dp), secondsPart: dec3(s, 3600, dp) }
    };
  };
  /* decimal value of a unit (hours by default) -> days / hours / minutes / seconds. secDp = decimals kept on seconds (0-3). */
  E.decimalToTime = function (str, unit, secDp) {
    unit = unit || 'hours'; secDp = secDp === undefined ? 0 : secDp;
    if (!E.UNITS[unit]) return { ok: false, errors: ['Unknown unit.'] };
    if (!dpOk(secDp, 3)) return { ok: false, errors: ['Seconds precision must be 0 to 3 decimal places.'] };
    var d = E.parseDecimal(str, 'Value', 12, 10);
    if (!d.ok) return d;
    var U = BigInt(E.UNITS[unit]), num = d.n * U * (10n ** BigInt(secDp)), den = 1000n * (10n ** BigInt(d.k));
    var T = (num * 2n + den) / (den * 2n), exact = num % den === 0n, sc = 10n ** BigInt(secDp);
    var whole = T / sc, frac = T % sc;
    var days = whole / 86400n, remDay = whole % 86400n;
    var totalHours = whole / 3600n, remHr = whole % 3600n;
    function secText(sec, fr) {
      var t = String(sec); if (secDp === 0) return t;
      var f = String(fr); while (f.length < secDp) f = '0' + f; return t + '.' + f;
    }
    var neg = d.neg && T !== 0n;
    return {
      ok: true, neg: neg, exact: exact, secDp: secDp, unit: unit,
      totalSecondsText: (neg ? '-' : '') + secText(whole, frac),
      days: days.toString(), hoursInDay: Number(remDay / 3600n), minutes: Number((remDay % 3600n) / 60n), seconds: secText((remDay % 60n), frac),
      totalHours: totalHours.toString(), minutesInHour: Number(remHr / 60n), secondsInMinute: secText((remHr % 60n), frac)
    };
  };
  E.convertUnit = function (str, from, to, dp) {
    if (!E.UNITS[from] || !E.UNITS[to]) return { ok: false, errors: ['Choose both units.'] };
    dp = dp === undefined ? 6 : dp;
    if (!dpOk(dp, 10)) return { ok: false, errors: ['Decimal places must be 0 to 10.'] };
    var d = E.parseDecimal(str, 'Value', 15, 10);
    if (!d.ok) return d;
    var num = d.n * BigInt(E.UNITS[from]), den = BigInt(E.UNITS[to]) * (10n ** BigInt(d.k));
    var r = dec3(d.neg ? -num : num, den, dp);
    return { ok: true, from: from, to: to, dp: dp, fixed: r.fixed, trimmed: r.trimmed, exact: r.exact };
  };

  /* ---- Mode 06: time zone conversion (same instant, several zones) ---- */
  E.instantToLocal = function (zone, t) { return localFields(zone, t); };
  /* Daylight-saving status at instant t. Inferred from the zone's UTC offsets across that local year (12 monthly samples):
     'none' = offset never changes that year; otherwise 'dst' when the offset is above the year's lowest offset, else 'standard'.
     Zones that permanently changed their standard offset mid-year can be mislabelled; the page says the status is inferred. */
  E.dstStatus = function (zone, t) {
    var y = localFields(zone, t).y, lo = Infinity, hi = -Infinity, i;
    for (i = 1; i <= 12; i++) {
      var o = E.offsetAt(zone, E.daysFromCivil(y, i, 1) * DAY);
      if (o < lo) lo = o; if (o > hi) hi = o;
    }
    var cur = E.offsetAt(zone, t);
    if (cur < lo) lo = cur; if (cur > hi) hi = cur;
    if (lo === hi) return { state: 'none', standardOffset: lo };
    return { state: cur > lo ? 'dst' : 'standard', standardOffset: lo };
  };
  E.diffText = function (sec) {
    if (sec === 0) return 'Same UTC offset';
    var a = Math.abs(sec), h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60);
    return (h ? h + 'h ' : '') + (m ? m + 'm ' : '') + (sec > 0 ? 'ahead of' : 'behind') + ' the source';
  };
  /* input: {srcZone, dstZones:[...], date:'yyyy-mm-dd', format, time:{h,m,s,ap}, ambiguous:'earlier'|'later'} */
  E.zoneConvert = function (input) {
    var errors = [], notes = [], format = input.format === '12' ? '12' : '24';
    var src = input.srcZone, dsts = input.dstZones || [];
    if (!src || src === 'none' || !E.zoneValid(src)) errors.push('Unknown source time zone "' + String(src || '').slice(0, 40) + '". Use an IANA name such as Asia/Kolkata or America/New_York.');
    if (!dsts.length) errors.push('Choose at least one destination time zone.');
    if (dsts.length > 8) errors.push('Choose at most 8 destination time zones.');
    dsts.forEach(function (z) { if (!z || z === 'none' || !E.zoneValid(z)) errors.push('Unknown destination time zone "' + String(z || '').slice(0, 40) + '".'); });
    var D = E.parseISODate(input.date);
    if (!D) errors.push('Enter a valid source date.');
    var c = E.clockSeconds(input.time || {}, format, 'Source time');
    if (!c.ok) errors = errors.concat(c.errors);
    if (D && (D.y < E.TZ_MIN_YEAR || D.y > E.TZ_MAX_YEAR)) errors.push('The year must be ' + E.TZ_MIN_YEAR + ' to ' + E.TZ_MAX_YEAR + '.');
    if (errors.length) return { ok: false, errors: errors };
    var prefer = input.ambiguous === 'later' ? 'later' : 'earlier';
    var days0 = E.daysFromCivil(D.y, D.m, D.d), r0 = E.resolveLocal(src, days0 * DAY + c.seconds, prefer);
    if (r0.status === 'gap') return { ok: false, errors: ['The source time ' + E.clockText(c.seconds, format) + ' does not exist in ' + src + ' on that date, because clocks move forward. Choose a time outside the skipped hour.'] };
    if (r0.status === 'ambiguous') notes.push('The source time occurs twice in ' + src + ' on that date (clocks go back). The ' + (prefer === 'later' ? 'second (after the change)' : 'first (before the change)') + ' occurrence was used.');
    var t = r0.t, S = localFields(src, t), sd = E.dstStatus(src, t);
    var out = {
      ok: true, format: format, instant: t, notes: notes,
      source: { zone: src, y: S.y, m: S.m, d: S.d, sod: S.sod, off: S.off, weekday: S.weekday, abbr: E.zoneAbbr(src, t), dst: sd.state },
      results: dsts.map(function (z) {
        var L = localFields(z, t), ds = E.dstStatus(z, t);
        if (L.y < E.TZ_MIN_YEAR || L.y > E.TZ_MAX_YEAR) notes.push('The converted date in ' + z + ' is outside the supported range.');
        return { zone: z, y: L.y, m: L.m, d: L.d, sod: L.sod, off: L.off, weekday: L.weekday, abbr: E.zoneAbbr(z, t), dst: ds.state, diff: L.off - S.off, dayChange: L.days - S.days };
      })
    };
    return out;
  };

  /* ---- Mode 07: time expressions ----
     Grammar (no eval, no dynamic code):
       expression := [sign] operand { ('+' | '-') operand }
       operand    := quantity { quantity }  |  clock        (juxtaposed quantities are summed: 2h 30m)
       quantity   := number unit              number := digits [ '.' digits ] | '.' digits   (up to 6 decimals)
       unit       := d|day|days | h|hr|hrs|hour|hours | m|min|mins|minute|minutes | s|sec|secs|second|seconds   (any case)
       clock      := digits ':' 2digits [ ':' 2digits ]   (H:MM or H:MM:SS, minutes/seconds 0-59, stands alone as an operand)
     U+2212 and U+2013 are accepted as minus. All values are exact (BigInt) until display. */
  var EXPR_UNITS = { d: [86400, 'd'], day: [86400, 'd'], days: [86400, 'd'], h: [3600, 'h'], hr: [3600, 'h'], hrs: [3600, 'h'], hour: [3600, 'h'], hours: [3600, 'h'],
    m: [60, 'm'], min: [60, 'm'], mins: [60, 'm'], minute: [60, 'm'], minutes: [60, 'm'], s: [1, 's'], sec: [1, 's'], secs: [1, 's'], second: [1, 's'], seconds: [1, 's'] };
  E.EXPR_MAX_LEN = 2000; E.EXPR_MAX_OPERANDS = 200;
  function isOpCh(c) { return c === '+' || c === '-' || c === '\u2212' || c === '\u2013'; }
  function opSign(c) { return c === '+' ? 1 : -1; }
  E.parseExpression = function (src) {
    var s = String(src === undefined || src === null ? '' : src), n = s.length, i = 0, operands = [], maxK = 0;
    function fail(msg, pos) { return { ok: false, errors: [msg], pos: Math.min(Math.max(pos, 0), n) }; }
    function ws() { while (i < n && /\s/.test(s[i])) i++; }
    if (n > E.EXPR_MAX_LEN) return fail('The expression is too long (maximum ' + E.EXPR_MAX_LEN + ' characters).', 0);
    ws();
    if (i >= n) return fail('Enter a time expression such as 2h 30m + 1h 45m - 15m.', 0);
    var sign = 1;
    if (isOpCh(s[i])) {
      sign = opSign(s[i]); i++; ws();
      if (i >= n) return fail('The expression ends with an operator. Add a duration after it.', n);
      if (isOpCh(s[i])) return fail('Two operators in a row. Remove one.', i);
    }
    for (;;) {
      var start = i, quantities = [], used = {}, m, clock = null;
      m = /^(\d+):(\d{2})(?::(\d{2}))?(?![\d:.A-Za-z])/.exec(s.slice(i));
      if (m) {
        if (+m[2] > 59) return fail('Minutes in a clock-style duration must be 0 to 59.', i + m[1].length + 1);
        if (m[3] !== undefined && +m[3] > 59) return fail('Seconds in a clock-style duration must be 0 to 59.', i + m[0].length - 2);
        if (m[1].length > 12) return fail('That number is too large.', i);
        clock = { n: BigInt(m[1]) * 3600n + BigInt(m[2]) * 60n + BigInt(m[3] || '0'), k: 0 };
        quantities.push({ n: clock.n, k: 0, unitSecs: 1 });
        i += m[0].length;
        var j0 = i; ws();
        if (i < n && /[\d.]/.test(s[i])) return fail('A clock-style duration such as 2:30 cannot be combined with other amounts. Put + or - between them.', i);
        i = j0;
      } else {
        for (;;) {
          var qs = i;
          m = /^(?:(\d+)(?:\.(\d+))?|\.(\d+))/.exec(s.slice(i));
          if (!m) {
            if (quantities.length) break;
            var c = s[i];
            if (c === '*' || c === '/' || c === '\u00d7' || c === '\u00f7' || c === 'x' || c === 'X' || c === '^' || c === '%' || c === '(' || c === ')') return fail('Only + and - are supported between durations.', i);
            if (c === ',') return fail('Commas are not allowed. Write 2,500 as 2500 and separate durations with + or -.', i);
            if (/[A-Za-z]/.test(c)) return fail('Write a number before the unit, for example 2h.', i);
            if (isOpCh(c)) return fail('Two operators in a row. Remove one.', i);
            return fail('Unexpected character "' + c + '".', i);
          }
          var ip = m[1] !== undefined ? m[1] : '0', fp = m[2] !== undefined ? m[2] : (m[3] !== undefined ? m[3] : '');
          if (ip.replace(/^0+(?=\d)/, '').length > 12) return fail('That number is too large.', qs);
          if (fp.length > 6) return fail('Use at most 6 digits after the decimal point.', qs);
          i += m[0].length;
          var afterNum = i;
          while (i < n && /[ \t]/.test(s[i])) i++;
          var um = /^[A-Za-z]+/.exec(s.slice(i));
          if (!um) return fail('Add a unit (d, h, m or s) after ' + m[0] + '.', afterNum);
          var uw = um[0].toLowerCase(), U = EXPR_UNITS.hasOwnProperty(uw) ? EXPR_UNITS[uw] : null;
          if (!U) return fail('Unknown unit "' + um[0].slice(0, 20) + '". Use d, h, m or s (days, hours, minutes, seconds).', i);
          if (used[U[1]]) return fail('The unit "' + U[1] + '" appears twice in one duration. Combine them or put + between them.', i);
          used[U[1]] = true;
          quantities.push({ n: BigInt(ip + fp), k: fp.length, unitSecs: U[0] });
          i += um[0].length;
          var jn = i; ws();
          if (i < n && (/\d/.test(s[i]) || (s[i] === '.' && /\d/.test(s[i + 1] || '')))) continue;
          i = jn; break;
        }
      }
      var text = s.slice(start, i).replace(/\s+/g, ' ').trim();
      quantities.forEach(function (q) { if (q.k > maxK) maxK = q.k; });
      operands.push({ sign: sign, text: text, quantities: quantities, pos: start });
      if (operands.length > E.EXPR_MAX_OPERANDS) return fail('Too many durations (maximum ' + E.EXPR_MAX_OPERANDS + ').', start);
      ws();
      if (i >= n) break;
      var oc = s[i];
      if (isOpCh(oc)) {
        sign = opSign(oc); i++; ws();
        if (i >= n) return fail('The expression ends with an operator. Add a duration after it.', n);
        if (isOpCh(s[i])) return fail('Two operators in a row. Remove one.', i);
        continue;
      }
      if (oc === '*' || oc === '/' || oc === '\u00d7' || oc === '\u00f7' || oc === 'x' || oc === 'X' || oc === '^' || oc === '%' || oc === '(' || oc === ')') return fail('Only + and - are supported between durations.', i);
      return fail('Expected + or - here, but found "' + oc + '".', i);
    }
    var P = 10n ** BigInt(maxK);
    operands.forEach(function (o) {
      var v = 0n;
      o.quantities.forEach(function (q) { v += q.n * BigInt(q.unitSecs) * (10n ** BigInt(maxK - q.k)); });
      o.value = o.sign < 0 ? -v : v; /* seconds x 10^K */
      delete o.quantities;
    });
    return { ok: true, operands: operands, K: maxK, scale: P };
  };
  /* signed seconds x 10^K -> display fields, seconds rounded half away from zero to secDp decimals */
  function fmtScaled(T, K, secDp) {
    var neg = T < 0n, a = neg ? -T : T, r, exact;
    if (K >= secDp) { var div = 10n ** BigInt(K - secDp); r = (a * 2n + div) / (div * 2n); exact = a % div === 0n; }
    else { r = a * (10n ** BigInt(secDp - K)); exact = true; }
    var sc = 10n ** BigInt(secDp), whole = r / sc, frac = r % sc, negr = neg && r !== 0n;
    function secText(sec, fr) { var t = String(sec); if (!secDp) return t; var f = String(fr); while (f.length < secDp) f = '0' + f; return t + '.' + f; }
    function z(v) { return (v < 10n ? '0' : '') + v; }
    var days = whole / 86400n, remDay = whole % 86400n, totalHours = whole / 3600n, remHr = whole % 3600n;
    var secInMin = secText(remHr % 60n, frac), sp = secDp ? secInMin.split('.') : [secInMin];
    var hms = (negr ? '-' : '') + totalHours + ':' + z(remHr / 60n) + ':' + (sp[0].length < 2 ? '0' : '') + sp[0] + (secDp ? '.' + sp[1] : '');
    return {
      neg: negr, exact: exact, days: days.toString(), hoursInDay: Number(remDay / 3600n), minutes: Number((remDay % 3600n) / 60n), seconds: secText(remDay % 60n, frac),
      totalHours: totalHours.toString(), minutesInHour: Number(remHr / 60n), secondsInMinute: secInMin, hms: hms, totalSecondsText: (negr ? '-' : '') + secText(whole, frac)
    };
  }
  E.scaledText = function (T, K) { /* exact decimal seconds, trimmed */
    var neg = T < 0n, a = neg ? -T : T, s = a.toString();
    if (K > 0) { while (s.length <= K) s = '0' + s; s = E.trimZeros(s.slice(0, s.length - K) + '.' + s.slice(s.length - K)); }
    return (neg && a !== 0n ? '-' : '') + s;
  };
  /* opts: {secDp:'auto'|0..3, dp:0..10 (decimal hours/minutes)} */
  E.evalExpression = function (src, opts) {
    opts = opts || {};
    var p = E.parseExpression(src);
    if (!p.ok) return p;
    function needDp(T) { var t = T < 0n ? -T : T, d = p.K; while (d > 0 && t % 10n === 0n) { t /= 10n; d--; } return d; }
    var auto = 0, acc = 0n;
    p.operands.forEach(function (o) { acc += o.value; auto = Math.max(auto, needDp(o.value), needDp(acc)); });
    var secDp = opts.secDp === undefined || opts.secDp === 'auto' ? Math.min(auto, 3) : opts.secDp, dp = opts.dp === undefined ? 4 : opts.dp;
    if (!dpOk(secDp, 3)) return { ok: false, errors: ['Seconds precision must be 0 to 3 decimal places.'] };
    if (!dpOk(dp, 10)) return { ok: false, errors: ['Decimal places must be 0 to 10.'] };
    var run = 0n, steps = [];
    p.operands.forEach(function (o, idx) {
      run += o.value;
      steps.push({ index: idx + 1, op: idx === 0 ? (o.sign < 0 ? 'subtract' : 'add') : (o.sign < 0 ? 'subtract' : 'add'), text: o.text, value: fmtScaled(o.value, p.K, secDp), valueSeconds: E.scaledText(o.value, p.K), running: fmtScaled(run, p.K, secDp), runningSeconds: E.scaledText(run, p.K) });
    });
    var den = 3600n * p.scale, den60 = 60n * p.scale;
    return {
      ok: true, K: p.K, secDp: secDp, dp: dp, steps: steps, total: fmtScaled(run, p.K, secDp), totalSeconds: E.scaledText(run, p.K),
      decimalHours: dec3(run, den, dp), decimalMinutes: dec3(run, den60, dp), exactSeconds: p.K <= secDp || fmtScaled(run, p.K, secDp).exact
    };
  };
  E.csvExpression = function (res) {
    var L = ['step,operation,duration,signed_seconds,running_total_seconds,running_total_h_mm_ss'];
    res.steps.forEach(function (s) { L.push([s.index, s.op, '"' + s.text.replace(/"/g, '""') + '"', s.valueSeconds, s.runningSeconds, s.running.hms].join(',')); });
    L.push(['total', '', '', '', res.totalSeconds, res.total.hms].join(','));
    L.push('decimal_hours,' + res.decimalHours.fixed + ',decimals,' + res.dp + ',exact,' + (res.decimalHours.exact ? 'yes' : 'no(rounded)'));
    return L.join('\r\n') + '\r\n';
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = E; else root.TimeEngine = E;
})(typeof window !== 'undefined' ? window : this);
