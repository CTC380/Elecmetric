/* Elecmetric Base64 toolkit: Data URL generator engine (Mode 05). Global B64DU in the browser, module.exports in Node. Needs B64 (base64_engine.js) and B64IMG (b64_image_engine.js).
   chooseMime(bytes, filename, override)  -> {mime, source, kind, textlike, notes[]}   the MIME type comes from the BYTES first, then the extension, never from the name alone
   build(bytes, {mime, params, encoding}) -> the Data URL ("base64" or "percent")
   percentEncode(bytes)                   -> every byte except A-Z a-z 0-9 - _ . ~ written as %HH (RFC 3986 unreserved characters are kept)
   snippets(url, o)                       -> ready-to-paste code for HTML, CSS, JavaScript and Markdown contexts, each with a note about where it fits
   advice(length)                         -> {level, text} guidance on whether embedding this much data is sensible
   fontInfo(bytes)                        -> WOFF, WOFF2, TrueType, OpenType, TrueType Collection headers
   No network access, nothing is stored, nothing is rendered or run here. */
(function (root) {
  var B = typeof module !== 'undefined' && module.exports ? require('./base64_engine.js') : root.B64;
  var I = typeof module !== 'undefined' && module.exports ? require('./b64_image_engine.js') : root.B64IMG;
  function u16(b, p) { return b[p] << 8 | b[p + 1]; }
  function u32(b, p) { return (b[p] << 24 | b[p + 1] << 16 | b[p + 2] << 8 | b[p + 3]) >>> 0; }
  function asc(b, p, n) { var s = '', i; for (i = 0; i < n && p + i < b.length; i++) s += String.fromCharCode(b[p + i]); return s; }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }

  function fontInfo(b) {
    var n = b.length, t = asc(b, 0, 4), r = null, nt;
    if (n < 12) return null;
    if (t === 'wOFF') r = { ext: 'woff', mime: 'font/woff', name: 'WOFF font', css: 'woff', problems: [] };
    else if (t === 'wOF2') r = { ext: 'woff2', mime: 'font/woff2', name: 'WOFF2 font', css: 'woff2', problems: [] };
    else if (t === 'OTTO') r = { ext: 'otf', mime: 'font/otf', name: 'OpenType font (CFF)', css: 'opentype', problems: [] };
    else if (t === 'true' || (b[0] === 0 && b[1] === 1 && b[2] === 0 && b[3] === 0)) r = { ext: 'ttf', mime: 'font/ttf', name: 'TrueType font', css: 'truetype', problems: [] };
    else if (t === 'ttcf') r = { ext: 'ttc', mime: 'font/collection', name: 'TrueType collection', css: null, problems: [] };
    if (!r) return null;
    if (r.ext === 'woff' || r.ext === 'woff2') { nt = u16(b, 12); if (u32(b, 8) !== n) r.problems.push('The header says the font file has ' + u32(b, 8).toLocaleString('en-US') + ' bytes but it has ' + n.toLocaleString('en-US') + ': it may be truncated or have extra data.'); if (!nt) r.problems.push('The font header lists no tables.'); r.tables = nt; }
    else if (r.ext !== 'ttc') { nt = u16(b, 4); r.tables = nt; if (!nt || 12 + 16 * nt > n) r.problems.push('The font table directory (' + nt + ' tables) does not fit in the file: it is truncated or damaged.'); }
    return r;
  }
  var TEXTUAL = /^(text\/|application\/(json|javascript|xml|x-www-form-urlencoded|ld\+json|x-javascript)$|image\/svg\+xml$)|\+(json|xml)$/;
  function textlike(mime) { return TEXTUAL.test(String(mime).toLowerCase()); }
  function ext(name) { var m = /\.([A-Za-z0-9]{1,10})$/.exec(String(name || '')); return m ? m[1].toLowerCase() : ''; }
  function chooseMime(bytes, name, override) {
    var ov = String(override || '').trim().toLowerCase(), e = ext(name), notes = [], im, fo, det, mime, source, kind = 'file', em;
    im = I.imageInfo(bytes); fo = fontInfo(bytes); det = B.detect(bytes); em = e ? B.mimeForExt(e) : null;
    if (im.format) { mime = im.mime; source = 'the image signature'; kind = 'image'; }
    else if (fo) { mime = fo.mime; source = 'the font signature'; kind = 'font'; }
    else if (det.by === 'signature') { mime = det.mime; source = 'the file signature (' + det.name + ')'; kind = 'file'; }
    else if (det.kind === 'empty') { mime = em || 'application/octet-stream'; source = em ? 'the file extension' : 'the default for unknown data'; }
    else if (det.by === 'content' || det.kind === 'text') { if (em) { mime = em; source = 'the file extension'; } else if (det.mime && det.mime !== 'application/octet-stream') { mime = det.mime; source = 'a content check'; } else { mime = 'text/plain'; source = 'a content check (plain text)'; } kind = 'text'; }
    else if (em) { mime = em; source = 'the file extension'; }
    else { mime = 'application/octet-stream'; source = 'the default for unknown binary data'; }
    if (kind === 'text' && !textlike(mime) && em === null) kind = 'text';
    if (ov) {
      if (!B.validMime(ov)) { notes.push('!“' + ov.slice(0, 60) + '” is not a valid MIME type (type/subtype), so the detected type is used.'); }
      else { if (ov !== mime && source.indexOf('extension') < 0 && source.indexOf('default') < 0) notes.push('!You entered ' + ov + ' but the bytes say ' + mime + ' (from ' + source + '). Browsers still recognise most images by their bytes, but an SVG needs image/svg+xml, fonts and scripts follow the declared type, and other programs may trust it.'); mime = ov; source = 'what you entered'; }
    }
    return { mime: mime, source: source, kind: kind, textlike: textlike(mime), notes: notes, image: im.format ? im : null, font: fo, det: det };
  }
  function percentEncode(bytes) {
    var out = [], i, c, H = '0123456789ABCDEF';
    for (i = 0; i < bytes.length; i++) { c = bytes[i]; if ((c >= 48 && c <= 57) || (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 45 || c === 95 || c === 46 || c === 126) out.push(String.fromCharCode(c)); else out.push('%' + H.charAt(c >> 4) + H.charAt(c & 15)); }
    return out.join('');
  }
  function build(bytes, o) {
    var mime = o.mime, params = (o.params || []).filter(Boolean), head = 'data:' + mime + params.map(function (p) { return ';' + p; }).join('');
    if (o.encoding === 'percent') return head + ',' + percentEncode(bytes);
    return head + ';base64,' + B.encodeBytes(bytes, { variant: 'std', pad: true });
  }
  function family(name) { var s = String(name || '').replace(/\.[A-Za-z0-9]{1,10}$/, '').replace(/[^A-Za-z0-9 _-]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); return s || 'EmbeddedFont'; }
  var CONTEXTS = [['url', 'Data URL only'], ['img', 'HTML img tag'], ['favicon', 'HTML favicon link'], ['bg', 'CSS background-image'], ['font', 'CSS @font-face'], ['dl', 'HTML download link'], ['css', 'HTML stylesheet link'], ['js', 'HTML script tag'], ['jsvar', 'JavaScript string'], ['md', 'Markdown image']];
  function fits(ctx, kind, mime) {
    var img = kind === 'image', m = String(mime).toLowerCase();
    if (ctx === 'img' || ctx === 'favicon' || ctx === 'bg' || ctx === 'md') return img ? null : 'This context expects an image, but the data is ' + (kind === 'font' ? 'a font' : m) + '.';
    if (ctx === 'font') return kind === 'font' ? null : 'This context expects a font file (WOFF2, WOFF, TTF or OTF), but the data is ' + (img ? 'an image' : m) + '.';
    if (ctx === 'css') return m === 'text/css' ? null : 'A stylesheet link expects text/css, but the data is ' + m + '.';
    if (ctx === 'js') return /javascript/.test(m) ? null : 'A script tag expects text/javascript, but the data is ' + m + '.';
    return null;
  }
  var NOTES = { url: 'Works wherever a URL is accepted, for example the src of an image or a CSS url().', img: 'Giving the image a width, height and alt text avoids layout shift and helps accessibility.', favicon: 'Some browsers handle Data URL icons differently from file icons; test in the browsers you support.', bg: 'The data is repeated in the style sheet. If it is used more than once, give it a CSS class or custom property.', font: 'Fonts are often large. WOFF2 is the smallest format and the one to prefer; embed only a small subset of glyphs.', dl: 'Browsers decide how to treat the download. Opening a Data URL directly in the address bar is blocked by many browsers.', css: 'A site with a Content Security Policy needs data: in style-src for this to work.', js: 'A site with a Content Security Policy usually blocks data: scripts. Only use code you wrote or trust.', jsvar: 'The URL contains only characters that are safe inside a JavaScript string.', md: 'Many Markdown renderers and sites do not allow data: images.' };
  function snippets(url, o) {
    o = o || {}; var al = esc(o.alt || ''), nm = esc(o.name || 'file'), fam = o.family || 'EmbeddedFont', fmt = o.fontFormat ? ' format("' + o.fontFormat + '")' : '', w = o.width && o.height && o.kind === 'image' && o.mime !== 'image/svg+xml' ? ' width="' + o.width + '" height="' + o.height + '"' : '';
    var code = {
      url: url, img: '<img src="' + url + '"' + w + ' alt="' + al + '">', favicon: '<link rel="icon" type="' + esc(o.mime) + '" href="' + url + '">', bg: 'background-image: url("' + url + '");',
      font: '@font-face {\n  font-family: "' + fam + '";\n  src: url("' + url + '")' + fmt + ';\n  font-display: swap;\n}', dl: '<a href="' + url + '" download="' + nm + '">Download ' + nm + '</a>',
      css: '<link rel="stylesheet" href="' + url + '">', js: '<scr' + 'ipt src="' + url + '"></scr' + 'ipt>', jsvar: 'const dataUrl = "' + url + '";', md: '![' + String(o.alt || '').replace(/[\[\]\\]/g, '\\$&') + '](' + url + ')'
    };
    return CONTEXTS.map(function (c) { return { id: c[0], label: c[1], code: code[c[0]], note: NOTES[c[0]], misfit: fits(c[0], o.kind, o.mime) }; });
  }
  function advice(len) {
    if (len <= 4096) return { level: 'ok', text: 'Small: reasonable to embed where saving a request matters, for example an icon or a tiny placeholder.' };
    if (len <= 32768) return { level: 'info', text: 'Moderate: acceptable for a few critical items, but the text is downloaded again with every page and cannot be cached on its own. A separate file is often better.' };
    if (len <= 100000) return { level: 'warn', text: 'Large: embedding this makes the page or style sheet much heavier and slower to parse. Prefer a separate file that the browser can cache.' };
    return { level: 'bad', text: 'Too large to embed: do not put this in a web page. It bloats the document, defeats caching, and very long URLs can fail in some browsers and tools. Link to the file instead.' };
  }
  var api = { fontInfo: fontInfo, chooseMime: chooseMime, textlike: textlike, percentEncode: percentEncode, build: build, snippets: snippets, advice: advice, family: family, CONTEXTS: CONTEXTS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.B64DU = api;
})(typeof window !== 'undefined' ? window : this);
