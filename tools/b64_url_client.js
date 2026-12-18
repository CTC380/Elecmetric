/* Elecmetric Base64 toolkit, Mode 02 (Base64URL Encoder / Decoder): page script. Needs the global B64 (tools/base64_engine.js).
   Base64URL = RFC 4648 section 5: - and _ instead of + and /, padding may be omitted. Standard and URL-safe Base64 are never mixed silently: the format is shown with every result.
   Nothing is sent anywhere and nothing is stored (no localStorage, no history, no cookies). */
(function () {
  'use strict';
  var B = window.B64;
  function $(id) { return document.getElementById(id); }
  var dirEl = $('ns-dir'), kindEl = $('ns-kind'), csEl = $('ns-cs'), padEl = $('ns-pad'), padpEl = $('ns-padp'), profEl = $('ns-prof'), lossyEl = $('ns-lossy'), inEl = $('ns-in'), outEl = $('ns-out');
  var qEl = $('ns-q'), errEl = $('ns-err'), actEl = $('ns-erract'), statsEl = $('ns-stats'), notesEl = $('ns-notes'), cmpEl = $('ns-cmp'), stepsEl = $('ns-steps'), verEl = $('ns-verify'), jwtEl = $('ns-jwt'), noteEl = $('ns-note');
  var inLab = document.querySelector('label[for="ns-in"]'), outLab = document.querySelector('label[for="ns-out"]'), kindLab = $('ns-kind-l') || document.querySelector('label[for="ns-kind"]');
  var DEFAULT = '>>>???';
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function plural(n, w) { return fmt(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function pct(a, b) { if (!b) return '–'; var p = Math.round((a - b) / b * 10000) / 100; return (p > 0 ? '+' : '') + p.toFixed(2) + '%'; }
  function binStr(bytes) { var p = [], i; for (i = 0; i < bytes.length; i += 8192) p.push(String.fromCharCode.apply(null, Array.prototype.slice.call(bytes, i, i + 8192))); return p.join(''); }
  function eqBytes(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  function toStd(s) { return s.replace(/-/g, '+').replace(/_/g, '/'); }
  function toUrl(s) { return s.replace(/\+/g, '-').replace(/\//g, '_'); }

  function status(kind, msg, acts) {
    errEl.textContent = msg || ''; errEl.className = 'note ns-msg' + (kind === 'ok' ? ' okm' : kind === 'info' ? ' infom' : '');
    var ah = (acts || []).map(function (a) { return '<button type="button" class="btn2" data-act="' + a[0] + '">' + esc(a[1]) + '</button>'; }).join(''); if (actEl.innerHTML !== ah) actEl.innerHTML = ah;
    inEl.classList.toggle('bad', kind === 'err'); inEl.setAttribute('aria-invalid', kind === 'err' ? 'true' : 'false');
  }
  function stats(arr) { statsEl.innerHTML = arr.length ? '<div class="b64st">' + arr.map(function (a) { return '<div class="st"><div class="sk">' + esc(a[0]) + '</div><div class="sv">' + esc(a[1]) + '</div>' + (a[2] ? '<div class="sk">' + esc(a[2]) + '</div>' : '') + '</div>'; }).join('') + '</div>' : ''; }
  function notes(arr) { notesEl.innerHTML = arr && arr.length ? '<ul class="hnotes">' + arr.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : ''; }
  function verify(arr) { verEl.innerHTML = arr && arr.length ? '<ul class="vl">' + arr.map(function (v) { return '<li>' + (v[1] === null ? 'ℹ ' : v[1] ? '✓ ' : '✗ ') + esc(v[0]) + '</li>'; }).join('') + '</ul>' : '<p class="note">Checks run when the input is valid.</p>'; }
  function cut(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 12) + '…' + s.slice(-10) : s; }
  function compare(bytes, url, std) {
    var pl = (std.match(/\+/g) || []).length, sl = (std.match(/\//g) || []).length, pd = (std.match(/=+$/) || [''])[0].length;
    cmpEl.innerHTML = '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the same bytes in both formats"><table class="ns-t"><thead><tr><th>Format</th><th>Alphabet</th><th>Result</th></tr></thead><tbody>' +
      '<tr class="cu"><td><b>Base64URL</b> (RFC 4648 §5)</td><td>A–Z a–z 0–9 <b>-</b> <b>_</b></td><td class="r">' + esc(cut(url, 120)) + '</td></tr>' +
      '<tr><td>Standard Base64 (§4)</td><td>A–Z a–z 0–9 <b>+</b> <b>/</b></td><td class="r">' + esc(cut(std, 120)) + '</td></tr></tbody></table></div>' +
      '<p class="note">Same bytes, two spellings: ' + plural(pl, '+') + ' became - , ' + plural(sl, '/') + ' became _ , and ' + (pd ? plural(pd, '=') + ' of padding ' + (url.slice(-1) === '=' ? 'kept' : 'omitted') : 'no padding was needed') + '. Never paste one format where the other is expected.</p>';
  }
  function steps(bytes) {
    var gu = B.groups(bytes, { variant: 'url', pad: false }, 6), gs = B.groups(bytes, { variant: 'std', pad: false }, 6);
    if (!gu.length) { stepsEl.innerHTML = '<p class="note">Enter data to see the working.</p>'; return; }
    stepsEl.innerHTML = '<p class="note">Bytes are regrouped as 6-bit numbers exactly as in standard Base64. Only values 62 and 63 are spelled differently: 62 is - (standard +) and 63 is _ (standard /).</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the first Base64URL groups"><table class="ns-t"><thead><tr><th>Group</th><th>Bytes (hex)</th><th>6-bit values</th><th>Base64URL</th><th>Standard</th></tr></thead><tbody>' + gu.map(function (x, i) { var d = x.chars !== gs[i].chars; return '<tr' + (d ? ' class="cu"' : '') + '><td>' + (i + 1) + '</td><td class="r">' + esc(x.hex) + '</td><td class="r">' + esc(x.idx.join(' ')) + '</td><td class="r">' + esc(x.chars) + '</td><td class="r">' + esc(gs[i].chars) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (bytes.length > 18 ? '<p class="note">Only the first 6 of ' + fmt(Math.ceil(bytes.length / 3)) + ' groups are shown. Highlighted rows are groups where the two formats differ.</p>' : '<p class="note">Highlighted rows are groups where the two formats differ.</p>');
  }
  function clearAll(msg) { outEl.value = ''; stats([]); notes([]); cmpEl.innerHTML = ''; jwtEl.innerHTML = ''; stepsEl.innerHTML = '<p class="note">' + (msg || 'Enter data to see the working.') + '</p>'; verify(null); }
  function hexOut(bytes) { return B.hex(bytes); }

  function encode(txt) {
    var kind = kindEl.value, cs = csEl.value, incl = padEl.value === 'include', r, bytes, url, std, n, L, k, checks = [], nn = [], dec, cnt;
    qEl.textContent = 'Encode · Base64URL (RFC 4648 §5) · ' + (kind === 'hex' ? 'hex bytes' : B.CSNAME[cs]) + ' · padding ' + (incl ? 'included' : 'omitted');
    if (txt === '') { clearAll(); status('info', kind === 'hex' ? 'Type hexadecimal bytes to encode, for example FB FF.' : 'Type or paste text to encode. Unicode, emoji and line breaks are fine.'); return; }
    if (txt.length > B.MAX_TEXT_CHARS) { clearAll(); status('err', 'Text mode is limited to ' + fmt(B.MAX_TEXT_CHARS) + ' characters; this input has ' + fmt(txt.length) + '. Use the file mode for larger data.'); return; }
    r = kind === 'hex' ? B.parseHex(txt) : B.encodeText(txt, cs);
    if (!r.ok) { clearAll(); status('err', r.error); return; }
    bytes = r.bytes; n = bytes.length; url = B.encodeBytes(bytes, { variant: 'url', pad: incl }); std = B.encodeBytes(bytes, { variant: 'std', pad: true });
    outEl.value = url; L = url.length; k = n % 3 ? 3 - n % 3 : 0;
    status('ok', 'Encoded ' + plural(n, 'byte') + ' as ' + plural(L, 'Base64URL character') + '. Format: Base64URL, ' + (incl ? 'padded' : 'unpadded') + '.');
    stats([['Bytes', fmt(n), kind === 'hex' ? 'from hex' : B.CSNAME[cs]], ['Base64URL characters', fmt(L), incl ? 'with padding' : 'without padding'], ['Standard Base64', fmt(std.length), 'padded, for comparison'], ['“-” and “_”', fmt((url.match(/[-_]/g) || []).length), 'URL-specific characters'], ['Padding', incl ? k + ' “=”' : 'omitted', k + ' would be needed'], ['Size change', pct(L, n), 'vs the original bytes']]);
    cnt = (url.match(/=/g) || []).length;
    if (incl && k) nn.push('The = padding is kept. In URLs and filenames the = sign usually needs escaping (%3D) or removing; omit padding for those uses.');
    if (!incl && k) nn.push('Padding omitted: ' + k + ' “=” left off, as in JSON Web Tokens. A decoder can restore it from the length.');
    notes(nn); compare(bytes, url, std); steps(bytes);
    checks.push(['Alphabet: only A–Z, a–z, 0–9, - and _' + (incl ? ' (and = padding)' : '') + '; no + or /', incl ? /^[A-Za-z0-9_-]*={0,2}$/.test(url) : /^[A-Za-z0-9_-]*$/.test(url)]);
    checks.push(['Length: ' + (incl ? '4 × ⌈' + n + ' ÷ 3⌉ = ' + 4 * Math.ceil(n / 3) : '⌈' + n + ' × 4 ÷ 3⌉ = ' + Math.ceil(n * 4 / 3)) + ' characters', L === (incl ? 4 * Math.ceil(n / 3) : Math.ceil(n * 4 / 3))]);
    checks.push(['Same bytes as standard Base64: swapping - to + and _ to /' + (incl ? '' : ' and adding padding') + ' gives ' + cut(std, 30), (function () { var s = toStd(url); while (s.length % 4) s += '='; return s === std; })()]);
    dec = B.decodeBytes(url, { variant: 'url', whitespace: 'reject', padding: incl ? 'required' : 'forbidden', canonical: 'require' });
    checks.push(['Strict round trip: decoding the output as Base64URL gives back the same ' + plural(n, 'byte'), dec.ok && eqBytes(dec.bytes, bytes)]);
    if (kind === 'text' && dec.ok) { var back = B.decodeText(dec.bytes, cs); checks.push(['The decoded bytes read back as exactly the original text', back.ok && back.text === txt]); }
    try { if (typeof btoa === 'function' && n <= 3000000) checks.push(['Cross-check: the browser’s btoa() on the same bytes, with + / swapped for - _ and padding ' + (incl ? 'kept' : 'removed') + ', is identical', toUrl(btoa(binStr(bytes))).replace(incl ? /$^/ : /=+$/, '') === url]); } catch (e) { }
    verify(checks);
  }

  var JWT = /^\s*([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]*)\s*$/;
  function decodeJwt(txt, opts) {
    var m = JWT.exec(txt), names = ['Header', 'Payload'], parts = [m[1], m[2], m[3]], html = '', outTxt = [], i, r, t, shown, nn = [];
    for (i = 0; i < 2; i++) {
      r = B.decodeBytes(parts[i], opts);
      if (!r.ok) { html += '<h3>' + names[i] + '</h3><p class="note ns-msg">' + esc(r.error) + '</p>'; continue; }
      t = B.decodeText(r.bytes, 'utf-8');
      if (!t.ok) { html += '<h3>' + names[i] + '</h3><p class="note ns-msg">' + esc(t.error) + '</p>'; continue; }
      try { shown = JSON.stringify(JSON.parse(t.text), null, 2); } catch (e) { shown = t.text; nn.push(names[i] + ' is not valid JSON.'); }
      html += '<h3>' + names[i] + ' <span class="ns-flag">' + plural(r.bytes.length, 'byte') + '</span></h3><pre class="al">' + esc(shown) + '</pre>'; outTxt.push(shown);
    }
    r = parts[2] ? B.decodeBytes(parts[2], opts) : null;
    html += '<h3>Signature</h3>' + (r && r.ok ? '<p class="note">' + plural(r.bytes.length, 'byte') + ' (hex): <code>' + esc(B.hex(r.bytes, 64)) + '</code></p>' : parts[2] ? '<p class="note ns-msg">' + esc(r.error) + '</p>' : '<p class="note">Empty signature (an unsigned token).</p>');
    jwtEl.innerHTML = '<h2>JSON Web Token view</h2>' + html + '<p class="note"><b>Decoded only, not verified.</b> Anyone can create a token with any contents. The signature is not checked here, so do not trust the claims. Never paste a live production token into any website.</p>';
    return { out: outTxt.join('\n\n'), notes: nn };
  }

  function decode(txt) {
    var strict = profEl.value === 'strict', kind = kindEl.value, cs = csEl.value, lossy = lossyEl.checked, padp = padpEl.value;
    var opts = { variant: 'url', whitespace: strict ? 'reject' : 'ignore', padding: padp, canonical: strict ? 'require' : 'ignore' };
    var r, t, bytes, nn, checks = [], acts = [], sig, std, cleaned, atobOk, m, j, outText;
    qEl.textContent = 'Decode · Base64URL (RFC 4648 §5) · ' + (strict ? 'strict' : 'compatibility') + ' · padding ' + (padp === 'optional' ? 'optional' : padp === 'required' ? 'required' : 'forbidden');
    jwtEl.innerHTML = '';
    if (txt === '') { clearAll(); status('info', 'Paste a Base64URL string to decode, for example Pj4-Pz8_.'); return; }
    if (txt.length > B.MAX_B64_CHARS) { clearAll(); status('err', 'Text mode is limited to ' + fmt(B.MAX_B64_CHARS) + ' Base64 characters; this input has ' + fmt(txt.length) + '. Use the file mode for larger data.'); return; }
    if (JWT.test(txt)) {
      j = decodeJwt(txt, { variant: 'url', whitespace: 'reject', padding: 'optional', canonical: 'ignore' });
      clearAllKeepJwt(); outEl.value = j.out; status('info', 'This looks like a JSON Web Token: three Base64URL parts separated by dots. The header and payload are decoded separately below. The signature is not verified.'); notes(j.notes); return;
    }
    r = B.decodeBytes(txt, opts);
    if (!r.ok) {
      clearAll();
      if (strict && (r.code === 'whitespace' || r.code === 'trailing-bits')) acts.push(['compat', 'Decode with the Compatibility profile']);
      if ((r.code === 'padding-missing') && padp === 'required') acts.push(['padopt', 'Make padding optional']);
      if (r.code === 'padding-forbidden' || (r.code === 'padding-count' && padp === 'forbidden')) acts.push(['padopt', 'Make padding optional']);
      if (r.code === 'invalid-char' && /[+\/]/.test(r.ch)) acts.push(['convert', 'Convert + and / to - and _ (shown in the input)']);
      if (r.code === 'invalid-char' && /[^A-Za-z0-9+\/=_\-\s]/.test(txt) && /\s.*\S|[^A-Za-z0-9+\/=_\-\s]/.test(txt) && !/[+\/]/.test(r.ch)) { acts.push(['toenc', 'Switch to Encode']); r.error += ' If this is ordinary text that you want to turn into Base64URL, switch the operation to Encode.'; }
      status('err', r.error, acts); return;
    }
    bytes = r.bytes; nn = r.notes.slice();
    if (kind === 'hex') { outText = hexOut(bytes); t = { ok: true, text: outText, replaced: 0 }; }
    else { t = B.decodeText(bytes, cs, { lossy: lossy }); }
    cleaned = txt.replace(/[ \t\r\n]/g, ''); std = B.encodeBytes(bytes, { variant: 'std', pad: true });
    if (!t.ok) {
      outEl.value = ''; sig = B.sniff(bytes);
      status('err', t.error + (sig ? ' These bytes begin with the signature of a ' + sig.name + ', so this is a file, not text.' : '') + ' Bytes (hex): ' + B.hex(bytes, 24) + '.', [['tohex', 'Show the bytes as hex'], ['lossy', 'Show invalid bytes as � instead']]);
      stats([['Base64URL characters', fmt(r.body), ''], ['Bytes decoded', fmt(bytes.length), ''], ['Text', 'not valid ' + B.CSNAME[cs], '']]); notes(nn); compare(bytes, cleaned, std); steps(bytes);
      verify([['The input is valid Base64URL: ' + fmt(r.body) + ' characters decode to ' + plural(bytes.length, 'byte'), true], ['The decoded bytes are valid ' + B.CSNAME[cs] + ' text', false]]); return;
    }
    outEl.value = t.text;
    if (t.replaced) nn.push(plural(t.replaced, 'invalid byte sequence') + ' shown as “�” (first at byte offset ' + t.firstBad + '). The original bytes cannot be recovered from this text.');
    status(r.notes.length || t.replaced ? 'info' : 'ok', 'Decoded ' + plural(r.body, 'Base64URL character') + ' to ' + plural(bytes.length, 'byte') + (kind === 'hex' ? ' (shown as hex).' : ' of ' + B.CSNAME[cs] + ' text (' + plural(B.countCp(t.text), 'character') + ').') + (r.notes.length ? ' Adjustments were made; see the notes below.' : ' The input is valid Base64URL' + (strict ? ' (strict)' : '') + '.'));
    stats([['Base64URL characters', fmt(r.body), r.pads ? r.pads + ' “=” padding' : 'no padding'], ['Bytes decoded', fmt(bytes.length), kind === 'hex' ? 'shown as hex' : B.CSNAME[cs]], ['“-” and “_”', fmt((cleaned.match(/[-_]/g) || []).length), 'URL-specific characters'], ['Standard Base64', fmt(std.length), 'same bytes, padded']].concat(r.whitespace ? [['Whitespace ignored', fmt(r.whitespace), 'reported']] : []));
    notes(nn); compare(bytes, cleaned, std); steps(bytes);
    checks.push(['Alphabet: every character is in the Base64URL alphabet (no + or /)' + (r.whitespace ? ' after the ' + r.whitespace + ' ignored whitespace' : ''), true]);
    checks.push(['Length: ' + r.body + ' characters → ⌊' + r.body + ' × 6 ÷ 8⌋ = ' + bytes.length + ' bytes', bytes.length === Math.floor(r.body * 6 / 8)]);
    checks.push(['Canonical: re-encoding the decoded bytes reproduces the input' + (r.pads ? '' : ' (unpadded)'), B.encodeBytes(bytes, { variant: 'url', pad: r.pads > 0 }) === cleaned]);
    try { atobOk = typeof atob === 'function' && cleaned.length <= 1000000 ? binStr(bytes) === atob(toStd(cleaned).replace(/=+$/, '')) : null; } catch (e) { atobOk = false; }
    if (atobOk !== null) checks.push(['Cross-check: the browser’s atob(), after swapping - _ for + /, returns identical bytes', atobOk]);
    if (kind === 'text') checks.push(['The decoded bytes are valid ' + B.CSNAME[cs] + (t.replaced ? ' except ' + plural(t.replaced, 'sequence') : ''), !t.replaced]);
    verify(checks);
  }
  function clearAllKeepJwt() { var h = jwtEl.innerHTML; clearAll(); jwtEl.innerHTML = h; stepsEl.innerHTML = '<p class="note">The working for a JSON Web Token is the same for each part; decode a single part to see its groups.</p>'; }

  function run() {
    var dec = dirEl.value === 'dec', hex = kindEl.value === 'hex';
    $('ns-eopts').hidden = dec; $('ns-dopts').hidden = !dec; $('ns-csw').hidden = hex;
    if (inLab) inLab.textContent = dec ? 'Base64URL to decode' : hex ? 'Hexadecimal bytes to encode' : 'Text to encode';
    if (outLab) outLab.textContent = dec ? (hex ? 'Decoded bytes (hex)' : 'Decoded text') : 'Base64URL output';
    if (kindLab) kindLab.textContent = dec ? 'Show the decoded bytes as' : 'The input is';
    $('ns-kind').options[0].textContent = dec ? 'Text' : 'Text';
    $('ns-kind').options[1].textContent = dec ? 'Hexadecimal bytes' : 'Hexadecimal bytes';
    inEl.placeholder = dec ? 'Pj4-Pz8_' : hex ? 'FB FF' : 'Type or paste text, in any language';
    $('ns-dl-b').textContent = dec ? 'Download result (.txt)' : 'Download Base64URL (.txt)';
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
  function reset() { dirEl.value = 'enc'; kindEl.value = 'text'; csEl.value = 'utf-8'; padEl.value = 'omit'; padpEl.value = 'optional'; profEl.value = 'compat'; lossyEl.checked = false; inEl.value = DEFAULT; outEl.value = ''; run(); }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act],[data-t]'), a, v;
    if (!b || !$('ns').contains(b)) return;
    a = b.getAttribute('data-act');
    if (b.hasAttribute('data-t')) { dirEl.value = b.getAttribute('data-d') || 'enc'; kindEl.value = b.getAttribute('data-k') || 'text'; inEl.value = b.getAttribute('data-t'); run(); inEl.focus(); return; }
    if (a === 'swap') { v = outEl.value; var was = dirEl.value; dirEl.value = was === 'enc' ? 'dec' : 'enc'; inEl.value = v; outEl.value = ''; run(); }
    else if (a === 'copy') { if (outEl.value) copy(outEl.value); else say('Nothing to copy yet.'); }
    else if (a === 'dl') { if (outEl.value) download(dirEl.value === 'dec' ? (kindEl.value === 'hex' ? 'decoded-bytes-hex.txt' : 'decoded-text.txt') : 'base64url-encoded.txt', outEl.value); else say('Nothing to download yet.'); }
    else if (a === 'clear') { inEl.value = ''; outEl.value = ''; run(); inEl.focus(); }
    else if (a === 'reset') reset();
    else if (a === 'compat') { profEl.value = 'compat'; run(); }
    else if (a === 'padopt') { padpEl.value = 'optional'; run(); }
    else if (a === 'lossy') { lossyEl.checked = true; run(); }
    else if (a === 'tohex') { kindEl.value = 'hex'; run(); }
    else if (a === 'convert') { inEl.value = toUrl(inEl.value); run(); }
    else if (a === 'toenc') { dirEl.value = 'enc'; run(); }
  });
  inEl.addEventListener('input', schedule);
  [dirEl, kindEl, csEl, padEl, padpEl, profEl, lossyEl].forEach(function (el) { el.addEventListener('change', run); el.addEventListener('input', run); });
  inEl.value = DEFAULT; run();
})();
