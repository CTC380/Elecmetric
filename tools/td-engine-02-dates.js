/* Elecmetric Time Duration engine, Mode 02 (Dates). Global: TD_Dates. Extracted verbatim from modes/td-mode-02-time-between-two-dates.html, only the global name differs. */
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
if(typeof module!=='undefined'&&module.exports){module.exports=TD_Dates;}
