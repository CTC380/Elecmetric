/* Elecmetric Hours Engine: shared foundation for the Hours Calculator (Modes 01 to 06).
   One internal unit: whole seconds (Number) for clock and date-time intervals, exact BigInt fractions for decimal and converter work.
   Clock times are seconds after midnight; dates are day numbers (days since 1970-01-01, proleptic Gregorian); timezone work uses the
   browser/Node Intl database (offsets read at the exact instant), so elapsed time across daylight-saving changes is real elapsed time.
   UMD global HOURS. Solvers: solveTimes (01), solveDates (02), solveOvernight (03), solveDecimal / solveDecimalList (04), solveConvert (05), solveMulti (06). */
(function (g, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else g.HOURS = f(); })(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const SD = 86400, SH = 3600;
  const MAX_DAYS_AFTER = 36500;
  const pad = (n, w) => String(n).padStart(w || 2, '0');
  const fail = (error, field, empty) => ({ ok: false, error, field: field || null, empty: !!empty });
  const group = (s) => { s = String(s); const neg = s[0] === '-'; if (neg) s = s.slice(1); const p = s.split('.'); return (neg ? '-' : '') + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (p.length > 1 ? '.' + p[1] : ''); };
  const plural = (n, w) => group(n) + ' ' + w + (String(n) === '1' ? '' : 's');
  const clampPlaces = (p) => { const n = parseInt(p, 10); return Number.isFinite(n) ? Math.max(0, Math.min(10, n)) : 2; };

  /* ---------- exact decimals (BigInt fractions n/d, d > 0) ---------- */
  const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { const t = a % b; a = b; b = t; } return a; };
  const rat = (n, d) => { d = d === undefined ? 1n : d; const k = gcd(n, d) || 1n; return { n: n / k, d: d / k }; };
  const rAdd = (a, b) => rat(a.n * b.d + b.n * a.d, a.d * b.d);
  const rMul = (a, b) => rat(a.n * b.n, a.d * b.d);
  const rDiv = (a, b) => rat(a.n * b.d, a.d * b.n);
  const rCmp = (a, b) => { const x = a.n * b.d, y = b.n * a.d; return x < y ? -1 : x > y ? 1 : 0; };
  const rNum = (a) => Number(a.n) / Number(a.d);
  /* parseDec: plain non-negative decimal (digits, optional dot, optional thousands commas). Returns {n,d} or {error}. */
  function parseDec(t) {
    t = String(t == null ? '' : t).trim().replace(/[\s_]/g, '');
    if (!t) return { empty: true, error: 'empty' };
    if (/^[-−]/.test(t)) return { error: 'neg' };
    if (/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, '');
    if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) return { error: 'format' };
    const p = t.split('.'), fr = p[1] || '';
    if ((p[0] + fr).length > 40) return { error: 'long' };
    return rat(BigInt((p[0] || '0') + fr), 10n ** BigInt(fr.length));
  }
  /* ratFixed: n/d (n >= 0) to a fixed number of places. mode nearest (half up), up, down. */
  function ratFixed(n, d, places, mode) {
    n = BigInt(n); d = BigInt(d); const p = 10n ** BigInt(places); let q = n * p; const r = q % d; q = q / d;
    if (mode === 'up') { if (r > 0n) q += 1n; } else if (mode === 'down') { /* truncate */ } else if (r * 2n >= d) q += 1n;
    let s = q.toString(); if (places > 0) { s = s.padStart(places + 1, '0'); s = s.slice(0, -places) + '.' + s.slice(-places); } return s;
  }
  /* ratExact: shortest exact decimal if n/d terminates (only factors 2 and 5), else rounded to maxPlaces. */
  function ratExact(n, d, maxPlaces) {
    maxPlaces = maxPlaces === undefined ? 10 : maxPlaces; n = BigInt(n); d = BigInt(d); const k = gcd(n, d) || 1n; n /= k; d /= k;
    let x = d, a = 0, b = 0; while (x % 2n === 0n) { x /= 2n; a++; } while (x % 5n === 0n) { x /= 5n; b++; }
    const exact = x === 1n, pl = exact ? Math.max(a, b) : maxPlaces;
    let s = ratFixed(n, d, Math.min(pl, 60), 'nearest'); if (s.indexOf('.') >= 0) s = s.replace(/0+$/, '').replace(/\.$/, '');
    return { str: s, exact };
  }
  const decHours = (sec, places, mode) => ratFixed(BigInt(sec), 3600n, places === undefined ? 2 : places, mode);

  /* ---------- formatting ---------- */
  function hms(sec, forceSec) { sec = Math.round(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h + ':' + pad(m) + (s || forceSec ? ':' + pad(s) : ''); }
  function words(sec) {
    sec = Math.round(sec); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60, p = [];
    if (h) p.push(plural(h, 'hour')); if (m) p.push(plural(m, 'minute')); if (s) p.push(plural(s, 'second'));
    return p.length ? p.join(' ') : '0 hours';
  }
  /* durations given as a rational number of seconds: round to whole seconds for clock/words display */
  const ratSecBig = (r) => (r.n * 2n + r.d) / (r.d * 2n);
  const ratSec = (r) => Number(ratSecBig(r));
  /* BigInt versions of hms/words so durations beyond 2^53 seconds stay exact */
  function hmsBig(W, force) { const h = W / 3600n, m = (W % 3600n) / 60n, s = W % 60n; return h + ':' + pad(Number(m)) + (s || force ? ':' + pad(Number(s)) : ''); }
  function wordsBig(W) { const h = W / 3600n, m = Number((W % 3600n) / 60n), s = Number(W % 60n), p = []; if (h) p.push(group(h.toString()) + ' hour' + (h === 1n ? '' : 's')); if (m) p.push(plural(m, 'minute')); if (s) p.push(plural(s, 'second')); return p.length ? p.join(' ') : '0 hours'; }

  /* ---------- clock times ---------- */
  function parseClock(text, fmt, ap, label) {
    label = label || 'Time';
    let t = String(text == null ? '' : text).trim().toLowerCase();
    if (!t) return fail(label + ' is empty. Enter a time such as 09:30 or 9:30 PM.', null, true);
    let suffix = null; const sm = t.match(/^(.*?)\s*([ap])\.?\s*m\.?$/);
    if (sm) { t = sm[1].trim(); suffix = sm[2] === 'a' ? 'am' : 'pm'; }
    let H, M = 0, S = 0, m;
    if ((m = t.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/))) { H = +m[1]; M = +m[2]; S = m[3] === undefined ? 0 : +m[3]; }
    else if ((m = t.match(/^(\d{1,2})(\d{2})$/))) { H = +m[1]; M = +m[2]; }
    else if ((m = t.match(/^(\d{2})(\d{2})(\d{2})$/))) { H = +m[1]; M = +m[2]; S = +m[3]; }
    else if ((m = t.match(/^(\d{1,2})$/))) { H = +m[1]; }
    else return fail(label + ' “' + String(text).trim() + '” is not a valid time. Use hours and minutes, such as 09:30, 18:15, 0930 or 9:30 PM.', null);
    const use12 = suffix !== null || fmt === '12', apv = suffix || (ap === 'pm' ? 'pm' : 'am');
    if (M > 59) return fail(label + ': minutes must be 0 to 59 (you entered ' + M + ').', null);
    if (S > 59) return fail(label + ': seconds must be 0 to 59 (you entered ' + S + ').', null);
    let h24;
    if (use12) {
      if (H < 1 || H > 12) return fail(label + ': hours must be 1 to 12 in 12-hour format (you entered ' + H + '). ' + (H >= 13 && H <= 23 ? 'Switch to 24-hour format for hours 13 to 23.' : ''), null);
      h24 = (H % 12) + (apv === 'pm' ? 12 : 0);
    } else {
      if (H === 24 && M === 0 && S === 0) return fail(label + ': 24:00 is not a valid clock time. Use 00:00 and set the end day to “Next day” instead.', null);
      if (H > 23) return fail(label + ': hours must be 0 to 23 in 24-hour format (you entered ' + H + ').', null);
      h24 = H;
    }
    return { ok: true, sec: h24 * 3600 + M * 60 + S, h24, m: M, s: S };
  }
  function fmtClock(sec, fmt, withSec) {
    sec = ((Math.round(sec) % SD) + SD) % SD; const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    if (fmt === '24') return pad(h) + ':' + pad(m) + (s || withSec ? ':' + pad(s) : '');
    return ((h % 12) || 12) + ':' + pad(m) + (s || withSec ? ':' + pad(s) : '') + ' ' + (h < 12 ? 'AM' : 'PM');
  }

  /* ---------- calendar dates (proleptic Gregorian) ---------- */
  function daysFromCivil(y, m, d) { y -= m <= 2 ? 1 : 0; const era = Math.floor(y / 400), yoe = y - era * 400, doy = Math.floor((153 * (m + (m > 2 ? -3 : 9)) + 2) / 5) + d - 1, doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy; return era * 146097 + doe - 719468; }
  function civilFromDays(z) { z += 719468; const era = Math.floor(z / 146097), doe = z - era * 146097, yoe = Math.floor((doe - Math.floor(doe / 1460) + Math.floor(doe / 36524) - Math.floor(doe / 146096)) / 365), y = yoe + era * 400, doy = doe - (365 * yoe + Math.floor(yoe / 4) - Math.floor(yoe / 100)), mp = Math.floor((5 * doy + 2) / 153), d = doy - Math.floor((153 * mp + 2) / 5) + 1, m = mp + (mp < 10 ? 3 : -9); return { y: y + (m <= 2 ? 1 : 0), m, d }; }
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const weekdayName = (z) => DAYS[(((z + 4) % 7) + 7) % 7];
  function parseDate(text, label) {
    label = label || 'Date'; const t = String(text == null ? '' : text).trim();
    if (!t) return fail(label + ' is empty. Pick a date (YYYY-MM-DD).', null, true);
    const m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/); if (!m) return fail(label + ' “' + t + '” is not a valid date. Use YYYY-MM-DD, for example 2026-11-17.', null);
    const y = +m[1], mo = +m[2], d = +m[3];
    if (y < 1 || y > 9999) return fail(label + ': the year must be between 0001 and 9999.', null);
    if (mo < 1 || mo > 12) return fail(label + ': month must be 1 to 12 (you entered ' + mo + ').', null);
    const dim = [31, (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][mo - 1];
    if (d < 1 || d > dim) return fail(label + ': ' + MONTHS[mo - 1] + ' ' + y + ' has ' + dim + ' days, so day ' + d + ' does not exist.', null);
    return { ok: true, y, m: mo, d, z: daysFromCivil(y, mo, d) };
  }
  const fmtDate = (z) => { const c = civilFromDays(z); return pad(c.y, 4) + '-' + pad(c.m) + '-' + pad(c.d); };
  const longDate = (z) => { const c = civilFromDays(z); return weekdayName(z) + ', ' + c.d + ' ' + MONTHS[c.m - 1] + ' ' + c.y; };

  /* ---------- timezones (Intl) ---------- */
  const TZ_LIST = [['', 'No timezone (calendar clock only)'], ['UTC', 'UTC'], ['Asia/Kolkata', 'India (Asia/Kolkata)'], ['Asia/Dubai', 'Dubai (Asia/Dubai)'], ['Asia/Karachi', 'Pakistan (Asia/Karachi)'], ['Asia/Dhaka', 'Bangladesh (Asia/Dhaka)'], ['Asia/Kathmandu', 'Nepal (Asia/Kathmandu)'], ['Asia/Colombo', 'Sri Lanka (Asia/Colombo)'], ['Asia/Bangkok', 'Bangkok (Asia/Bangkok)'], ['Asia/Singapore', 'Singapore (Asia/Singapore)'], ['Asia/Hong_Kong', 'Hong Kong (Asia/Hong_Kong)'], ['Asia/Shanghai', 'China (Asia/Shanghai)'], ['Asia/Tokyo', 'Japan (Asia/Tokyo)'], ['Asia/Seoul', 'Korea (Asia/Seoul)'], ['Asia/Riyadh', 'Riyadh (Asia/Riyadh)'], ['Europe/Moscow', 'Moscow (Europe/Moscow)'], ['Europe/Istanbul', 'Istanbul (Europe/Istanbul)'], ['Europe/London', 'London (Europe/London)'], ['Europe/Paris', 'Paris (Europe/Paris)'], ['Europe/Berlin', 'Berlin (Europe/Berlin)'], ['Europe/Madrid', 'Madrid (Europe/Madrid)'], ['Europe/Rome', 'Rome (Europe/Rome)'], ['Europe/Lisbon', 'Lisbon (Europe/Lisbon)'], ['Africa/Cairo', 'Cairo (Africa/Cairo)'], ['Africa/Johannesburg', 'Johannesburg (Africa/Johannesburg)'], ['Africa/Lagos', 'Lagos (Africa/Lagos)'], ['Africa/Nairobi', 'Nairobi (Africa/Nairobi)'], ['Australia/Sydney', 'Sydney (Australia/Sydney)'], ['Australia/Perth', 'Perth (Australia/Perth)'], ['Pacific/Auckland', 'Auckland (Pacific/Auckland)'], ['America/New_York', 'New York (America/New_York)'], ['America/Chicago', 'Chicago (America/Chicago)'], ['America/Denver', 'Denver (America/Denver)'], ['America/Phoenix', 'Phoenix (America/Phoenix)'], ['America/Los_Angeles', 'Los Angeles (America/Los_Angeles)'], ['America/Anchorage', 'Anchorage (America/Anchorage)'], ['Pacific/Honolulu', 'Honolulu (Pacific/Honolulu)'], ['America/Toronto', 'Toronto (America/Toronto)'], ['America/Mexico_City', 'Mexico City (America/Mexico_City)'], ['America/Sao_Paulo', 'São Paulo (America/Sao_Paulo)'], ['America/Argentina/Buenos_Aires', 'Buenos Aires (America/Argentina/Buenos_Aires)']];
  const TZ_MIN_YEAR = 1970, TZ_MAX_YEAR = 2099;
  const fmtCache = {};
  function validTz(tz) { try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; } }
  function tzOffset(tz, epochSec) {
    let f = fmtCache[tz]; if (!f) f = fmtCache[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    const o = {}; f.formatToParts(new Date(epochSec * 1000)).forEach((p) => { o[p.type] = +p.value; });
    return daysFromCivil(o.year, o.month, o.day) * SD + o.hour * 3600 + o.minute * 60 + o.second - epochSec;
  }
  const offStr = (s) => { const a = Math.abs(s), sg = s < 0 ? '-' : '+'; return 'UTC' + sg + pad(Math.floor(a / 3600)) + ':' + pad(Math.floor(a % 3600 / 60)); };
  /* local wall-clock (day number z, seconds of day) in zone tz -> epoch seconds. fold: 'first' or 'second' for a clock time that occurs twice. */
  function localToEpoch(z, sod, tz, fold) {
    const wall = z * SD + sod, cands = [], seen = {};
    [-SD, 0, SD].forEach((k) => { const o = tzOffset(tz, wall - 0 + k); if (!seen[o]) { seen[o] = 1; cands.push(o); } });
    const ok = cands.filter((o) => tzOffset(tz, wall - o) === o).map((o) => ({ o, t: wall - o })).sort((a, b) => a.t - b.t);
    if (!ok.length) return { gap: true };
    if (ok.length === 1) return { epoch: ok[0].t, offset: ok[0].o, ambiguous: false };
    const pick = fold === 'second' ? ok[ok.length - 1] : ok[0];
    return { epoch: pick.t, offset: pick.o, ambiguous: true, other: (fold === 'second' ? ok[0] : ok[ok.length - 1]).t };
  }

  /* ---------- shared helpers for the solvers ---------- */
  function parseDays(v) {
    const t = String(v == null || v === '' ? '0' : v).trim();
    if (!/^\d+$/.test(t)) return fail('“Days later” must be a whole number from 0 to ' + MAX_DAYS_AFTER.toLocaleString('en-US') + '.', 'days');
    const n = +t; if (n > MAX_DAYS_AFTER) return fail('“Days later” can be at most ' + MAX_DAYS_AFTER.toLocaleString('en-US') + ' (100 years).', 'days');
    return { ok: true, days: n };
  }
  function parseBreakSec(v) {
    const t = String(v == null ? '' : v).trim(); if (!t) return { ok: true, sec: 0 };
    const r = parseDec(t); if (r.error) return fail(r.error === 'neg' ? 'Break cannot be negative.' : 'Break must be a number of minutes, such as 30 or 7.5.', 'break');
    const s = r.n * 60n; if (s % r.d !== 0n) return fail('Break must come to a whole number of seconds (for example 7.5 minutes = 450 seconds).', 'break');
    const sec = Number(s / r.d); if (sec > 36500 * SD) return fail('Break is too large.', 'break');
    return { ok: true, sec };
  }
  /* describe a whole-second duration */
  function describe(sec, places) {
    places = clampPlaces(places); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
    const mm = sec % 60 === 0 ? group(sec / 60) : ratExact(sec, 60, 4).str;
    return { sec, h, m, s, hms: hms(sec), hmsFull: hms(sec, true), words: words(sec), totalHours: group(h), remMinutes: m, totalMinutes: mm.indexOf(',') < 0 && sec % 60 === 0 ? mm : group(mm.replace(/,/g, '')), totalSeconds: group(sec), decimal: decHours(sec, places), decimalExact: ratExact(sec, 3600, 8).str, places, days: +(sec / SD).toFixed(6) };
  }
  const decWithin = (dec, places, sec) => { const x = BigInt(dec.replace('.', '')), p = 10n ** BigInt(places), diff = x * 3600n - BigInt(sec) * p; return (diff < 0n ? -diff : diff) <= 1800n; };
  /* Independent path: build the two instants with Date.UTC and subtract (does not use the engine's own day arithmetic). */
  const utcDiff = (s1, s2, days) => (Date.UTC(2001, 0, 1 + days, 0, 0, s2) - Date.UTC(2001, 0, 1, 0, 0, s1)) / 1000;
  const unitFor = (arr) => arr.every((x) => x % 60 === 0) ? { n: 'minutes', f: 60, day: 1440 } : { n: 'seconds', f: 1, day: SD };

  /* ---------- Mode 01: hours between two clock times ---------- */
  function solveTimes(inp) {
    const fmt = inp.fmt === '24' ? '24' : '12', places = clampPlaces(inp.places);
    const a = parseClock(inp.start, fmt, inp.sAp, 'Start time'); if (!a.ok) return Object.assign(a, { field: 'start' });
    const b = parseClock(inp.end, fmt, inp.eAp, 'End time'); if (!b.ok) return Object.assign(b, { field: 'end' });
    const dd = parseDays(inp.days); if (!dd.ok) return dd;
    const br = parseBreakSec(inp.breakMin); if (!br.ok) return br;
    const raw = dd.days * SD + b.sec - a.sec;
    if (raw < 0) return { ok: false, field: 'days', needNextDay: true, suggest: { days: 1, totalSec: raw + SD }, error: 'The end time ' + fmtClock(b.sec, fmt) + ' is earlier than the start time ' + fmtClock(a.sec, fmt) + ' on the same day. If the interval crosses midnight, set the end day to “Next day”; otherwise correct the times.' };
    if (br.sec > raw) return fail('The break (' + words(br.sec) + ') is longer than the interval (' + words(raw) + ').', 'break');
    return Object.assign({ ok: true }, buildInterval(a, b, dd.days, br.sec, raw, fmt, places, null));
  }
  function buildInterval(a, b, days, brk, raw, fmt, places, extraNotes) {
    const net = raw - brk, d = describe(raw, places), un = unitFor([a.sec, b.sec, brk]);
    const sTxt = fmtClock(a.sec, fmt), eTxt = fmtClock(b.sec, fmt), s24 = fmtClock(a.sec, '24'), e24 = fmtClock(b.sec, '24');
    const dayTxt = days === 0 ? 'the same day' : days === 1 ? 'the next day' : days + ' days later';
    const fx = (sec) => group(sec / un.f);
    const hmsTerms = (sec) => { const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return un.f === 60 ? h + ' × 60 + ' + m : h + ' × 3600 + ' + m + ' × 60 + ' + s; };
    const steps = [
      'Start ' + sTxt + (fmt === '12' ? ' = ' + s24 : '') + ' is ' + fx(a.sec) + ' ' + un.n + ' after midnight (' + hmsTerms(a.sec) + ').',
      'End ' + eTxt + (fmt === '12' ? ' = ' + e24 : '') + ' on ' + dayTxt + ' is ' + fx(b.sec) + ' ' + un.n + ' after midnight (' + hmsTerms(b.sec) + ')' + (days ? ', plus ' + days + ' × ' + group(un.day) + ' = ' + group(days * un.day) + ' ' + un.n + ' for the day' + (days === 1 ? '' : 's') + ' between' : '') + '.',
      'Elapsed = ' + fx(b.sec) + (days ? ' + ' + group(days * un.day) : '') + ' − ' + fx(a.sec) + ' = ' + fx(raw) + ' ' + un.n + (un.n === 'minutes' ? ' (' + group(raw) + ' seconds)' : '') + '.',
      fx(raw) + ' ' + un.n + ' = ' + d.words + (un.n === 'minutes' ? ' (' + group(Math.floor(raw / 60)) + ' ÷ 60 = ' + Math.floor(raw / 3600) + ' remainder ' + Math.floor(raw % 3600 / 60) + ')' : '') + ', shown as ' + d.hms + '.',
      'Decimal hours = ' + group(raw) + ' seconds ÷ 3,600 = ' + d.decimal + (d.decimal.replace(/0+$/, '').replace(/\.$/, '') !== d.decimalExact && d.decimalExact !== d.decimal ? ' (rounded to ' + places + ' decimal place' + (places === 1 ? '' : 's') + '; exact ' + d.decimalExact + ')' : '') + '.'
    ];
    let netInfo = null;
    if (brk) { netInfo = describe(net, places); steps.push('Break ' + words(brk) + ' deducted: ' + group(raw) + ' − ' + group(brk) + ' = ' + group(net) + ' seconds = ' + netInfo.words + ' (' + netInfo.decimal + ' decimal hours).'); }
    const verify = [
      ['Independent date-arithmetic path (UTC timestamps) gives ' + group(raw) + ' seconds', utcDiff(a.sec, b.sec, days) === raw],
      ['Hours × 3,600 + minutes × 60 + seconds = total seconds', d.h * 3600 + d.m * 60 + d.s === raw],
      ['Total minutes × 60 = total seconds', rat(BigInt(raw), 60n).n * 60n / rat(BigInt(raw), 60n).d === BigInt(raw)],
      ['Decimal hours × 3,600 is within rounding of the total seconds', decWithin(d.decimal, places, raw)],
      ['Start and end survive a 12-hour / 24-hour round trip', parseClock(fmtClock(a.sec, '24'), '24').sec === a.sec && parseClock(fmtClock(b.sec, '12'), '12').sec === b.sec]
    ];
    if (brk) verify.push(['Net time + break = total interval', net + brk === raw]);
    const notes = []; if (days === 0 && raw === 0) notes.push('Start and end are the same time, so the elapsed time is zero. Choose “Next day” for a full 24-hour day.'); if (days === 1 && raw === SD) notes.push('The same time on the next day is a full 24 hours.');
    if (raw >= SD) notes.push('This is ' + (raw === SD ? '' : 'more than ') + '24 hours, so it is shown as ' + d.hms + ', not wrapped to a time of day (' + fmtClock(raw, '24') + ').');
    if (extraNotes) extraNotes.forEach((n) => notes.push(n));
    return Object.assign({}, d, { fmt, start: a.sec, end: b.sec, days, breakSec: brk, net: netInfo, startText: sTxt, endText: eTxt, summary: sTxt + ' → ' + eTxt + (days === 0 ? '' : days === 1 ? ' (next day)' : ' (' + days + ' days later)'), sentence: 'From ' + sTxt + ' to ' + eTxt + (days === 0 ? '' : days === 1 ? ' the next day' : ', ' + days + ' days later') + ' is ' + d.words + ' (' + d.decimal + ' decimal hours).', steps, verify, verifyOk: verify.every((v) => v[1]), notes, unit: un.n });
  }

  /* ---------- Mode 02: hours between two dates (timezone-aware) ---------- */
  function resolveInstant(date, sod, tz, fold, label) {
    if (!tz) return { epoch: date.z * SD + sod, offset: 0, ambiguous: false };
    const c = date.y >= TZ_MIN_YEAR && date.y <= TZ_MAX_YEAR ? localToEpoch(date.z, sod, tz, fold) : { range: true };
    if (c.range) return { error: label + ': timezone-aware results are supported for the years ' + TZ_MIN_YEAR + ' to ' + TZ_MAX_YEAR + '. Choose “No timezone” for other years.' };
    if (c.gap) return { error: label + ': ' + fmtClock(sod, '24') + ' on ' + fmtDate(date.z) + ' does not exist in ' + tz + ' because clocks jump forward at that time. Choose a time just before or after the gap.' };
    return c;
  }
  function solveDates(inp) {
    const fmt = inp.fmt === '24' ? '24' : '12', places = clampPlaces(inp.places);
    const sd = parseDate(inp.sDate, 'Start date'); if (!sd.ok) return Object.assign(sd, { field: 'sDate' });
    const ed = parseDate(inp.eDate, 'End date'); if (!ed.ok) return Object.assign(ed, { field: 'eDate' });
    const st = parseClock(inp.sTime, fmt, inp.sAp, 'Start time'); if (!st.ok) return Object.assign(st, { field: 'sTime' });
    const et = parseClock(inp.eTime, fmt, inp.eAp, 'End time'); if (!et.ok) return Object.assign(et, { field: 'eTime' });
    const tz1 = String(inp.tz || '').trim(), tz2 = (!inp.tz2 || inp.tz2 === 'same') ? tz1 : String(inp.tz2).trim();
    for (const z of [tz1, tz2]) if (z && !validTz(z)) return fail('Timezone “' + z + '” is not recognised.', 'tz');
    if (tz2 && !tz1) return fail('Choose a start timezone as well, or set the end timezone to “Same as start”.', 'tz');
    if (tz1 && !tz2) return fail('Choose an end timezone as well, or set both to “No timezone”.', 'tz2');
    const fold = inp.fold === 'second' ? 'second' : 'first';
    const s = resolveInstant(sd, st.sec, tz1, fold, 'Start'); if (s.error) return fail(s.error, 'sTime');
    const e = resolveInstant(ed, et.sec, tz2, fold, 'End'); if (e.error) return fail(e.error, 'eTime');
    const total = e.epoch - s.epoch;
    const naive = (ed.z - sd.z) * SD + et.sec - st.sec;
    if (total < 0) return { ok: false, field: 'eDate', swap: true, error: 'The end (' + fmtDate(ed.z) + ' ' + fmtClock(et.sec, fmt) + (tz2 ? ', ' + tz2 : '') + ') is earlier than the start (' + fmtDate(sd.z) + ' ' + fmtClock(st.sec, fmt) + (tz1 ? ', ' + tz1 : '') + '), a gap of ' + words(-total) + '. Check the dates, or use “Swap start and end”.' };
    const d = describe(total, places), dayN = Math.floor(total / SD), rem = total % SD;
    const decDays = ratFixed(BigInt(total), BigInt(SD), places, 'nearest'), decDaysExact = ratExact(total, SD, 8).str;
    const dstShift = tz1 ? (e.offset === s.offset ? 0 : (s.offset - e.offset)) : 0;   /* elapsed − clock difference */
    const notes = [];
    if (tz1 && naive !== total) notes.push('The clock difference is ' + words(Math.abs(naive)) + ' but the real elapsed time is ' + words(total) + (tz1 === tz2 ? ', because the clocks changed between the two moments (' + offStr(s.offset) + ' to ' + offStr(e.offset) + ').' : ', because the two places use different UTC offsets (' + offStr(s.offset) + ' and ' + offStr(e.offset) + ').'));
    if (s.ambiguous) notes.push('Start time occurs twice in ' + tz1 + ' on that date (clocks go back); the ' + (fold === 'second' ? 'second' : 'first') + ' occurrence was used. Change this under “If a clock time occurs twice”.');
    if (e.ambiguous) notes.push('End time occurs twice in ' + tz2 + ' on that date (clocks go back); the ' + (fold === 'second' ? 'second' : 'first') + ' occurrence was used. Change this under “If a clock time occurs twice”.');
    if (!tz1) notes.push('No timezone selected: both date-times are read on one continuous calendar clock with no daylight-saving change, so every day is exactly 24 hours.');
    const steps = [
      'Start: ' + longDate(sd.z) + ' ' + fmtClock(st.sec, fmt) + (tz1 ? ' in ' + tz1 + ' (' + offStr(s.offset) + ')' : '') + '.',
      'End: ' + longDate(ed.z) + ' ' + fmtClock(et.sec, fmt) + (tz2 ? ' in ' + tz2 + ' (' + offStr(e.offset) + ')' : '') + '.',
      'Calendar days between the dates: ' + (ed.z - sd.z) + '. Clock difference = ' + (ed.z - sd.z) + ' × 24 h + (' + fmtClock(et.sec, '24', true) + ' − ' + fmtClock(st.sec, '24', true) + ') = ' + words(Math.abs(naive)) + (naive < 0 ? ' (negative)' : '') + '.',
      tz1 ? 'Convert each to a UTC instant (local time − offset) and subtract: elapsed = ' + group(total) + ' seconds' + (dstShift ? ' (clock difference ' + (dstShift > 0 ? '+' : '−') + words(Math.abs(dstShift)) + ' for the offset change)' : '') + '.' : 'Elapsed = ' + group(total) + ' seconds.',
      group(total) + ' seconds = ' + d.words + ' = ' + d.hms + ' = ' + dayN + ' day' + (dayN === 1 ? '' : 's') + (rem ? ' ' + words(rem) : '') + '.',
      'Total hours = ' + group(total) + ' ÷ 3,600 = ' + d.decimal + '; decimal days = ' + group(total) + ' ÷ 86,400 = ' + decDays + '.'
    ];
    const verify = [
      ['Calendar path: day count × 86,400 + time-of-day difference ' + (tz1 ? '+ offset change ' : '') + '= ' + group(total) + ' seconds', naive + (tz1 ? s.offset - e.offset : 0) === total],
      ['Hours × 3,600 + minutes × 60 + seconds = total seconds', d.h * 3600 + d.m * 60 + d.s === total],
      ['Start instant + elapsed = end instant', s.epoch + total === e.epoch],
      ['Decimal hours × 3,600 is within rounding of the total seconds', decWithin(d.decimal, places, total)],
      ['Decimal days × 86,400 is within rounding of the total seconds', (() => { const x = BigInt(decDays.replace('.', '')), p = 10n ** BigInt(places), diff = x * 86400n - BigInt(total) * p; return (diff < 0n ? -diff : diff) <= 43200n; })()]
    ];
    if (tz1) verify.push(['Start and end converted back to local time give the entered clock times', tzOffset(tz1, s.epoch) === s.offset && tzOffset(tz2, e.epoch) === e.offset]);
    return Object.assign({ ok: true }, d, { fmt, tz: tz1, tz2, startOffset: s.offset, endOffset: e.offset, startEpoch: s.epoch, endEpoch: e.epoch, calendarDays: ed.z - sd.z, naiveSec: naive, dstShiftSec: dstShift, wholeDays: dayN, remAfterDays: describe(rem, places).words, decimalDays: decDays, decimalDaysExact: decDaysExact, weeks: Math.floor(dayN / 7), startLong: longDate(sd.z) + ' ' + fmtClock(st.sec, fmt), endLong: longDate(ed.z) + ' ' + fmtClock(et.sec, fmt), sentence: 'From ' + fmtDate(sd.z) + ' ' + fmtClock(st.sec, fmt) + ' to ' + fmtDate(ed.z) + ' ' + fmtClock(et.sec, fmt) + ' is ' + d.words + ' (' + d.decimal + ' decimal hours).', steps, verify, verifyOk: verify.every((v) => v[1]), notes, ambiguous: !!(s.ambiguous || e.ambiguous) });
  }

  /* ---------- Mode 03: overnight hours ---------- */
  function splitDays(startSod, total) {
    const out = []; let left = total, first = Math.min(left, SD - startSod); out.push(first); left -= first;
    while (left > 0) { const t = Math.min(left, SD); out.push(t); left -= t; } return out;
  }
  /* seconds of [t0, t1) that fall inside a daily window [ws, we) (wraps past midnight if ws > we); t0, t1 measured from midnight of the start day */
  function windowOverlap(t0, t1, ws, we) {
    let sum = 0; const lastDay = Math.floor(t1 / SD);
    for (let d = -1; d <= lastDay; d++) {
      const a = d * SD + ws, b = ws < we ? d * SD + we : (d + 1) * SD + we;
      const lo = Math.max(a, t0), hi = Math.min(b, t1); if (hi > lo) sum += hi - lo;
    }
    return sum;
  }
  function solveOvernight(inp) {
    const fmt = inp.fmt === '24' ? '24' : '12', places = clampPlaces(inp.places), mode = ['next', 'same', 'date'].indexOf(inp.endMode) >= 0 ? inp.endMode : 'next';
    const a = parseClock(inp.start, fmt, inp.sAp, 'Start time'); if (!a.ok) return Object.assign(a, { field: 'start' });
    const b = parseClock(inp.end, fmt, inp.eAp, 'End time'); if (!b.ok) return Object.assign(b, { field: 'end' });
    const br = parseBreakSec(inp.breakMin); if (!br.ok) return br;
    let sd = null, ed = null;
    if (String(inp.sDate || '').trim()) { sd = parseDate(inp.sDate, 'Start date'); if (!sd.ok) return Object.assign(sd, { field: 'sDate' }); }
    let days;
    if (mode === 'date') {
      if (!sd) return fail('Enter the shift start date, or choose “Next day” or “Same day” for the end.', 'sDate', false);
      ed = parseDate(inp.eDate, 'End date'); if (!ed.ok) return Object.assign(ed, { field: 'eDate' });
      days = ed.z - sd.z; if (days < 0) return fail('The end date is before the start date.', 'eDate');
      if (days > MAX_DAYS_AFTER) return fail('The end date is more than 100 years after the start date.', 'eDate');
    } else days = mode === 'next' ? 1 : 0;
    const raw = days * SD + b.sec - a.sec;
    if (raw < 0) return { ok: false, field: 'endMode', needNextDay: true, suggest: { endMode: 'next', totalSec: raw + SD }, error: 'End ' + fmtClock(b.sec, fmt) + ' is earlier than start ' + fmtClock(a.sec, fmt) + ' on the same day. For an overnight interval choose “Next day (overnight)”; this calculator does not assume it for you.' };
    if (br.sec > raw) return fail('The break (' + words(br.sec) + ') is longer than the interval (' + words(raw) + ').', 'break');
    let win = null;
    if (inp.window && inp.window.on) {
      const w1 = parseClock(inp.window.from, '24', null, 'Window start'), w2 = parseClock(inp.window.to, '24', null, 'Window end');
      if (!w1.ok) return Object.assign(w1, { field: 'wFrom' }); if (!w2.ok) return Object.assign(w2, { field: 'wTo' });
      if (w1.sec === w2.sec) return fail('The night window needs different start and end times (for example 22:00 to 06:00).', 'wTo');
      win = { from: w1.sec, to: w2.sec, sec: windowOverlap(a.sec, a.sec + raw, w1.sec, w2.sec) };
    }
    const notes = [];
    if (mode === 'next' && b.sec > a.sec) notes.push('The end time is later in the day than the start time, so “Next day” gives ' + words(raw) + ', more than 24 hours. If the interval ends the same day, choose “Same day”.');
    if (mode === 'same' && raw === 0) notes.push('Start and end are the same time: zero hours. Choose “Next day” for a full 24-hour day.');
    const core = buildInterval(a, b, days, br.sec, raw, fmt, places, notes);
    const seg = splitDays(a.sec, raw).map((s, i) => ({ day: i, sec: s, words: words(s), decimal: decHours(s, places), date: sd ? fmtDate(sd.z + i) : null, long: sd ? longDate(sd.z + i) : null }));
    const crosses = a.sec + raw > SD;
    const steps = core.steps.slice(); steps.splice(3, 0, crosses ? 'The interval passes midnight, so it is split by calendar day: ' + seg.map((s) => s.words).join(' + ') + ' = ' + core.words + '.' : 'The interval does not pass midnight, so all ' + core.words + ' fall on the start day.');
    if (win) steps.push('Night window ' + fmtClock(win.from, '24') + ' to ' + fmtClock(win.to, '24') + ': ' + words(win.sec) + ' of the interval falls inside it (' + decHours(win.sec, places) + ' decimal hours).');
    const verify = core.verify.concat([['Day-by-day split adds up to the total', seg.reduce((x, s) => x + s.sec, 0) === raw]]);
    if (win) verify.push(['Night-window hours counted minute by minute give the same ' + group(win.sec) + ' seconds', (() => { let c = 0; const w1 = win.from, w2 = win.to; for (let t = a.sec; t < a.sec + raw; t++) { const tod = t % SD; if (w1 < w2 ? (tod >= w1 && tod < w2) : (tod >= w1 || tod < w2)) c++; } return c === win.sec; })()]);
    return Object.assign({}, core, { ok: true, mode, crosses, segments: seg, win, startDateLong: sd ? longDate(sd.z) : null, endDateLong: sd ? longDate(sd.z + days) : null, steps, verify, verifyOk: verify.every((v) => v[1]) });
  }

  /* ---------- Mode 04 / 05 / 06: exact durations ---------- */
  const UNIT_SEC = { ms: rat(1n, 1000n), s: rat(1n), min: rat(60n), h: rat(3600n), d: rat(86400n), wk: rat(604800n) };
  const UNIT_NAME = { ms: 'milliseconds', s: 'seconds', min: 'minutes', h: 'hours', d: 'days', wk: 'weeks' };
  const DEC_ERR = { neg: 'Negative values are not accepted; a duration cannot be negative.', format: 'Enter a plain number such as 8.75 (use a dot for the decimal point; no letters or symbols).', long: 'That number has too many digits (limit 40).' };
  /* parseDuration: "2:30", "2:30:15", "2h 30m 15s", "90 min", "2.5h"; plain numbers only when opts.plain is 'hours' or 'minutes' */
  function parseDuration(text, opts) {
    opts = opts || {}; const t0 = String(text == null ? '' : text).trim(), t = t0.toLowerCase();
    if (!t) return { empty: true, error: 'Enter a duration such as 2:30 or 2h 30m.' };
    let m;
    if ((m = t.match(/^(\d+):(\d{1,2})(?::(\d{1,2}))?$/))) {
      if (+m[2] > 59) return { error: '“' + t0 + '”: minutes must be 0 to 59 in H:MM form (you entered ' + m[2] + ').' };
      if (m[3] !== undefined && +m[3] > 59) return { error: '“' + t0 + '”: seconds must be 0 to 59 (you entered ' + m[3] + ').' };
      if (m[1].length > 9) return { error: '“' + t0 + '”: too many digits.' };
      return { ok: true, sec: rat(BigInt(+m[1] * 3600 + +m[2] * 60 + (m[3] === undefined ? 0 : +m[3]))), form: 'clock' };
    }
    const re = /(\d+\.?\d*|\.\d+)\s*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\b/g; let rest = t, tot = rat(0n), any = false, seen = {};
    rest = t.replace(re, (all, num, u) => { const k = u[0] === 'h' ? 'h' : (u[0] === 'm' ? 'm' : 's'); if (seen[k]) { seen.dup = true; } seen[k] = 1; const v = parseDec(num); any = true; tot = rAdd(tot, rMul(v, k === 'h' ? UNIT_SEC.h : k === 'm' ? UNIT_SEC.min : UNIT_SEC.s)); return ' '; });
    if (any) { if (rest.replace(/[\s,]|and/g, '') !== '') return { error: '“' + t0 + '” is not a valid duration. Use forms like 2:30, 2h 30m or 90 min.' }; if (seen.dup) return { error: '“' + t0 + '” repeats a unit. Use one value per unit, such as 2h 30m.' }; return { ok: true, sec: tot, form: 'units' }; }
    if (opts.plain) { const v = parseDec(t); if (v.error) return { error: v.error === 'neg' ? DEC_ERR.neg : v.error === 'long' ? DEC_ERR.long : '“' + t0 + '” is not a valid duration. Use 2:30, 2h 30m or a decimal number of ' + opts.plain + '.' }; return { ok: true, sec: rMul(v, opts.plain === 'minutes' ? UNIT_SEC.min : UNIT_SEC.h), form: 'plain' }; }
    return { error: '“' + t0 + '” is not a valid duration. Use H:MM (2:30), H:MM:SS, or 2h 30m. A bare number is ambiguous, so add h, m or s.' };
  }
  const cutEx = (r, p) => ratExact(r.n, r.d, p === undefined ? 8 : p);
  /* describeRat: everything a decimal/converter page shows for an exact duration r (seconds) */
  function describeRat(r, places) {
    places = clampPlaces(places); const W = ratSecBig(r), whole = Number(W), exactWhole = r.d === 1n;
    const dh = cutEx(rDiv(r, UNIT_SEC.h), 10), dm = cutEx(rDiv(r, UNIT_SEC.min), 10), ds = cutEx(r, 6);
    return { secRat: r, sec: whole, exactWholeSec: exactWhole, hms: hmsBig(W), hmsFull: hmsBig(W, true), words: wordsBig(W), decimal: ratFixed(r.n * 1n, r.d * 3600n, places, 'nearest'), decimalExact: dh.str, decimalIsExact: dh.exact, minutes: dm.str, minutesExact: dm.exact, seconds: ds.str, secondsExact: ds.exact, places };
  }
  /* round a duration to a billing increment (minutes): nearest, up, down */
  function roundIncrement(r, incMin, mode) {
    const unit = rat(BigInt(incMin) * 60n), q = rDiv(r, unit); let k = q.n / q.d; const rem = q.n % q.d;
    if (mode === 'up') { if (rem > 0n) k += 1n; } else if (mode === 'down') { /* floor */ } else if (rem * 2n >= q.d) k += 1n;
    return rMul(rat(k), unit);
  }
  const INCREMENTS = [0, 1, 5, 6, 10, 15, 30, 60];
  function solveDecimal(inp) {
    const places = clampPlaces(inp.places), dir = inp.dir === 'dec2hms' ? 'dec2hms' : 'hms2dec';
    const inc = INCREMENTS.indexOf(parseInt(inp.inc, 10)) >= 0 ? parseInt(inp.inc, 10) : 0, rmode = ['up', 'down'].indexOf(inp.rmode) >= 0 ? inp.rmode : 'nearest';
    let R, notes = [], steps = [], input;
    if (dir === 'hms2dec') {
      const parts = [['h', inp.h, 'Hours', UNIT_SEC.h], ['m', inp.m, 'Minutes', UNIT_SEC.min], ['s', inp.s, 'Seconds', UNIT_SEC.s]], vals = {}; let any = false; R = rat(0n);
      for (const p of parts) {
        const raw = String(p[1] == null ? '' : p[1]).trim(); if (!raw) { vals[p[0]] = rat(0n); continue; }
        const v = parseDec(raw); if (v.error) return fail(p[2] + ': ' + (DEC_ERR[v.error] || 'enter a number.'), p[0]);
        vals[p[0]] = v; any = true; R = rAdd(R, rMul(v, p[3]));
      }
      if (!any) return fail('Enter hours, minutes and/or seconds.', 'h', true);
      if (rCmp(vals.m, rat(60n)) >= 0) notes.push('Minutes of 60 or more are carried into hours (' + cutEx(vals.m).str + ' minutes = ' + words(ratSec(rMul(vals.m, UNIT_SEC.min))) + ').');
      if (rCmp(vals.s, rat(60n)) >= 0) notes.push('Seconds of 60 or more are carried into minutes (' + cutEx(vals.s).str + ' seconds = ' + words(ratSec(vals.s)) + ').');
      input = (cutEx(vals.h).str) + ' h ' + cutEx(vals.m).str + ' min ' + cutEx(vals.s).str + ' s';
      steps.push('H = ' + cutEx(vals.h).str + ', M = ' + cutEx(vals.m).str + ', S = ' + cutEx(vals.s).str + '.', 'Total seconds = 3600 × ' + cutEx(vals.h).str + ' + 60 × ' + cutEx(vals.m).str + ' + ' + cutEx(vals.s).str + ' = ' + cutEx(R, 6).str + '.');
    } else {
      const v = parseDec(inp.dec); if (v.error) return fail(v.empty ? 'Enter the decimal hours, such as 8.75.' : 'Decimal hours: ' + (DEC_ERR[v.error] || 'enter a number.'), 'dec', !!v.empty);
      R = rMul(v, UNIT_SEC.h); input = cutEx(v).str + ' decimal hours';
      steps.push('Decimal hours = ' + cutEx(v).str + '.', 'Total seconds = ' + cutEx(v).str + ' × 3,600 = ' + cutEx(R, 6).str + '.');
      const dm = String(inp.dec).trim().match(/^\d+\.(\d{2})$/); if (dm && +dm[1] <= 59) notes.push('Decimal hours are not minutes: ' + String(inp.dec).trim() + ' hours is ' + words(ratSec(R)) + ', not ' + String(inp.dec).trim().replace('.', ' hours ') + ' minutes.');
    }
    if (R.n > 3600n * 10n ** 12n * 1000n) return fail('That duration is too large to display.', 'h');
    const d = describeRat(R, places), HM = UNIT_SEC;
    const w = d.sec, hh = Math.floor(w / 3600), mm = Math.floor(w % 3600 / 60), ss = w % 60;
    steps.push('Clock form: ' + group(w) + ' seconds = ' + hh + ' h ' + mm + ' min ' + ss + ' s' + (d.exactWholeSec ? '' : ' (rounded to the nearest second from ' + d.seconds + ')') + ' = ' + d.hms + '.');
    steps.push('Decimal hours = H + M ÷ 60 + S ÷ 3600 = ' + d.decimalExact + (d.decimalIsExact ? '' : ' (repeating; ' + d.decimal + ' to ' + places + ' places)') + '.');
    let billed = null;
    if (inc) { const rr = roundIncrement(R, inc, rmode), bd = describeRat(rr, places); billed = { inc, mode: rmode, hms: bd.hms, decimal: bd.decimal, words: bd.words, decimalExact: bd.decimalExact, sec: bd.sec }; steps.push('Rounded ' + (rmode === 'nearest' ? 'to the nearest' : rmode === 'up' ? 'up to the next' : 'down to the previous') + ' ' + inc + '-minute increment: ' + bd.words + ' = ' + bd.decimal + ' decimal hours.'); }
    const rt = parseDuration(d.hmsFull);
    const check = (n, d2, p) => n;
    const verify = [
      ['Clock form converts back to the same decimal hours (to the second)', rt.ok && rCmp(rt.sec, rat(BigInt(d.sec))) === 0],
      ['Decimal hours × 3,600 returns the total seconds', rCmp(rMul(rDiv(R, UNIT_SEC.h), UNIT_SEC.h), R) === 0],
      ['Rounded decimal hours is within half a unit of the exact value', (() => { const x = BigInt(d.decimal.replace('.', '')), p = 10n ** BigInt(places), diff = x * R.d * 3600n - R.n * p; return (diff < 0n ? -diff : diff) * 2n <= R.d * 3600n; })()],
      ['Hours + minutes ÷ 60 + seconds ÷ 3,600 equals the decimal hours', rCmp(rAdd(rAdd(rat(BigInt(hh)), rat(BigInt(mm), 60n)), rat(BigInt(ss), 3600n)), rDiv(rat(BigInt(w)), UNIT_SEC.h)) === 0]
    ];
    return Object.assign({ ok: true, dir, input, billed, steps, verify, verifyOk: verify.every((v) => v[1]), notes, h: hh, m: mm, s: ss, sentence: input + ' = ' + d.decimal + ' decimal hours = ' + d.hms + ' (' + d.words + ').' }, d);
  }
  function solveDecimalList(text, places) {
    places = clampPlaces(places); const lines = String(text == null ? '' : text).split(/\r?\n/), rows = []; let total = rat(0n), errors = [];
    lines.forEach((ln, i) => { const s = ln.trim(); if (!s) return; const r = parseDuration(s, { plain: 'hours' }); if (!r.ok) { errors.push('Line ' + (i + 1) + ': ' + r.error); return; } total = rAdd(total, r.sec); const d = describeRat(r.sec, places); rows.push({ line: i + 1, input: s, hms: d.hms, decimal: d.decimal, sec: d.sec }); });
    if (!rows.length && !errors.length) return fail('Enter one time or decimal-hours value per line.', 'list', true);
    const td = describeRat(total, places);
    return { ok: !errors.length, errors, rows, total: td, error: errors.join(' ') };
  }

  /* ---------- Mode 05: unit converter ---------- */
  function solveConvert(inp) {
    const places = clampPlaces(inp.places), u = inp.unit;
    let R;
    if (u === 'hms') { const v = parseDuration(inp.value); if (!v.ok || v.form !== 'clock') return fail(v.empty ? 'Enter a clock duration such as 2:30 or 1:45:30.' : 'Enter a clock duration with a colon, such as 2:30 or 1:45:30 (minutes and seconds 0 to 59). ' + (v.error && /minutes must|seconds must/.test(v.error) ? v.error : ''), 'value', !!v.empty); R = v.sec; }
    else {
      if (!UNIT_SEC[u]) return fail('Choose a unit to convert from.', 'unit');
      const v = parseDec(inp.value); if (v.error) return fail(v.empty ? 'Enter a value to convert.' : (DEC_ERR[v.error] || 'Enter a number.'), 'value', !!v.empty);
      R = rMul(v, UNIT_SEC[u]);
    }
    if (R.n > 10n ** 40n * R.d) return fail('That value is too large.', 'value');
    const rows = ['wk', 'd', 'h', 'min', 's', 'ms'].map((k) => { const q = rDiv(R, UNIT_SEC[k]), e = cutEx(q, Math.max(places, 6)); return { key: k, name: UNIT_NAME[k], value: ratFixed(q.n, q.d, places, 'nearest'), exact: e.str, isExact: e.exact }; });
    const d = describeRat(R, places);
    const srcName = u === 'hms' ? 'H:MM:SS' : UNIT_NAME[u];
    const verify = [
      ['Converting the seconds figure back reproduces the input', rCmp(rMul(rDiv(R, UNIT_SEC.s), UNIT_SEC.s), R) === 0],
      ['Hours × 60 = minutes and minutes × 60 = seconds', rCmp(rMul(rDiv(R, UNIT_SEC.h), rat(60n)), rDiv(R, UNIT_SEC.min)) === 0 && rCmp(rMul(rDiv(R, UNIT_SEC.min), rat(60n)), R) === 0],
      ['Days × 24 = hours', rCmp(rMul(rDiv(R, UNIT_SEC.d), rat(24n)), rDiv(R, UNIT_SEC.h)) === 0],
      ['Weeks × 7 = days', rCmp(rMul(rDiv(R, UNIT_SEC.wk), rat(7n)), rDiv(R, UNIT_SEC.d)) === 0],
      ['Clock form and exact value agree (to the nearest second)', (() => { const W = ratSecBig(R), df = (R.n - W * R.d) * 2n; return (df < 0n ? -df : df) <= R.d; })()]
    ];
    const steps = ['Input: ' + String(inp.value).trim() + ' ' + srcName + ' = ' + cutEx(R, 6).str + ' seconds (the common internal unit).'].concat(rows.filter((r) => r.key !== 's').map((r) => r.name[0].toUpperCase() + r.name.slice(1) + ' = seconds ÷ ' + group(cutEx(UNIT_SEC[r.key], 6).str === '0.001' ? '0.001' : cutEx(UNIT_SEC[r.key]).str) + ' = ' + r.value + (r.isExact ? '' : ' (rounded)')));
    return Object.assign({ ok: true, unit: u, srcName, rows, steps, verify, verifyOk: verify.every((v) => v[1]), sentence: String(inp.value).trim() + ' ' + srcName + ' = ' + d.decimal + ' hours = ' + d.minutes + ' minutes = ' + d.seconds + ' seconds.' }, d);
  }

  /* ---------- Mode 06: multiple durations ---------- */
  function solveMulti(inp) {
    const places = clampPlaces(inp.places), fmt = inp.fmt === '24' ? '24' : '12', out = [], errors = []; let total = rat(0n), n = 0;
    (inp.rows || []).forEach((row, i) => {
      const label = String(row.label || '').trim() || 'Row ' + (i + 1), blank = row.type === 'span' ? !String(row.start || '').trim() && !String(row.end || '').trim() : !String(row.dur || '').trim();
      if (blank) { out.push({ i, label, blank: true }); return; }
      let r;
      if (row.type === 'span') {
        const noSuffix = (x) => fmt === '12' && !/[ap]\.?\s*m\.?\s*$/i.test(String(x).trim());
        if (noSuffix(row.start) && String(row.start).trim()) { const e = label + ': add AM or PM to the start time (for example 9:30 PM), or switch to 24-hour format.'; out.push({ i, label, error: e }); errors.push(e); return; }
        if (noSuffix(row.end) && String(row.end).trim()) { const e = label + ': add AM or PM to the end time (for example 6:15 AM), or switch to 24-hour format.'; out.push({ i, label, error: e }); errors.push(e); return; }
        const a = parseClock(row.start, fmt, row.sAp, label + ' start'), b = parseClock(row.end, fmt, row.eAp, label + ' end');
        if (!a.ok) { out.push({ i, label, error: a.error }); errors.push(a.error); return; } if (!b.ok) { out.push({ i, label, error: b.error }); errors.push(b.error); return; }
        const days = row.next ? 1 : 0, raw = days * SD + b.sec - a.sec;
        if (raw < 0) { const e = label + ': end ' + fmtClock(b.sec, fmt) + ' is before start ' + fmtClock(a.sec, fmt) + '. Tick “ends next day” if it crosses midnight.'; out.push({ i, label, error: e }); errors.push(e); return; }
        r = { sec: rat(BigInt(raw)), detail: fmtClock(a.sec, fmt) + ' → ' + fmtClock(b.sec, fmt) + (days ? ' (next day)' : '') };
      } else {
        const p = parseDuration(row.dur); if (!p.ok) { const e = label + ': ' + p.error; out.push({ i, label, error: e }); errors.push(e); return; }
        r = { sec: p.sec, detail: String(row.dur).trim() };
      }
      total = rAdd(total, r.sec); n++; const d = describeRat(r.sec, places);
      out.push({ i, label, detail: r.detail, sec: r.sec, secNum: d.sec, hms: d.hms, decimal: d.decimal, words: d.words });
    });
    if (!n && !errors.length) return fail('Add at least one duration. Enter times such as 2:30, 3:45 or 1h 15m.', 'rows', true);
    const valid = out.filter((r) => r.sec), td = describeRat(total, places);
    let longest = null, shortest = null; valid.forEach((r) => { if (!longest || rCmp(r.sec, longest.sec) > 0) longest = r; if (!shortest || rCmp(r.sec, shortest.sec) < 0) shortest = r; });
    const avg = n ? describeRat(rDiv(total, rat(BigInt(n))), places) : null;
    const sumCheck = valid.reduce((x, r) => rAdd(x, r.sec), rat(0n));
    const verify = [['Sum of the row durations equals the combined total', rCmp(sumCheck, total) === 0], ['Total seconds ÷ 3,600 matches the decimal hours (within rounding)', rCmp(rDiv(total, UNIT_SEC.h), rat(0n)) >= 0 && decWithin2(td.decimal, places, total)], ['Total shown as H:MM:SS converts back to the same seconds (to the second)', (() => { const q = parseDuration(td.hmsFull); return q.ok && rCmp(q.sec, rat(BigInt(td.sec))) === 0; })()]];
    return { ok: !errors.length, partial: errors.length > 0 && n > 0, errors, error: errors.join(' '), rows: out, count: n, total: td, average: avg, longest: longest && { label: longest.label, hms: longest.hms }, shortest: shortest && { label: shortest.label, hms: shortest.hms }, verify, verifyOk: verify.every((v) => v[1]), sentence: n + ' duration' + (n === 1 ? '' : 's') + ' combined: ' + td.words + ' (' + td.hms + ', ' + td.decimal + ' decimal hours).' };
  }
  const decWithin2 = (dec, places, R) => { const x = BigInt(dec.replace('.', '')), p = 10n ** BigInt(places), diff = x * R.d * 3600n - R.n * p; return (diff < 0n ? -diff : diff) * 2n <= R.d * 3600n; };

  return { SD, SH, MAX_DAYS_AFTER, TZ_LIST, TZ_MIN_YEAR, TZ_MAX_YEAR, INCREMENTS, UNIT_NAME, group, plural, pad, hms, words, decHours, ratFixed, ratExact, parseDec, parseClock, fmtClock, parseDate, fmtDate, longDate, weekdayName, daysFromCivil, civilFromDays, validTz, tzOffset, offStr, localToEpoch, splitDays, windowOverlap, parseDuration, describeRat, roundIncrement, solveTimes, solveDates, solveOvernight, solveDecimal, solveDecimalList, solveConvert, solveMulti, describe };
});
