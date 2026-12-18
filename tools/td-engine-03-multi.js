/* Elecmetric Time Duration engine, Mode 03 (Multi). Global: TD_Multi. Extracted verbatim from modes/td-mode-03-multiple-durations.html, only the global name differs. */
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
if(typeof module!=='undefined'&&module.exports){module.exports=TD_Multi;}
