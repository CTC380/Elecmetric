/* Elecmetric Time Duration engine, Mode 05 (Decimal). Global: TD_Decimal. Extracted verbatim from modes/td-mode-05-decimal-duration.html, only the global name differs. */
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
if(typeof module!=='undefined'&&module.exports){module.exports=TD_Decimal;}
