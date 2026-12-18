/* Elecmetric Base64 toolkit, Mode 03 (File to Base64 and Base64 to File): page script. Needs the global B64 (tools/base64_engine.js).
   Files are read in this browser only (File.arrayBuffer) and never uploaded. Nothing is stored (no localStorage, history or cookies). Decoded files are only offered as a download:
   they are never opened, rendered or run by this page, and text previews are shown as escaped text. A file type is never assumed from a name: the decoded bytes are checked against file signatures. */
(function () {
  'use strict';
  var B = window.B64;
  function $(id) { return document.getElementById(id); }
  var dirEl = $('ns-dir'), fileEl = $('ns-file'), fmtEl = $('ns-fmt'), padEl = $('ns-pad'), wrapEl = $('ns-wrap'), inEl = $('ns-in'), tfileEl = $('ns-tfile'), dfmtEl = $('ns-dfmt'), profEl = $('ns-prof'), fnameEl = $('ns-fname'), extEl = $('ns-ext'), mimeEl = $('ns-mime'), outEl = $('ns-out');
  function sz(x) { return x < 1024 ? fmt(x) + ' bytes' : B.humanSize(x) + ' (' + fmt(x) + ' bytes)'; }
  var qEl = $('ns-q'), errEl = $('ns-err'), actEl = $('ns-erract'), statsEl = $('ns-stats'), notesEl = $('ns-notes'), infoEl = $('ns-info'), stepsEl = $('ns-steps'), verEl = $('ns-verify'), noteEl = $('ns-note'), dropEl = $('ns-drop'), dropT = $('ns-drop-t');
  var MAXB64 = Math.ceil(B.MAX_FILE_BYTES / 3) * 4 + 4, MARK = '[loaded from a text file, not shown: ';
  var S = { bytes: null, meta: null, out: '', big: null, dec: null, busy: 0 };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function plural(n, w) { return fmt(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function pct(a, b) { if (!b) return '–'; var p = Math.round((a - b) / b * 10000) / 100; return (p > 0 ? '+' : '') + p.toFixed(2) + '%'; }
  function cut(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 12) + '…' + s.slice(-10) : s; }
  function binStr(bytes) { var p = [], i; for (i = 0; i < bytes.length; i += 8192) p.push(String.fromCharCode.apply(null, Array.prototype.slice.call(bytes, i, i + 8192))); return p.join(''); }
  function eqBytes(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  function extOf(name) { var m = /\.([A-Za-z0-9]{1,10})$/.exec(String(name)); return m ? m[1].toLowerCase() : ''; }

  function status(kind, msg, acts) {
    errEl.textContent = msg || ''; errEl.className = 'note ns-msg' + (kind === 'ok' ? ' okm' : kind === 'info' ? ' infom' : '');
    var ah = (acts || []).map(function (a) { return '<button type="button" class="btn2" data-act="' + a[0] + '">' + esc(a[1]) + '</button>'; }).join(''); if (actEl.innerHTML !== ah) actEl.innerHTML = ah;
    inEl.classList.toggle('bad', kind === 'err' && dirEl.value === 'dec'); inEl.setAttribute('aria-invalid', kind === 'err' && dirEl.value === 'dec' ? 'true' : 'false');
  }
  function stats(arr) { statsEl.innerHTML = arr.length ? '<div class="b64st">' + arr.map(function (a) { return '<div class="st"><div class="sk">' + esc(a[0]) + '</div><div class="sv">' + esc(a[1]) + '</div>' + (a[2] ? '<div class="sk">' + esc(a[2]) + '</div>' : '') + '</div>'; }).join('') + '</div>' : ''; }
  function notes(arr, warn) { notesEl.innerHTML = arr && arr.length ? '<ul class="hnotes">' + arr.map(function (n) { return '<li' + (n.charAt(0) === '!' ? ' class="warn"' : '') + '>' + esc(n.replace(/^!/, '')) + '</li>'; }).join('') + '</ul>' : ''; }
  function verify(arr) { verEl.innerHTML = arr && arr.length ? '<ul class="vl">' + arr.map(function (v) { return '<li>' + (v[1] === null ? 'ℹ ' : v[1] ? '✓ ' : '✗ ') + esc(v[0]) + '</li>'; }).join('') + '</ul>' : '<p class="note">Checks run when the input is valid.</p>'; }
  function info(rows) { infoEl.innerHTML = rows.length ? '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: file details"><table class="ns-t"><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' : ''; }
  function steps(bytes) {
    var g = B.groups(bytes, { variant: fmtEl.value === 'url' && dirEl.value === 'enc' || dfmtEl.value === 'url' && dirEl.value === 'dec' ? 'url' : 'std', pad: true }, 6);
    if (!g.length) { stepsEl.innerHTML = '<p class="note">Choose a file or paste Base64 to see the working.</p>'; return; }
    stepsEl.innerHTML = '<p class="note">The first bytes of the file, three at a time, become four characters each. Every file is just bytes to Base64, whatever its type.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the first Base64 groups"><table class="ns-t"><thead><tr><th>Group</th><th>Bytes (hex)</th><th>6-bit values</th><th>Characters</th></tr></thead><tbody>' + g.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td class="r">' + esc(x.hex) + '</td><td class="r">' + esc(x.idx.join(' ')) + '</td><td class="r">' + esc(x.chars) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (bytes.length > 18 ? '<p class="note">Only the first 6 of ' + fmt(Math.ceil(bytes.length / 3)) + ' groups are shown.</p>' : '');
  }
  function clear() { outEl.value = ''; S.out = ''; stats([]); notes([]); info([]); stepsEl.innerHTML = '<p class="note">Choose a file or paste Base64 to see the working.</p>'; verify(null); }
  function typeNote(det, claimedExt, claimedMime, nn) {
    var bin = { png: 1, jpg: 1, jpeg: 1, gif: 1, pdf: 1, zip: 1, gz: 1, bmp: 1, webp: 1, rar: 1, '7z': 1, elf: 1, exe: 1, tif: 1, tiff: 1, ico: 1, mp3: 1, ogg: 1, woff: 1, woff2: 1, doc: 1, sqlite: 1, xz: 1, bz2: 1, mp4: 1, wav: 1, docx: 1, xlsx: 1, pptx: 1, odt: 1, ods: 1, jar: 1 }, fam = { docx: 1, xlsx: 1, pptx: 1, odt: 1, ods: 1, jar: 1, zip: 1 };
    if (claimedExt && bin[claimedExt]) {
      if (det.by === 'signature') { if (!(B.sameType(det.ext, claimedExt) || (claimedExt === 'zip' && fam[det.ext]))) nn.push('!The extension .' + claimedExt + ' does not match the bytes: they are ' + det.name + ' (.' + det.ext + '). Programs may refuse the file or misread it. Use .' + det.ext + ' unless you know better.'); }
      else nn.push('!The extension .' + claimedExt + ' promises a file with a known signature, but these bytes are ' + (det.kind === 'text' ? 'plain text' : det.kind === 'empty' ? 'empty' : 'unrecognised binary data') + ', not a ' + claimedExt.toUpperCase() + ' file. The data may be damaged, encoded differently, or not that kind of file at all.');
    }
    if (claimedMime && det.by === 'signature' && B.validMime(claimedMime) && !(claimedMime.toLowerCase() === det.mime || (B.sameType(det.ext, '') && false))) { var ce = null; B.MIMES.forEach(function (m) { if (m[1] === claimedMime.toLowerCase() && !ce) ce = m[0]; }); if (!(ce && B.sameType(ce, det.ext)) && !(det.ext === 'zip' && fam[ce]) && !(fam[det.ext] && claimedMime.toLowerCase() === 'application/zip')) nn.push('!The MIME type ' + claimedMime + ' does not match the bytes, which are ' + det.mime + '.'); }
    if (B.ACTIVE[claimedExt] || det.ext === 'exe' || det.ext === 'elf' || /active content/.test(det.name)) nn.push('!This type of file can run code or scripts. This page only offers it as a download and never opens or runs it. Open it only if you trust where it came from.');
  }

  /* ---------------- file -> Base64 ---------------- */
  function encodeFile() {
    var m = S.meta, bytes = S.bytes, vfmt = fmtEl.value, incl = vfmt === 'std' ? true : padEl.value === 'include', wrap = parseInt(wrapEl.value, 10) || 0, n, out, plain, L, k, det, nn = [], checks = [], dec, claimed, ce;
    qEl.textContent = 'File to Base64 · ' + (vfmt === 'url' ? 'Base64URL' : 'standard Base64') + ' · padding ' + (incl ? 'included' : 'omitted') + (wrap ? ' · wrapped at ' + wrap : '');
    if (!bytes) { clear(); status('info', 'Choose a file (or drop one here). It is read in your browser and never uploaded.'); return; }
    n = bytes.length; plain = B.encodeBytes(bytes, { variant: vfmt, pad: incl }); out = wrap ? B.encodeBytes(bytes, { variant: vfmt, pad: incl, wrap: wrap }) : plain; L = plain.length; S.out = out; k = (plain.match(/=*$/) || [''])[0].length;
    if (out.length > 200000) { outEl.value = out.slice(0, 20000) + '\n…'; outEl.readOnly = true; nn.push('The text box shows only the first 20,000 of ' + fmt(out.length) + ' characters to keep the page responsive. Copy and Download use the complete Base64.'); } else { outEl.value = out; outEl.readOnly = false; }
    det = B.detect(bytes); claimed = extOf(m.name); ce = B.mimeForExt(claimed);
    status('ok', 'Encoded ' + m.name + ' (' + plural(n, 'byte') + ') as ' + plural(L, (vfmt === 'url' ? 'Base64URL' : 'Base64') + ' character') + '.');
    stats([['File size', B.humanSize(n), fmt(n) + ' bytes'], ['Base64 characters', fmt(L), wrap ? fmt(out.length) + ' with line breaks' : B.humanSize(L)], ['Size change', pct(L, n), 'about 33% larger'], ['Padding', k + ' “=”', 'N mod 3 = ' + (n % 3)], ['Groups', fmt(Math.ceil(n / 3)), '3 bytes → 4 characters']]);
    info([['File name', m.name], ['Original size', sz(n)], ['MIME type reported by the browser', m.type || '(none reported)'], ['Type detected from the bytes', det.name + (det.by === 'signature' ? ' (file signature)' : det.by === 'content' ? ' (content check)' : '') + ' · ' + det.mime], ['Encoded size', fmt(L) + ' characters' + (wrap ? ' (+' + fmt(out.length - L) + ' line breaks)' : '')], ['First bytes (hex)', B.hex(bytes, 24)]]);
    if (m.type && det.by === 'signature' && m.type.toLowerCase() !== det.mime && !(B.sameType(det.ext, '') && false)) { var me = null; B.MIMES.forEach(function (x) { if (x[1] === m.type.toLowerCase() && !me) me = x[0]; }); if (!(me && B.sameType(me, det.ext)) && !(det.ext !== 'zip' && /zip/.test(m.type) && /docx|xlsx|pptx|odt|ods|jar/.test(det.ext))) nn.push('!The browser reports the type ' + m.type + ', but the bytes are ' + det.name + ' (' + det.mime + '). Base64 carries no type marker, so record the real type separately if the receiver needs it.'); }
    typeNote(det, claimed, null, nn);
    if (m.sample) nn.push('This is a built-in sample, not a file from your computer.');
    nn.push('Base64 carries no file name or type. Send them alongside the text; the Base64 to file mode needs them to rebuild the file.');
    notes(nn); steps(bytes);
    checks.push(['The whole file was read: ' + fmt(n) + ' bytes read' + (m.size !== undefined ? ', file size reported as ' + fmt(m.size) : ''), m.size === undefined || m.size === n]);
    checks.push(['Length: ' + (incl ? '4 × ⌈' + fmt(n) + ' ÷ 3⌉ = ' + fmt(4 * Math.ceil(n / 3)) : '⌈' + fmt(n) + ' × 4 ÷ 3⌉ = ' + fmt(Math.ceil(n * 4 / 3))) + ' characters', L === (incl ? 4 * Math.ceil(n / 3) : Math.ceil(n * 4 / 3))]);
    checks.push(['Alphabet: only ' + (vfmt === 'url' ? 'A–Z, a–z, 0–9, - and _' : 'A–Z, a–z, 0–9, + and /') + (incl ? ' and = padding' : ''), (vfmt === 'url' ? (incl ? /^[A-Za-z0-9_-]*={0,2}$/ : /^[A-Za-z0-9_-]*$/) : /^[A-Za-z0-9+\/]*={0,2}$/).test(plain)]);
    dec = B.decodeBytes(out, { variant: vfmt, whitespace: wrap ? 'ignore' : 'reject', padding: incl ? 'required' : 'forbidden', canonical: 'require' });
    checks.push(['Strict round trip: decoding the Base64 gives back exactly the same ' + plural(n, 'byte'), dec.ok && eqBytes(dec.bytes, bytes)]);
    try { if (typeof btoa === 'function' && n <= 3000000 && vfmt === 'std') checks.push(['Cross-check: the browser’s btoa() on the same bytes produces identical Base64', btoa(binStr(bytes)) === plain]); } catch (e) { }
    verify(checks);
  }
  function loadFile(file) {
    if (!file) return;
    if (file.size > B.MAX_FILE_BYTES) { S.bytes = null; S.meta = null; clear(); status('err', file.name + ' is ' + B.humanSize(file.size) + '. This page converts files up to ' + B.humanSize(B.MAX_FILE_BYTES) + ' in the browser; larger files would need a command-line tool such as base64.'); dropT.textContent = 'Choose a file or drop it here'; return; }
    status('info', 'Reading ' + file.name + '…'); var tok = ++S.busy;
    var p = file.arrayBuffer ? file.arrayBuffer() : new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsArrayBuffer(file); });
    p.then(function (buf) { if (tok !== S.busy) return; S.bytes = new Uint8Array(buf); S.meta = { name: B.sanitizeFilename(file.name, 'file').name === file.name ? file.name : file.name, size: file.size, type: file.type }; dropT.textContent = file.name + ' (' + B.humanSize(file.size) + ') — choose another file or drop one here'; run(); }, function () { S.bytes = null; clear(); status('err', 'The browser could not read ' + file.name + '. It may have been moved or be locked by another program.'); });
  }

  /* ---------------- Base64 -> file ---------------- */
  function source() { return S.big !== null && inEl.value.indexOf(MARK) === 0 ? S.big : inEl.value; }
  function decodeFile() {
    var strict = profEl.value === 'strict', vf = dfmtEl.value, src = source(), opts, r, det, nn = [], checks = [], acts = [], bytes, base, ext, typed, name, mime, finalExt, m, dataM, sanit, cleaned, atobOk, pre, finalName, userExt;
    qEl.textContent = 'Base64 to file · ' + (vf === 'url' ? 'Base64URL' : 'standard Base64') + ' · ' + (strict ? 'strict' : 'compatibility');
    S.dec = null; $('ns-dl-b').disabled = true;
    if (src === '') { clear(); status('info', 'Paste Base64 to turn it back into a file, then check the detected type and press Download.'); return; }
    if (src.length > MAXB64) { clear(); status('err', 'This input has ' + fmt(src.length) + ' characters; the limit is ' + fmt(MAXB64) + ' (a ' + B.humanSize(B.MAX_FILE_BYTES) + ' file).'); return; }
    dataM = /^\s*data:([^,]*),/i.exec(src.slice(0, 400));
    if (dataM) { clear(); status('err', 'This is a Data URL (data:…), not plain Base64. The text before the comma ' + (dataM[1] ? '(“' + dataM[1].slice(0, 80) + '”) ' : '') + 'is not part of the data.', /;base64\s*$/i.test(dataM[1]) ? [['stripdata', 'Use the Data URL’s content and MIME type']] : []); return; }
    opts = { variant: vf, whitespace: strict ? 'reject' : 'ignore', padding: vf === 'url' ? 'optional' : (strict ? 'required' : 'optional'), canonical: strict ? 'require' : 'ignore' };
    r = B.decodeBytes(src, opts);
    if (!r.ok) {
      clear(); if (strict && (r.code === 'whitespace' || r.code === 'padding-missing' || r.code === 'trailing-bits')) acts.push(['compat', 'Decode with the Compatibility profile']);
      if (r.code === 'invalid-char' && /[-_]/.test(r.ch) && vf === 'std') acts.push(['tourl', 'Treat the input as Base64URL']); if (r.code === 'invalid-char' && /[+\/]/.test(r.ch) && vf === 'url') acts.push(['tostd', 'Treat the input as standard Base64']);
      status('err', r.error, acts); return;
    }
    bytes = r.bytes; nn = r.notes.slice(); det = B.detect(bytes);
    sanit = B.sanitizeFilename(fnameEl.value.trim() || 'decoded-file', 'decoded-file'); base = sanit.name; userExt = B.cleanExt(extEl.value);
    if (userExt) { if (extOf(base) === userExt) base = base.slice(0, -(userExt.length + 1)); name = base + '.' + userExt; }
    else if (extOf(base)) { name = base; }
    else name = det.ext ? base + '.' + det.ext : base;
    finalExt = extOf(name); name = B.sanitizeFilename(name, 'decoded-file').name; finalExt = extOf(name);
    if (sanit.changed && fnameEl.value.trim()) nn.push('The file name was made safe: “' + fnameEl.value.trim().slice(0, 60) + '” became “' + sanit.name + '” (path separators, reserved characters, control characters and leading or trailing dots and spaces are removed).');
    mime = mimeEl.value.trim(); if (mime && !B.validMime(mime)) { nn.push('!“' + mime.slice(0, 60) + '” is not a valid MIME type (type/subtype), so the detected type is used instead.'); mime = ''; }
    var mimeUsed = mime || (det.by !== 'none' && det.kind !== 'empty' ? det.mime : (B.mimeForExt(finalExt) || 'application/octet-stream'));
    typeNote(det, finalExt, mime, nn);
    if (!bytes.length) nn.push('!The decoded data is empty (zero bytes).');
    S.dec = { bytes: bytes, name: name, mime: mimeUsed }; $('ns-dl-b').disabled = false;
    status(r.notes.length ? 'info' : 'ok', 'Decoded ' + plural(r.body, 'Base64 character') + ' to a file of ' + plural(bytes.length, 'byte') + ', detected as ' + det.name + '. Press Download to save it as “' + name + '”.');
    stats([['File size', B.humanSize(bytes.length), fmt(bytes.length) + ' bytes'], ['Base64 characters', fmt(r.body), r.pads ? r.pads + ' “=” padding' : 'no padding'], ['Detected type', det.kind === 'text' ? 'text' : det.ext ? '.' + det.ext : 'unknown', det.by === 'signature' ? 'by file signature' : det.by === 'content' ? 'by content check' : 'no signature found']].concat(r.whitespace ? [['Whitespace ignored', fmt(r.whitespace), 'reported']] : []));
    info([['Download name', name], ['Size', sz(bytes.length)], ['Detected from the bytes', det.name + (det.by === 'signature' ? ' (file signature)' : det.by === 'content' ? ' (content check)' : '')], ['MIME type for the download', mimeUsed + (mime ? ' (as entered)' : ' (' + (det.by !== 'none' && det.kind !== 'empty' ? 'detected' : 'from the extension') + ')')], ['First bytes (hex)', B.hex(bytes, 24)]]);
    pre = ''; if (det.kind === 'text' && bytes.length <= 2000000) { var t = B.decodeText(bytes, 'utf-8', { lossy: true }).text; pre = '<h3>Text preview</h3><pre class="al">' + esc(t.slice(0, 1500)) + (t.length > 1500 ? '\n…' : '') + '</pre><p class="note">Shown as plain text only. Nothing is opened or run.</p>'; }
    infoEl.innerHTML += pre; notes(nn); steps(bytes);
    checks.push(['Alphabet: every character is in the ' + (vf === 'url' ? 'Base64URL' : 'standard Base64') + ' alphabet', true]); checks.push(['Length: ' + fmt(r.body) + ' characters → ⌊' + fmt(r.body) + ' × 6 ÷ 8⌋ = ' + fmt(bytes.length) + ' bytes', bytes.length === Math.floor(r.body * 6 / 8)]);
    cleaned = src.length < 3000000 ? src.replace(/[ \t\r\n]/g, '') : null;
    if (cleaned !== null) checks.push(['Canonical: re-encoding the file reproduces the input' + (r.whitespace || (r.need && !r.pads) ? ' (without ignored whitespace or missing padding)' : ''), B.encodeBytes(bytes, { variant: vf, pad: !(r.need > 0 && r.pads === 0) }) === cleaned]);
    try { if (cleaned !== null && cleaned.length <= 3000000 && typeof atob === 'function') { var c2 = vf === 'url' ? cleaned.replace(/-/g, '+').replace(/_/g, '/') : cleaned; atobOk = binStr(bytes) === atob(c2.replace(/=+$/, '')); checks.push(['Cross-check: the browser’s atob() returns identical bytes', atobOk]); } } catch (e) { }
    checks.push(['The type comes from the bytes, not from the name' + (det.by === 'signature' ? ': the signature says ' + det.name : det.by === 'content' ? ': the content looks like ' + det.name : ': no file signature was found'), null]);
    verify(checks);
  }

  function run() {
    var dec = dirEl.value === 'dec';
    $('ns-encp').hidden = dec; $('ns-decp').hidden = !dec; $('ns-outw').hidden = dec; $('ns-copy-b').hidden = dec; $('ns-padw').hidden = dec || fmtEl.value !== 'url';
    $('ns-dl-b').textContent = dec ? 'Download file' : 'Download Base64 (.txt)'; $('ns-dl-b').disabled = dec && !S.dec;
    if (dec) decodeFile(); else encodeFile();
  }
  function say(m) { noteEl.textContent = ''; setTimeout(function () { noteEl.textContent = m; }, 30); var f = $('ns-copied'); if (f) { f.textContent = m; clearTimeout(say.t); say.t = setTimeout(function () { f.textContent = ''; }, 2500); } }
  function copy(text) {
    function fb() { try { var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var ok = document.execCommand('copy'); document.body.removeChild(t); say(ok ? 'Copied.' : 'Copy failed: use Download instead.'); } catch (e) { say('Copy failed: use Download instead.'); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { say('Copied.'); }, fb); else fb();
  }
  function save(name, parts, type) { try { var b = new Blob(parts, { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } catch (e) { say('Download is not available in this browser.'); } }
  function reset() { dirEl.value = 'enc'; fmtEl.value = 'std'; padEl.value = 'omit'; wrapEl.value = '0'; dfmtEl.value = 'std'; profEl.value = 'compat'; fnameEl.value = 'decoded-file'; extEl.value = ''; mimeEl.value = ''; inEl.value = ''; outEl.value = ''; S.bytes = null; S.meta = null; S.big = null; S.dec = null; S.out = ''; fileEl.value = ''; tfileEl.value = ''; dropT.textContent = 'Choose a file or drop it here'; run(); }
  var SAMPLE_PNG = window.__B64_SAMPLE_PNG || '';

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act],[data-s]'), a, m, v;
    if (!b || !$('ns').contains(b)) return;
    if (b.hasAttribute('data-s')) { var k = b.getAttribute('data-s'); if (k === 'text') { dirEl.value = 'enc'; S.bytes = B.encodeText('Hello, World!\n').bytes; S.meta = { name: 'hello.txt', size: S.bytes.length, type: 'text/plain', sample: true }; dropT.textContent = 'Sample: hello.txt — choose a file or drop one here'; run(); } else if (k === 'png') { dirEl.value = 'dec'; inEl.value = SAMPLE_PNG; S.big = null; fnameEl.value = 'pixel'; extEl.value = ''; mimeEl.value = ''; run(); } else if (k === 'badext') { dirEl.value = 'dec'; inEl.value = SAMPLE_PNG; fnameEl.value = 'report'; extEl.value = 'pdf'; run(); } return; }
    a = b.getAttribute('data-act');
    if (a === 'copy') { var t = S.out && outEl.readOnly ? S.out : outEl.value; if (t) copy(t); else say('Nothing to copy yet.'); }
    else if (a === 'dl') {
      if (dirEl.value === 'dec') { if (S.dec) save(S.dec.name, [S.dec.bytes], S.dec.mime); else say('Nothing to download yet.'); }
      else if (S.meta) save(B.sanitizeFilename(S.meta.name, 'file').name + '.base64.txt', [outEl.readOnly ? S.out : outEl.value], 'text/plain;charset=utf-8'); else say('Nothing to download yet.');
    }
    else if (a === 'clear') { if (dirEl.value === 'dec') { inEl.value = ''; S.big = null; run(); inEl.focus(); } else { S.bytes = null; S.meta = null; fileEl.value = ''; dropT.textContent = 'Choose a file or drop it here'; run(); } }
    else if (a === 'reset') reset();
    else if (a === 'compat') { profEl.value = 'compat'; run(); }
    else if (a === 'tourl') { dfmtEl.value = 'url'; run(); } else if (a === 'tostd') { dfmtEl.value = 'std'; run(); }
    else if (a === 'stripdata') { m = /^\s*data:([^,]*),/i.exec(source().slice(0, 400)); if (m) { v = source().slice(m[0].length); var mt = m[1].split(';')[0].trim(); if (mt && B.validMime(mt)) mimeEl.value = mt; dfmtEl.value = 'std'; S.big = null; inEl.value = decodeURIComponent ? v : v; run(); } }
    else if (a === 'useext') { if (S.dec) { var d = B.detect(S.dec.bytes); if (d.ext) { extEl.value = d.ext; run(); } } }
  });
  fileEl.addEventListener('change', function () { loadFile(fileEl.files && fileEl.files[0]); });
  tfileEl.addEventListener('change', function () {
    var f = tfileEl.files && tfileEl.files[0]; if (!f) return;
    if (f.size > MAXB64) { status('err', f.name + ' is larger than the ' + fmt(MAXB64) + ' character limit.'); return; }
    var rd = new FileReader(); rd.onload = function () { var t = String(rd.result); if (t.length > 2000000) { S.big = t; inEl.value = MARK + fmt(t.length) + ' characters from ' + f.name + ']'; } else { S.big = null; inEl.value = t; } run(); }; rd.onerror = function () { status('err', 'The browser could not read ' + f.name + '.'); }; rd.readAsText(f);
  });
  ['dragenter', 'dragover'].forEach(function (ev) { dropEl.addEventListener(ev, function (e) { e.preventDefault(); dropEl.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { dropEl.addEventListener(ev, function (e) { e.preventDefault(); dropEl.classList.remove('over'); }); });
  dropEl.addEventListener('drop', function (e) { var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) { try { fileEl.files = e.dataTransfer.files; } catch (x) { } loadFile(f); } });
  var timer = 0;
  inEl.addEventListener('input', function () { if (S.big !== null && inEl.value.indexOf(MARK) !== 0) S.big = null; clearTimeout(timer); if (inEl.value.length > 200000) timer = setTimeout(run, 250); else run(); });
  [dirEl, fmtEl, padEl, wrapEl, dfmtEl, profEl].forEach(function (el) { el.addEventListener('change', run); el.addEventListener('input', run); });
  [fnameEl, extEl, mimeEl].forEach(function (el) { el.addEventListener('input', run); });
  run();
})();
