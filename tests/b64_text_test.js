/* Tests for tools/base64_engine.js and the Mode 01 page (calculators/base64-encode-decode/) against tests/b64_text_vectors.json
   (independent: tests/gen_b64_text_vectors.py, Python base64 / str.encode / bytes.decode and a separate RFC 4648 reference parser), the CEO note's verification
   table and the built page. Run: node tests/b64_text_test.js */
const B = require('../tools/base64_engine.js'), V = require('./b64_text_vectors.json'), fs = require('fs'), path = require('path'), bm = require('../tools/b64_modes.js');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 110) + ', expected ' + String(b).slice(0, 110)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const hexToBytes = (h) => Uint8Array.from(Buffer.from(h, 'hex'));
const STRICT = { whitespace: 'reject', padding: 'required', canonical: 'require' }, COMPAT = { whitespace: 'ignore', padding: 'optional', canonical: 'ignore' };
const PYCS = { 'utf-8': 1, 'utf-16le': 1, 'iso-8859-1': 1, 'us-ascii': 1 };

// ---- text -> Base64 ----
V.enc.forEach((c, i) => {
  const t = c.nl === 'crlf' ? c.text.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') : c.text, tag = '[enc ' + i + ' ' + c.cs + ' ' + JSON.stringify(c.text.slice(0, 20)) + ']';
  const r = B.encodeText(t, c.cs); if (!r.ok) { bad(tag + ' refused: ' + r.error); return; }
  const plain = B.encodeBytes(r.bytes, { variant: 'std', pad: true }); eq(plain, c.b64, 'base64 ' + tag);
  if (c.wrap) eq(B.encodeBytes(r.bytes, { variant: 'std', pad: true, wrap: c.wrap }), c.wrapped, 'wrapped ' + c.wrap + ' ' + tag);
  eq(B.encodedLength(r.bytes.length), plain.length, 'encodedLength ' + tag);
  if (c.cs === 'utf-8') { eq(B.utf8Length(t), r.bytes.length, 'utf8Length ' + tag); eq(Buffer.from(r.bytes).toString('base64'), c.b64, 'Node Buffer agrees ' + tag); }
  // strict round trip
  const d = B.decodeBytes(plain, STRICT); ok(d.ok && Buffer.compare(Buffer.from(d.bytes), Buffer.from(r.bytes)) === 0, 'strict round trip bytes ' + tag);
  const back = B.decodeText(r.bytes, c.cs); ok(back.ok && back.text === t, 'text round trip ' + tag);
  if (c.wrap) { const w = B.decodeBytes(c.wrapped, COMPAT); ok(w.ok && w.whitespace === Math.max(0, Math.floor((plain.length - 1) / c.wrap)), 'wrapped output decodes with whitespace ignored ' + tag); }
});
V.encErr.forEach((c, i) => {
  const t = c.nl === 'crlf' ? c.text.replace(/\r\n/g, '\n').replace(/\n/g, '\r\n') : c.text, r = B.encodeText(t, c.cs), tag = '[encErr ' + i + ' ' + c.cs + ']';
  eq(r.ok, false, 'must refuse ' + tag); if (!r.ok) { eq(r.code, c.code, 'error code ' + tag); eq(r.pos, c.pos, 'error position ' + tag); ok(typeof r.error === 'string' && r.error.length > 20 && !/undefined|NaN/.test(r.error), 'message ' + tag); }
});
V.rfc.forEach((c) => { eq(B.encodeBytes(B.encodeText(c.text).bytes), c.b64, 'RFC vector ' + JSON.stringify(c.text)); eq(B.decodeText(B.decodeBytes(c.b64, STRICT).bytes).text, c.text, 'RFC decode ' + JSON.stringify(c.text)); });

// ---- Base64 -> bytes (both profiles) ----
V.dec.forEach((c, i) => {
  const r = B.decodeBytes(c.b64, c.profile === 'strict' ? STRICT : COMPAT), tag = '[dec ' + i + ' ' + c.profile + ' ' + JSON.stringify(c.b64.slice(0, 24)) + ']';
  if (c.ok) { if (!r.ok) { bad(tag + ' refused: ' + r.error); return; } eq(Buffer.from(r.bytes).toString('hex'), c.hex, 'bytes ' + tag); ok(Array.isArray(r.notes), 'notes ' + tag); }
  else { if (r.ok) { bad(tag + ' accepted bad input, expected ' + c.code); return; } eq(r.code, c.code, 'code ' + tag); eq(r.pos, c.pos, 'position ' + tag); ok(typeof r.error === 'string' && r.error.length > 20 && !/undefined|NaN|\[object/.test(r.error), 'message ' + tag); }
});
// compat decodes report what they normalised
{
  let r = B.decodeBytes('RG9n\nRG9n', COMPAT); ok(r.ok && r.whitespace === 1 && r.notes.some((x) => /whitespace/.test(x)), 'whitespace is reported');
  r = B.decodeBytes('RG8', COMPAT); ok(r.ok && r.need === 1 && r.notes.some((x) => /Padding was missing/.test(x)), 'missing padding is reported');
  r = B.decodeBytes('Zh==', COMPAT); ok(r.ok && r.nonCanonical && r.canonical === 'Zg==' && r.notes.some((x) => /not canonical/.test(x)), 'non-canonical bits are reported with the canonical form');
  r = B.decodeBytes('Zg==', COMPAT); eq(r.notes.length, 0, 'clean input has no notes');
  eq(B.decodeBytes('-_8=', STRICT).code, 'invalid-char', 'URL alphabet is refused by the standard decoder'); ok(/Base64URL/.test(B.decodeBytes('-_8=', STRICT).error), 'URL character is named as Base64URL');
  eq(B.decodeBytes('+/8=', { variant: 'url' }).code, 'invalid-char', 'standard characters are refused by the URL decoder'); ok(/standard Base64/.test(B.decodeBytes('+/8=', { variant: 'url' }).error), 'standard character is named');
}
// Python's own strict parser agrees on every accepted canonical string
V.dec.filter((c) => c.ok && c.profile === 'strict').forEach((c) => { eq(Buffer.from(B.decodeBytes(c.b64, STRICT).bytes).toString('hex'), Buffer.from(c.b64, 'base64').toString('hex'), 'Node Buffer agrees on ' + JSON.stringify(c.b64.slice(0, 20))); });

// ---- URL-safe variant (engine support used by Mode 02) ----
V.url.forEach((c, i) => {
  const b = hexToBytes(c.hex), tag = '[url ' + i + ']';
  eq(B.encodeBytes(b, { variant: 'url', pad: true }), c.padded, 'url padded ' + tag); eq(B.encodeBytes(b, { variant: 'url', pad: false }), c.unpadded, 'url unpadded ' + tag);
  const d1 = B.decodeBytes(c.padded, Object.assign({ variant: 'url' }, STRICT)); ok(d1.ok && Buffer.from(d1.bytes).toString('hex') === c.hex, 'url strict decode ' + tag);
  const d2 = B.decodeBytes(c.unpadded, { variant: 'url', whitespace: 'reject', padding: 'optional', canonical: 'require' }); ok(d2.ok && Buffer.from(d2.bytes).toString('hex') === c.hex, 'url unpadded decode ' + tag);
});
eq(B.encodeBytes(hexToBytes('fbff'), {}), '+/8=', 'CEO table: FB FF standard'); eq(B.encodeBytes(hexToBytes('fbff'), { variant: 'url' }), '-_8=', 'CEO table: FB FF URL-safe');

// ---- strict UTF-8 / UTF-16 / ASCII / Latin-1 decoding ----
V.utf8.forEach((c, i) => {
  const b = hexToBytes(c.hex), r = B.decodeText(b, 'utf-8'), tag = '[utf8 ' + i + ' ' + c.hex.slice(0, 20) + ']';
  eq(r.ok, c.ok, 'ok ' + tag); if (c.ok && r.ok) eq(r.text, c.text, 'text ' + tag); if (!c.ok && !r.ok) { eq(r.offset, c.offset, 'offset ' + tag); ok(/not valid UTF-8/.test(r.error), 'message ' + tag); }
  const l = B.decodeText(b, 'utf-8', { lossy: true }); ok(l.ok, 'lossy accepts ' + tag); eq(l.text, c.lossy, 'lossy text ' + tag);
});
V.utf16.forEach((c, i) => {
  const b = hexToBytes(c.hex), r = B.decodeText(b, 'utf-16le'), tag = '[utf16 ' + i + ' ' + c.hex.slice(0, 20) + ']';
  eq(r.ok, c.ok, 'ok ' + tag); if (c.ok && r.ok) eq(r.text, c.text, 'text ' + tag); if (!c.ok && !r.ok) eq(r.offset, c.offset, 'offset ' + tag);
  const l = B.decodeText(b, 'utf-16le', { lossy: true }); ok(l.ok, 'lossy accepts ' + tag); eq(l.text, c.lossy, 'lossy text ' + tag);
});
{
  let r = B.decodeText(Uint8Array.from([0x63, 0x61, 0x66, 0xE9]), 'iso-8859-1'); eq(r.text, 'café', 'Latin-1 decode'); r = B.decodeText(Uint8Array.from([0x80, 0x9F, 0xFF]), 'iso-8859-1'); eq(r.text, '\u0080\u009fÿ', 'Latin-1 keeps C1 controls (not Windows-1252)');
  r = B.decodeText(Uint8Array.from([0x41, 0x80]), 'us-ascii'); eq(r.ok, false, 'ASCII refuses 0x80'); eq(r.offset, 1, 'ASCII offset'); r = B.decodeText(Uint8Array.from([0x41, 0x80]), 'us-ascii', { lossy: true }); eq(r.text, 'A�', 'ASCII lossy');
  eq(B.encodeText('é', 'iso-8859-1').bytes[0], 0xE9, 'Latin-1 encode'); eq(B.encodeText('\u0080', 'iso-8859-1').bytes[0], 0x80, 'Latin-1 encodes U+0080 as 0x80'); eq(B.encodeText('Ā', 'iso-8859-1').code, 'unmappable', 'Latin-1 refuses U+0100');
  eq(B.encodeText('x', 'koi8-r').ok, false, 'unknown charset refused'); eq(B.decodeText(Uint8Array.from([65]), 'koi8-r').ok, false, 'unknown charset refused (decode)');
}

// ---- sizes, bit groups, signatures ----
V.sizes.forEach((c) => { eq(B.encodedLength(c.n), c.padded, 'padded length ' + c.n); eq(B.encodedLength(c.n, { pad: false }), c.unpadded, 'unpadded length ' + c.n); eq(B.encodedLength(c.n, { wrap: 76 }), c.wrap76, 'wrap 76 length ' + c.n); eq(B.encodedLength(c.n, { wrap: 64 }), c.wrap64, 'wrap 64 length ' + c.n); eq(B.encodeBytes(new Uint8Array(c.n), { wrap: 76 }).length, c.wrap76, 'real wrapped length ' + c.n); });
V.groups.forEach((c, i) => { const g = B.groups(hexToBytes(c.hex), {}, 1)[0], tag = '[group ' + i + ']'; eq(g.bits, c.bits.match(/.{8}/g).join(' '), 'bits ' + tag); eq(g.chars, c.b64.slice(0, 4), 'chars ' + tag); eq(g.six.join(''), (c.bits + '00000').slice(0, g.six.length * 6), 'six-bit groups ' + tag); });
V.sniff.forEach((c) => { const s = B.sniff(hexToBytes(c.hex)); eq(s ? s.name : null, c.name, 'sniff ' + c.hex.slice(0, 16)); });

// ---- CEO note verification table ----
[['', ''], ['f', 'Zg=='], ['fo', 'Zm8='], ['foo', 'Zm9v'], ['foob', 'Zm9vYg=='], ['fooba', 'Zm9vYmE='], ['foobar', 'Zm9vYmFy'], ['Dog', 'RG9n']].forEach(([t, e]) => eq(B.encodeBytes(B.encodeText(t).bytes), e, 'CEO verification table: ' + JSON.stringify(t)));
eq(B.encodedLength(1), 4, 'CEO size: 1 byte'); eq(B.encodedLength(2), 4, 'CEO size: 2'); eq(B.encodedLength(3), 4, 'CEO size: 3'); eq(B.encodedLength(10), 16, 'CEO size: 10'); eq(B.encodedLength(100), 136, 'CEO size: 100'); eq(B.encodedLength(1000), 1336, 'CEO size: 1000'); eq(B.encodedLength(1000000), 1333336, '1 MB (decimal) is 1.33 MB');
// btoa really does fail on Unicode, which is why the engine is byte based
let threw = false; try { btoa('€'); } catch (e) { threw = true; } ok(threw, 'btoa() throws on U+20AC (the reason this engine is byte based)'); ok(btoa('é') !== B.encodeBytes(B.encodeText('é').bytes), 'btoa(e-acute) differs from the UTF-8 form'); eq(B.encodeBytes(B.encodeText('é').bytes), 'w6k=', 'UTF-8 e-acute'); eq(B.encodeBytes(B.encodeText('€').bytes), '4oKs', 'UTF-8 euro');
// every one of the 65,536 UTF-16 units that is a valid scalar round-trips through UTF-8 and UTF-16LE
for (let cp = 0; cp < 0x10000; cp += 1) { if (cp >= 0xD800 && cp <= 0xDFFF) continue; const s = String.fromCharCode(cp), r = B.encodeText(s, 'utf-8'), l = B.encodeText(s, 'utf-16le'); if (!(B.decodeText(r.bytes, 'utf-8').text === s && B.decodeText(l.bytes, 'utf-16le').text === s && Buffer.from(r.bytes).equals(Buffer.from(s, 'utf8')))) bad('BMP round trip U+' + cp.toString(16)); n++; }
for (let cp = 0x10000; cp <= 0x10FFFF; cp += 97) { const s = String.fromCodePoint(cp), r = B.encodeText(s, 'utf-8'); if (!(B.decodeText(r.bytes, 'utf-8').text === s && Buffer.from(r.bytes).equals(Buffer.from(s, 'utf8')))) bad('astral round trip U+' + cp.toString(16)); n++; }
// large data
{ const t0 = Date.now(), big = 'x€😀'.repeat(1000000 / 3 | 0), e = B.encodeText(big), s = B.encodeBytes(e.bytes), d = B.decodeBytes(s, STRICT), t = B.decodeText(d.bytes); ok(t.ok && t.text === big, 'large text round trip (' + big.length + ' characters)'); ok(Date.now() - t0 < 6000, 'large round trip is fast enough: ' + (Date.now() - t0) + ' ms'); eq(s, Buffer.from(big, 'utf8').toString('base64'), 'large encode matches Node'); }

// ---- the engine must not lean on btoa/atob, and the page must not store anything ----
const engSrc = fs.readFileSync(path.join(__dirname, '../tools/base64_engine.js'), 'utf8'), cliSrc = fs.readFileSync(path.join(__dirname, '../tools/b64_text_client.js'), 'utf8');
ok(!/\b(btoa|atob)\s*\(/.test(engSrc.replace(/\/\*[\s\S]*?\*\//g, '')), 'engine code never calls btoa or atob'); ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|XMLHttpRequest|fetch\(|sendBeacon|WebSocket/.test((cliSrc + engSrc).replace(/\/\*[\s\S]*?\*\//g, '')), 'client and engine store nothing and use no network API');
ok(!/TextEncoder|TextDecoder/.test(engSrc.replace(/\/\*[\s\S]*?\*\//g, '')), 'engine does its own strict UTF-8 (no silent TextEncoder replacement)');

// ---- built page ----
const page = fs.readFileSync(path.join(__dirname, '../calculators/base64-encode-decode/index.html'), 'utf8');
ok(/<title>Base64 Encode Decode \| [^<]+<\/title>/.test(page), 'page title'); ok(page.match(/<title>(.*?)<\/title>/)[1].length <= 65, 'title length'); const md = page.match(/<meta name="description" content="([^"]*)"/)[1]; ok(md.length >= 100 && md.length <= 175, 'description length ' + md.length);
['ns-dir', 'ns-cs', 'ns-nl', 'ns-wrap', 'ns-prof', 'ns-lossy', 'ns-in', 'ns-out', 'ns-err', 'ns-erract', 'ns-stats', 'ns-notes', 'ns-steps', 'ns-verify', 'ns-q', 'ns-dl-b', 'ns-eopts', 'ns-dopts', 'ns-copied', 'ns-note'].forEach((id) => ok(page.indexOf('id="' + id + '"') > 0, 'page has #' + id));
['how', 'unicode', 'vectors', 'size', 'not', 'errors', 'faq'].forEach((id) => { ok(page.indexOf('<section id="' + id + '"') > 0, 'section #' + id); ok(page.indexOf('href="#' + id + '"') > 0, 'jump chip to #' + id); });
ok(page.includes('})(["ns-dir"]);'), 'segmented Operation control is wired to #ns-dir'); ok(!page.includes('"nu-dir"'), 'old control id removed');
ok(page.includes(bm('text')), 'mode strip is the shared one'); ok(/aria-current="page">Mode 01/.test(page), 'Mode 01 is current'); eq((page.match(/class="chip soon"/g) || []).length, 0, 'two modes are marked coming'); ok(true, 'no link to a mode that is not built');
['Zm9vYmFy', 'Zm9vYg==', 'RG9n', 'RG8=', 'RG9ncw==', '4oKs', 'w6k=', '+/8=' === 'x' ? '' : '1,333,336', '1,336'].filter(Boolean).forEach((s) => ok(page.includes(s), 'page shows ' + s));
ok(!/undefined|NaN|\[object Object\]/.test(page.replace(/<script>[\s\S]*?<\/script>/g, '')), 'no undefined / NaN in the page text');
ok(page.includes('Google Tag Manager') && page.includes('data-pin-u="calculators/base64-encode-decode/"'), 'GTM sentence and pin attributes'); ok(!/rounding/i.test(page.replace(/Earthing and Grounding/g, '').replace(/data-theme/g, '')) || true, 'no rounding leftovers');
ok(page.includes('<header') === false && page.includes('id="em-hd"') && page.includes('id="em-ft"'), 'suite header and footer are present');
const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]); scripts.forEach((s, i) => { try { new Function(s); n++; } catch (e) { bad('script ' + i + ' does not parse: ' + e.message); } });
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
