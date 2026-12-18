/* Elecmetric Time Duration engine, Mode 01 (Times). Global: TD_Times. Extracted verbatim from modes/td-mode-01-time-between-two-times.html, only the global name differs. */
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
if(typeof module!=='undefined'&&module.exports){module.exports=TD_Times;}
