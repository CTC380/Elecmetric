/* Elecmetric Time Zone Engine v1.4 (Time Zone Calculator, Modes 01 to 06: Converter, World Clock support, Meeting Planner, Time Difference, UTC Converter, Daylight Saving).
   Calculation flow: source local date and time -> source IANA zone -> UTC instant -> destination IANA zone -> local date, time and offset.
   Every zone is a geographical IANA identifier (Asia/Kolkata, Europe/London ...). No offset is ever hard-coded:
   the UTC offset for a given instant comes from the IANA Time Zone Database built into the JavaScript engine (Intl.DateTimeFormat).
   An instant is a whole number of seconds since 1970-01-01T00:00:00Z. Supported years: 1900 to 2100. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ElecTZ = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  var MIN_Y = 1900, MAX_Y = 2100, DAY = 86400;
  var MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var WN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  /* Starter city library. [city, country, IANA identifier, search aliases] */
  var CITY_ROWS = [
    ['New Delhi', 'India', 'Asia/Kolkata', 'delhi india ist kolkata calcutta'],
    ['Mumbai', 'India', 'Asia/Kolkata', 'bombay'], ['Kolkata', 'India', 'Asia/Kolkata', 'calcutta'],
    ['Chennai', 'India', 'Asia/Kolkata', 'madras'], ['Bengaluru', 'India', 'Asia/Kolkata', 'bangalore'],
    ['Hyderabad', 'India', 'Asia/Kolkata', ''], ['Faridabad', 'India', 'Asia/Kolkata', ''],
    ['Kathmandu', 'Nepal', 'Asia/Kathmandu', 'nepal'], ['Colombo', 'Sri Lanka', 'Asia/Colombo', ''],
    ['Dhaka', 'Bangladesh', 'Asia/Dhaka', ''], ['Karachi', 'Pakistan', 'Asia/Karachi', ''], ['Islamabad', 'Pakistan', 'Asia/Karachi', ''],
    ['Kabul', 'Afghanistan', 'Asia/Kabul', ''], ['Tashkent', 'Uzbekistan', 'Asia/Tashkent', ''],
    ['Dubai', 'UAE', 'Asia/Dubai', 'uae emirates'], ['Abu Dhabi', 'UAE', 'Asia/Dubai', 'uae emirates'],
    ['Doha', 'Qatar', 'Asia/Qatar', ''], ['Riyadh', 'Saudi Arabia', 'Asia/Riyadh', ''], ['Kuwait City', 'Kuwait', 'Asia/Kuwait', ''],
    ['Muscat', 'Oman', 'Asia/Muscat', ''], ['Baghdad', 'Iraq', 'Asia/Baghdad', ''], ['Tehran', 'Iran', 'Asia/Tehran', ''],
    ['Tel Aviv', 'Israel', 'Asia/Jerusalem', 'jerusalem'], ['Istanbul', 'Turkey', 'Europe/Istanbul', 'turkiye'],
    ['Singapore', 'Singapore', 'Asia/Singapore', 'sgt'], ['Kuala Lumpur', 'Malaysia', 'Asia/Kuala_Lumpur', ''],
    ['Bangkok', 'Thailand', 'Asia/Bangkok', ''], ['Jakarta', 'Indonesia', 'Asia/Jakarta', ''], ['Manila', 'Philippines', 'Asia/Manila', ''],
    ['Ho Chi Minh City', 'Vietnam', 'Asia/Ho_Chi_Minh', 'saigon'], ['Hanoi', 'Vietnam', 'Asia/Bangkok', ''],
    ['Hong Kong', 'China', 'Asia/Hong_Kong', ''], ['Shanghai', 'China', 'Asia/Shanghai', ''], ['Beijing', 'China', 'Asia/Shanghai', ''],
    ['Taipei', 'Taiwan', 'Asia/Taipei', ''], ['Seoul', 'South Korea', 'Asia/Seoul', 'korea'], ['Tokyo', 'Japan', 'Asia/Tokyo', 'jst'],
    ['Sydney', 'Australia', 'Australia/Sydney', 'aest aedt'], ['Melbourne', 'Australia', 'Australia/Melbourne', ''],
    ['Brisbane', 'Australia', 'Australia/Brisbane', ''], ['Adelaide', 'Australia', 'Australia/Adelaide', ''],
    ['Darwin', 'Australia', 'Australia/Darwin', ''], ['Perth', 'Australia', 'Australia/Perth', ''],
    ['Auckland', 'New Zealand', 'Pacific/Auckland', 'nzst nzdt'], ['Fiji', 'Fiji', 'Pacific/Fiji', 'suva'],
    ['Honolulu', 'USA', 'Pacific/Honolulu', 'hawaii'], ['Kiritimati', 'Kiribati', 'Pacific/Kiritimati', 'christmas island'],
    ['London', 'UK', 'Europe/London', 'united kingdom england britain gmt bst'], ['Dublin', 'Ireland', 'Europe/Dublin', ''],
    ['Lisbon', 'Portugal', 'Europe/Lisbon', ''], ['Madrid', 'Spain', 'Europe/Madrid', ''], ['Paris', 'France', 'Europe/Paris', 'cet cest'],
    ['Brussels', 'Belgium', 'Europe/Brussels', ''], ['Amsterdam', 'Netherlands', 'Europe/Amsterdam', ''], ['Berlin', 'Germany', 'Europe/Berlin', ''],
    ['Frankfurt', 'Germany', 'Europe/Berlin', ''], ['Zurich', 'Switzerland', 'Europe/Zurich', ''], ['Vienna', 'Austria', 'Europe/Vienna', ''],
    ['Rome', 'Italy', 'Europe/Rome', ''], ['Stockholm', 'Sweden', 'Europe/Stockholm', ''], ['Oslo', 'Norway', 'Europe/Oslo', ''],
    ['Copenhagen', 'Denmark', 'Europe/Copenhagen', ''], ['Helsinki', 'Finland', 'Europe/Helsinki', ''], ['Warsaw', 'Poland', 'Europe/Warsaw', ''],
    ['Prague', 'Czechia', 'Europe/Prague', ''], ['Budapest', 'Hungary', 'Europe/Budapest', ''], ['Athens', 'Greece', 'Europe/Athens', ''],
    ['Bucharest', 'Romania', 'Europe/Bucharest', ''], ['Kyiv', 'Ukraine', 'Europe/Kyiv', 'kiev'], ['Moscow', 'Russia', 'Europe/Moscow', 'msk'],
    ['Reykjavik', 'Iceland', 'Atlantic/Reykjavik', ''],
    ['Cairo', 'Egypt', 'Africa/Cairo', ''], ['Lagos', 'Nigeria', 'Africa/Lagos', ''], ['Nairobi', 'Kenya', 'Africa/Nairobi', ''],
    ['Johannesburg', 'South Africa', 'Africa/Johannesburg', 'cape town pretoria'], ['Casablanca', 'Morocco', 'Africa/Casablanca', ''],
    ['Accra', 'Ghana', 'Africa/Accra', ''], ['Addis Ababa', 'Ethiopia', 'Africa/Addis_Ababa', ''],
    ['New York', 'USA', 'America/New_York', 'nyc est edt eastern'], ['Washington DC', 'USA', 'America/New_York', 'dc'],
    ['Boston', 'USA', 'America/New_York', ''], ['Atlanta', 'USA', 'America/New_York', ''], ['Miami', 'USA', 'America/New_York', ''],
    ['Toronto', 'Canada', 'America/Toronto', ''], ['Chicago', 'USA', 'America/Chicago', 'cst cdt central'], ['Houston', 'USA', 'America/Chicago', ''],
    ['Dallas', 'USA', 'America/Chicago', ''], ['Mexico City', 'Mexico', 'America/Mexico_City', ''],
    ['Denver', 'USA', 'America/Denver', 'mst mdt mountain'], ['Phoenix', 'USA', 'America/Phoenix', 'arizona'],
    ['Los Angeles', 'USA', 'America/Los_Angeles', 'la pst pdt pacific'], ['San Francisco', 'USA', 'America/Los_Angeles', ''],
    ['Seattle', 'USA', 'America/Los_Angeles', ''], ['Vancouver', 'Canada', 'America/Vancouver', ''],
    ['Anchorage', 'USA', 'America/Anchorage', 'alaska'], ['Halifax', 'Canada', 'America/Halifax', ''],
    ['St. John\u2019s', 'Canada', 'America/St_Johns', 'newfoundland st johns'],
    ['Bogota', 'Colombia', 'America/Bogota', ''], ['Lima', 'Peru', 'America/Lima', ''], ['Santiago', 'Chile', 'America/Santiago', ''],
    ['Buenos Aires', 'Argentina', 'America/Argentina/Buenos_Aires', ''], ['S\u00e3o Paulo', 'Brazil', 'America/Sao_Paulo', 'sao paulo'],
    ['UTC', 'Coordinated Universal Time', 'UTC', 'utc gmt zulu z']
  ];

  /* Common abbreviations [standard, daylight]. Where a zone is missing the offset is shown instead, because many
     abbreviations are ambiguous (IST is India, Ireland and Israel). */
  var ABBR = {
    'Asia/Kolkata': ['IST'], 'Asia/Calcutta': ['IST'], 'Asia/Kathmandu': ['NPT'], 'Asia/Karachi': ['PKT'], 'Asia/Dubai': ['GST'],
    'Asia/Singapore': ['SGT'], 'Asia/Kuala_Lumpur': ['MYT'], 'Asia/Bangkok': ['ICT'], 'Asia/Jakarta': ['WIB'], 'Asia/Manila': ['PHT'],
    'Asia/Hong_Kong': ['HKT'], 'Asia/Shanghai': ['CST'], 'Asia/Taipei': ['CST'], 'Asia/Tokyo': ['JST'], 'Asia/Seoul': ['KST'],
    'Asia/Jerusalem': ['IST', 'IDT'], 'Asia/Tehran': ['IRST'], 'Asia/Riyadh': ['AST'], 'Asia/Qatar': ['AST'], 'Asia/Kuwait': ['AST'],
    'Europe/London': ['GMT', 'BST'], 'Europe/Dublin': ['GMT', 'IST'], 'Europe/Lisbon': ['WET', 'WEST'],
    'Europe/Paris': ['CET', 'CEST'], 'Europe/Berlin': ['CET', 'CEST'], 'Europe/Madrid': ['CET', 'CEST'], 'Europe/Rome': ['CET', 'CEST'],
    'Europe/Amsterdam': ['CET', 'CEST'], 'Europe/Brussels': ['CET', 'CEST'], 'Europe/Vienna': ['CET', 'CEST'], 'Europe/Zurich': ['CET', 'CEST'],
    'Europe/Stockholm': ['CET', 'CEST'], 'Europe/Oslo': ['CET', 'CEST'], 'Europe/Copenhagen': ['CET', 'CEST'], 'Europe/Prague': ['CET', 'CEST'],
    'Europe/Warsaw': ['CET', 'CEST'], 'Europe/Budapest': ['CET', 'CEST'],
    'Europe/Athens': ['EET', 'EEST'], 'Europe/Helsinki': ['EET', 'EEST'], 'Europe/Bucharest': ['EET', 'EEST'], 'Europe/Kyiv': ['EET', 'EEST'],
    'Africa/Cairo': ['EET', 'EEST'], 'Europe/Moscow': ['MSK'], 'Europe/Istanbul': ['TRT'],
    'Africa/Johannesburg': ['SAST'], 'Africa/Lagos': ['WAT'], 'Africa/Nairobi': ['EAT'], 'Africa/Addis_Ababa': ['EAT'],
    'America/New_York': ['EST', 'EDT'], 'America/Toronto': ['EST', 'EDT'], 'America/Detroit': ['EST', 'EDT'],
    'America/Chicago': ['CST', 'CDT'], 'America/Mexico_City': ['CST'], 'America/Denver': ['MST', 'MDT'], 'America/Phoenix': ['MST'],
    'America/Los_Angeles': ['PST', 'PDT'], 'America/Vancouver': ['PST', 'PDT'], 'America/Anchorage': ['AKST', 'AKDT'],
    'Pacific/Honolulu': ['HST'], 'America/Halifax': ['AST', 'ADT'], 'America/St_Johns': ['NST', 'NDT'],
    'America/Sao_Paulo': ['BRT'], 'America/Argentina/Buenos_Aires': ['ART'],
    'Australia/Sydney': ['AEST', 'AEDT'], 'Australia/Melbourne': ['AEST', 'AEDT'], 'Australia/Brisbane': ['AEST'],
    'Australia/Adelaide': ['ACST', 'ACDT'], 'Australia/Darwin': ['ACST'], 'Australia/Perth': ['AWST'],
    'Pacific/Auckland': ['NZST', 'NZDT'], 'Pacific/Kiritimati': ['LINT'], 'UTC': ['UTC'], 'Etc/UTC': ['UTC'], 'Atlantic/Reykjavik': ['GMT']
  };

  var CITIES = CITY_ROWS.map(function (r) {
    return { city: r[0], country: r[1], zone: r[2], label: r[0] + ', ' + r[1], alias: r[3] };
  });

  /* ---------- low-level time arithmetic ---------- */
  function pad(n, w) { var s = String(Math.abs(n)); while (s.length < (w || 2)) s = '0' + s; return s; }
  function isInt(n) { return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
  function fieldsToSec(y, mo, d, h, mi, s) { return Date.UTC(y, mo - 1, d, h, mi, s) / 1000; }
  function secToFields(sec) {
    var dt = new Date(sec * 1000);
    return { y: dt.getUTCFullYear(), mo: dt.getUTCMonth() + 1, d: dt.getUTCDate(), h: dt.getUTCHours(), mi: dt.getUTCMinutes(), s: dt.getUTCSeconds(), wd: dt.getUTCDay() };
  }
  function validateFields(y, mo, d, h, mi, s) {
    if (!isInt(y) || !isInt(mo) || !isInt(d) || !isInt(h) || !isInt(mi) || !isInt(s)) return 'Enter the date and time as whole numbers.';
    if (y < MIN_Y || y > MAX_Y) return 'The year must be between ' + MIN_Y + ' and ' + MAX_Y + '.';
    if (mo < 1 || mo > 12) return 'The month must be between 1 and 12.';
    if (d < 1 || d > 31) return 'The day must be between 1 and 31.';
    var back = secToFields(fieldsToSec(y, mo, d, 0, 0, 0));
    if (back.d !== d) return d + ' ' + MN[mo - 1] + ' ' + y + ' does not exist.';
    if (h < 0 || h > 23) return 'The hour must be between 0 and 23.';
    if (mi < 0 || mi > 59) return 'The minutes must be between 0 and 59.';
    if (s < 0 || s > 59) return 'The seconds must be between 0 and 59.';
    return null;
  }

  /* ---------- zone handling ---------- */
  var fmtCache = {};
  function getFmt(zone) {
    return fmtCache[zone] || (fmtCache[zone] = new Intl.DateTimeFormat('en-US', {
      timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'
    }));
  }
  var zoneList = null;
  function allZones() {
    if (!zoneList) {
      try { zoneList = Intl.supportedValuesOf('timeZone').slice(); } catch (e) { zoneList = []; }
      if (zoneList.indexOf('UTC') < 0) zoneList.push('UTC');
    }
    return zoneList;
  }
  function zoneWorks(z) { try { getFmt(z).format(0); return true; } catch (e) { return false; } }

  /* UTC offset in seconds (local minus UTC) in force at the instant t (whole seconds since the epoch). */
  function offsetSec(zone, t) {
    var p = getFmt(zone).formatToParts(new Date(t * 1000)), o = {}, i;
    for (i = 0; i < p.length; i++) if (p[i].type !== 'literal') o[p[i].type] = p[i].value;
    var h = +o.hour; if (h === 24) h = 0;
    return fieldsToSec(+o.year, +o.month, +o.day, h, +o.minute, +o.second) - t;
  }

  /* Turn what the person typed into a zone. Accepts "New Delhi, India", "New Delhi", "Delhi", "IST" style aliases that are unique,
     or an IANA name such as Asia/Kolkata. Unknown input is an error, never a guess. */
  function resolveZone(input) {
    var q = String(input == null ? '' : input).trim();
    if (!q) return { ok: false, error: 'Choose a city or a time zone.' };
    var lq = q.toLowerCase().replace(/[\u2018\u2019]/g, "'"), i, hits = [];
    for (i = 0; i < CITIES.length; i++) {
      var c = CITIES[i], lab = c.label.toLowerCase().replace(/[\u2018\u2019]/g, "'"), cn = c.city.toLowerCase().replace(/[\u2018\u2019]/g, "'");
      if (lab === lq || cn === lq) return { ok: true, zone: c.zone, label: c.city, full: c.label, city: c };
    }
    if (/^[A-Za-z][A-Za-z0-9_+\-]*(\/[A-Za-z0-9_+\-]+)*$/.test(q) && (/\//.test(q) || /^(utc|gmt)$/i.test(q))) {
      var list = CITIES.map(function (c) { return c.zone; }).concat(allZones()), z;
      for (i = 0; i < list.length; i++) if (list[i].toLowerCase() === lq) { z = list[i]; break; }
      /* the engine accepts every identifier Intl knows, including legacy links such as Asia/Kolkata that supportedValuesOf lists as Asia/Calcutta */
      if (!z && zoneWorks(q)) z = q.replace(/(^|[\/_\-])([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
      if (z && zoneWorks(z)) return { ok: true, zone: z, label: z.split('/').pop().replace(/_/g, ' '), full: z, city: null };
    }
    for (i = 0; i < CITIES.length; i++) {
      var c2 = CITIES[i];
      if (c2.city.toLowerCase().indexOf(lq) === 0 || (' ' + c2.alias + ' ').indexOf(' ' + lq + ' ') >= 0) hits.push(c2);
    }
    if (hits.length === 1) return { ok: true, zone: hits[0].zone, label: hits[0].city, full: hits[0].label, city: hits[0] };
    if (hits.length > 1) {
      var zs = {}; hits.forEach(function (h) { zs[h.zone] = 1; });
      if (Object.keys(zs).length === 1) return { ok: true, zone: hits[0].zone, label: hits[0].city, full: hits[0].label, city: hits[0] };
      return { ok: false, error: 'Several locations match "' + q + '". Choose one from the list.' };
    }
    return { ok: false, error: '"' + q + '" is not a known city or time zone. Pick a city from the list or type an IANA name such as Asia/Kolkata.' };
  }

  /* ---------- offsets, daylight saving, abbreviations ---------- */
  function fmtOffset(sec, short) {
    var sign = sec < 0 ? '\u2212' : '+', a = Math.abs(sec), h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60), s = a % 60;
    if (short) return 'UTC' + sign + h + (m || s ? ':' + pad(m) : '') + (s ? ':' + pad(s) : '');
    return 'UTC' + sign + pad(h) + ':' + pad(m) + (s ? ':' + pad(s) : '');
  }
  /* Seasonal daylight saving for the year containing t: the offset on 1 Jan equals the offset on 31 Dec but differs in July.
     The standard offset is then the smaller of the two. Returns null when the zone has no seasonal change that year. */
  function seasonalStd(zone, t) {
    var y = secToFields(t).y, jan = offsetSec(zone, fieldsToSec(y, 1, 1, 12, 0, 0)), jul = offsetSec(zone, fieldsToSec(y, 7, 1, 12, 0, 0)), dec = offsetSec(zone, fieldsToSec(y, 12, 31, 12, 0, 0));
    if (jan === dec && jul !== jan) return Math.min(jan, jul);
    return null;
  }
  function dstState(zone, t, off) {
    var std = seasonalStd(zone, t);
    if (std === null) return 'none';
    return off > std ? 'dst' : (off < std ? 'reduced' : 'std');
  }
  function abbrFor(zone, state) {
    var a = ABBR[zone];
    if (!a) return null;
    return state === 'dst' && a[1] ? a[1] : a[0];
  }
  var DST_TEXT = { dst: 'Daylight saving time in effect', std: 'Standard time (daylight saving not in effect)', none: 'No daylight saving change in this year', reduced: 'Offset below the usual standard offset' };

  function describe(zone, t) {
    var off = offsetSec(zone, t), st = dstState(zone, t, off), f = secToFields(t + off);
    return {
      zone: zone, t: t, offSec: off, offset: fmtOffset(off), offsetShort: fmtOffset(off, true), local: f,
      dst: st, dstText: DST_TEXT[st], abbr: abbrFor(zone, st)
    };
  }

  /* ---------- nearest clock changes ---------- */
  function scan(zone, t, dir, days) {
    var prevT = t, prevO = offsetSec(zone, t), i, cur, o, lo, hi, a, mid;
    for (i = 1; i <= days; i++) {
      cur = t + dir * DAY * i; o = offsetSec(zone, cur);
      if (o !== prevO) {
        if (dir > 0) { lo = prevT; hi = cur; a = prevO; } else { lo = cur; hi = prevT; a = o; }
        while (hi - lo > 1) { mid = Math.floor((lo + hi) / 2); if (offsetSec(zone, mid) === a) lo = mid; else hi = mid; }
        var before = a, after = offsetSec(zone, hi);
        return { t: hi, before: before, after: after, beforeLocal: secToFields(hi - 1 + before), afterLocal: secToFields(hi + after),
          beforeAbbr: abbrFor(zone, dstState(zone, hi - 1, before)), afterAbbr: abbrFor(zone, dstState(zone, hi, after)) };
      }
      prevT = cur; prevO = o;
    }
    return null;
  }
  /* The next clock change after t and the most recent one at or before t, searched up to 400 days each way. */
  function transitions(zone, t) { return { next: scan(zone, t, 1, 400), prev: scan(zone, t, -1, 400) }; }

  /* ---------- local time -> UTC instant, with skipped and repeated times ---------- */
  /* policy: 'strict' (report the problem), 'early' (earlier instant) or 'late' (later instant).
     Repeated local time: early = first occurrence, late = second occurrence.
     Skipped local time: early = use the offset after the change (clock reads earlier), late = use the offset before it (clock moves forward). */
  function resolveLocal(zone, y, mo, d, h, mi, s, policy) {
    var naive = fieldsToSec(y, mo, d, h, mi, s), o1 = offsetSec(zone, naive - DAY), o2 = offsetSec(zone, naive + DAY), seen = {}, cands = [];
    [o1, o2].forEach(function (o) {
      var u = naive - o;
      if (!seen[u] && offsetSec(zone, u) === o) { seen[u] = 1; cands.push(u); }
    });
    cands.sort(function (a, b) { return a - b; });
    if (cands.length === 1) return { status: 'ok', utcSec: cands[0] };
    if (cands.length === 2) {
      var alt = [{ key: 'early', utcSec: cands[0], note: 'first occurrence' }, { key: 'late', utcSec: cands[1], note: 'second occurrence' }];
      if (policy === 'early') return { status: 'ok', utcSec: cands[0], repeated: true, chosen: 'early', alternatives: alt };
      if (policy === 'late') return { status: 'ok', utcSec: cands[1], repeated: true, chosen: 'late', alternatives: alt };
      return { status: 'ambiguous', alternatives: alt };
    }
    /* skipped time: o1 is the offset before the change, o2 the offset after it */
    var gap = o2 - o1, uEarly = naive - o2, uLate = naive - o1;
    var alt2 = [
      { key: 'early', utcSec: uEarly, note: 'move back by ' + gap / 60 + ' minutes, before the skipped time' },
      { key: 'late', utcSec: uLate, note: 'move forward by ' + gap / 60 + ' minutes, after the skipped time' }
    ];
    if (policy === 'early') return { status: 'ok', utcSec: uEarly, skipped: true, chosen: 'early', gapSec: gap, alternatives: alt2 };
    if (policy === 'late') return { status: 'ok', utcSec: uLate, skipped: true, chosen: 'late', gapSec: gap, alternatives: alt2 };
    return { status: 'gap', gapSec: gap, alternatives: alt2 };
  }

  /* ---------- formatting ---------- */
  function fmtDate(f) { return f.d + ' ' + MN[f.mo - 1] + ' ' + f.y; }
  function fmtDateLong(f) { return WN[f.wd] + ' ' + fmtDate(f); }
  function fmtTime(f, hour12, showSec) {
    var sec = showSec ? ':' + pad(f.s) : '';
    if (!hour12) return pad(f.h) + ':' + pad(f.mi) + sec;
    var h = f.h % 12; if (h === 0) h = 12;
    return pad(h) + ':' + pad(f.mi) + sec + ' ' + (f.h < 12 ? 'AM' : 'PM');
  }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function fmtDuration(sec) {
    var a = Math.abs(sec), h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60), s = a % 60, p = [];
    if (a === 0) return '0 minutes';
    if (h) p.push(plural(h, 'hour'));
    if (m) p.push(plural(m, 'minute'));
    if (s) p.push(plural(s, 'second'));
    return p.join(' ');
  }
  function dayNumber(f) { return Math.floor(fieldsToSec(f.y, f.mo, f.d, 0, 0, 0) / DAY); }
  function dayText(shift) {
    if (shift === 0) return 'Same calendar day';
    if (shift === 1) return 'Next calendar day (+1)';
    if (shift === -1) return 'Previous calendar day (\u22121)';
    return (shift > 0 ? '+' : '\u2212') + Math.abs(shift) + ' calendar days';
  }
  /* "Time Y is [n] ahead of / behind X" in plain words. diff = destination offset minus source offset. */
  function diffSentence(destLabel, srcLabel, diff) {
    if (diff === 0) return destLabel + ' has the same clock time as ' + srcLabel + ' on this date.';
    return destLabel + ' is ' + fmtDuration(diff) + (diff > 0 ? ' ahead of ' : ' behind ') + srcLabel + ' on this date.';
  }
  function fmtTransition(tr) {
    var d = tr.after - tr.before, a = Math.abs(d);
    return fmtDateLong(secToFields(tr.t + tr.after)) + ': local clocks go from ' + fmtTime(secToFields(tr.t + tr.before), false, false) + (tr.beforeAbbr ? ' ' + tr.beforeAbbr : '') + ' (' + fmtOffset(tr.before, true) + ') to ' +
      fmtTime(tr.afterLocal, false, false) + (tr.afterAbbr ? ' ' + tr.afterAbbr : '') + ' (' + fmtOffset(tr.after, true) + '), ' + (d > 0 ? 'forward ' : 'back ') + fmtDuration(a) + '.';
  }

  /* ---------- time of day text ---------- */
  function parseTime(str) {
    var s = String(str == null ? '' : str).trim().toLowerCase().replace(/\./g, ':');
    var m = /^(\d{1,2})(?::(\d{2}))?(?::(\d{2}))?\s*(am|pm|a|p)?$/.exec(s);
    if (!m) return { error: 'Enter the time like 15:03, 15:03:09 or 3:03 PM.' };
    var h = +m[1], mi = m[2] ? +m[2] : 0, sec = m[3] ? +m[3] : 0, ap = m[4];
    if (ap) {
      if (h < 1 || h > 12) return { error: 'With AM or PM the hour must be 1 to 12.' };
      if (ap.charAt(0) === 'p' && h < 12) h += 12;
      if (ap.charAt(0) === 'a' && h === 12) h = 0;
    } else if (!m[2] && s.length <= 2) {
      return { error: 'Enter the time like 15:03, 15:03:09 or 3:03 PM.' };
    }
    if (h > 23) return { error: 'The hour must be between 0 and 23.' };
    if (mi > 59) return { error: 'The minutes must be between 0 and 59.' };
    if (sec > 59) return { error: 'The seconds must be between 0 and 59.' };
    return { h: h, mi: mi, s: sec, hasSeconds: !!m[3] };
  }

  /* ---------- the converter ---------- */
  function side(label, zone, t) {
    var d = describe(zone, t);
    d.label = label;
    return d;
  }
  /* o: { y, mo, d, h, mi, s, from: 'text', to: ['text', ...], policy: 'strict'|'early'|'late', nowSec } */
  function convert(o) {
    var err = validateFields(o.y, o.mo, o.d, o.h, o.mi, o.s);
    if (err) return { ok: false, error: err, field: 'datetime' };
    var src = resolveZone(o.from);
    if (!src.ok) return { ok: false, error: src.error, field: 'from' };
    var dests = [], i;
    var toList = (o.to || []);
    if (!toList.length) return { ok: false, error: 'Choose a destination.', field: 'to', index: 0 };
    for (i = 0; i < toList.length; i++) {
      var r = resolveZone(toList[i]);
      if (!r.ok) return { ok: false, error: r.error, field: 'to', index: i };
      dests.push(r);
    }
    var res = resolveLocal(src.zone, o.y, o.mo, o.d, o.h, o.mi, o.s, o.policy || 'strict');
    var out = { ok: true, status: res.status, policy: o.policy || 'strict', source: src, warnings: [] };
    function build(utcSec) {
      var s = side(src.label, src.zone, utcSec), list = dests.map(function (dz) {
        var d = side(dz.label, dz.zone, utcSec), diff = d.offSec - s.offSec, shift = dayNumber(d.local) - dayNumber(s.local);
        d.full = dz.full; d.diffSec = diff; d.diffText = fmtDuration(diff); d.sentence = diffSentence(dz.label, src.label, diff);
        d.dayShift = shift; d.dayText = dayText(shift);
        return d;
      });
      var u = secToFields(utcSec);
      return { utcSec: utcSec, utc: u, source: s, dests: list };
    }
    if (res.status === 'ok') {
      var b = build(res.utcSec);
      out.utcSec = b.utcSec; out.utc = b.utc; out.sourceInfo = b.source; out.dests = b.dests;
      if (res.repeated) out.warnings.push({ code: 'repeated', text: 'The time you entered happens twice in ' + src.label + ' on this date because clocks go back. The ' + (res.chosen === 'early' ? 'first' : 'second') + ' occurrence was used.' });
      if (res.skipped) out.warnings.push({ code: 'skipped', text: 'The time you entered does not exist in ' + src.label + ' on this date because clocks go forward by ' + fmtDuration(res.gapSec) + '. The conversion ' + (res.chosen === 'late' ? 'moved it forward past the skipped time.' : 'moved it back before the skipped time.') });
      out.alternatives = res.alternatives || null;
    } else {
      out.gapSec = res.gapSec || 0;
      out.alternatives = res.alternatives.map(function (a) { var bb = build(a.utcSec); return { key: a.key, note: a.note, utcSec: bb.utcSec, utc: bb.utc, sourceInfo: bb.source, dests: bb.dests }; });
      out.warnings.push(res.status === 'ambiguous'
        ? { code: 'ambiguous', text: 'This local time happens twice in ' + src.label + ' on this date because clocks go back. It could be either of two different moments. Choose which one you mean.' }
        : { code: 'gap', text: 'This local time does not exist in ' + src.label + ' on this date because clocks go forward by ' + fmtDuration(res.gapSec) + '. Choose a valid time or how to adjust it.' });
    }
    var ref = out.utcSec != null ? out.utcSec : out.alternatives[0].utcSec, now = o.nowSec != null ? o.nowSec : Math.floor(Date.now() / 1000);
    if (ref > now + 366 * DAY) out.warnings.push({ code: 'future', text: 'This date is more than a year ahead. The result uses the time-zone rules published today, and governments can change time zones or daylight saving with little notice.' });
    if (secToFields(ref).y < 1970) out.warnings.push({ code: 'past', text: 'Before 1970 the time-zone database is less complete, so offsets for older dates can differ from what was used locally at the time.' });
    return out;
  }

  /* ---------- text report ---------- */
  function report(out, hour12, showSec) {
    if (!out || !out.ok || out.utcSec == null) return '';
    var s = out.sourceInfo, L = [];
    L.push('Time zone conversion');
    L.push('From: ' + s.label + ' (' + s.zone + ')  ' + fmtDateLong(s.local) + ', ' + fmtTime(s.local, hour12, showSec) + (s.abbr ? ' ' + s.abbr : '') + '  ' + s.offsetShort);
    out.dests.forEach(function (d) {
      L.push('To: ' + d.label + ' (' + d.zone + ')  ' + fmtDateLong(d.local) + ', ' + fmtTime(d.local, hour12, showSec) + (d.abbr ? ' ' + d.abbr : '') + '  ' + d.offsetShort + '  [' + d.dayText + ']');
      L.push('    ' + d.sentence);
    });
    L.push('UTC: ' + fmtDateLong(out.utc) + ', ' + fmtTime(out.utc, false, true) + ' UTC');
    out.warnings.forEach(function (w) { L.push('Note: ' + w.text); });
    L.push('Calculated with IANA time-zone data. elecmetric.com');
    return L.join('\n');
  }

  /* ---------- meeting planner (Mode 03) ---------- */
  var DAYSETS = { 'mon-fri': [1, 2, 3, 4, 5], 'sun-thu': [0, 1, 2, 3, 4], 'mon-sat': [1, 2, 3, 4, 5, 6], 'all': [0, 1, 2, 3, 4, 5, 6] };
  var WD3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  function buildRows(parts, t, dur) {
    return parts.map(function (p) {
      var offS = offsetSec(p.zone, t), offE = offsetSec(p.zone, t + dur * 60), locS = t + offS, f = secToFields(locS), st = dstState(p.zone, t, offS);
      var startAbs = (((locS % DAY) + DAY) % DAY) / 60, endAbs = startAbs + dur + (offE - offS) / 60, out = Math.max(0, p.startMin - startAbs) + Math.max(0, endAbs - p.endMin), off = p.days.indexOf(f.wd) < 0;
      return {
        label: p.label, zone: p.zone, localStart: f, localEnd: secToFields(t + dur * 60 + offE), offSec: offS, offset: fmtOffset(offS, true), abbr: abbrFor(p.zone, st), dst: st,
        outsideMin: Math.round(out), offday: off, weekend: f.wd === 0 || f.wd === 6, status: off ? 'offday' : (Math.round(out) > 0 ? 'outside' : 'ok')
      };
    });
  }
  /* o: { y, mo, d, organiser, duration (minutes), step (minutes), limit, participants: [{ zone, startMin, endMin, days: [0..6] }] }
     Searches every start time (every "step" minutes) on the chosen date in the organiser's local time. A slot is "perfect" when every
     participant's meeting lies fully inside their working hours on one of their working days. Otherwise slots are ranked by the total
     minutes outside working hours (a non-working day counts as 24 hours outside). */
  function planMeeting(o) {
    var e = validateFields(o.y, o.mo, o.d, 0, 0, 0);
    if (e) return { ok: false, error: e, field: 'date' };
    var dur = o.duration, step = o.step;
    if (!isInt(dur) || dur < 5 || dur > 720) return { ok: false, error: 'The meeting length must be between 5 minutes and 12 hours.', field: 'duration' };
    if (!isInt(step) || step < 5 || step > 120) return { ok: false, error: 'The search interval must be between 5 and 120 minutes.', field: 'step' };
    var ps = o.participants || [], parts = [], i, org = resolveZone(o.organiser);
    if (ps.length < 2) return { ok: false, error: 'Add at least 2 participants.', field: 'participants' };
    if (ps.length > 10) return { ok: false, error: 'The planner holds up to 10 participants.', field: 'participants' };
    if (!org.ok) return { ok: false, error: org.error, field: 'organiser' };
    for (i = 0; i < ps.length; i++) {
      var r = resolveZone(ps[i].zone);
      if (!r.ok) return { ok: false, error: r.error, field: 'participant', index: i };
      if (!isInt(ps[i].startMin) || !isInt(ps[i].endMin) || ps[i].startMin < 0 || ps[i].endMin > 1440 || ps[i].startMin >= ps[i].endMin)
        return { ok: false, error: 'Working hours for ' + r.label + ' must end after they start.', field: 'hours', index: i };
      if (!ps[i].days || !ps[i].days.length) return { ok: false, error: 'Choose at least one working day for ' + r.label + '.', field: 'days', index: i };
      parts.push({ zone: r.zone, label: r.label, full: r.full, startMin: ps[i].startMin, endMin: ps[i].endMin, days: ps[i].days.slice() });
    }
    var mid = resolveLocal(org.zone, o.y, o.mo, o.d, 0, 0, 0, 'late'), t0 = mid.utcSec, cands = [], t, k = 0;
    for (t = t0; k < 2000; t += step * 60, k++) {
      var of = secToFields(t + offsetSec(org.zone, t));
      if (!(of.y === o.y && of.mo === o.mo && of.d === o.d)) break;
      var rows = buildRows(parts, t, dur), tot = 0, mx = 0, j;
      for (j = 0; j < rows.length; j++) { var m = rows[j].outsideMin + (rows[j].offday ? 1440 : 0); tot += m; if (m > mx) mx = m; }
      cands.push({ t: t, score: tot, max: mx, perfect: tot === 0 });
    }
    var perfect = cands.filter(function (c) { return c.perfect; }), ranked = cands.slice().sort(function (a, b) { return a.score - b.score || a.max - b.max || a.t - b.t; });
    var limit = o.limit || 8, top = ranked.slice(0, limit).map(function (c) {
      return { utcSec: c.t, score: c.score, perfect: c.perfect, rows: buildRows(parts, c.t, dur), organiserLocal: secToFields(c.t + offsetSec(org.zone, c.t)) };
    });
    var windows = [], cur = null;
    perfect.forEach(function (c) {
      if (cur && c.t - cur.last === step * 60) { cur.last = c.t; cur.count++; } else { cur = { first: c.t, last: c.t, count: 1 }; windows.push(cur); }
    });
    windows = windows.map(function (w) { return { first: w.first, last: w.last, count: w.count, firstRows: buildRows(parts, w.first, dur), lastRows: buildRows(parts, w.last, dur) }; });
    var warnings = [];
    parts.forEach(function (p) {
      var any = cands.some(function (c) { var f = secToFields(c.t + offsetSec(p.zone, c.t)); return p.days.indexOf(f.wd) >= 0; });
      if (!any) warnings.push({ code: 'offday', text: p.label + ' has no working day at any hour of this date in their local time, so no slot can suit them.' });
      var nx = scan(p.zone, t0, 1, 14), pv = scan(p.zone, t0, -1, 14);
      [pv, nx].forEach(function (tr, idx) {
        if (!tr) return;
        var d = tr.after - tr.before;
        warnings.push({ code: 'dst', zone: p.zone, text: p.label + ': clocks go ' + (d > 0 ? 'forward' : 'back') + ' ' + fmtDuration(Math.abs(d)) + ' on ' + fmtDateLong(secToFields(tr.t + tr.after)) + ' (' + fmtOffset(tr.before, true) + ' to ' + fmtOffset(tr.after, true) + '). ' +
          (idx === 0 ? 'The change was recent: a repeating meeting set up before it now sits at a different local time for them.' : 'A repeating meeting that crosses this date will move by that amount for them, relative to the other participants.') });
      });
    });
    if (!perfect.length) warnings.unshift({ code: 'noslot', text: 'No start time puts everyone inside their working hours. The closest compromises are listed, ranked by the total minutes outside working hours.' });
    return { ok: true, organiser: org, duration: dur, step: step, participants: parts, perfectCount: perfect.length, windows: windows, slots: top, warnings: warnings, searched: cands.length };
  }
  function slotReport(plan, slot, title, hour12) {
    var L = [(title ? title : 'Meeting') + ' (' + fmtDuration(plan.duration * 60) + ')'];
    slot.rows.forEach(function (r) {
      L.push(r.label + ': ' + fmtDateLong(r.localStart) + ', ' + fmtTime(r.localStart, hour12, false) + ' to ' + fmtTime(r.localEnd, hour12, false) + (r.abbr ? ' ' + r.abbr : '') + ' (' + r.offset + ')' +
        (r.status === 'offday' ? ' [not a working day]' : r.status === 'outside' ? ' [' + fmtDuration(r.outsideMin * 60) + ' outside working hours]' : ''));
    });
    var u = secToFields(slot.utcSec), ue = secToFields(slot.utcSec + plan.duration * 60);
    L.push('UTC: ' + fmtDate(u) + ', ' + fmtTime(u, false, false) + ' to ' + fmtTime(ue, false, false));
    L.push('Calculated with IANA time-zone data. elecmetric.com');
    return L.join('\n');
  }

  /* ---------- calendar file (iCalendar, RFC 5545) with a VTIMEZONE that matches the zone's real rules around the event ---------- */
  function icsStamp(f) { return f.y + pad(f.mo) + pad(f.d) + 'T' + pad(f.h) + pad(f.mi) + pad(f.s); }
  function icsOff(sec) { var a = Math.abs(sec), s = a % 60, m = Math.floor(a / 60) % 60, h = Math.floor(a / 3600); return (sec < 0 ? '-' : '+') + pad(h) + pad(m) + (s ? pad(s) : ''); }
  function icsEsc(t) { return String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function icsFold(line) {
    var out = [], cur = '', bytes = 0, i, ch, b, limit = 75;
    for (i = 0; i < line.length; i++) {
      ch = line.charAt(i);
      var cp = line.charCodeAt(i);
      if (cp >= 0xD800 && cp <= 0xDBFF && i + 1 < line.length) { ch += line.charAt(++i); }
      b = unescape(encodeURIComponent(ch)).length;
      if (bytes + b > limit) { out.push(cur); cur = ' '; bytes = 1; limit = 75; }
      cur += ch; bytes += b;
    }
    out.push(cur);
    return out.join('\r\n');
  }
  function vtimezone(zone, t) {
    var off = offsetSec(zone, t), nx = scan(zone, t, 1, 400), pv = scan(zone, t, -1, 400), L = ['BEGIN:VTIMEZONE', 'TZID:' + zone], base = pv ? pv.before : (nx ? nx.before : off);
    function obs(type, dtLocal, from, to, name) { L.push('BEGIN:' + type, 'DTSTART:' + icsStamp(dtLocal), 'TZOFFSETFROM:' + icsOff(from), 'TZOFFSETTO:' + icsOff(to), 'TZNAME:' + name, 'END:' + type); }
    function nm(z, tr, sec) { var a = abbrFor(z, dstState(z, tr, sec)); return a || fmtOffset(sec, true); }
    var bt = pv ? pv.before : (nx ? nx.before : off);
    obs(dstState(zone, pv ? pv.t - 1 : t, bt) === 'dst' ? 'DAYLIGHT' : 'STANDARD', { y: 1970, mo: 1, d: 1, h: 0, mi: 0, s: 0 }, bt, bt, nm(zone, pv ? pv.t - 1 : t, bt));
    [pv, nx].forEach(function (tr) { if (tr) obs(dstState(zone, tr.t, tr.after) === 'dst' ? 'DAYLIGHT' : 'STANDARD', secToFields(tr.t + tr.before), tr.before, tr.after, nm(zone, tr.t, tr.after)); });
    L.push('END:VTIMEZONE');
    return L;
  }
  /* o: { title, utcSec, duration (minutes), zone (the calendar time zone), description, nowSec } */
  function buildIcs(o) {
    var r = resolveZone(o.zone);
    if (!r.ok) return { ok: false, error: r.error };
    var z = r.zone, t = o.utcSec, e = t + o.duration * 60, now = o.nowSec != null ? o.nowSec : Math.floor(Date.now() / 1000);
    var ls = secToFields(t + offsetSec(z, t)), le = secToFields(e + offsetSec(z, e)), uid = 'tz-' + t + '-' + o.duration + '-' + z.replace(/[^A-Za-z0-9]/g, '') + '@elecmetric.com';
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Elecmetric//Time Zone Meeting Planner//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH'].concat(vtimezone(z, t));
    L.push('BEGIN:VEVENT', 'UID:' + uid, 'DTSTAMP:' + icsStamp(secToFields(now)) + 'Z', 'DTSTART;TZID=' + z + ':' + icsStamp(ls), 'DTEND;TZID=' + z + ':' + icsStamp(le),
      'SUMMARY:' + icsEsc(o.title || 'Meeting'));
    if (o.description) L.push('DESCRIPTION:' + icsEsc(o.description));
    L.push('END:VEVENT', 'END:VCALENDAR');
    return { ok: true, zone: z, text: L.map(icsFold).join('\r\n') + '\r\n' };
  }

  /* ---------- time difference (Mode 04) ---------- */
  function fmtHM(sec) { var a = Math.abs(sec), h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60), x = a % 60; return (sec < 0 ? '\u2212' : '+') + pad(h) + ':' + pad(m) + (x ? ':' + pad(x) : ''); }
  /* How the difference (zone B minus zone A) changes in the "days" after t0: every instant either zone changes its offset. */
  function diffTimeline(za, zb, t0, days) {
    var ev = [];
    [za, zb].forEach(function (z) {
      var cur = t0, left = days;
      while (left > 0) {
        var tr = scan(z, cur, 1, left);
        if (!tr) break;
        ev.push({ t: tr.t, zone: z, before: tr.before, after: tr.after });
        left = days - Math.ceil((tr.t - t0) / DAY); cur = tr.t;
      }
    });
    ev.sort(function (a, b) { return a.t - b.t; });
    var out = [], i = 0;
    while (i < ev.length) {
      var t = ev[i].t, group = [];
      while (i < ev.length && ev[i].t === t) { group.push(ev[i]); i++; }
      var before = offsetSec(zb, t - 1) - offsetSec(za, t - 1), after = offsetSec(zb, t) - offsetSec(za, t);
      if (before !== after) out.push({ t: t, before: before, after: after, causes: group });
    }
    return { start: offsetSec(zb, t0) - offsetSec(za, t0), changes: out };
  }
  /* o: { y, mo, d, h, mi, s, from, to, nowSec }  The moment is the given date and time in the first location (noon by default). */
  function timeDifference(o) {
    var h = o.h == null ? 12 : o.h, mi = o.mi == null ? 0 : o.mi, s = o.s == null ? 0 : o.s;
    var err = validateFields(o.y, o.mo, o.d, h, mi, s);
    if (err) return { ok: false, error: err, field: 'datetime' };
    var a = resolveZone(o.from), b = resolveZone(o.to);
    if (!a.ok) return { ok: false, error: a.error, field: 'from' };
    if (!b.ok) return { ok: false, error: b.error, field: 'to' };
    var r = resolveLocal(a.zone, o.y, o.mo, o.d, h, mi, s, 'late'), t = r.utcSec, warnings = [];
    var da = describe(a.zone, t), db = describe(b.zone, t), diff = db.offSec - da.offSec, shift = dayNumber(db.local) - dayNumber(da.local);
    da.label = a.label; db.label = b.label;
    if (r.skipped) warnings.push({ code: 'skipped', text: 'The time entered does not exist in ' + a.label + ' on this date (clocks go forward), so the first valid moment after the gap was used.' });
    if (r.repeated) warnings.push({ code: 'repeated', text: 'The time entered happens twice in ' + a.label + ' on this date (clocks go back), so the second occurrence was used.' });
    /* does the difference change during this calendar day of the first location? */
    var m0 = resolveLocal(a.zone, o.y, o.mo, o.d, 0, 0, 0, 'late').utcSec, nd = secToFields(fieldsToSec(o.y, o.mo, o.d, 0, 0, 0) + DAY), m1 = resolveLocal(a.zone, nd.y, nd.mo, nd.d, 0, 0, 0, 'late').utcSec;
    var dStart = offsetSec(b.zone, m0) - offsetSec(a.zone, m0), dEnd = offsetSec(b.zone, m1 - 1) - offsetSec(a.zone, m1 - 1);
    if (dStart !== dEnd) warnings.push({ code: 'changes-today', text: 'The difference changes during this date: it is ' + fmtDuration(dStart) + ' at the start of the day and ' + fmtDuration(dEnd) + ' at the end, because a clock change happens that day. The result above is for the time you entered.' });
    var tl = diffTimeline(a.zone, b.zone, t, 366), now = o.nowSec != null ? o.nowSec : Math.floor(Date.now() / 1000);
    var soon = tl.changes.filter(function (c) { return c.t - t <= 14 * DAY; })[0];
    if (soon && !warnings.some(function (w) { return w.code === 'changes-today'; })) warnings.push({ code: 'soon', text: 'The difference changes on ' + fmtDateLong(secToFields(soon.t + offsetSec(a.zone, soon.t))) + ' (' + a.label + ' date): from ' + fmtDuration(soon.before) + ' to ' + fmtDuration(soon.after) + '.' });
    if (t > now + 366 * DAY) warnings.push({ code: 'future', text: 'This date is more than a year ahead. The result uses the time-zone rules published today, and governments can change them with little notice.' });
    if (secToFields(t).y < 1970) warnings.push({ code: 'past', text: 'Before 1970 the time-zone database is less complete, so offsets can differ from what was used locally at the time.' });
    var dur = fmtDuration(diff);
    return {
      ok: true, utcSec: t, a: da, b: db, diffSec: diff, diffText: dur, signed: fmtHM(diff), formula: db.offset + ' \u2212 ' + da.offset + ' = ' + fmtHM(diff),
      ahead: diff > 0 ? 'b' : diff < 0 ? 'a' : null, dayShift: shift, dayText: dayText(shift),
      sentence: diff === 0 ? b.label + ' and ' + a.label + ' have the same clock time on this date.' : b.label + ' is ' + dur + (diff > 0 ? ' ahead of ' : ' behind ') + a.label + '.',
      reverse: diff === 0 ? '' : a.label + ' is ' + dur + (diff > 0 ? ' behind ' : ' ahead of ') + b.label + '.',
      timeline: tl, warnings: warnings
    };
  }

  /* ---------- UTC converter, Unix timestamps and ISO 8601 (Mode 05) ---------- */
  var UNIX_MIN = Date.UTC(MIN_Y, 0, 1) / 1000, UNIX_MAX = Date.UTC(MAX_Y, 11, 31, 23, 59, 59) / 1000;
  function isoOffset(sec, zulu) {
    if (zulu && sec === 0) return 'Z';
    var a = Math.abs(sec), h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60), x = a % 60;
    return (sec < 0 ? '-' : '+') + pad(h) + ':' + pad(m) + (x ? ':' + pad(x) : '');
  }
  function isoLocal(f, offSec, zulu, ms) {
    return pad(f.y, 4) + '-' + pad(f.mo) + '-' + pad(f.d) + 'T' + pad(f.h) + ':' + pad(f.mi) + ':' + pad(f.s) + (ms ? '.' + pad(ms, 3) : '') + isoOffset(offSec, zulu);
  }
  /* The one UTC instant everything is calculated from. */
  function instantInfo(sec, ms) {
    ms = ms || 0;
    var f = secToFields(sec);
    return { utcSec: sec, ms: ms, utc: f, unixSec: sec, unixMs: sec * 1000 + ms, iso: isoLocal(f, 0, true, ms), weekday: WN[f.wd] };
  }
  /* Unix time: whole seconds or milliseconds since 1970-01-01T00:00:00Z. unit: 'auto' (11 or more digits means milliseconds), 's' or 'ms'. */
  function parseUnix(str, unit) {
    var t = String(str == null ? '' : str).trim();
    if (!/^[+-]?\d+(\.\d+)?$/.test(t)) return { ok: false, error: 'Enter a Unix timestamp as a number, for example 1795080600 (seconds) or 1795080600000 (milliseconds).' };
    var n = Number(t), u = unit || 'auto', sec, ms;
    if (u === 'auto') u = Math.abs(n) >= 1e11 ? 'ms' : 's';
    if (u === 'ms') { var w = Math.floor(n); sec = Math.floor(w / 1000); ms = ((w % 1000) + 1000) % 1000; }
    else { sec = Math.floor(n); ms = Math.round((n - sec) * 1000); if (ms === 1000) { sec++; ms = 0; } }
    if (!isFinite(sec) || sec < UNIX_MIN || sec > UNIX_MAX) return { ok: false, error: 'That timestamp is outside the supported range, 1900 to 2100.' };
    return { ok: true, utcSec: sec, ms: ms, unit: u };
  }
  /* ISO 8601 / RFC 3339 date and time with an explicit offset: 2026-11-18T15:00:00+05:30, 2026-11-18T09:30:00Z, 2026-11-18 09:30Z. */
  function parseIso(str) {
    var t = String(str == null ? '' : str).trim();
    var m = /^(\d{4})-(\d{2})-(\d{2})[Tt ](\d{2}):(\d{2})(?::(\d{2})(?:[.,](\d{1,9}))?)?\s*(Z|z|[+\-]\d{2}(?::?\d{2})?)$/.exec(t);
    if (!m) {
      if (/^\d{4}-\d{2}-\d{2}([Tt ]\d{2}:\d{2}(:\d{2}([.,]\d+)?)?)?$/.test(t)) return { ok: false, error: 'This date and time has no time zone. Add Z for UTC or an offset such as +05:30, for example 2026-11-18T09:30:00Z.' };
      return { ok: false, error: 'Enter a Unix timestamp or an ISO 8601 date and time such as 2026-11-18T15:00:00+05:30 or 2026-11-18T09:30:00Z.' };
    }
    var y = +m[1], mo = +m[2], d = +m[3], h = +m[4], mi = +m[5], sec = m[6] ? +m[6] : 0, e = validateFields(y, mo, d, h, mi, sec);
    if (e) return { ok: false, error: e };
    var off = 0, z = m[8];
    if (z !== 'Z' && z !== 'z') {
      var sg = z.charAt(0) === '-' ? -1 : 1, dg = z.slice(1).replace(':', ''), oh = +dg.slice(0, 2), om = dg.length > 2 ? +dg.slice(2, 4) : 0;
      if (oh > 23 || om > 59) return { ok: false, error: 'The offset must be between -23:59 and +23:59.' };
      off = sg * (oh * 3600 + om * 60);
    }
    var utc = fieldsToSec(y, mo, d, h, mi, sec) - off, ms = m[7] ? Math.floor(+('0.' + m[7]) * 1000 + 1e-9) : 0;
    if (utc < UNIX_MIN || utc > UNIX_MAX) return { ok: false, error: 'That moment is outside the supported range, 1900 to 2100.' };
    return { ok: true, utcSec: utc, ms: ms, offsetSec: off, hadOffset: !(z === 'Z' || z === 'z') };
  }
  /* One UTC instant shown in several places. dests: array of location text. */
  function instantReport(t, ms, dests, nowSec) {
    var info = instantInfo(t, ms), list = [], i, now = nowSec != null ? nowSec : Math.floor(Date.now() / 1000);
    for (i = 0; i < dests.length; i++) {
      var r = resolveZone(dests[i]);
      if (!r.ok) return { ok: false, error: r.error, field: 'to', index: i };
      var d = describe(r.zone, t), shift = dayNumber(d.local) - dayNumber(info.utc);
      d.label = r.label; d.full = r.full; d.iso = isoLocal(d.local, d.offSec, false, ms); d.dayShift = shift; d.dayText = shift === 0 ? 'Same calendar day as UTC' : (shift > 0 ? 'Next calendar day (+1)' : 'Previous calendar day (\u22121)');
      d.offsetFromUtc = fmtHM(d.offSec);
      list.push(d);
    }
    var w = [];
    if (t > now + 366 * DAY) w.push({ code: 'future', text: 'This moment is more than a year ahead. Local times use the rules published today, and governments can change time zones or daylight saving with little notice.' });
    if (info.utc.y < 1970) w.push({ code: 'past', text: 'Before 1970 the time-zone database is less complete, so offsets for older dates can differ from what was used locally at the time.' });
    return { ok: true, info: info, dests: list, warnings: w };
  }
  /* A. UTC date and time -> local times. o: { y, mo, d, h, mi, s, to: [...] } */
  function utcToLocal(o) {
    var e = validateFields(o.y, o.mo, o.d, o.h, o.mi, o.s || 0);
    if (e) return { ok: false, error: e, field: 'datetime' };
    if (!(o.to && o.to.length)) return { ok: false, error: 'Choose a destination.', field: 'to', index: 0 };
    return instantReport(fieldsToSec(o.y, o.mo, o.d, o.h, o.mi, o.s || 0), 0, o.to, o.nowSec);
  }
  /* B. Local date and time in a source place -> UTC (and optionally other places). policy: 'strict' | 'early' | 'late'. */
  function localToUtc(o) {
    var e = validateFields(o.y, o.mo, o.d, o.h, o.mi, o.s || 0);
    if (e) return { ok: false, error: e, field: 'datetime' };
    var src = resolveZone(o.from);
    if (!src.ok) return { ok: false, error: src.error, field: 'from' };
    var r = resolveLocal(src.zone, o.y, o.mo, o.d, o.h, o.mi, o.s || 0, o.policy || 'strict'), to = o.to || [];
    var out = { ok: true, status: r.status, source: src, warnings: [] };
    function build(t) { var rep = instantReport(t, 0, to, o.nowSec); if (!rep.ok) return rep; rep.sourceInfo = describe(src.zone, t); rep.sourceInfo.label = src.label; rep.sourceInfo.iso = isoLocal(rep.sourceInfo.local, rep.sourceInfo.offSec, false, 0); return rep; }
    if (r.status === 'ok') {
      var rep = build(r.utcSec); if (!rep.ok) return rep;
      out.report = rep; out.utcSec = r.utcSec;
      if (r.repeated) out.warnings.push({ code: 'repeated', text: 'The time you entered happens twice in ' + src.label + ' on this date because clocks go back. The ' + (r.chosen === 'early' ? 'first' : 'second') + ' occurrence was used.' });
      if (r.skipped) out.warnings.push({ code: 'skipped', text: 'The time you entered does not exist in ' + src.label + ' on this date because clocks go forward by ' + fmtDuration(r.gapSec) + '. It was ' + (r.chosen === 'late' ? 'moved forward past the skipped time.' : 'moved back before the skipped time.') });
      return out;
    }
    out.alternatives = [];
    for (var i = 0; i < r.alternatives.length; i++) { var a = r.alternatives[i], rp = build(a.utcSec); if (!rp.ok) return rp; out.alternatives.push({ key: a.key, note: a.note, utcSec: a.utcSec, report: rp }); }
    out.warnings.push(r.status === 'ambiguous'
      ? { code: 'ambiguous', text: 'This local time happens twice in ' + src.label + ' on this date because clocks go back, so it matches two different UTC moments. Choose which one you mean.' }
      : { code: 'gap', text: 'This local time does not exist in ' + src.label + ' on this date because clocks go forward by ' + fmtDuration(r.gapSec) + '. Choose a valid time or how to adjust it.' });
    return out;
  }

  /* ---------- daylight saving calculator (Mode 06) ---------- */
  /* Every offset change of a zone with start <= instant < end (instants in whole seconds), found by scanning day by day and then bisecting to the second. */
  function transitionsBetween(zone, start, end) {
    var out = [], cur = start, guard = 0;
    while (cur < end && guard++ < 2000) {
      var tr = scan(zone, cur, 1, Math.ceil((end - cur) / DAY));
      if (!tr || tr.t >= end || tr.t <= cur) break;
      out.push(tr); cur = tr.t;
    }
    return out;
  }
  function enrichTransition(zone, tr) {
    var delta = tr.after - tr.before, fwd = delta > 0, sB = dstState(zone, tr.t - 1, tr.before), sA = dstState(zone, tr.t, tr.after);
    var kind = sA === 'dst' && sB !== 'dst' ? 'dst-start' : (sB === 'dst' && sA !== 'dst' ? 'dst-end' : 'offset-change');
    var e = {
      t: tr.t, iso: isoLocal(secToFields(tr.t), 0, true, 0), before: tr.before, after: tr.after, deltaSec: delta, direction: fwd ? 'forward' : 'back', durationText: fmtDuration(Math.abs(delta)), kind: kind,
      offsetBefore: fmtOffset(tr.before), offsetAfter: fmtOffset(tr.after), abbrBefore: tr.beforeAbbr, abbrAfter: tr.afterAbbr,
      localBefore: secToFields(tr.t - 1 + tr.before), localAfter: secToFields(tr.t + tr.after), weekday: WN[secToFields(tr.t + tr.after).wd]
    };
    if (fwd) { e.skippedFrom = secToFields(tr.t + tr.before); e.skippedTo = secToFields(tr.t + tr.after); }
    else { e.repeatedFrom = secToFields(tr.t + tr.after); e.repeatedTo = secToFields(tr.t + tr.before); }
    return e;
  }
  /* First clock-forward and first clock-back change after a given instant, searched up to 800 days ahead. */
  function nextChanges(zone, after) {
    var list = transitionsBetween(zone, after, after + 800 * DAY).map(function (x) { return enrichTransition(zone, x); });
    function pick(dir) { for (var i = 0; i < list.length; i++) if (list[i].direction === dir) return list[i]; return null; }
    return { forward: pick('forward'), back: pick('back'), any: list[0] || null };
  }
  /* o: { location, year } or { location, from: {y,mo,d}, to: {y,mo,d} } (dates in the location's own calendar), plus afterSec (reference instant for "next") and nowSec. */
  function dstReport(o) {
    var loc = resolveZone(o.location);
    if (!loc.ok) return { ok: false, error: loc.error, field: 'location' };
    var z = loc.zone, start, end, mode, lab, now = o.nowSec != null ? o.nowSec : Math.floor(Date.now() / 1000), notes = [];
    if (o.from || o.to) {
      if (!o.from || !o.to) return { ok: false, error: 'Enter both a start and an end date for a date range, or leave both empty and use the year.', field: 'range' };
      var e1 = validateFields(o.from.y, o.from.mo, o.from.d, 0, 0, 0), e2 = validateFields(o.to.y, o.to.mo, o.to.d, 0, 0, 0);
      if (e1) return { ok: false, error: 'Start date: ' + e1, field: 'range' };
      if (e2) return { ok: false, error: 'End date: ' + e2, field: 'range' };
      var a = fieldsToSec(o.from.y, o.from.mo, o.from.d, 0, 0, 0), b = fieldsToSec(o.to.y, o.to.mo, o.to.d, 0, 0, 0);
      if (b < a) return { ok: false, error: 'The end date is before the start date.', field: 'range' };
      if ((b - a) / DAY > 3660) return { ok: false, error: 'A date range can cover up to 10 years.', field: 'range' };
      var nd = secToFields(b + DAY);
      start = resolveLocal(z, o.from.y, o.from.mo, o.from.d, 0, 0, 0, 'late').utcSec; end = resolveLocal(z, nd.y, nd.mo, nd.d, 0, 0, 0, 'late').utcSec; mode = 'range';
      lab = fmtDate({ y: o.from.y, mo: o.from.mo, d: o.from.d }) + ' to ' + fmtDate({ y: o.to.y, mo: o.to.mo, d: o.to.d });
    } else {
      var y = o.year, e3 = validateFields(y, 1, 1, 0, 0, 0);
      if (e3) return { ok: false, error: e3, field: 'year' };
      start = resolveLocal(z, y, 1, 1, 0, 0, 0, 'late').utcSec; end = resolveLocal(z, y + 1, 1, 1, 0, 0, 0, 'late').utcSec; mode = 'year'; lab = String(y);
    }
    var trs = transitionsBetween(z, start, end).map(function (x) { return enrichTransition(z, x); });
    var obs = trs.some(function (x) { return x.kind !== 'offset-change'; });
    var std = null, dst = null, stdA = null, dstA = null;
    if (mode === 'year') { var ss = seasonalStd(z, start + 190 * DAY); if (ss !== null) { std = ss; var jul = offsetSec(z, fieldsToSec(o.year, 7, 1, 12, 0, 0)), jan = offsetSec(z, fieldsToSec(o.year, 1, 1, 12, 0, 0)); dst = Math.max(jan, jul); obs = true; } }
    trs.forEach(function (x) {
      if (x.kind === 'dst-start') { std = std === null ? x.before : std; dst = dst === null ? x.after : dst; dstA = dstA || x.abbrAfter; stdA = stdA || x.abbrBefore; }
      if (x.kind === 'dst-end') { std = std === null ? x.after : std; dst = dst === null ? x.before : dst; dstA = dstA || x.abbrBefore; stdA = stdA || x.abbrAfter; }
    });
    var off0 = offsetSec(z, start), nonDst = trs.filter(function (x) { return x.kind === 'offset-change'; });
    if (!obs) { std = off0; dst = null; }
    if (!stdA) stdA = abbrFor(z, 'std'); if (!dstA && dst !== null) dstA = abbrFor(z, 'dst');
    if (!obs && !trs.length) notes.push({ code: 'none', text: loc.label + ' does not change its clocks ' + (mode === 'year' ? 'in ' + o.year : 'in this period') + '. Its offset stays at ' + fmtOffset(off0) + '.' });
    if (nonDst.length) notes.push({ code: 'offset-change', text: nonDst.length + ' change' + (nonDst.length === 1 ? '' : 's') + ' in this period ' + (nonDst.length === 1 ? 'is' : 'are') + ' not part of a regular daylight saving pattern: the offset was changed outright, for example by a government decision or a seasonal rule such as Ramadan in Morocco.' });
    if (end > now + 366 * DAY) notes.push({ code: 'future', text: 'Part of this period is more than a year ahead. Dates beyond the rules published today are projected from those rules, and governments can change them with little notice.' });
    if (secToFields(start).y < 1970) notes.push({ code: 'past', text: 'Before 1970 the time-zone database is less complete, so older dates can differ from what was used locally at the time.' });
    var after = o.afterSec != null ? o.afterSec : now;
    return { ok: true, loc: loc, zone: z, mode: mode, label: lab, start: start, end: end, observed: obs, stdOffsetSec: std, dstOffsetSec: dst, stdOffset: fmtOffset(std), dstOffset: dst === null ? null : fmtOffset(dst), stdAbbr: stdA, dstAbbr: dstA,
      saving: dst === null ? 0 : dst - std, transitions: trs, notes: notes, next: nextChanges(z, after), after: after, startOffsetSec: off0 };
  }

  return {
    version: '1.4', CITIES: CITIES, MIN_Y: MIN_Y, MAX_Y: MAX_Y,
    allZones: allZones, resolveZone: resolveZone, offsetSec: offsetSec, describe: describe, transitions: transitions,
    resolveLocal: resolveLocal, convert: convert, parseTime: parseTime, validateFields: validateFields,
    fieldsToSec: fieldsToSec, secToFields: secToFields, fmtOffset: fmtOffset, fmtDate: fmtDate, fmtDateLong: fmtDateLong, fmtTime: fmtTime,
    fmtDuration: fmtDuration, planMeeting: planMeeting, timeDifference: timeDifference, dstReport: dstReport, transitionsBetween: transitionsBetween, nextChanges: nextChanges, enrichTransition: enrichTransition, utcToLocal: utcToLocal, localToUtc: localToUtc, instantReport: instantReport, instantInfo: instantInfo, parseUnix: parseUnix, parseIso: parseIso, isoLocal: isoLocal, UNIX_MIN: UNIX_MIN, UNIX_MAX: UNIX_MAX, diffTimeline: diffTimeline, fmtHM: fmtHM, slotReport: slotReport, buildIcs: buildIcs, DAYSETS: DAYSETS, WD3: WD3, fmtTransition: fmtTransition, diffSentence: diffSentence, dayText: dayText, report: report, seasonalStd: seasonalStd
  };
});
