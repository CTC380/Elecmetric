/* Elecmetric Hours Calculator: shared page helpers (window.HC). Used by every mode page client. No network access; history is kept only in this browser's localStorage. */
var HC = (function () {
  'use strict';
  var H = HOURS;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function stat(k, v, sub) { return '<div class="st"><div class="sk">' + esc(k) + '</div><div class="sv">' + esc(v) + '</div>' + (sub ? '<div class="sk">' + esc(sub) + '</div>' : '') + '</div>'; }
  function stats(arr) { return '<div class="stats">' + arr.map(function (a) { return stat(a[0], a[1], a[2]); }).join('') + '</div>'; }
  function notes(arr) { return arr && arr.length ? '<ul class="hnotes">' + arr.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : ''; }
  function steps(el, arr) { el.innerHTML = arr && arr.length ? '<ol class="steps">' + arr.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>' : '<p class="note">Enter valid values to see the working.</p>'; }
  function verify(el, arr) { el.innerHTML = arr && arr.length ? '<ul class="vl">' + arr.map(function (v) { return '<li>' + (v[1] ? '✓ ' : '✗ ') + esc(v[0]) + '</li>'; }).join('') + '</ul>' : '<p class="note">Checks run when the inputs are valid.</p>'; }
  function hist(key) {
    var k = 'em-hours-' + key;
    return {
      list: function () { try { var a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
      add: function (t) { try { var a = this.list().filter(function (x) { return x !== t; }); a.unshift(t); localStorage.setItem(k, JSON.stringify(a.slice(0, 10))); } catch (e) { } },
      clear: function () { try { localStorage.removeItem(k); } catch (e) { } }
    };
  }
  function copy(text, note) {
    var done = function (m) { if (note) note.textContent = m; };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { done('Copied.'); }, function () { fb(); }); else fb();
    function fb() { try { var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var ok = document.execCommand('copy'); document.body.removeChild(t); done(ok ? 'Copied.' : 'Copy failed. Select the text and copy it manually.'); } catch (e) { done('Copy failed. Select the text and copy it manually.'); } }
  }
  function download(name, text, type) {
    try { var b = new Blob([text], { type: type || 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); } catch (e) { }
  }
  function nowClock(fmt) { var d = new Date(), h = d.getHours(), m = d.getMinutes(); return fmt === '24' ? { text: H.pad(h) + ':' + H.pad(m), ap: 'am' } : { text: ((h % 12) || 12) + ':' + H.pad(m), ap: h < 12 ? 'am' : 'pm' }; }
  function nowDate() { var d = new Date(); return d.getFullYear() + '-' + H.pad(d.getMonth() + 1) + '-' + H.pad(d.getDate()); }
  /* write seconds-after-midnight into a clock input (+ AM/PM select) in the given format */
  function setClock(inp, ap, sec, fmt) { if (fmt === '24') { inp.value = H.fmtClock(sec, '24'); } else { var t = H.fmtClock(sec, '12').split(' '); inp.value = t[0]; if (ap) ap.value = t[1].toLowerCase(); } }
  /* re-express a clock field in a new format, if it currently parses */
  function reformat(inp, ap, from, to) { var p = H.parseClock(inp.value, from, ap ? ap.value : 'am', 'Time'); if (p.ok) setClock(inp, ap, p.sec, to); }
  function toggleAp(fmt, aps) { aps.forEach(function (a) { if (a) a.hidden = fmt === '24'; }); }
  function mark(ids, on) { ids.forEach(function (id) { var e = $(id); if (e) { if (on) e.classList.add('bad'); else e.classList.remove('bad'); } }); }
  function debounce(fn, ms) { var t = 0; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }
  function histUI(h, el) {
    function draw() { var l = h.list(); el.innerHTML = l.length ? '<ul class="vl">' + l.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul><div class="ns-act"><button type="button" class="btn2" data-act="clearhist">Clear history</button></div><p class="note">Stored only in this browser. Nothing is sent to Elecmetric.</p>' : '<p class="note">No calculations saved yet. Results are stored only in this browser.</p>'; }
    el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-act="clearhist"]'); if (b) { h.clear(); draw(); } });
    draw(); return draw;
  }
  return { $: $, esc: esc, stat: stat, stats: stats, notes: notes, steps: steps, verify: verify, hist: hist, histUI: histUI, copy: copy, download: download, nowClock: nowClock, nowDate: nowDate, setClock: setClock, reformat: reformat, toggleAp: toggleAp, mark: mark, debounce: debounce };
})();
