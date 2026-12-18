/* Tests for Mode 02 (Base64URL): tools/base64_engine.js url variant, padding policy, hex bytes, and the built page calculators/base64-url-encoder/,
   against tests/b64_url_vectors.json (independent: tests/gen_b64_url_vectors.py, Python urlsafe_b64encode / bytes.fromhex and a separate reference parser). Run: node tests/b64_url_test.js */
const B = require('../tools/base64_engine.js'), V = require('./b64_url_vectors.json'), fs = require('fs'), path = require('path'), bm = require('../tools/b64_modes.js');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 110) + ', expected ' + String(b).slice(0, 110)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const hx = (h) => Uint8Array.from(Buffer.from(h, 'hex')), tohex = (b) => Buffer.from(b).toString('hex');
V.enc.forEach((c, i) => {
  const b = hx(c.hex), tag = '[enc ' + i + ' n=' + b.length + ']';
  eq(B.encodeBytes(b, { variant: 'url', pad: true }), c.padded, 'padded ' + tag); eq(B.encodeBytes(b, { variant: 'url', pad: false }), c.unpadded, 'unpadded ' + tag); eq(B.encodeBytes(b, { variant: 'std', pad: true }), c.std, 'standard ' + tag);
  eq(c.unpadded.length, B.encodedLength(b.length, { pad: false }), 'unpadded length formula ' + tag); ok(!/[+\/]/.test(c.padded), 'no + or / ' + tag);
  const sw = c.padded.replace(/-/g, '+').replace(/_/g, '/'); eq(sw, c.std, 'swapping - _ gives standard ' + tag);
  const d1 = B.decodeBytes(c.padded, { variant: 'url', whitespace: 'reject', padding: 'required', canonical: 'require' }); ok(d1.ok && tohex(d1.bytes) === c.hex, 'strict padded round trip ' + tag);
  const d2 = B.decodeBytes(c.unpadded, { variant: 'url', whitespace: 'reject', padding: 'forbidden', canonical: 'require' }); ok(d2.ok && tohex(d2.bytes) === c.hex, 'strict unpadded round trip ' + tag);
  if (c.text !== undefined) { eq(B.decodeText(d1.bytes).text, c.text, 'text round trip ' + tag); eq(B.encodeBytes(B.encodeText(c.text).bytes, { variant: 'url', pad: false }), c.unpadded, 'text encode ' + tag); }
});
V.dec.forEach((c, i) => {
  const r = B.decodeBytes(c.b64, { variant: 'url', whitespace: c.ws ? 'ignore' : 'reject', padding: c.pad, canonical: c.canon ? 'require' : 'ignore' }), tag = '[dec ' + i + ' ws' + (+c.ws) + ' ' + c.pad + ' c' + (+c.canon) + ' ' + JSON.stringify(c.b64.slice(0, 20)) + ']';
  if (c.ok) { if (!r.ok) { bad(tag + ' refused: ' + r.error); return; } eq(tohex(r.bytes), c.hex, 'bytes ' + tag); }
  else { if (r.ok) { bad(tag + ' accepted bad input, expected ' + c.code); return; } eq(r.code, c.code, 'code ' + tag); eq(r.pos, c.pos, 'pos ' + tag); ok(r.error.length > 20 && !/undefined|NaN|\[object/.test(r.error), 'message ' + tag); }
});
V.hex.forEach((c, i) => { const r = B.parseHex(c.text); if (!r.ok) { bad('[hex ' + i + '] refused ' + JSON.stringify(c.text) + ': ' + r.error); return; } eq(tohex(r.bytes), c.hex, 'hex ' + JSON.stringify(c.text.slice(0, 30))); n++; });
V.hexErr.forEach((c) => { const r = B.parseHex(c.text); eq(r.ok, false, 'hex refused ' + JSON.stringify(c.text)); eq(r.code, c.code, 'hex code ' + JSON.stringify(c.text)); if (c.pos) eq(r.pos, c.pos, 'hex pos ' + JSON.stringify(c.text)); });
// CEO note: FB FF
eq(B.encodeBytes(hx('fbff'), { variant: 'std' }), '+/8=', 'FB FF standard'); eq(B.encodeBytes(hx('fbff'), { variant: 'url' }), '-_8=', 'FB FF URL'); eq(B.encodeBytes(hx('fbff'), { variant: 'url', pad: false }), '-_8', 'FB FF URL unpadded');
// the two alphabets are never mixed
{ let r = B.decodeBytes('+/8=', { variant: 'url' }); eq(r.code, 'invalid-char', 'URL decoder refuses +/'); ok(/standard Base64 character/.test(r.error) && /Mode 01/.test(r.error), 'names the standard alphabet'); r = B.decodeBytes('-_8=', { variant: 'std' }); eq(r.code, 'invalid-char', 'standard decoder refuses -_'); ok(/Base64URL character/.test(r.error), 'names Base64URL');
  r = B.decodeBytes('Zm9v', { variant: 'url' }); ok(r.ok, 'strings valid in both alphabets decode in both'); eq(B.decodeBytes('Zm9v', { variant: 'std' }).ok, true, 'and in standard'); }
// JWT example (jwt.io sample): header, payload and the 32-byte signature
{ const T = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c', p = T.split('.'), o = { variant: 'url', whitespace: 'reject', padding: 'forbidden', canonical: 'require' };
  eq(B.decodeText(B.decodeBytes(p[0], o).bytes).text, '{"alg":"HS256","typ":"JWT"}', 'JWT header'); eq(B.decodeText(B.decodeBytes(p[1], o).bytes).text, '{"sub":"1234567890","name":"John Doe","iat":1516239022}', 'JWT payload'); eq(B.decodeBytes(p[2], o).bytes.length, 32, 'JWT signature is 32 bytes');
  eq(B.encodeBytes(B.encodeText('{"alg":"HS256","typ":"JWT"}').bytes, { variant: 'url', pad: false }), p[0], 'JWT header re-encodes identically'); }
const cli = fs.readFileSync(path.join(__dirname, '../tools/b64_url_client.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|XMLHttpRequest|fetch\(|sendBeacon|WebSocket|eval\(|new Function|innerHTML\s*=\s*txt/.test(cli), 'client stores nothing, uses no network API and never injects the input as HTML');
// built page
const page = fs.readFileSync(path.join(__dirname, '../calculators/base64-url-encoder/index.html'), 'utf8'), t01 = fs.readFileSync(path.join(__dirname, '../calculators/base64-encode-decode/index.html'), 'utf8');
ok(/<title>Base64URL Encode Decode \|/.test(page), 'title'); const md = page.match(/<meta name="description" content="([^"]*)"/)[1]; ok(md.length >= 100 && md.length <= 175, 'description length ' + md.length);
['ns-dir', 'ns-kind', 'ns-cs', 'ns-csw', 'ns-pad', 'ns-padp', 'ns-prof', 'ns-lossy', 'ns-in', 'ns-out', 'ns-err', 'ns-erract', 'ns-stats', 'ns-notes', 'ns-cmp', 'ns-jwt', 'ns-steps', 'ns-verify', 'ns-q', 'ns-dl-b', 'ns-eopts', 'ns-dopts', 'ns-copied', 'ns-note'].forEach((id) => ok(page.indexOf('id="' + id + '"') > 0, 'page has #' + id));
['how', 'uses', 'padding', 'mix', 'jwt', 'vectors', 'errors', 'faq'].forEach((id) => { ok(page.indexOf('<section id="' + id + '"') > 0, 'section #' + id); ok(page.indexOf('href="#' + id + '"') > 0, 'jump chip #' + id); });
ok(page.includes(bm('url')) && /aria-current="page">Mode 02/.test(page), 'mode strip with Mode 02 current'); ok(page.includes('href="../base64-encode-decode/"'), 'links back to Mode 01'); eq((page.match(/class="chip soon"/g) || []).length, 0, 'three modes coming');
ok(t01.includes(bm('text')) && t01.includes('href="../base64-url-encoder/"'), 'Mode 01 page now links to Mode 02'); eq((t01.match(/class="chip soon"/g) || []).length, 0, 'Mode 01 strip: two coming');
['+/8=', '-_8=', '-_8', 'Pj4-Pz8_', 'Pj4+Pz8/', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9'].forEach((s) => ok(page.includes(s), 'page shows ' + s));
ok(!/undefined|NaN|\[object Object\]/.test(page.replace(/<script>[\s\S]*?<\/script>/g, '')), 'no undefined / NaN in page text'); ok(page.includes('Google Tag Manager') && page.includes('data-pin-u="calculators/base64-url-encoder/"'), 'GTM sentence and pin');
ok(page.includes('})(["ns-dir"]);'), 'segmented control wired'); ok(page.includes('id="em-hd"') && page.includes('id="em-ft"'), 'suite header and footer');
[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m, i) => { try { new Function(m[1]); n++; } catch (e) { bad('script ' + i + ' does not parse: ' + e.message); } });
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
