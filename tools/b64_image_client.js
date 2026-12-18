/* Elecmetric Base64 toolkit, Mode 04 (Image to Base64 and Base64 to Image): page script. Needs the globals B64 (tools/base64_engine.js) and B64IMG (tools/b64_image_engine.js).
   Images are read in this browser only and never uploaded. Nothing is stored (no localStorage, history or cookies). A decoded image is previewed ONLY through an <img> element whose source is a
   data: URL built from the bytes with the type found in the file signature (never the declared type), so scripts inside an SVG never run. Decoded content is never put into the page as markup. */
(function () {
  'use strict';
  var B = window.B64, I = window.B64IMG;
  function $(id) { return document.getElementById(id); }
  var dirEl = $('ns-dir'), fileEl = $('ns-file'), ofEl = $('ns-of'), wrapEl = $('ns-wrap'), mimeEl = $('ns-mime'), altEl = $('ns-alt'), inEl = $('ns-in'), tfileEl = $('ns-tfile'), dfmtEl = $('ns-dfmt'), profEl = $('ns-prof'), fnameEl = $('ns-fname'), extEl = $('ns-ext'), outEl = $('ns-out');
  var qEl = $('ns-q'), errEl = $('ns-err'), actEl = $('ns-erract'), prevEl = $('ns-prev'), statsEl = $('ns-stats'), notesEl = $('ns-notes'), infoEl = $('ns-info'), stepsEl = $('ns-steps'), verEl = $('ns-verify'), noteEl = $('ns-note'), dropEl = $('ns-drop'), dropT = $('ns-drop-t');
  var MAXB64 = Math.ceil(B.MAX_FILE_BYTES / 3) * 4 + 4, MARK = '[loaded from a text file, not shown: ', PREVIEW_MAX = 8000000, SAMPLES = window.__B64_SAMPLES || {};
  var S = { bytes: null, meta: null, out: '', big: null, dec: null, busy: 0, ptok: 0, svgOk: false, checks: [], nn: [] };
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function sz(x) { return x < 1000 ? fmt(x) + ' bytes' : B.humanSize(x) + ' (' + fmt(x) + ' bytes)'; }
  function plural(n, w) { return fmt(n) + ' ' + w + (n === 1 ? '' : 's'); }
  function pct(a, b) { if (!b) return '–'; var p = Math.round((a - b) / b * 10000) / 100; return (p > 0 ? '+' : '') + p.toFixed(2) + '%'; }
  function binStr(bytes) { var p = [], i; for (i = 0; i < bytes.length; i += 8192) p.push(String.fromCharCode.apply(null, Array.prototype.slice.call(bytes, i, i + 8192))); return p.join(''); }
  function eqBytes(a, b) { if (a.length !== b.length) return false; for (var i = 0; i < a.length; i++) if (a[i] !== b[i]) return false; return true; }
  function extOf(name) { var m = /\.([A-Za-z0-9]{1,10})$/.exec(String(name)); return m ? m[1].toLowerCase() : ''; }
  function b64bytes(s) { var r = B.decodeBytes(s, { variant: 'std', whitespace: 'ignore', padding: 'optional', canonical: 'ignore' }); return r.ok ? r.bytes : null; }
  function mpx(i) { if (!(i.width && i.height)) return 'from the SVG header'; var t = i.width * i.height; return t < 100000 ? fmt(Math.round(t)) + ' pixels in total' : (t / 1e6).toFixed(2) + ' megapixels'; }
  function dim(info) { return info.width && info.height ? fmt(info.width) + ' × ' + fmt(info.height) + ' px' : 'no fixed size'; }

  function status(kind, msg, acts) {
    errEl.textContent = msg || ''; errEl.className = 'note ns-msg' + (kind === 'ok' ? ' okm' : kind === 'info' ? ' infom' : '');
    var ah = (acts || []).map(function (a) { return '<button type="button" class="btn2" data-act="' + a[0] + '">' + esc(a[1]) + '</button>'; }).join(''); if (actEl.innerHTML !== ah) actEl.innerHTML = ah;
    inEl.classList.toggle('bad', kind === 'err' && dirEl.value === 'dec'); inEl.setAttribute('aria-invalid', kind === 'err' && dirEl.value === 'dec' ? 'true' : 'false');
  }
  function stats(arr) { statsEl.innerHTML = arr.length ? '<div class="b64st">' + arr.map(function (a) { return '<div class="st"><div class="sk">' + esc(a[0]) + '</div><div class="sv">' + esc(a[1]) + '</div>' + (a[2] ? '<div class="sk">' + esc(a[2]) + '</div>' : '') + '</div>'; }).join('') + '</div>' : ''; }
  function notes(arr) { notesEl.innerHTML = arr && arr.length ? '<ul class="hnotes">' + arr.map(function (n) { return '<li' + (n.charAt(0) === '!' ? ' class="warn"' : '') + '>' + esc(n.replace(/^!/, '')) + '</li>'; }).join('') + '</ul>' : ''; }
  function verify(arr) { verEl.innerHTML = arr && arr.length ? '<ul class="vl">' + arr.map(function (v) { return '<li>' + (v[1] === null ? 'ℹ ' : v[1] ? '✓ ' : '✗ ') + esc(v[0]) + '</li>'; }).join('') + '</ul>' : '<p class="note">Checks run when the input is valid.</p>'; }
  function info(rows) { infoEl.innerHTML = rows.length ? '<div class="tw" tabindex="0" role="region" aria-label="Scrollable table: image details"><table class="ns-t"><tbody>' + rows.map(function (r) { return '<tr><th scope="row">' + esc(r[0]) + '</th><td class="r">' + esc(r[1]) + '</td></tr>'; }).join('') + '</tbody></table></div>' : ''; }
  function steps(bytes) {
    var g = B.groups(bytes, { variant: dirEl.value === 'dec' && dfmtEl.value === 'url' ? 'url' : 'std', pad: true }, 6);
    if (!g.length) { stepsEl.innerHTML = '<p class="note">Choose an image or paste Base64 to see the working.</p>'; return; }
    stepsEl.innerHTML = '<p class="note">The first bytes of the image file, three at a time, become four characters each. The first group of a PNG always gives <b>iVBO</b>, of a JPEG <b>/9j/</b>, of a GIF <b>R0lG</b>.</p><div class="tw" tabindex="0" role="region" aria-label="Scrollable table: the first Base64 groups"><table class="ns-t"><thead><tr><th>Group</th><th>Bytes (hex)</th><th>6-bit values</th><th>Characters</th></tr></thead><tbody>' + g.map(function (x, i) { return '<tr><td>' + (i + 1) + '</td><td class="r">' + esc(x.hex) + '</td><td class="r">' + esc(x.idx.join(' ')) + '</td><td class="r">' + esc(x.chars) + '</td></tr>'; }).join('') + '</tbody></table></div>' + (bytes.length > 18 ? '<p class="note">Only the first 6 of ' + fmt(Math.ceil(bytes.length / 3)) + ' groups are shown.</p>' : '');
  }
  function clear() { outEl.value = ''; S.out = ''; S.ptok++; prevEl.innerHTML = ''; stats([]); notes([]); info([]); stepsEl.innerHTML = '<p class="note">Choose an image or paste Base64 to see the working.</p>'; verify(null); S.checks = []; S.nn = []; }

  /* notes that apply to any image, whichever way it arrived */
  function imageNotes(inf, nn, claimedExt) {
    inf.problems.forEach(function (p) { nn.push('!' + p); });
    if (inf.gps) nn.push('!This image contains GPS location data (EXIF). Base64 keeps it: anyone who has the text can read where the picture was taken. Remove the metadata before sharing if that matters.');
    else if (inf.exif) nn.push('The image contains EXIF metadata (camera, date, orientation). Base64 keeps all of it.');
    if (inf.orientation && inf.orientation > 1) nn.push('EXIF orientation ' + inf.orientation + ': browsers rotate the picture for display' + (inf.orientation >= 5 ? ', so the displayed size is ' + fmt(inf.height) + ' × ' + fmt(inf.width) + ' px while the stored pixels are ' + fmt(inf.width) + ' × ' + fmt(inf.height) + '.' : '.'));
    if (inf.animated) nn.push('Animated image with ' + fmt(inf.frames) + ' frames. The Base64 keeps the animation; browsers play it in the preview.');
    if (inf.format === 'BMP') nn.push('BMP is uncompressed and not displayed by every browser, email program or app. PNG gives the same pixels in a much smaller file.');
    if (inf.format === 'SVG') { inf.svg.flags.forEach(function (f) { nn.push('!This SVG ' + f + '.'); }); if (inf.svg.risky) nn.push('Treat this file as untrusted. This page never puts it into the page as markup: the preview is an image element, where scripts do not run and outside resources are not loaded.'); else nn.push('SVG is text, so it can also be used as a percent-encoded Data URL, which is often smaller than Base64.'); }
    if (claimedExt && inf.ext && !B.sameType(claimedExt, inf.ext) && !(claimedExt === 'jpeg' && inf.ext === 'jpg')) nn.push('!The file name ends in .' + claimedExt + ' but the bytes are ' + inf.format + ' (.' + inf.ext + '). The format is decided by the bytes.');
  }

  /* safe preview through <img src="data:..."> with the detected type; the browser's own decoder is used as an independent check */
  function preview(inf, bytes, plain) {
    var tok = ++S.ptok, img, box, w, h, sc;
    prevEl.innerHTML = '';
    if (!inf.format) return;
    if (inf.format === 'SVG' && inf.svg.risky && !S.svgOk) { prevEl.innerHTML = '<p class="note">The preview is not shown automatically because this SVG has active or external content.</p><div class="ns-act"><button type="button" class="btn2" data-act="showsvg">Show preview anyway (scripts do not run inside an image)</button></div>'; return; }
    if (bytes.length > PREVIEW_MAX) { prevEl.innerHTML = '<p class="note">The preview is skipped for images over ' + B.humanSize(PREVIEW_MAX) + '. The size above comes from the file header.</p>'; return; }
    box = document.createElement('div'); box.className = 'prev'; img = new Image(); img.alt = 'Preview of the image (' + inf.format + ')'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    w = inf.width; h = inf.height; if (w && h && w < 64 && h < 64) { sc = Math.max(1, Math.floor(128 / Math.max(w, h))); img.style.width = Math.round(w * sc) + 'px'; img.className = 'px'; }
    img.onload = function () {
      if (tok !== S.ptok) return; var nw = img.naturalWidth, nh = img.naturalHeight, expect;
      if (inf.format === 'SVG') { S.checks.push(['The browser drew the SVG without error', true]); }
      else if (inf.width && inf.height) { expect = inf.orientation >= 5 ? [[inf.height, inf.width], [inf.width, inf.height]] : [[inf.width, inf.height]]; S.checks.push(['The browser decoded the image as ' + fmt(nw) + ' × ' + fmt(nh) + ' px, matching the size read from the header' + (inf.orientation >= 5 ? ' (allowing for EXIF rotation)' : ''), expect.some(function (e) { return e[0] === nw && e[1] === nh; })]); }
      verify(S.checks);
    };
    img.onerror = function () { if (tok !== S.ptok) return; S.checks.push(['The browser could not decode this ' + inf.format + ' image', false]); S.nn.push('!The browser could not decode this image. The header may be intact while the pixel data is damaged, or the file may use a feature this browser does not support.'); verify(S.checks); notes(S.nn); };
    box.appendChild(img); prevEl.appendChild(box); img.src = I.buildDataUrl(inf.mime, plain);
  }

  /* ---------------- image -> Base64 ---------------- */
  function encodeImage() {
    var m = S.meta, bytes = S.bytes, form = ofEl.value, wrap = parseInt(wrapEl.value, 10) || 0, n, inf, plain, mime, du, out, nn = [], checks = [], dec, ov, altv, claimed, mp, tag, k;
    qEl.textContent = 'Image to Base64 · ' + { b64: 'Base64 only', dataurl: 'Data URL', img: 'HTML <img> tag', css: 'CSS background-image' }[form];
    if (!bytes) { clear(); status('info', 'Choose an image (or drop one here). It is read in your browser and never uploaded.'); return; }
    n = bytes.length; inf = I.imageInfo(bytes);
    if (!inf.format) {
      var d = B.detect(bytes); clear(); status('err', m.name + ' is not a PNG, JPEG, GIF, WebP, BMP or SVG image. The bytes look like: ' + (d.kind === 'empty' ? 'an empty file' : d.name) + '. Mode 03 (File to Base64) converts any kind of file.');
      info([['File name', m.name], ['Size', sz(n)], ['First bytes (hex)', B.hex(bytes, 24)]]); return;
    }
    plain = B.encodeBytes(bytes, { variant: 'std', pad: true }); k = (plain.match(/=*$/) || [''])[0].length;
    ov = mimeEl.value.trim(); if (ov && !B.validMime(ov)) { nn.push('!“' + ov.slice(0, 60) + '” is not a valid MIME type (type/subtype), so the detected type is used.'); ov = ''; }
    mime = ov || inf.mime; du = I.buildDataUrl(mime, plain);
    if (ov && ov.toLowerCase() !== inf.mime && form !== 'b64') nn.push('!The Data URL declares ' + ov + ' but the bytes are ' + inf.format + ' (' + inf.mime + '). Browsers recognise most raster images by their bytes, but an SVG needs image/svg+xml, and other programs may trust the declared type.');
    altv = altEl.value;
    tag = '<img src="' + du + '"' + (inf.format !== 'SVG' && inf.width && inf.height && !(inf.orientation >= 5) ? ' width="' + inf.width + '" height="' + inf.height + '"' : '') + ' alt="' + esc(altv) + '">';
    out = form === 'b64' ? (wrap ? B.encodeBytes(bytes, { variant: 'std', pad: true, wrap: wrap }) : plain) : form === 'dataurl' ? du : form === 'img' ? tag : 'background-image: url("' + du + '");';
    S.out = out;
    if (out.length > 200000) { outEl.value = out.slice(0, 20000) + '\n…'; outEl.readOnly = true; nn.push('The text box shows only the first 20,000 of ' + fmt(out.length) + ' characters to keep the page responsive. Copy and Download use the complete text.'); } else { outEl.value = out; outEl.readOnly = false; }
    claimed = extOf(m.name);
    status('ok', 'Encoded ' + m.name + ' (' + inf.format + ', ' + dim(inf) + ', ' + plural(n, 'byte') + ') as ' + plural(plain.length, 'Base64 character') + '.');
    stats([['Image size', dim(inf), mpx(inf)], ['File size', B.humanSize(n), fmt(n) + ' bytes'], ['Base64 characters', fmt(plain.length), pct(plain.length, n) + ' (about 33% larger)'], ['Data URL length', fmt(du.length), 'characters, with the prefix'], ['Format', inf.format, 'by file signature']]);
    info([['File name', m.name], ['Format (from the bytes)', inf.format + ' · ' + inf.mime], ['Pixel size', dim(inf)], ['File size', sz(n)], ['MIME type reported by the browser', m.type || '(none reported)'], ['Transparency', inf.alpha === null ? 'possible (32-bit BMP)' : inf.alpha ? 'yes (alpha channel)' : 'no']].concat(inf.detail).concat([['First bytes (hex)', B.hex(bytes, 24)]]));
    if (m.type && m.type.toLowerCase() !== inf.mime && !(m.type === 'image/jpg' && inf.mime === 'image/jpeg') && !(m.type === 'image/x-ms-bmp' && inf.mime === 'image/bmp')) nn.push('!The browser reports the type ' + m.type + ', but the bytes are ' + inf.format + ' (' + inf.mime + ').');
    imageNotes(inf, nn, claimed);
    if (du.length > 1000000) nn.push('!This Data URL is ' + fmt(du.length) + ' characters long. Embedding an image this large makes the page or style sheet much heavier, cannot be cached separately and may exceed limits of some tools. Link to the image file instead.');
    else if (du.length > 32768) nn.push('This Data URL is ' + fmt(du.length) + ' characters long. Embedded images are downloaded again with every page and cannot be cached on their own; above roughly 10 to 20 KB a separate image file is usually better.');
    if (m.sample) nn.push('This is a built-in sample, not a file from your computer.');
    S.nn = nn; S.checks = checks;
    checks.push(['The whole file was read: ' + fmt(n) + ' bytes' + (m.size !== undefined ? ', file size reported as ' + fmt(m.size) : ''), m.size === undefined || m.size === n]);
    checks.push(['The format comes from the file signature, not from the name: ' + inf.format, null]);
    checks.push(['Length: 4 × ⌈' + fmt(n) + ' ÷ 3⌉ = ' + fmt(4 * Math.ceil(n / 3)) + ' characters', plain.length === 4 * Math.ceil(n / 3)]);
    checks.push(['Alphabet: only A–Z, a–z, 0–9, + and / and = padding (Data URLs use standard Base64)', /^[A-Za-z0-9+\/]*={0,2}$/.test(plain)]);
    dec = B.decodeBytes(plain, { variant: 'std', whitespace: 'reject', padding: 'required', canonical: 'require' });
    checks.push(['Strict round trip: decoding the Base64 gives back exactly the same ' + plural(n, 'byte'), dec.ok && eqBytes(dec.bytes, bytes)]);
    try { if (typeof btoa === 'function' && n <= 3000000) checks.push(['Cross-check: the browser’s btoa() on the same bytes produces identical Base64', btoa(binStr(bytes)) === plain]); } catch (e) { }
    checks.push(['The Data URL decodes back to the same bytes', (function () { var r = I.dataUrlBytes(du); return r.ok && eqBytes(r.bytes, bytes); })()]);
    notes(nn); steps(bytes); verify(checks); preview(inf, bytes, plain);
  }
  function loadFile(file) {
    if (!file) return;
    if (file.size > B.MAX_FILE_BYTES) { S.bytes = null; S.meta = null; clear(); status('err', file.name + ' is ' + B.humanSize(file.size) + '. This page converts files up to ' + B.humanSize(B.MAX_FILE_BYTES) + ' in the browser.'); dropT.textContent = 'Choose an image or drop it here'; return; }
    status('info', 'Reading ' + file.name + '…'); var tok = ++S.busy;
    var p = file.arrayBuffer ? file.arrayBuffer() : new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsArrayBuffer(file); });
    p.then(function (buf) { if (tok !== S.busy) return; S.bytes = new Uint8Array(buf); S.meta = { name: file.name, size: file.size, type: file.type }; S.svgOk = false; dropT.textContent = file.name + ' (' + B.humanSize(file.size) + ') — choose another image or drop one here'; run(); }, function () { S.bytes = null; clear(); status('err', 'The browser could not read ' + file.name + '. It may have been moved or be locked by another program.'); });
  }

  /* ---------------- Base64 / Data URL -> image ---------------- */
  function source() { return S.big !== null && inEl.value.indexOf(MARK) === 0 ? S.big : inEl.value; }
  function decodeImage() {
    var strict = profEl.value === 'strict', vf = dfmtEl.value, src = source(), ex, text, how = '', r, inf, nn = [], checks = [], acts = [], bytes, sanit, base, userExt, name, finalExt, declared = '', plain, cleaned, ext, dd, bodyLen;
    qEl.textContent = 'Base64 to image · ' + (strict ? 'strict' : 'compatibility');
    S.dec = null; $('ns-dl-b').disabled = true;
    if (src === '') { clear(); status('info', 'Paste Base64 or a Data URL (data:image/png;base64,…) to see the image, then download it.'); return; }
    if (src.length > MAXB64 + 400) { clear(); status('err', 'This input has ' + fmt(src.length) + ' characters; the limit is about ' + fmt(MAXB64) + ' (a ' + B.humanSize(B.MAX_FILE_BYTES) + ' file).'); return; }
    ex = src.length < 20000000 ? I.extractDataUrl(src) : null;
    if (ex) {
      if (ex.how !== 'plain') nn.push('A Data URL was found inside ' + ex.how + ' and used; the rest of the text was ignored.');
      r = I.dataUrlBytes(ex.text, { whitespace: 'ignore', padding: strict ? 'required' : 'optional', canonical: strict ? 'require' : 'ignore' }); dd = r.dataUrl; if (r.ok && !r.plain && strict) { /* strict handled by options above */ }
      if (!r.ok) { clear(); if (r.code === 'padding-missing' || r.code === 'trailing-bits' || r.code === 'whitespace') acts.push(['compat', 'Decode with the Compatibility profile']); status('err', r.error, acts); return; }
      declared = r.mime; text = ex.text; how = 'dataurl'; bodyLen = r.body === undefined ? 0 : r.body;
    } else {
      r = B.decodeBytes(src, { variant: vf, whitespace: strict ? 'reject' : 'ignore', padding: vf === 'url' ? 'optional' : (strict ? 'required' : 'optional'), canonical: strict ? 'require' : 'ignore' });
      if (!r.ok) {
        clear(); if (strict && (r.code === 'whitespace' || r.code === 'padding-missing' || r.code === 'trailing-bits')) acts.push(['compat', 'Decode with the Compatibility profile']);
        if (r.code === 'invalid-char' && /[-_]/.test(r.ch) && vf === 'std') acts.push(['tourl', 'Treat the input as Base64URL']); if (r.code === 'invalid-char' && /[+\/]/.test(r.ch) && vf === 'url') acts.push(['tostd', 'Treat the input as standard Base64']);
        status('err', r.error, acts); return;
      }
      how = 'plain'; bodyLen = r.body;
    }
    bytes = r.bytes; nn = nn.concat((r.notes || []).slice()); inf = I.imageInfo(bytes);
    sanit = B.sanitizeFilename(fnameEl.value.trim() || 'decoded-image', 'decoded-image'); base = sanit.name; userExt = B.cleanExt(extEl.value);
    ext = inf.format ? inf.ext : (B.detect(bytes).ext || '');
    if (userExt) { if (extOf(base) === userExt) base = base.slice(0, -(userExt.length + 1)); name = base + '.' + userExt; } else if (extOf(base)) name = base; else name = ext ? base + '.' + ext : base;
    name = B.sanitizeFilename(name, 'decoded-image').name; finalExt = extOf(name);
    if (sanit.changed && fnameEl.value.trim()) nn.push('The file name was made safe: “' + fnameEl.value.trim().slice(0, 60) + '” became “' + sanit.name + '”.');
    if (how === 'dataurl') {
      if (dd.defaulted) nn.push('!The Data URL has no media type, so browsers treat it as text/plain, not as an image.');
      else if (inf.format && declared !== inf.mime && !(declared === 'image/jpg' && inf.mime === 'image/jpeg') && !(declared === 'image/x-ms-bmp' && inf.mime === 'image/bmp')) nn.push('!The Data URL declares ' + declared + ' but the bytes are ' + inf.format + ' (' + inf.mime + '). Browsers recognise most raster images by their bytes, but an SVG needs image/svg+xml, and other programs may trust the declared type. The preview uses the real type.');
      else if (!inf.format) nn.push('The Data URL declares ' + declared + '.');
      if (dd.params.length && !dd.defaulted) nn.push('Media type parameters: ' + dd.params.join('; ') + '.');
    }
    if (!inf.format) {
      var d = B.detect(bytes); nn.push('!These bytes are not a PNG, JPEG, GIF, WebP, BMP or SVG image' + (d.kind === 'empty' ? ': the data is empty.' : ': they look like ' + d.name + '. The file can still be downloaded, and Mode 03 (File to Base64) handles any file type.')); if (userExt && d.ext && !B.sameType(userExt, d.ext) && d.by === 'signature') nn.push('!The extension .' + userExt + ' does not match the bytes (' + d.name + ', .' + d.ext + ').');
    } else imageNotes(inf, nn, userExt || (extOf(fnameEl.value) || ''));
    S.dec = { bytes: bytes, name: name, mime: inf.mime || (how === 'dataurl' && declared) || 'application/octet-stream' }; $('ns-dl-b').disabled = false; S.nn = nn; S.checks = checks;
    status(r.notes && r.notes.length ? 'info' : 'ok', inf.format ? 'Decoded ' + (how === 'dataurl' ? 'a Data URL' : plural(bodyLen, 'Base64 character')) + ' to a ' + inf.format + ' image, ' + dim(inf) + ', ' + plural(bytes.length, 'byte') + '. Press Download to save it as “' + name + '”.' : 'Decoded to ' + plural(bytes.length, 'byte') + ', but not to a supported image. Press Download to save the bytes as “' + name + '”.');
    stats(inf.format ? [['Image size', dim(inf), mpx(inf)], ['File size', B.humanSize(bytes.length), fmt(bytes.length) + ' bytes'], ['Format', inf.format, 'by file signature'], (r.plain ? ['Encoding', 'percent-encoded', 'not Base64'] : ['Base64 characters', fmt(bodyLen), r.pads ? r.pads + ' “=” padding' : 'no padding'])] : [['File size', B.humanSize(bytes.length), fmt(bytes.length) + ' bytes'], ['Format', 'not a supported image', 'no image signature']]);
    info((inf.format ? [['Download name', name], ['Format (from the bytes)', inf.format + ' · ' + inf.mime], ['Pixel size', dim(inf)], ['File size', sz(bytes.length)], ['Transparency', inf.alpha === null ? 'possible (32-bit BMP)' : inf.alpha ? 'yes (alpha channel)' : 'no']].concat(inf.detail) : [['Download name', name], ['File size', sz(bytes.length)]]).concat([['First bytes (hex)', B.hex(bytes, 24)]]));
    notes(nn); steps(bytes);
    checks.push([how === 'dataurl' ? 'The Data URL has the form data:<type>;base64,<data>' + (declared ? ' (type ' + declared + ')' : '') : 'Alphabet: every character is in the ' + (vf === 'url' ? 'Base64URL' : 'standard Base64') + ' alphabet', true]);
    if (!r.plain) checks.push(['Length: ' + fmt(bodyLen) + ' characters → ⌊' + fmt(bodyLen) + ' × 6 ÷ 8⌋ = ' + fmt(bytes.length) + ' bytes', bytes.length === Math.floor(bodyLen * 6 / 8)]);
    if (how === 'plain') { cleaned = src.length < 3000000 ? src.replace(/[ \t\r\n]/g, '') : null; if (cleaned !== null) checks.push(['Canonical: re-encoding the image reproduces the input' + (r.whitespace || (r.need && !r.pads) ? ' (without ignored whitespace or missing padding)' : ''), B.encodeBytes(bytes, { variant: vf, pad: !(r.need > 0 && r.pads === 0) }) === cleaned]);
      try { if (cleaned !== null && cleaned.length <= 3000000 && typeof atob === 'function') { var c2 = vf === 'url' ? cleaned.replace(/-/g, '+').replace(/_/g, '/') : cleaned; checks.push(['Cross-check: the browser’s atob() returns identical bytes', binStr(bytes) === atob(c2.replace(/=+$/, ''))]); } } catch (e) { } }
    else if (!r.plain) { try { var body = text.slice(text.indexOf(',') + 1).replace(/[\t\n\f\r ]/g, ''); if (body.length <= 3000000 && body.indexOf('%') < 0 && typeof atob === 'function') checks.push(['Cross-check: the browser’s atob() returns identical bytes', binStr(bytes) === atob(body.replace(/=+$/, ''))]); } catch (e) { } }
    checks.push(['The format comes from the bytes, not from the declared type or the name' + (inf.format ? ': the signature says ' + inf.format : ': no image signature was found'), null]);
    verify(checks);
    if (inf.format) { plain = B.encodeBytes(bytes, { variant: 'std', pad: true }); preview(inf, bytes, plain); } else { S.ptok++; prevEl.innerHTML = ''; }
  }

  function run() {
    var dec = dirEl.value === 'dec', form = ofEl.value;
    $('ns-encp').hidden = dec; $('ns-decp').hidden = !dec; $('ns-outw').hidden = dec; $('ns-copy-b').hidden = dec; $('ns-wrapw').hidden = dec || form !== 'b64'; $('ns-mimew').hidden = dec || form === 'b64'; $('ns-altw').hidden = dec || form !== 'img';
    $('ns-dl-b').textContent = dec ? 'Download image' : 'Download as text (.txt)'; $('ns-dl-b').disabled = dec && !S.dec;
    if (dec) decodeImage(); else encodeImage();
  }
  function say(m) { noteEl.textContent = ''; setTimeout(function () { noteEl.textContent = m; }, 30); var f = $('ns-copied'); if (f) { f.textContent = m; clearTimeout(say.t); say.t = setTimeout(function () { f.textContent = ''; }, 2500); } }
  function copy(text) {
    function fb() { try { var t = document.createElement('textarea'); t.value = text; t.setAttribute('readonly', ''); t.style.position = 'fixed'; t.style.opacity = '0'; document.body.appendChild(t); t.select(); var ok = document.execCommand('copy'); document.body.removeChild(t); say(ok ? 'Copied.' : 'Copy failed: use Download instead.'); } catch (e) { say('Copy failed: use Download instead.'); } }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { say('Copied.'); }, fb); else fb();
  }
  function save(name, parts, type) { try { var b = new Blob(parts, { type: type }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000); } catch (e) { say('Download is not available in this browser.'); } }
  function reset() { dirEl.value = 'enc'; ofEl.value = 'dataurl'; wrapEl.value = '0'; mimeEl.value = ''; altEl.value = ''; dfmtEl.value = 'std'; profEl.value = 'compat'; fnameEl.value = 'decoded-image'; extEl.value = ''; inEl.value = ''; outEl.value = ''; S.bytes = null; S.meta = null; S.big = null; S.dec = null; S.out = ''; S.svgOk = false; fileEl.value = ''; tfileEl.value = ''; dropT.textContent = 'Choose an image or drop it here'; run(); }
  function sample(k) {
    var du = SAMPLES[k], r;
    S.svgOk = false; S.big = null;
    if (k === 'png' || k === 'svg') { r = I.dataUrlBytes(du); dirEl.value = 'enc'; S.bytes = r.bytes; S.meta = { name: k === 'png' ? 'sample-icon.png' : 'sample-shape.svg', size: r.bytes.length, type: k === 'png' ? 'image/png' : 'image/svg+xml', sample: true }; dropT.textContent = 'Sample: ' + S.meta.name + ' — choose an image or drop one here'; }
    else { dirEl.value = 'dec'; fnameEl.value = 'decoded-image'; extEl.value = ''; inEl.value = k === 'snippet' ? '<img src="' + SAMPLES.png + '" alt="">' : du; }
    run();
  }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act],[data-s]'), a, m;
    if (!b || !$('ns').contains(b)) return;
    if (b.hasAttribute('data-s')) { sample(b.getAttribute('data-s')); return; }
    a = b.getAttribute('data-act');
    if (a === 'copy') { var t = S.out && outEl.readOnly ? S.out : outEl.value; if (t) copy(t); else say('Nothing to copy yet.'); }
    else if (a === 'dl') {
      if (dirEl.value === 'dec') { if (S.dec) save(S.dec.name, [S.dec.bytes], S.dec.mime); else say('Nothing to download yet.'); }
      else if (S.meta) save(B.sanitizeFilename(S.meta.name, 'image').name + '.' + ({ b64: 'base64', dataurl: 'dataurl', img: 'img-tag', css: 'css' }[ofEl.value]) + '.txt', [outEl.readOnly ? S.out : outEl.value], 'text/plain;charset=utf-8'); else say('Nothing to download yet.');
    }
    else if (a === 'clear') { if (dirEl.value === 'dec') { inEl.value = ''; S.big = null; run(); inEl.focus(); } else { S.bytes = null; S.meta = null; fileEl.value = ''; dropT.textContent = 'Choose an image or drop it here'; run(); } }
    else if (a === 'reset') reset();
    else if (a === 'compat') { profEl.value = 'compat'; run(); }
    else if (a === 'tourl') { dfmtEl.value = 'url'; run(); } else if (a === 'tostd') { dfmtEl.value = 'std'; run(); }
    else if (a === 'showsvg') { S.svgOk = true; run(); }
  });
  fileEl.addEventListener('change', function () { loadFile(fileEl.files && fileEl.files[0]); });
  tfileEl.addEventListener('change', function () {
    var f = tfileEl.files && tfileEl.files[0]; if (!f) return;
    if (f.size > MAXB64 + 400) { status('err', f.name + ' is larger than the ' + fmt(MAXB64) + ' character limit.'); return; }
    var rd = new FileReader(); rd.onload = function () { var t = String(rd.result); if (t.length > 2000000) { S.big = t; inEl.value = MARK + fmt(t.length) + ' characters from ' + f.name + ']'; } else { S.big = null; inEl.value = t; } S.svgOk = false; run(); }; rd.onerror = function () { status('err', 'The browser could not read ' + f.name + '.'); }; rd.readAsText(f);
  });
  ['dragenter', 'dragover'].forEach(function (ev) { dropEl.addEventListener(ev, function (e) { e.preventDefault(); dropEl.classList.add('over'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { dropEl.addEventListener(ev, function (e) { e.preventDefault(); dropEl.classList.remove('over'); }); });
  dropEl.addEventListener('drop', function (e) { var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) { try { fileEl.files = e.dataTransfer.files; } catch (x) { } loadFile(f); } });
  var timer = 0;
  inEl.addEventListener('input', function () { if (S.big !== null && inEl.value.indexOf(MARK) !== 0) S.big = null; S.svgOk = false; clearTimeout(timer); if (inEl.value.length > 200000) timer = setTimeout(run, 250); else run(); });
  [dirEl, ofEl, wrapEl, dfmtEl, profEl].forEach(function (el) { el.addEventListener('change', run); el.addEventListener('input', run); });
  [fnameEl, extEl, mimeEl, altEl].forEach(function (el) { el.addEventListener('input', run); });
  run();
})();
