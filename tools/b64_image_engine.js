/* Elecmetric Base64 toolkit: image engine (Modes 04 and 05). Global B64IMG in the browser, module.exports in Node. Needs tools/base64_engine.js (B64) loaded first.
   Reads the HEADERS of PNG, JPEG, GIF, WebP, BMP and SVG files from bytes: format (from the signature, never from a name), pixel size, frames, alpha, EXIF orientation and GPS,
   and problems such as truncation or a wrong PNG checksum. Nothing here decodes pixels, renders, or runs anything; no network access, nothing is stored.
   imageInfo(bytes)       -> {format, mime, ext, ok, width, height, frames, animated, alpha, orientation, exif, gps, icc, detail:[[label,value]], problems:[], svg:{...}|null}  (format null = not one of the six)
   parseDataUrl(text)     -> {ok, mime, params, base64, data, defaulted} or {ok:false, code, error}           (RFC 2397 with the WHATWG fetch rules)
   dataUrlBytes(text, o)  -> {ok, bytes, mime, ...} decodes a Data URL (percent-escapes, Base64 or plain)
   extractDataUrl(text)   -> {text, how} finds a Data URL inside an HTML attribute or CSS url(...) snippet, or null
   buildDataUrl(mime, b64) / percentDecode(str) / crc32(bytes, start, end) */
(function (root) {
  var B = typeof module !== 'undefined' && module.exports ? require('./base64_engine.js') : root.B64;
  var CT = null;
  function crc32(b, s, e) { var c = 0xFFFFFFFF, i; if (!CT) { CT = new Uint32Array(256); for (var n = 0; n < 256; n++) { var k = n, j; for (j = 0; j < 8; j++) k = k & 1 ? 0xEDB88320 ^ (k >>> 1) : k >>> 1; CT[n] = k >>> 0; } } for (i = s; i < e; i++) c = CT[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function u16(b, p, le) { return le ? b[p] | b[p + 1] << 8 : b[p] << 8 | b[p + 1]; }
  function u32(b, p, le) { return le ? (b[p] | b[p + 1] << 8 | b[p + 2] << 16 | b[p + 3] << 24) >>> 0 : (b[p] << 24 | b[p + 1] << 16 | b[p + 2] << 8 | b[p + 3]) >>> 0; }
  function s32(b, p) { return b[p] | b[p + 1] << 8 | b[p + 2] << 16 | b[p + 3] << 24; }
  function asc(b, p, n) { var s = '', i; for (i = 0; i < n && p + i < b.length; i++) s += String.fromCharCode(b[p + i]); return s; }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function mk(format, mime, ext) { return { format: format, mime: mime, ext: ext, ok: false, width: null, height: null, frames: 1, animated: false, alpha: null, orientation: null, exif: false, gps: false, icc: false, detail: [], problems: [], svg: null }; }
  function dims(r, w, h) { if (w > 0 && h > 0) { r.width = w; r.height = h; r.ok = true; } else r.problems.push('The header gives a size of ' + w + ' × ' + h + ' pixels, which is not a valid image size.'); }

  /* ---------- PNG ---------- */
  var PCT = { 0: 'Grayscale', 2: 'RGB (truecolor)', 3: 'Palette (indexed colors)', 4: 'Grayscale with alpha', 6: 'RGBA (truecolor with alpha)' };
  function png(b) {
    var r = mk('PNG', 'image/png', 'png'), p = 8, n = b.length, first = true, idat = 0, iend = false, text = 0, bad = 0, trns = false, trunc = false, ct = -1, len, type, end;
    while (p + 8 <= n) {
      len = u32(b, p, false); type = asc(b, p + 4, 4); end = p + 12 + len;
      if (len > 0x7FFFFFFF || end > n) { r.problems.push('The file ends inside the ' + type + ' chunk: it is truncated or damaged.'); trunc = true; break; }
      if (crc32(b, p + 4, p + 8 + len) !== u32(b, p + 8 + len, false)) { bad++; if (bad <= 3) r.problems.push('The ' + type + ' chunk at byte ' + p + ' has a wrong checksum (CRC): its data is damaged.'); }
      if (first) {
        if (type !== 'IHDR' || len !== 13) { r.problems.push('The first chunk must be IHDR (13 bytes) but is ' + type + '.'); return r; }
        var w = u32(b, p + 8, false), h = u32(b, p + 12, false); ct = b[p + 17]; dims(r, w <= 0x7FFFFFFF ? w : 0, h <= 0x7FFFFFFF ? h : 0);
        r.detail.push(['Color type', PCT[ct] || 'Unknown (' + ct + ')'], ['Bit depth', b[p + 16] + ' bits per channel'], ['Interlacing', b[p + 20] === 1 ? 'Adam7 (progressive display)' : b[p + 20] === 0 ? 'None' : 'Unknown (' + b[p + 20] + ')']);
        first = false;
      } else if (type === 'IDAT') idat++;
      else if (type === 'IEND') { iend = true; }
      else if (type === 'tRNS') trns = true;
      else if (type === 'acTL' && len >= 8) { r.frames = u32(b, p + 8, false); r.animated = r.frames > 1; r.detail.push(['Animation', 'APNG with ' + fmt(r.frames) + ' frame' + (r.frames === 1 ? '' : 's')]); }
      else if (type === 'eXIf') r.exif = true;
      else if (type === 'iCCP') r.icc = true;
      else if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') text++;
      p = end; if (iend) break;
    }
    if (first) { r.problems.push('The file has a PNG signature but no chunks.'); return r; }
    r.alpha = ct === 4 || ct === 6 || trns;
    if (trns) r.detail.push(['Transparency', 'tRNS chunk (transparent palette or color key)']);
    if (r.icc) r.detail.push(['Color profile', 'Embedded ICC profile']);
    if (text) r.detail.push(['Text metadata', text + ' text chunk' + (text === 1 ? '' : 's') + ' (can hold software names, comments, sometimes more)']);
    if (!idat && !trunc) r.problems.push('The file has no image data (IDAT chunk).');
    if (!iend && !trunc) r.problems.push('The file has no IEND chunk: it is truncated or damaged.');
    if (bad > 3) r.problems.push((bad - 3) + ' more chunk checksums are wrong.');
    return r;
  }

  /* ---------- JPEG (+ EXIF) ---------- */
  function exif(b, s, e, r) {
    var t = s + 6, le, ifd, cnt, i, q, tag, gpsOff = 0, c2, tg;
    if (t + 8 > e) return; if (b[t] === 0x49 && b[t + 1] === 0x49) le = true; else if (b[t] === 0x4D && b[t + 1] === 0x4D) le = false; else return;
    if (u16(b, t + 2, le) !== 42) return; r.exif = true; ifd = t + u32(b, t + 4, le); if (ifd + 2 > e) return;
    cnt = u16(b, ifd, le);
    for (i = 0; i < cnt; i++) { q = ifd + 2 + i * 12; if (q + 12 > e) break; tag = u16(b, q, le); if (tag === 0x0112 && u16(b, q + 2, le) === 3) { var o = u16(b, q + 8, le); if (o >= 1 && o <= 8) r.orientation = o; } else if (tag === 0x8825) gpsOff = t + u32(b, q + 8, le); }
    if (gpsOff && gpsOff + 2 <= e) { c2 = u16(b, gpsOff, le); for (i = 0; i < c2 && gpsOff + 2 + i * 12 + 12 <= e; i++) { tg = u16(b, gpsOff + 2 + i * 12, le); if (tg === 2 || tg === 4) { r.gps = true; break; } } }
  }
  function jpeg(b) {
    var r = mk('JPEG', 'image/jpeg', 'jpg'), p = 2, n = b.length, got = false, sos = false, trunc = false, m, L, s, e, prog = false, comps = 0, i;
    while (p < n) {
      if (b[p] !== 0xFF) { r.problems.push('Unexpected byte at position ' + p + ' where a JPEG marker should be: the file is damaged.'); trunc = true; break; }
      while (p < n && b[p] === 0xFF) p++; if (p >= n) { trunc = true; break; }
      m = b[p++]; if (m === 0xD9) break; if (m === 0x01 || (m >= 0xD0 && m <= 0xD7) || m === 0xD8) continue;
      if (p + 2 > n) { trunc = true; break; } L = u16(b, p, false); if (L < 2 || p + L > n) { r.problems.push('A JPEG segment runs past the end of the file: it is truncated or damaged.'); trunc = true; break; }
      s = p + 2; e = p + L;
      if (m >= 0xC0 && m <= 0xCF && m !== 0xC4 && m !== 0xC8 && m !== 0xCC) { if (!got && L >= 8) { got = true; prog = m === 0xC2 || m === 0xC6 || m === 0xCA || m === 0xCE; comps = b[s + 5]; r.detail.push(['Encoding', prog ? 'Progressive' : m === 0xC3 || m === 0xC7 || m === 0xCB || m === 0xCF ? 'Lossless' : 'Baseline' + (m >= 0xC9 ? ' (arithmetic coding)' : '')], ['Precision', b[s] + ' bits'], ['Color components', comps + (comps === 1 ? ' (grayscale)' : comps === 3 ? ' (YCbCr / RGB)' : comps === 4 ? ' (CMYK / YCCK)' : '')]); dims(r, u16(b, s + 3, false), u16(b, s + 1, false)); } }
      else if (m === 0xE1 && asc(b, s, 6) === 'Exif\u0000\u0000') exif(b, s, e, r);
      else if (m === 0xE2 && asc(b, s, 11) === 'ICC_PROFILE') r.icc = true;
      else if (m === 0xE0 && asc(b, s, 4) === 'JFIF') r.detail.push(['JFIF', 'version ' + b[s + 5] + '.' + (b[s + 6] < 10 ? '0' : '') + b[s + 6]]);
      if (m === 0xDA) { sos = true; break; }
      p = e;
    }
    r.alpha = false;
    if (trunc && !r.problems.length) r.problems.push('The file ends in the middle of a JPEG marker or segment: it is truncated.');
    if (!got && !trunc) r.problems.push('No frame header (SOF) found: the file is damaged.');
    if (got && !sos && !trunc) r.problems.push('The file ends before any image data (no start-of-scan marker): it is truncated.');
    if (r.exif) r.detail.push(['EXIF', 'present' + (r.orientation ? ', orientation ' + r.orientation : '') + (r.gps ? ', contains GPS location' : '')]);
    if (r.icc) r.detail.push(['Color profile', 'Embedded ICC profile']);
    if (sos && !trunc) { var f = false; for (i = n - 2; i >= Math.max(0, n - 4096); i--) if (b[i] === 0xFF && b[i + 1] === 0xD9) { f = true; break; } if (!f) r.problems.push('No end-of-image marker (FF D9) near the end: the file looks truncated.'); }
    return r;
  }

  /* ---------- GIF ---------- */
  function gif(b) {
    var r = mk('GIF', 'image/gif', 'gif'), n = b.length, p, fl, frames = 0, done = false, alpha = false, loop = null, sub;
    if (n < 13) { r.problems.push('The file is too short to hold a GIF header.'); return r; }
    r.detail.push(['GIF version', asc(b, 3, 3)]); dims(r, u16(b, 6, true), u16(b, 8, true)); fl = b[10]; p = 13; if (fl & 0x80) { p += 3 * (1 << ((fl & 7) + 1)); r.detail.push(['Global palette', (1 << ((fl & 7) + 1)) + ' colors']); }
    function skipSub(q) { var l; while (q < n) { l = b[q]; q += 1 + l; if (l === 0) return q; } return -1; }
    while (p < n) {
      var c = b[p];
      if (c === 0x3B) { done = true; break; }
      if (c === 0x21) { var lab = b[p + 1]; if (lab === 0xF9 && p + 3 < n && (b[p + 3] & 1)) alpha = true; if (lab === 0xFF && asc(b, p + 3, 11) === 'NETSCAPE2.0' && b[p + 14] === 3 && b[p + 15] === 1) loop = u16(b, p + 16, true); sub = skipSub(p + 2); if (sub < 0) break; p = sub; }
      else if (c === 0x2C) { if (p + 10 > n) break; var lf = b[p + 9]; p += 10; if (lf & 0x80) p += 3 * (1 << ((lf & 7) + 1)); p++; sub = skipSub(p); if (sub < 0) break; p = sub; frames++; }
      else { r.problems.push('Unexpected byte ' + c + ' at position ' + p + ': the GIF data is damaged.'); break; }
    }
    r.frames = Math.max(frames, 0); r.animated = frames > 1; r.alpha = alpha;
    if (frames === 0 && !r.problems.length) r.problems.push('The GIF contains no image frames.');
    if (!done && !r.problems.length) r.problems.push('The GIF has no end marker (trailer): the file looks truncated.');
    r.detail.push(['Frames', String(frames)]); if (r.animated) r.detail.push(['Animation', loop === 0 ? 'loops forever' : loop ? 'repeats ' + loop + ' time' + (loop === 1 ? '' : 's') : 'plays once']); if (alpha) r.detail.push(['Transparency', 'a transparent color is set']);
    return r;
  }

  /* ---------- WebP ---------- */
  function webp(b) {
    var r = mk('WebP', 'image/webp', 'webp'), n = b.length, riff = u32(b, 4, true), p = 12, kind = '', frames = 0, seen = false, sz, d, t, flags;
    if (riff + 8 > n) r.problems.push('The RIFF header says ' + fmt(riff + 8) + ' bytes but the file has ' + fmt(n) + ': it is truncated.'); else if (riff + 8 < n) r.problems.push('There are ' + fmt(n - riff - 8) + ' extra bytes after the end of the WebP data.');
    while (p + 8 <= n) {
      t = asc(b, p, 4); sz = u32(b, p + 4, true); d = p + 8;
      if (d + sz > n && !(t === 'VP8 ' || t === 'VP8L' || t === 'VP8X')) { break; }
      if (t === 'VP8X' && sz >= 10 && d + 10 <= n) { flags = b[d]; kind = 'VP8X'; r.animated = !!(flags & 2); r.alpha = !!(flags & 0x10); r.icc = !!(flags & 0x20); r.exif = !!(flags & 8); dims(r, 1 + (b[d + 4] | b[d + 5] << 8 | b[d + 6] << 16), 1 + (b[d + 7] | b[d + 8] << 8 | b[d + 9] << 16)); seen = true; r.detail.push(['Container', 'Extended (VP8X)' + (r.animated ? ', animated' : '')]); }
      else if (t === 'VP8 ' && d + 10 <= n) { if (!seen) { if (b[d + 3] === 0x9D && b[d + 4] === 0x01 && b[d + 5] === 0x2A) dims(r, u16(b, d + 6, true) & 0x3FFF, u16(b, d + 8, true) & 0x3FFF); else r.problems.push('The lossy WebP frame header is damaged (start code not found).'); r.alpha = r.alpha === null ? false : r.alpha; seen = true; } kind = kind || 'VP8 '; r.lossy = true; }
      else if (t === 'VP8L' && d + 5 <= n) { if (!seen) { if (b[d] === 0x2F) { var bits = u32(b, d + 1, true); dims(r, (bits & 0x3FFF) + 1, ((bits >>> 14) & 0x3FFF) + 1); r.alpha = !!((bits >>> 28) & 1); } else r.problems.push('The lossless WebP header is damaged (signature byte 2F not found).'); seen = true; } kind = kind || 'VP8L'; r.lossless = true; }
      else if (t === 'ANMF') frames++;
      else if (t === 'ALPH') r.alpha = true;
      p = d + sz + (sz & 1);
    }
    if (!seen) r.problems.push('No WebP image data (VP8, VP8L or VP8X chunk) found.');
    if (r.animated) { r.frames = frames; r.detail.push(['Animation', fmt(frames) + ' frame' + (frames === 1 ? '' : 's')]); }
    if (!r.detail.length || kind !== 'VP8X') r.detail.unshift(['Compression', r.lossless ? 'Lossless (VP8L)' : 'Lossy (VP8)']);
    else r.detail.push(['Compression', frames ? 'per frame' : r.lossless ? 'Lossless' : r.lossy ? 'Lossy' : 'see frames']);
    if (r.icc) r.detail.push(['Color profile', 'Embedded ICC profile']); if (r.exif) r.detail.push(['EXIF', 'flagged as present']);
    return r;
  }

  /* ---------- BMP ---------- */
  var BCOMP = { 0: 'none (BI_RGB)', 1: 'RLE 8-bit', 2: 'RLE 4-bit', 3: 'bit fields', 4: 'embedded JPEG', 5: 'embedded PNG', 6: 'bit fields with alpha' };
  function bmp(b) {
    var r = mk('BMP', 'image/bmp', 'bmp'), n = b.length, hs, w, h, bpp, comp;
    if (n < 26) { r.problems.push('The file is too short to hold a BMP header.'); return r; }
    hs = u32(b, 14, true);
    if (hs === 12) { w = u16(b, 18, true); h = u16(b, 20, true); bpp = u16(b, 24, true); r.detail.push(['Header', 'OS/2 core (12 bytes)']); }
    else if (hs >= 40 && n >= 34) { w = s32(b, 18); h = s32(b, 22); bpp = u16(b, 28, true); comp = u32(b, 30, true); r.detail.push(['Header', hs + ' bytes' + (hs === 40 ? ' (BITMAPINFOHEADER)' : hs === 108 ? ' (BITMAPV4HEADER)' : hs === 124 ? ' (BITMAPV5HEADER)' : '')], ['Compression', BCOMP[comp] || 'unknown (' + comp + ')']); if (h < 0) r.detail.push(['Row order', 'top-down']); }
    else { r.problems.push('The BMP header size ' + hs + ' is not a known size.'); return r; }
    dims(r, Math.abs(w), Math.abs(h)); r.detail.push(['Bits per pixel', String(bpp)]);
    if (bpp === 32 || comp === 6) r.alpha = null; else r.alpha = false;
    var fs = u32(b, 2, true); if (fs > n) r.problems.push('The header says the file has ' + fmt(fs) + ' bytes but it has ' + fmt(n) + ': it is truncated.');
    return r;
  }

  /* ---------- SVG (text; never rendered here) ---------- */
  function svg(b) {
    var cap = Math.min(b.length, 3000000), t = B.decodeText(b.subarray(0, cap), 'utf-8', { lossy: true }).text, i = 0, m, tag, q, j, ch, a, re, r, fl = [], low;
    if (t.charCodeAt(0) === 0xFEFF) t = t.slice(1);
    for (;;) { m = /^\s+/.exec(t.slice(i, i + 200)); if (m) i += m[0].length;
      if (t.substr(i, 2) === '<?') { j = t.indexOf('?>', i); if (j < 0) return null; i = j + 2; } else if (t.substr(i, 4) === '<!--') { j = t.indexOf('-->', i); if (j < 0) return null; i = j + 3; }
      else if (/^<!doctype/i.test(t.substr(i, 9))) { j = i; var depth = 0; while (j < t.length) { ch = t.charAt(j); if (ch === '[') depth++; else if (ch === ']') depth--; else if (ch === '>' && depth <= 0) break; j++; } if (j >= t.length) return null; i = j + 1; }
      else break; }
    if (!/^<svg[\s>\/]/.test(t.substr(i, 6))) return null;
    r = mk('SVG', 'image/svg+xml', 'svg'); q = ''; j = i; while (j < t.length) { ch = t.charAt(j); if (q) { if (ch === q) q = ''; } else if (ch === '"' || ch === "'") q = ch; else if (ch === '>') break; j++; } tag = t.slice(i, j);
    function attr(nm) { var mm = new RegExp('\\s' + nm + '\\s*=\\s*("([^"]*)"|\'([^\']*)\')', 'i').exec(tag); return mm ? (mm[2] !== undefined ? mm[2] : mm[3]) : null; }
    function px(v) { if (v === null) return null; var mm = /^\s*([0-9]*\.?[0-9]+(?:e[+-]?\d+)?)\s*(px)?\s*$/i.exec(v); return mm ? parseFloat(mm[1]) : null; }
    var w = attr('width'), h = attr('height'), vb = attr('viewBox'), vbn = vb ? vb.trim().split(/[\s,]+/).map(Number) : null, ww = px(w), hh = px(h);
    if (vbn && vbn.length === 4 && vbn.every(isFinite)) { if (ww === null && hh === null) { ww = vbn[2]; hh = vbn[3]; } else if (ww === null && hh !== null && vbn[3] > 0) ww = hh * vbn[2] / vbn[3]; else if (hh === null && ww !== null && vbn[2] > 0) hh = ww * vbn[3] / vbn[2]; }
    r.svg = { width: w, height: h, viewBox: vb, flags: fl, risky: false, hasXmlns: /\sxmlns\s*=\s*["']http:\/\/www\.w3\.org\/2000\/svg["']/.test(tag) };
    if (ww && hh) { r.width = Math.round(ww * 100) / 100; r.height = Math.round(hh * 100) / 100; r.ok = true; } else { r.ok = true; r.problems.push('The SVG has no pixel width and height and no usable viewBox, so it has no fixed size.'); }
    low = t.toLowerCase();
    if (/<\s*script\b/.test(low)) fl.push('contains <script> elements, which run code if the file is opened directly');
    if (/[\s"'\/]on[a-z]+\s*=/.test(low)) fl.push('contains event-handler attributes such as onload or onclick');
    if (/javascript\s*:/.test(low)) fl.push('contains a javascript: link');
    if (/<\s*foreignobject\b/.test(low)) fl.push('contains <foreignObject>, which can embed HTML');
    if (/<\s*(iframe|embed|object)\b/.test(low)) fl.push('embeds another document (iframe, embed or object)');
    if (/<!entity/.test(low)) fl.push('defines XML entities (a route to entity-expansion attacks)');
    re = /(?:xlink:)?href\s*=\s*["']\s*([^"']*)/g; var ext = false; while ((a = re.exec(low))) { if (a[1] && a[1].charAt(0) !== '#' && a[1].indexOf('data:') !== 0) { ext = true; break; } }
    if (ext || /url\(\s*["']?\s*(?:https?:|\/\/|file:)/.test(low) || /@import/.test(low)) fl.push('refers to external resources (links, images or style sheets outside the file)');
    r.svg.risky = fl.length > 0; r.detail.push(['Root element', '<svg>' + (r.svg.hasXmlns ? ' with the SVG namespace' : ' without xmlns (a browser may not draw it as an image)')], ['width / height', (w === null ? 'not set' : w) + ' / ' + (h === null ? 'not set' : h)], ['viewBox', vb === null ? 'not set' : vb]);
    return r;
  }

  function imageInfo(b) {
    var n = b.length, r;
    if (n >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4E && b[3] === 0x47 && b[4] === 0x0D && b[5] === 0x0A && b[6] === 0x1A && b[7] === 0x0A) r = png(b);
    else if (n >= 3 && b[0] === 0xFF && b[1] === 0xD8 && b[2] === 0xFF) r = jpeg(b);
    else if (n >= 6 && asc(b, 0, 4) === 'GIF8' && (b[4] === 0x37 || b[4] === 0x39) && b[5] === 0x61) r = gif(b);
    else if (n >= 12 && asc(b, 0, 4) === 'RIFF' && asc(b, 8, 4) === 'WEBP') r = webp(b);
    else if (n >= 2 && b[0] === 0x42 && b[1] === 0x4D && n >= 14) r = bmp(b);
    else r = svg(b);
    if (!r) { r = mk(null, null, null); r.problems.push('Not a PNG, JPEG, GIF, WebP, BMP or SVG image.'); }
    return r;
  }

  /* ---------- Data URLs ---------- */
  function percentDecode(s) {
    var out = [], i = 0, run = '', c, h, e, flush = function () { if (run) { e = B.encodeText(run); if (!e.ok) return false; for (var k = 0; k < e.bytes.length; k++) out.push(e.bytes[k]); run = ''; } return true; };
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i);
      if (c === '%') { h = /^[0-9A-Fa-f]{2}$/.test(s.substr(i + 1, 2)) ? parseInt(s.substr(i + 1, 2), 16) : -1; if (h < 0) { return { ok: false, pos: i + 1, error: 'A “%” at position ' + (i + 1) + ' is not followed by two hexadecimal digits.' }; } if (!flush()) return { ok: false, pos: i + 1, error: 'The text contains a character that cannot be written as UTF-8.' }; out.push(h); i += 2; }
      else run += c;
    }
    if (!flush()) return { ok: false, pos: 0, error: 'The text contains a character that cannot be written as UTF-8.' };
    return { ok: true, bytes: Uint8Array.from(out) };
  }
  function parseDataUrl(s) {
    var t = String(s).replace(/^[\t\n\f\r ]+|[\t\n\f\r ]+$/g, ''), c, head, body, b64 = false, seg, type, params, defaulted = false;
    if (!/^data:/i.test(t)) return { ok: false, code: 'scheme', error: 'This is not a Data URL: it must start with “data:”.' };
    c = t.indexOf(','); if (c < 0) return { ok: false, code: 'comma', error: 'A Data URL needs a comma after the media type: data:<type>;base64,<data>.' };
    head = t.slice(5, c); body = t.slice(c + 1);
    if (/;\s*base64\s*$/i.test(head)) { b64 = true; head = head.replace(/;\s*base64\s*$/i, ''); }
    seg = head.split(';'); type = seg[0].trim().toLowerCase(); params = seg.slice(1).map(function (x) { return x.trim(); }).filter(Boolean);
    if (type === '') { type = 'text/plain'; defaulted = true; if (!params.some(function (x) { return /^charset=/i.test(x); })) params.push('charset=US-ASCII'); }
    else if (!B.validMime(type)) return { ok: false, code: 'mime', error: '“' + type.slice(0, 60) + '” is not a valid media type (it must look like type/subtype, for example image/png).' };
    return { ok: true, mime: type, params: params, base64: b64, data: body, defaulted: defaulted, headLength: c + 1 };
  }
  function dataUrlBytes(s, o) {
    var d = parseDataUrl(s), pd, bin, k, r, notes = [];
    if (!d.ok) return d; o = o || {};
    if (d.base64) {
      bin = d.data;
      if (bin.indexOf('%') >= 0) { pd = percentDecode(bin); if (!pd.ok) return { ok: false, code: 'percent', error: pd.error, pos: pd.pos }; bin = ''; for (k = 0; k < pd.bytes.length; k++) bin += String.fromCharCode(pd.bytes[k]); notes.push('Percent-escapes (such as %3D) in the Base64 part were decoded first, as browsers do.'); }
      r = B.decodeBytes(bin, { variant: o.variant || 'std', whitespace: o.whitespace || 'ignore', padding: o.padding || 'optional', canonical: o.canonical || 'ignore' });
      if (!r.ok) { r.dataUrl = d; return r; }
      r.notes = notes.concat(r.notes || []); r.dataUrl = d; r.mime = d.mime; r.body = r.body === undefined ? bin.length : r.body; return r;
    }
    pd = percentDecode(d.data); if (!pd.ok) return { ok: false, code: 'percent', error: pd.error, pos: pd.pos };
    return { ok: true, bytes: pd.bytes, notes: ['This Data URL is not Base64: its data is percent-encoded text, which is normal for SVG.'], dataUrl: d, mime: d.mime, plain: true };
  }
  function extractDataUrl(t) {
    var s = String(t), m, k, end, how;
    if (/^\s*data:/i.test(s)) return { text: s.trim(), how: 'plain' };
    m = /data:[A-Za-z0-9!#$&^_.+\-\/;=% ]*,/i.exec(s); if (!m) return null;
    k = m.index; if (k > 0 && /[A-Za-z0-9]/.test(s.charAt(k - 1))) return null;
    how = s.charAt(k - 1) === '"' || s.charAt(k - 1) === "'" ? 'an HTML or CSS attribute value' : /url\(\s*$/i.test(s.slice(0, k)) ? 'a CSS url(...) value' : 'surrounding text';
    end = k + m[0].length; while (end < s.length && '"\')<>\\'.indexOf(s.charAt(end)) < 0 && !(how === 'surrounding text' && /\s/.test(s.charAt(end)))) end++;
    return { text: s.slice(k, end).trim(), how: how };
  }
  function buildDataUrl(mime, b64) { return 'data:' + mime + ';base64,' + b64; }

  var api = { imageInfo: imageInfo, parseDataUrl: parseDataUrl, dataUrlBytes: dataUrlBytes, extractDataUrl: extractDataUrl, buildDataUrl: buildDataUrl, percentDecode: percentDecode, crc32: crc32, FORMATS: ['PNG', 'JPEG', 'GIF', 'WebP', 'BMP', 'SVG'] };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.B64IMG = api;
})(typeof window !== 'undefined' ? window : this);
