/* Elecmetric Time Card Calculator, Mode 06: report tables, CSV and a real .xlsx workbook. No DOM, no dependencies.
   - Tables: the daily breakdown, the workweek summary, the overtime breakdown and the pay summary are built from the TC6 model.
   - A cell is a string (text), { n: '8.50' } (a number, kept as its exact decimal text) or null (empty).
   - CSV: RFC 4180 (quotes doubled, CRLF), UTF-8. Text that a spreadsheet could read as a formula (starts with = + - @ tab or CR) gets a leading apostrophe.
   - XLSX: a minimal, valid Office Open XML workbook written by hand into an uncompressed ZIP (stored entries, CRC-32). Text is stored as inline strings, so nothing typed can run as a formula. */
(function (root) {
  'use strict';
  var TC = root.TC || (typeof require === 'function' ? require('./timecard_engine.js') : null);
  var DT = root.ElecDate || (typeof require === 'function' ? require('./date_engine.js') : null);
  function p2(n) { return (n < 10 ? '0' : '') + n; }
  function iso(dn) { var c = DT.fromDays(dn); return c.y + '-' + p2(c.m) + '-' + p2(c.d); }
  function money(c) { var neg = c < 0n, a = neg ? -c : c, s = (a % 100n).toString(); while (s.length < 2) s = '0' + s; return (neg ? '-' : '') + (a / 100n).toString() + '.' + s; } /* cents to a plain decimal string, no symbol, no grouping */
  var N = function (s) { return { n: String(s) }; };
  function clock(m, style) { return TC.fmtClock(m, style || '24'); }

  /* meta: { company, name, id, remarks, currency (name), timeStyle } ; model: TC6 result ; ctx: { start, n, rate, mult, dtMult } */
  function buildTables(model, meta, ctx) {
    var style = meta.timeStyle || '24', T = model.totals, daily, weeks, ot, pay, summary;
    daily = { name: 'Daily', file: 'daily-breakdown', header: ['Date', 'Day', 'Workweek', 'Shifts', 'On the clock (h:mm)', 'On the clock (decimal h)', 'Unpaid breaks (min)', 'Paid breaks (min)', 'Net hours (h:mm)', 'Net hours (decimal h)', 'Net minutes', 'Regular (decimal h)', 'Overtime (decimal h)', 'Double-time (decimal h)', 'Status', 'Notes'], rows: [] };
    model.days.forEach(function (d) {
      var ok = d.status === 'ok' || d.status === 'partial', shifts = d.shifts.map(function (s) { return clock(s.rin, style) + '-' + clock(s.rout, style) + (s.nextDay ? ' (+1)' : ''); }).join('; ');
      var status = d.status === 'ok' ? 'Counted' : d.status === 'partial' ? 'Counted (an incomplete shift was left out)' : d.status === 'error' ? 'Error, not counted' : d.status === 'incomplete' ? 'Incomplete, not counted' : 'No entry', notes = d.errors.concat(d.warnings).join(' ');
      daily.rows.push([iso(d.dayNum), DT.WN[DT.weekday(d.dayNum)], N(d.week + 1), ok ? shifts : '', ok ? TC.fmtHM(d.elapsed) : '', ok ? N(TC.decHours(d.elapsed)) : null, ok ? N(d.brkDeducted) : null, ok ? N(d.brkPaid) : null, ok ? TC.fmtHM(d.net) : '', ok ? N(TC.decHours(d.net)) : null, ok ? N(d.net) : null, ok ? N(TC.decHours(d.reg)) : null, ok ? N(TC.decHours(d.ot)) : null, ok ? N(TC.decHours(d.dt)) : null, status, notes]);
    });
    daily.rows.push(['Total', '', '', '', TC.fmtHM(T.elapsed), N(TC.decHours(T.elapsed)), N(T.brkDeducted), N(T.brkPaid), TC.fmtHM(T.net), N(TC.decHours(T.net)), N(T.net), N(TC.decHours(T.reg)), N(TC.decHours(T.ot)), N(TC.decHours(T.dt)), '', '']);
    weeks = { name: 'Workweeks', file: 'workweek-summary', header: ['Workweek', 'From', 'To', 'Days in period', 'Net hours (h:mm)', 'Net hours (decimal h)', 'Net minutes', 'Regular (decimal h)', 'Overtime (decimal h)', 'Double-time (decimal h)', 'Regular pay', 'Overtime pay', 'Double-time pay', 'Total pay', 'Partial workweek'], rows: [] };
    model.groups.forEach(function (g, gi) { var t = g.totals, w = model.pay ? model.pay.perWeek[gi] : null;
      weeks.rows.push([N(gi + 1), iso(ctx.start + g.from), iso(ctx.start + g.from + g.count - 1), N(g.count), TC.fmtHM(t.net), N(TC.decHours(t.net)), N(t.net), N(TC.decHours(t.reg)), N(TC.decHours(t.ot)), N(TC.decHours(t.dt)), w ? N(money(w.regCents)) : null, w ? N(money(w.otCents)) : null, w ? N(money(w.dtCents)) : null, w ? N(money(w.totalCents)) : null, g.partial ? 'Yes' : 'No']); });
    weeks.rows.push(['Period total', iso(ctx.start), iso(ctx.start + ctx.n - 1), N(ctx.n), TC.fmtHM(T.net), N(TC.decHours(T.net)), N(T.net), N(TC.decHours(T.reg)), N(TC.decHours(T.ot)), N(TC.decHours(T.dt)), model.pay ? N(money(model.pay.regCents)) : null, model.pay ? N(money(model.pay.otCents)) : null, model.pay ? N(money(model.pay.dtCents)) : null, model.pay ? N(money(model.pay.totalCents)) : null, '']);
    ot = { name: 'Overtime', file: 'overtime-breakdown', header: ['Date', 'Day', 'Workweek', 'Net minutes', 'Regular minutes', 'Overtime minutes (daily rule)', 'Overtime minutes (weekly rule)', 'Double-time minutes (daily rule)', 'Double-time minutes (weekly rule)', 'Overtime minutes (total)', 'Double-time minutes (total)'], rows: [] };
    model.days.forEach(function (d) { var ok = d.status === 'ok' || d.status === 'partial'; ot.rows.push([iso(d.dayNum), DT.WN[DT.weekday(d.dayNum)], N(d.week + 1), N(ok ? d.net : 0), N(ok ? d.reg : 0), N(ok ? d.dailyOT : 0), N(ok ? d.weeklyOT : 0), N(ok ? d.dailyDT : 0), N(ok ? d.weeklyDT : 0), N(ok ? d.ot : 0), N(ok ? d.dt : 0)]); });
    ot.rows.push(['Total', '', '', N(T.net), N(T.reg), N(T.dailyOT), N(T.weeklyOT), N(T.dailyDT), N(T.weeklyDT), N(T.ot), N(T.dt)]);
    var hrs = function (min) { return N(TC.decHours(min)); };
    pay = { name: 'Pay', file: 'pay-summary', header: ['Item', 'Hours (decimal)', 'Hourly rate', 'Multiplier', 'Amount'], rows: [] };
    if (model.pay) { var P = model.pay, cur = meta.currency || '';
      pay.rows.push(['Regular pay', hrs(T.reg), N(ctx.rate), N('1'), N(money(P.regCents))], ['Overtime pay', hrs(T.ot), N(ctx.rate), N(ctx.mult), N(money(P.otCents))], ['Double-time pay', hrs(T.dt), N(ctx.rate), N(ctx.dtMult), N(money(P.dtCents))], ['Estimated gross pay' + (cur ? ' (' + cur + ')' : ''), hrs(T.net), N(ctx.rate), null, N(money(P.totalCents))]); }
    else pay.rows.push(['No hourly rate entered', null, null, null, null]);
    summary = { name: 'Summary', file: 'summary', header: ['Item', 'Value'], rows: [['Company', meta.company || ''], ['Employee', meta.name || ''], ['Employee ID', meta.id || ''], ['Period start', iso(ctx.start)], ['Period end', iso(ctx.start + ctx.n - 1)], ['Days in period', N(ctx.n)], ['Net hours (h:mm)', TC.fmtHM(T.net)], ['Net hours (decimal)', N(TC.decHours(T.net))], ['Regular hours (decimal)', N(TC.decHours(T.reg))], ['Overtime hours (decimal)', N(TC.decHours(T.ot))], ['Double-time hours (decimal)', N(TC.decHours(T.dt))],
      ['Unpaid breaks deducted (min)', N(T.brkDeducted)], ['Paid breaks (min)', N(T.brkPaid)], ['Estimated gross pay' + (meta.currency ? ' (' + meta.currency + ')' : ''), model.pay ? N(money(model.pay.totalCents)) : 'No hourly rate entered'], ['Remarks', meta.remarks || ''], ['Note', 'An estimate from the times and rules entered. Not payroll or a tax calculation.']] };
    return { summary: summary, daily: daily, weeks: weeks, overtime: ot, pay: pay };
  }

  /* ---------- CSV ---------- */
  function csvCell(c) {
    if (c === null || c === undefined) return '';
    if (typeof c === 'object') return String(c.n);
    var s = String(c); if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCSV(table) { return [table.header].concat(table.rows).map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n'; }
  function safeName(parts) { var s = parts.filter(Boolean).join('_').replace(/[^A-Za-z0-9._-]+/g, '-').replace(/-{2,}/g, '-').replace(/^[-._]+|[-._]+$/g, '').slice(0, 80); return s || 'timesheet'; }

  /* ---------- XLSX (hand-written Office Open XML in an uncompressed ZIP) ---------- */
  var CRC = null;
  function crc32(b) { if (!CRC) { CRC = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } } var x = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) x = CRC[(x ^ b[i]) & 255] ^ (x >>> 8); return (x ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s) { if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(s); return Uint8Array.from(Buffer.from(s, 'utf8')); }
  function zip(files) { /* files: [{ name, data: Uint8Array }] */
    var parts = [], central = [], off = 0, i;
    function u16(v) { return [v & 255, (v >>> 8) & 255]; } function u32(v) { return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255]; }
    for (i = 0; i < files.length; i++) {
      var nm = utf8(files[i].name), d = files[i].data, crc = crc32(d), loc = [].concat(u32(0x04034b50), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(d.length), u32(d.length), u16(nm.length), u16(0));
      parts.push(Uint8Array.from(loc), nm, d);
      central.push(Uint8Array.from([].concat(u32(0x02014b50), u16(20), u16(20), u16(0x0800), u16(0), u16(0), u16(0x21), u32(crc), u32(d.length), u32(d.length), u16(nm.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(off))), nm);
      off += loc.length + nm.length + d.length;
    }
    var cs = 0; central.forEach(function (c) { cs += c.length; });
    var end = Uint8Array.from([].concat(u32(0x06054b50), u16(0), u16(0), u16(files.length), u16(files.length), u32(cs), u32(off), u16(0)));
    var all = parts.concat(central, [end]), total = 0; all.forEach(function (a) { total += a.length; });
    var out = new Uint8Array(total), p = 0; all.forEach(function (a) { out.set(a, p); p += a.length; }); return out;
  }
  function xesc(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function colName(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function sheetXml(table) {
    var rows = [table.header].concat(table.rows), w = [], x = '';
    rows.forEach(function (r, ri) {
      x += '<row r="' + (ri + 1) + '">';
      r.forEach(function (c, ci) {
        var ref = colName(ci) + (ri + 1), len = c === null || c === undefined ? 0 : (typeof c === 'object' ? String(c.n).length : String(c).length); w[ci] = Math.max(w[ci] || 8, Math.min(len + 2, 60));
        if (c === null || c === undefined || c === '') { if (ri === 0) x += '<c r="' + ref + '" s="1" t="inlineStr"><is><t></t></is></c>'; return; }
        if (typeof c === 'object') x += '<c r="' + ref + '"><v>' + xesc(c.n) + '</v></c>';
        else x += '<c r="' + ref + '"' + (ri === 0 ? ' s="1"' : '') + ' t="inlineStr"><is><t xml:space="preserve">' + xesc(c) + '</t></is></c>';
      });
      x += '</row>';
    });
    var cols = '<cols>' + w.map(function (v, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + v + '" customWidth="1"/>'; }).join('') + '</cols>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' + cols + '<sheetData>' + x + '</sheetData></worksheet>';
  }
  function toXLSX(tables) { /* tables: array of { name, header, rows } with sheet-safe names */
    var files = [], i, n = tables.length, H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
    var ct = H + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>';
    for (i = 0; i < n; i++) ct += '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; ct += '</Types>';
    var wb = H + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>', rels = H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
    for (i = 0; i < n; i++) { wb += '<sheet name="' + xesc(tables[i].name.replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; rels += '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }
    wb += '</sheets></workbook>'; rels += '<Relationship Id="rId' + (n + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    var styles = H + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
    files.push({ name: '[Content_Types].xml', data: utf8(ct) }, { name: '_rels/.rels', data: utf8(H + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>') }, { name: 'xl/workbook.xml', data: utf8(wb) }, { name: 'xl/_rels/workbook.xml.rels', data: utf8(rels) }, { name: 'xl/styles.xml', data: utf8(styles) });
    for (i = 0; i < n; i++) files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: utf8(sheetXml(tables[i])) });
    return zip(files);
  }
  root.TC6X = { buildTables: buildTables, toCSV: toCSV, csvCell: csvCell, toXLSX: toXLSX, safeName: safeName, crc32: crc32, zip: zip, money: money, colName: colName };
  if (typeof module === 'object' && module.exports) module.exports = root.TC6X;
})(typeof self !== 'undefined' ? self : this);
