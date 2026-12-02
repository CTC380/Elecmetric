/* Elecmetric Character Counter: page script (Text Tools 02). Inlined by tools/charcount_page.js after tools/textstats_engine.js. Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, T = window.TXTS, ta = $('ns-text'), out = $('ns-out'), det = $('ns-details'), fq = $('ns-freq'), lim = $('ns-limitout'), err = $('ns-err'), timer = 0, last = null;
  var SAMPLE = 'Electrical engineering: 3.14 kW, 230 V, caf\u00e9 \u20ac5 \u{1F600}\nSecond line with a tab:\tdone.';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function n(x) { return Number(x).toLocaleString('en-US'); }
  function copy(t) { var d = function () { $('ns-note').textContent = 'Copied'; }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function opts() { var l = $('ns-limit').value.trim(), t = parseInt($('ns-top').value, 10); err.textContent = ''; if (l !== '' && !(Number(l) >= 0 && isFinite(Number(l)))) { err.textContent = 'The limit must be a number of 0 or more.'; l = ''; } if (!(t >= 1 && t <= 50)) { if ($('ns-top').value !== '') err.textContent = (err.textContent + ' Rows must be 1 to 50; 10 is used.').trim(); t = 10; } return { limit: l, unit: $('ns-unit').value, top: t, ignoreCase: $('ns-case').checked }; }
  function selected() { var s = ta.selectionStart, e = ta.selectionEnd; return (typeof s === 'number' && e > s) ? ta.value.slice(s, e) : ''; }
  var TILES = [['characters', 'Characters'], ['charactersNoSpace', 'Without spaces'], ['codePoints', 'Code points'], ['utf8Bytes', 'UTF-8 bytes']];
  var ROWS = [['Characters (with spaces and line breaks)', function (r) { return r.characters; }], ['Characters without spaces and line breaks', function (r) { return r.charactersNoSpace; }], ['Characters without line breaks', function (r) { return r.charactersNoLineBreaks; }], ['Unicode code points', function (r) { return r.codePoints; }], ['UTF-16 code units (JavaScript length)', function (r) { return r.utf16Units; }], ['UTF-8 bytes', function (r) { return r.utf8Bytes; }], ['UTF-16 bytes', function (r) { return r.utf16Bytes; }], ['Letters', function (r) { return r.kinds.letters; }], ['  Uppercase', function (r) { return r.kinds.upper; }], ['  Lowercase', function (r) { return r.kinds.lower; }], ['Digits', function (r) { return r.kinds.digits; }], ['Other numbers', function (r) { return r.kinds.otherNumbers; }], ['Punctuation', function (r) { return r.kinds.punctuation; }], ['Symbols (including emoji)', function (r) { return r.kinds.symbols; }], ['Spaces', function (r) { return r.kinds.spaces; }], ['Tabs', function (r) { return r.kinds.tabs; }], ['Line breaks', function (r) { return r.kinds.lineBreaks; }], ['Other whitespace', function (r) { return r.kinds.otherWhitespace; }], ['Other (marks, controls)', function (r) { return r.kinds.other; }], ['ASCII code points', function (r) { return r.kinds.ascii; }], ['Non-ASCII code points', function (r) { return r.kinds.nonAscii; }], ['Different characters used', function (r) { return r.unique; }]];
  function shown(c) { return c === '\n' ? '\u21b5' : c === '\t' ? '\u21e5' : c === ' ' ? '\u2423' : c; }
  function render() {
    var o = opts(), r = T.charStats(ta.value, o);
    if (!r.ok) { err.textContent = r.error; out.innerHTML = det.innerHTML = fq.innerHTML = lim.innerHTML = ''; return; }
    var sel = selected(), s = sel ? T.charStats(sel, { top: 1 }) : null; last = { r: r, s: s };
    out.innerHTML = '<div class="wc-tiles">' + TILES.map(function (t) { return '<div class="wc-tile"><div class="wc-v">' + n(r[t[0]]) + '</div><div class="wc-k">' + t[1] + '</div>' + (s ? '<div class="wc-s">Selection: ' + n(s[t[0]]) + '</div>' : '') + '</div>'; }).join('') + '</div>';
    if (r.limit) { var L = r.limit, u = L.unit === 'bytes' ? 'UTF-8 bytes' : L.unit === 'utf16' ? 'UTF-16 units' : 'characters'; lim.innerHTML = '<p class="wc-lim ' + (L.over ? 'bad' : 'ok') + '" role="status"><b>' + n(L.used) + ' of ' + n(L.value) + ' ' + u + '.</b> ' + (L.over ? n(-L.remaining) + ' over the limit.' : n(L.remaining) + ' left.') + '</p>'; } else lim.innerHTML = '<p class="note">Enter a limit to see how many characters or bytes are left.</p>';
    det.innerHTML = '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: all counts"><table><thead><tr><th>Measurement</th><th>Text</th>' + (s ? '<th>Selection</th>' : '') + '</tr></thead><tbody>' + ROWS.map(function (x) { return '<tr><td>' + esc(x[0]).replace(/^ +/, '&nbsp;&nbsp;') + '</td><td class="n">' + n(x[1](r)) + '</td>' + (s ? '<td class="n">' + n(x[1](s)) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>';
    fq.innerHTML = r.frequency.length ? '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: most used characters"><table><thead><tr><th>Character</th><th>Name</th><th>Count</th><th>Share</th></tr></thead><tbody>' + r.frequency.map(function (x) { return '<tr><td><code>' + esc(shown(x.ch)) + '</code></td><td>' + esc(x.name) + '</td><td class="n">' + n(x.n) + '</td><td class="n">' + x.pct + '%</td></tr>'; }).join('') + '</tbody></table></div>' : '<p class="note">Type some text to see the most used characters.</p>';
  }
  function later() { clearTimeout(timer); if (ta.value.length > 200000) timer = setTimeout(render, 160); else render(); }
  ta.addEventListener('input', later);
  ['keyup', 'mouseup', 'touchend', 'select'].forEach(function (ev) { ta.addEventListener(ev, render); });
  document.addEventListener('selectionchange', function () { if (document.activeElement === ta) render(); });
  Array.prototype.forEach.call($('ns').querySelectorAll('select,input[type=number],input[type=checkbox],input[type=text]'), function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'), a; if (!b) return; a = b.dataset.act;
    if (b.dataset.limit) { $('ns-limit').value = b.dataset.limit; $('ns-unit').value = b.dataset.unit; render(); return; }
    if (a === 'copytext') copy(ta.value);
    else if (a === 'copyres' && last) copy(ROWS.map(function (x) { return x[0].trim() + ': ' + x[1](last.r); }).join('\n'));
    else if (a === 'clear') { ta.value = ''; render(); ta.focus(); }
    else if (a === 'sample') { ta.value = SAMPLE; render(); ta.focus(); }
    else if (a === 'reset') { $('ns-limit').value = ''; $('ns-unit').selectedIndex = 0; $('ns-top').value = 10; $('ns-case').checked = false; render(); }
  });
  render();
})();
