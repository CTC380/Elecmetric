/* Elecmetric Time Duration engine, all six modes in one file.
   Globals: TD_Times (01), TD_Dates (02), TD_Multi (03), TD_Units (04), TD_Decimal (05), TD_Report (06).
   Modes 01-03 and 06 use integer seconds; modes 04 and 05 use exact BigInt milliseconds. */
/* ===== ENGINE:BEGIN (pure functions, integer seconds) ===== */
var TD_Times = (function(){
  var DAY = 86400;
  function isInt(n){ return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
  /* Validate and convert a clock reading to seconds since midnight. Returns {ok, sec, error}. */
  function clockToSec(h, m, s, fmt, ap){
    if(!isInt(h) || !isInt(m) || !isInt(s)) return {ok:false, error:'Enter whole numbers for hour, minute and second.'};
    if(m < 0 || m > 59) return {ok:false, error:'Minutes must be 0 to 59.'};
    if(s < 0 || s > 59) return {ok:false, error:'Seconds must be 0 to 59.'};
    var h24;
    if(fmt === 12){
      if(h < 1 || h > 12) return {ok:false, error:'In 12-hour format the hour must be 1 to 12.'};
      h24 = h % 12 + (ap === 'PM' ? 12 : 0);
    } else {
      if(h < 0 || h > 23) return {ok:false, error:'In 24-hour format the hour must be 0 to 23.'};
      h24 = h;
    }
    return {ok:true, sec: h24*3600 + m*60 + s};
  }
  /* Break a (possibly negative) duration in seconds into parts. */
  function split(total){
    var neg = total < 0, a = Math.abs(total);
    return {neg:neg, h:Math.floor(a/3600), m:Math.floor(a%3600/60), s:a%60, total:total};
  }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  function clockStr(p){ return (p.neg ? '-' : '') + pad(p.h) + ':' + pad(p.m) + ':' + pad(p.s); }
  function words(p){ return (p.neg ? '-' : '') + p.h + 'h ' + p.m + 'm ' + p.s + 's'; }
  /* Core: policy = 'ask' | 'next' | 'neg'; plusDay adds 24 h to end. Returns {status, ...}. */
  function duration(startSec, endSec, policy, plusDay){
    var e = endSec + (plusDay ? DAY : 0);
    var d = e - startSec, rolled = false;
    if(d < 0){
      if(policy === 'next'){ d += DAY; rolled = true; }
      else if(policy === 'ask'){ return {status:'ask', raw:d}; }
    }
    return {status:'ok', seconds:d, rolled:rolled || !!plusDay};
  }
  function metrics(sec, dp){
    return {
      parts: split(sec),
      totalSec: sec,
      totalMin: sec/60,
      decHours: sec/3600,
      decMin: sec/60,
      decDays: sec/DAY,
      fix: function(x){ return x.toFixed(dp); }
    };
  }
  return {clockToSec:clockToSec, split:split, clockStr:clockStr, words:words, duration:duration, metrics:metrics, DAY:DAY};
})();
/* ===== ENGINE:END ===== */

/* ===== ENGINE:BEGIN (pure functions, integer seconds) ===== */
var TD_Dates = (function(){
  var DAY = 86400;
  function isInt(n){ return typeof n === 'number' && isFinite(n) && Math.floor(n) === n; }
  function clockToSec(h, m, s, fmt, ap){
    if(!isInt(h) || !isInt(m) || !isInt(s)) return {ok:false, error:'Enter whole numbers for hour, minute and second.'};
    if(m < 0 || m > 59) return {ok:false, error:'Minutes must be 0 to 59.'};
    if(s < 0 || s > 59) return {ok:false, error:'Seconds must be 0 to 59.'};
    var h24;
    if(fmt === 12){
      if(h < 1 || h > 12) return {ok:false, error:'In 12-hour format the hour must be 1 to 12.'};
      h24 = h % 12 + (ap === 'PM' ? 12 : 0);
    } else {
      if(h < 0 || h > 23) return {ok:false, error:'In 24-hour format the hour must be 0 to 23.'};
      h24 = h;
    }
    return {ok:true, sec: h24*3600 + m*60 + s};
  }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  /* Epoch seconds (plain civil time, no zone) for a yyyy-mm-dd string plus seconds since midnight. */
  function stampToSec(dateStr, secOfDay){
    var mt = /^(\d{1,4})-(\d{2})-(\d{2})$/.exec(String(dateStr || ''));
    if(!mt) return {ok:false, error:'Enter a valid date.'};
    var y = +mt[1], mo = +mt[2], d = +mt[3];
    var dt = new Date(0); dt.setUTCFullYear(y, mo - 1, d); dt.setUTCHours(0, 0, 0, 0);
    if(dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d || y < 1)
      return {ok:false, error:'That date does not exist (' + dateStr + ').'};
    return {ok:true, sec: dt.getTime()/1000 + secOfDay, y:y, mo:mo, d:d};
  }
  function split(total){
    var neg = total < 0, a = Math.abs(total);
    return {neg:neg, days:Math.floor(a/DAY), h:Math.floor(a%DAY/3600), m:Math.floor(a%3600/60), s:a%60, total:total};
  }
  function words(p){
    return (p.neg ? '-' : '') + (p.days ? p.days + (p.days === 1 ? ' day ' : ' days ') : '') + p.h + 'h ' + p.m + 'm ' + p.s + 's';
  }
  function totalClock(total){
    var neg = total < 0, a = Math.abs(total);
    return (neg ? '-' : '') + pad(Math.floor(a/3600)) + ':' + pad(Math.floor(a%3600/60)) + ':' + pad(a%60);
  }
  /* policy: 'ask' | 'swap' | 'neg' */
  function duration(startSec, endSec, policy){
    var d = endSec - startSec;
    if(d < 0){
      if(policy === 'ask') return {status:'ask', raw:d};
      if(policy === 'swap') return {status:'ok', seconds:-d, swapped:true, startSec:endSec, endSec:startSec};
    }
    return {status:'ok', seconds:d, swapped:false, startSec:startSec, endSec:endSec};
  }
  function metrics(sec, dp){
    return {parts:split(sec), totalSec:sec, totalMin:sec/60, totalHours:sec/3600, totalWeeks:sec/604800,
      decDays:sec/DAY, decHours:sec/3600, fix:function(x){ return x.toFixed(dp); }};
  }
  function dim(y, m){ var d = new Date(0); d.setUTCFullYear(y, m + 1, 0); return d.getUTCDate(); }
  function fromEpoch(sec){ var d = new Date(sec*1000); return {y:d.getUTCFullYear(), mo:d.getUTCMonth(), d:d.getUTCDate(), sod:(sec%DAY+DAY)%DAY}; }
  /* Years, months, days + time from earlier to later epoch seconds (earlier <= later). */
  function calendar(a, b){
    var A = fromEpoch(a), B = fromEpoch(b);
    function anchor(n){
      var tot = A.y*12 + A.mo + n, y = Math.floor(tot/12), mo = tot - y*12, day = Math.min(A.d, dim(y, mo));
      var dt = new Date(0); dt.setUTCFullYear(y, mo, day); dt.setUTCHours(0,0,0,0);
      return dt.getTime()/1000 + A.sod;
    }
    var n = (B.y*12 + B.mo) - (A.y*12 + A.mo);
    while(n > 0 && anchor(n) > b) n--;
    var rem = b - anchor(n), p = split(rem);
    return {years:Math.floor(n/12), months:n%12, days:p.days, h:p.h, m:p.m, s:p.s};
  }
  return {clockToSec:clockToSec, stampToSec:stampToSec, split:split, words:words, totalClock:totalClock, duration:duration, metrics:metrics, calendar:calendar, DAY:DAY, pad:pad};
})();
/* ===== ENGINE:END ===== */

/* ===== ENGINE:BEGIN (pure functions, integer seconds) ===== */
var TD_Multi = (function(){
  var DAY = 86400, MAXV = 10000000;
  function isWhole(n){ return typeof n === 'number' && isFinite(n) && Math.floor(n) === n && n >= 0 && n <= MAXV; }
  function pad(n){ return (n < 10 ? '0' : '') + n; }
  /* Signed seconds for one row. h/m/s are whole non-negative numbers (empty counts as 0). */
  function rowSeconds(h, m, s, sign){
    h = (h === '' || h == null) ? 0 : h; m = (m === '' || m == null) ? 0 : m; s = (s === '' || s == null) ? 0 : s;
    if(!isWhole(h) || !isWhole(m) || !isWhole(s)) return {ok:false, error:'Use whole numbers of 0 or more.'};
    var t = h*3600 + m*60 + s;
    return {ok:true, sec: sign === '-' ? -t : t};
  }
  function split(total){
    var neg = total < 0, a = Math.abs(total);
    return {neg:neg, h:Math.floor(a/3600), m:Math.floor(a%3600/60), s:Math.round(a%60*1000)/1000, days:Math.floor(a/DAY), total:total};
  }
  function clock(total){
    var neg = total < 0, a = Math.abs(Math.round(total));
    return (neg ? '-' : '') + pad(Math.floor(a/3600)) + ':' + pad(Math.floor(a%3600/60)) + ':' + pad(a%60);
  }
  function words(total){ var p = split(total); return (p.neg ? '-' : '') + p.h + 'h ' + p.m + 'm ' + p.s + 's'; }
  /* Running totals: input array of signed seconds (null for invalid rows, which are skipped). */
  function running(list){
    var acc = 0, out = [], n = 0;
    list.forEach(function(v){
      if(v === null){ out.push(null); return; }
      acc += v; n++; out.push(acc);
    });
    return {runs:out, total:acc, count:n, avg: n ? acc/n : 0};
  }
  /* Parse one pasted entry into signed seconds. */
  function parse(str){
    var t = String(str).trim().toLowerCase().replace(/\u2212/g, '-');
    if(!t) return {ok:false, error:'empty'};
    var sign = 1;
    if(t[0] === '-'){ sign = -1; t = t.slice(1).trim(); } else if(t[0] === '+'){ t = t.slice(1).trim(); }
    var m = /^(\d+):(\d{1,2})(?::(\d{1,2}))?$/.exec(t);
    if(m){
      var h = +m[1], mi = +m[2], se = m[3] === undefined ? 0 : +m[3];
      if(mi > 59 || se > 59 || h > MAXV) return {ok:false, error:'invalid'};
      return {ok:true, sec: sign*(h*3600 + mi*60 + se)};
    }
    m = /^(?:(\d+)\s*(?:hours|hour|hrs|hr|h))?\s*(?:(\d+)\s*(?:minutes|minute|mins|min|m))?\s*(?:(\d+)\s*(?:seconds|second|secs|sec|s))?$/.exec(t);
    if(m && (m[1] !== undefined || m[2] !== undefined || m[3] !== undefined)){
      var v = (+m[1] || 0)*3600 + (+m[2] || 0)*60 + (+m[3] || 0);
      if(v > MAXV*3600) return {ok:false, error:'invalid'};
      return {ok:true, sec: sign*v};
    }
    return {ok:false, error:'invalid'};
  }
  function metrics(sec, dp){
    return {totalSec:sec, totalMin:sec/60, decHours:sec/3600, decDays:sec/DAY, fix:function(x){ return x.toFixed(dp); }};
  }
  function csvCell(v){
    var t = String(v);
    if(/^[=+\-@\t\r]/.test(t)) t = "'" + t;          /* block spreadsheet formula injection */
    return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }
  return {rowSeconds:rowSeconds, split:split, clock:clock, words:words, running:running, parse:parse, metrics:metrics, csvCell:csvCell, DAY:DAY, pad:pad};
})();
/* ===== ENGINE:END ===== */

/* ===== ENGINE:BEGIN (exact integer milliseconds using BigInt) ===== */
var TD_Units = (function(){
  var U = {ms:1n, s:1000n, min:60000n, h:3600000n, d:86400000n, w:604800000n};
  var NAMES = [['w','week','weeks'],['d','day','days'],['h','hour','hours'],['min','minute','minutes'],['s','second','seconds'],['ms','millisecond','milliseconds']];
  function pad(n, w){ var t = n.toString(); while(t.length < w) t = '0' + t; return t; }
  function group(big){ return big.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  /* Parse a non-negative decimal string times a unit (in ms) into exact integer ms, rounded half up. */
  function parseMs(str, unitMs){
    var t = String(str == null ? '' : str).trim();
    if(t === '') return {ok:true, ms:0n, empty:true};
    if(t.length > 40) return {ok:false, error:'That number is too long.'};
    var m = /^(\d*)\.?(\d*)$/.exec(t);
    if(!m || (m[1] === '' && m[2] === '')) return {ok:false, error:'Enter a plain number (digits and one decimal point). Negatives and exponents are not accepted.'};
    var k = m[2].length, scale = 10n ** BigInt(k), n = BigInt((m[1] || '0') + m[2]);
    return {ok:true, ms:(n*unitMs*2n + scale) / (2n*scale)};
  }
  /* Exact decimal text for ms / unitMs with dp places (half up). */
  function dec(ms, unitMs, dp, trim){
    var neg = ms < 0n, a = neg ? -ms : ms, sc = 10n ** BigInt(dp);
    var q = (a*sc*2n + unitMs) / (2n*unitMs), ip = q / sc, fp = q % sc;
    var f = dp ? pad(fp, dp) : '';
    if(trim) f = f.replace(/0+$/, '');
    return (neg ? '-' : '') + group(ip) + (f ? '.' + f : '');
  }
  /* Breakdown starting at largest unit key ('w','d','h','min'). Hours etc. are never wrapped above it. */
  function breakdown(ms, top){
    var rem = ms, out = [], on = false;
    NAMES.forEach(function(n){
      if(n[0] === top) on = true;
      if(!on) return;
      var u = U[n[0]], q = rem / u; rem = rem % u;
      if(q > 0n) out.push({key:n[0], q:q, label:q === 1n ? n[1] : n[2]});
    });
    return out;
  }
  function words(parts){ return parts.length ? parts.map(function(p){ return group(p.q) + ' ' + p.label; }).join(' ') : '0 seconds'; }
  function clock(ms){
    var h = ms / U.h, m = ms % U.h / U.min, s = ms % U.min / U.s, r = ms % U.s;
    return pad(h, 2) + ':' + pad(m, 2) + ':' + pad(s, 2) + (r > 0n ? '.' + pad(r, 3) : '');
  }
  function totals(ms, dp, trim){
    return NAMES.map(function(n){ return {key:n[0], name:n[2], value:dec(ms, U[n[0]], dp, trim)}; });
  }
  return {U:U, NAMES:NAMES, parseMs:parseMs, dec:dec, breakdown:breakdown, words:words, clock:clock, totals:totals, group:group};
})();
/* ===== ENGINE:END ===== */

/* ===== ENGINE:BEGIN (exact integer milliseconds using BigInt) ===== */
var TD_Decimal = (function(){
  var U = {ms:1n, s:1000n, min:60000n, h:3600000n, d:86400000n, w:604800000n};
  function pad(n, w){ var t = n.toString(); while(t.length < w) t = '0' + t; return t; }
  function group(big){ return big.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function parseMs(str, unitMs){
    var t = String(str == null ? '' : str).trim();
    if(t === '') return {ok:true, ms:0n, empty:true};
    if(t.length > 40) return {ok:false, error:'That number is too long.'};
    var m = /^(\d*)\.?(\d*)$/.exec(t);
    if(!m || (m[1] === '' && m[2] === '')) return {ok:false, error:'Enter a plain number (digits and one decimal point). Negatives and exponents are not accepted.'};
    var k = m[2].length, scale = 10n ** BigInt(k), n = BigInt((m[1] || '0') + m[2]);
    return {ok:true, ms:(n*unitMs*2n + scale) / (2n*scale)};
  }
  /* Exact decimal text of ms / unitMs with dp places, half up. */
  function dec(ms, unitMs, dp, trim){
    var a = ms < 0n ? -ms : ms, sc = 10n ** BigInt(dp);
    var q = (a*sc*2n + unitMs) / (2n*unitMs), ip = q / sc, fp = q % sc;
    var f = dp ? pad(fp, dp) : '';
    if(trim) f = f.replace(/0+$/, '');
    return (ms < 0n ? '-' : '') + group(ip) + (f ? '.' + f : '');
  }
  /* Percentage of totalMs with dp places. */
  function pct(ms, totalMs, dp){ return dec(ms*100n, totalMs, dp, false) + '%'; }
  /* Round ms to a multiple of inc: dir nearest (ties up) | up | down. */
  function roundTo(ms, inc, dir){
    if(inc <= 0n) return ms;
    if(dir === 'up') return (ms + inc - 1n) / inc * inc;
    if(dir === 'down') return ms / inc * inc;
    return (ms + inc/2n) / inc * inc;
  }
  function clock(ms, wholeSec){
    if(wholeSec) ms = roundTo(ms, 1000n, 'nearest');
    var h = ms / U.h, m = ms % U.h / U.min, s = ms % U.min / U.s, r = ms % U.s;
    return pad(h, 2) + ':' + pad(m, 2) + ':' + pad(s, 2) + (r > 0n ? '.' + pad(r, 3) : '');
  }
  function hms(ms, wholeSec){
    if(wholeSec) ms = roundTo(ms, 1000n, 'nearest');
    var h = ms / U.h, m = ms % U.h / U.min, s = ms % U.min / U.s, r = ms % U.s;
    return group(h) + ' h ' + m + ' m ' + (r > 0n ? s + '.' + pad(r, 3).replace(/0+$/, '') : s) + ' s';
  }
  return {U:U, parseMs:parseMs, dec:dec, pct:pct, roundTo:roundTo, clock:clock, hms:hms, group:group, pad:pad};
})();
/* ===== ENGINE:END ===== */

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
if(typeof module!=='undefined'&&module.exports){module.exports={TD_Times:TD_Times,TD_Dates:TD_Dates,TD_Multi:TD_Multi,TD_Units:TD_Units,TD_Decimal:TD_Decimal,TD_Report:TD_Report};}
