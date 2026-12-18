/* Elecmetric Base64 engine (shared by every Base64 mode). Global B64 in the browser, module.exports in Node. No network access, nothing is stored.
   Everything works on BYTES (Uint8Array). Text is converted to bytes explicitly (UTF-8 by default), so Unicode, emoji and control characters are handled
   correctly; btoa() and atob() are never used to produce a result (they are only used by the page as an independent cross-check).
   RFC 4648: section 4 (standard alphabet A-Z a-z 0-9 + / and padding =) and section 5 (URL-safe alphabet, - and _ instead of + and /).

   Text <-> bytes:  encodeText(str, charset) / decodeText(bytes, charset, {lossy})   charset: utf-8 (default), utf-16le, iso-8859-1, us-ascii
                    Lone surrogates, characters the charset cannot hold and invalid byte sequences are REPORTED, never silently replaced.
   Bytes -> Base64: encodeBytes(bytes, {variant:'std'|'url', pad:true|false, wrap:0|64|76})
   Base64 -> bytes: decodeBytes(text, {variant, whitespace:'reject'|'ignore', padding:'required'|'optional'|'forbidden', canonical:'require'|'ignore'})
                    returns {ok, bytes, notes[], ...} or {ok:false, code, pos (1-based), ch, error, hint}.  Characters outside the alphabet are never discarded.
   Helpers: encodedLength, hex, groups (the 3-byte -> 4-character working), sniff (file signatures), describeChar, MAX limits. */
(function (root) {
  'use strict';
  var STD = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  var URLS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  var CHARSETS = [['utf-8', 'UTF-8 (default)'], ['utf-16le', 'UTF-16 little-endian'], ['iso-8859-1', 'ISO-8859-1 (Latin-1)'], ['us-ascii', 'US-ASCII']];
  var CSNAME = { 'utf-8': 'UTF-8', 'utf-16le': 'UTF-16LE', 'iso-8859-1': 'ISO-8859-1', 'us-ascii': 'US-ASCII' };

  function lut(alpha) {
    var t = new Int16Array(256).fill(-1), i;
    for (i = 0; i < 64; i++) t[alpha.charCodeAt(i)] = i;
    t[61] = -3;                                   /* = */
    t[32] = t[9] = t[10] = t[13] = -2;            /* space, tab, LF, CR: the only whitespace the "ignore" option removes */
    return t;
  }
  var LUT = { std: lut(STD), url: lut(URLS) }, ALPHA = { std: STD, url: URLS };

  function hex2(n) { return (n < 16 ? '0' : '') + n.toString(16).toUpperCase(); }
  function hexU(cp, w) { var s = cp.toString(16).toUpperCase(); while (s.length < (w || 4)) s = '0' + s; return 'U+' + s; }
  function cpAt(str, i) { var c = str.charCodeAt(i), d; if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) { d = str.charCodeAt(i + 1); if (d >= 0xDC00 && d <= 0xDFFF) return ((c - 0xD800) << 10) + (d - 0xDC00) + 0x10000; } return c; }
  /* a printable description of one character for messages: 'x' (U+0078), or a name for whitespace and control characters */
  function describeChar(ch) {
    var cp = cpAt(ch, 0), names = { 9: 'tab', 10: 'line feed', 13: 'carriage return', 32: 'space', 0: 'NUL', 160: 'no-break space', 0x200B: 'zero-width space', 0xFEFF: 'byte order mark' };
    if (names[cp]) return names[cp] + ' (' + hexU(cp) + ')';
    if (cp < 32 || (cp >= 127 && cp < 160)) return 'control character (' + hexU(cp) + ')';
    return '‘' + String.fromCodePoint(cp) + '’ (' + hexU(cp) + ')';
  }
  function fail(code, msg, extra) { var r = { ok: false, code: code, error: msg }; if (extra) for (var k in extra) r[k] = extra[k]; return r; }

  /* ---------------- text -> bytes ---------------- */
  function utf8Length(str) {
    var n = 0, i, c, d;
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) n += 1; else if (c < 0x800) n += 2;
      else if (c >= 0xD800 && c <= 0xDBFF) { d = i + 1 < str.length ? str.charCodeAt(i + 1) : 0; if (d >= 0xDC00 && d <= 0xDFFF) { n += 4; i++; } else return -(i + 1); }
      else if (c >= 0xDC00 && c <= 0xDFFF) return -(i + 1);
      else n += 3;
    }
    return n;
  }
  function loneMsg(str, at) { return 'The text contains an unpaired surrogate half (' + hexU(str.charCodeAt(at)) + ') at position ' + (at + 1) + ', which is not a valid Unicode character and has no UTF-8 form. Remove it or replace it with a real character.'; }
  function encodeText(str, charset) {
    var cs = (charset || 'utf-8').toLowerCase(), n, out, i, j, c, d, cp;
    str = String(str === undefined || str === null ? '' : str);
    if (cs === 'utf-8') {
      n = utf8Length(str); if (n < 0) return fail('surrogate', loneMsg(str, -n - 1), { pos: -n });
      out = new Uint8Array(n); j = 0;
      for (i = 0; i < str.length; i++) {
        c = str.charCodeAt(i);
        if (c < 0x80) out[j++] = c;
        else if (c < 0x800) { out[j++] = 0xC0 | (c >> 6); out[j++] = 0x80 | (c & 63); }
        else if (c >= 0xD800 && c <= 0xDBFF) { d = str.charCodeAt(++i); cp = ((c - 0xD800) << 10) + (d - 0xDC00) + 0x10000; out[j++] = 0xF0 | (cp >> 18); out[j++] = 0x80 | ((cp >> 12) & 63); out[j++] = 0x80 | ((cp >> 6) & 63); out[j++] = 0x80 | (cp & 63); }
        else { out[j++] = 0xE0 | (c >> 12); out[j++] = 0x80 | ((c >> 6) & 63); out[j++] = 0x80 | (c & 63); }
      }
      return { ok: true, bytes: out };
    }
    if (cs === 'utf-16le') {
      out = new Uint8Array(str.length * 2);
      for (i = 0; i < str.length; i++) {
        c = str.charCodeAt(i);
        if (c >= 0xD800 && c <= 0xDBFF) { d = i + 1 < str.length ? str.charCodeAt(i + 1) : 0; if (!(d >= 0xDC00 && d <= 0xDFFF)) return fail('surrogate', loneMsg(str, i), { pos: i + 1 }); out[2 * i] = c & 255; out[2 * i + 1] = c >> 8; i++; out[2 * i] = d & 255; out[2 * i + 1] = d >> 8; continue; }
        if (c >= 0xDC00 && c <= 0xDFFF) return fail('surrogate', loneMsg(str, i), { pos: i + 1 });
        out[2 * i] = c & 255; out[2 * i + 1] = c >> 8;
      }
      return { ok: true, bytes: out };
    }
    if (cs === 'iso-8859-1' || cs === 'us-ascii') {
      var lim = cs === 'us-ascii' ? 127 : 255;
      out = new Uint8Array(str.length);
      for (i = 0; i < str.length; i++) {
        c = str.charCodeAt(i);
        if (c > lim) { cp = cpAt(str, i); return fail('unmappable', describeChar(String.fromCodePoint(cp)) + ' at position ' + (i + 1) + ' cannot be written in ' + CSNAME[cs] + ' (it only holds code points up to ' + hexU(lim, 4) + '). Choose UTF-8 to encode any character.', { pos: i + 1 }); }
        out[i] = c;
      }
      return { ok: true, bytes: out };
    }
    return fail('charset', 'Unknown character encoding “' + cs + '”.');
  }

  /* ---------------- bytes -> text ---------------- */
  function pushCp(buf, cp) { if (cp > 0xFFFF) { cp -= 0x10000; buf.push(0xD800 + (cp >> 10), 0xDC00 + (cp & 1023)); } else buf.push(cp); }
  function flush(parts, buf) { var i; for (i = 0; i < buf.length; i += 8192) parts.push(String.fromCharCode.apply(null, buf.slice(i, i + 8192))); buf.length = 0; }
  /* strict UTF-8 (Unicode Table 3-7): rejects overlong forms, surrogates, > U+10FFFF, truncated and stray bytes. lossy: replace each maximal bad subpart with U+FFFD. */
  function utf8Decode(b, lossy) {
    var parts = [], buf = [], i = 0, n = b.length, c, need, lo, hi, cp, k, bad = 0, first = -1;
    while (i < n) {
      c = b[i];
      if (c < 0x80) { buf.push(c); i++; if (buf.length >= 65536) flush(parts, buf); continue; }
      lo = 0x80; hi = 0xBF;
      if (c >= 0xC2 && c <= 0xDF) { need = 1; cp = c & 31; }
      else if (c >= 0xE0 && c <= 0xEF) { need = 2; cp = c & 15; if (c === 0xE0) lo = 0xA0; if (c === 0xED) hi = 0x9F; }
      else if (c >= 0xF0 && c <= 0xF4) { need = 3; cp = c & 7; if (c === 0xF0) lo = 0x90; if (c === 0xF4) hi = 0x8F; }
      else { need = -1; }
      if (need > 0) {
        k = 0;
        while (k < need) { if (i + 1 + k >= n || b[i + 1 + k] < lo || b[i + 1 + k] > hi) break; cp = (cp << 6) | (b[i + 1 + k] & 63); lo = 0x80; hi = 0xBF; k++; }
        if (k === need) { pushCp(buf, cp); i += 1 + need; continue; }
        if (first < 0) first = i; bad++; if (!lossy) return { ok: false, offset: i, byte: c, bad: 1 };
        buf.push(0xFFFD); i += 1 + k; continue;
      }
      if (first < 0) first = i; bad++; if (!lossy) return { ok: false, offset: i, byte: c, bad: 1 };
      buf.push(0xFFFD); i++;
    }
    flush(parts, buf);
    return { ok: true, text: parts.join(''), bad: bad, first: first };
  }
  function decodeText(bytes, charset, opt) {
    var cs = (charset || 'utf-8').toLowerCase(), lossy = !!(opt && opt.lossy), r, parts = [], buf = [], i, n = bytes.length, c, d, bad = 0, first = -1, endHigh = false;
    if (cs === 'utf-8') {
      r = utf8Decode(bytes, lossy);
      if (!r.ok) return fail('invalid-utf8', 'The decoded bytes are not valid UTF-8: the byte 0x' + hex2(r.byte) + ' at offset ' + r.offset + ' (byte ' + (r.offset + 1) + ' of ' + n + ') cannot start or continue a character here. The data may be binary (a file or image) or text in another encoding.', { offset: r.offset, byte: r.byte });
      return { ok: true, text: r.text, replaced: r.bad, firstBad: r.first };
    }
    if (cs === 'utf-16le') {
      for (i = 0; i + 1 < n; i += 2) {
        c = b2(bytes, i);
        if (c >= 0xD800 && c <= 0xDBFF) { d = i + 3 < n ? b2(bytes, i + 2) : 0; if (d >= 0xDC00 && d <= 0xDFFF) { buf.push(c, d); i += 2; } else { endHigh = i + 3 >= n; if (!lossy) return fail('invalid-utf16', 'The decoded bytes contain an unpaired UTF-16 surrogate (0x' + hex2(bytes[i + 1]) + hex2(bytes[i]) + ') at offset ' + i + '.', { offset: i }); if (first < 0) first = i; bad++; buf.push(0xFFFD); } }
        else if (c >= 0xDC00 && c <= 0xDFFF) { if (!lossy) return fail('invalid-utf16', 'The decoded bytes contain an unpaired UTF-16 surrogate (0x' + hex2(bytes[i + 1]) + hex2(bytes[i]) + ') at offset ' + i + '.', { offset: i }); if (first < 0) first = i; bad++; buf.push(0xFFFD); }
        else buf.push(c);
        if (buf.length >= 65536) flush(parts, buf);
      }
      if (n % 2) { if (!lossy) return fail('invalid-utf16', 'UTF-16 needs an even number of bytes, but the decoded data has ' + n + '.', { offset: n - 1 }); if (!endHigh) { if (first < 0) first = n - 1; bad++; buf.push(0xFFFD); } }
      flush(parts, buf); return { ok: true, text: parts.join(''), replaced: bad, firstBad: first };
    }
    if (cs === 'iso-8859-1' || cs === 'us-ascii') {
      for (i = 0; i < n; i++) {
        c = bytes[i];
        if (cs === 'us-ascii' && c > 127) { if (!lossy) return fail('invalid-ascii', 'The byte 0x' + hex2(c) + ' at offset ' + i + ' is outside US-ASCII (0x00 to 0x7F). Try UTF-8 or ISO-8859-1.', { offset: i, byte: c }); if (first < 0) first = i; bad++; c = 0xFFFD; }
        buf.push(c); if (buf.length >= 65536) flush(parts, buf);
      }
      flush(parts, buf); return { ok: true, text: parts.join(''), replaced: bad, firstBad: first };
    }
    return fail('charset', 'Unknown character encoding “' + cs + '”.');
  }
  function b2(b, i) { return b[i] | (b[i + 1] << 8); }

  /* ---------------- bytes -> Base64 ---------------- */
  function encodedLength(n, o) {
    var pad = !o || o.pad !== false, full = Math.floor(n / 3), rem = n % 3, L = full * 4 + (rem ? (pad ? 4 : rem + 1) : 0), w = o && o.wrap;
    if (w && L > 0) L += Math.floor((L - 1) / w);     /* one line break between lines (LF), none at the end */
    return L;
  }
  function encodeBytes(bytes, o) {
    o = o || {}; var A = ALPHA[o.variant === 'url' ? 'url' : 'std'], pad = o.pad !== false, n = bytes.length, parts = [], i = 0, j, a, b, c, s, wrap = o.wrap | 0, line, out;
    while (i < n) {
      j = Math.min(n, i + 49152);                       /* 49152 = 3 x 16384, so every chunk but the last ends on a 3-byte boundary */
      s = [];
      for (; i + 3 <= j; i += 3) { a = bytes[i]; b = bytes[i + 1]; c = bytes[i + 2]; s.push(A.charAt(a >> 2) + A.charAt(((a & 3) << 4) | (b >> 4)) + A.charAt(((b & 15) << 2) | (c >> 6)) + A.charAt(c & 63)); }
      if (i < j) {
        a = bytes[i]; if (j - i === 1) { s.push(A.charAt(a >> 2) + A.charAt((a & 3) << 4) + (pad ? '==' : '')); } else { b = bytes[i + 1]; s.push(A.charAt(a >> 2) + A.charAt(((a & 3) << 4) | (b >> 4)) + A.charAt((b & 15) << 2) + (pad ? '=' : '')); }
        i = j;
      }
      parts.push(s.join(''));
    }
    out = parts.join('');
    if (wrap > 0 && out.length > wrap) { line = []; for (i = 0; i < out.length; i += wrap) line.push(out.slice(i, i + wrap)); out = line.join('\n'); }
    return out;
  }

  /* ---------------- Base64 -> bytes ---------------- */
  function otherAlphabetHint(ch, variant) {
    if (variant === 'std' && (ch === '-' || ch === '_')) return ' This is a Base64URL character (standard Base64 uses + and / instead). Use the Base64URL mode (Mode 02), or replace - with + and _ with /.';
    if (variant === 'url' && (ch === '+' || ch === '/')) return ' This is a standard Base64 character (Base64URL uses - and _ instead). Use the Base64 text mode (Mode 01), or replace + with - and / with _.';
    return '';
  }
  function decodeBytes(text, o) {
    o = o || {};
    var variant = o.variant === 'url' ? 'url' : 'std', T = LUT[variant], ws = o.whitespace === 'ignore', padOpt = o.padding === 'optional' || o.padding === 'forbidden', noPad = o.padding === 'forbidden', canon = o.canonical !== 'ignore';
    var s = String(text === undefined || text === null ? '' : text), n = s.length, i, c, v, body = 0, pads = 0, firstPad = -1, wsCount = 0, acc = 0, bits = 0, o8 = 0, out, last = 0, ch, r, need, notes = [], lastIdx = -1;
    out = new Uint8Array(Math.floor(n * 3 / 4) + 3);
    for (i = 0; i < n; i++) {
      c = s.charCodeAt(i); v = c < 256 ? T[c] : -1;
      if (v >= 0) {
        if (pads) return fail('padding-position', 'A Base64 character ' + describeChar(s.charAt(i)) + ' follows the padding at position ' + (firstPad + 1) + '. The = sign may only appear at the very end of the data.', { pos: i + 1, ch: s.charAt(i) });
        acc = (acc << 6) | v; bits += 6; body++; last = v; lastIdx = i;
        if (bits >= 8) { bits -= 8; out[o8++] = (acc >> bits) & 255; acc &= (1 << bits) - 1; }
      } else if (v === -3) { if (!pads) firstPad = i; pads++; }
      else if (v === -2) {
        if (!ws) return fail('whitespace', 'Position ' + (i + 1) + ' is a ' + describeChar(s.charAt(i)) + '. Strict RFC 4648 decoding does not allow whitespace or line breaks. Choose the Compatibility profile to ignore spaces, tabs and line breaks (the page will report that it did so).', { pos: i + 1, ch: s.charAt(i) });
        wsCount++;
      } else {
        ch = c >= 0xD800 && c <= 0xDBFF && i + 1 < n ? s.slice(i, i + 2) : s.charAt(i);
        return fail('invalid-char', 'Position ' + (i + 1) + ' holds ' + describeChar(ch) + ', which is not in the ' + (variant === 'url' ? 'Base64URL' : 'standard Base64') + ' alphabet (A–Z, a–z, 0–9, ' + (variant === 'url' ? '- and _' : '+ and /') + ', and = for padding).' + otherAlphabetHint(s.charAt(i), variant), { pos: i + 1, ch: ch });
      }
    }
    r = body % 4;
    if (r === 1) return fail('length', 'The data has ' + body + ' Base64 character' + (body === 1 ? '' : 's') + ', and ' + body + ' modulo 4 is 1. A single leftover character carries only 6 bits, which is not enough for a byte, so the data is truncated or damaged.', { pos: lastIdx + 1 });
    need = r === 0 ? 0 : 4 - r;
    if (pads && o.padding === 'forbidden') return fail('padding-forbidden', 'The data ends with ' + pads + ' \u201c=\u201d padding character' + (pads === 1 ? '' : 's') + ' at position ' + (firstPad + 1) + ', but this setting does not allow padding (unpadded Base64URL, as in JSON Web Tokens). Remove the = signs or allow padding.', { pos: firstPad + 1 });
    if (pads) {
      if (pads !== need) return fail('padding-count', (r === 0 ? 'The data length is already a multiple of 4, so no = padding is allowed, but ' + pads + ' were found' : 'This length needs ' + need + ' padding character' + (need === 1 ? '' : 's') + ' (=), but ' + pads + (pads === 1 ? ' was' : ' were') + ' found') + ' at position ' + (firstPad + 1) + (r === 0 ? '.' : '. Fix the padding or the data.'), { pos: firstPad + 1 });
    } else if (need > 0) {
      if (!padOpt) return fail('padding-missing', 'The data has ' + body + ' characters; standard padded Base64 needs a multiple of 4, so ' + need + ' “=” padding character' + (need === 1 ? ' is' : 's are') + ' missing at the end. Choose the Compatibility profile to accept missing padding (the page will report it).', { pos: n + 1, need: need });
      notes.push('Padding was missing: ' + need + ' “=” assumed.');
    }
    var nonCanon = false;
    if (r === 2 && (last & 15)) nonCanon = true; if (r === 3 && (last & 3)) nonCanon = true;
    if (nonCanon && canon) return fail('trailing-bits', 'The last character ' + describeChar(s.charAt(lastIdx)) + ' at position ' + (lastIdx + 1) + ' has non-zero unused bits. A canonical encoder always writes zero there (RFC 4648 section 3.5), so this value was not produced by a standard encoder and more than one string decodes to the same bytes. Choose the Compatibility profile to accept it.', { pos: lastIdx + 1, ch: s.charAt(lastIdx) });
    if (wsCount) notes.push(wsCount + ' whitespace character' + (wsCount === 1 ? '' : 's') + ' (spaces, tabs or line breaks) ignored.');
    var bytes = out.subarray(0, o8);
    var res = { ok: true, bytes: bytes, notes: notes, body: body, pads: pads, need: need, whitespace: wsCount, nonCanonical: nonCanon, variant: variant };
    if (nonCanon) { res.canonical = encodeBytes(bytes, { variant: variant, pad: pads > 0 || o.padding !== 'optional' }); notes.push('The last character has non-zero unused bits (not canonical). Re-encoding the decoded bytes gives ' + (res.canonical.length > 40 ? res.canonical.slice(0, 18) + '…' + res.canonical.slice(-18) : res.canonical) + '.'); }
    return res;
  }

  /* ---------------- helpers for the pages ---------------- */
  /* hexadecimal text -> bytes. Accepts pairs separated by spaces, commas, colons or dashes, an optional 0x before each pair, or one unbroken string. Anything else is refused with its position. */
  function parseHex(text) {
    var s = String(text === undefined || text === null ? '' : text), digits = [], i, c, k, out;
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i);
      if (/[0-9A-Fa-f]/.test(c)) { digits.push(c); continue; }
      if (/[\s,:\-]/.test(c)) continue;
      if ((c === 'x' || c === 'X') && i > 0 && s.charAt(i - 1) === '0' && digits.length && digits[digits.length - 1] === '0' && (digits.length % 2) === 1) { digits.pop(); continue; }
      return fail('hex-char', 'Position ' + (i + 1) + ' holds ' + describeChar(c) + ', which is not a hexadecimal digit (0\u20139, A\u2013F). Separate bytes with spaces, commas or colons.', { pos: i + 1, ch: c });
    }
    if (digits.length % 2) return fail('hex-odd', 'Hexadecimal bytes come in pairs of digits, but ' + digits.length + ' digits were found. Add a leading 0 to the single digit.', { digits: digits.length });
    out = new Uint8Array(digits.length / 2);
    for (k = 0; k < out.length; k++) out[k] = parseInt(digits[2 * k] + digits[2 * k + 1], 16);
    return { ok: true, bytes: out };
  }

  function hex(bytes, max) { var n = Math.min(bytes.length, max === undefined ? bytes.length : max), a = new Array(n), i; for (i = 0; i < n; i++) a[i] = hex2(bytes[i]); return a.join(' ') + (n < bytes.length ? ' …' : ''); }
  function bin8(n) { var s = n.toString(2); while (s.length < 8) s = '0' + s; return s; }
  /* the 3-byte -> 4-character working for the first `count` groups */
  function groups(bytes, o, count) {
    o = o || {}; var A = ALPHA[o.variant === 'url' ? 'url' : 'std'], pad = o.pad !== false, g = [], i, k, chunk, bits, six, idx, chars, take, n = bytes.length, cnt = count || 4;
    for (i = 0; i < n && g.length < cnt; i += 3) {
      chunk = Array.prototype.slice.call(bytes, i, i + 3); take = chunk.length;
      bits = chunk.map(bin8).join(''); while (bits.length % 6) bits += '0';
      six = []; for (k = 0; k < bits.length; k += 6) six.push(bits.slice(k, k + 6));
      idx = six.map(function (x) { return parseInt(x, 2); }); chars = idx.map(function (x) { return A.charAt(x); }).join('') + (pad ? new Array(4 - six.length + 1).join('=') : '');
      g.push({ bytes: chunk, hex: chunk.map(hex2).join(' '), bits: chunk.map(bin8).join(' '), six: six, idx: idx, chars: chars, padCount: 4 - six.length, padded: bits.length - take * 8 });
    }
    return g;
  }
  /* file signatures ("magic numbers"). Base64 itself carries no type marker, so this only looks at the decoded bytes. [name, mime, signature bytes at offset 0, extension] */
  var SIGS = [['PNG image', 'image/png', [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A], 'png'], ['JPEG image', 'image/jpeg', [0xFF, 0xD8, 0xFF], 'jpg'], ['GIF image', 'image/gif', [0x47, 0x49, 0x46, 0x38], 'gif'], ['PDF document', 'application/pdf', [0x25, 0x50, 0x44, 0x46, 0x2D], 'pdf'],
    ['ZIP archive (also DOCX, XLSX, JAR)', 'application/zip', [0x50, 0x4B, 0x03, 0x04], 'zip'], ['GZIP data', 'application/gzip', [0x1F, 0x8B], 'gz'], ['BMP image', 'image/bmp', [0x42, 0x4D], 'bmp'], ['WebP image', 'image/webp', null, 'webp'],
    ['RAR archive', 'application/vnd.rar', [0x52, 0x61, 0x72, 0x21], 'rar'], ['7-Zip archive', 'application/x-7z-compressed', [0x37, 0x7A, 0xBC, 0xAF, 0x27, 0x1C], '7z'], ['ELF executable', 'application/x-elf', [0x7F, 0x45, 0x4C, 0x46], 'elf'],
    ['Windows executable', 'application/vnd.microsoft.portable-executable', [0x4D, 0x5A], 'exe'],
    ['TIFF image', 'image/tiff', [0x49, 0x49, 0x2A, 0x00], 'tif'], ['TIFF image', 'image/tiff', [0x4D, 0x4D, 0x00, 0x2A], 'tif'], ['ICO icon', 'image/x-icon', [0x00, 0x00, 0x01, 0x00], 'ico'], ['MP3 audio', 'audio/mpeg', [0x49, 0x44, 0x33], 'mp3'], ['OGG media', 'audio/ogg', [0x4F, 0x67, 0x67, 0x53], 'ogg'],
    ['WOFF font', 'font/woff', [0x77, 0x4F, 0x46, 0x46], 'woff'], ['WOFF2 font', 'font/woff2', [0x77, 0x4F, 0x46, 0x32], 'woff2'], ['Legacy Office document (OLE2)', 'application/x-ole-storage', [0xD0, 0xCF, 0x11, 0xE0, 0xA1, 0xB1, 0x1A, 0xE1], 'doc'], ['SQLite database', 'application/vnd.sqlite3', [0x53, 0x51, 0x4C, 0x69, 0x74, 0x65, 0x20, 0x66, 0x6F, 0x72, 0x6D, 0x61, 0x74, 0x20, 0x33, 0x00], 'sqlite'],
    ['RTF document', 'application/rtf', [0x7B, 0x5C, 0x72, 0x74, 0x66], 'rtf'], ['PostScript document', 'application/postscript', [0x25, 0x21, 0x50, 0x53], 'ps'], ['XZ data', 'application/x-xz', [0xFD, 0x37, 0x7A, 0x58, 0x5A, 0x00], 'xz'], ['BZip2 data', 'application/x-bzip2', [0x42, 0x5A, 0x68], 'bz2']];
  function at(b, off, s) { var j; if (b.length < off + s.length) return false; for (j = 0; j < s.length; j++) if (b[off + j] !== s.charCodeAt(j)) return false; return true; }
  function sniff(b) {
    var i, j, s, ok;
    if (at(b, 0, 'RIFF') && at(b, 8, 'WEBP')) return { name: 'WebP image', mime: 'image/webp', ext: 'webp' };
    if (at(b, 0, 'RIFF') && at(b, 8, 'WAVE')) return { name: 'WAV audio', mime: 'audio/wav', ext: 'wav' };
    if (at(b, 4, 'ftyp')) return { name: 'MP4 / MOV media', mime: 'video/mp4', ext: 'mp4' };
    for (i = 0; i < SIGS.length; i++) { s = SIGS[i][2]; if (!s || b.length < s.length) continue; ok = true; for (j = 0; j < s.length; j++) if (b[j] !== s[j]) { ok = false; break; } if (ok) return { name: SIGS[i][0], mime: SIGS[i][1], ext: SIGS[i][3] }; }
    return null;
  }
  /* look for member names inside a ZIP container to tell DOCX, XLSX, PPTX, ODT and JAR apart (names sit in the local headers at the start and the central directory at the end) */
  function zipKind(b) {
    var head = binSlice(b, 0, Math.min(b.length, 65536)), tail = b.length > 65536 ? binSlice(b, Math.max(0, b.length - 65536), b.length) : '', t = head + '\u0001' + tail;
    if (/word\//.test(t) && /\[Content_Types\]\.xml/.test(t)) return { name: 'Word document (DOCX)', mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', ext: 'docx' };
    if (/xl\//.test(t) && /\[Content_Types\]\.xml/.test(t)) return { name: 'Excel workbook (XLSX)', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ext: 'xlsx' };
    if (/ppt\//.test(t) && /\[Content_Types\]\.xml/.test(t)) return { name: 'PowerPoint presentation (PPTX)', mime: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', ext: 'pptx' };
    if (/mimetypeapplication\/vnd\.oasis\.opendocument\.text/.test(t)) return { name: 'OpenDocument text (ODT)', mime: 'application/vnd.oasis.opendocument.text', ext: 'odt' };
    if (/mimetypeapplication\/vnd\.oasis\.opendocument\.spreadsheet/.test(t)) return { name: 'OpenDocument spreadsheet (ODS)', mime: 'application/vnd.oasis.opendocument.spreadsheet', ext: 'ods' };
    if (/META-INF\/MANIFEST\.MF/.test(t)) return { name: 'Java archive (JAR)', mime: 'application/java-archive', ext: 'jar' };
    return { name: 'ZIP archive', mime: 'application/zip', ext: 'zip' };
  }
  function binSlice(b, from, to) { var p = [], i; for (i = from; i < to; i += 8192) p.push(String.fromCharCode.apply(null, Array.prototype.slice.call(b, i, Math.min(to, i + 8192)))); return p.join(''); }
  /* what are these bytes? signature first, then a text check. Returns {kind:'binary'|'text'|'empty', name, mime, ext, by} */
  function detect(b) {
    var s = sniff(b), n = b.length, cut, r, txt, t, isText, k;
    if (n === 0) return { kind: 'empty', name: 'No data', mime: 'application/octet-stream', ext: '', by: 'length' };
    if (s) { if (s.ext === 'zip') s = zipKind(b); return { kind: 'binary', name: s.name, mime: s.mime, ext: s.ext, by: 'signature' }; }
    cut = Math.min(n, 65536); isText = true;
    for (k = 0; k < cut; k++) if (b[k] === 0) { isText = false; break; }
    if (isText) { r = utf8Decode(b.subarray(0, cut), true); isText = r.bad === 0 || (n > cut && r.bad === 1 && r.first >= cut - 3); txt = r.text; }
    if (!isText) return { kind: 'binary', name: 'Unknown binary data', mime: 'application/octet-stream', ext: 'bin', by: 'none' };
    t = txt.replace(/^﻿/, '').replace(/^\s+/, '');
    if (/^<svg[\s>]/i.test(t) || (/^<\?xml/i.test(t) && /<svg[\s>]/i.test(t.slice(0, 2000)))) return { kind: 'text', name: 'SVG image (active content: do not open from unknown sources)', mime: 'image/svg+xml', ext: 'svg', by: 'content' };
    if (/^<!doctype html|^<html[\s>]/i.test(t)) return { kind: 'text', name: 'HTML document (active content: do not open from unknown sources)', mime: 'text/html', ext: 'html', by: 'content' };
    if (/^<\?xml/i.test(t)) return { kind: 'text', name: 'XML document', mime: 'application/xml', ext: 'xml', by: 'content' };
    if (/^[\[{]/.test(t) && n <= 5000000) { try { JSON.parse(decodeText(b, 'utf-8').text); return { kind: 'text', name: 'JSON data', mime: 'application/json', ext: 'json', by: 'content' }; } catch (e) { } }
    return { kind: 'text', name: 'Plain text (UTF-8)', mime: 'text/plain', ext: 'txt', by: 'content' };
  }
  /* extension <-> MIME for the common file types (used to compare what a name or a browser claims with what the bytes are) */
  var MIMES = [['png', 'image/png'], ['jpg', 'image/jpeg'], ['jpeg', 'image/jpeg'], ['gif', 'image/gif'], ['webp', 'image/webp'], ['bmp', 'image/bmp'], ['svg', 'image/svg+xml'], ['ico', 'image/x-icon'], ['tif', 'image/tiff'], ['tiff', 'image/tiff'], ['pdf', 'application/pdf'], ['zip', 'application/zip'], ['gz', 'application/gzip'], ['rar', 'application/vnd.rar'], ['7z', 'application/x-7z-compressed'],
    ['txt', 'text/plain'], ['csv', 'text/csv'], ['xml', 'application/xml'], ['json', 'application/json'], ['html', 'text/html'], ['htm', 'text/html'], ['css', 'text/css'], ['js', 'text/javascript'], ['md', 'text/markdown'], ['rtf', 'application/rtf'], ['mp3', 'audio/mpeg'], ['wav', 'audio/wav'], ['ogg', 'audio/ogg'], ['mp4', 'video/mp4'], ['woff', 'font/woff'], ['woff2', 'font/woff2'], ['ttf', 'font/ttf'], ['otf', 'font/otf'],
    ['doc', 'application/msword'], ['docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'], ['xls', 'application/vnd.ms-excel'], ['xlsx', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'], ['pptx', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'], ['odt', 'application/vnd.oasis.opendocument.text'], ['ods', 'application/vnd.oasis.opendocument.spreadsheet'], ['jar', 'application/java-archive'], ['exe', 'application/vnd.microsoft.portable-executable'], ['bin', 'application/octet-stream'], ['sqlite', 'application/vnd.sqlite3'], ['xz', 'application/x-xz'], ['bz2', 'application/x-bzip2'], ['ps', 'application/postscript'], ['elf', 'application/x-elf']];
  function mimeForExt(ext) { var e = String(ext || '').toLowerCase().replace(/^\./, ''), i; for (i = 0; i < MIMES.length; i++) if (MIMES[i][0] === e) return MIMES[i][1]; return null; }
  function sameType(e1, e2) { var a = String(e1 || '').toLowerCase(), b = String(e2 || '').toLowerCase(), m1 = mimeForExt(a), m2 = mimeForExt(b); return a === b || (m1 !== null && m1 === m2); }
  var ACTIVE = { exe: 1, bat: 1, cmd: 1, com: 1, msi: 1, scr: 1, ps1: 1, vbs: 1, js: 1, jse: 1, wsf: 1, jar: 1, sh: 1, app: 1, dll: 1, lnk: 1, hta: 1, html: 1, htm: 1, svg: 1, xhtml: 1, elf: 1, apk: 1, dmg: 1, iso: 1 };
  /* a safe file name for a download: no path parts, no reserved characters, no control or direction-changing characters, no leading or trailing dots or spaces, no Windows device names, at most 120 characters */
  function sanitizeFilename(name, fallback) {
    var raw = String(name === undefined || name === null ? '' : name), s = raw, m, ext = '', base, RES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;
    s = s.replace(/[\u0000-\u001f\u007f-\u009f]/g, '').replace(/[​-‏‪-‮⁠-⁩﻿]/g, '').replace(/[\\\/:*?"<>|]/g, '_').replace(/^[\s.]+/, '').replace(/[\s.]+$/, '');
    if (s.length > 120) { m = /\.[A-Za-z0-9]{1,10}$/.exec(s); ext = m ? m[0] : ''; s = s.slice(0, 120 - ext.length).replace(/[\s.]+$/, '') + ext; }
    base = s.split('.')[0]; if (RES.test(base.replace(/\s+$/, ''))) s = '_' + s;
    if (!s) s = fallback || 'file';
    return { name: s, changed: s !== raw };
  }
  function cleanExt(ext) { return String(ext === undefined || ext === null ? '' : ext).replace(/^\.+/, '').replace(/[^A-Za-z0-9]/g, '').toLowerCase().slice(0, 10); }
  function validMime(m) { return /^[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]*\/[A-Za-z0-9][A-Za-z0-9!#$&^_.+-]*$/.test(String(m)) && String(m).length <= 127; }
  function humanSize(n) { var u = ['bytes', 'KB', 'MB', 'GB'], i = 0, v = n; if (n < 1000) return n + ' byte' + (n === 1 ? '' : 's'); while (v >= 1000 && i < 3) { v /= 1000; i++; } return (Math.round(v * 100) / 100) + ' ' + u[i]; }
  function countCp(str) { var n = 0, i; for (i = 0; i < str.length; i++) { n++; var c = str.charCodeAt(i); if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) { var d = str.charCodeAt(i + 1); if (d >= 0xDC00 && d <= 0xDFFF) i++; } } return n; }

  var api = {
    STD: STD, URLS: URLS, CHARSETS: CHARSETS, CSNAME: CSNAME, SIGS: SIGS,
    MAX_TEXT_CHARS: 4000000, MAX_B64_CHARS: 6000000,
    encodeText: encodeText, decodeText: decodeText, encodeBytes: encodeBytes, decodeBytes: decodeBytes, encodedLength: encodedLength,
    hex: hex, parseHex: parseHex, hex2: hex2, bin8: bin8, groups: groups, sniff: sniff, detect: detect, mimeForExt: mimeForExt, sameType: sameType, ACTIVE: ACTIVE, MIMES: MIMES, sanitizeFilename: sanitizeFilename, cleanExt: cleanExt, validMime: validMime, humanSize: humanSize, MAX_FILE_BYTES: 50 * 1024 * 1024, describeChar: describeChar, countCp: countCp, utf8Length: utf8Length
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.B64 = api;
})(typeof window !== 'undefined' ? window : this);
