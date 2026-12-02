/* Elecmetric Word Counter: page script (Text Tools 01). Inlined by tools/wordcount_page.js after tools/textstats_engine.js. Nothing typed here is sent anywhere or stored. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, T = window.TXTS, ta = $('ns-text'), out = $('ns-out'), det = $('ns-details'), rules = $('ns-rules'), err = $('ns-err'), timer = 0;
  var SAMPLE = 'Electrical engineering covers power systems, motors and transformers. Dr. Sharma checks the cable size for a 3.14 kW load.\n\nA second paragraph starts here. How many words does it have?';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function n(x) { return Number(x).toLocaleString('en-US'); }
  function note(t) { $('ns-note').textContent = t; }
  function copy(t) { var d = function () { note('Copied'); }; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(d, d); else { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(a); d(); } }
  function opts() {
    var rr = parseFloat($('ns-rr').value), sr = parseFloat($('ns-sr').value), bad = [];
    if (!(rr >= 1 && rr <= 5000)) { bad.push('Reading rate must be 1 to 5000 words per minute; ' + T.DEFAULT_READ + ' is used.'); rr = T.DEFAULT_READ; }
    if (!(sr >= 1 && sr <= 5000)) { bad.push('Speaking rate must be 1 to 5000 words per minute; ' + T.DEFAULT_SPEAK + ' is used.'); sr = T.DEFAULT_SPEAK; }
    err.textContent = bad.join(' ');
    return { method: $('ns-method').value, locale: $('ns-locale').value || undefined, readWpm: rr, speakWpm: sr };
  }
  function selected() { var s = ta.selectionStart, e = ta.selectionEnd; return (typeof s === 'number' && e > s) ? ta.value.slice(s, e) : ''; }
  var TILES = [['words', 'Words'], ['characters', 'Characters'], ['charactersNoSpace', 'Characters without spaces'], ['sentences', 'Sentences'], ['paragraphs', 'Paragraphs'], ['lines', 'Lines'], ['readTime', 'Reading time'], ['speakTime', 'Speaking time']];
  var ROWS = [['Words', 'words'], ['Characters (with spaces and line breaks)', 'characters'], ['Characters without whitespace', 'charactersNoSpace'], ['Unicode code points', 'codePoints'], ['UTF-8 bytes', 'utf8Bytes'], ['Sentences', 'sentences'], ['Paragraphs', 'paragraphs'], ['Lines', 'lines'], ['Non-empty lines', 'nonEmptyLines'], ['Average word length (letters)', 'avgWordLength'], ['Average sentence length (words)', 'avgSentenceLength'], ['Reading time', 'readTime'], ['Speaking time', 'speakTime']];
  function val(r, k) { var v = r[k]; return typeof v === 'number' ? n(v) : v; }
  function summary(r, s) {
    var lines = ROWS.map(function (x) { return x[0] + ': ' + val(r, x[1]); });
    if (s) lines.push('', 'Selection: ' + n(s.words) + ' words, ' + n(s.characters) + ' characters, ' + n(s.charactersNoSpace) + ' characters without spaces');
    lines.push('', 'Method: ' + r.methodLabel, 'Reading rate ' + r.readWpm + ' and speaking rate ' + r.speakWpm + ' words per minute');
    return lines.join('\n');
  }
  var last = null;
  function render() {
    var o = opts(), r = T.analyse(ta.value, o);
    if (!r.ok) { err.textContent = r.error; out.innerHTML = ''; det.innerHTML = ''; return; }
    var sel = selected(), s = sel ? T.analyse(sel, o) : null; last = { r: r, s: s };
    out.innerHTML = '<div class="wc-tiles">' + TILES.map(function (t) { return '<div class="wc-tile"><div class="wc-v">' + esc(val(r, t[0])) + '</div><div class="wc-k">' + t[1] + '</div>' + (s ? '<div class="wc-s">Selection: ' + esc(val(s, t[0])) + '</div>' : '') + '</div>'; }).join('') + '</div>';
    det.innerHTML = '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: all counts"><table><thead><tr><th>Measurement</th><th>Text</th>' + (s ? '<th>Selection</th>' : '') + '</tr></thead><tbody>' + ROWS.map(function (x) { return '<tr><td>' + x[0] + '</td><td class="n">' + esc(val(r, x[1])) + '</td>' + (s ? '<td class="n">' + esc(val(s, x[1])) + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table></div>';
    rules.innerHTML = '<ul><li><b>Word rule:</b> ' + esc(r.methodLabel) + '.</li><li><b>Language setting:</b> ' + esc(r.locale) + (r.segmenter ? '' : ' (not available in this browser)') + '.</li><li><b>Line endings:</b> CRLF and CR are read as LF before counting.</li><li><b>Rates:</b> reading ' + r.readWpm + ' and speaking ' + r.speakWpm + ' words per minute.</li>' + r.notes.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
  }
  function later() { clearTimeout(timer); if (ta.value.length > 200000) timer = setTimeout(render, 160); else render(); }
  ta.addEventListener('input', later);
  ['keyup', 'mouseup', 'touchend', 'select'].forEach(function (ev) { ta.addEventListener(ev, render); });
  document.addEventListener('selectionchange', function () { if (document.activeElement === ta) render(); });
  Array.prototype.forEach.call($('ns').querySelectorAll('select,input[type=number]'), function (el) { el.addEventListener('input', render); el.addEventListener('change', render); });
  $('ns').addEventListener('click', function (e) {
    var b = e.target.closest('button'), a; if (!b) return; a = b.dataset.act;
    if (a === 'copytext') { copy(ta.value); }
    else if (a === 'copyres' && last) { copy(summary(last.r, last.s)); }
    else if (a === 'clear') { ta.value = ''; render(); ta.focus(); }
    else if (a === 'sample') { ta.value = SAMPLE; render(); ta.focus(); }
    else if (a === 'reset') { $('ns-method').selectedIndex = 0; $('ns-locale').selectedIndex = 0; $('ns-rr').value = T.DEFAULT_READ; $('ns-sr').value = T.DEFAULT_SPEAK; render(); }
  });
  render();
})();
