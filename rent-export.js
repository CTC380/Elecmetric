/* Elecmetric rent export v1.0 - builds a PDF and an Excel (.xlsx) file from a calculator's text report.
   No libraries: a small PDF writer (Helvetica, A4) and a small ZIP/OOXML writer. Also inlined in every calculator page. */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RentExport = api;
})(this, function () {
  'use strict';

  /* ---------- parsing the text report ---------- */
  var MONEY = /^([-\u2212])?\s*(?:\u20B9|\$|\u00A3|\u20AC|AED|S\$|CA\$|A\$)?\s?(\d[\d,]*(?:\.\d+)?)\s*(%)?$/;
  var SYM = /(\u20B9|\$|\u00A3|\u20AC|AED|S\$|CA\$|A\$)/;

  function cell(s) {
    s = String(s).trim();
    var m = MONEY.exec(s);
    if (!m) return { t: s };
    var n = parseFloat(m[2].replace(/,/g, ''));
    if (isNaN(n)) return { t: s };
    if (m[1]) n = -n;
    if (m[3]) return { n: Math.round(n * 1e8) / 1e10, f: 'pct', t: s };
    return { n: n, f: SYM.test(s) || /\./.test(m[2]) ? 'money' : 'num', t: s };
  }

  function splitNote(s) {
    var m = /^(.*?)\s+\((.+)\)$/.exec(s);
    if (m && cell(m[1]).n !== undefined) return [m[1], m[2]];
    return [s, ''];
  }

  var UP = "[A-Z][A-Z0-9 &\\-,'.%\\/]*";
  var RE_TABLE_PAREN = new RegExp('^(' + UP + ') \\((.+ \\/ .+)\\)$');
  var RE_TABLE_COLON = new RegExp('^(' + UP + '): ([a-z][a-z \\/-]* \\/ [a-z \\/-]+)$');
  var RE_PLAIN_HEAD = new RegExp('^(' + UP + ')(?: \\(.*\\))?$');

  function titleCase(s) {
    s = s.toLowerCase();
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function kvPieces(line) {
    var parts = line.split(/\.\s+(?=[A-Z][^:.]{0,60}: )/);
    return parts.map(function (p, i) { return i === parts.length - 1 ? p.replace(/\.$/, '') : p; });
  }

  function parseReport(text) {
    var lines = String(text).replace(/\r/g, '').split('\n');
    var out = { title: '', meta: [], sections: [], footer: '' };
    var sec = { title: '', kv: [], table: null, list: [], text: [] };
    out.sections.push(sec);
    var started = false, inTable = false;
    for (var i = 0; i < lines.length; i++) {
      var l = lines[i].replace(/\s+$/, '');
      if (!l) { inTable = false; continue; }
      if (!started) { out.title = l; started = true; continue; }
      if (/^Planning estimate only/.test(l)) { out.footer = l; continue; }
      var mt = RE_TABLE_PAREN.exec(l) || RE_TABLE_COLON.exec(l);
      if (mt) {
        var cols = mt[2].split(' / ').map(function (c) { return titleCase(c.trim()); });
        var first = l.charAt(mt[1].length) === ':' ? titleCase(mt[1]) : 'Item';
        sec = { title: titleCase(mt[1]), kv: [], table: { cols: [first].concat(cols), hdr: cols, rows: [], hasNote: false }, list: [], text: [] };
        out.sections.push(sec); inTable = true; continue;
      }
      if (l === l.toUpperCase() && /[A-Z]/.test(l) && !/: /.test(l) && RE_PLAIN_HEAD.test(l)) {
        sec = { title: titleCase(RE_PLAIN_HEAD.exec(l)[1]), kv: [], table: null, list: [], text: [] };
        out.sections.push(sec); inTable = false; continue;
      }
      if (inTable && sec.table) {
        var mr = /^([^:]+): (.+)$/.exec(l);
        if (!sec.table.rows.length && !mr && l.split(' / ').length === sec.table.hdr.length) sec.table.cols = sec.table.hdr;
        if (!mr && l.split(' / ').length === sec.table.cols.length) mr = [l, l.split(' / ')[0], l.split(' / ').slice(1).join(' / ')];
        if (mr) {
          var cells = mr[2].split(' / ');
          if (cells.length === sec.table.cols.length - 1) {
            var note = '';
            var sn = splitNote(cells[cells.length - 1]);
            if (sn[1]) { cells[cells.length - 1] = sn[0]; note = sn[1]; sec.table.hasNote = true; }
            sec.table.rows.push({ cells: [mr[1]].concat(cells), note: note });
            continue;
          }
        }
        inTable = false;
      }
      if (/^- /.test(l)) { sec.list.push(l.slice(2)); continue; }
      var pieces = kvPieces(l), done = false;
      for (var k = 0; k < pieces.length; k++) {
        var mk = /^([^:]+): (.*)$/.exec(pieces[k]);
        if (mk) {
          var vn = splitNote(mk[2]);
          var row = { label: mk[1], value: vn[0], note: vn[1] };
          if (!out.sections[0].title && sec === out.sections[0] && /^(Generated|Currency|Lease|Occupants|Rent per bedroom|Compared)/.test(mk[1]) && out.sections.length === 1 && !sec.kv.some(function (r) { return !/^(Generated|Currency|Lease|Occupants|Rent per bedroom|Compared)/.test(r.label); })) out.meta.push(row);
          else sec.kv.push(row);
          done = true;
        } else sec.text.push(pieces[k]);
      }
      if (!done && !pieces.length) sec.text.push(l);
    }
    return out;
  }

  /* ---------- helpers ---------- */
  function utf8(s) { return new TextEncoder().encode(s); }
  var CRC_T = null;
  function crc32(b) {
    if (!CRC_T) { CRC_T = new Uint32Array(256); for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[n] = c >>> 0; } }
    var crc = 0xFFFFFFFF;
    for (var i = 0; i < b.length; i++) crc = CRC_T[(crc ^ b[i]) & 255] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  /* ---------- ZIP (stored) ---------- */
  function zip(files) {
    var enc = files.map(function (f) { return { name: utf8(f.name), data: typeof f.data === 'string' ? utf8(f.data) : f.data }; });
    var size = 22, i;
    for (i = 0; i < enc.length; i++) size += 30 + enc[i].name.length + enc[i].data.length + 46 + enc[i].name.length;
    var out = new Uint8Array(size), dv = new DataView(out.buffer), p = 0, offs = [];
    function w16(v) { dv.setUint16(p, v, true); p += 2; }
    function w32(v) { dv.setUint32(p, v, true); p += 4; }
    function wb(b) { out.set(b, p); p += b.length; }
    for (i = 0; i < enc.length; i++) {
      offs.push(p); enc[i].crc = crc32(enc[i].data);
      w32(0x04034b50); w16(20); w16(0x0800); w16(0); w16(0); w16(0x21); w32(enc[i].crc); w32(enc[i].data.length); w32(enc[i].data.length); w16(enc[i].name.length); w16(0); wb(enc[i].name); wb(enc[i].data);
    }
    var cd = p;
    for (i = 0; i < enc.length; i++) {
      w32(0x02014b50); w16(20); w16(20); w16(0x0800); w16(0); w16(0); w16(0x21); w32(enc[i].crc); w32(enc[i].data.length); w32(enc[i].data.length); w16(enc[i].name.length); w16(0); w16(0); w16(0); w16(0); w32(0); w32(offs[i]); wb(enc[i].name);
    }
    var cdSize = p - cd;
    w32(0x06054b50); w16(0); w16(0); w16(enc.length); w16(enc.length); w32(cdSize); w32(cd); w16(0);
    return out;
  }

  /* ---------- XLSX ---------- */
  function esc(s) { return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function colName(i) { var s = ''; i++; while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); } return s; }
  var ST = { def: 0, bold: 1, title: 2, money: 3, pct: 4, head: 5, note: 6 };

  function makeSheet(rows, opts) {
    // rows: array of arrays of {t|n, s}
    var widths = [], x = [];
    rows.forEach(function (r, ri) {
      var cs = r.map(function (c, ci) {
        if (c === null || c === undefined || (c.t === '' && c.n === undefined)) return '';
        var ref = colName(ci) + (ri + 1);
        var len = c.n !== undefined ? String(c.n).length + 3 : String(c.t).length;
        if (!c.long) widths[ci] = Math.max(widths[ci] || 0, Math.min(len, 60));
        if (c.n !== undefined) return '<c r="' + ref + '" s="' + (c.s || 0) + '"><v>' + c.n + '</v></c>';
        return '<c r="' + ref + '" t="inlineStr" s="' + (c.s || 0) + '"><is><t xml:space="preserve">' + esc(c.t) + '</t></is></c>';
      }).join('');
      x.push('<row r="' + (ri + 1) + '">' + cs + '</row>');
    });
    var cols = widths.map(function (w, i) { return '<col min="' + (i + 1) + '" max="' + (i + 1) + '" width="' + Math.max(10, (w || 8) + 3) + '" customWidth="1"/>'; }).join('');
    var view = opts && opts.freeze ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + opts.freeze + '" topLeftCell="A' + (opts.freeze + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '<sheetViews><sheetView workbookViewId="0"/></sheetViews>';
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + view + (cols ? '<cols>' + cols + '</cols>' : '') + '<sheetData>' + x.join('') + '</sheetData></worksheet>';
  }

  function xc(c, style) {
    if (c && c.n !== undefined) return { n: c.n, s: c.f === 'pct' ? ST.pct : c.f === 'money' ? ST.money : 0 };
    return { t: c ? c.t : '', s: style || 0 };
  }

  function sheetName(s, used) {
    var n = String(s).replace(/[\[\]:*?\/\\]/g, ' ').trim(); if (n.length > 31) { n = n.slice(0, 32); n = n.slice(0, n.lastIndexOf(' ') > 12 ? n.lastIndexOf(' ') : 31); } n = n || 'Table'; var base = n, k = 2;
    while (used.indexOf(n.toLowerCase()) >= 0) n = base.slice(0, 28) + ' ' + k++;
    used.push(n.toLowerCase());
    return n;
  }

  function parseCsv(t) {
    var rows = [], r = [], f = '', q = false, i, c;
    t = String(t).replace(/\r/g, '');
    for (i = 0; i < t.length; i++) {
      c = t.charAt(i);
      if (q) { if (c === '"' && t.charAt(i + 1) === '"') { f += '"'; i++; } else if (c === '"') q = false; else f += c; }
      else if (c === '"') q = true; else if (c === ',') { r.push(f); f = ''; } else if (c === '\n') { r.push(f); rows.push(r); r = []; f = ''; } else f += c;
    }
    if (f !== '' || r.length) { r.push(f); rows.push(r); }
    return rows.filter(function (x) { return x.length > 1 || x[0] !== ''; });
  }

  function csvSheet(csv) {
    var rows = parseCsv(csv); if (!rows.length) return null;
    var nc = rows[0].length, fmt = [];
    for (var c = 0; c < nc; c++) {
      var dec = false, big = false, num = true;
      for (var r = 1; r < rows.length; r++) { var v = rows[r][c]; if (v === '' || isNaN(Number(v))) { num = false; break; } if (/\./.test(v)) dec = true; if (Math.abs(Number(v)) >= 1000) big = true; }
      fmt.push(num && c > 0 && (dec || big) ? ST.money : 0);
    }
    var out = [rows[0].map(function (h) { return { t: h, s: ST.head }; })];
    for (var i = 1; i < rows.length; i++) out.push(rows[i].map(function (v, ci) { return v !== '' && !isNaN(Number(v)) ? { n: Number(v), s: fmt[ci] } : { t: v }; }));
    return makeSheet(out, { freeze: 1 });
  }

  function buildXlsx(text, csv) {
    var d = parseReport(text), used = ['summary'], sheets = [], csvDone = false;
    var sum = [[{ t: d.title, s: ST.title }]];
    d.meta.forEach(function (m) { sum.push([{ t: m.label, s: ST.note }, xc(cell(m.value)), { t: m.note, s: ST.note }]); });
    sum.push([]);
    d.sections.forEach(function (s) {
      if (s.table) {
        var nm = sheetName(s.title, used), rows = [], hdr = s.table.cols.map(function (c) { return { t: c, s: ST.head }; });
        if (s.table.hasNote) hdr.push({ t: 'Note', s: ST.head });
        rows.push(hdr);
        s.table.rows.forEach(function (r) {
          var cs = r.cells.map(function (c, i) { return i === 0 ? { t: c } : xc(cell(c)); });
          if (s.table.hasNote) cs.push({ t: r.note, s: ST.note });
          rows.push(cs);
        });
        var xml = csv && !csvDone ? csvSheet(csv) : null;
        if (xml) csvDone = true;
        sheets.push({ name: nm, xml: xml || makeSheet(rows, { freeze: 1 }) });
        sum.push([{ t: s.title + ': see the "' + nm + '" sheet', s: ST.note }]);
        sum.push([]);
        return;
      }
      if (!s.kv.length && !s.list.length && !s.text.length) return;
      if (s.title) sum.push([{ t: s.title, s: ST.head }, { t: '', s: ST.head }, { t: '', s: ST.head }]);
      s.kv.forEach(function (r) { sum.push([{ t: r.label, s: ST.bold }, xc(cell(r.value)), { t: r.note, s: ST.note }]); });
      s.text.forEach(function (t) { sum.push([{ t: t, long: true }]); });
      s.list.forEach(function (t) { sum.push([{ t: '- ' + t, long: true }]); });
      sum.push([]);
    });
    if (d.footer) sum.push([{ t: d.footer, s: ST.note, long: true }]);
    sheets.unshift({ name: 'Summary', xml: makeSheet(sum) });
    var ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>';
    var rels = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      sheets.map(function (s, i) { return '<sheet name="' + esc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>';
    var wbr = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="#,##0.00"/><numFmt numFmtId="165" formatCode="0.00%"/></numFmts>' +
      '<fonts count="4"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><color rgb="FF043B79"/><name val="Calibri"/></font><font><i/><sz val="10"/><color rgb="FF4B5F86"/><name val="Calibri"/></font></fonts>' +
      '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFD3DFEF"/><bgColor indexed="64"/></patternFill></fill></fills>' +
      '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
      '<cellXfs count="7"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="164" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="165" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs></styleSheet>';
    var files = [{ name: '[Content_Types].xml', data: ct }, { name: '_rels/.rels', data: rels }, { name: 'xl/workbook.xml', data: wb }, { name: 'xl/_rels/workbook.xml.rels', data: wbr }, { name: 'xl/styles.xml', data: styles }];
    sheets.forEach(function (s, i) { files.push({ name: 'xl/worksheets/sheet' + (i + 1) + '.xml', data: s.xml }); });
    return zip(files);
  }

  /* ---------- PDF ---------- */
  var HW = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  var WIN = { '\u20AC': 0x80, '\u2018': 0x91, '\u2019': 0x92, '\u201C': 0x93, '\u201D': 0x94, '\u2022': 0x95, '\u2013': 0x96, '\u2014': 0x97 };

  function pdfText(s) {
    s = String(s).replace(/\u20B9\s?/g, 'Rs ').replace(/[\u2212\u2010\u2011]/g, '-').replace(/\u2248/g, '~').replace(/\u2264/g, '<=').replace(/\u2265/g, '>=').replace(/\u2192/g, '->').replace(/\u00A0/g, ' ').replace(/\u2082/g, '2').replace(/\u2080/g, '0');
    var b = [];
    for (var i = 0; i < s.length; i++) {
      var ch = s.charAt(i), c = s.charCodeAt(i);
      if (WIN[ch]) b.push(WIN[ch]); else if (c >= 32 && c < 127) b.push(c); else if (c >= 160 && c <= 255) b.push(c); else b.push(63);
    }
    return b;
  }
  function tw(bytes, size, bold) {
    var w = 0;
    for (var i = 0; i < bytes.length; i++) { var c = bytes[i]; w += c >= 32 && c < 127 ? HW[c - 32] : 556; }
    return w * size / 1000 * (bold ? 1.06 : 1);
  }
  function hex(bytes) { var s = ''; for (var i = 0; i < bytes.length; i++) s += (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16); return '<' + s + '>'; }
  function wrapPdf(str, maxW, size, bold) {
    var words = String(str).split(/\s+/).filter(Boolean), lines = [], cur = '';
    function fits(t) { return tw(pdfText(t), size, bold) <= maxW; }
    words.forEach(function (w) {
      while (!fits(w) && w.length > 1) {
        var k = w.length - 1; while (k > 1 && !fits(w.slice(0, k))) k--;
        if (cur) { lines.push(cur); cur = ''; }
        lines.push(w.slice(0, k)); w = w.slice(k);
      }
      var t = cur ? cur + ' ' + w : w;
      if (fits(t)) cur = t; else { if (cur) lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines.length ? lines : [''];
  }

  function buildPdf(text) {
    var d = parseReport(text), W = 595.28, H = 841.89, L = 50, R = W - 50, TOP = H - 60, BOT = 62, CW = R - L;
    var pages = [[]], y = TOP;
    function op(s) { pages[pages.length - 1].push(s); }
    function newPage() { pages.push([]); y = TOP; }
    function need(h) { if (y - h < BOT) newPage(); }
    function color(c) { op(c[0] + ' ' + c[1] + ' ' + c[2] + ' rg'); }
    var NAVY = [0.016, 0.231, 0.475], INK = [0.04, 0.14, 0.28], MUTED = [0.29, 0.37, 0.53], ORANGE = [0.9, 0.37, 0];
    function put(str, x, yy, size, bold, col) { color(col || INK); op('BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + x.toFixed(2) + ' ' + yy.toFixed(2) + ' Td ' + hex(pdfText(str)) + ' Tj ET'); }
    function putR(str, xr, yy, size, bold, col) { put(str, xr - tw(pdfText(str), size, bold), yy, size, bold, col); }
    function rule(yy, col, w) { op((col || '0.83 0.87 0.94') + ' RG ' + (w || 0.6) + ' w ' + L + ' ' + yy.toFixed(2) + ' m ' + R + ' ' + yy.toFixed(2) + ' l S'); }

    // title
    wrapPdf(d.title, CW, 16, true).forEach(function (ln) { put(ln, L, y, 16, true, NAVY); y -= 20; });
    var metaLine = d.meta.map(function (m) { return m.label + ': ' + m.value + (m.note ? ' (' + m.note + ')' : ''); }).join('  |  ');
    if (metaLine) wrapPdf(metaLine, CW, 8.5, false).forEach(function (ln) { put(ln, L, y, 8.5, false, MUTED); y -= 11.5; });
    op(ORANGE[0] + ' ' + ORANGE[1] + ' ' + ORANGE[2] + ' RG 1.6 w ' + L + ' ' + (y - 3).toFixed(2) + ' m ' + (L + 60) + ' ' + (y - 3).toFixed(2) + ' l S');
    y -= 18;

    function heading(t) { need(40); y -= 6; put(t.toUpperCase(), L, y, 10, true, NAVY); y -= 5; rule(y); y -= 13; }

    d.sections.forEach(function (s) {
      if (!s.kv.length && !s.list.length && !s.text.length && !s.table) return;
      if (s.title) heading(s.title);
      var LW = 255, VX = L + LW + 12, VW = R - VX;
      s.kv.forEach(function (r) {
        var lab = wrapPdf(r.label, LW, 9.5, false), val = wrapPdf(r.value + (r.note ? ' (' + r.note + ')' : ''), VW, 9.5, true);
        var n = Math.max(lab.length, val.length); need(n * 12.5 + 3);
        lab.forEach(function (ln, i) { put(ln, L, y - i * 12.5, 9.5, false, INK); });
        val.forEach(function (ln, i) { put(ln, VX, y - i * 12.5, 9.5, true, INK); });
        y -= n * 12.5 + 3;
      });
      s.text.forEach(function (t) { wrapPdf(t, CW, 9.5, false).forEach(function (ln) { need(13); put(ln, L, y, 9.5, false, INK); y -= 12.5; }); y -= 2; });
      s.list.forEach(function (t) {
        var ls = wrapPdf(t, CW - 14, 9, false); need(ls.length * 12 + 3);
        put('-', L + 2, y, 9, false, MUTED);
        ls.forEach(function (ln, i) { put(ln, L + 14, y - i * 12, 9, false, INK); });
        y -= ls.length * 12 + 3;
      });
      if (s.table) {
        var t = s.table, cols = t.cols.slice(), n = cols.length + (t.hasNote ? 1 : 0), fs = n > 6 ? 8 : 8.5;
        if (t.hasNote) cols.push('Note');
        var rows = t.rows.map(function (r) { return r.cells.concat(t.hasNote ? [r.note] : []); });
        var mx = cols.map(function (c, i) {
          var m = 0; rows.forEach(function (r) { m = Math.max(m, tw(pdfText(r[i]), fs, false)); });
          var lw = 0; String(c).split(/\s+/).forEach(function (w) { lw = Math.max(lw, tw(pdfText(w), fs, true)); });
          return Math.max(m, lw) + 10;
        });
        var tot = mx.reduce(function (a, b) { return a + b; }, 0), cw = mx.map(function (m) { return m * CW / tot; });
        if (t.hasNote) { var nw = Math.max(cw[n - 1], 0); }
        var xs = [], acc = L; cw.forEach(function (w) { xs.push(acc); acc += w; });
        var drawHead = function () {
          var hl = cols.map(function (c, i) { return wrapPdf(c, cw[i] - 8, fs, true); }), hn = Math.max.apply(null, hl.map(function (a) { return a.length; }));
          need(hn * 11 + 12);
          op('0.827 0.875 0.937 rg ' + L + ' ' + (y - hn * 11 - 2).toFixed(2) + ' ' + CW.toFixed(2) + ' ' + (hn * 11 + 5) + ' re f');
          hl.forEach(function (a, i) { a.forEach(function (ln, k) { if (i === 0) put(ln, xs[i] + 4, y - k * 11 - 6, fs, true, INK); else putR(ln, xs[i] + cw[i] - 4, y - k * 11 - 6, fs, true, INK); }); });
          y -= hn * 11 + 6;
        };
        drawHead();
        rows.forEach(function (r) {
          var cl = r.map(function (c, i) { return wrapPdf(c, cw[i] - 8, fs, false); }), rn = Math.max.apply(null, cl.map(function (a) { return a.length; }));
          if (y - rn * 11 - 4 < BOT) { newPage(); drawHead(); }
          cl.forEach(function (a, i) {
            var isNum = i > 0 && cell(r[i]).n !== undefined;
            a.forEach(function (ln, k) { if (isNum) putR(ln, xs[i] + cw[i] - 4, y - k * 11 - 6, fs, false, INK); else put(ln, xs[i] + 4, y - k * 11 - 6, fs, false, i === cols.length - 1 && t.hasNote ? MUTED : INK); });
          });
          y -= rn * 11 + 3; rule(y + 1, '0.88 0.91 0.96', 0.4); y -= 1;
        });
        y -= 6;
      }
      y -= 6;
    });
    if (d.footer) { need(30); y -= 4; wrapPdf(d.footer, CW, 8.5, false).forEach(function (ln) { put(ln, L, y, 8.5, false, MUTED); y -= 11; }); }

    var total = pages.length, objs = [], pageIds = [], i;
    function addObj(s) { objs.push(s); return objs.length; }
    addObj('<< /Type /Catalog /Pages 2 0 R >>');
    addObj('PLACEHOLDER');
    addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    for (i = 0; i < total; i++) {
      var chrome = 'BT /F2 8 Tf 0.016 0.231 0.475 rg ' + L + ' ' + (H - 38) + ' Td ' + hex(pdfText('ELECMETRIC')) + ' Tj ET BT /F1 8 Tf 0.29 0.37 0.53 rg ' + (R - tw(pdfText('elecmetric.com'), 8, false)).toFixed(2) + ' ' + (H - 38) + ' Td ' + hex(pdfText('elecmetric.com')) + ' Tj ET ' +
        '0.83 0.87 0.94 RG 0.6 w ' + L + ' ' + (H - 44) + ' m ' + R + ' ' + (H - 44) + ' l S ' +
        'BT /F1 8 Tf 0.29 0.37 0.53 rg ' + L + ' 36 Td ' + hex(pdfText('Planning estimate. The rupee sign is printed as Rs.')) + ' Tj ET ' +
        'BT /F1 8 Tf 0.29 0.37 0.53 rg ' + (R - tw(pdfText('Page ' + (i + 1) + ' of ' + total), 8, false)).toFixed(2) + ' 36 Td ' + hex(pdfText('Page ' + (i + 1) + ' of ' + total)) + ' Tj ET';
      var content = pages[i].join('\n') + '\n' + chrome;
      var cid = addObj('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
      pageIds.push(addObj('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + cid + ' 0 R >>'));
    }
    objs[1] = '<< /Type /Pages /Count ' + total + ' /Kids [' + pageIds.map(function (n) { return n + ' 0 R'; }).join(' ') + '] >>';
    var out = '%PDF-1.4\n', offs = [];
    objs.forEach(function (o, k) { offs.push(out.length); out += (k + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var xr = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(function (o) { return ('0000000000' + o).slice(-10) + ' 00000 n \n'; }).join('') +
      'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF';
    var bytes = new Uint8Array(out.length);
    for (i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
    return bytes;
  }

  function download(name, bytes, mime) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([bytes], { type: mime }));
    a.download = name; a.click();
  }

  return { parseCsv: parseCsv, parseReport: parseReport, buildPdf: buildPdf, buildXlsx: buildXlsx, crc32: crc32, zip: zip, cell: cell, download: download, version: '1.0' };
});
