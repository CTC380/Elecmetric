/* Tests for tools/b64_image_engine.js (Mode 04 / 05). Expected values come from Pillow (tests/gen_b64_image_vectors.py), Node's Buffer, zlib and decodeURIComponent. Run: node tests/b64_image_test.js */
const fs = require('fs'), path = require('path'), zlib = require('zlib'), I = require('../tools/b64_image_engine.js'), B = require('../tools/base64_engine.js');
let n = 0, fail = 0; const ok = (c, m) => { n++; if (!c) { fail++; if (fail < 40) console.log('FAIL ' + m); } }, eq = (a, b, m) => ok(JSON.stringify(a) === JSON.stringify(b), m + ': got ' + JSON.stringify(a) + ', expected ' + JSON.stringify(b));
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'b64_image_vectors.json'), 'utf8'));
const det = (r, k) => { const d = r.detail.find((x) => x[0] === k); return d ? d[1] : null; };
// --- CRC32
eq(I.crc32(Buffer.from('123456789'), 0, 9), 0xCBF43926, 'crc32 check value'); eq(I.crc32(Buffer.alloc(0), 0, 0), 0, 'crc32 empty');
const rb = Buffer.from(Array.from({ length: 5000 }, (_, i) => (i * 31 + 7) & 255)); if (zlib.crc32) eq(I.crc32(rb, 100, 4000), zlib.crc32(rb.subarray(100, 4000)), 'crc32 vs zlib');
// --- vectors
for (const v of V) {
  const bytes = new Uint8Array(Buffer.from(v.b64, 'base64')), r = I.imageInfo(bytes), e = v.expect, nm = v.name;
  eq(r.format, e.format, nm + ' format');
  if (e.format === null) { ok(r.ok === false && r.problems.length === 1 && r.mime === null && r.width === null, nm + ' not an image reported once'); continue; }
  ok(r.ok, nm + ' ok'); eq(r.problems, [], nm + ' no problems'); eq([r.width, r.height], [e.width, e.height], nm + ' size');
  if ('alpha' in e) eq(r.alpha, e.alpha, nm + ' alpha'); if ('frames' in e) eq(r.frames, e.frames, nm + ' frames'); if ('animated' in e) eq(r.animated, e.animated, nm + ' animated');
  if ('progressive' in e) eq(det(r, 'Encoding'), e.progressive ? 'Progressive' : 'Baseline', nm + ' encoding'); if ('orientation' in e) eq(r.orientation, e.orientation, nm + ' orientation');
  if ('exif' in e) eq(r.exif, e.exif, nm + ' exif'); if ('gps' in e) eq(r.gps, e.gps, nm + ' gps'); if ('bpp' in e) eq(det(r, 'Bits per pixel'), String(e.bpp), nm + ' bpp');
  if (e.format === 'SVG') { eq(r.svg.risky, e.risky, nm + ' risky'); eq(r.svg.flags.length > 0, e.risky, nm + ' flags'); }
  eq(r.mime, { PNG: 'image/png', JPEG: 'image/jpeg', GIF: 'image/gif', WebP: 'image/webp', BMP: 'image/bmp', SVG: 'image/svg+xml' }[e.format], nm + ' mime');
  // truncation fuzz: never throws; a raster cut short is always reported
  if (e.format !== 'SVG') {
    const step = Math.max(1, Math.floor(bytes.length / 400)); let cuts = 0;
    for (let k = 0; k < bytes.length; k += step) { cuts++; let t; try { t = I.imageInfo(bytes.subarray(0, k)); } catch (x) { ok(false, nm + ' threw at cut ' + k + ': ' + x.message); continue; } ok(t.problems.length > 0, nm + ' cut at ' + k + ' of ' + bytes.length + ' reports a problem'); }
    ok(cuts > 0, nm + ' fuzzed');
    // a corrupt byte anywhere never throws
    for (let k = 0; k < Math.min(bytes.length, 300); k += 3) { const c = Uint8Array.from(bytes); c[k] ^= 0xFF; try { I.imageInfo(c); ok(true, ''); } catch (x) { ok(false, nm + ' threw with byte ' + k + ' flipped: ' + x.message); } }
  }
}
// --- PNG checksum damage is found and located
{ const v = V.find((x) => x.name === 'png-RGB'), b = Uint8Array.from(Buffer.from(v.b64, 'base64')); const i = b.length - 20; b[i] ^= 1; const r = I.imageInfo(b); ok(r.problems.some((p) => /wrong checksum/.test(p)), 'png damaged data -> checksum problem: ' + r.problems.join('|')); const h = Uint8Array.from(Buffer.from(v.b64, 'base64')); h[18] ^= 1; ok(I.imageInfo(h).problems.some((p) => /IHDR chunk at byte 8 has a wrong checksum/.test(p)), 'png damaged header located'); }
// --- WebP trailing bytes, JPEG without EOI, GIF without trailer
{ const w = Buffer.from(V.find((x) => x.name === 'webp-lossy').b64, 'base64'); ok(I.imageInfo(new Uint8Array(Buffer.concat([w, Buffer.from([0, 0, 0])]))).problems.some((p) => /extra bytes/.test(p)), 'webp extra bytes'); const j = new Uint8Array(Buffer.from(V.find((x) => x.name === 'jpeg-85-base').b64, 'base64')); ok(I.imageInfo(j.subarray(0, j.length - 2)).problems.some((p) => /end-of-image/.test(p)), 'jpeg without EOI'); }
// --- Data URLs
const dc = [
  ['data:image/png;base64,AAAA', { ok: true, mime: 'image/png', base64: true, data: 'AAAA' }], ['DATA:IMAGE/PNG;BASE64,AAAA', { ok: true, mime: 'image/png', base64: true }], ['data:image/png;base64 ,AAAA', { ok: true, base64: true, mime: 'image/png' }],
  ['data:,Hello%20World', { ok: true, mime: 'text/plain', base64: false, defaulted: true, params: ['charset=US-ASCII'] }], ['data:;base64,AAAA', { ok: true, mime: 'text/plain', base64: true, defaulted: true }],
  ['data:text/plain;charset=utf-8;base64,AAAA', { ok: true, mime: 'text/plain', params: ['charset=utf-8'], base64: true }], ['data:image/svg+xml;utf8,%3Csvg%3E', { ok: true, mime: 'image/svg+xml', params: ['utf8'], base64: false }],
  ['  data:image/gif;base64,R0lG  \n', { ok: true, mime: 'image/gif', data: 'R0lG' }], ['data:image/png;base64', { ok: false, code: 'comma' }], ['image/png;base64,AAAA', { ok: false, code: 'scheme' }], ['data:image png;base64,AAAA', { ok: false, code: 'mime' }], ['data:base64,AAAA', { ok: false, code: 'mime' }]];
for (const [s, e] of dc) { const r = I.parseDataUrl(s); for (const k of Object.keys(e)) eq(r[k], e[k], 'parseDataUrl ' + JSON.stringify(s) + ' ' + k); }
const png1 = Buffer.from(V.find((x) => x.name === 'png-1x1').b64, 'base64');
{ let r = I.dataUrlBytes('data:image/png;base64,' + png1.toString('base64')); ok(r.ok && Buffer.from(r.bytes).equals(png1) && r.mime === 'image/png', 'dataUrlBytes base64');
  r = I.dataUrlBytes('data:image/png;base64,' + png1.toString('base64').replace(/=+$/, '')); ok(r.ok && Buffer.from(r.bytes).equals(png1), 'missing padding accepted as browsers do');
  r = I.dataUrlBytes('data:image/png;base64,' + png1.toString('base64').replace(/(.{12})/g, '$1\n ')); ok(r.ok && Buffer.from(r.bytes).equals(png1), 'whitespace ignored');
  { const odd = Buffer.from([0xFB, 0xFF, 0xBE, 0xFA, 0xFF, 0x3E, 0x01]); const t = odd.toString('base64'); ok(/[+\/=]/.test(t), 'sample has + / ='); r = I.dataUrlBytes('data:application/octet-stream;base64,' + t.replace(/\+/g, '%2B').replace(/\//g, '%2F').replace(/=/g, '%3D')); ok(r.ok && Buffer.from(r.bytes).equals(odd) && r.notes.some((x) => /Percent-escapes/.test(x)), 'percent-escaped Base64'); }
  r = I.dataUrlBytes('data:image/png;base64,@@@@'); ok(!r.ok && r.code === 'invalid-char' && r.pos === 1, 'bad char reported with position');
  r = I.dataUrlBytes('data:image/png;base64,AAAA%ZZ'); ok(!r.ok && r.code === 'percent', 'bad percent escape');
  const sv = '<svg xmlns="http://www.w3.org/2000/svg" width="5" height="5"><path d="M0 0h5v5z" fill="#c00"/></svg>', enc = encodeURIComponent(sv);
  r = I.dataUrlBytes('data:image/svg+xml,' + enc); ok(r.ok && Buffer.from(r.bytes).toString('utf8') === sv && r.plain === true, 'percent-encoded SVG data URL');
  r = I.dataUrlBytes('data:image/svg+xml;utf8,' + sv.replace(/"/g, "'").replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')); ok(r.ok && /^<svg/.test(Buffer.from(r.bytes).toString()), 'common unencoded-quote SVG form');
  r = I.dataUrlBytes('data:text/plain,caf%C3%A9 %E2%82%AC%F0%9F%98%80'); eq(Buffer.from(r.bytes).toString('utf8'), 'café €😀', 'UTF-8 percent decoding'); eq(Array.from(I.percentDecode('a b%00%ff').bytes), [97, 32, 98, 0, 255], 'percentDecode');
  ok(!I.percentDecode('100%').ok && I.percentDecode('100%').pos === 4, 'lone percent');
  eq(I.buildDataUrl('image/png', 'AAAA'), 'data:image/png;base64,AAAA', 'buildDataUrl'); }
// --- extractDataUrl
{ const u = 'data:image/png;base64,' + png1.toString('base64'); const cases = [[u, 'plain'], ['  ' + u + '\n', 'plain'], ['<img src="' + u + '" alt="x">', 'an HTML or CSS attribute value'], ["<img src='" + u + "'>", 'an HTML or CSS attribute value'], ['background-image: url("' + u + '");', 'an HTML or CSS attribute value'], ['background: url(' + u + ') no-repeat', 'a CSS url(...) value'], ['see ' + u + ' ok', 'surrounding text']];
  for (const [s, how] of cases) { const r = I.extractDataUrl(s); ok(r && r.text === u && r.how === how, 'extract ' + JSON.stringify(s.slice(0, 30)) + ': ' + JSON.stringify(r && [r.text.slice(0, 30), r.how])); }
  ok(I.extractDataUrl('iVBORw0KGgo=') === null && I.extractDataUrl('metadata:abc,def') === null, 'plain Base64 and look-alikes are not Data URLs'); }
// --- hygiene
{ const src = fs.readFileSync(path.join(__dirname, '../tools/b64_image_engine.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, ''); ['fetch(', 'XMLHttpRequest', 'localStorage', 'sessionStorage', 'document.', 'eval(', 'new Function', 'innerHTML', 'WebSocket', 'sendBeacon', 'cookie'].forEach((w) => ok(src.indexOf(w) < 0, 'image engine does not use ' + w)); }
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
