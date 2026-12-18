/* Shared page-side helpers for dice modes 02-08 (inlined after dice_engine.js): escaping, die tiles, probability chart. Global DUI. */
(function () {
  'use strict';
  var D = window.DICE;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function grp(n) { return Number(n).toLocaleString('en-US'); }
  function signed(m) { return m === 0 ? '' : (m > 0 ? '+' : '-') + Math.abs(m); }
  var PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  var POLY = { 4: '28,4 54,51 2,51', 8: '28,2 52,28 28,54 4,28', 10: '28,2 53,24 28,54 3,24', 12: '28,3 53,21 43,52 13,52 3,21', 20: '28,3 51,15 51,41 28,53 5,41 5,15' };
  function dieSvg(v, sides, extra) {
    var shape = POLY[sides] ? '<polygon points="' + POLY[sides] + '" class="dp"/>' : '<rect x="3" y="3" width="50" height="50" rx="11" class="dp"/>', body = '';
    if (sides === 6 && v >= 1 && v <= 6) body = PIPS[v].map(function (p) { return '<circle cx="' + (17 + (p % 3) * 11) + '" cy="' + (17 + Math.floor(p / 3) * 11) + '" r="4.2" class="dt"/>'; }).join('');
    else { var L = String(v).length, fs = L <= 1 ? 24 : L === 2 ? 21 : L === 3 ? 17 : L === 4 ? 14 : L === 5 ? 11.5 : 9.5, y = sides === 4 ? 43 : 28 + fs * 0.35; body = '<text x="28" y="' + y.toFixed(1) + '" text-anchor="middle" font-size="' + fs + '" class="dn">' + esc(v) + '</text>'; }
    return '<svg viewBox="0 0 56 56" width="56" height="56" focusable="false">' + shape + body + '</svg>';
  }
  /* kept: optional boolean array; dropped dice are drawn faded */
  function tiles(vals, sides, max, kept) {
    var h = '', n = Math.min(vals.length, max || 120), i;
    for (i = 0; i < n; i++) h += '<span class="die' + (kept && !kept[i] ? ' drop' : '') + '">' + dieSvg(vals[i], sides) + '</span>';
    if (vals.length > n) h += '<span class="more">+ ' + grp(vals.length - n) + ' more dice (listed in the table)</span>';
    return h;
  }
  function chart(d, hit) {
    var len = d.counts.length, bins = Math.min(len, 200), per = Math.ceil(len / bins), nb = Math.ceil(len / per), vals = [], j, mx = 0, b;
    for (b = 0; b < nb; b++) { var acc = 0n; for (j = b * per; j < Math.min(len, (b + 1) * per); j++) acc += d.counts[j]; var p = D.toNumber(acc, d.total); vals.push(p); if (p > mx) mx = p; }
    var W = 600, H = 170, pl = 8, pr = 8, pt = 8, pb = 26, bw = (W - pl - pr) / nb, bars = '', hb = hit == null || typeof hit === 'object' ? -1 : Math.floor((hit - d.min) / per), r0 = typeof hit === 'object' && hit ? Math.floor((hit[0] - d.min) / per) : 1, r1 = typeof hit === 'object' && hit ? Math.floor((hit[1] - d.min) / per) : 0;
    for (b = 0; b < nb; b++) { var h = mx ? Math.max(1, (vals[b] / mx) * (H - pt - pb)) : 0; bars += '<rect x="' + (pl + b * bw + (bw > 3 ? 0.5 : 0)).toFixed(2) + '" y="' + (H - pb - h).toFixed(2) + '" width="' + Math.max(0.6, bw - (bw > 3 ? 1 : 0)).toFixed(2) + '" height="' + h.toFixed(2) + '" class="' + (b === hb || (b >= r0 && b <= r1) ? 'bh' : 'bb') + '"/>'; }
    var lo = d.min, hi = lo + len - 1, mid = Math.round((lo + hi) / 2 * 10) / 10;
    return '<svg class="dchart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Probability of each total from ' + lo + ' to ' + hi + (hit != null ? (typeof hit === 'object' ? '; the selected range ' + hit[0] + ' to ' + hit[1] + ' is highlighted' : '; your total ' + hit + ' is highlighted') : '') + '.">' + bars + '<line x1="' + pl + '" y1="' + (H - pb) + '" x2="' + (W - pr) + '" y2="' + (H - pb) + '" class="axl"/><text x="' + pl + '" y="' + (H - 8) + '" class="ax">' + grp(lo) + '</text><text x="' + (W / 2) + '" y="' + (H - 8) + '" text-anchor="middle" class="ax">' + grp(mid) + '</text><text x="' + (W - pr) + '" y="' + (H - 8) + '" text-anchor="end" class="ax">' + grp(hi) + '</text></svg>';
  }
  function copyText(t, note) {
    var done = function () { note.textContent = 'Result copied.'; }, fail = function () { note.textContent = 'Copy was blocked. Select the results and copy them manually.'; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(done, fail);
    else { var ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { fail(); } document.body.removeChild(ta); }
  }
  function histList(el, modeKey) {
    var hist = D.makeHistory(), a = hist.load().slice(0, 10);
    if (!a.length) { el.innerHTML = '<p class="empty">Your last ten rolls will appear here. They are kept only in this browser and are shared by all dice modes.</p>'; return; }
    el.innerHTML = '<ol class="hl">' + a.map(function (x) { var vv = x.values.length > 12 ? x.values.slice(0, 12).join(', ') + ', ...' : x.values.join(', '); return '<li><b>' + esc(x.expr) + '</b> <span class="hv">[' + esc(vv) + ']</span> = <b>' + esc(x.totalText || x.total) + '</b> <time>' + esc(new Date(x.t).toLocaleTimeString()) + '</time></li>'; }).join('') + '</ol><div class="btns"><button type="button" id="hclear">Clear history</button></div>';
    el.querySelector('#hclear').onclick = function () { hist.clear(); histList(el, modeKey); };
  }
  window.DUI = { esc: esc, grp: grp, signed: signed, dieSvg: dieSvg, tiles: tiles, chart: chart, copyText: copyText, histList: histList };
})();
