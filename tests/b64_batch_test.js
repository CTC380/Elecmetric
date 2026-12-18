/* Mode 08 and 09 engine tests against Python-generated vectors (tests/b64_batch_vectors.json). Run: node tests/b64_batch_test.js */
const fs = require('fs'), path = require('path'), cp = require('child_process');
const B = require('../tools/base64_engine.js'), X = require('../tools/b64_batch_engine.js'), I = require('../tools/b64_inspect_engine.js');
const V = JSON.parse(fs.readFileSync(path.join(__dirname, 'b64_batch_vectors.json'), 'utf8'));
let n = 0, fail = 0; const eq = (a, b, m) => { n++; if (JSON.stringify(a) !== JSON.stringify(b)) { fail++; if (fail < 15) console.log('FAIL ' + m + ': got ' + JSON.stringify(a) + ' expected ' + JSON.stringify(b)); } };
V.cases.forEach((c, ci) => {
  const rows = X.convert(c.in, { dir: c.dir, variant: c.url ? 'url' : 'std', pad: c.pad, profile: 'strict' });
  eq(rows.length, c.in.length, 'count ' + ci);
  rows.forEach((r, i) => {
    if (c.dir === 'enc') { eq(r.ok, true, 'enc ok ' + JSON.stringify(c.in[i])); eq(r.output, c.out[i], 'enc ' + JSON.stringify(c.in[i])); }
    else { const want = c.out[i]; eq(r.ok, want !== null, 'dec ok ' + JSON.stringify(c.in[i]) + ' url=' + c.url + ' pad=' + c.pad); if (want !== null) eq(r.output, want, 'dec ' + JSON.stringify(c.in[i])); else { eq(r.output, '', 'failed output empty'); eq(typeof r.error, 'string', 'error text'); } }
    eq(r.n, i + 1, 'row number'); eq(r.input, c.in[i], 'input kept');
  });
  const s = X.summary(rows); eq(s.total, s.ok + s.failed, 'summary adds up');
});
/* splitting */
eq(X.split('a\r\nb\nc\rd\n', 'line'), ['a', 'b', 'c', 'd'], 'split line'); eq(X.split('a\n\nb', 'line'), ['a', '', 'b'], 'split keeps blank line'); eq(X.split('', 'line'), [], 'split empty');
eq(X.split('A\nB\n\n\nC\n', 'blank'), ['A\nB', 'C'], 'split blank'); eq(X.split('a;b;;c', { custom: ';' }), ['a', 'b', '', 'c'], 'split custom');
/* escaping is reversible */
const un = (s) => s.replace(/\\(u[0-9a-f]{4}|.)/g, (m, g) => g === 'n' ? '\n' : g === 'r' ? '\r' : g === 't' ? '\t' : g === '\\' ? '\\' : String.fromCharCode(parseInt(g.slice(1), 16)));
['a\nb', 'x\\y', 'tab\t', '\u0000\u001f\u007f', 'plain é😀'].forEach((s) => eq(un(X.escLine(s)), s, 'escape round trip'));
/* CSV and JSON against Python's csv and json modules */
const rows = X.convert(V.cases[0].in.slice(0, 40).concat(['multi\nline', 'q"uote', 'c,omma']), { dir: 'enc' });
const py = (code, input) => cp.spawnSync('python3', ['-c', code], { input, encoding: 'utf8', maxBuffer: 1 << 26 }).stdout;
const parsed = JSON.parse(py('import csv,sys,json,io\nf=io.TextIOWrapper(sys.stdin.buffer,encoding="utf-8",newline="")\nsys.stdout.reconfigure(encoding="utf-8")\nprint(json.dumps(list(csv.reader(f)),ensure_ascii=False))', X.toCsv(rows)));
eq(parsed.length, rows.length + 1, 'csv rows'); rows.forEach((r, i) => eq(parsed[i + 1], [String(r.n), r.input, r.output, 'ok', ''], 'csv row ' + i));
eq(JSON.parse(X.toJson(rows)).map((r) => r.output), rows.map((r) => r.output), 'json outputs');
/* files */
const f = X.fileRow('..\\bad:name?.png', Uint8Array.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), {}); eq(f.base64, 'iVBORw0KGgo=', 'file b64'); eq(f.mime, 'image/png', 'file type from bytes'); eq(/[\\\/:*?"<>|]/.test(f.name), false, 'file name made safe');
/* Mode 09 against Python */
V.insp.forEach((v, i) => {
  const r = I.parse('hex', v.hex), b = r.bytes, s = I.stats(b);
  eq(r.ok, true, 'hex parse'); eq(s.length, v.len, 'len'); eq(s.distinct, v.distinct, 'distinct'); eq(s.nul, v.nul, 'nul'); eq(s.entropy, v.entropy, 'entropy ' + i);
  eq(I.reencode(b)[0][1], v.std, 'std'); eq(I.reencode(b)[3][1], v.url, 'url nopad'); eq(I.parse('b64', v.std).bytes.length, v.len, 'b64 parse len'); eq(I.parse('b64url', v.url).bytes.length, v.len, 'b64url parse (unpadded)');
  const d = I.hexDump(b, 0, 1e6); eq(d.map((x) => x.ascii).join(''), v.ascii, 'ascii column'); eq(d.map((x) => x.hex.join('')).join('').replace(/ /g, ''), v.hex.toUpperCase(), 'hex column');
});
eq(I.parse('hex', 'zz').ok, false, 'bad hex rejected'); eq(I.parse('b64', 'Zm9v!').ok, false, 'bad b64 rejected'); eq(I.stats(Uint8Array.from([13, 10, 10, 13])).crlf, 1, 'crlf'); eq(I.stats(Uint8Array.from([0xEF, 0xBB, 0xBF])).bom !== null, true, 'bom');
eq(I.codePoints('é😀').map((r) => r.utf8), ['C3 A9', 'F0 9F 98 80'], 'code points utf-8'); eq(I.codePoints('😀')[0].utf16, 'D83D DE00', 'surrogate pair');
console.log(n + ' checks, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
