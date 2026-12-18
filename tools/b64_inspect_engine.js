/* Elecmetric Base64 toolkit, Mode 09 (Binary & Text Encoding Inspector) engine. Global B64INSP in the browser, module.exports in Node. Needs B64 (base64_engine.js). No network, nothing stored. */
(function (root) {
  'use strict';
  var B = root.B64 || require('./base64_engine.js');
  /* kind: b64 | b64url | hex | text.  Returns {ok, bytes, notes[]} or {ok:false, error}. Base64 input is read leniently on purpose (whitespace ignored, padding optional) and every adjustment is reported. */
  function parse(kind, text, o) {
    var r, s = String(text === undefined || text === null ? '' : text);
    o = o || {};
    if (kind === 'hex') { r = B.parseHex(s); return r.ok ? { ok: true, bytes: r.bytes, notes: [] } : r; }
    if (kind === 'text') { r = B.encodeText(s, o.charset || 'utf-8'); return r.ok ? { ok: true, bytes: r.bytes, notes: [] } : r; }
    r = B.decodeBytes(s, { variant: kind === 'b64url' ? 'url' : 'std', whitespace: 'ignore', padding: 'optional', canonical: 'ignore' });
    return r.ok ? { ok: true, bytes: r.bytes, notes: r.notes || [] } : r;
  }
  function hexDump(bytes, start, count, width) {
    var rows = [], w = width || 16, end = Math.min(bytes.length, start + count), off, i, h, a, c;
    for (off = start - (start % w); off < end; off += w) {
      h = []; a = '';
      for (i = 0; i < w; i++) { if (off + i < bytes.length) { c = bytes[off + i]; h.push(B.hex2(c)); a += c >= 0x20 && c <= 0x7E ? String.fromCharCode(c) : '.'; } else h.push('  '); }
      rows.push({ off: off, hex: h, ascii: a });
    }
    return rows;
  }
  function stats(bytes) {
    var n = bytes.length, cnt = new Array(256).fill(0), i, nul = 0, text = 0, high = 0, lf = 0, crlf = 0, cr = 0, distinct = 0, ent = 0, p, sig = B.sniff(bytes), bom = null;
    for (i = 0; i < n; i++) cnt[bytes[i]]++;
    for (i = 0; i < 256; i++) { if (!cnt[i]) continue; distinct++; p = cnt[i] / n; ent -= p * Math.log(p) / Math.LN2; }
    nul = cnt[0]; high = 0; for (i = 128; i < 256; i++) high += cnt[i];
    for (i = 32; i < 127; i++) text += cnt[i]; text += cnt[9] + cnt[10] + cnt[13];
    for (i = 0; i < n; i++) { if (bytes[i] === 13) { if (bytes[i + 1] === 10) { crlf++; i++; } else cr++; } else if (bytes[i] === 10) lf++; }
    if (n >= 3 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) bom = 'UTF-8 byte order mark (EF BB BF)';
    else if (n >= 2 && bytes[0] === 0xFF && bytes[1] === 0xFE) bom = 'UTF-16 little-endian byte order mark (FF FE)';
    else if (n >= 2 && bytes[0] === 0xFE && bytes[1] === 0xFF) bom = 'UTF-16 big-endian byte order mark (FE FF)';
    return { length: n, distinct: distinct, nul: nul, textLike: text, high: high, entropy: n ? Math.round(ent * 1e6) / 1e6 : 0, lf: lf, crlf: crlf, cr: cr, bom: bom, signature: sig ? sig.name : null, b64Padded: B.encodedLength(n), b64Unpadded: Math.ceil(n * 4 / 3) };
  }
  /* the same bytes read three ways; valid=false means the strict read failed (the text shown is then lossy, with U+FFFD) */
  function views(bytes, limit) {
    return [['utf-8', 'UTF-8'], ['utf-16le', 'UTF-16 little-endian'], ['iso-8859-1', 'ISO-8859-1 (Latin-1)']].map(function (c) {
      var s = B.decodeText(bytes, c[0], { lossy: false }), t = s.ok ? s : B.decodeText(bytes, c[0], { lossy: true });
      return { charset: c[0], name: c[1], valid: !!s.ok, error: s.ok ? '' : s.error, text: t.ok ? String(t.text).slice(0, limit || 2000) : '', cut: t.ok && String(t.text).length > (limit || 2000) };
    });
  }
  /* one row per code point: character, code point, UTF-8 bytes, UTF-16 code units */
  function codePoints(str, limit) {
    var out = [], i = 0, ch, cp, u8, u16, k;
    limit = limit || 64;
    for (ch of String(str)) {
      if (out.length >= limit) { out.more = true; break; }
      cp = ch.codePointAt(0); u8 = B.hex(B.encodeText(ch).ok ? B.encodeText(ch).bytes : new Uint8Array(0));
      u16 = []; for (k = 0; k < ch.length; k++) u16.push(('0000' + ch.charCodeAt(k).toString(16).toUpperCase()).slice(-4));
      out.push({ index: ++i, label: B.describeChar(ch), cp: cp, utf8: u8, utf16: u16.join(' ') });
    }
    return out;
  }
  function reencode(bytes) {
    return [['Base64 (standard, padded)', B.encodeBytes(bytes, { variant: 'std', pad: true })], ['Base64 (standard, no padding)', B.encodeBytes(bytes, { variant: 'std', pad: false })],
      ['Base64URL (padded)', B.encodeBytes(bytes, { variant: 'url', pad: true })], ['Base64URL (no padding)', B.encodeBytes(bytes, { variant: 'url', pad: false })], ['Hexadecimal', B.hex(bytes)]];
  }
  var api = { parse: parse, hexDump: hexDump, stats: stats, views: views, codePoints: codePoints, reencode: reencode };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.B64INSP = api;
})(typeof window !== 'undefined' ? window : globalThis);
