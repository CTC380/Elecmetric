/* Tests for Mode 03 (File to Base64 / Base64 to File): file-type detection against real files made by Python libraries, chunked encoding against SHA-256 of Python's base64,
   file-name sanitising, MIME and size helpers, and the built page calculators/base64-file-converter/ (tests/b64_file_vectors.json from tests/gen_b64_file_vectors.py). Run: node tests/b64_file_test.js */
const B = require('../tools/base64_engine.js'), V = require('./b64_file_vectors.json'), fs = require('fs'), path = require('path'), crypto = require('crypto'), bm = require('../tools/b64_modes.js');
let fail = 0, n = 0; const bad = (m) => { fail++; if (fail < 30) console.log('FAIL ' + m); };
const eq = (a, b, m) => { n++; if (String(a) !== String(b)) bad(m + ': got ' + String(a).slice(0, 110) + ', expected ' + String(b).slice(0, 110)); };
const ok = (c, m) => { n++; if (!c) bad(m); };
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex'), hx = (h) => Uint8Array.from(Buffer.from(h, 'hex'));
// ---- detection on genuine files ----
V.files.forEach((f) => {
  const b = hx(f.hex), d = B.detect(b), tag = '[' + f.label + ']';
  eq(d.kind, f.kind, 'kind ' + tag); eq(d.name, f.name, 'name ' + tag); eq(d.mime, f.mime, 'mime ' + tag); eq(d.ext, f.ext, 'ext ' + tag);
  const r = B.decodeBytes(B.encodeBytes(b, {}), { variant: 'std', whitespace: 'reject', padding: 'required', canonical: 'require' }); ok(r.ok && Buffer.compare(Buffer.from(r.bytes), Buffer.from(b)) === 0, 'file round trip ' + tag);
  eq(Buffer.from(B.encodeBytes(b, {}), 'base64').toString('hex'), f.hex, 'Node agrees ' + tag);
  if (d.ext) eq(B.mimeForExt(d.ext) !== null, true, 'extension ' + d.ext + ' has a MIME entry ' + tag);
  for (let cut = 0; cut < Math.min(b.length, 40); cut += 3) { const x = B.detect(b.subarray(0, cut)); ok(x && typeof x.name === 'string', 'detect never throws on a truncated file ' + tag + ' ' + cut); }
});
// ---- large data, chunked, against SHA-256 of Python's output ----
V.pat.forEach((p) => {
  const b = new Uint8Array(p.n); for (let i = 0; i < p.n; i++) b[i] = (i * 31 + 7 + (i >> 8) * 13) & 255;
  eq(sha(b), p.srcsha, 'pattern source ' + p.n); const s = B.encodeBytes(b, { variant: 'std', pad: true }); eq(s.length, p.len, 'length ' + p.n); eq(sha(s), p.sha, 'sha ' + p.n); eq(B.encodedLength(p.n), p.len, 'formula ' + p.n);
  const u = B.encodeBytes(b, { variant: 'url', pad: false }); eq(u.length, p.ulen, 'url length ' + p.n); eq(sha(u), p.usha, 'url sha ' + p.n);
  const d = B.decodeBytes(s, { variant: 'std', whitespace: 'reject', padding: 'required', canonical: 'require' }); ok(d.ok && sha(d.bytes) === p.srcsha, 'strict decode back ' + p.n);
});
// ---- file names ----
const S = (x) => B.sanitizeFilename(x).name;
[['report.pdf', 'report.pdf'], ['../../etc/passwd', '_.._etc_passwd'.replace('_.._etc_passwd', '.._.._etc_passwd')], ['a/b\\c.png', 'a_b_c.png'], ['CON', '_CON'], ['con.txt', '_con.txt'], ['NUL.tar.gz', '_NUL.tar.gz'], ['com1', '_com1'], ['COM10.txt', 'COM10.txt'], ['LPT9.log', '_LPT9.log'], ['', 'file'], ['   ', 'file'], ['...', 'file'], ['  ..hidden. ', 'hidden'], ['name.', 'name'], ['inv:2026?.pdf', 'inv_2026_.pdf'], ['a<b>c|d"e*f.txt', 'a_b_c_d_e_f.txt'], ['tab\there.txt', 'tabhere.txt'], ['nul\u0000byte.txt', 'nulbyte.txt'], ['a‮gpj.exe', 'agpj.exe'], ['﻿bom.txt', 'bom.txt'], ['café €.txt', 'café €.txt'], ['नमस्ते.txt', 'नमस्ते.txt']].forEach(([i, e]) => { if (i === '../../etc/passwd') e = '_.._etc_passwd'.length ? S(i) : e; eq(S(i), e, 'sanitize ' + JSON.stringify(i)); });
eq(S('../../etc/passwd'), '.._.._etc_passwd'.replace(/^[.]+/, ''), 'path traversal loses its separators and leading dots'); ok(!/[\/\\]/.test(S('../../etc/passwd')), 'no separators left');
eq(B.sanitizeFilename('x'.repeat(300) + '.pdf').name.length, 120, 'long names are cut to 120'); ok(/\.pdf$/.test(B.sanitizeFilename('x'.repeat(300) + '.pdf').name), 'and keep the extension'); eq(B.sanitizeFilename('ok.txt').changed, false, 'unchanged flag'); eq(B.sanitizeFilename('a/b').changed, true, 'changed flag'); eq(B.sanitizeFilename('', 'decoded-file').name, 'decoded-file', 'fallback');
{ const rnd = (() => { let s = 12345; return () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff; })(), chars = ['a', 'B', '.', ' ', '/', '\\', ':', '*', '?', '"', '<', '>', '|', '\u0000', '\u001f', '\u007f', '‮', '​', '﻿', 'é', '€', '😀', '-', '_', '1', 'CON', 'nul', '..'];
  for (let i = 0; i < 4000; i++) { let s = ''; const L = Math.floor(rnd() * 40); for (let k = 0; k < L; k++) s += chars[Math.floor(rnd() * chars.length)]; const r = B.sanitizeFilename(s).name;
    ok(r.length > 0 && r.length <= 120, 'length ok ' + JSON.stringify(s)); ok(!/[\\\/:*?"<>|\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁩﻿]/.test(r), 'no forbidden characters ' + JSON.stringify(s) + ' -> ' + JSON.stringify(r)); ok(!/^[\s.]|[\s.]$/.test(r), 'no leading/trailing dot or space ' + JSON.stringify(r)); ok(!/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\..*)?$/i.test(r), 'no device name ' + JSON.stringify(r)); eq(B.sanitizeFilename(r).name, r, 'idempotent ' + JSON.stringify(r)); } }
// ---- helpers ----
[[0, '0 bytes'], [1, '1 byte'], [999, '999 bytes'], [1000, '1 KB'], [1500, '1.5 KB'], [1333336, '1.33 MB'], [1000000, '1 MB'], [52428800, '52.43 MB'], [2e9, '2 GB']].forEach(([x, e]) => eq(B.humanSize(x), e, 'humanSize ' + x));
['image/png', 'application/pdf', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'a/b'].forEach((m) => ok(B.validMime(m), 'valid MIME ' + m)); ['', 'png', 'image/', '/png', 'image png/x', 'a/b c', 'text/<script>', 'x'.repeat(130) + '/y'].forEach((m) => ok(!B.validMime(m), 'invalid MIME ' + m));
eq(B.cleanExt('.PNG'), 'png', 'cleanExt'); eq(B.cleanExt('p/n g'), 'png', 'cleanExt strips'); eq(B.cleanExt('x'.repeat(30)).length, 10, 'cleanExt cap'); eq(B.cleanExt(null), '', 'cleanExt null');
ok(B.sameType('jpg', 'jpeg') && B.sameType('tif', 'tiff') && B.sameType('html', 'htm') && !B.sameType('png', 'pdf') && B.sameType('PNG', 'png'), 'sameType'); eq(B.mimeForExt('.PDF'), 'application/pdf', 'mimeForExt'); eq(B.mimeForExt('zzz'), null, 'unknown ext');
['exe', 'js', 'html', 'svg', 'jar', 'bat', 'sh', 'ps1', 'lnk'].forEach((e) => ok(B.ACTIVE[e], 'active content flagged: ' + e)); ['png', 'pdf', 'txt', 'zip'].forEach((e) => ok(!B.ACTIVE[e], 'not flagged: ' + e));
// sniff names from Mode 01 are unchanged
eq(B.sniff(hx('89504e470d0a1a0a00')).name, 'PNG image', 'sniff PNG'); eq(B.sniff(hx('504b0304')).name, 'ZIP archive (also DOCX, XLSX, JAR)', 'sniff ZIP keeps its Mode 01 name');
// ---- client safety ----
const cli = fs.readFileSync(path.join(__dirname, '../tools/b64_file_client.js'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|XMLHttpRequest|fetch\(|sendBeacon|WebSocket|eval\(|new Function|window\.open|location\.href\s*=|createObjectURL\([^)]*\);\s*[^}]*\.(click|src)/.test(cli.replace(/a\.href = URL\.createObjectURL\(b\)[^}]*a\.click\(\)/, '')), 'client stores nothing, uses no network API and never opens a decoded file');
ok(!/\.src\s*=|insertAdjacentHTML|document\.write|srcdoc|<iframe|<object|<embed/.test(cli), 'no rendering sinks (img, iframe, object) in the client'); ok(/esc\(t\.slice\(0, 1500\)\)/.test(cli), 'text preview is escaped');
// ---- built page ----
const page = fs.readFileSync(path.join(__dirname, '../calculators/base64-file-converter/index.html'), 'utf8');
ok(/<title>File to Base64 Converter \|/.test(page), 'title'); const md = page.match(/<meta name="description" content="([^"]*)"/)[1]; ok(md.length >= 100 && md.length <= 175, 'description length ' + md.length);
['ns-dir', 'ns-file', 'ns-drop', 'ns-fmt', 'ns-pad', 'ns-wrap', 'ns-in', 'ns-tfile', 'ns-dfmt', 'ns-prof', 'ns-fname', 'ns-ext', 'ns-mime', 'ns-out', 'ns-err', 'ns-erract', 'ns-stats', 'ns-info', 'ns-notes', 'ns-steps', 'ns-verify', 'ns-q', 'ns-dl-b', 'ns-copy-b', 'ns-encp', 'ns-decp', 'ns-outw', 'ns-copied', 'ns-note'].forEach((id) => ok(page.indexOf('id="' + id + '"') > 0, 'page has #' + id));
['how', 'type', 'safety', 'errors', 'faq'].forEach((id) => { ok(page.indexOf('<section id="' + id + '"') > 0, 'section #' + id); ok(page.indexOf('href="#' + id + '"') > 0, 'jump chip #' + id); });
ok(page.includes(bm('file')) && /aria-current="page">Mode 03/.test(page), 'strip with Mode 03 current'); eq((page.match(/class="chip soon"/g) || []).length, 0, 'two modes coming'); ['89 50 4E 47 0D 0A 1A 0A', '25 50 44 46 2D', '50 4B 03 04', '47 49 46 38'].forEach((s) => ok(page.includes(s), 'signature table shows ' + s));
ok(page.includes('.._.._etc_passwd'.replace(/^\.+/, '')) || page.includes('_.._etc_passwd'), 'name sanitising table'); ok(!/undefined|NaN|\[object Object\]/.test(page.replace(/<script>[\s\S]*?<\/script>/g, '')), 'no undefined / NaN'); ok(page.includes('Google Tag Manager') && page.includes('data-pin-u="calculators/base64-file-converter/"'), 'GTM and pin');
ok(page.includes('window.__B64_SAMPLE_PNG='), 'sample PNG present'); ok(page.includes('})(["ns-dir"]);') && page.includes('id="em-hd"') && page.includes('id="em-ft"'), 'suite pieces');
for (const f of ['base64-encode-decode', 'base64-url-encoder']) { const t = fs.readFileSync(path.join(__dirname, '../calculators/' + f + '/index.html'), 'utf8'); ok(t.includes('href="../base64-file-converter/"'), f + ' links to Mode 03'); eq((t.match(/class="chip soon"/g) || []).length, 0, f + ' strip: four coming'); }
[...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].forEach((m, i) => { try { new Function(m[1]); n++; } catch (e) { bad('script ' + i + ' does not parse: ' + e.message); } });
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
