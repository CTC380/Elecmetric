/* Elecmetric Base64 toolkit, Mode 07 (Base64 Validator & Decoder): page script. Needs the globals B64 (tools/base64_engine.js) and B64VAL (tools/b64_validate_engine.js).
   Pasted text stays in this page. Decoded content is shown as escaped text only: nothing is rendered, opened or run. Nothing is stored in the browser (no saved history, no cookies) and nothing is sent anywhere. */
(function () {
  'use strict';
  var B = window.B64, V = window.B64VAL;
  function $(id) { return document.getElementById(id); }
  var profEl = $('ns-profile'), varEl = $('ns-var'), wsEl = $('ns-ws'), padEl = $('ns-pad'), canEl = $('ns-canon'), unEl = $('ns-unwrap'), inEl = $('ns-in');
  var qEl = $('ns-q'), errEl = $('ns-err'), ansEl = $('ns-ans'), statsEl = $('ns-stats'), chkEl = $('ns-checks'), ctxEl = $('ns-ctx'), fixEl = $('ns-fix'), decEl = $('ns-dec'), jwtEl = $('ns-jwt'), notesEl = $('ns-notes'), verEl = $('ns-verify'), noteEl = $('ns-note');
  var LAST = null, MAXCH = B.MAX_B64_CHARS;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function F(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function plural(n, w) { return F(n) + ' ' + w + (n === 1 ? '' : 's'); }
  var PNAME = { std: 'Strict RFC 4648 (standard)', url: 'Strict RFC 4648 (Base64URL)', mime: 'MIME (RFC 2045, line-wrapped)', lenient: 'Compatibility (lenient)', custom: 'Custom settings' };
  function status(kind, msg) { errEl.textContent = msg || ''; errEl.className = 'note ns-msg' + (kind === 'ok' ? ' okm' : kind === 'info' ? ' infom' : ''); inEl.classList.remove('bad'); inEl.removeAttribute('aria-invalid'); }
  function stats(arr) { statsEl.innerHTML = arr.length ? '<div class="b64st">' + arr.map(function (a) { return '<div class="st"><div class="sk">' + esc(a[0]) + '</div><div class="sv">' + esc(a[1]) + '</div>' + (a[2] ? '<div class="sk">' + esc(a[2]) + '</div>' : '') + '</div>'; }).join('') + '</div>' : ''; }
  function table(head, rows, label, raw) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(label) + '"><table class="ns-t">' + (head ? '<thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead>' : '') + '<tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return '<td' + (i > 0 ? ' class="r"' : '') + '>' + (raw && raw.indexOf(i) >= 0 ? c : esc(c)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  function clear() { ansEl.innerHTML = ''; stats([]); chkEl.innerHTML = ''; ctxEl.innerHTML = ''; fixEl.innerHTML = ''; decEl.innerHTML = ''; jwtEl.innerHTML = ''; notesEl.innerHTML = ''; verEl.innerHTML = '<p class="note">Checks run when the text is valid.</p>'; LAST = null; }
  function cfg() { return { variant: varEl.value, whitespace: wsEl.value, padding: padEl.value, canonical: canEl.value, unwrap: unEl.checked, lineMax: profEl.value === 'mime' ? 76 : 0 }; }
  function applyProfile() { var p = V.PROFILES[profEl.value]; if (!p) return; varEl.value = p.variant; wsEl.value = p.whitespace; padEl.value = p.padding; canEl.value = p.canonical; unEl.checked = !!p.unwrap; }
  function say(m) { noteEl.textContent = ''; setTimeout(function () { noteEl.textContent = m; }, 30); }
  var ICON = { pass: '✓', fail: '✗', info: 'ℹ', warn: '⚠', na: '–' }, WORD = { pass: 'Pass', fail: 'Fail', info: 'Note', warn: 'Warning', na: 'Not checked' };

  function renderText(bytes) {
    var d = B.decodeText(bytes, 'utf-8'), cut = 4000, t, ctrl;
    if (!d.ok) return '<p class="note">Not valid UTF-8 text, so it is shown as bytes only. ' + esc(d.error) + '</p>';
    t = d.text; ctrl = /[\u0000-\u0008\u000B\u000C\u000E-\u001F]/.test(t);
    return '<div class="note">Decoded as UTF-8 text' + (ctrl ? ' (contains control characters, shown as markers)' : '') + ':</div><pre class="ctx dtext" tabindex="0">' + esc(V.show(t.length > cut ? t.slice(0, cut) : t).replace(/↵/g, '↵\n')) + (t.length > cut ? '\n… (' + F(t.length - cut) + ' more characters)' : '') + '</pre>';
  }

  function run() {
    var text = inEl.value, c = cfg(), r, i, rows, s, st, nz;
    var nm = PNAME[profEl.value] || PNAME.custom; qEl.textContent = 'Check: ' + nm;
    status('info', ''); if (text === '') { clear(); status('info', 'Paste Base64 text, a Data URL, a PEM block or a JWT to check it.'); return; }
    if (text.length > MAXCH) { clear(); status('err', 'That is ' + F(text.length) + ' characters. This page checks up to ' + F(MAXCH) + '. Use Mode 03 (File to Base64) for large files.'); inEl.classList.add('bad'); inEl.setAttribute('aria-invalid', 'true'); return; }
    r = V.analyze(text, c); LAST = r;
    if (r.empty) { clear(); status('info', 'Nothing to check: the text is empty or only whitespace.'); return; }
    s = r.text; var cn = r.counts || {};
    /* verdict */
    if (r.ok) {
      status('ok', 'Valid Base64: ' + plural(r.bytes.length, 'byte') + ' decoded (' + nm + ').');
      ansEl.innerHTML = '<div class="adv okv"><b>✓ Valid Base64</b> — ' + esc(plural(cn.body, 'character')) + ' decode to <b>' + esc(plural(r.bytes.length, 'byte')) + '</b><br><span class="note">' + esc(nm + ' · ' + (r.variant === 'url' ? 'Base64URL' : 'standard') + ' alphabet' + (r.notes.length ? ' · ' + plural(r.notes.length, 'normalisation') + ' applied (listed below)' : ' · nothing was changed or ignored')) + '</span></div>';
    } else {
      var fe = r.findings.filter(function (f) { return f.level === 'error'; }), first = fe[0];
      status('err', first ? first.msg : 'The text is not valid Base64.'); inEl.classList.add('bad'); inEl.setAttribute('aria-invalid', 'true');
      ansEl.innerHTML = '<div class="adv badv"><b>✗ Not valid Base64</b> — ' + esc(plural(fe.length || 1, 'problem')) + ' found<br><span class="note">' + esc(nm + '. Nothing was decoded: the text is never partly accepted or cleaned up behind your back.') + '</span></div>';
    }
    /* stats */
    st = [['Verdict', r.ok ? 'Valid' : 'Invalid', nm], ['Base64 characters', F(cn.body || 0), 'letters, digits, ' + (r.variant === 'url' ? '- _' : '+ /')], ['Padding “=”', String(cn.pads || 0), r.ok ? (cn.pads ? 'padded' : 'none') : ''], ['Whitespace', F(cn.whitespace || 0), c.whitespace === 'ignore' ? 'ignored' : 'not allowed']];
    if (r.ok) st.push(['Decoded size', F(r.bytes.length) + ' bytes', B.humanSize(r.bytes.length)]); else st.push(['Problems', String(r.findings.filter(function (f) { return f.level === 'error'; }).length), 'see the checks']);
    stats(st);
    /* checks register */
    rows = r.checks.map(function (k) { return ['<span class="cs ' + k.state + '">' + ICON[k.state] + ' ' + WORD[k.state] + '</span>', k.label, k.detail]; });
    chkEl.innerHTML = '<h3>Validation checks</h3>' + table(['Result', 'Check', 'Detail'], rows, 'validation checks', [0]);
    /* error context */
    var h = '';
    if (!r.ok && r.firstError) {
      var lc = V.lineCol(s, r.firstError.pos - 1), x = r.firstError.ctx;
      h += '<h3>Where the first problem is</h3><p class="note">Position ' + F(r.firstError.pos) + ' (line ' + lc.line + ', column ' + lc.col + ')' + (r.unwrapped ? ' of the extracted text' : '') + '. Invisible characters are marked: · space, ⇥ tab, ↵ line feed, ␍ carriage return, ‹U+…› others.</p><pre class="ctx" tabindex="0">' + esc(x.before) + '<mark>' + esc(x.ch) + '</mark>' + esc(x.after) + '</pre>';
    }
    if (r.invalid && r.invalid.length) {
      rows = r.invalid.slice(0, 20).map(function (e) { var l = V.lineCol(s, e.pos - 1); return [String(e.pos), l.line + ':' + l.col, B.describeChar(e.ch)]; });
      h += '<h3>Characters that are not Base64</h3>' + table(['Position', 'Line:column', 'Character'], rows, 'invalid characters') + (r.invalid.length > 20 ? '<p class="note">… and ' + F(r.invalid.length - 20) + ' more.</p>' : '');
    }
    if (r.wrong && r.wrong.length) {
      rows = r.wrong.slice(0, 20).map(function (e) { var l = V.lineCol(s, e.pos - 1); return [String(e.pos), l.line + ':' + l.col, e.ch, e.ch === '+' ? 'Base64URL: -' : e.ch === '/' ? 'Base64URL: _' : e.ch === '-' ? 'standard: +' : 'standard: /']; });
      h += '<h3>Characters from the other alphabet</h3>' + table(['Position', 'Line:column', 'Character', 'Equivalent'], rows, 'other-alphabet characters') + (r.wrong.length > 20 ? '<p class="note">… and ' + F(r.wrong.length - 20) + ' more.</p>' : '');
    }
    ctxEl.innerHTML = h;
    /* fix */
    h = '';
    if (r.fix && r.fix.kind === 'none') h = '<h3>Repair</h3><p class="note">' + esc(r.fix.reason) + '</p>';
    else if (r.fix) {
      h = '<h3>' + (r.fix.kind === 'repair' ? 'Suggested repair' : 'Canonical form') + '</h3><p class="note">' + (r.fix.kind === 'repair' ? 'These explicit changes make the text valid. Nothing is applied until you press the button.' : 'The text is valid, but it is not written in the canonical form. This is what a standard encoder would produce for the same bytes.') + '</p><ul class="hnotes">' + r.fix.steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
        '<label class="ns-l" for="ns-fixtext">' + (r.fix.kind === 'repair' ? 'Repaired text' : 'Canonical text') + '</label><textarea id="ns-fixtext" class="ns-in" rows="3" readonly spellcheck="false">' + esc(r.fix.text.length > 20000 ? r.fix.text.slice(0, 20000) : r.fix.text) + '</textarea>' + (r.fix.text.length > 20000 ? '<p class="note">Shown shortened: ' + F(r.fix.text.length) + ' characters. The buttons use the whole text.</p>' : '') +
        '<div class="ns-act"><button type="button" class="btn2" data-act="usefix">Replace the input with this</button><button type="button" class="btn2" data-act="copyfix">Copy</button></div>';
    }
    fixEl.innerHTML = h;
    /* decoded */
    h = '';
    if (r.ok) {
      var det = B.detect(r.bytes), rows2 = [['Size', F(r.bytes.length) + ' bytes (' + B.humanSize(r.bytes.length) + ')'], ['Content type', det.kind === 'empty' ? 'No data' : det.name + (det.by === 'signature' ? ' (from the file signature)' : det.by === 'content' ? ' (from the content)' : '')]];
      if (det.kind !== 'empty') rows2.push(['Suggested MIME type · extension', det.mime + (det.ext ? ' · .' + det.ext : '')]);
      if (r.unwrapped && r.unwrapped.kind === 'dataurl') rows2.push(['Data URL type', r.unwrapped.mime]);
      if (r.unwrapped && r.unwrapped.kind === 'pem') rows2.push(['PEM label', r.unwrapped.label]);
      rows2.push(['First bytes (hex)', B.hex(r.bytes, 48) || '(none)']);
      h = '<h3>Decoded data</h3>' + table(null, rows2, 'decoded data').replace(/<td class="r">/g, '<td class="r">') + (r.bytes.length ? renderText(r.bytes) : '') + '<p class="note">Nothing is opened, rendered or run. To download the decoded bytes as a file, use Mode 03 (File to Base64 &amp; Base64 to File).</p>';
      if (det.kind === 'text' && /active content/.test(det.name)) h += '<p class="note warn">This content can run code if opened in a browser. Do not open it from an unknown source.</p>';
    }
    decEl.innerHTML = h;
    /* jwt */
    h = '';
    if (r.jwt) {
      var j = r.jwt;
      h = '<h3>JSON Web Token parts</h3>' + table(['Part', 'Characters', 'Base64URL', 'Decoded'], j.parts.map(function (p) { return [p.name, F(p.chars), p.ok ? '✓ valid' : '✗ ' + p.error, p.ok ? (p.json !== null && p.json !== undefined ? 'JSON' : F(p.bytes) + ' bytes') : '']; }), 'JWT parts') + j.parts.filter(function (p) { return p.pretty; }).map(function (p) { return '<div class="note">' + esc(p.name) + ' (JSON):</div><pre class="ctx dtext" tabindex="0">' + esc(p.pretty) + '</pre>'; }).join('') + j.parts.filter(function (p) { return p.jsonError; }).map(function (p) { return '<p class="note warn">' + esc(p.name + ': ' + p.jsonError) + '</p>'; }).join('') + (j.times.length ? '<p class="note">' + esc(j.times.map(function (t) { return t[0] + ' = ' + t[1]; }).join(' · ')) + ' (UTC)</p>' : '') + '<ul class="hnotes">' + j.warnings.map(function (w) { return '<li class="warn">' + esc(w) + '</li>'; }).join('') + '<li>' + esc(j.note) + '</li></ul>';
    }
    jwtEl.innerHTML = h;
    /* normalisations and other findings */
    nz = [];
    if (r.notes.length) r.notes.forEach(function (n) { nz.push(n); });
    r.findings.forEach(function (f) { if (f.level === 'warn') nz.push('!' + f.msg); else if (f.level === 'info') nz.push(f.msg); });
    notesEl.innerHTML = nz.length ? '<h3>Normalisation and notes</h3><ul class="hnotes">' + nz.map(function (n) { return '<li' + (n.charAt(0) === '!' ? ' class="warn"' : '') + '>' + esc(n.replace(/^!/, '')) + '</li>'; }).join('') + '</ul>' : (r.ok ? '<h3>Normalisation and notes</h3><p class="note">None: the text was decoded exactly as written. Nothing was ignored, added or changed.</p>' : '');
    /* independent cross-check */
    var chk = [];
    if (r.ok) {
      var norm = s.replace(/[ \t\r\n]/g, ''), std = norm.replace(/-/g, '+').replace(/_/g, '/'), sb = std.replace(/=+$/, ''), padded = sb + '===='.slice(0, (4 - (sb.length % 4)) % 4), same = true, k, bin, again;
      try { bin = atob(padded); same = bin.length === r.bytes.length; for (k = 0; same && k < bin.length; k++) if (bin.charCodeAt(k) !== r.bytes[k]) same = false; chk.push(['The browser’s own atob() decoder gives the same ' + F(r.bytes.length) + ' bytes', same]); } catch (e) { chk.push(['The browser’s own atob() decoder gives the same bytes (it refused: ' + e.message + ')', false]); }
      try { var parts = []; for (k = 0; k < r.bytes.length; k += 8192) parts.push(String.fromCharCode.apply(null, Array.prototype.slice.call(r.bytes, k, Math.min(r.bytes.length, k + 8192)))); again = btoa(parts.join('')); var stdCanon = r.canonical.replace(/-/g, '+').replace(/_/g, '/'), want = stdCanon.replace(/=+$/, ''); chk.push(['The browser’s btoa() re-encodes the bytes to the canonical text (' + F(again.replace(/=+$/, '').length) + ' characters before padding)', again.replace(/=+$/, '') === want]); } catch (e2) { chk.push(['btoa() re-encoding', false]); }
      chk.push(['Length rule: ' + F(cn.body) + ' characters hold ⌊' + F(cn.body) + ' × 6 ÷ 8⌋ = ' + F(Math.floor(cn.body * 6 / 8)) + ' bytes', Math.floor(cn.body * 6 / 8) === r.bytes.length]);
    }
    verEl.innerHTML = chk.length ? '<ul class="vl">' + chk.map(function (v) { return '<li>' + (v[1] ? '✓ ' : '✗ ') + esc(v[0]) + '</li>'; }).join('') + '</ul>' : '<p class="note">Checks run when the text is valid.</p>';
    say(r.ok ? 'Valid Base64, ' + r.bytes.length + ' bytes.' : 'Not valid Base64.');
  }

  var SAMPLES = {
    rfc: ['std', 'Zm9vYmE='], jwt: ['url', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c'],
    space: ['std', 'SGVsbG8g V29ybGQ='], nopad: ['std', 'SGVsbG8gV29ybGQ'], bits: ['std', 'Zh=='], mixed: ['lenient', 'a+b-cd=='], nbsp: ['std', 'SGVsbG8g V29ybGQ='],
    dataurl: ['lenient', 'data:text/plain;base64,SGVsbG8sIEJhc2U2NCE='], mime: ['mime', 'TWFueSBoYW5kcyBtYWtlIGxpZ2h0IHdvcmsuIE1hbnkgaGFuZHMgbWFrZSBsaWdodCB3b3JrLiBNYW55IGhh\r\nbmRzIG1ha2UgbGlnaHQgd29yay4=\r\n'], pem: ['mime', '-----BEGIN CERTIFICATE-----\nSGVsbG8sIGNlcnRpZmljYXRl\n-----END CERTIFICATE-----'], joined: ['std', 'Zg==Zg==']
  };
  function sample(k) { var s = SAMPLES[k]; if (!s) return; reset(); profEl.value = s[0]; applyProfile(); inEl.value = s[1]; run(); }
  function reset() { profEl.value = 'std'; applyProfile(); inEl.value = ''; run(); }
  function copy(t) { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { say('Copied.'); }, function () { say('Copy failed.'); }); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act],[data-s]'), a;
    if (!b || !$('ns').contains(b)) return;
    if (b.hasAttribute('data-s')) { sample(b.getAttribute('data-s')); return; }
    a = b.getAttribute('data-act');
    if (a === 'reset') reset();
    else if (a === 'clear') { inEl.value = ''; run(); inEl.focus(); }
    else if (a === 'usefix' && LAST && LAST.fix && LAST.fix.text !== undefined) { inEl.value = LAST.fix.text; run(); say('The input was replaced with the suggested text.'); }
    else if (a === 'copyfix' && LAST && LAST.fix && LAST.fix.text !== undefined) copy(LAST.fix.text);
    else if (a === 'copydec' && LAST && LAST.bytes) { var d = B.decodeText(LAST.bytes, 'utf-8'); if (d.ok) copy(d.text); }
  });
  profEl.addEventListener('change', function () { if (profEl.value !== 'custom') applyProfile(); run(); });
  [varEl, wsEl, padEl, canEl, unEl].forEach(function (el) { el.addEventListener('change', function () { profEl.value = 'custom'; run(); }); });
  inEl.addEventListener('input', run);
  applyProfile(); run();
})();
