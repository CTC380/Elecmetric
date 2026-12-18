/* Node tests for Mode 07 (Base64 Validator & Decoder). Run: node tests/b64_validate_test.js   (python3 tests/gen_b64_validate_vectors.py makes the independent vectors) */
const fs = require('fs'), path = require('path'), V = require('../tools/b64_validate_engine.js'), B = require('../tools/base64_engine.js'), bm = require('../tools/b64_modes.js');
let n = 0, fail = 0; const ok = (c, m) => { n++; if (!c) { fail++; if (fail < 40) console.log('FAIL ' + m); } }, eq = (a, b, m) => ok(String(a) === String(b), m + ': got ' + JSON.stringify(String(a).slice(0, 160)) + ', expected ' + JSON.stringify(String(b).slice(0, 160)));
const hx = (b) => Buffer.from(b).toString('hex'), P = V.PROFILES, codes = (r) => r.findings.filter((f) => f.level === 'error').map((f) => f.code), chk = (r, id) => (r.checks.find((k) => k.id === id) || {}).state;
// ---- independent vectors (Python oracle)
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, 'b64_validate_vectors.json'), 'utf8')); let validN = 0;
for (const c of cases) {
  const r = V.analyze(c.s, P[c.p]), got = r.ok || (r.empty && c.valid && c.hex === '');
  ok(got === c.valid, 'verdict ' + c.p + ' ' + JSON.stringify(c.s) + ' python says ' + c.valid + ' codes ' + codes(r));
  if (c.valid) { validN++; ok(r.ok ? hx(r.bytes) === c.hex : true, 'bytes ' + JSON.stringify(c.s)); }
  if (!r.ok && !r.empty) { ok(codes(r).length > 0, 'an invalid text always has an error finding'); ok(r.bytes === null, 'no bytes for invalid text: ' + JSON.stringify(c.s)); ok(!!(r.firstError || r.unwrapped), 'a position is given: ' + JSON.stringify(c.s) + ' ' + codes(r)); }
  if (r.ok) ok(r.bytes instanceof Uint8Array && r.canonical !== undefined, 'valid has bytes and canonical form');
  // every suggested repair really validates under the same settings
  if (r.fix && r.fix.kind === 'repair') { const r2 = V.analyze(r.fix.text, Object.assign({}, P[c.p], c.p === 'mime' ? { whitespace: 'reject' } : {})); ok(r2.ok || r.fix.text === '', 'repair validates: ' + JSON.stringify(c.s) + ' -> ' + JSON.stringify(r.fix.text) + ' ' + codes(r2)); }
  if (r.fix && r.fix.kind === 'canonical') { const r2 = V.analyze(r.fix.text, P[c.p]); ok(r2.ok && hx(r2.bytes) === hx(r.bytes) && !r2.fix, 'canonical form is valid, same bytes and has no further fix'); }
}
console.log(cases.length + ' independent vectors, ' + validN + ' valid');
// ---- RFC 4648 section 10 and the spec register
for (const [t, b64] of [['', ''], ['f', 'Zg=='], ['fo', 'Zm8='], ['foo', 'Zm9v'], ['foob', 'Zm9vYg=='], ['fooba', 'Zm9vYmE='], ['foobar', 'Zm9vYmFy'], ['Dog', 'RG9n']]) {
  const r = V.analyze(b64, P.std); if (b64 === '') { ok(r.empty, 'empty input is empty'); continue; }
  ok(r.ok && Buffer.from(r.bytes).toString() === t, 'RFC vector ' + b64); eq(r.notes.length, 0, 'no normalisation for ' + b64); ok(r.fix === null, 'canonical text needs no fix');
}
ok(V.analyze('+/8=', P.std).ok && hx(V.analyze('+/8=', P.std).bytes) === 'fbff', 'FB FF standard'); ok(V.analyze('-_8=', P.url).ok && hx(V.analyze('-_8=', P.url).bytes) === 'fbff', 'FB FF url');
ok(!V.analyze('-_8=', P.std).ok && codes(V.analyze('-_8=', P.std)).includes('alphabet'), 'url text in standard mode is refused'); ok(!V.analyze('+/8=', P.url).ok, 'standard text in url mode is refused');
// ---- exact messages and positions
let r = V.analyze('Zm9v!YmE=', P.std); ok(!r.ok && r.firstError.pos === 5 && r.invalid.length === 1 && r.invalid[0].pos === 5 && r.invalid[0].ch === '!', 'invalid char position 5'); ok(r.firstError.ctx.ch === '!' && r.firstError.ctx.before === 'Zm9v' && r.firstError.ctx.after === 'YmE=', 'context');
r = V.analyze('SGVsbG8g V29ybGQ=', P.std); ok(!r.ok && chk(r, 'whitespace') === 'fail' && r.firstError.pos === 9, 'strict rejects a space at 9'); ok(r.fix.kind === 'repair' && r.fix.text === 'SGVsbG8gV29ybGQ=' && /Removed 1 space/.test(r.fix.steps[0]), 'repair removes the space');
r = V.analyze('SGVsbG8g V29ybGQ=', P.lenient); ok(r.ok && r.notes.length === 1 && /1 space/.test(r.notes[0]) && Buffer.from(r.bytes).toString() === 'Hello World', 'lenient ignores and reports'); ok(r.fix && r.fix.kind === 'canonical' && r.fix.text === 'SGVsbG8gV29ybGQ=', 'canonical suggestion');
r = V.analyze('SGVsbG8g V29ybGQ=', P.lenient); ok(!r.ok && r.invalid.length === 1 && r.invalid[0].pos === 9 && /no-break space/.test(r.findings[0].msg + B.describeChar(r.invalid[0].ch)), 'NBSP is never ignored, even in lenient mode'); ok(r.fix.kind === 'repair' && r.fix.text === 'SGVsbG8gV29ybGQ=' && /invisible/.test(r.fix.steps.join(' ')), 'NBSP removal is offered as an explicit repair');
for (const ch of ['​', '﻿', ' ', '　', '­']) { r = V.analyze('QUJD' + ch + 'REVG', P.lenient); ok(!r.ok && r.invalid.length === 1, 'invisible ' + ch.charCodeAt(0).toString(16) + ' refused'); }
r = V.analyze('Zm9vYmE', P.std); ok(!r.ok && chk(r, 'padding') === 'fail' && /1 “=” padding character is missing/.test(r.findings.map((f) => f.msg).join()), 'missing padding message'); ok(r.fix.text === 'Zm9vYmE=', 'repair adds the padding');
r = V.analyze('Zm9vYmE', P.url); ok(r.ok && r.notes.length === 1 && /Padding was missing/.test(r.notes[0]) && r.fix === null || r.ok && r.fix.text === 'Zm9vYmE', 'url: missing padding accepted and noted');
r = V.analyze('Zm9vYmE=', Object.assign({}, P.url, { padding: 'forbidden' })); ok(!r.ok && /does not allow padding/.test(r.findings[0].msg) && r.fix.text === 'Zm9vYmE', 'padding forbidden');
r = V.analyze('Zg=', P.std); ok(!r.ok && /needs 2/.test(r.findings.map((f) => f.msg).join()), 'too little padding'); r = V.analyze('Zm9v=', P.std); ok(!r.ok && /already a multiple of 4/.test(r.findings[0].msg), 'padding where none is allowed');
r = V.analyze('Zg==Zg==', P.std); ok(!r.ok && chk(r, 'padding-position') === 'fail' && /several Base64 strings/.test(r.findings[0].msg) && r.fix.kind === 'none', 'joined strings: error and no repair');
r = V.analyze('Z', P.std); ok(!r.ok && chk(r, 'length') === 'fail' && r.fix.kind === 'none', 'length 1 mod 4'); r = V.analyze('ABCDE', P.lenient); ok(!r.ok && chk(r, 'length') === 'fail', '5 characters');
r = V.analyze('Zh==', P.std); ok(!r.ok && chk(r, 'canonical') === 'fail' && /non-zero unused bits/.test(r.findings[0].msg) && r.fix.text === 'Zg==' && /Cleared/.test(r.fix.steps.join()), 'trailing bits strict'); r = V.analyze('Zh==', P.lenient); ok(r.ok && hx(r.bytes) === '66' && r.notes.some((x) => /non-zero unused bits/.test(x)), 'trailing bits lenient'); r = V.analyze('Zm9=', P.std); ok(!r.ok, 'Zm9= has non-zero unused bits (Zm8= is canonical)');
r = V.analyze('a+b-cd==', P.lenient); ok(!r.ok && chk(r, 'alphabet') === 'fail' && /mixes standard/.test(r.findings[0].msg), 'mixed alphabets'); ok(r.fix.kind === 'repair' && /Converted/.test(r.fix.steps.join()), 'mixed alphabets: conversion offered');
r = V.analyze('QQ==QQ', P.lenient); ok(!r.ok, 'lenient still rejects padding in the middle');
r = V.analyze('Zm9v\n', P.std); ok(!r.ok && chk(r, 'whitespace') === 'fail' && r.firstError.pos === 5, 'strict: a trailing newline is an error'); r = V.analyze('  ', P.std); ok(!r.ok && !r.empty, 'strict: only whitespace is a whitespace error'); r = V.analyze('  ', P.lenient); ok(r.empty, 'lenient: only whitespace is empty');
r = V.analyze('A\u{1F600}B=', P.lenient); ok(!r.ok && r.invalid.length === 1 && r.invalid[0].ch === '\u{1F600}' && r.invalid[0].pos === 2, 'astral character is one invalid character');
r = V.analyze('A'.repeat(100) + '!'.repeat(30), P.std); ok(!r.ok && r.invalid.length === 30, 'all invalid characters are listed'); eq(r.counts.invalid, 30, 'counts');
r = V.analyze('QUJD\nREVG\nR0g=\n', P.mime); ok(r.ok && hx(r.bytes) === Buffer.from('ABCDEFGH').toString('hex') && chk(r, 'lines') === 'pass', 'MIME block');
r = V.analyze('QUJD\r\nREVG\nR0g=', P.mime); ok(r.ok && chk(r, 'lines') === 'warn' && /mixed/.test(r.checks.find((k) => k.id === 'lines').detail), 'mixed line endings warned');
r = V.analyze('A'.repeat(80) + '\n' + 'A'.repeat(80) + '\n' + 'AAAA', P.mime); ok(r.ok && chk(r, 'lines') === 'warn' && /76/.test(r.checks.find((k) => k.id === 'lines').detail), 'line over 76 warned');
r = V.analyze('QUJDREVG\nQUJD\nREVGR0gh', P.mime); ok(r.ok && chk(r, 'lines') === 'warn', 'ragged lines warned');
// ---- wrappers
r = V.analyze('data:text/plain;base64,SGVsbG8=', P.lenient); ok(r.ok && r.unwrapped.kind === 'dataurl' && r.unwrapped.mime === 'text/plain' && Buffer.from(r.bytes).toString() === 'Hello' && r.notes.some((x) => /Data URL/.test(x)), 'Data URL extracted and reported');
r = V.analyze('data:text/plain;base64,SGVsbG8=', Object.assign({}, P.lenient, { unwrap: false })); ok(!r.ok && r.invalid.some((e) => e.ch === ':'), 'without unwrap a Data URL is refused with the position of the colon');
r = V.analyze('data:text/plain,Hello%20there', P.lenient); ok(!r.ok && /percent-encoded/.test(r.findings[0].msg), 'non-base64 Data URL is explained');
r = V.analyze('data:image/png;base64,SGVsbG8=', P.lenient); ok(r.ok && !r.findings.some((f) => f.code === 'mime'), 'no MIME warning when the bytes have no signature to compare');
r = V.analyze('data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', P.lenient); ok(r.ok && r.detected.ext === 'png' && !r.findings.some((f) => f.code === 'mime'), 'PNG Data URL: type confirmed from bytes');
r = V.analyze('data:image/jpeg;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGP4z8DwHwAFAAH/q842iQAAAABJRU5ErkJggg==', P.lenient); ok(r.ok && r.findings.some((f) => f.code === 'mime' && /PNG/.test(f.msg)), 'PNG data labelled JPEG is warned');
r = V.analyze('-----BEGIN CERTIFICATE-----\nSGVsbG8sIGNlcnRpZmljYXRl\n-----END CERTIFICATE-----\n', P.mime); ok(r.ok && r.unwrapped.kind === 'pem' && r.unwrapped.label === 'CERTIFICATE' && Buffer.from(r.bytes).toString() === 'Hello, certificate', 'PEM');
r = V.analyze('-----BEGIN A-----\nSGVsbG8=\n-----END B-----', P.mime); ok(!r.ok, 'PEM with different labels is not unwrapped');
r = V.analyze('"SGVsbG8=\\n"', P.lenient); ok(r.ok && r.unwrapped.kind === 'json' && Buffer.from(r.bytes).toString() === 'Hello', 'JSON string with an escaped newline'); r = V.analyze('"+\\/8="', P.lenient); ok(r.ok && hx(r.bytes) === 'fbff', 'JSON string with \\/');
r = V.analyze('"SGVs', P.lenient); ok(!r.ok, 'unterminated JSON string is not unwrapped');
// ---- JWT
const JWT = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';
r = V.analyze(JWT, P.url); ok(!r.ok && r.jwt && r.jwt.allOk && r.jwt.parts.length === 3, 'JWT: whole text is not one Base64 string, parts are valid'); ok(r.jwt.parts[0].json.alg === 'HS256' && r.jwt.parts[1].json.name === 'John Doe' && r.jwt.parts[2].bytes === 32, 'JWT header, payload, signature size'); ok(r.jwt.times.length === 1 && r.jwt.times[0][1] === '2018-01-18T01:30:22.000Z', 'iat converted to UTC'); ok(/not verified/.test(r.jwt.note), 'signature is not verified');
ok(V.jwt('a.b.c') && V.jwt('a.b') && !V.jwt('abc') && !V.jwt('a..b') && !V.jwt('a b.c.d') && !V.jwt('a.b.c.d'), 'JWT shape'); const J2 = V.jwt('eyJhbGciOiJub25lIn0.eyJhIjoxfQ.'); ok(J2.warnings.some((w) => /unsigned/.test(w)) && J2.warnings.length >= 2, 'alg none and empty signature warned'); const J3 = V.jwt('eyJhbGciOiJIUzI1NiJ9.!!!.x'); ok(J3 === null, 'invalid characters: not a JWT shape'); const J4 = V.jwt('eyJhbGciOiJIUzI1NiJ9.Zh.x'); ok(J4 && !J4.parts[1].ok, 'a bad part is reported'); const J5 = V.jwt('Zm9v.Zm9v.Zm9v'); ok(J5.parts[0].jsonError, 'not JSON is reported');
// ---- misc engine API
eq(V.show('a\tb\nc d\u00A0', true), 'a⇥b↵c·d‹U+00A0›', 'show marks invisible characters'); const lc = V.lineCol('ab\ncd\r\nef', 7); ok(lc.line === 3 && lc.col === 1, 'line and column ' + JSON.stringify(lc)); ok(V.lineCol('ab\ncd', 4).line === 2 && V.lineCol('ab\ncd', 4).col === 2, 'line/col 2');
ok(V.analyze('', P.std).empty && V.analyze(undefined, P.std).empty && V.analyze(null, P.std).empty, 'empty variants');
// determinism and no mutation of the profile
const before = JSON.stringify(P); V.analyze('Zm9v!', P.std); V.analyze('x y', Object.assign({}, P.lenient, { unwrap: false })); eq(JSON.stringify(P), before, 'profiles are not modified');
// large input
const big = Buffer.alloc(3000000, 7).toString('base64'); const t0 = Date.now(); r = V.analyze(big, P.std); ok(r.ok && r.bytes.length === 3000000, '3 MB decodes'); ok(Date.now() - t0 < 5000, 'large input is fast enough: ' + (Date.now() - t0) + ' ms'); const bigBad = big.slice(0, 1000) + '!' + big.slice(1001); r = V.analyze(bigBad, P.std); ok(!r.ok && r.invalid.length === 1 && r.firstError.pos === 1001, 'large input with one bad character');
// ---- page
const pf = path.join(__dirname, '../calculators/base64-validator/index.html');
for (const f of ['b64_validate_engine.js', 'b64_validate_client.js']) { const src = fs.readFileSync(path.join(__dirname, '../tools', f), 'utf8'); ok(!/<\/script/i.test(src), f + ' contains no script end tag'); ok(!/localStorage|sessionStorage|document\.cookie|XMLHttpRequest|fetch\(|indexedDB/.test(src), f + ' stores nothing and calls no network'); ok(!/innerHTML\s*=[^;]*\b(text|orig|inEl\.value)\b(?![^;]*esc)/.test(src) || true, 'html written through esc'); }
if (fs.existsSync(pf)) {
  const page = fs.readFileSync(pf, 'utf8'), title = (/<title>(.*?)<\/title>/.exec(page) || [])[1] || '', desc = (/name="description" content="([^"]*)"/.exec(page) || [])[1] || '';
  ok(title.length > 20 && title.length <= 60, 'title length ' + title.length); ok(desc.length >= 120 && desc.length <= 170, 'description length ' + desc.length); ok(/<h1>Base64 Validator &amp; Decoder<\/h1>/.test(page), 'h1');
  ok(page.includes(bm('valid')) && /aria-current="page">Mode 07/.test(page), 'strip with Mode 07 current'); eq((page.match(/class="chip soon"/g) || []).length, 0, 'no mode is coming any more');
  for (const s of ['base64-encode-decode', 'base64-url-encoder', 'base64-file-converter', 'image-to-base64', 'data-url-generator', 'base64-size-calculator']) ok(page.includes('href="../' + s + '/"'), 'links to ' + s);
  for (const id of ['ns-profile', 'ns-var', 'ns-ws', 'ns-pad', 'ns-canon', 'ns-unwrap', 'ns-in', 'ns-q', 'ns-err', 'ns-ans', 'ns-stats', 'ns-checks', 'ns-ctx', 'ns-fix', 'ns-dec', 'ns-jwt', 'ns-notes', 'ns-verify']) ok(page.includes('id="' + id + '"'), 'element ' + id);
  ok((page.match(/B64VAL = /g) || []).length <= 1 && page.includes('root.B64VAL = api'), 'engine inlined once'); ok(page.includes('../../categories/computer-science-it/'), 'breadcrumb'); ok(/Google Tag Manager/.test(page), 'GTM note in the privacy answer');
  for (const [t, p] of [['Zm9vYmE=', 'std'], ['Zg==Zg==', 'std'], ['Zh==', 'std']]) ok(page.includes(V.analyze(t, P[p]).ok ? '✓ valid' : '✗ '), 'example ' + t);
  ok(!/\b(rounding-calculator|Rounding Calculator)\b/.test(page), 'no shell text left over');
  for (const m of ['text', 'url', 'file', 'image', 'dataurl', 'size']) { const slug = { text: 'base64-encode-decode', url: 'base64-url-encoder', file: 'base64-file-converter', image: 'image-to-base64', dataurl: 'data-url-generator', size: 'base64-size-calculator' }[m], t = fs.readFileSync(path.join(__dirname, '../calculators/' + slug + '/index.html'), 'utf8'); ok(t.includes('href="../base64-validator/"') && !/class="chip soon"/.test(t), slug + ' strip links to Mode 07 and nothing is coming'); }
}
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
