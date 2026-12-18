/* Elecmetric Base64 Encode / Decode, Mode 01 (Universal Text Base64 Converter): page script. Needs the global B64 (tools/base64_engine.js).
   Nothing is sent anywhere and nothing is stored: no localStorage, no history, no cookies. The text lives only in the two text boxes. */
(function () {
  'use strict';
  var B = window.B64;
  function $(id) { return document.getElementById(id); }
  var dirEl = $('ns-dir'), csEl = $('ns-cs'), nlEl = $('ns-nl'), wrapEl = $('ns-wrap'), profEl = $('ns-prof'), lossyEl = $('ns-lossy'), inEl = $('ns-in'), outEl = $('ns-out');
  var qEl = $('ns-q'), errEl = $('ns-err'), actEl = $('ns-erract'), statsEl = $('ns-stats'), notesEl = $('ns-notes'), stepsEl = $('ns-steps'), verEl = $('ns-verify'), noteEl = $('ns-note');
  var inLab = $('ns-in-l') || document.querySelector('label[for="ns-in"]'), outLab = $('ns-out-l') || document.querySelector('label[for="ns-out"]');
  var DEFAULT = 'Dog';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function plural(n, w) { return fmt(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function cut(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 12) + '…' + s.slice(-10) : s; }
  function pct(a, b) { if (!b) return '–'; var p = Math.round((a - b) / b * 10000) / 100; return (p > 0 ? '+' : '') + p.toFixed(2) + '%'; }
  function binStr(bytes) { var p = [], i; for (i = 0; i < bytes.length; i += 8192) p.push(String.fromCharCode.apply(null, Array.prototype.slice.call(bytes, i, i + 8192))); return p.join(''); }
  function eqBytes(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }

  function status(kind, msg, acts) {
    errEl.textContent = msg || ''; errEl.className = 'note ns-msg' + (kind === 'ok' ? ' okm' : kind === 'info' ? ' infom' : '');
    var ah = (acts || []).map(function (a) { return '<button type="button" class="btn2" data-act="' + a[0] + '">' + esc(a[1]) + '</button>'; }).join(''); if (actEl.innerHTML !== ah) actEl.innerHTML = ah;
    inEl.classList.toggle('bad', kind === 'err'); inEl.setAttribute('aria-invalid', kind === 'err' ? 'true' : 'false');
  }
  function stats(arr) { statsEl.innerHTML = arr.length ? '<div class="b64st">' + arr.map(function (a) { return '<div class="st"><div class="sk">' + esc(a[0]) + '</div><div class="sv">' + esc(a[1]) + '</div>' + (a[2] ? '<div class="sk">' + esc(a[2]) + '</div>' : '') + '</div>'; }).join('') + '</div>' : ''; }
  function notes(arr) { notesEl.innerHTML = arr && arr.length ? '<ul class="hnotes">' + arr.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : ''; }
  function verify(arr) { verEl.innerHTML = arr && arr.length ? '<ul class="vl">' + arr.map(function (v) { return '<li>' + (v[1] === null ? 'ℹ ' : v[1] ? '✓ ' : '✗ ') + esc(v[0]) + '</li>'; }).join('') + '</ul>' : '<p class="note">Checks run when the input is valid.</p>'; }
  function steps(bytes, total, decoding) {
    var g = B.groups(bytes, { variant: 'std', pad: true }, 6), g1, html, first;
    if (!g.length) { stepsEl.innerHTML = '<p class="note">Enter text to see the working.</p>'; return; }
    g1 = g[0];
    html = '<ol class="steps"><li>' + (decoding ? 'The first four Base64 characters ' + esc(g1.chars.replace(/=+$/, '')) + (g1.padCount ? esc(g1.chars.slice(-g1.padCount)) : '') + ' stand for the values ' + g1.idx.join(', ') + '.' : 'The text is converted to bytes first (' + esc(B.CSNAME[csEl.value]) + '). The first ' + g1.bytes.length + ' byte' + (g1.bytes.length === 1 ? ' is ' : 's are ') + esc(g1.hex) + '.') + '</li>' +
      '<li>As bits: ' + esc(g1.bits) + (g1.padded ? ', followed by ' + g1.padded + ' zero bit' + (g1.padded === 1 ? '' : 's') + ' to make complete 6-bit groups' : '') + '.</li>' +
      '<li>Regrouped in 6-bit pieces: ' + esc(g1.six.join(' ')) + ', which are the numbers ' + g1.idx.join(', ') + '.</li>' +
      '<li>Each number picks one character from the alphabet A–Z (0–25), a–z (26–51), 0–9 (52–61), + (62), / (63): ' + esc(g1.chars.replace(/=+$/, '')) + (g1.padCount ? ', then ' + g1.padCount + ' “=” to fill the group of four' : '') + '.</li></ol>';
    html += '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the first Base64 groups"><table class="ns-t"><thead><tr><th>Group</th><th>Bytes (hex)</th><th>Bits</th><th>6-bit values</th><th>Characters</th></tr></thead><tbody>' + g.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td class="r">' + esc(x.hex) + '</td><td class="r">' + esc(x.bits) + '</td><td class="r">' + esc(x.idx.join(' ')) + '</td><td class="r">' + esc(x.chars) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    if (total > 18) html += '<p class="note">Only the first 6 of ' + fmt(Math.ceil(total / 3)) + ' groups are shown.</p>';
    stepsEl.innerHTML = html;
  }
  function cross(bytes, b64nowrap) {
    var out = [], bs, ok;
    try { ok = typeof btoa === 'function' && bytes.length <= 3000000 ? btoa(binStr(bytes)) === b64nowrap : null; } catch (e) { ok = false; }
    if (ok !== null) out.push(['Cross-check: the browser’s own btoa(), given the same bytes as a binary string, produces identical Base64', ok]);
    return out;
  }
  function clearAll() { outEl.value = ''; stats([]); notes([]); stepsEl.innerHTML = '<p class="note">Enter text to see the working.</p>'; verify(null); }

  function encode(txt) {
    var cs = csEl.value, wrap = parseInt(wrapEl.value, 10) || 0, t = txt, r, bytes, out, plain, n, L, k, checks = [], nn = [], cps, dec, cnt;
    qEl.textContent = 'Encode · ' + B.CSNAME[cs] + ' · standard Base64 (RFC 4648 §4)';
    if (txt === '') { clearAll(); status('info', 'Type or paste text to encode. Unicode, emoji and line breaks are fine.'); return; }
    if (txt.length > B.MAX_TEXT_CHARS) { clearAll(); status('err', 'Text mode is limited to ' + fmt(B.MAX_TEXT_CHARS) + ' characters; this text has ' + fmt(txt.length) + '. Use the file mode for larger data.'); return; }
    if (nlEl.value === 'crlf') t = t.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n');
    r = B.encodeText(t, cs);
    if (!r.ok) { clearAll(); status('err', r.error); return; }
    bytes = r.bytes; n = bytes.length; plain = B.encodeBytes(bytes, { variant: 'std', pad: true, wrap: 0 }); out = wrap ? B.encodeBytes(bytes, { variant: 'std', pad: true, wrap: wrap }) : plain; L = plain.length;
    outEl.value = out; cps = B.countCp(txt); k = L ? (plain.match(/=*$/)[0].length) : 0;
    status('ok', 'Encoded ' + plural(n, 'byte') + ' as ' + plural(L, 'Base64 character') + '. The result is valid standard Base64.');
    stats([['Characters', fmt(cps), txt.length !== cps ? fmt(txt.length) + ' UTF-16 units' : ''], ['Bytes (' + B.CSNAME[cs] + ')', fmt(n), n === cps ? 'one byte per character' : 'more bytes than characters'], ['Base64 characters', fmt(L), wrap ? fmt(out.length) + ' with line breaks' : ''], ['Size change', pct(L, n), 'Base64 is about 33% larger'], ['Padding', k + ' “=”', 'N mod 3 = ' + (n % 3)], ['Groups', fmt(Math.ceil(n / 3)), '3 bytes → 4 characters']]);
    if (nlEl.value === 'crlf' && /\n/.test(txt)) nn.push('Line breaks were written as CRLF (two bytes, 0D 0A) before encoding. Choose “LF” for one byte (0A) per line break.');
    cnt = (t.match(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g) || []).length; if (cnt) nn.push(plural(cnt, 'control character') + ' in the text ' + (cnt === 1 ? 'is' : 'are') + ' encoded as ' + (cnt === 1 ? 'a byte' : 'bytes') + ' like any other character.');
    if (wrap) nn.push('The output is wrapped every ' + wrap + ' characters with line feeds. The line breaks are part of the layout only; they are not Base64 data (decode with the Compatibility profile to ignore them).');
    notes(nn); steps(bytes, n, false);
    checks.push(['Length formula: 4 × ⌈' + n + ' ÷ 3⌉ = ' + L + ' characters', L === 4 * Math.ceil(n / 3)]);
    checks.push(['Every output character is in the standard alphabet (A–Z, a–z, 0–9, +, /) or is = padding', /^[A-Za-z0-9+\/]*={0,2}$/.test(plain)]);
    checks.push(['Padding: ' + n + ' mod 3 = ' + (n % 3) + ' needs ' + (n % 3 ? 3 - n % 3 : 0) + ' “=”, found ' + k, k === (n % 3 ? 3 - n % 3 : 0)]);
    dec = B.decodeBytes(out, { whitespace: wrap ? 'ignore' : 'reject', padding: 'required', canonical: 'require' });
    checks.push(['Strict round trip: decoding the output gives back the same ' + plural(n, 'byte'), dec.ok && eqBytes(dec.bytes, bytes)]);
    if (dec.ok) { var back = B.decodeText(dec.bytes, cs); checks.push(['The decoded bytes read back as exactly the original text, character for character', back.ok && back.text === t]); }
    cross(bytes, plain).forEach(function (c) { checks.push(c); });
    if (/[^\u0000-ÿ]/.test(txt)) { var threw = false; try { btoa(txt); } catch (e) { threw = true; } checks.push(['btoa() applied directly to this text ' + (threw ? 'throws an error (it has characters above U+00FF)' : 'did not throw') + '; this page encodes the ' + B.CSNAME[cs] + ' bytes instead, so it never fails on Unicode', null]); }
    verify(checks);
  }

  function decode(txt) {
    var strict = profEl.value === 'strict', lossy = lossyEl.checked, opts = strict ? { whitespace: 'reject', padding: 'required', canonical: 'require' } : { whitespace: 'ignore', padding: 'optional', canonical: 'ignore' }, cs = csEl.value;
    var r, t, bytes, nn, st = [], checks = [], acts = [], sig, cnt, crlf, cleaned, back, atobOk;
    qEl.textContent = 'Decode · ' + (strict ? 'strict RFC 4648' : 'compatibility profile') + ' · ' + B.CSNAME[cs];
    if (txt === '') { clearAll(); status('info', 'Paste a standard Base64 string to decode, for example SGVsbG8sIFdvcmxkIQ==.'); return; }
    if (txt.length > B.MAX_B64_CHARS) { clearAll(); status('err', 'Text mode is limited to ' + fmt(B.MAX_B64_CHARS) + ' Base64 characters; this input has ' + fmt(txt.length) + '. Use the file mode for larger data.'); return; }
    r = B.decodeBytes(txt, opts);
    if (!r.ok) {
      clearAll();
      if (strict && (r.code === 'whitespace' || r.code === 'padding-missing' || r.code === 'trailing-bits')) acts.push(['compat', 'Decode with the Compatibility profile']);
      if (r.code === 'invalid-char' && /[^A-Za-z0-9+\/=\-_\s]|\s.*\s/.test(txt) && !/^[A-Za-z0-9+\/=\-_\s]+$/.test(txt)) { acts.push(['toenc', 'Switch to Encode']); r.error += ' If this is ordinary text that you want to turn into Base64, switch the operation to Encode.'; }
      status('err', r.error, acts); return;
    }
    bytes = r.bytes; nn = r.notes.slice();
    t = B.decodeText(bytes, cs, { lossy: lossy });
    cleaned = txt.replace(/[ \t\r\n]/g, '');
    if (!t.ok) {
      outEl.value = ''; sig = B.sniff(bytes);
      status('err', t.error + (sig ? ' These bytes begin with the signature of a ' + sig.name + ', so this is a file, not text: use the file or image mode.' : '') + ' Bytes (hex): ' + B.hex(bytes, 24) + '.', [['lossy', 'Show invalid bytes as ¿ � instead']]);
      stats([['Base64 characters', fmt(r.body), ''], ['Bytes decoded', fmt(bytes.length), ''], ['Text', 'not valid ' + B.CSNAME[cs], '']]); notes(nn); steps(bytes, bytes.length, true);
      verify([['The input is valid Base64: ' + fmt(r.body) + ' characters decode to ' + plural(bytes.length, 'byte'), true], ['The decoded bytes are valid ' + B.CSNAME[cs] + ' text', false]]); return;
    }
    outEl.value = t.text;
    if (t.replaced) nn.push(plural(t.replaced, 'invalid byte sequence') + ' shown as “�” (first at byte offset ' + t.firstBad + '). The original bytes cannot be recovered from the text, so do not use this text as a copy of the data.');
    cnt = (t.text.match(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g) || []).length; if (cnt) nn.push('The decoded text contains ' + plural(cnt, 'control character') + ' (such as NUL or escape). They are kept in the output but may not be visible.');
    crlf = (t.text.match(/\r\n/g) || []).length; if (crlf) nn.push('The decoded text has ' + plural(crlf, 'Windows (CRLF) line break') + '. The text box shows them as ordinary line breaks.');
    if (/\r(?!\n)/.test(t.text)) nn.push('The decoded text contains a lone carriage return (CR), which the text box may show as a line break.');
    status(r.notes.length || t.replaced ? 'info' : 'ok', 'Decoded ' + plural(r.body, 'Base64 character') + ' to ' + plural(bytes.length, 'byte') + ' of ' + B.CSNAME[cs] + ' text (' + plural(B.countCp(t.text), 'character') + ').' + (r.notes.length ? ' Adjustments were made; see the notes below.' : ' The input is valid ' + (strict ? 'canonical RFC 4648 ' : '') + 'Base64.'));
    st = [['Base64 characters', fmt(r.body), r.pads ? r.pads + ' “=” padding' : 'no padding'], ['Bytes decoded', fmt(bytes.length), '4 characters → 3 bytes'], ['Characters', fmt(B.countCp(t.text)), B.CSNAME[cs]], ['Size change', pct(r.body + r.pads, bytes.length), 'Base64 vs decoded']];
    if (r.whitespace) st.push(['Whitespace ignored', fmt(r.whitespace), 'reported, not hidden']);
    stats(st); notes(nn); steps(bytes, bytes.length, true);
    checks.push(['Alphabet: every character is in the standard alphabet' + (r.whitespace ? ' (after the ' + r.whitespace + ' ignored whitespace)' : ''), true]);
    checks.push(['Length: ' + r.body + ' characters → ⌊' + r.body + ' × 6 ÷ 8⌋ = ' + bytes.length + ' bytes', bytes.length === Math.floor(r.body * 6 / 8)]);
    back = B.encodeBytes(bytes, { variant: 'std', pad: !(r.need > 0 && r.pads === 0) });
    checks.push(['Canonical: re-encoding the decoded bytes reproduces the input' + (r.whitespace || (r.need && !r.pads) ? ' (without the ' + (r.whitespace ? 'ignored whitespace' : '') + (r.whitespace && r.need && !r.pads ? ' and ' : '') + (r.need && !r.pads ? 'missing padding' : '') + ')' : ''), back === cleaned]);
    try { atobOk = typeof atob === 'function' && cleaned.length <= 1000000 ? binStr(bytes) === atob(cleaned) : null; } catch (e) { atobOk = false; }
    if (atobOk !== null) checks.push(['Cross-check: the browser’s own atob() returns identical bytes', atobOk]);
    checks.push(['The decoded bytes are valid ' + B.CSNAME[cs] + (t.replaced ? ' except ' + plural(t.replaced, 'sequence') + ' shown as �' : ''), !t.replaced]);
    verify(checks);
  }

  function run() {
    var dec = dirEl.value === 'dec';
    $('ns-eopts').hidden = dec; $('ns-dopts').hidden = !dec;
    if (inLab) inLab.textContent = dec ? 'Base64 to decode' : 'Text to encode';
    if (outLab) outLab.textContent = dec ? 'Decoded text' : 'Base64 output';
    inEl.placeholder = dec ? 'SGVsbG8sIFdvcmxkIQ==' : 'Type or paste text, in any language';
    $('ns-dl-b').textContent = dec ? 'Download text (.txt)' : 'Download Base64 (.txt)';
    if (dec) decode(inEl.value); else encode(inEl.value);
  }
  var timer = 0;
  function schedule() { clearTimeout(timer); if (inEl.value.length > 60000) timer = setTimeout(run, 160); else run(); }
  function say(m) { noteEl.textContent = ''; setTimeout(function () { noteEl.textContent = m; }, 30); var f = $('ns-copied'); if (f) { f.textContent = m; clearTimeout(say.t); say.t = setTimeout(function () { f.textContent = ''; }, 2500); } }
  function copy(text) {
    function fb() { try { var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var ok = document.execCommand('copy'); document.body.removeChild(t); say(ok ? 'Copied.' : 'Copy failed: select the output and copy it yourself.'); } catch (e) { say('Copy failed: select the output and copy it yourself.'); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { say('Copied.'); }, fb); else fb();
  }
  function download(name, text) { try { var b = new Blob([text], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); } catch (e) { say('Download is not available in this browser.'); } }
  function setDir(v) { dirEl.value = v; }
  function reset() { setDir('enc'); csEl.value = 'utf-8'; nlEl.value = 'lf'; wrapEl.value = '0'; profEl.value = 'compat'; lossyEl.checked = false; inEl.value = DEFAULT; outEl.value = ''; run(); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act],[data-t]'), a, d;
    if (!b || !$('ns').contains(b)) return;
    a = b.getAttribute('data-act');
    if (b.hasAttribute('data-t')) { d = b.getAttribute('data-d') || 'enc'; setDir(d); inEl.value = b.getAttribute('data-t').replace(/\\n/g, '\n'); run(); inEl.focus(); return; }
    if (a === 'swap') { var v = outEl.value, was = dirEl.value; setDir(was === 'enc' ? 'dec' : 'enc'); inEl.value = v; outEl.value = ''; run(); }
    else if (a === 'copy') { if (outEl.value) copy(outEl.value); else say('Nothing to copy yet.'); }
    else if (a === 'dl') { if (outEl.value) download(dirEl.value === 'dec' ? 'decoded-text.txt' : 'base64-encoded.txt', outEl.value); else say('Nothing to download yet.'); }
    else if (a === 'clear') { inEl.value = ''; outEl.value = ''; run(); inEl.focus(); }
    else if (a === 'reset') reset();
    else if (a === 'compat') { profEl.value = 'compat'; run(); }
    else if (a === 'lossy') { lossyEl.checked = true; run(); }
    else if (a === 'toenc') { setDir('enc'); run(); }
  });
  inEl.addEventListener('input', schedule);
  [dirEl, csEl, nlEl, wrapEl, profEl, lossyEl].forEach(function (el) { el.addEventListener('change', run); el.addEventListener('input', run); });
  inEl.value = DEFAULT; run();
})();
