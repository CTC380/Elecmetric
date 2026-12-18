/* Elecmetric Base64 toolkit: size engine (Mode 06). Global B64SZ in the browser, module.exports in Node. Exact BigInt arithmetic, so sizes of any magnitude stay exact. No network, nothing stored.
   chars(N, pad)                         encoded length: padded 4*ceil(N/3), unpadded ceil(4N/3)
   padChars(N)                           number of "=" a padded encoding of N bytes ends with (0, 2 or 1)
   total(N, o)                           full size of the text: Base64 + line breaks + wrapper (Data URL, PEM, JSON string)
   decodeRange(L, pad)                   original size from a Base64 length (exact when unpadded or when the number of "=" is known)
   fromText(text)                        counts characters in pasted Base64 and gives the exact original size
   parseSize(text, unit)                 "1.5", "MiB" -> exact bytes (rounded up to whole bytes, reported)
   urlQuery(dataChars, pads)             size of standard Base64 when percent-encoded for a URL query (expected for random data, and worst case)
   human(n), fmt(n), pctExpansion(N, L)  display helpers */
(function (root) {
  var UNITS = { B: 1n, KB: 1000n, MB: 1000000n, GB: 1000000000n, TB: 1000000000000n, KiB: 1024n, MiB: 1048576n, GiB: 1073741824n, TiB: 1099511627776n };
  var MAXN = 10n ** 21n;
  function big(x) { return typeof x === 'bigint' ? x : BigInt(x); }
  function ceilDiv(a, b) { return (a + b - 1n) / b; }
  function chars(N, pad) { N = big(N); return pad ? 4n * ceilDiv(N, 3n) : ceilDiv(4n * N, 3n); }
  function padChars(N) { var r = big(N) % 3n; return r === 0n ? 0n : r === 1n ? 2n : 1n; }
  function lineCount(L, width) { return L === 0n ? 0n : ceilDiv(L, big(width)); }
  function wrapBytes(L, width, eol, trailing) { var w = big(width || 0), lines, breaks; if (w <= 0n || L === 0n) return { lines: L === 0n ? 0n : 1n, breaks: 0n, bytes: 0n }; lines = lineCount(L, w); breaks = lines - 1n + (trailing ? 1n : 0n); return { lines: lines, breaks: breaks, bytes: breaks * big(eol) }; }
  /* o: {pad:true, wrap:0|n, eol:1|2, trailing:false, form:'bare'|'dataurl'|'pem'|'json', mime:'application/octet-stream', label:'CERTIFICATE'} */
  function total(N, o) {
    o = o || {}; N = big(N); var pad = o.pad !== false, form = o.form || 'bare', data = chars(N, pad), wrap = o.wrap || 0, eol = o.eol || 1, trailing = !!o.trailing, prefix = 0n, suffix = 0n, w, pemHead = 0n, pemFoot = 0n, label = o.label === undefined ? 'CERTIFICATE' : String(o.label);
    if (form === 'pem') { wrap = 64; }
    w = wrapBytes(data, wrap, eol, form === 'pem' ? false : trailing);
    if (form === 'dataurl') prefix = BigInt(('data:' + (o.mime || 'application/octet-stream') + ';base64,').length);
    else if (form === 'json') { prefix = 1n; suffix = 1n; }
    else if (form === 'pem') { pemHead = BigInt(('-----BEGIN ' + label + '-----').length) + BigInt(eol); pemFoot = (data > 0n ? BigInt(eol) : 0n) + BigInt(('-----END ' + label + '-----').length) + (trailing ? BigInt(eol) : 0n); if (data > 0n) { w = wrapBytes(data, 64, eol, false); } }
    var tot = data + w.bytes + prefix + suffix + pemHead + pemFoot;
    return { data: data, pad: padChars(N), padded: pad, lines: w.lines, breaks: w.breaks, breakBytes: w.bytes, prefix: prefix + pemHead, suffix: suffix + pemFoot, total: tot, extra: tot - N };
  }
  function decodeRange(L, pad) {
    L = big(L);
    if (pad) { if (L % 4n !== 0n) return { ok: false, error: 'A padded Base64 length must be a multiple of 4; ' + fmt(L) + ' is not.' }; var m = L / 4n * 3n; return { ok: true, min: L === 0n ? 0n : m - 2n, max: m, exact: L === 0n ? 0n : null, cases: L === 0n ? [] : [[m, 0], [m - 1n, 1], [m - 2n, 2]] }; }
    if (L % 4n === 1n) return { ok: false, error: 'An unpadded Base64 text cannot have a length of 1 more than a multiple of 4 (' + fmt(L) + '): a single leftover character holds only 6 bits, less than one byte.' };
    var n = L * 6n / 8n; return { ok: true, min: n, max: n, exact: n, cases: [] };
  }
  function fromText(text) {
    var s = String(text), i, c, L = 0n, pads = 0, bad = null, std = false, url = false, ws = 0, mid = null, after = false;
    for (i = 0; i < s.length; i++) {
      c = s.charAt(i);
      if (c === ' ' || c === '\t' || c === '\r' || c === '\n') { ws++; continue; }
      if (c === '=') { pads++; after = true; continue; }
      if (after) { if (mid === null) mid = i + 1; }
      if (/[A-Za-z0-9]/.test(c)) { L++; continue; }
      if (c === '+' || c === '/') { std = true; L++; continue; }
      if (c === '-' || c === '_') { url = true; L++; continue; }
      if (bad === null) bad = { pos: i + 1, ch: c };
    }
    var r = { chars: L, pads: pads, whitespace: ws, std: std, url: url, ok: true };
    if (bad) { r.ok = false; r.error = 'The character “' + (bad.ch === '\u0000' ? 'NUL' : bad.ch) + '” at position ' + bad.pos + ' is not part of Base64. Mode 07 (Base64 Validator) explains such errors in detail.'; return r; }
    if (mid !== null) { r.ok = false; r.error = 'A “=” padding character appears before the end of the text (position ' + mid + ' follows one). Padding can only be at the end.'; return r; }
    if (pads > 2) { r.ok = false; r.error = 'There are ' + pads + ' “=” characters. Base64 padding has at most 2.'; return r; }
    var rem = Number(L % 4n);
    if (rem === 1) { r.ok = false; r.error = 'The text has ' + fmt(L) + ' Base64 characters, which is 1 more than a multiple of 4. No Base64 text can have that length.'; return r; }
    if (pads) { var want = rem === 2 ? 2 : rem === 3 ? 1 : 0; if (pads !== want) { r.ok = false; r.error = 'With ' + fmt(L) + ' characters before the padding, the text should end in ' + (want || 'no') + ' “=” but has ' + pads + '.'; return r; } }
    r.padded = pads > 0; r.unpadded = !pads && rem !== 0; r.bytes = L * 6n / 8n; r.total = L + BigInt(pads); return r;
  }
  function parseSize(text, unit) {
    var t = String(text).replace(/[\s,_ ]/g, ''), m = /^(\d{1,24})(?:\.(\d{1,12}))?$/.exec(t), f = UNITS[unit || 'B'], ip, fp, num, den, bytes, rounded = false;
    if (!f) return { ok: false, error: 'Unknown unit.' };
    if (t === '') return { ok: false, empty: true, error: 'Enter a size.' };
    if (!m) return { ok: false, error: 'Enter the size as a plain number such as 1500, 2.5 or 1,048,576 (digits, an optional decimal point, commas allowed).' };
    ip = BigInt(m[1]); fp = m[2] || ''; den = 10n ** BigInt(fp.length); num = ip * den + (fp ? BigInt(fp) : 0n); bytes = num * f / den; if (num * f % den !== 0n) { bytes += 1n; rounded = true; }
    if (bytes > MAXN) return { ok: false, error: 'That is larger than 1 zettabyte (10^21 bytes). Enter a smaller size.' };
    return { ok: true, bytes: bytes, rounded: rounded };
  }
  function urlQuery(dataChars, pads) {
    dataChars = big(dataChars); pads = big(pads);
    var expectExtra = dataChars / 16n + (dataChars % 16n ? 1n : 0n) + 2n * pads, worstExtra = 2n * dataChars + 2n * pads;
    return { expected: dataChars + pads + expectExtra, worst: dataChars + pads + worstExtra };
  }
  function fmt(n) { return String(big(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function pctExpansion(N, L) { N = big(N); L = big(L); if (N === 0n) return null; var neg = L < N, d = neg ? N - L : L - N, sc = d * 10000n / N, r = d * 10000n % N; if (r * 2n >= N) sc += 1n; var s = (sc / 100n).toString() + '.' + (sc % 100n).toString().padStart(2, '0'); return (neg ? '-' : '+') + fmt(s.split('.')[0]) + '.' + s.split('.')[1]; }
  function human(n, binary) {
    n = big(n); var base = binary ? 1024n : 1000n, names = binary ? ['bytes', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB'] : ['bytes', 'KB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB'], i = 0, d = 1n;
    while (i < names.length - 1 && n >= d * base) { d *= base; i++; }
    if (i === 0) return fmt(n) + ' bytes';
    var sc = n * 100n / d, rem = n * 100n % d; if (rem * 2n >= d) sc += 1n;
    return fmt(sc / 100n) + '.' + (sc % 100n).toString().padStart(2, '0') + ' ' + names[i];
  }
  var api = { UNITS: UNITS, MAXN: MAXN, chars: chars, padChars: padChars, total: total, decodeRange: decodeRange, fromText: fromText, parseSize: parseSize, urlQuery: urlQuery, fmt: fmt, human: human, pctExpansion: pctExpansion, ceilDiv: ceilDiv };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.B64SZ = api;
})(typeof window !== 'undefined' ? window : this);
