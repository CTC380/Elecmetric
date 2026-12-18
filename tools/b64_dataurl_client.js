/* Elecmetric Base64 toolkit, Mode 05 (Data URL Generator): page script. Needs B64, B64IMG and B64DU (tools/base64_engine.js, b64_image_engine.js, b64_dataurl_engine.js).
   Files and text are read in this browser only and never uploaded. Nothing is stored (no localStorage, history or cookies). Nothing generated is run: images are previewed through an <img> element whose
   source is a data: URL of the type found in the bytes, fonts are loaded with the browser's FontFace API from the bytes, and text is shown as escaped text. */
(function () {
  'use strict';
  var B = window.B64, I = window.B64IMG, D = window.B64DU;
  function $(id) { return document.getElementById(id); }
  var dirEl = $('ns-dir'), fileEl = $('ns-file'), textEl = $('ns-text'), tnameEl = $('ns-tname'), mimeEl = $('ns-mime'), encEl = $('ns-enc'), csEl = $('ns-cs'), ctxEl = $('ns-ctx'), altEl = $('ns-alt'), famEl = $('ns-fam'), outEl = $('ns-out');
  var qEl = $('ns-q'), errEl = $('ns-err'), prevEl = $('ns-prev'), advEl = $('ns-adv'), statsEl = $('ns-stats'), notesEl = $('ns-notes'), infoEl = $('ns-info'), stepsEl = $('ns-steps'), verEl = $('ns-verify'), noteEl = $('ns-note'), dropEl = $('ns-drop'), dropT = $('ns-drop-t'), snipEl = $('ns-snips');
  var PREVIEW_MAX = 8000000, SAMPLES = window.__B64_SAMPLES || {};
  var S = { bytes: null, meta: null, out: '', url: '', busy: 0, ptok: 0, checks: [], nn: [], font: null };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function sz(x) { return x < 1000 ? fmt(x) + ' bytes' : B.humanSize(x) + ' (' + fmt(x) + ' bytes)'; }
  function extOf(name) { var m = /\.([A-Za-z0-9]{1,10})$/.exec(String(name)); return m ? m[1].toLowerCase() : ''; }
  function eqBytes(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  function binStr(bytes) { var p = [], i; for (i = 0; i < bytes.length; i += 8192) p.push(String.fromCharCode.apply(null, Array.prototype.slice.call(bytes, i, i + 8192))); return p.join(''); }

  function status(kind, msg) { errEl.textContent = msg || ''; errEl.className = 'note ns-msg' + (kind === 'ok' ? ' okm' : kind === 'info' ? ' infom' : ''); textEl.classList.toggle('bad', kind === 'err' && dirEl.value === 'text'); textEl.setAttribute('aria-invalid', kind === 'err' && dirEl.value === 'text' ? 'true' : 'false'); }
  function stats(arr) { statsEl.innerHTML = arr.length ? '<div class="b64st">' + arr.map(function (a) { return '<div class="st"><div class="sk">' + esc(a[0]) + '</div><div class="sv">' + esc(a[1]) + '</div>' + (a[2] ? '<div class="sk">' + esc(a[2]) + '</div>' : '') + '</div>'; }).join('') + '</div>' : ''; }
  function notes(arr) { notesEl.innerHTML = arr && arr.length ? '<ul class="hnotes">' + arr.map(function (n) { return '<li' + (n.charAt(0) === '!' ? ' class="warn"' : '') + '>' + esc(n.replace(/^!/, '')) + '</li>'; }).join('') + '</ul>' : ''; }
  function verify(arr) { verEl.innerHTML = arr && arr.length ? '<ul class="vl">' + arr.map(function (v) { return '<li>' + (v[1] === null ? 'ℹ ' : v[1] ? '✓ ' : '✗ ') + esc(v[0]) + '</li>'; }).join('') + '</ul>' : '<p class="note">Checks run when there is something to convert.</p>'; }
  function info(rows) { infoEl.innerHTML = rows.length ? '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: Data URL details"><table class="ns-t"><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' : ''; }
  function steps(bytes) {
    var g = B.groups(bytes, { variant: 'std', pad: true }, 6);
    if (!g.length) { stepsEl.innerHTML = '<p class="note">Choose a file or type text to see the working.</p>'; return; }
    stepsEl.innerHTML = '<p class="note">With Base64 encoding, the first bytes of the data, three at a time, become four characters each (shown here). With percent encoding, each byte that is not a letter, digit or - _ . ~ becomes % and two hexadecimal digits instead.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the first Base64 groups"><table class="ns-t"><thead><tr><th>Group</th><th>Bytes (hex)</th><th>6-bit values</th><th>Characters</th></tr></thead><tbody>' + g.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td class="r">' + esc(x.hex) + '</td><td class="r">' + esc(x.idx.join(' ')) + '</td><td class="r">' + esc(x.chars) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (bytes.length > 18 ? '<p class="note">Only the first 6 of ' + fmt(Math.ceil(bytes.length / 3)) + ' groups are shown.</p>' : '');
  }
  function dropFont() { if (S.font) { try { document.fonts.delete(S.font); } catch (e) { } S.font = null; } }
  function clear() { outEl.value = ''; S.out = ''; S.url = ''; S.ptok++; dropFont(); prevEl.innerHTML = ''; advEl.innerHTML = ''; snipEl.innerHTML = ''; stats([]); notes([]); info([]); stepsEl.innerHTML = '<p class="note">Choose a file or type text to see the working.</p>'; verify(null); S.checks = []; S.nn = []; }

  function currentBytes() {
    if (dirEl.value === 'text') {
      var t = textEl.value; if (t === '') return { empty: true };
      var r = B.encodeText(t, 'utf-8'); if (!r.ok) return { error: r.error || 'The text contains a character that cannot be written as UTF-8.' };
      return { bytes: r.bytes, name: tnameEl.value.trim() || 'text.txt', type: '', size: r.bytes.length, text: true };
    }
    if (!S.bytes) return { empty: true };
    return { bytes: S.bytes, name: S.meta.name, type: S.meta.type, size: S.meta.size, sample: S.meta.sample };
  }

  function preview(src, ch, plain) {
    var tok = ++S.ptok, img, box, w, h, sc, ff, p, t, inf = ch.image;
    prevEl.innerHTML = ''; dropFont();
    if (inf) {
      if (inf.format === 'SVG' && inf.svg.risky) { prevEl.innerHTML = '<p class="note">The preview is not shown because this SVG has active or external content (see below). The Data URL is still generated, and it can be used in an img element or a CSS url().</p>'; return; }
      if (src.bytes.length > PREVIEW_MAX) { prevEl.innerHTML = '<p class="note">The preview is skipped for files over ' + B.humanSize(PREVIEW_MAX) + '.</p>'; return; }
      box = document.createElement('div'); box.className = 'prev'; img = new Image(); img.alt = 'Preview of the image (' + inf.format + ')'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer'; w = inf.width; h = inf.height;
      if (w && h && w < 64 && h < 64) { sc = Math.max(1, Math.floor(128 / Math.max(w, h))); img.style.width = Math.round(w * sc) + 'px'; img.className = 'px'; }
      img.onload = function () { if (tok !== S.ptok) return; if (inf.format !== 'SVG' && w && h) { var e = inf.orientation >= 5 ? [[h, w], [w, h]] : [[w, h]]; S.checks.push(['The browser decoded the image as ' + fmt(img.naturalWidth) + ' × ' + fmt(img.naturalHeight) + ' px, matching the header', e.some(function (x) { return x[0] === img.naturalWidth && x[1] === img.naturalHeight; })]); } else S.checks.push(['The browser drew the image without error', true]); verify(S.checks); };
      img.onerror = function () { if (tok !== S.ptok) return; S.checks.push(['The browser could not decode this ' + inf.format + ' image', false]); S.nn.push('!The browser could not decode this image. The Data URL is a faithful copy of the bytes, but the image itself may be damaged.'); verify(S.checks); notes(S.nn); };
      box.appendChild(img); prevEl.appendChild(box); img.src = I.buildDataUrl(inf.mime, plain); return;
    }
    if (ch.font && typeof FontFace === 'function' && ch.font.ext !== 'ttc') {
      try {
        ff = new FontFace('emprev' + tok, src.bytes.buffer.slice(src.bytes.byteOffset, src.bytes.byteOffset + src.bytes.length));
        ff.load().then(function () {
          if (tok !== S.ptok) return; document.fonts.add(ff); S.font = ff; box = document.createElement('div'); box.className = 'prev fontp'; p = document.createElement('p'); p.style.fontFamily = '"emprev' + tok + '", serif'; p.textContent = 'Aa Bb Cc 0123 The quick brown fox jumps over the lazy dog'; box.appendChild(p); prevEl.appendChild(box);
          S.checks.push(['The browser loaded the font from the bytes (FontFace API)', true]); verify(S.checks);
        }, function () { if (tok !== S.ptok) return; S.checks.push(['The browser could not load this font', false]); S.nn.push('!The browser could not load this font file. It may be damaged or use a format this browser does not support.'); verify(S.checks); notes(S.nn); });
      } catch (e) { }
      return;
    }
    if (ch.textlike && src.bytes.length <= 2000000) { t = B.decodeText(src.bytes, 'utf-8', { lossy: true }).text; prevEl.innerHTML = '<h3>Text preview</h3><pre class="al">' + esc(t.slice(0, 600)) + (t.length > 600 ? '\n…' : '') + '</pre><p class="note">Shown as plain text only. Nothing is run.</p>'; }
  }

  function render() {
    var src = currentBytes(), enc = encEl.value, ch, mime, params = [], csv = csEl.value, url, outTxt, sn, ctx, nn = [], checks = [], d, tot, other, bytes, name, kind, fam, inf, advice, alt, p, plain, base, cmp, perc, b64, cs, r, ext;
    qEl.textContent = 'Data URL Generator · ' + (enc === 'percent' ? 'percent-encoded' : 'Base64');
    if (src.empty) { clear(); status('info', dirEl.value === 'text' ? 'Type or paste text to turn it into a Data URL.' : 'Choose a file (or drop one here). It is read in your browser and never uploaded.'); return; }
    if (src.error) { clear(); status('err', src.error); return; }
    bytes = src.bytes; name = src.name; ch = D.chooseMime(bytes, name, mimeEl.value); mime = ch.mime; kind = ch.kind; inf = ch.image; nn = nn.concat(ch.notes);
    cs = ''; if (ch.textlike && csv !== 'none') { if (csv === 'utf-8') cs = 'charset=utf-8'; else if (B.decodeText(bytes, 'utf-8', {}).ok !== false && bytes.length) cs = 'charset=utf-8'; }
    if (csv === 'utf-8' && !ch.textlike) { cs = 'charset=utf-8'; nn.push('A charset parameter is normally only used for text types; ' + mime + ' is not one.'); }
    if (cs) params.push(cs);
    b64 = D.build(bytes, { mime: mime, params: params, encoding: 'base64' }); perc = D.build(bytes, { mime: mime, params: params, encoding: 'percent' }); url = enc === 'percent' ? perc : b64; plain = null;
    ctx = ctxEl.value;
    fam = famEl.value.trim() || D.family(name); alt = altEl.value;
    sn = D.snippets(url, { kind: kind, mime: mime, alt: alt, name: name.replace(/[\\\/:*?"<>|\u0000-\u001f]/g, '_'), family: fam, fontFormat: ch.font && ch.font.css, width: inf && inf.width && Math.round(inf.width) === inf.width && !(inf.orientation >= 5) ? inf.width : 0, height: inf && inf.height && Math.round(inf.height) === inf.height ? inf.height : 0 });
    var pick = sn.filter(function (x) { return x.id === ctx; })[0]; outTxt = pick.code; S.out = outTxt; S.url = url;
    if (outTxt.length > 200000) { outEl.value = outTxt.slice(0, 20000) + '\n…'; outEl.readOnly = true; nn.push('The text box shows only the first 20,000 of ' + fmt(outTxt.length) + ' characters to keep the page responsive. Copy and Download use the complete output.'); } else { outEl.value = outTxt; outEl.readOnly = false; }
    $('ns-altw').hidden = !(ctx === 'img' || ctx === 'md'); $('ns-famw').hidden = ctx !== 'font';
    if (pick.misfit) nn.push('!' + pick.misfit);
    if (inf) { inf.problems.forEach(function (x) { nn.push('!' + x); }); if (inf.gps) nn.push('!This image contains GPS location data (EXIF). The Data URL keeps all of it.'); if (inf.format === 'SVG') inf.svg.flags.forEach(function (f) { nn.push('!This SVG ' + f + '.'); }); if (inf.format === 'SVG' && !inf.svg.risky && enc === 'base64') nn.push('SVG is text, so a percent-encoded Data URL is usually shorter than Base64 here.'); }
    if (ch.font) { ch.font.problems.forEach(function (x) { nn.push('!' + x); }); }
    ext = extOf(name); var detExt = inf ? inf.ext : ch.font ? ch.font.ext : (ch.det.by === 'signature' ? ch.det.ext : ''); if (ext && detExt && !B.sameType(ext, detExt) && !(ext === 'jpeg' && detExt === 'jpg') && !(ext === 'jpg' && detExt === 'jpeg')) nn.push('!The file name ends in .' + ext + ' but the bytes are ' + (inf ? inf.format : ch.font ? ch.font.name : ch.det.name) + ' (.' + detExt + '). The type comes from the bytes.');
    if (src.type && !src.text && src.type.toLowerCase() !== mime && ch.source.indexOf('signature') >= 0 && !mimeEl.value.trim() && !(src.type === 'image/jpg')) nn.push('The browser reports the type ' + src.type + ' for this file; the Data URL uses ' + mime + ' from ' + ch.source + '.');
    if (enc === 'percent' && !ch.textlike) nn.push('!Percent encoding makes binary data much longer than Base64 (up to three characters per byte). It is meant for text such as SVG.');
    advice = D.advice(url.length); if (src.sample) nn.push('This is a built-in sample, not a file from your computer.');
    d = url.length; other = enc === 'percent' ? b64.length : perc.length;
    status('ok', 'Generated a ' + (enc === 'percent' ? 'percent-encoded' : 'Base64') + ' Data URL of ' + fmt(d) + ' characters for ' + name + ' (' + mime + ', ' + sz(bytes.length) + ').');
    advEl.innerHTML = '<div class="adv ' + advice.level + '"><b>' + ({ ok: 'Small', info: 'Moderate', warn: 'Large', bad: 'Too large to embed' }[advice.level]) + '.</b> ' + esc(advice.text) + '</div>';
    stats([['Data URL length', fmt(d), 'characters, with prefix'], ['File size', B.humanSize(bytes.length), fmt(bytes.length) + ' bytes'], ['Base64 / percent-encoded', fmt(b64.length) + ' / ' + fmt(perc.length), (b64.length <= perc.length ? 'Base64' : 'percent encoding') + ' is shorter here'], ['MIME type', mime + (cs ? ';' + cs : ''), 'from ' + ch.source], ['Output', pick.label, 'chosen context']]);
    info([['File name', name], ['Kind', inf ? 'Image (' + inf.format + (inf.width ? ', ' + fmt(inf.width) + ' × ' + fmt(inf.height) + ' px' : '') + ')' : ch.font ? ch.font.name : kind === 'text' ? 'Text' : ch.det.by === 'signature' ? ch.det.name : 'Binary or unknown data'], ['Size', sz(bytes.length)], ['MIME type in the Data URL', mime + (cs ? ';' + cs : '')], ['MIME type chosen from', ch.source], ['Encoding', enc === 'percent' ? 'Percent-encoded (no ;base64)' : 'Base64 (;base64)'], ['Prefix', url.slice(0, url.indexOf(',') + 1)], ['First bytes (hex)', B.hex(bytes, 24)]]);
    S.nn = nn; S.checks = checks;
    checks.push(['The whole input was read: ' + fmt(bytes.length) + ' bytes' + (src.size !== undefined && !src.text ? ', file size reported as ' + fmt(src.size) : ''), src.text || src.size === undefined || src.size === bytes.length]);
    checks.push(['The MIME type is valid (type/subtype)' + (ch.textlike ? ' and is a text type' : ''), B.validMime(mime)]);
    r = I.dataUrlBytes(url, { padding: 'required', whitespace: 'reject', canonical: 'require' }); checks.push(['Reading the Data URL back gives exactly the same ' + fmt(bytes.length) + ' bytes', r.ok && eqBytes(r.bytes, bytes)]);
    p = I.parseDataUrl(url); checks.push(['The Data URL parses as data:<type>' + (cs ? ';' + cs : '') + (enc === 'percent' ? '' : ';base64') + ',<data>', p.ok && p.mime === mime && p.base64 === (enc !== 'percent')]);
    if (enc === 'percent') { try { if (!ch.textlike || bytes.length > 1000000) throw 0; var txt = B.decodeText(bytes, 'utf-8', {}); if (txt.ok === false) throw 0; checks.push(['Cross-check: the browser’s decodeURIComponent() on the data part returns the same text', decodeURIComponent(url.slice(url.indexOf(',') + 1)) === txt.text]); } catch (e) { } }
    else { try { if (typeof btoa === 'function' && bytes.length <= 3000000) checks.push(['Cross-check: the browser’s btoa() on the same bytes produces identical Base64', btoa(binStr(bytes)) === url.slice(url.indexOf(';base64,') + 8)]); } catch (e) { } }
    checks.push(['The type was chosen from ' + ch.source + (ch.source.indexOf('signature') >= 0 ? ', not from the file name' : ''), null]);
    snipEl.innerHTML = '<h3>Other contexts</h3><p class="note">The same Data URL as ready-to-use code. Choose one above to put it in the output box.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: where the Data URL can be used"><table class="ns-t"><thead><tr><th>Context</th><th>Fits this data?</th><th>Note</th></tr></thead><tbody>' + sn.map(function (x) { return '<tr><td>' + esc(x.label) + '</td><td>' + (x.misfit ? 'No: ' + esc(x.misfit) : 'Yes') + '</td><td>' + esc(x.note) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    notes(nn); steps(bytes); verify(checks);
    if (inf) { plain = B.encodeBytes(bytes, { variant: 'std', pad: true }); } preview({ bytes: bytes }, ch, plain);
  }
  function loadFile(file) {
    if (!file) return;
    if (file.size > B.MAX_FILE_BYTES) { S.bytes = null; S.meta = null; clear(); status('err', file.name + ' is ' + B.humanSize(file.size) + '. This page converts files up to ' + B.humanSize(B.MAX_FILE_BYTES) + '. A file this large should not be embedded in a page anyway.'); dropT.textContent = 'Choose a file or drop it here'; return; }
    status('info', 'Reading ' + file.name + '…'); var tok = ++S.busy;
    var p = file.arrayBuffer ? file.arrayBuffer() : new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsArrayBuffer(file); });
    p.then(function (buf) { if (tok !== S.busy) return; S.bytes = new Uint8Array(buf); S.meta = { name: file.name, size: file.size, type: file.type }; dropT.textContent = file.name + ' (' + B.humanSize(file.size) + ') — choose another file or drop one here'; run(); }, function () { S.bytes = null; clear(); status('err', 'The browser could not read ' + file.name + '. It may have been moved or be locked by another program.'); });
  }
  function run() {
    var tx = dirEl.value === 'text';
    $('ns-filep').hidden = tx; $('ns-textp').hidden = !tx;
    render();
  }
  function say(m) { noteEl.textContent = ''; setTimeout(function () { noteEl.textContent = m; }, 30); var f = $('ns-copied'); if (f) { f.textContent = m; clearTimeout(say.t); say.t = setTimeout(function () { f.textContent = ''; }, 2500); } }
  function copy(text) {
    function fb() { try { var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var ok = document.execCommand('copy'); document.body.removeChild(t); say(ok ? 'Copied.' : 'Copy failed: use Download instead.'); } catch (e) { say('Copy failed: use Download instead.'); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { say('Copied.'); }, fb); else fb();
  }
  function save(name, parts, type) { try { var b = new Blob(parts, { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } catch (e) { say('Download is not available in this browser.'); } }
  function reset() { dirEl.value = 'file'; textEl.value = ''; tnameEl.value = 'text.txt'; mimeEl.value = ''; encEl.value = 'base64'; csEl.value = 'auto'; ctxEl.value = 'url'; altEl.value = ''; famEl.value = ''; outEl.value = ''; S.bytes = null; S.meta = null; fileEl.value = ''; dropT.textContent = 'Choose a file or drop it here'; run(); }
  function b64s(k) { var r = B.decodeBytes(SAMPLES[k], { variant: 'std', whitespace: 'ignore', padding: 'optional', canonical: 'ignore' }); return r.bytes; }
  function sample(k) {
    var by, nm, ty;
    mimeEl.value = ''; ctxEl.value = k === 'font' ? 'font' : k === 'css' ? 'css' : 'url'; encEl.value = 'base64'; csEl.value = 'auto'; famEl.value = ''; altEl.value = '';
    if (k === 'text') { dirEl.value = 'text'; textEl.value = 'Hello, Wörld! ✓\nSecond line with <tags> & "quotes".'; tnameEl.value = 'hello.txt'; encEl.value = 'percent'; run(); return; }
    dirEl.value = 'file'; textEl.value = '';
    if (k === 'png') { by = b64s('png'); nm = 'sample-icon.png'; ty = 'image/png'; }
    else if (k === 'svg') { by = b64s('svg'); nm = 'sample-shape.svg'; ty = 'image/svg+xml'; encEl.value = 'percent'; }
    else if (k === 'css') { by = b64s('css'); nm = 'theme.css'; ty = 'text/css'; }
    else if (k === 'font') { by = b64s('font'); nm = 'Sample Font.woff'; ty = 'font/woff'; }
    else if (k === 'big') { by = new Uint8Array(150000); for (var i = 0, x = 12345; i < by.length; i++) { x = (x * 1103515245 + 12345) & 0x7fffffff; by[i] = x >> 16 & 255; } nm = 'large-data.bin'; ty = ''; }
    S.bytes = by; S.meta = { name: nm, size: by.length, type: ty, sample: true }; dropT.textContent = 'Sample: ' + nm + ' — choose a file or drop one here'; run();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act],[data-s]'), a;
    if (!b || !$('ns').contains(b)) return;
    if (b.hasAttribute('data-s')) { sample(b.getAttribute('data-s')); return; }
    a = b.getAttribute('data-act');
    if (a === 'copy') { if (S.out) copy(S.out); else say('Nothing to copy yet.'); }
    else if (a === 'copyurl') { if (S.url) copy(S.url); else say('Nothing to copy yet.'); }
    else if (a === 'dl') { if (S.out) { var nm = dirEl.value === 'text' ? (tnameEl.value.trim() || 'text.txt') : (S.meta ? S.meta.name : 'file'); save(B.sanitizeFilename(nm, 'file').name + '.dataurl.txt', [S.out], 'text/plain;charset=utf-8'); } else say('Nothing to download yet.'); }
    else if (a === 'clear') { if (dirEl.value === 'text') { textEl.value = ''; run(); textEl.focus(); } else { S.bytes = null; S.meta = null; fileEl.value = ''; dropT.textContent = 'Choose a file or drop it here'; run(); } }
    else if (a === 'reset') reset();
  });
  fileEl.addEventListener('change', function () { loadFile(fileEl.files && fileEl.files[0]); });
  ['dragenter', 'dragover'].forEach(function (ev) { dropEl.addEventListener(ev, function (e) { e.preventDefault(); dropEl.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { dropEl.addEventListener(ev, function (e) { e.preventDefault(); dropEl.classList.remove('over'); }); });
  dropEl.addEventListener('drop', function (e) { var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) { try { fileEl.files = e.dataTransfer.files; } catch (x) { } loadFile(f); } });
  var timer = 0;
  textEl.addEventListener('input', function () { clearTimeout(timer); if (textEl.value.length > 200000) timer = setTimeout(run, 250); else run(); });
  [dirEl, encEl, csEl, ctxEl].forEach(function (el) { el.addEventListener('change', run); el.addEventListener('input', run); });
  [tnameEl, mimeEl, altEl, famEl].forEach(function (el) { el.addEventListener('input', run); });
  run();
})();
