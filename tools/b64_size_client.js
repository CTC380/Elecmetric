/* Elecmetric Base64 toolkit, Mode 06 (Base64 Size Calculator): page script. Needs the globals B64 (tools/base64_engine.js) and B64SZ (tools/b64_size_engine.js).
   Sizes are calculated with exact integer arithmetic. A chosen file is never opened: only its size is read. Typed or pasted text stays in this page. Nothing is stored (no localStorage, history or cookies) and nothing is sent anywhere. */
(function () {
  'use strict';
  var B = window.B64, Z = window.B64SZ;
  function $(id) { return document.getElementById(id); }
  var dirEl = $('ns-dir'), srcEl = $('ns-src'), nEl = $('ns-n'), unitEl = $('ns-unit'), fileEl = $('ns-file'), textEl = $('ns-text'), fmtEl = $('ns-fmt'), wrapEl = $('ns-wrap'), wnEl = $('ns-wn'), eolEl = $('ns-eol'), trailEl = $('ns-trail'), formEl = $('ns-form'), mimeEl = $('ns-mime'), labelEl = $('ns-label'), countEl = $('ns-count');
  var dsrcEl = $('ns-dsrc'), lnEl = $('ns-ln'), lunitEl = $('ns-lunit'), dpadEl = $('ns-dpad'), inEl = $('ns-in');
  var qEl = $('ns-q'), errEl = $('ns-err'), ansEl = $('ns-ans'), statsEl = $('ns-stats'), brkEl = $('ns-brk'), eqEl = $('ns-eq'), workEl = $('ns-work'), notesEl = $('ns-notes'), verEl = $('ns-verify'), refEl = $('ns-ref'), noteEl = $('ns-note');
  var S = { fsize: null, fname: '' }, MAXBUILD = 3000000;
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  var F = Z.fmt, H = Z.human;
  function plural(n, w) { return F(n) + ' ' + w + (n === 1n || n === 1 ? '' : 's'); }

  function status(kind, msg) { errEl.textContent = msg || ''; errEl.className = 'note ns-msg' + (kind === 'ok' ? ' okm' : kind === 'info' ? ' infom' : ''); [nEl, lnEl, textEl, inEl, wnEl, countEl].forEach(function (e) { e.classList.remove('bad'); e.removeAttribute('aria-invalid'); }); }
  function bad(el) { el.classList.add('bad'); el.setAttribute('aria-invalid', 'true'); }
  function stats(arr) { statsEl.innerHTML = arr.length ? '<div class="b64st">' + arr.map(function (a) { return '<div class="st"><div class="sk">' + esc(a[0]) + '</div><div class="sv">' + esc(a[1]) + '</div>' + (a[2] ? '<div class="sk">' + esc(a[2]) + '</div>' : '') + '</div>'; }).join('') + '</div>' : ''; }
  function notes(arr) { notesEl.innerHTML = arr && arr.length ? '<ul class="hnotes">' + arr.map(function (n) { return '<li' + (n.charAt(0) === '!' ? ' class="warn"' : '') + '>' + esc(n.replace(/^!/, '')) + '</li>'; }).join('') + '</ul>' : ''; }
  function verify(arr) { verEl.innerHTML = arr && arr.length ? '<ul class="vl">' + arr.map(function (v) { return '<li>' + (v[1] === null ? 'ℹ ' : v[1] ? '✓ ' : '✗ ') + esc(v[0]) + '</li>'; }).join('') + '</ul>' : '<p class="note">Checks run when the input is valid.</p>'; }
  function table(head, rows, label) { return '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: ' + esc(label) + '">' + '<table class="ns-t">' + (head ? '<thead><tr>' + head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead>' : '') + '<tbody>' + rows.map(function (r) { return '<tr>' + r.map(function (c, i) { return (i === 0 && !head ? '<th scope="row">' : '<td' + (i > 0 ? ' class="r"' : '') + '>') + esc(c) + (i === 0 && !head ? '</th>' : '</td>'); }).join('') + '</tr>'; }).join('') + '</tbody></table></div>'; }
  function clear() { ansEl.innerHTML = ''; stats([]); brkEl.innerHTML = ''; eqEl.innerHTML = ''; workEl.innerHTML = '<p class="note">Enter a size to see the working.</p>'; notes([]); verify(null); refEl.innerHTML = ''; }

  function opts() {
    var f = fmtEl.value, w = parseInt(wrapEl.value, 10), r = { pad: /pad$/.test(f) && !/nopad$/.test(f), url: /^url/.test(f), eol: eolEl.value === 'crlf' ? 2 : 1, trailing: trailEl.checked, form: formEl.value, mime: mimeEl.value.trim() || 'application/octet-stream', label: labelEl.value.trim() || 'CERTIFICATE', wrap: 0 };
    if (wrapEl.value === 'custom') { w = parseInt(wnEl.value, 10); if (!(w >= 1 && w <= 100000)) return { error: 'The line width must be a whole number from 1 to 100,000.', bad: wnEl }; }
    r.wrap = isNaN(w) ? 0 : w; return r;
  }
  function wrapNote(o) { return o.wrap ? ' with a line break after every ' + o.wrap + ' characters (' + (o.eol === 2 ? 'CRLF, 2 bytes' : 'LF, 1 byte') + ')' : ''; }

  function getN() {
    var s = srcEl.value, p, t, u8, cp;
    if (s === 'file') { if (S.fsize === null) return { empty: true, msg: 'Choose a file. Only its size is read: the content is not opened.' }; return { N: BigInt(S.fsize), how: 'The file “' + S.fname + '” is ' + F(S.fsize) + ' bytes. Only its size was read; the content was not opened.' }; }
    if (s === 'text') { t = textEl.value; if (t === '') return { empty: true, msg: 'Type or paste text. Base64 encodes its UTF-8 bytes.' }; u8 = B.encodeText(t, 'utf-8'); if (!u8.ok) return { error: u8.error || 'The text contains a character that cannot be written as UTF-8.', bad: textEl }; cp = B.countCp(t); return { N: BigInt(u8.bytes.length), how: 'The text has ' + F(cp) + ' character' + (cp === 1 ? '' : 's') + ', which is ' + F(u8.bytes.length) + ' bytes in UTF-8. Base64 is calculated from the bytes.', bytes: u8.bytes }; }
    p = Z.parseSize(nEl.value, unitEl.value); if (p.empty) return { empty: true, msg: 'Enter a size, for example 1 MB or 1,000 bytes.' }; if (!p.ok) return { error: p.error, bad: nEl };
    return { N: p.bytes, how: p.rounded ? 'The size is not a whole number of bytes, so it was rounded up to ' + F(p.bytes) + ' bytes.' : '' };
  }

  function builtLength(N, o, L) {
    /* independent check: really build the text for N zero bytes and measure it */
    var n = Number(N), enc = B.encodeBytes(new Uint8Array(n), { variant: o.url ? 'url' : 'std', pad: o.pad }), w = o.wrap, eol = o.eol === 2 ? '\r\n' : '\n', body, lines, i, head = '', foot = '';
    if (o.form === 'pem') w = 64;
    if (w && enc.length) { lines = []; for (i = 0; i < enc.length; i += w) lines.push(enc.slice(i, i + w)); body = lines.join(eol); if (o.trailing && o.form !== 'pem') body += eol; } else body = enc;
    if (o.form === 'dataurl') return ('data:' + o.mime + ';base64,' + body).length;
    if (o.form === 'json') return JSON.stringify(body).length;
    if (o.form === 'pem') { head = '-----BEGIN ' + o.label + '-----' + eol; foot = (enc.length ? eol : '') + '-----END ' + o.label + '-----' + (o.trailing ? eol : ''); return (head + body + foot).length; }
    return body.length;
  }

  function reference(o) {
    var rows = [], ns = [[1n, '1 byte'], [2n, '2 bytes'], [3n, '3 bytes'], [10n, '10 bytes'], [100n, '100 bytes'], [1000n, '1,000 bytes'], [1000n, '1 KB'], [1024n, '1 KiB'], [10000n, '10 KB'], [100000n, '100 KB'], [1000000n, '1 MB'], [1048576n, '1 MiB'], [10000000n, '10 MB'], [100000000n, '100 MB'], [1000000000n, '1 GB']], i, r, seen = {};
    for (i = 0; i < ns.length; i++) { if (i === 6) { } r = Z.total(ns[i][0], o); rows.push([ns[i][1], F(ns[i][0]), F(r.total), Z.pctExpansion(ns[i][0], r.total) + '%']); }
    var pat = []; for (i = 1n; i <= 12n; i++) { r = Z.total(i, o); pat.push([String(i), F(r.data), String(r.pad), Z.pctExpansion(i, r.data) + '%']); }
    refEl.innerHTML = '<h3>Sizes at a glance</h3><p class="note">For the format and wrapper chosen above.</p>' + table(['Original', 'Bytes', 'Text size (characters)', 'Expansion'], rows, 'sizes at a glance') + '<h3>The step pattern for small sizes</h3><p class="note">The length grows in steps of 4, because 3 bytes always become 4 characters. Padding fills the last group.</p>' + table(['Original bytes', 'Base64 characters', '“=” padding', 'Expansion'], pat, 'step pattern');
  }

  function encode() {
    var g = getN(), o, N, r, c, cnt, cnts, nn = [], chk = [], rows, W = [], steps, base, wr, L, Lu, rem, eq, uq, built, sd, t;
    qEl.textContent = 'Size to Base64 length';
    if (g.empty) { clear(); status('info', g.msg); return; }
    if (g.error) { clear(); status('err', g.error); if (g.bad) bad(g.bad); return; }
    o = opts(); if (o.error) { clear(); status('err', o.error); bad(o.bad); return; }
    cnts = countEl.value.replace(/[\s,_]/g, ''); if (!/^\d{1,9}$/.test(cnts) || BigInt(cnts) < 1n) { clear(); status('err', 'The number of items must be a whole number from 1 to 999,999,999.'); bad(countEl); return; } cnt = BigInt(cnts);
    N = g.N; r = Z.total(N, o); L = r.data; Lu = Z.chars(N, false); rem = N % 3n;
    base = o.pad ? '4 × ⌈N ÷ 3⌉' : '⌈4 × N ÷ 3⌉';
    var perr = r.total === L ? '' : ' (' + F(r.total) + ' with the wrapping)';
    status('ok', plural(N, 'byte') + ' become ' + plural(L, 'Base64 character') + (r.total !== L ? ', ' + F(r.total) + ' characters of text in total.' : '.'));
    ansEl.innerHTML = '<div class="adv info"><b>' + esc(F(N) + ' bytes') + '</b> → <b>' + esc(F(L)) + ' Base64 characters</b>' + (r.total !== L ? ' → <b>' + esc(F(r.total)) + ' characters in total</b>' : '') + '<br><span class="note">' + esc(Z.pctExpansion(N, r.total) ? Z.pctExpansion(N, r.total) + '% compared with the original' + (cnt > 1n ? '' : '') : 'An empty input gives empty Base64') + '</span></div>';
    stats([['Original size', H(N, false), F(N) + ' bytes'], ['Base64 characters', F(L), (o.pad ? 'with ' + r.pad + ' “=”' : 'no padding')], ['Total text size', F(r.total), r.total === L ? 'no extras' : 'with ' + (o.form === 'bare' ? 'line breaks' : 'wrapper')], ['Expansion', Z.pctExpansion(N, r.total) === null ? '–' : Z.pctExpansion(N, r.total) + '%', 'compared with the original'], ['Extra bytes', F(r.extra), 'on top of the original']]);
    rows = [['Original bytes (N)', F(N)], ['Complete 3-byte groups ⌊N ÷ 3⌋', F(N / 3n) + ' → ' + F(N / 3n * 4n) + ' characters'], ['Leftover bytes (N mod 3)', rem === 0n ? '0 → no padding needed' : rem === 1n ? '1 → 2 characters' + (o.pad ? ' + 2 “=”' : '') : '2 → 3 characters' + (o.pad ? ' + 1 “=”' : '')], ['Base64 characters' + (o.pad ? ' (including “=” padding)' : ' (no padding)'), F(L)], ['Padding characters “=”', o.pad ? String(r.pad) : '0 (omitted; ' + r.pad + ' would be added)']];
    if (o.form === 'pem') rows.push(['Line breaks (PEM wraps at 64)', F(r.breaks) + ' × ' + o.eol + ' byte' + (o.eol === 1 ? '' : 's') + ' = ' + F(r.breakBytes)]); else if (o.wrap) rows.push(['Line breaks (every ' + o.wrap + ')', F(r.breaks) + ' × ' + o.eol + ' byte' + (o.eol === 1 ? '' : 's') + ' = ' + F(r.breakBytes)]);
    if (r.prefix || r.suffix) rows.push([o.form === 'dataurl' ? 'Data URL prefix “data:' + o.mime + ';base64,”' : o.form === 'json' ? 'JSON string quotes' : 'PEM BEGIN and END lines (' + o.label + ')', F(r.prefix + r.suffix)]);
    rows.push(['Total text size', F(r.total)]); brkEl.innerHTML = '<h3>Where the characters come from</h3>' + table(null, rows, 'breakdown');
    eq = [['Original size', H(N, false) + ' · ' + H(N, true)], ['Base64 text size', H(L, false) + ' · ' + H(L, true)], ['Total text size', H(r.total, false) + ' · ' + H(r.total, true)], ['Stored as a UTF-16 string (JavaScript, Java, .NET: 2 bytes per character)', H(r.total * 2n, false)]];
    if (cnt > 1n) eq.push(['For ' + F(cnt) + ' items: original → text', H(N * cnt, false) + ' → ' + H(r.total * cnt, false) + ' (+' + H(r.extra * cnt, false) + ')']);
    if (!o.url) { uq = Z.urlQuery(Lu, o.pad ? r.pad : 0n); eq.push(['Standard Base64 percent-encoded in a URL or form (+ / = become %2B %2F %3D): expected for random data', F(uq.expected) + ' characters']); eq.push(['… worst case (every character a + or /)', F(uq.worst) + ' characters']); } else eq.push(['Base64URL in a URL or form', 'no change: - and _ need no escaping' + (o.pad ? ', but “=” would become %3D' : '')]);
    eqEl.innerHTML = '<h3>The same size in other terms</h3>' + table(null, eq, 'equivalents');
    steps = []; steps.push('N = ' + F(N) + ' bytes.'); steps.push('Groups of 3 bytes: ⌈N ÷ 3⌉ = ⌈' + F(N) + ' ÷ 3⌉ = ' + F(Z.ceilDiv(N, 3n)) + '.'); steps.push(o.pad ? 'Padded: L = 4 × ' + F(Z.ceilDiv(N, 3n)) + ' = ' + F(L) + ' characters (' + r.pad + ' of them “=”).' : 'Unpadded: L = ⌈4 × ' + F(N) + ' ÷ 3⌉ = ⌈' + F(4n * N) + ' ÷ 3⌉ = ' + F(L) + ' characters (a padded text would have ' + r.pad + ' more).');
    if (r.breaks > 0n || (o.wrap && L > 0n)) steps.push('Wrapping: ⌈' + F(L) + ' ÷ ' + (o.form === 'pem' ? 64 : o.wrap) + '⌉ = ' + F(r.lines) + ' lines, so ' + F(r.breaks) + ' line ending' + (r.breaks === 1n ? '' : 's') + ' × ' + o.eol + ' byte' + (o.eol === 1 ? '' : 's') + ' = ' + F(r.breakBytes) + ' bytes.');
    if (r.prefix + r.suffix > 0n) steps.push('Wrapper text adds ' + F(r.prefix + r.suffix) + ' characters.');
    steps.push('Total: ' + F(r.total) + ' characters = ' + Z.pctExpansion(N, r.total) + '% compared with the original.' ); if (N === 0n) steps[steps.length - 1] = 'Total: ' + F(r.total) + ' characters.';
    workEl.innerHTML = '<p class="note">' + esc(o.pad ? 'Padded Base64: L = 4 × ⌈N ÷ 3⌉.' : 'Unpadded Base64: L = ⌈4 × N ÷ 3⌉.') + (o.url ? ' Base64URL uses the same lengths: only two characters of the alphabet differ.' : '') + '</p><ol class="steps">' + steps.map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('') + '</ol>';
    if (g.how) nn.push(g.how);
    if (N === 0n) nn.push('An empty input encodes to an empty string. Wrappers still have their own length.');
    else if (N < 100n) nn.push('Small inputs expand more: the length is always rounded up to whole groups of 4, and padding fills the last one. One byte becomes 4 characters (+300%).');
    if (o.form === 'pem') nn.push('PEM text is always wrapped at 64 characters, so the line width setting is ignored. “Final line ending” adds a line ending after the END line.');
    if (o.form === 'dataurl') { nn.push('A Data URL uses standard Base64 (with + and /). ' + (o.url ? '!Base64URL is not valid inside a Data URL, so the standard alphabet is needed there; the length is the same.' : '')); if (r.total > 100000n) nn.push('!A Data URL of ' + F(r.total) + ' characters is too large to embed in a web page: it bloats the document and cannot be cached on its own. Link to the file instead.'); else if (r.total > 32768n) nn.push('This Data URL is large. Embedded data is downloaded again with every page; above roughly 10 to 20 KB a separate file is usually better.'); }
    if (o.form === 'json') nn.push('Some JSON writers (for example PHP’s json_encode by default) write “/” as “\\/”, which adds one character for each “/” in the Base64.');
    if (o.wrap && o.form !== 'pem' && o.wrap !== 64 && o.wrap !== 76) nn.push('A line width of ' + o.wrap + ' is unusual. PEM uses 64 and MIME (e-mail) uses 76.');
    if (o.wrap && !o.pad) nn.push('Unpadded text is usually not line-wrapped; wrapped formats such as MIME and PEM expect the padded form.');
    if (o.wrap === 76 && o.eol === 1 && o.form === 'bare') nn.push('MIME (RFC 2045) lines end with CRLF. Switch the line ending to CRLF if you are sizing e-mail attachments.');
    if (o.url && o.pad) nn.push('RFC 4648 allows Base64URL with padding, but most JWT and web uses omit it.');
    S.nn = nn; notes(nn);
    t = N <= BigInt(MAXBUILD) && r.total <= BigInt(MAXBUILD * 2);
    if (t) { built = builtLength(N, o, L); chk.push(['Built the real text for ' + F(N) + ' bytes with the Base64 engine' + wrapNote(o) + (o.form !== 'bare' ? ' and the ' + { dataurl: 'Data URL', json: 'JSON string', pem: 'PEM' }[o.form] + ' wrapper' : '') + ': it is exactly ' + F(built) + ' characters', BigInt(built) === r.total]); }
    else chk.push(['The exact length was calculated with integer arithmetic; the text is too large to build here for a check', null]);
    chk.push(['Bit count: ' + F(N * 8n) + ' bits ÷ 6 bits per character, rounded up = ' + F(Z.ceilDiv(N * 8n, 6n)) + ' unpadded characters', Z.ceilDiv(N * 8n, 6n) === Lu]);
    chk.push(['Reverse: ' + F(L) + ' Base64 characters can only come from a size between ' + F(Z.decodeRange(L, o.pad).min) + ' and ' + F(Z.decodeRange(L, o.pad).max) + ' bytes, which includes ' + F(N), (function () { var d = Z.decodeRange(L, o.pad); return d.ok && d.min <= N && d.max >= N; })()]);
    chk.push(['Formula result: ' + base + ' = ' + F(L), null]); S.chk = chk; verify(chk); reference(o);
  }

  function decode() {
    var s = dsrcEl.value, pad = dpadEl.value === 'padded', nn = [], chk = [], rows, R, L, p, f, N, cs, text, n2, d, steps;
    qEl.textContent = 'Base64 length to original size';
    if (s === 'text') {
      text = inEl.value; if (text === '') { clear(); status('info', 'Paste Base64 text to count its characters and find the original size.'); return; }
      f = Z.fromText(text); if (!f.ok) { clear(); status('err', f.error); bad(inEl); return; }
      N = f.bytes; L = f.chars;
      status('ok', 'The text holds ' + plural(L, 'Base64 character') + (f.pads ? ' and ' + f.pads + ' “=”' : '') + ', which decode to ' + plural(N, 'byte') + '.');
      ansEl.innerHTML = '<div class="adv info"><b>' + esc(F(L + BigInt(f.pads)) + ' characters') + '</b> → <b>' + esc(F(N) + ' bytes') + '</b> originally<br><span class="note">' + esc(H(N, false) + ' · ' + H(N, true)) + '</span></div>';
      stats([['Original size', H(N, false), F(N) + ' bytes'], ['Base64 characters', F(L), 'without “=” and spaces'], ['Padding “=”', String(f.pads), f.padded ? 'padded' : f.unpadded ? 'omitted (unpadded)' : 'none needed'], ['Spaces and line breaks', F(f.whitespace), 'ignored'], ['Alphabet', f.std && f.url ? 'mixed' : f.url ? 'Base64URL' : f.std ? 'standard' : 'no + / - _', f.std && f.url ? 'both kinds present' : 'by the characters used']]);
      rows = [['Characters in the text (all)', F(text.length)], ['Whitespace ignored', F(f.whitespace)], ['Base64 characters', F(L)], ['“=” padding characters', String(f.pads)], ['Characters including padding', F(f.total)], ['Complete 4-character groups', F(f.total / 4n)], ['Original bytes', F(N)]]; brkEl.innerHTML = '<h3>What was counted</h3>' + table(null, rows, 'what was counted');
      eqEl.innerHTML = ''; steps = ['Base64 characters (without padding and whitespace): ' + F(L) + '.', 'Each character carries 6 bits: ' + F(L) + ' × 6 = ' + F(L * 6n) + ' bits.', 'Whole bytes: ⌊' + F(L * 6n) + ' ÷ 8⌋ = ' + F(N) + ' bytes (the remaining ' + F(L * 6n % 8n) + ' bits are padding bits and must be zero).'];
      workEl.innerHTML = '<ol class="steps">' + steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
      if (f.std && f.url) nn.push('!The text mixes standard (+ /) and URL-safe (- _) characters, which no single Base64 variant allows. The size is counted anyway; Mode 07 (Base64 Validator) explains such problems.'); else if (f.url) nn.push('The text uses the URL-safe alphabet (- and _).');
      if (f.unpadded) nn.push('The “=” padding is missing. That is normal for Base64URL (JWT) and is counted correctly.');
      nn.push('This page counts characters only. It does not check that the bits at the end are zero or that the text decodes cleanly; use Mode 07 (Base64 Validator) for that.');
      S.nn = nn; notes(nn);
      if (text.length <= MAXBUILD && !(f.std && f.url)) { try { d = B.decodeBytes(text, { variant: f.url ? 'url' : 'std', whitespace: 'ignore', padding: 'optional', canonical: 'ignore' }); chk.push(['Decoding the text with the Base64 engine gives exactly ' + F(N) + ' bytes', d.ok && BigInt(d.bytes.length) === N]); } catch (e) { } }
      chk.push(['Length rule: ' + F(f.total) + ' characters including padding is ' + (f.total % 4n === 0n ? 'a multiple of 4' : 'not a multiple of 4 (unpadded)'), f.padded ? f.total % 4n === 0n : null]);
      chk.push(['Forward check: ' + F(N) + ' bytes encode to ' + F(Z.chars(N, false)) + ' unpadded characters', Z.chars(N, false) === L]); verify(chk); refEl.innerHTML = ''; return;
    }
    p = Z.parseSize(lnEl.value, lunitEl.value); if (p.empty) { clear(); status('info', 'Enter the number of Base64 characters.'); return; } if (!p.ok) { clear(); status('err', p.error); bad(lnEl); return; }
    L = p.bytes; R = Z.decodeRange(L, pad); if (!R.ok) { clear(); status('err', R.error); bad(lnEl); return; }
    if (R.exact !== null) {
      N = R.exact; status('ok', plural(L, 'Base64 character') + ' ' + (pad ? '(padded)' : '(unpadded)') + ' hold ' + plural(N, 'byte') + '.');
      ansEl.innerHTML = '<div class="adv info"><b>' + esc(F(L) + ' characters') + '</b> → <b>' + esc(F(N) + ' bytes') + '</b> originally<br><span class="note">' + esc(H(N, false) + ' · ' + H(N, true)) + '</span></div>';
    } else {
      status('ok', plural(L, 'padded Base64 character') + ' hold between ' + F(R.min) + ' and ' + F(R.max) + ' bytes; the “=” at the end decides.');
      ansEl.innerHTML = '<div class="adv info"><b>' + esc(F(L) + ' characters') + '</b> → <b>' + esc(F(R.min) + ' to ' + F(R.max) + ' bytes') + '</b> originally<br><span class="note">Count the “=” at the end of the text for the exact size.</span></div>';
    }
    stats([['Base64 characters', F(L), pad ? 'padded' : 'unpadded'], ['Original size', R.exact !== null ? H(R.exact, false) : H(R.min, false) + ' to ' + H(R.max, false), R.exact !== null ? F(R.exact) + ' bytes' : F(R.min) + ' to ' + F(R.max) + ' bytes'], ['Shrink factor', '0.75', '3 bytes per 4 characters']]);
    if (R.cases.length) { rows = R.cases.map(function (c) { return [c[1] === 0 ? 'no “=” at the end' : c[1] === 1 ? 'ends with one “=”' : 'ends with “==”', F(c[0]) + ' bytes', 'Base64 data characters: ' + F(L - BigInt(c[1]))]; }); brkEl.innerHTML = '<h3>The padding decides the exact size</h3>' + table(['If the text …', 'Original size', 'Detail'], rows, 'padding cases'); } else brkEl.innerHTML = '';
    eqEl.innerHTML = ''; steps = pad ? ['Padded Base64 has 4 characters for every 3 bytes: ' + F(L) + ' ÷ 4 = ' + F(L / 4n) + ' groups.', 'Maximum size: ' + F(L / 4n) + ' × 3 = ' + F(R.max) + ' bytes.', 'Each “=” at the end removes one byte: ' + (R.min === R.max ? 'none here.' : F(R.max) + ' − 2 = ' + F(R.min) + ' bytes with “==”.')] : ['Unpadded Base64 carries 6 bits per character: ' + F(L) + ' × 6 = ' + F(L * 6n) + ' bits.', 'Whole bytes: ⌊' + F(L * 6n) + ' ÷ 8⌋ = ' + F(R.max) + ' bytes.'];
    workEl.innerHTML = '<ol class="steps">' + steps.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ol>';
    if (!pad && L % 4n === 0n && L > 0n) nn.push('This length is a multiple of 4, so an unpadded text of this length needs no “=” and decodes to the same size as a padded one.');
    nn.push('Line breaks are not part of the count: if the length you have includes them, subtract them first (one line ending per 76 characters for MIME, per 64 for PEM). Pasting the text instead counts only the real characters.');
    S.nn = nn; notes(nn);
    (R.exact !== null ? [R.exact] : R.cases.map(function (c) { return c[0]; })).forEach(function (n) { var v = Z.chars(n, pad); chk.push([F(n) + ' bytes encode to ' + F(v) + ' ' + (pad ? 'padded' : 'unpadded') + ' characters', v === L]); }); verify(chk); refEl.innerHTML = '';
  }

  function run() {
    var dec = dirEl.value === 'dec', s = srcEl.value, fm = formEl.value;
    $('ns-encp').hidden = dec; $('ns-decp').hidden = !dec;
    $('ns-sizew').hidden = s !== 'size'; $('ns-filew').hidden = s !== 'file'; $('ns-textw').hidden = s !== 'text'; $('ns-wnw').hidden = wrapEl.value !== 'custom'; $('ns-mimew').hidden = fm !== 'dataurl'; $('ns-labelw').hidden = fm !== 'pem'; $('ns-wrapw').hidden = fm === 'pem'; $('ns-eolw').hidden = fm === 'json' || (fm !== 'pem' && wrapEl.value === '0'); $('ns-trailw').hidden = fm === 'json' || fm === 'dataurl' || (fm !== 'pem' && wrapEl.value === '0');
    $('ns-lenw').hidden = dsrcEl.value !== 'length'; $('ns-dpadw').hidden = dsrcEl.value !== 'length'; $('ns-pastew').hidden = dsrcEl.value !== 'text';
    status('info', ''); if (dec) decode(); else encode();
  }
  function say(m) { noteEl.textContent = ''; setTimeout(function () { noteEl.textContent = m; }, 30); }
  function reset() { dirEl.value = 'enc'; srcEl.value = 'size'; nEl.value = '1'; unitEl.value = 'MB'; textEl.value = ''; fileEl.value = ''; S.fsize = null; S.fname = ''; fmtEl.value = 'std-pad'; wrapEl.value = '0'; wnEl.value = '100'; eolEl.value = 'lf'; trailEl.checked = false; formEl.value = 'bare'; mimeEl.value = 'application/octet-stream'; labelEl.value = 'CERTIFICATE'; countEl.value = '1'; dsrcEl.value = 'length'; lnEl.value = ''; lunitEl.value = 'B'; dpadEl.value = 'padded'; inEl.value = ''; run(); }
  function sample(k) {
    reset();
    if (k === 'mb') { nEl.value = '1'; unitEl.value = 'MB'; }
    else if (k === 'small') { nEl.value = '100'; unitEl.value = 'B'; }
    else if (k === 'dataurl') { nEl.value = '48'; unitEl.value = 'KB'; formEl.value = 'dataurl'; mimeEl.value = 'image/png'; }
    else if (k === 'mime') { nEl.value = '5'; unitEl.value = 'MiB'; wrapEl.value = '76'; eolEl.value = 'crlf'; trailEl.checked = true; }
    else if (k === 'pem') { nEl.value = '1200'; unitEl.value = 'B'; formEl.value = 'pem'; }
    else if (k === 'jwt') { nEl.value = '300'; unitEl.value = 'B'; fmtEl.value = 'url-nopad'; }
    else if (k === 'rev') { dirEl.value = 'dec'; lnEl.value = '1336'; }
    else if (k === 'revtext') { dirEl.value = 'dec'; dsrcEl.value = 'text'; inEl.value = 'SGVsbG8sIFdvcmxkISBIZWxsbywgQmFzZTY0IQ=='; }
    run();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act],[data-s]'), a;
    if (!b || !$('ns').contains(b)) return;
    if (b.hasAttribute('data-s')) { sample(b.getAttribute('data-s')); return; }
    a = b.getAttribute('data-act');
    if (a === 'reset') reset();
    else if (a === 'clear') { if (dirEl.value === 'dec') { inEl.value = ''; lnEl.value = ''; } else { nEl.value = ''; textEl.value = ''; fileEl.value = ''; S.fsize = null; S.fname = ''; } run(); }
    else if (a === 'copyans') { var t = ansEl.innerText.replace(/\s+/g, ' ').trim(); if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { say('Copied.'); }, function () { say('Copy failed.'); }); }
  });
  fileEl.addEventListener('change', function () { var f = fileEl.files && fileEl.files[0]; if (f) { S.fsize = f.size; S.fname = f.name; } else { S.fsize = null; S.fname = ''; } run(); });
  [dirEl, srcEl, unitEl, fmtEl, wrapEl, eolEl, trailEl, formEl, dsrcEl, lunitEl, dpadEl].forEach(function (el) { el.addEventListener('change', run); el.addEventListener('input', run); });
  [nEl, textEl, wnEl, mimeEl, labelEl, countEl, lnEl, inEl].forEach(function (el) { el.addEventListener('input', run); });
  run();
})();
