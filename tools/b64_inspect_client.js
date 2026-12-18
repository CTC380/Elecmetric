/* Elecmetric Base64 toolkit, Mode 09 (Binary & Text Encoding Inspector): page script. Needs B64 (base64_engine.js) and B64INSP (b64_inspect_engine.js).
   Everything stays in this page: nothing is stored or sent, and the bytes are only ever shown as escaped text, never rendered, opened or run. */
(function () {
  'use strict';
  var B = window.B64, I = window.B64INSP;
  function $(id) { return document.getElementById(id); }
  var kindEl = $('ns-dir'), csEl = $('ns-cs'), inEl = $('ns-in'), fileEl = $('ns-file'), qEl = $('ns-q'), errEl = $('ns-err'), statsEl = $('ns-stats'), outEl = $('ns-out'), noteEl = $('ns-note'), dropT = $('ns-drop-t');
  var S = { bytes: null, name: '', off: 0, tok: 0 }, PAGE = 1024, VIEWMAX = 65536;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function F(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function status(kind, msg) { errEl.textContent = msg || ''; errEl.className = 'note ns-msg' + (kind === 'ok' ? ' okm' : kind === 'info' ? ' infom' : ''); }
  function say(m) { noteEl.textContent = ''; setTimeout(function () { noteEl.textContent = m; }, 30); }
  function table(head, rows, label) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(label) + '"><table class="ns-t"><thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>' + rows.join('') + '</tbody></table></div>'; }
  function vis(s) { return String(s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028\u2029\ufeff]/g, function (c) { var n = c.charCodeAt(0); return n === 10 ? '↵' : n === 9 ? '→' : '·'; }); }
  function sync() { var t = kindEl.value === 'text'; $('ns-csw').hidden = !t; qEl.textContent = 'Inspect: ' + ({ b64: 'Base64 (standard)', b64url: 'Base64URL', hex: 'hexadecimal bytes', text: 'text' })[kindEl.value] + (S.name ? ' · file ' + S.name : ''); inEl.placeholder = ({ b64: 'Paste Base64, for example SGVsbG8sIFdvcmxkIQ==', b64url: 'Paste Base64URL, for example -_8', hex: 'Paste hexadecimal bytes, for example 48 65 6C 6C 6F', text: 'Type or paste text' })[kindEl.value]; }
  function dump() {
    var b = S.bytes, rows = I.hexDump(b, S.off, PAGE), end = Math.min(b.length, S.off + PAGE);
    $('ns-dump').innerHTML = '<pre class="al" tabindex="0">' + rows.map(function (r) { return ('00000000' + r.off.toString(16).toUpperCase()).slice(-8) + '  ' + r.hex.slice(0, 8).join(' ') + '  ' + r.hex.slice(8).join(' ') + '  |' + esc(r.ascii) + '|'; }).join('\n') + '</pre><div class="ns-act"><button type="button" class="btn2" data-act="prev"' + (S.off <= 0 ? ' disabled' : '') + '>Previous ' + PAGE + ' bytes</button><button type="button" class="btn2" data-act="next"' + (end >= b.length ? ' disabled' : '') + '>Next ' + PAGE + ' bytes</button><span class="note">Bytes ' + F(S.off + 1) + ' to ' + F(end) + ' of ' + F(b.length) + '</span></div>';
  }
  function show(res) {
    var b = res.bytes, st = I.stats(b), head = b.subarray(0, VIEWMAX), vw = I.views(head, 1500), u8 = vw[0], cps, g, kind = kindEl.value, nn = res.notes || [], big = b.length > 1000000, cut = b.length > VIEWMAX, txt;
    S.bytes = b; S.off = 0;
    statsEl.innerHTML = '<div class="b64st">' + [['Bytes', F(st.length)], ['Distinct byte values', F(st.distinct)], ['Entropy', st.entropy.toFixed(3) + ' bits/byte'], ['Printable ASCII + tab/CR/LF', st.length ? (Math.round(st.textLike / st.length * 1000) / 10) + '%' : '0%'], ['Bytes ≥ 0x80', F(st.high)], ['NUL (0x00) bytes', F(st.nul)], ['Line endings', 'LF ' + F(st.lf) + ' · CRLF ' + F(st.crlf) + ' · CR ' + F(st.cr)], ['Base64 length', F(st.b64Padded) + ' padded · ' + F(st.b64Unpadded) + ' unpadded']].map(function (x) { return '<div class="st"><div class="sk">' + esc(x[0]) + '</div><div class="sv">' + esc(x[1]) + '</div></div>'; }).join('') + '</div>';
    $('ns-notes').innerHTML = '<ul class="hnotes">' + [st.signature ? 'File signature: ' + st.signature + '.' : (st.nul ? 'No known file signature, and NUL bytes are present, so this looks like binary data.' : 'No known file signature.'), st.bom ? 'Starts with a ' + st.bom + '.' : '', cut ? 'The text views and code points below use the first ' + F(VIEWMAX) + ' bytes only.' : ''].concat(nn).filter(Boolean).map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    dump();
    $('ns-views').innerHTML = table(['Read as', 'Valid?', 'Text (control characters shown as markers)'], vw.map(function (v) { return '<tr><td>' + esc(v.name) + '</td><td>' + (v.valid ? '✓ yes' : '✗ no') + '</td><td class="r">' + esc(vis(v.text)) + (v.cut ? '…' : '') + (v.valid ? '' : '<br><span class="note">' + esc(v.error) + ' Shown with U+FFFD where bytes are invalid.</span>') + '</td></tr>'; }), 'text views');
    txt = kind === 'text' ? inEl.value : (u8.valid ? B.decodeText(head, 'utf-8').text : '');
    cps = txt ? I.codePoints(txt, 48) : [];
    $('ns-cps').innerHTML = cps.length ? table(['#', 'Character', 'UTF-8 bytes', 'UTF-16 units'], cps.map(function (r) { return '<tr><td>' + r.index + '</td><td class="r">' + esc(r.label) + '</td><td class="r">' + esc(r.utf8) + '</td><td class="r">' + esc(r.utf16) + '</td></tr>'; }), 'code points') + (cps.more ? '<p class="note">The first 48 characters are shown.</p>' : '') : '<p class="note">' + (u8.valid ? 'There is no text to list.' : 'These bytes are not valid UTF-8 text, so there are no characters to list.') + '</p>';
    g = B.groups(b.subarray(0, 36), { variant: kind === 'b64url' ? 'url' : 'std', pad: true }, 12);
    $('ns-grp').innerHTML = g.length ? table(['Bytes (hex)', 'Bits', '6-bit groups', 'Characters'], g.map(function (x) { return '<tr><td class="r">' + esc(x.hex) + '</td><td class="r">' + esc(x.bits) + '</td><td class="r">' + esc(x.six.join(' ')) + '</td><td class="r">' + esc(x.chars) + '</td></tr>'; }), '3-byte groups') + (b.length > 36 ? '<p class="note">The first 12 groups (36 bytes) are shown.</p>' : '') : '<p class="note">There are no bytes.</p>';
    $('ns-re').innerHTML = big ? '<p class="note">With ' + F(b.length) + ' bytes the re-encoded forms are very long, so only their lengths are shown: ' + F(st.b64Padded) + ' characters padded, ' + F(st.b64Unpadded) + ' unpadded.</p>' : table(['Form', 'Value', ''], I.reencode(b).map(function (r, i) { return '<tr><td>' + esc(r[0]) + '</td><td class="r">' + (r[1].length > 400 ? esc(r[1].slice(0, 400)) + '…' : esc(r[1])) + '</td><td><button type="button" class="btn2" data-act="copy" data-i="' + i + '">Copy</button></td></tr>'; }), 're-encoded forms');
    $('ns-res').hidden = false;
  }
  function run() {
    sync();
    if (S.name && !inEl.value) { return; }
    var t = inEl.value, r;
    if (!t) { $('ns-res').hidden = true; S.bytes = null; status('', 'Paste Base64, Base64URL, hex or text, or choose a file, and every view appears below.'); return; }
    if (t.length > B.MAX_B64_CHARS) { $('ns-res').hidden = true; status('err', 'That is ' + F(t.length) + ' characters; the limit is ' + F(B.MAX_B64_CHARS) + '. Choose it as a file instead.'); return; }
    r = I.parse(kindEl.value, t, { charset: csEl.value });
    if (!r.ok) { $('ns-res').hidden = true; S.bytes = null; status('err', r.error); inEl.classList.add('bad'); inEl.setAttribute('aria-invalid', 'true'); return; }
    inEl.classList.remove('bad'); inEl.removeAttribute('aria-invalid');
    status('ok', F(r.bytes.length) + ' byte' + (r.bytes.length === 1 ? '' : 's') + ' read' + (r.notes.length ? ' (' + r.notes.join(' ') + ')' : '') + '.'); show(r);
  }
  function loadFile(f) {
    var tok = ++S.tok, rd;
    if (!f) return;
    if (f.size > B.MAX_FILE_BYTES) { status('err', f.name + ' is ' + B.humanSize(f.size) + '; the limit is ' + B.humanSize(B.MAX_FILE_BYTES) + '.'); return; }
    rd = new FileReader(); rd.onload = function () { if (tok !== S.tok) return; S.name = B.sanitizeFilename(f.name, 'file').name; inEl.value = ''; dropT.textContent = f.name + ' (' + B.humanSize(f.size) + ') — choose another file'; sync(); status('ok', 'Read ' + B.humanSize(f.size) + ' from ' + S.name + '.'); show({ bytes: new Uint8Array(rd.result), notes: [] }); };
    rd.onerror = function () { status('err', 'The browser could not read ' + f.name + '.'); }; rd.readAsArrayBuffer(f);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest ? e.target.closest('[data-act]') : null, a, t;
    if (!b || !$('ns').contains(b)) return; a = b.getAttribute('data-act');
    if (a === 'sample') { S.name = ''; dropT.textContent = 'Choose a file'; kindEl.value = 'b64'; inEl.value = 'SGVsbG8sIOKCrCDwn5iA'; run(); }
    else if (a === 'clear') { S.name = ''; S.tok++; fileEl.value = ''; dropT.textContent = 'Choose a file'; inEl.value = ''; run(); }
    else if (a === 'prev' && S.bytes) { S.off = Math.max(0, S.off - PAGE); dump(); }
    else if (a === 'next' && S.bytes) { S.off = Math.min(S.bytes.length, S.off + PAGE); dump(); }
    else if (a === 'copy' && S.bytes) { t = I.reencode(S.bytes)[+b.getAttribute('data-i')][1]; if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { say('Copied.'); }, function () { say('Copy failed.'); }); else say('Copy is not available here; select the text.'); }
  });
  kindEl.addEventListener('change', function () { S.name = ''; dropT.textContent = 'Choose a file'; run(); }); csEl.addEventListener('change', run);
  inEl.addEventListener('input', function () { if (S.name) { S.name = ''; S.tok++; dropT.textContent = 'Choose a file'; } run(); });
  fileEl.addEventListener('change', function () { loadFile(fileEl.files && fileEl.files[0]); });
  run();
})();
