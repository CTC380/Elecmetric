/* Elecmetric Time Duration engine, Mode 06 (Report). Global: TD_Report. Extracted verbatim from modes/td-mode-06-duration-report.html, only the global name differs. */
/* ===== ENGINE:BEGIN (integer seconds; civil time; exports) ===== */
var TD_Report = (function(){
  var DAY = 86400;
  function pad(n, w){ var t = String(n); while(t.length < (w || 2)) t = '0' + t; return t; }
  function group(big){ return big.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function parseStamp(str){
    var t = String(str == null ? '' : str).trim();
    if(!t) return {ok:false, empty:true};
    var m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(t);
    if(!m) return {ok:false, error:'Enter a valid date and time.'};
    var y = +m[1], mo = +m[2], d = +m[3], h = +m[4], mi = +m[5], s = m[6] === undefined ? 0 : +m[6];
    if(h > 23 || mi > 59 || s > 59) return {ok:false, error:'Time must be between 00:00:00 and 23:59:59.'};
    var dt = new Date(0); dt.setUTCFullYear(y, mo - 1, d); dt.setUTCHours(0, 0, 0, 0);
    if(y < 1 || dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return {ok:false, error:'That date does not exist.'};
    return {ok:true, sec: dt.getTime()/1000 + h*3600 + mi*60 + s};
  }
  function fmtStamp(sec){ var iso = new Date(sec*1000).toISOString(); return iso.slice(0, 10) + ' ' + iso.slice(11, 19); }
  function interval(a, b){
    if(b < a) return {ok:false, error:'End is before start.'};
    return {ok:true, sec:b - a};
  }
  function split(t){ return {days:Math.floor(t/DAY), h:Math.floor(t%DAY/3600), m:Math.floor(t%3600/60), s:t%60, hours:Math.floor(t/3600)}; }
  function clock(t){ var neg = t < 0, a = Math.abs(t); return (neg ? '-' : '') + pad(Math.floor(a/3600)) + ':' + pad(Math.floor(a%3600/60)) + ':' + pad(a%60); }
  function words(t){ var p = split(t); return (p.days ? p.days + (p.days === 1 ? ' day ' : ' days ') : '') + p.h + 'h ' + p.m + 'm ' + p.s + 's'; }
  /* Exact decimal text of sec / unitSec to dp places, half up (BigInt). */
  function dec(sec, unitSec, dp){
    var a = BigInt(sec), u = BigInt(unitSec), sc = 10n ** BigInt(dp);
    var q = (a*sc*2n + u) / (2n*u), ip = q / sc, fp = q % sc;
    return group(ip) + (dp ? '.' + pad(fp, dp) : '');
  }
  function decPlain(sec, unitSec, dp){ return dec(sec, unitSec, dp).replace(/,/g, ''); }
  function csvCell(v){
    var t = String(v);
    if(/^[=+\-@\t\r]/.test(t)) t = "'" + t;
    return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }
  function esc(v){ return String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function colName(i){ var s = ''; i++; while(i > 0){ var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1)/26); } return s; }
  /* ---- minimal XLSX writer: stored (uncompressed) ZIP, inline strings ---- */
  var CRC = (function(){ var t = [], c, n, k; for(n = 0; n < 256; n++){ c = n; for(k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(bytes){ var c = 0xFFFFFFFF; for(var i = 0; i < bytes.length; i++) c = CRC[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function utf8(s){ return new TextEncoder().encode(s); }
  function zipStore(files){
    var parts = [], central = [], offset = 0, time = 0, date = ((2026 - 1980) << 9) | (1 << 5) | 1;
    files.forEach(function(f){
      var name = utf8(f.name), data = typeof f.data === 'string' ? utf8(f.data) : f.data, crc = crc32(data);
      var lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint16(10, time, true); lh.setUint16(12, date, true); lh.setUint32(14, crc, true);
      lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
      parts.push(new Uint8Array(lh.buffer), name, data);
      var ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, 0, true);
      ch.setUint16(12, time, true); ch.setUint16(14, date, true); ch.setUint32(16, crc, true);
      ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true);
      ch.setUint16(30, 0, true); ch.setUint16(32, 0, true); ch.setUint16(34, 0, true); ch.setUint16(36, 0, true); ch.setUint32(38, 0, true); ch.setUint32(42, offset, true);
      central.push(new Uint8Array(ch.buffer), name);
      offset += 30 + name.length + data.length;
    });
    var cdSize = 0; central.forEach(function(p){ cdSize += p.length; });
    var end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(4, 0, true); end.setUint16(6, 0, true);
    end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, offset, true); end.setUint16(20, 0, true);
    var all = parts.concat(central, [new Uint8Array(end.buffer)]), total = 0; all.forEach(function(p){ total += p.length; });
    var out = new Uint8Array(total), pos = 0; all.forEach(function(p){ out.set(p, pos); pos += p.length; });
    return out;
  }
  function sheetXml(rows){
    var x = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>';
    rows.forEach(function(r, ri){
      x += '<row r="' + (ri + 1) + '">';
      r.forEach(function(c, ci){
        if(c === null || c === undefined || c === '') return;
        var ref = colName(ci) + (ri + 1);
        if(typeof c === 'number' && isFinite(c)) x += '<c r="' + ref + '"><v>' + c + '</v></c>';
        else x += '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + esc(c) + '</t></is></c>';
      });
      x += '</row>';
    });
    return x + '</sheetData></worksheet>';
  }
  function xlsxBuild(sheets){
    var n = sheets.length, ct = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>';
    var wb = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>';
    var wr = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">';
    var files = [];
    sheets.forEach(function(sh, i){
      var k = i + 1;
      ct += '<Override PartName="/xl/worksheets/sheet' + k + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>';
      wb += '<sheet name="' + esc(sh.name) + '" sheetId="' + k + '" r:id="rId' + k + '"/>';
      wr += '<Relationship Id="rId' + k + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + k + '.xml"/>';
      files.push({name:'xl/worksheets/sheet' + k + '.xml', data:sheetXml(sh.rows)});
    });
    ct += '</Types>'; wb += '</sheets></workbook>'; wr += '</Relationships>';
    var root = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    return zipStore([{name:'[Content_Types].xml', data:ct}, {name:'_rels/.rels', data:root}, {name:'xl/workbook.xml', data:wb}, {name:'xl/_rels/workbook.xml.rels', data:wr}].concat(files));
  }
  return {parseStamp:parseStamp, fmtStamp:fmtStamp, interval:interval, split:split, clock:clock, words:words, dec:dec, decPlain:decPlain,
          csvCell:csvCell, esc:esc, colName:colName, crc32:crc32, utf8:utf8, zipStore:zipStore, xlsxBuild:xlsxBuild, pad:pad, group:group, DAY:DAY};
})();
/* ===== ENGINE:END ===== */
if(typeof module!=='undefined'&&module.exports){module.exports=TD_Report;}
