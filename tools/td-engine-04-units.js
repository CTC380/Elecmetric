/* Elecmetric Time Duration engine, Mode 04 (Units). Global: TD_Units. Extracted verbatim from modes/td-mode-04-duration-breakdown.html, only the global name differs. */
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
if(typeof module!=='undefined'&&module.exports){module.exports=TD_Units;}
