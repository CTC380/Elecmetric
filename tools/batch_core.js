/* Elecmetric Batch Weekday Core (Day of the Week Calculator, batch checker, CSV and ICS export).
   Builds on ElecWeekday (weekday_core.js), ElecIso (iso_week_core.js), ElecUsWeek and ElecNames. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./date_engine.js'), require('./weekday_core.js'), require('./iso_week_core.js'), require('./us_week_core.js'), require('./names_core.js'));
  else root.ElecBatch = factory(root.ElecDate, root.ElecWeekday, root.ElecIso, root.ElecUsWeek, root.ElecNames);
})(typeof self !== 'undefined' ? self : this, function (D, W, I, U, N) {
  'use strict';
  var MAXROWS = 5000;
  var MON = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };
  function monthFromName(s) { var k = s.toLowerCase().slice(0, 3); if (!MON[k]) return 0; var full = D.MN[MON[k] - 1].toLowerCase(); return (s.toLowerCase() === k || s.toLowerCase() === full || (s.toLowerCase() === 'sept' && k === 'sep')) ? MON[k] : 0; }
  /* Parse one date cell. fmt: 'dmy' | 'mdy' | 'ymd'. A four-digit first part is always year-first. Returns {y,m,d} or null. */
  function parseCell(cell, fmt) {
    var s = String(cell).trim().replace(/\s+/g, ' ');
    if (!s) return null;
    var m = /^(\d{1,4})[\/\-. ](\d{1,2})[\/\-. ](\d{1,4})$/.exec(s), a, b, c;
    if (m) {
      a = m[1]; b = m[2]; c = m[3];
      if (a.length === 4) return { y: +a, m: +b, d: +c };               /* YYYY-MM-DD */
      if (c.length !== 4) return null;                                  /* two-digit years are ambiguous: refuse */
      if (fmt === 'mdy') return { y: +c, m: +a, d: +b };
      if (fmt === 'ymd') return null;
      return { y: +c, m: +b, d: +a };
    }
    m = /^(\d{1,2})(?:st|nd|rd|th)?[ \-.\/]([A-Za-z]{3,9})\.?,?[ \-.\/](\d{4})$/.exec(s);        /* 15 Aug 1947 */
    if (m && monthFromName(m[2])) return { y: +m[3], m: monthFromName(m[2]), d: +m[1] };
    m = /^([A-Za-z]{3,9})\.? (\d{1,2})(?:st|nd|rd|th)?,? (\d{4})$/.exec(s);                      /* August 15, 1947 */
    if (m && monthFromName(m[1])) return { y: +m[3], m: monthFromName(m[1]), d: +m[2] };
    return null;
  }
  /* Split pasted text into rows. One line = one row; the first cell on the line that reads as a date is used.
     A single line with no line break is treated as a list separated by commas, semicolons or tabs. */
  function splitCells(line) { return line.split(/[,;\t]/); }
  function parseText(text, fmt, hasHeader) {
    var lines = String(text).replace(/\r\n?/g, '\n').split('\n').filter(function (l) { return l.trim() !== ''; });
    if (hasHeader && lines.length) lines = lines.slice(1);
    var items = [];
    if (lines.length === 1 && /[,;\t]/.test(lines[0])) { splitCells(lines[0]).forEach(function (c) { if (c.trim() !== '') items.push({ raw: c.trim(), cells: [c.trim()] }); }); }
    else lines.forEach(function (l) { items.push({ raw: l.trim(), cells: splitCells(l) }); });
    var rows = [], i, j, p;
    for (i = 0; i < items.length && i < MAXROWS; i++) {
      p = null;
      for (j = 0; j < items[i].cells.length && !p; j++) p = parseCell(items[i].cells[j], fmt);
      rows.push(p ? { n: i + 1, raw: items[i].raw, y: p.y, m: p.m, d: p.d } : { n: i + 1, raw: items[i].raw, error: 'Not a date I can read. Use DD/MM/YYYY, YYYY-MM-DD or 15 Aug 1947.' });
    }
    return { rows: rows, truncated: items.length > MAXROWS, total: items.length };
  }
  function iso(y, m, d) { return ('000' + y).slice(-4) + '-' + ('0' + m).slice(-2) + '-' + ('0' + d).slice(-2); }
  /* Fill in every result column for the rows. cal: 'g' or 'j'. */
  function compute(rows, cal) {
    return rows.map(function (r) {
      if (r.error) return r;
      var c = W.calc(cal, r.y, r.m, r.d);
      if (!c.ok) return { n: r.n, raw: r.raw, error: c.error };
      var o = { n: r.n, raw: r.raw, y: r.y, m: r.m, d: r.d, days: c.days, weekday: c.weekday, isoWeekday: c.isoWeekday, doy: c.doy, total: c.total, remaining: c.remaining, leap: c.leap, quarter: c.quarter, nth: c.nth, isLast: c.isLast, iso: iso(r.y, r.m, r.d), isoWeek: null, isoYear: null, usWeek: null };
      if (cal === 'g') { var iw = I.fromDays(c.days); o.isoWeek = iw.week; o.isoYear = iw.year; o.usWeek = U.weekOf(r.y, r.m, r.d).week; }
      return o;
    });
  }
  /* Sort: 'input' keeps the order, 'asc' and 'desc' sort by date. Rows with errors always go last, in their input order. */
  function sortRows(rows, how) {
    var good = rows.filter(function (r) { return !r.error; }), bad = rows.filter(function (r) { return r.error; });
    if (how === 'asc') good = good.slice().sort(function (a, b) { return a.days - b.days || a.n - b.n; });
    else if (how === 'desc') good = good.slice().sort(function (a, b) { return b.days - a.days || a.n - b.n; });
    return good.concat(bad);
  }
  function csvCell(v) {
    var s = v === null || v === undefined ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;                                /* stop spreadsheet formula injection */
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  var HEAD = ['Input', 'Date (YYYY-MM-DD)', 'Weekday', 'ISO weekday', 'Day of year', 'Days remaining', 'ISO week', 'ISO week-year', 'US week', 'Leap year', 'Quarter', 'Occurrence in month', 'Status'];
  var ORD = ['1st', '2nd', '3rd', '4th', '5th'];
  /* CSV text for the rows. Excel-compatible: UTF-8 BOM and CRLF line ends. */
  function toCsv(rows, lang) {
    var out = [HEAD.map(csvCell).join(',')];
    rows.forEach(function (r) {
      if (r.error) out.push([r.raw, '', '', '', '', '', '', '', '', '', '', '', r.error].map(csvCell).join(','));
      else out.push([r.raw, r.iso, N.get(lang || 'en', r.weekday), r.isoWeekday, r.doy, r.remaining, r.isoWeek, r.isoYear, r.usWeek, r.leap ? 'Yes' : 'No', 'Q' + r.quarter, ORD[r.nth - 1] + ' ' + N.get('en', r.weekday) + (r.isLast ? ' (last)' : ''), 'OK'].map(csvCell).join(','));
    });
    return '\ufeff' + out.join('\r\n') + '\r\n';
  }
  /* ---- Monthly calendar exports (Gregorian) ---- */
  function monthRows(y, m, lang) {
    var n = D.dim(y, m), out = [], d, z, iw, uw;
    for (d = 1; d <= n; d++) {
      z = D.toDays(y, m, d); iw = I.fromDays(z); uw = U.weekOf(y, m, d);
      out.push({ y: y, m: m, d: d, days: z, weekday: D.weekday(z), isoWeekday: iw.weekday, isoWeek: iw.week, isoYear: iw.year, usWeek: uw.week, doy: z - D.toDays(y, 1, 1) + 1, weekend: D.weekday(z) === 0 || D.weekday(z) === 6, lang: lang || 'en' });
    }
    return out;
  }
  function monthCsv(y, m, lang) {
    var out = [['Date (YYYY-MM-DD)', 'Weekday', 'ISO weekday', 'ISO week', 'ISO week-year', 'US week', 'Day of year', 'Weekend'].map(csvCell).join(',')];
    monthRows(y, m, lang).forEach(function (r) { out.push([iso(r.y, r.m, r.d), N.get(lang || 'en', r.weekday), r.isoWeekday, r.isoWeek, r.isoYear, r.usWeek, r.doy, r.weekend ? 'Yes' : 'No'].map(csvCell).join(',')); });
    return '\ufeff' + out.join('\r\n') + '\r\n';
  }
  function icsEscape(s) { return String(s).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n'); }
  function utf8len(s) { return unescape(encodeURIComponent(s)).length; }
  /* RFC 5545 folding: lines of at most 75 octets, continuation lines start with one space, never splitting a character. */
  function fold(line) {
    if (utf8len(line) <= 75) return line;
    var parts = [], cur = '', lim = 75, ch;
    Array.from(line).forEach(function (c) { ch = c; if (utf8len(cur + ch) > lim) { parts.push(cur); cur = ch; lim = 74; } else cur += ch; });
    parts.push(cur);
    return parts.join('\r\n ');
  }
  function stamp(dt) { return dt.getUTCFullYear() + ('0' + (dt.getUTCMonth() + 1)).slice(-2) + ('0' + dt.getUTCDate()).slice(-2) + 'T' + ('0' + dt.getUTCHours()).slice(-2) + ('0' + dt.getUTCMinutes()).slice(-2) + ('0' + dt.getUTCSeconds()).slice(-2) + 'Z'; }
  function ymd(y, m, d) { return ('000' + y).slice(-4) + ('0' + m).slice(-2) + ('0' + d).slice(-2); }
  /* scope: 'all' (every day), 'weekends' (Saturdays and Sundays), 'weeks' (one marker per ISO week: the 1st and each Monday). */
  function monthIcs(y, m, scope, lang, now) {
    var rows = monthRows(y, m, lang), ts = stamp(now || new Date()), L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Elecmetric//Day of the Week Calculator//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:' + icsEscape(D.MN[m - 1] + ' ' + y + ' weekdays and week numbers')];
    rows.forEach(function (r) {
      var keep = scope === 'weekends' ? r.weekend : scope === 'weeks' ? (r.isoWeekday === 1 || r.d === 1) : true;
      if (!keep) return;
      var nx = D.fromDays(r.days + 1), name = N.get(lang || 'en', r.weekday), sum = scope === 'weeks' ? 'ISO week ' + r.isoWeek + (r.isoYear !== r.y ? ' (' + r.isoYear + ')' : '') : name + ' · ISO week ' + r.isoWeek;
      L.push('BEGIN:VEVENT', 'UID:' + ymd(r.y, r.m, r.d) + '-' + scope + '@elecmetric', 'DTSTAMP:' + ts, 'DTSTART;VALUE=DATE:' + ymd(r.y, r.m, r.d), 'DTEND;VALUE=DATE:' + ymd(nx.y, nx.m, nx.d), 'SUMMARY:' + icsEscape(sum),
        'DESCRIPTION:' + icsEscape(name + ', day ' + r.doy + ' of the year. ISO week ' + r.isoWeek + ' of ' + r.isoYear + ', US week ' + r.usWeek + '.'), 'TRANSP:TRANSPARENT', 'END:VEVENT');
    });
    L.push('END:VCALENDAR');
    return L.map(fold).join('\r\n') + '\r\n';
  }
  return { MAXROWS: MAXROWS, parseCell: parseCell, parseText: parseText, compute: compute, sortRows: sortRows, toCsv: toCsv, csvCell: csvCell, monthRows: monthRows, monthCsv: monthCsv, monthIcs: monthIcs, fold: fold, HEAD: HEAD };
});
